/**
 * One person's whole day in 「1440分の町」, to be read in one go (scripts/hitori-no-hi.ts): which minutes are theirs,
 * in order, how long nobody sees them in between, and which few windows get a picture.
 */
import type { Minute } from './machi-1440';

export interface Appearance {
  /** Minute of the day. */
  m: number;
  text: string;
  /** The others in the same window. */
  with: string[];
  /** Minutes since the one before; 0 for the first. */
  since: number;
}

export function lifeOfDay(day: readonly Minute[], who: string): Appearance[] {
  const own: Appearance[] = [];
  day.forEach((d, m) => {
    if (d.who.includes(who)) own.push({ m, text: d.text, with: d.who.filter((k) => k !== who), since: own.length ? m - own[own.length - 1]!.m : 0 });
  });
  return own;
}

/** All 24 hours, empty ones too: the hours are the ruler. */
export const byHour = (own: readonly Appearance[]): Appearance[][] =>
  Array.from({ length: 24 }, (_, h) => own.filter((a) => Math.floor(a.m / 60) === h));

export const clockFace = (m: number): string => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

export function lengthWords(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h ? `${h}時間` : ''}${m || !h ? `${m}分` : ''}`;
}

/** An absence long enough to be said in words. */
export const LONG_AWAY = 90;

/**
 * The minutes that get a picture of their window: spread over the whole day, at most one for every five or six, and in
 * each stretch one with company if there is one (two shadows are the better picture).
 */
export function pictured(own: readonly Appearance[], most = 8): Set<number> {
  const n = Math.min(most, Math.ceil(own.length / 6));
  return new Set(
    Array.from({ length: n }, (_, i) => {
      const part = own.slice(Math.floor((i * own.length) / n), Math.floor(((i + 1) * own.length) / n));
      return (part.find((a) => a.with.length) ?? part[Math.floor(part.length / 2)]!).m;
    }),
  );
}

/** Who stood in the same window at some minute, the most often first. */
export function companyOf(own: readonly Appearance[]): string[] {
  const times = new Map<string, number>();
  for (const a of own) for (const k of a.with) times.set(k, (times.get(k) ?? 0) + 1);
  return [...times].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}
