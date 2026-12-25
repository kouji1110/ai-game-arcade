/** Which halves this browser has had on the screen long enough to read: a list of "slug:age" under one key, never sent anywhere. */
import { KNOWN_KEY } from '../storage-keys';

const MOST = 200;

export function parseHalves(raw: string | null | undefined): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]+:\d+(:[a-z]+)?$/.test(x)).slice(0, MOST) : [];
  } catch {
    return [];
  }
}
export function readHalves(): Set<string> {
  try {
    return new Set(parseHalves(localStorage.getItem(KNOWN_KEY)));
  } catch {
    return new Set();
  }
}
export function addHalf(id: string): void {
  try {
    localStorage.setItem(KNOWN_KEY, JSON.stringify([...readHalves().add(id)]));
  } catch {
    /* the lives can be read all the same */
  }
}

/** How many of the pairs ("a b,c d") are read on both sides. */
export const openedOf = (pairs: string, read: ReadonlySet<string>): number =>
  pairs.split(',').filter((pair) => pair.split(' ').every((half) => read.has(half))).length;

/** none: neither year has been read; one: half of it (which); both: the reader knows. */
export function stateOf(halves: readonly [string, string], read: ReadonlySet<string>): 'none' | 'both' | 0 | 1 {
  const [a, b] = [read.has(halves[0]), read.has(halves[1])];
  return a && b ? 'both' : a ? 0 : b ? 1 : 'none';
}

/** Which of `count` secrets can be read on the page itself that day (YYYY-MM-DD in Japan): all in turn, the first on 25 December 2026. */
export function turnOfDay(day: string, count: number): number {
  const n = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.UTC(2026, 11, 25)) / 86_400_000);
  return ((n % count) + count) % count;
}
