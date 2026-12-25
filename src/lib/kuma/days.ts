/**
 * くまの夢 (/kuma/), 2 to 11 January 2027. A bear sleeps through the winter; every visitor may lay one of twelve things beside
 * its pillow, one a day, and the next morning all that was laid there stands in its dream. The fewer people come, the more one
 * thing does, so nobody is counted and nothing is decided by majority. The day turns at midnight, Japan time.
 */
export const FIRST = '2027-01-02';
/** The morning it wakes up. Things can be laid down until the evening before. */
export const LAST = '2027-01-11';
const DAY = 86_400_000;

/** Their ids are in the database: never rename one or take one out. */
export const THINGS = [
  { id: 'mikan', name: 'みかん' },
  { id: 'tebukuro', name: '片方だけの手袋' },
  { id: 'tokei', name: '目ざまし時計' },
  { id: 'nagagutsu', name: '左の長ぐつ' },
  { id: 'futa', name: 'なべのふた' },
  { id: 'kitte', name: '切手' },
  { id: 'banana', name: 'バナナ' },
  { id: 'mushimegane', name: '虫めがね' },
  { id: 'taiko', name: 'たいこ' },
  { id: 'hasami', name: '洗たくばさみ' },
  { id: 'makura', name: '2つめの枕' },
  { id: 'botan', name: '「押すな」と書いたボタン' },
] as const;
export type ThingId = (typeof THINGS)[number]['id'];
export const nameOf = (id: ThingId): string => THINGS.find((t) => t.id === id)!.name;
export const isThing = (v: unknown): v is ThingId => THINGS.some((t) => t.id === v);

/** The date in Japan. */
export const dayOf = (ms: number): string => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);
export const dayAfter = (day: string, n = 1): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
/** 0 on the first morning, 9 on the last. */
export const indexOf = (day: string): number => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${FIRST}T00:00:00Z`)) / DAY);
export const DAYS: readonly string[] = Array.from({ length: indexOf(LAST) + 1 }, (_, i) => dayAfter(FIRST, i));

/** before: shut · asleep: something can be laid down · awake: it is over, everything can be read. */
export type Phase = 'before' | 'asleep' | 'awake';
export const phaseOf = (day: string): Phase => (day < FIRST ? 'before' : day < LAST ? 'asleep' : 'awake');

/** What lay there on each day, in the order of THINGS, without how often. */
export type Laid = Readonly<Record<string, readonly ThingId[]>>;
export function parseLaid(value: unknown): Laid {
  const days = (value as { days?: unknown } | null)?.days;
  if (!days || typeof days !== 'object') return {};
  return Object.fromEntries(Object.entries(days).filter(([d]) => DAYS.includes(d)).map(([d, list]) => [d, THINGS.map((t) => t.id).filter((id) => Array.isArray(list) && list.includes(id))]));
}

/** This browser's own things: { "2027-01-02": "mikan", … } */
export function parseMine(raw: string | null): Readonly<Record<string, ThingId>> {
  try {
    const v: unknown = JSON.parse(raw ?? '');
    if (!v || typeof v !== 'object') return {};
    return Object.fromEntries(Object.entries(v).filter((e): e is [string, ThingId] => DAYS.includes(e[0]) && isThing(e[1])));
  } catch {
    return {};
  }
}
