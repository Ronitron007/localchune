// localchune — MIT licensed. See LICENSE.
// NOTE: the distributed combination is AGPL-3.0 because the analysis
// worker includes Essentia. LICENSE explains why.
//
// /track/[id], RENDERED — task 3.6 and the two defects the owner reported
// on this exact page.
//
// WHAT THIS FILE CAN AND CANNOT PROVE, said plainly, because getting this
// wrong is how the separator defect survived a fix:
//
//   It CAN pin the shape of the markup — that `.signals` is an element the
//   HTML parser will not close early, that the count run has real sibling
//   children for the `> * + *` rule to hang a dot on, that the play control
//   carries an <svg> and not a glyph, that the hero reserves its box, and
//   that every survive-list contract on the page is intact.
//
//   It CANNOT prove the owner sees a dot. The separator is a `::before` in
//   global.css and the bug was a browser PARSER behaviour, so the acceptance
//   for the visual defect is a screenshot of the real page at 375px —
//   .superpowers/sdd/track-page/. A component test standing in for that is
//   what shipped the defect twice.
//
// The parser half of the rule is enforced repo-wide by
// src/lib/astro-html-nesting.test.ts; the glyph half by
// src/lib/control-glyphs.test.ts. This file is the per-surface pin.
// The Solid renderer is wired explicitly because this renders the whole
// PAGE, Shell included, and Shell mounts `<UploadChip client:load>`. Without
// it the container throws on the island rather than rendering the article.
// `getContainerRenderer` carries a deprecation hint under astro check; it is
// still the only way to hand the container a renderer, and dropping it fails
// all seventeen assertions here — verified, not assumed.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { loadRenderers } from 'astro:container'
import { getContainerRenderer } from '@astrojs/solid-js'
import { beforeAll, describe, expect, it } from 'vitest'
import Page from './track/[id].astro'

const FILE_ID = '11111111-2222-4333-8444-555555555555'
// QUEUE.dedupe: a recording id DISTINCT from every file id in this fixture.
// It used to be FILE_ID, which is a shortcut reality never takes — and one
// that would hide a template emitting the file id where the recording
// belongs, the exact confusion `data-recording-id` exists to prevent.
const RECORDING_ID = 'cccccccc-dddd-4eee-8fff-000000000001'

/** The owner's own worst case: likes > 0, plays > 0, downloads = 0 — three
 *  adjacent numerals in one run — plus a 103-character filename and a
 *  copyright line longer than the content box. */
const row = {
  file_id: FILE_ID,
  track_id: RECORDING_ID,
  uploaded_by: 'user-1',
  uploader_name: 'rohan',
  original_filename:
    '01 Anonymous Recordings Collective Berlin - A Very Long Title (Extended Club Mix) [Remastered 2026].flac',
  r2_key: 'a/b',
  display_artist: 'Anonymous Recordings Collective Berlin',
  display_title: 'A Very Long Title (Extended Club Mix)',
  container: 'flac',
  byte_size: 48_123_456,
  state: 'stored',
  duration_ms: 384_000,
  bpm: 128.4,
  ibi_std_ms: 2.1,
  beat_count: 812,
  key_camelot: '8A',
  key_open: '1m',
  key_musical: 'Am',
  key_strength: 0.8,
  key_alt_profiles: { edma: '8A' },
  integrated_lufs: -8.2,
  lra_lu: 4.1,
  true_peak_dbtp: 1.2,
  replaygain_db: -2.4,
  clipped_pct: 0.12,
  quality_tier: 3,
  quality_score: 0.9,
  lossy_ancestor: null,
  meas_cutoff_hz: 21000,
  preview_key: null,
  peaks_key: null,
  artwork_key: 'art/x',
  thumb_key: 'thumb/x',
  provenance: {
    copyright: '(C) 2026 A Very Long Record Label Name Limited, under exclusive licence',
    label: 'Some Label Recordings',
  },
  analysis_version: 'v3',
  analyzed_at: '2026-08-01T10:00:00Z',
  batch_id: 'b-1',
  batch_label: 'august dig',
  claim_names: ['mate'],
  created_at: '2026-07-01T10:00:00Z',
  download_count: 0,
  upload_count: 2,
  tags: ['techno', 'peak-time'],
  like_count: 3,
  liked_by_me: true,
  play_count: 17,
}

/** A MERGED PAIR, migration 38's `track_formats()` shape and ORDER: the
 *  preferred FLAC (this page's own file) first, then a second uploader's
 *  320 mp3. This is the fixture the owner's ask is about — the encode the
 *  collapse hides on /artist and /member has to be here. */
const FLAC_ID = FILE_ID
const MP3_ID = '66666666-7777-4888-8999-aaaaaaaaaaaa'
const formats = [
  {
    file_id: FLAC_ID,
    track_id: RECORDING_ID,
    uploaded_by: 'user-1',
    uploader_name: 'rohan',
    original_filename: 'flac.flac',
    display_artist: 'Anonymous Recordings Collective Berlin',
    display_title: 'A Very Long Title (Extended Club Mix)',
    container: 'flac',
    codec: 'flac',
    sample_rate: 44100,
    bit_depth: 16,
    channels: 2,
    byte_size: 48_123_456,
    duration_ms: 384_000,
    bpm: 128.4,
    key_camelot: '8A',
    key_open: '1m',
    key_musical: 'Am',
    quality_tier: 5,
    quality_score: 0.98,
    lossy_ancestor: 'none',
    meas_cutoff_hz: 22050,
    created_at: '2026-07-01T10:00:00Z',
    is_face: true,
    is_current: true,
  },
  {
    file_id: MP3_ID,
    track_id: RECORDING_ID,
    uploaded_by: 'user-2',
    uploader_name: 'mate',
    original_filename: 'mp3.mp3',
    display_artist: 'Anonymous Recordings Collective Berlin',
    display_title: 'A Very Long Title (Extended Club Mix)',
    container: 'mp3',
    codec: 'mp3',
    sample_rate: 44100,
    bit_depth: null,
    channels: 2,
    byte_size: 15_360_000,
    duration_ms: 384_000,
    bpm: 128.4,
    key_camelot: '8A',
    key_open: '1m',
    key_musical: 'Am',
    quality_tier: 3,
    quality_score: 0.6,
    lossy_ancestor: 'none',
    meas_cutoff_hz: 20000,
    created_at: '2026-07-02T10:00:00Z',
    is_face: false,
    is_current: false,
  },
]

const localsFor = (member: Record<string, unknown>): App.Locals => ({
  member,
  supabase: {
    rpc: (name: string) =>
      Promise.resolve(
        name === 'pool_get'
          ? { data: [row], error: null }
          : name === 'track_formats'
            ? { data: formats, error: null }
            : name === 'my_storage'
              ? { data: [{ occupying_bytes: 1, contributed_bytes: 2 }], error: null }
              : name === 'review_pending_count'
                ? { data: 0, error: null }
                : { data: [{ id: 'c-1', name: 'friday night', is_mine: true }], error: null },
      ),
  },
} as unknown as App.Locals)

/** The platform owner, who also happens to be the FLAC's uploader. */
const locals = localsFor({
  user_id: 'user-1',
  username: 'rohan',
  role: 'owner',
  access_expires_at: '2036-01-01T00:00:00Z',
  email: 'owner@local.test',
})

/** FORMATS.DELETE needs a SECOND render to prove a negative. This member
 *  uploaded the FLAC and nothing else, and is not the platform owner — so
 *  exactly one of the two rows may be deleted, which is the shape the
 *  owner asked for: "you are allowed to delete the one that you own". */
const localsPlainMember = localsFor({
  user_id: 'user-1',
  username: 'rohan',
  role: 'member',
  access_expires_at: '2036-01-01T00:00:00Z',
  email: 'member@local.test',
})

/** …and a THIRD, who uploaded neither. Nothing on this page may be
 *  deleted by them, and nothing about deleting may be rendered. */
const localsBystander = localsFor({
  user_id: 'user-9',
  username: 'vince',
  role: 'member',
  access_expires_at: '2036-01-01T00:00:00Z',
  email: 'vince@local.test',
})

let html = ''
let htmlMember = ''
let htmlBystander = ''

async function renderAs(locals: App.Locals): Promise<string> {
  const container = await AstroContainer.create({
    renderers: await loadRenderers([getContainerRenderer()]),
  })
  return container.renderToString(Page, {
    params: { id: FILE_ID },
    locals,
    request: new Request(`http://localhost/track/${FILE_ID}`),
  })
}

beforeAll(async () => {
  html = await renderAs(locals)
  htmlMember = await renderAs(localsPlainMember)
  htmlBystander = await renderAs(localsBystander)
})

/** The markup between a container's opening tag and its closing tag. */
function block(openTag: string, closeTag: string): string {
  const start = html.indexOf(openTag)
  expect(start, `${openTag} not rendered`).toBeGreaterThan(-1)
  const end = html.indexOf(closeTag, start)
  return html.slice(start, end)
}

describe('defect 2 — the count run keeps its separators', () => {
  it('.signals is not a <p>, so a <form> cannot close it', () => {
    // The whole defect in one assertion. `<p class="signals"><form>` is
    // valid-looking markup that the parser turns into an EMPTY paragraph
    // with the form as a sibling, and `.signals > * + *::before` then has
    // nothing to match.
    expect(html).toContain('<div class="signals">')
    expect(html).not.toContain('<p class="signals">')
  })

  it('.stats is not a <p> either', () => {
    expect(html).toContain('<div class="stats">')
    expect(html).not.toContain('<p class="stats">')
  })

  it('every count is its own element, so the dot has a sibling to sit on', () => {
    // Three children: the like form, the play count, the download count.
    // Two adjacent siblings means two generated dots.
    const signals = block('<div class="signals">', '</div>')
    expect(signals).toContain('class="likeform"')
    expect((signals.match(/<span class="signal">/g) ?? []).length).toBe(2)
  })

  it('no count run types its own separator', () => {
    // The dot is generated in global.css so no surface can forget it and
    // no surface can double it.
    const signals = block('<div class="signals">', '</div>')
    expect(signals).not.toContain('·')
  })

  it('the adjacent numerals the owner read as one number are still adjacent', () => {
    // 3 likes, 17 plays, 0 downloads — the exact shape that read as "317".
    // Pinned so the fixture cannot drift into non-adjacent numbers and make
    // the separator look unnecessary.
    const signals = block('<div class="signals">', '</div>')
    expect(signals).toContain('>3</span>')
    expect(signals).toContain('17 plays')
    expect(signals).toContain('0 downloads')
  })
})

describe('defect 1 — the play control is a button, not a glyph under a scrim', () => {
  it('the play link renders an <svg>, never a text triangle', () => {
    const transport = block('<div class="transport">', '</div>')
    expect(transport).toContain('<svg')
    expect(transport).not.toContain('▶')
  })

  it('it carries .playbtn, which is what turns the artwork scrim off', () => {
    // a.play's ::before/::after draw a scrim square and a triangle over the
    // artwork the link wraps in a row. This page has no artwork inside the
    // link, so without this class they paint over the label — which is what
    // the owner saw as "►▯ay".
    expect(html).toMatch(/class="play playbtn"/)
  })

  it('download is a real tier button, not a bare ↓ link', () => {
    const transport = block('<div class="transport">', '</div>')
    expect(transport).toContain('btn-secondary')
    expect(transport).not.toContain('↓')
  })
})

describe('the detail page can queue — owner, 2026-08-07', () => {
  // "on track details page...no way to add it to queue." Every ROW surface
  // has had `+Q` since M6b, and the spec's §4 says "+ queue is a companion
  // to play, everywhere play appears". This page was the one place play
  // appeared without it.
  const transport = () => block('<div class="transport">', '</div>')

  it('the action group reads Play · Download · Queue, in that order', () => {
    const t = transport()
    // Matched on the CLOSING tag of each control, not on the visible word:
    // the word also appears inside `aria-label`s ("Play …", "Add … to the
    // queue") and inside `href`s, so a bare substring finds the wrong
    // occurrence and orders three attributes instead of three controls.
    const order = ['Play</a>', 'Download\n', 'Queue</button>'].map((s) => t.indexOf(s.trim()))
    expect(order.every((i) => i > -1), `missing one of Play/Download/Queue: ${t}`).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  it('it is the same `button.queueadd` contract every row uses', () => {
    // site.ts finds this by ONE selector and reads ONE attribute; a
    // different class or a missing data-file-id is a control that silently
    // does nothing, with no build error.
    const t = transport()
    expect(t).toContain('class="queueadd btn-secondary"')
    expect(t).toContain(`data-file-id="${FILE_ID}"`)
  })

  it('it does NOT copy the queue metadata — the play link is the source', () => {
    // site.ts's delegation calls playLinkFor(fileId) and scrapes artist,
    // title, duration, bpm and key off `a.play[data-track-id]`. That link
    // is directly above this button and already carries all five. A copy
    // here would be a second source for one queue entry, and the two would
    // eventually disagree.
    const t = transport()
    const btn = t.slice(t.indexOf('class="queueadd'))
    for (const attr of ['data-artist', 'data-title', 'data-duration', 'data-bpm', 'data-key']) {
      expect(btn, `the button must not carry ${attr}`).not.toContain(attr)
    }
  })

  it('ships hidden, because the queue has no server fallback', () => {
    const t = transport()
    const btn = t.slice(t.indexOf('class="queueadd'))
    expect(btn.slice(0, btn.indexOf('>'))).toContain('hidden')
  })

  it('is a <button>, so astro-forms has nothing to enforce here', () => {
    const t = transport()
    expect(t.slice(t.indexOf('class="queueadd'))).not.toContain('<form')
    expect(t).toContain('type="button"')
  })

  it('names the track, since the glyph is aria-hidden', () => {
    expect(transport()).toMatch(/aria-label="Add [^"]+ to the queue"/)
  })
})

describe('survive-list contracts on this page', () => {
  it('#7 — a.play keeps its class and all six data attributes', () => {
    // site.ts scrapes these off THIS element. A rename or a move to a
    // wrapper kills playback from this page with no build error.
    expect(html).toMatch(/<a\s+class="play playbtn"/)
    for (const attr of ['data-track-id', 'data-artist', 'data-title', 'data-duration', 'data-bpm', 'data-key']) {
      expect(html, `a.play lost ${attr}`).toContain(attr)
    }
  })

  it('#7 — and the seventh, data-recording-id, added at QUEUE.dedupe', () => {
    // This page is where a member lands from a link or a search result, and
    // `+ QUEUE` here pins an entry the auto tail then has to avoid. Without
    // the recording on this link that entry knows only its file, and the
    // tail can offer another encode of the same song.
    expect(html, 'a.play lost data-recording-id').toContain('data-recording-id')
  })

  it('#7 — the single-track context queues nothing, and that is correct', () => {
    // No [data-queue-list] on this page: playing from a track page plays
    // that track alone. site.ts's scrape finds no list container and
    // starts a one-entry queue, which is the intended behaviour here.
    expect(html).not.toContain('data-queue-list')
  })

  it('#7 — the like form keeps its exact shape', () => {
    // form.likeform > button.likebtn[data-file-id] > .likeglyph + .likecount,
    // the one shape site.ts's document-level submit delegation understands.
    const form = block('<form method="post" action="/api/track/', '</form>')
    expect(form).toContain('class="likeform"')
    expect(form).toContain('class="likebtn"')
    expect(form).toContain('data-file-id')
    expect(form).toContain('class="likeglyph"')
    expect(form).toContain('class="likecount"')
  })

  it('#1 — every POST form carries data-astro-reload', () => {
    const forms = html.match(/<form[^>]*method="post"[^>]*>/g) ?? []
    expect(forms.length).toBeGreaterThan(1)
    for (const f of forms) expect(f, f).toContain('data-astro-reload')
  })

  it('#10 — the no-JS add-to-crate form is still server-rendered here', () => {
    // This form is THE no-JS path for every row's `+` picker in the app.
    expect(html).toContain('action="/api/crate/add-dispatch"')
    expect(html).toContain('<select name="crate_id"')
  })

  it('#15 — the hero keeps the class and id the art fallback reads', () => {
    expect(html).toMatch(/<img\s+class="art"/)
    expect(html).toContain('data-art-file')
  })
})

describe('task 3.6 — the layout fixes', () => {
  it('the hero reserves its box, so the art cannot shift the page', () => {
    const img = block('<img', '>')
    expect(img).toContain('width="256"')
    expect(img).toContain('height="256"')
  })

  it('the long filename is rendered whole — wrapping is the CSS half', () => {
    // The 103-character filename is offender #5's trigger. It is not
    // truncated server-side; `overflow-wrap: anywhere` on every dd is what
    // stops it taking the page sideways.
    expect(html).toContain('[Remastered 2026].flac')
  })

  it('the metadata is a <dl>, which is what the stacking rule targets', () => {
    expect((html.match(/<dl>/g) ?? []).length).toBeGreaterThanOrEqual(4)
  })
})

/**
 * MIGRATION 38 — THE FORMATS SECTION. Owner, 2026-08-08: "no way to select
 * the format to play....each track detail page should show all the
 * different formats available."
 *
 * What this file can prove: that BOTH encodes render, that each control
 * names ITS OWN file, and that the section adds no `data-queue-list`. What
 * it cannot prove is that clicking the mp3 streams the mp3 — that is
 * site.ts plus a real audio element, so the acceptance for it is the
 * browser pass in .superpowers/sdd/track-formats-shots/.
 */
describe('formats — every encode of the recording, each one playable', () => {
  const section = () => block('<section class="formats">', '</section>')

  it('renders BOTH files of a merged pair', () => {
    const s = section()
    expect((s.match(/class="formatrow"/g) ?? []).length).toBe(2)
    expect(s).toContain('FLAC')
    expect(s).toContain('MP3')
  })

  it('keeps the server ORDER: preferred first', () => {
    // Migration 38 orders preferred, then tier, then inferred bitrate, and
    // the page does not re-sort. If it ever did, this inverts.
    const s = section()
    expect(s.indexOf('FLAC')).toBeLessThan(s.indexOf('MP3'))
  })

  it('marks the one that represents the recording everywhere else', () => {
    // `is_face` is track_face_file()'s verdict (migration 34) surfaced by
    // the RPC. The page labels it and never re-derives it.
    expect(section()).toContain('>preferred<')
  })

  it('EACH row plays ITS OWN file — the whole feature', () => {
    // The queue engine keys on file_id. A row whose play link carried the
    // page's file id would play the FLAC no matter which one you pressed,
    // which is the defect this section exists to remove.
    const s = section()
    expect(s).toContain(`data-track-id="${FLAC_ID}"`)
    expect(s).toContain(`data-track-id="${MP3_ID}"`)
  })

  it('EVERY row names the SAME recording — the queue must not re-offer it', () => {
    /**
     * QUEUE.dedupe, and this list is the surface where the two ids are
     * easiest to confuse. `data-track-id` differs per row (it is the FILE);
     * `data-recording-id` is IDENTICAL on every row, because every row here
     * is one encode of one recording. A member who plays the FLAC from this
     * list must not then get the 320 of it in the auto tail.
     */
    const s = section()
    const recs = [...s.matchAll(/data-recording-id="([^"]+)"/g)].map((m) => m[1])
    expect(recs).toHaveLength(2)
    expect(new Set(recs).size).toBe(1)
    expect(recs[0]).toBe(RECORDING_ID)
  })

  it('each play link carries the five data-* site.ts scrapes off it', () => {
    // Survive-list #7's contract, per row. Without these the queue entry
    // built from this link has a blank name — the exact bug the page's own
    // hero link was fixed for.
    const s = section()
    const links = s.match(/<a[^>]*class="play[^"]*"[^>]*>/g) ?? []
    expect(links.length).toBe(2)
    for (const a of links) {
      expect(a, a).toContain('data-artist=')
      expect(a, a).toContain('data-title=')
      expect(a, a).toContain('data-duration=')
      expect(a, a).toContain('data-bpm=')
      expect(a, a).toContain('data-key=')
    }
  })

  it('EACH row downloads ITS OWN file, through the existing route', () => {
    const s = section()
    expect(s).toContain(`href="/api/track/${FLAC_ID}/download"`)
    expect(s).toContain(`href="/api/track/${MP3_ID}/download"`)
  })

  it('each +Q names its own file and ships hidden', () => {
    // A queue control is client state with no server endpoint, so it must
    // not be visible without JS. revealQueueControls() unhides it by the
    // selector it already uses for every row — no new script.
    const s = section()
    const buttons = s.match(/<button[^>]*class="queueadd[^"]*"[^>]*>/g) ?? []
    expect(buttons.length).toBe(2)
    for (const b of buttons) expect(b, b).toContain('hidden')
    expect(s).toContain(`data-file-id="${MP3_ID}"`)
  })

  it('names the OTHER uploader, and links them', () => {
    // After the collapse this row may be the only place a member's
    // contribution to this recording still says their name.
    expect(section()).toContain('href="/member/mate"')
  })

  it('states the inferred bitrate with the caveat attached to it', () => {
    // 15,360,000 bytes over 384 s = 320 kbps. The `~` and the tooltip are
    // the contract: migration 21 refuses to store a DECLARED bitrate, and
    // this number is an average over the whole container.
    const s = section()
    expect(s).toContain('~320 kbps')
    expect(s).toContain('~1003 kbps')
    expect(s).toContain('Not the declared bitrate')
  })

  it('states sample rate and bit depth, which lived nowhere on this page', () => {
    const s = section()
    expect(s).toContain('44.1 kHz / 16-bit')
    // A lossy encode has no meaningful bit depth; the rate stands alone
    // rather than being padded with an invented 16.
    expect(s).toContain('44.1 kHz<')
  })

  it('adds NO data-queue-list — three encodes of one song is not a queue', () => {
    // Repeated from survive-list #6 at this scope on purpose: site.ts
    // scrapes every a.play inside such a container and queues them in
    // order. The repo-wide assertion above would catch it; this one says
    // why it must never appear HERE.
    expect(section()).not.toContain('data-queue-list')
  })

  it('draws its controls with SVG, never a text glyph', () => {
    const s = section()
    expect(s).toContain('<svg')
    expect(s).not.toContain('▶')
    expect(s).not.toContain('↓')
  })
})

/**
 * FORMATS.DELETE — the owner, 2026-08-13, verbatim: "the delete option is
 * something that lives on the formats section...you delete a particular
 * version...and you are allowed to delete the one that you own, if you own
 * any upload."
 *
 * What this file CAN prove is the whole authorisation surface, because the
 * conditional is server-side: a row this member may not destroy renders no
 * form, so the negative is a string that is absent from the HTML rather
 * than an element hidden by CSS.
 *
 * What it CANNOT prove is that the ⋮ opens a sheet with Delete in it, or
 * that pressing it removes exactly that file. Those are site.ts plus a real
 * POST, so the acceptance for them is the browser pass in
 * .superpowers/sdd/formats-delete-shots/.
 */
describe('formats — delete lives on the row, and only on rows you own', () => {
  /** One row's markup, addressed by the file it names. */
  const rowFor = (source: string, fileId: string): string => {
    const rows = source.split('<li class="formatrow"')
    const hit = rows.find((r) => r.includes(`data-track-id="${fileId}"`))
    expect(hit, `no format row for ${fileId}`).toBeDefined()
    return hit as string
  }
  const formatsOf = (source: string): string => {
    const start = source.indexOf('<section class="formats">')
    expect(start, 'formats section not rendered').toBeGreaterThan(-1)
    return source.slice(start, source.indexOf('</section>', start))
  }

  it('a member gets the form on THEIR row and on no other', () => {
    // The whole directive in one assertion. user-1 uploaded the FLAC;
    // user-2 uploaded the MP3; this member is not the platform owner.
    const s = formatsOf(htmlMember)
    expect(rowFor(s, FLAC_ID)).toContain('class="deleteform"')
    expect(rowFor(s, MP3_ID)).not.toContain('class="deleteform"')
  })

  it('a bystander gets no delete markup at all', () => {
    // Not one form, and not the explanatory note either: a line about a
    // control you do not have is noise.
    const s = formatsOf(htmlBystander)
    expect(s).not.toContain('deleteform')
    expect(s).not.toContain('Your contribution total does not change')
  })

  it('the platform owner gets it on both — the RPCs second account', () => {
    // upload_delete() admits the uploader OR is_owner(). The page renders
    // for exactly those two, so the control and the RPC cannot disagree.
    const s = formatsOf(html)
    expect(rowFor(s, FLAC_ID)).toContain('class="deleteform"')
    expect(rowFor(s, MP3_ID)).toContain('class="deleteform"')
  })

  it('each form posts to migration 33s route, for ITS OWN file', () => {
    // No new endpoint and no new RPC: the same upload_delete() the
    // page-level button called, aimed at a row instead of at a page.
    const s = formatsOf(html)
    expect(rowFor(s, FLAC_ID)).toContain(`action="/api/track/${FLAC_ID}/delete"`)
    expect(rowFor(s, MP3_ID)).toContain(`action="/api/track/${MP3_ID}/delete"`)
  })

  it('the confirm names the ENCODE, not the recording', () => {
    // Both rows are "A Very Long Title". A confirm that said only the
    // title would name neither of them, and the action is permanent.
    const mp3 = rowFor(formatsOf(html), MP3_ID)
    expect(mp3).toContain('MP3 copy of')
    expect(mp3).toContain('~320 kbps')
    expect(mp3).toContain('mp3.mp3')
    expect(mp3).toContain('This removes that file for everyone, permanently.')
    // Two encodes exist, so this one is not the last copy.
    expect(mp3).toContain('The other formats stay.')
  })

  it('it does not call someone elses file "your"', () => {
    // The platform owner is looking at mate's MP3. The apostrophe is
    // NOT entity-escaped — it sits inside a double-quoted attribute — so
    // this is the literal string a member reads in the dialog.
    expect(rowFor(formatsOf(html), MP3_ID)).toContain("Delete mate's MP3 copy")
    expect(rowFor(formatsOf(html), MP3_ID)).not.toContain('your MP3 copy')
  })

  it('deleting a SIBLING returns to the page you were on', () => {
    // The owner's actual case. The MP3 row carries the FLAC — this page —
    // so the delete lands back here with the row gone.
    expect(rowFor(formatsOf(html), MP3_ID))
      .toContain(`name="return_file" value="${FLAC_ID}"`)
  })

  it('deleting THIS page goes to the surviving encode', () => {
    // /track/<FLAC> 404s the instant the RPC commits, so returning to it
    // would answer a successful delete with an error page.
    expect(rowFor(formatsOf(html), FLAC_ID))
      .toContain(`name="return_file" value="${MP3_ID}"`)
  })

  it('every delete form carries data-astro-reload', () => {
    // Without it ClientRouter re-sends the body as multipart, the route's
    // urlencoded branch is missed, and the router NAVIGATES to a POST-only
    // URL — a 404 with the delete already committed. Enforced repo-wide by
    // astro-forms.test.ts; pinned here because this is the form where "it
    // looks broken but it actually happened" is unacceptable.
    const forms = formatsOf(html).match(/<form[^>]*class="deleteform"[^>]*>/g) ?? []
    expect(forms.length).toBe(2)
    for (const f of forms) expect(f, f).toContain('data-astro-reload')
  })

  it('the row opens the SHARED ⋮, and refuses whole-row tap', () => {
    // data-track-row is what openRowSheet scopes on; data-play-row would
    // make a stray tap play the row, and this row offers play, download
    // AND a permanent delete as equal choices.
    const s = formatsOf(html)
    expect((s.match(/data-track-row/g) ?? []).length).toBe(2)
    expect(s).not.toContain('data-play-row')
    expect((s.match(/class="rowmenu"/g) ?? []).length).toBe(2)
  })

  it('each row NAMES ITSELF for the sheet, with the filename in it', () => {
    // Every row here is the same recording, so the sheet's usual title
    // source labels both identically. The filename is what still differs
    // between two byte-similar copies.
    const s = formatsOf(html)
    expect(s).toContain('data-sheet-title="FLAC · flac.flac"')
    expect(s).toContain('data-sheet-title="MP3 · mp3.mp3"')
  })

  it('the ⋮ ships hidden, so the no-JS fallback is the row button', () => {
    // A sheet is client state with no server fallback. Without JS the
    // menu never appears, which is exactly why the row renders a real
    // form: `html.has-rowmenu` hides it only once the menu is real.
    const s = formatsOf(html)
    const menus = s.match(/<button[^>]*class="rowmenu"[^>]*>/g) ?? []
    expect(menus.length).toBe(2)
    for (const m of menus) expect(m, m).toContain('hidden')
    expect(s).toContain('<button type="submit" class="btn-danger btn-icon"')
  })

  it('states the promise the confirm does not — and only to whoever can act', () => {
    expect(formatsOf(html)).toContain('Your contribution total does not change')
  })
})

describe('the page-level danger zone is gone', () => {
  it('no .dangerzone section survives', () => {
    // Its job moved into the rows. A single button under a list of five
    // encodes cannot say which encode it means — it always meant the
    // page's own file, which is not the copy a member wants to remove.
    for (const source of [html, htmlMember, htmlBystander]) {
      expect(source).not.toContain('class="dangerzone"')
      expect(source).not.toContain('Delete this upload<')
      expect(source).not.toContain('Owner controls')
    }
  })

  it('there is exactly ONE delete form per deletable row and no extra', () => {
    // The page's own file appears in the Formats list as `is_current`, so
    // removing the page-level control took nothing away: the FLAC is still
    // deletable, from its own row.
    expect((html.match(/class="deleteform"/g) ?? []).length).toBe(2)
    expect((htmlMember.match(/class="deleteform"/g) ?? []).length).toBe(1)
    expect((htmlBystander.match(/class="deleteform"/g) ?? []).length).toBe(0)
  })
})
