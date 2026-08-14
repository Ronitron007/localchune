// localchune — MIT licensed. See LICENSE.
// NOTE: the distributed combination is AGPL-3.0 because the analysis
// worker includes Essentia. LICENSE explains why.
//
// POST /api/track/[id]/delete — WHERE THE MEMBER LANDS.
//
// Migration 33 gave this route one answer: /uploads, always. That was
// right for a control that lived on the page and destroyed the page's own
// file, because /track/<that id> 404s the instant the RPC commits.
//
// FORMATS.DELETE moved the control into the Formats list, where most
// deletes are of a SIBLING row — the page the member is looking at is not
// the file going away, and sending them to /uploads for it would be the
// app losing their place for no reason. So the row hands back a file id
// and this route decides.
//
// The RPC is mocked at the `locals.supabase.rpc` seam, which is the honest
// one: everything below it is migration 33's, proven by its own 41 pgTAP
// cases, and everything above it is the four decisions this route makes.
// `deleteObjectQuietly` is mocked because the local rig has no bucket.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const deleteObjectQuietly = vi.fn()
vi.mock('../../../../lib/r2', () => ({
  deleteObjectQuietly: (...args: unknown[]) => deleteObjectQuietly(...args),
}))

const { POST } = await import('./delete')

const DELETED = '11111111-2222-4333-8444-555555555555'
const SIBLING = '66666666-7777-4888-8999-aaaaaaaaaaaa'

/** Astro's own helper, near enough: a Response with a Location. */
const redirect = (location: string, status = 302): Response =>
  new Response(null, { status, headers: { location } })

const rpc = vi.fn()

function call(opts: {
  id?: string
  body?: Record<string, string> | null
  member?: unknown
} = {}): Promise<Response> {
  const { id = DELETED, body = {}, member = { user_id: 'u-1', role: 'member' } } = opts
  const request = body === null
    ? new Request('http://x/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    : new Request('http://x/api', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body).toString(),
    })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (POST as any)({
    params: { id },
    request,
    locals: { member, supabase: { rpc } },
    redirect,
  }) as Promise<Response>
}

const outcome = (over: Record<string, unknown> = {}): { data: unknown; error: null } => ({
  data: {
    ok: true, file_id: DELETED, r2_key: 'a/b', track_id: 't-1',
    track_survives: true, remaining_files: 1, reelected: 1, ...over,
  },
  error: null,
})

beforeEach(() => {
  rpc.mockReset()
  deleteObjectQuietly.mockReset()
})

describe('the redirect after a form delete', () => {
  it('goes back to the page the row was on when a sibling survives', async () => {
    // THE OWNER'S CASE: two copies of one recording, delete the one you do
    // not want, stay where you were. The row is gone and `preferred` has
    // been re-elected by the RPC — both are re-read on that page load.
    rpc.mockResolvedValue(outcome())
    const res = await call({ body: { return_file: SIBLING } })
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe(`/track/${SIBLING}`)
  })

  it('goes to /uploads when the recording did not survive', async () => {
    // The sole copy. /track/<anything> of this recording renders for
    // nobody now, so a redirect there would answer a successful delete
    // with a 404. /uploads is the one surface that still shows the row,
    // labelled "deleted" — the member lands on proof it happened.
    rpc.mockResolvedValue(outcome({ track_survives: false, remaining_files: 0 }))
    const res = await call({ body: { return_file: SIBLING } })
    expect(res.headers.get('location')).toBe('/uploads')
  })

  it('goes to /uploads when the form named no file', async () => {
    // Migration 33's behaviour, unchanged, and the fallback for every
    // caller that does not carry the field.
    rpc.mockResolvedValue(outcome())
    const res = await call({ body: {} })
    expect(res.headers.get('location')).toBe('/uploads')
  })

  it('refuses to send the member to the file it just destroyed', async () => {
    // A page whose own file is deleted 404s for everyone including the
    // person who pressed the button. Guarded here as well as at the
    // caller, because this is the one place that can be sure.
    rpc.mockResolvedValue(outcome())
    const res = await call({ body: { return_file: DELETED } })
    expect(res.headers.get('location')).toBe('/uploads')
  })

  it('ignores a return_file that is not a uuid — no open redirect', async () => {
    // The field is a FILE ID and the path is built here. Even so: anything
    // that is not a uuid is dropped rather than interpolated, so a crafted
    // body cannot steer a member off this origin.
    rpc.mockResolvedValue(outcome())
    for (const bad of ['https://evil.example/x', '../../evil', 'not-a-uuid', '']) {
      const res = await call({ body: { return_file: bad } })
      expect(res.headers.get('location'), bad).toBe('/uploads')
    }
  })

  it('deletes the object either way, and only after the row is tombstoned', async () => {
    rpc.mockResolvedValue(outcome())
    await call({ body: { return_file: SIBLING } })
    expect(rpc).toHaveBeenCalledWith('upload_delete', { p_file_id: DELETED })
    expect(deleteObjectQuietly).toHaveBeenCalledWith('a/b')
  })
})

describe('what the route refuses before anything is destroyed', () => {
  it('401s an unauthenticated request without calling the RPC', async () => {
    const res = await call({ member: null })
    expect(res.status).toBe(401)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('400s a path segment that is not a file id', async () => {
    const res = await call({ id: 'not-a-uuid' })
    expect(res.status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })
})

describe('the JSON branch is untouched', () => {
  it('answers with the RPC outcome and never redirects', async () => {
    // The form branch is decided by the content-type BEFORE the RPC runs
    // (CLAUDE.md's /merges undo lesson). A JSON caller reads no body and
    // gets the outcome, exactly as it did before this change.
    rpc.mockResolvedValue(outcome())
    const res = await call({ body: null })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, track_survives: true })
    expect(res.headers.get('cache-control')).toBe('private, no-store')
  })
})
