/**
 * 「開いた時刻で読める部分が変わる」小説のための決まり。
 *
 * The text is split into six parts, one per band of the reader's own clock. A part opens while
 * its band is current, and stays open on this device once read (`aga-hours`).
 */
export const HOURS_KEY = 'aga-hours';

export interface HourBand {
  id: string;
  /** First hour of the band (0–23), inclusive. */
  from: number;
  /** Hour the band ends, exclusive (1–24). */
  to: number;
  name: string;
}

export const BANDS: readonly HourBand[] = [
  { id: 'shinya', from: 0, to: 4, name: '深夜' },
  { id: 'souchou', from: 4, to: 7, name: '早朝' },
  { id: 'asa', from: 7, to: 11, name: '朝' },
  { id: 'hiru', from: 11, to: 15, name: '昼' },
  { id: 'yuugata', from: 15, to: 19, name: '夕方' },
  { id: 'yoru', from: 19, to: 24, name: '夜' },
];

/** The band that contains `hour` (0–23). */
export function bandAt(hour: number): HourBand {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  return BANDS.find((b) => h >= b.from && h < b.to)!;
}

/** 「4時〜7時」 */
export function bandRange(band: HourBand): string {
  return `${band.from}時〜${band.to}時`;
}

/** Which bands of which story have been read: `{ [storyId]: bandId[] }`. Tolerates junk. */
export function parseHours(raw: string | null): Record<string, string[]> {
  try {
    const data: unknown = JSON.parse(raw ?? '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const ids = new Set(BANDS.map((b) => b.id));
    const out: Record<string, string[]> = {};
    for (const [story, bands] of Object.entries(data)) {
      if (!Array.isArray(bands)) continue;
      const valid = [...new Set(bands.filter((b): b is string => typeof b === 'string' && ids.has(b)))];
      if (valid.length) out[story] = valid;
    }
    return out;
  } catch {
    return {};
  }
}

/** Adds `bandId` to the read bands of `storyId`. Returns a new object. */
export function markHour(seen: Record<string, string[]>, storyId: string, bandId: string): Record<string, string[]> {
  const current = seen[storyId] ?? [];
  if (current.includes(bandId)) return seen;
  return { ...seen, [storyId]: [...current, bandId] };
}

/**
 * When the reader could next open something new: the start of the nearest band after `hour`
 * that is not read yet. Undefined when every band is read.
 */
export function nextUnread(hour: number, read: readonly string[]): { band: HourBand; inHours: number } | undefined {
  const now = bandAt(hour);
  const i = BANDS.indexOf(now);
  for (let step = 1; step <= BANDS.length; step++) {
    const band = BANDS[(i + step) % BANDS.length];
    if (read.includes(band.id)) continue;
    const inHours = (band.from - Math.floor(hour) + 24) % 24 || 24;
    return { band, inHours };
  }
  return undefined;
}
