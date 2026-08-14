// src/lib/track-formats.ts
// localchune — MIT licensed. See LICENSE.
// NOTE: the distributed combination is AGPL-3.0 because the analysis
// worker includes Essentia. LICENSE explains why.

/**
 * THE FORMATS SECTION on /track/[id] — the pure half.
 *
 * OWNER, 2026-08-08: "no way to select the format to play....instead what
 * should happen is each track detail page should show all the different
 * formats available."
 *
 * Migration 38's `track_formats(uuid)` answers WHICH files. This module
 * answers HOW EACH ONE READS, and it holds no DOM and no network so the
 * whole vocabulary is unit-testable.
 *
 * NOTHING HERE SORTS. The server ordered the list (preferred first, then
 * tier, then inferred bitrate) and re-deciding it in the client is how two
 * surfaces come to disagree about which encode is best. The row order this
 * module sees is the row order it renders.
 */

// The size string comes from the one module that owns it, so a confirm
// dialog and the row it names can never round 25.1 MB two ways.
import { formatBytes } from './format'

/** One row of `track_formats(uuid)`, migration 38. A strict subset of
 *  pool_get's vocabulary plus the four technical columns pool_tracks does
 *  not carry (codec, sample_rate, bit_depth, channels) — and no raw_tags
 *  and no r2_key, because the function returns neither. */
export type TrackFormat = {
  file_id: string
  track_id: string | null
  uploaded_by: string
  uploader_name: string
  original_filename: string
  display_artist: string | null
  display_title: string
  container: string | null
  codec: string | null
  sample_rate: number | null
  bit_depth: number | null
  channels: number | null
  byte_size: number
  duration_ms: number | null
  bpm: number | null
  key_camelot: string | null
  key_open: string | null
  key_musical: string | null
  quality_tier: number | null
  quality_score: number | null
  lossy_ancestor: string | null
  meas_cutoff_hz: number | null
  created_at: string
  /** `track_face_file()`'s verdict (migration 34), surfaced as a boolean.
   *  The row the collapsed surfaces show; labelled "preferred" here. */
  is_face: boolean
  /** The file whose page this is. */
  is_current: boolean
}

/**
 * THE HEADLINE WORD FOR A ROW: FLAC, MP3, M4A, AAC…
 *
 * The CONTAINER leads, not the codec, because the container is what a
 * member's file manager, DJ software and ears all call the thing — "the
 * flac" and "the 320" are how the owner asked the question. The codec is
 * shown beside it only when it says something the container did not: an
 * `.m4a` holding AAC is an m4a to everyone, but an `.m4a` holding ALAC is a
 * lossless file wearing a lossy-looking extension, and that is worth a
 * word.
 *
 * Upper-cased, and never invented: a file whose analysis has not written a
 * container yet reads as the honest em dash rather than being guessed at
 * from the filename. Migration 21's discipline, applied to a label.
 */
export function formatName(container: string | null, codec: string | null): string {
  // Both coalesced ONCE, before either is read. An earlier draft tested
  // `codec.trim()` inside the container-missing branch and threw on a row
  // that simply had no codec key — the exact failure a page must not have,
  // because the seed for it is "an old file the analyser never finished".
  const c = (container ?? '').trim()
  const cod = (codec ?? '').trim().toUpperCase()
  if (c === '') return cod === '' ? '—' : cod
  const box = c.toUpperCase()
  // Same word twice ("MP3 · mp3") is noise. So is the pairing everybody
  // already assumes: m4a/aac, ogg/vorbis, flac/flac, wav/pcm.
  const IMPLIED: Record<string, string[]> = {
    M4A: ['AAC'], MP4: ['AAC'], OGG: ['VORBIS'], OPUS: ['OPUS'],
    FLAC: ['FLAC'], WAV: ['PCM_S16LE', 'PCM_S24LE', 'PCM'], AIFF: ['PCM'],
    MP3: ['MP3'],
  }
  if (cod === '' || cod === box || (IMPLIED[box] ?? []).includes(cod)) return box
  return `${box} · ${cod}`
}

/**
 * THE BITRATE, INFERRED — and the word "inferred" is load-bearing.
 *
 * Migration 21 dropped `files.bitrate_kbps` and stated why: the only number
 * available from a container is the DECLARED bitrate, and declared bitrate
 * lies — a 128 kbps transcode remuxed as 320 still declares 320. Nothing
 * re-adds it.
 *
 * This is a different number. Real bytes counted at upload, divided by the
 * real duration the analyser measured. It cannot lie about the file's size,
 * but it is an AVERAGE over the whole container — the tag block and any
 * embedded artwork are in the numerator — so a three-minute MP3 with a 2 MB
 * cover reads high. It is therefore rendered with a `~` and the word
 * "avg", never as a spec.
 *
 * Returns null rather than a number when there is nothing honest to divide:
 * a file with no measured duration has no average bitrate, and 0 would be a
 * claim.
 */
export function inferredBitrateKbps(
  byteSize: number, durationMs: number | null,
): number | null {
  if (!Number.isFinite(byteSize) || byteSize <= 0) return null
  if (durationMs === null || !Number.isFinite(durationMs) || durationMs <= 0) return null
  // bytes * 8 bits / (ms / 1000) s = bits per second; / 1000 = kbps.
  return Math.round((byteSize * 8) / durationMs)
}

/** The same figure as a string, with the two marks that say "approximate".
 *  One function so the `~` and the unit cannot be typed differently on two
 *  surfaces. */
export function formatBitrate(byteSize: number, durationMs: number | null): string {
  const kbps = inferredBitrateKbps(byteSize, durationMs)
  return kbps === null ? '—' : `~${kbps} kbps`
}

/** Why the figure carries a `~`. Attached to the number as a tooltip so the
 *  caveat travels with the claim instead of living in a legend. */
export const BITRATE_TITLE =
  'Average over the whole file: size divided by duration, so tags and embedded artwork count toward it. Not the declared bitrate — a transcode can declare anything.'

/**
 * Sample rate and bit depth, as one field, because they are read as one
 * fact ("44.1 kHz / 16-bit"). A lossy encode has no meaningful bit depth
 * and the analyser leaves it null; the field then shows the rate alone
 * rather than inventing 16.
 */
export function formatSampleFormat(
  sampleRate: number | null, bitDepth: number | null,
): string {
  const rate = typeof sampleRate === 'number' && sampleRate > 0
    ? `${(sampleRate / 1000).toFixed(sampleRate % 1000 === 0 ? 0 : 1)} kHz`
    : null
  const depth = typeof bitDepth === 'number' && bitDepth > 0 ? `${bitDepth}-bit` : null
  if (rate === null && depth === null) return '—'
  return [rate, depth].filter((s) => s !== null).join(' / ')
}

/** Mono/stereo, spelled out; anything else says how many. Null stays an
 *  em dash — an unanalysed file has no channel count, and "stereo" would
 *  be a guess. */
export function formatChannels(channels: number | null): string {
  if (typeof channels !== 'number' || channels <= 0) return '—'
  if (channels === 1) return 'mono'
  if (channels === 2) return 'stereo'
  return `${channels} ch`
}

/**
 * SHOULD THE SECTION RENDER AT ALL?
 *
 * Yes for one row as well as for many, and this is a decision rather than
 * an oversight. The owner's ask was "show all the different formats
 * available" — for a single-file recording the honest answer to that is
 * "one: FLAC, tier 5, 30.1 MB", which is information the page did not
 * otherwise state in one place (container and size live in Source quality,
 * sample rate and bit depth lived NOWHERE before this section). A member
 * who is deciding whether to download needs the same row either way, and a
 * section that vanishes for some tracks teaches nobody where to look.
 *
 * NO for an empty list, which is not the same case. Zero rows means the
 * RPC found nothing pool-visible — a tombstoned or unanalysed seed — and a
 * heading over an empty box would be the page saying "there are formats"
 * when there are none.
 */
export function showFormats(rows: TrackFormat[]): boolean {
  return rows.length > 0
}

/** The queue entry a Formats row plays is THAT file, not the page's file.
 *  Named here so the page and its test agree on the contract site.ts
 *  scrapes: `a.play[data-track-id]` carrying its own five data-* values. */
export function formatPlayHref(fileId: string): string {
  return `/track/${fileId}`
}

/** Per-row download reuses the route every other surface uses. */
export function formatDownloadHref(fileId: string): string {
  return `/api/track/${fileId}/download`
}

/** Per-row delete reuses migration 33's route, unchanged. Nothing new is
 *  implemented for a Formats row: the same `upload_delete(file_id)` the
 *  page-level button called is the same call this row makes. */
export function formatDeleteAction(fileId: string): string {
  return `/api/track/${fileId}/delete`
}

/**
 * WHO MAY DELETE THIS ROW.
 *
 * `upload_delete()` (migration 33) admits exactly two accounts: the file's
 * own uploader, and the platform owner. This is that rule, restated where
 * the markup is decided, so the control and the RPC can never disagree
 * about who may press it.
 *
 * It is a SERVER-SIDE conditional and the caller must use it as one. A row
 * the member may not delete renders no form at all — there is nothing to
 * un-hide in devtools, nothing for a screen reader to read out and then
 * refuse, and no sheet entry, because the sheet is built by reading the
 * row (see openRowSheet).
 *
 * A null member id can never match a uuid, so a signed-out request (which
 * middleware already refuses) falls through to the owner test alone.
 */
export function canDeleteFormat(
  row: Pick<TrackFormat, 'uploaded_by'>,
  memberId: string | null | undefined,
  isPlatformOwner: boolean,
): boolean {
  if (isPlatformOwner) return true
  return memberId !== null && memberId !== undefined && memberId === row.uploaded_by
}

/**
 * THE NAME OF ONE ENCODE, for the sheet's heading and the ⋮'s accessible
 * name.
 *
 * The FILENAME is in it, and that is the whole reason this function exists
 * rather than the row borrowing `display_title`. Every row in this list is
 * the same recording, so the title identifies none of them; the owner's
 * own pool holds a recording with TWO MP3s of near-identical size, tier and
 * duration, where even "MP3 · 25 MB" reads the same twice. The original
 * filename is the one field that still differs, and it is the field a
 * member can match against their own disk.
 *
 * Falls back to the size when a file somehow carries no filename, because
 * a heading that reads "MP3 · " is worse than an approximate one.
 */
export function formatSheetTitle(
  row: Pick<TrackFormat, 'container' | 'codec' | 'original_filename' | 'byte_size'>,
): string {
  const name = formatName(row.container, row.codec)
  const file = (row.original_filename ?? '').trim()
  return `${name} · ${file === '' ? formatBytes(row.byte_size) : file}`
}

/**
 * THE CONFIRM NAMES THE ENCODE, NEVER THE RECORDING.
 *
 * "Delete your upload of Blue Monday?" was true of the page-level button,
 * which acted on the one file the page was about. It is a lie on a list
 * where five rows are all Blue Monday — a member reading it cannot tell
 * which of the five is about to go, and the answer is permanent.
 *
 * So the sentence carries the four facts that separate one row from
 * another: what it is, how big it is, roughly what bitrate, and what it is
 * called. The last one is what disambiguates two byte-similar copies.
 *
 * THE SOLE-COPY CASE GETS ITS OWN SENTENCE. Deleting the last remaining
 * file of a recording removes the recording from every surface, including
 * other members' crates. That is a different consequence from "one of
 * three encodes goes", and a confirm that reads identically for both is a
 * confirm that has stopped informing anybody.
 *
 * The platform owner acting on someone else's file gets copy that does not
 * call it "your" — the same distinction migration 33's page-level button
 * already drew.
 */
export function formatDeleteConfirm(
  row: Pick<TrackFormat,
    'container' | 'codec' | 'original_filename' | 'byte_size' | 'duration_ms'
    | 'display_title' | 'uploader_name'>,
  opts: { mine: boolean; soleCopy: boolean },
): string {
  const what = formatName(row.container, row.codec)
  const whose = opts.mine ? 'your' : `${row.uploader_name}'s`
  const facts = [
    formatBytes(row.byte_size),
    formatBitrate(row.byte_size, row.duration_ms),
    (row.original_filename ?? '').trim(),
  ].filter((s) => s !== '' && s !== '—').join(', ')
  const tail = opts.soleCopy
    ? 'It is the only copy left, so the recording goes with it.'
    : 'The other formats stay.'
  return `Delete ${whose} ${what} copy of ${row.display_title}? ${facts}. `
    + `This removes that file for everyone, permanently. ${tail}`
}

/** The accessible name of the row's own delete control, and of the sheet
 *  entry that replaces it. Same words in both places, from one function. */
export const DELETE_LABEL = 'Delete this upload'

export function formatDeleteAriaLabel(
  row: Pick<TrackFormat, 'container' | 'codec' | 'original_filename' | 'byte_size'>,
): string {
  return `${DELETE_LABEL} — ${formatSheetTitle(row)}`
}

/**
 * WHERE THE MEMBER LANDS AFTER THIS ROW IS DELETED.
 *
 * Returns a FILE ID, never a URL — the route builds `/track/<id>` from it,
 * so a hidden field on this form can never become an open redirect.
 *
 * Two cases, and they are not the same:
 *
 *   - deleting a SIBLING row: the page's own file is untouched, so the
 *     member goes back to the page they were on and the row is simply
 *     gone. That is the answer to "I deleted one of my two copies", which
 *     is the case the owner actually has. `is_current` is the row the RPC
 *     itself marked as this page's file — not a re-derivation of it.
 *   - deleting the row that IS this page: `/track/<that id>` 404s the
 *     moment the RPC commits (pool_get excludes the tombstone for
 *     everyone, including the person who just pressed the button). The
 *     next-best page is the recording's best surviving encode, which is
 *     the first row of this very list that is not the one going away —
 *     the list is already ordered preferred-first by migration 38, and
 *     nothing re-sorts it.
 *
 * Null when there is no survivor at all. The route reads null as "send
 * them to /uploads", which is where migration 33's route has always sent
 * them and the one surface that still shows the tombstone, labelled.
 */
export function formatReturnFile(
  rows: readonly TrackFormat[], row: Pick<TrackFormat, 'file_id'>,
): string | null {
  const current = rows.find((r) => r.is_current)
  if (current !== undefined && current.file_id !== row.file_id) return current.file_id
  return rows.find((r) => r.file_id !== row.file_id)?.file_id ?? null
}
