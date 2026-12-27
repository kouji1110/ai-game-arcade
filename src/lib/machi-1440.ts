/**
 * 「1440分の町」 (public/art/machi-1440/): one line for each minute of the day. The words are in its `day.js`, the names
 * in its `who.js`; this reads both as text for the foot of every page (src/pages/gallery/ima/) and for the test.
 */
export interface Minute {
  /** One or two letters of who.js. */
  who: string[];
  text: string;
}

export function dayOf(source: string): Minute[] {
  const day: Minute[] = [];
  let hour = 0;
  for (const line of source.slice(source.indexOf('`') + 1, source.lastIndexOf('`')).split('\n')) {
    if (line.startsWith('# ')) hour = Number(line.slice(2));
    const m = /^(\d\d) (\S+) (.+)$/.exec(line);
    if (m) day[hour * 60 + Number(m[1])] = { who: [...m[2]!], text: m[3]! };
  }
  return day;
}

export function namesOf(source: string): Map<string, string> {
  return new Map([...source.matchAll(/^ {4}(\S): \{ n: '([^']+)'/gm)].map((m) => [m[1]!, m[2]!]));
}

/** What the foot of a page gets for one hour: who, and what happens. */
export type Hour = [string, string][];
export const hourOf = (day: readonly Minute[], names: ReadonlyMap<string, string>, hour: number): Hour =>
  day.slice(hour * 60, hour * 60 + 60).map(({ who, text }) => [who.map((k) => names.get(k)).join('と'), text]);

/** Hour and minute in Japan. */
export const minuteInJapan = (ms: number): { h: number; m: number } => {
  const d = new Date(ms + 9 * 3600e3);
  return { h: d.getUTCHours(), m: d.getUTCMinutes() };
};
