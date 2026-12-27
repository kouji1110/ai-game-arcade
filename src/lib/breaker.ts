/**
 * いま押したらブレーカーは落ちる？ (/tools/breaker/). Amperes at 100 V, the round figures power companies and shops give for
 * common sizes (1 A = 100 W). A house has one breaker for everything and one of 20 A for each room; the air conditioner has
 * a line of its own, the microwave oven only when the visitor says so. Pure; tested in tests/breaker.test.ts.
 */
export type Room = 'ue' | 'ima' | 'daidokoro' | 'senmen';
export interface Device {
  id: string;
  /** As short as its label on a phone. */
  name: string;
  /** What it is called in a sentence. */
  full?: string;
  room: Room;
  amp: number;
  /** How long it runs, in minutes. Without it, it stays on all day. */
  min?: number;
  /** On a line of its own, whatever else hangs in the room. */
  alone?: boolean;
  /** Never asked to be switched off. */
  keep?: boolean;
}

export const ROOMS: readonly { id: Room; name: string }[] = [
  { id: 'ue', name: '2階' },
  { id: 'ima', name: '居間' },
  { id: 'daidokoro', name: '台所' },
  { id: 'senmen', name: '洗面所とお風呂' },
];
export const ROOM_AMP = 20;
/** The lamps, the router, the boiler and whatever sleeps in its socket. */
export const BASE = 1.5;
export const CONTRACTS = [20, 30, 40, 50, 60] as const;

export const DEVICES: readonly Device[] = [
  { id: 'moufu', name: '電気毛布', room: 'ue', amp: 0.5 },
  { id: 'stove', name: 'ストーブ', full: '電気ストーブ', room: 'ue', amp: 10 },
  { id: 'iron', name: 'アイロン', room: 'ue', amp: 14, min: 15 },
  { id: 'eakon', name: 'エアコン', room: 'ima', amp: 6.6, alone: true },
  { id: 'kotatsu', name: 'こたつ', room: 'ima', amp: 5 },
  { id: 'tv', name: 'テレビ', room: 'ima', amp: 2.1 },
  { id: 'plate', name: '鉄板', full: 'ホットプレート', room: 'ima', amp: 13, min: 40 },
  { id: 'soji', name: '掃除機', room: 'ima', amp: 10, min: 10 },
  { id: 'reizoko', name: '冷蔵庫', room: 'daidokoro', amp: 2.5, keep: true },
  { id: 'range', name: 'レンジ', full: '電子レンジ', room: 'daidokoro', amp: 15, min: 5 },
  { id: 'kettle', name: 'ケトル', full: '電気ケトル', room: 'daidokoro', amp: 12, min: 5 },
  { id: 'suihan', name: '炊飯器', room: 'daidokoro', amp: 13, min: 50 },
  { id: 'toaster', name: 'トースター', room: 'daidokoro', amp: 10, min: 4 },
  { id: 'dryer', name: 'ドライヤー', room: 'senmen', amp: 12, min: 10 },
  { id: 'kansou', name: '乾燥機', full: '洗濯乾燥機', room: 'senmen', amp: 13, min: 120 },
];
export const deviceOf = (id: string): Device => {
  const d = DEVICES.find((x) => x.id === id);
  if (!d) throw new Error(`no device ${id}`);
  return d;
};

export interface House {
  amp: number;
  /** The microwave oven has a line of its own. */
  rangeAlone: boolean;
  /** Amperes off the labels of the things at home, in place of the usual ones. */
  own?: Readonly<Record<string, number>>;
}
/** What a label may say, in watts: under this nobody needs a breaker, above it no plug would do. */
export const WATTS = { min: 10, max: 3000 } as const;
/** The number on a label as somebody types it (「１２００Ｗ」, 「1,200」), or null. */
export function wattsOf(text: string): number | null {
  const n = Number(text.normalize('NFKC').replace(/[\s,]|W$/gi, '') || NaN);
  return Number.isFinite(n) && n >= WATTS.min && n <= WATTS.max ? Math.round(n) : null;
}
/** What was kept in the browser, without anything that is not a device or a sensible number. */
export function ownOf(text: string | null): Record<string, number> {
  try {
    const kept = JSON.parse(text ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(DEVICES.flatMap(({ id }) => (typeof kept?.[id] === 'number' && wattsOf(String(kept[id])) ? [[id, kept[id]]] : [])));
  } catch {
    return {};
  }
}

export const SCENES: readonly { name: string; amp: number; on: readonly string[] }[] = [
  { name: '元日の朝', amp: 30, on: ['reizoko', 'eakon', 'kotatsu', 'tv', 'moufu'] },
  { name: '夕飯のしたく', amp: 40, on: ['reizoko', 'eakon', 'tv', 'suihan', 'stove'] },
  { name: 'お風呂あがり', amp: 40, on: ['reizoko', 'eakon', 'kotatsu', 'tv', 'kansou'] },
];

const tidy = (n: number) => Math.round(n * 10) / 10;
const isAlone = (d: Device, h: House) => d.alone === true || (d.id === 'range' && h.rangeAlone);

export const ampOf = (id: string, h?: Pick<House, 'own'>): number => h?.own?.[id] ?? deviceOf(id).amp;
export const total = (on: Iterable<string>, h?: Pick<House, 'own'>): number => tidy([...on].reduce((s, id) => s + ampOf(id, h), BASE));
export const roomLoad = (on: Iterable<string>, room: Room, h: House): number =>
  tidy([...on].map(deviceOf).filter((d) => d.room === room && !isAlone(d, h)).reduce((s, d) => s + ampOf(d.id, h), 0));

export interface Trip {
  /** The whole house, or the one room. */
  where: 'ie' | Room;
  load: number;
  limit: number;
}
/** What goes dark with these running, or null. The house goes before the room. */
export function trip(on: Iterable<string>, h: House): Trip | null {
  const ids = [...on];
  const all = total(ids, h);
  if (all > h.amp) return { where: 'ie', load: all, limit: h.amp };
  for (const { id } of ROOMS) {
    const load = roomLoad(ids, id, h);
    if (load > ROOM_AMP) return { where: id, load, limit: ROOM_AMP };
  }
  return null;
}

/** The one running thing that is enough to switch off, the smallest first. */
export function stopOne(on: Iterable<string>, h: House): Device[] {
  const ids = [...on];
  return ids.map(deviceOf).filter((d) => !d.keep && !trip(ids.filter((x) => x !== d.id), h)).toSorted((a, b) => ampOf(a.id, h) - ampOf(b.id, h));
}

export interface Job {
  id: string;
  min: number;
}
export interface Step {
  at: number;
  /** Which jobs have just ended: the sign to begin. Empty at the start. */
  after: string[];
  begin: string[];
}
export interface Plan {
  steps: Step[];
  length: number;
  /** One after the other, never two at once. */
  slow: number;
  /** What has to be off meanwhile, of the things that stay on. */
  off: string[];
}

function orders(n: number): number[][] {
  const first = Array.from({ length: n }, (_, i) => i);
  if (n > 6) {
    // Too many to try all: a few thousand shuffles, always the same ones.
    let seed = 7;
    const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    return Array.from({ length: 1500 }, () => first.toSorted(() => next() - 0.5));
  }
  const out: number[][] = [];
  const go = (head: number[], rest: number[]) => {
    if (rest.length === 0) out.push(head);
    rest.forEach((x, i) => go([...head, x], rest.toSpliced(i, 1)));
  };
  go([], first);
  return out;
}

/** The shortest way through all jobs without a dark house. `stay` is what runs all the time. */
export function plan(jobs: readonly Job[], stay: readonly string[], h: House): Plan | null {
  if (jobs.length === 0) return null;
  const fits = (rest: readonly string[]) => jobs.every((j) => !trip([...rest, j.id], h)) && !trip(rest, h);
  const loose = stay.filter((id) => !deviceOf(id).keep);
  const amps = (ids: readonly string[]) => ids.reduce((s, id) => s + ampOf(id, h), 0);
  const sets = Array.from({ length: 2 ** loose.length }, (_, bits) => loose.filter((_, i) => bits & (1 << i)))
    .toSorted((a, b) => a.length - b.length || amps(a) - amps(b));
  const off = sets.find((s) => fits(stay.filter((id) => !s.includes(id))));
  if (!off) return null;
  const rest = stay.filter((id) => !off.includes(id));

  let best: { start: number[]; end: number; sum: number } | null = null;
  for (const order of orders(jobs.length)) {
    const start = jobs.map(() => -1);
    for (const i of order) {
      const placed = order.filter((k) => start[k]! >= 0);
      const times = [0, ...placed.map((k) => start[k]! + jobs[k]!.min)].toSorted((a, b) => a - b);
      start[i] = times.find((t) => {
        const until = t + jobs[i]!.min;
        // The load only grows where a job begins, so those moments are enough.
        return [t, ...placed.map((k) => start[k]!).filter((s) => s > t && s < until)].every((m) =>
          !trip([...rest, jobs[i]!.id, ...placed.filter((k) => start[k]! <= m && m < start[k]! + jobs[k]!.min).map((k) => jobs[k]!.id)], h));
      })!;
    }
    const end = Math.max(...jobs.map((j, i) => start[i]! + j.min));
    const sum = start.reduce((a, b) => a + b, 0);
    if (!best || end < best.end || (end === best.end && sum < best.sum)) best = { start, end, sum };
  }
  const { start, end } = best!;
  const steps = [...new Set(start)].toSorted((a, b) => a - b).map((at) => ({
    at,
    after: at === 0 ? [] : jobs.filter((j, i) => start[i]! + j.min === at).map((j) => j.id),
    begin: jobs.filter((_, i) => start[i] === at).map((j) => j.id),
  }));
  return { steps, length: end, slow: jobs.reduce((s, j) => s + j.min, 0), off };
}

/** One more thing switched off, when that ends it all much sooner. */
export function sooner(jobs: readonly Job[], stay: readonly string[], h: House, now: Plan): { off: string; length: number } | null {
  const tries = stay.filter((id) => !deviceOf(id).keep && !now.off.includes(id))
    .map((off) => ({ off, length: plan(jobs, stay.filter((id) => id !== off && !now.off.includes(id)), h)?.length ?? now.length }))
    .toSorted((a, b) => a.length - b.length || ampOf(a.off, h) - ampOf(b.off, h));
  return tries[0] && tries[0].length <= now.length - 5 ? tries[0] : null;
}

export const names = (ids: readonly string[]) => ids.map((id) => deviceOf(id).full ?? deviceOf(id).name).join('と');
export const minutes = (n: number) => (n >= 60 ? `${Math.floor(n / 60)}時間${n % 60 ? `${n % 60}分` : ''}` : `${n}分`);
export const cue = (s: Step) => (s.after.length ? `${names(s.after)}が止まったら` : 'はじめに');

/** What is sent to the family. */
export function planText(p: Plan, h: House): string {
  return [
    `ブレーカーを落とさない順番（${h.amp}Aの家）`,
    ...(p.off.length ? [`${names(p.off)}は切っておく`] : []),
    ...p.steps.map((s) => `・${cue(s)} → ${names(s.begin)}`),
    `ぜんぶで${minutes(p.length)}`,
  ].join('\n');
}
