import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseResultHash } from '../src/lib/share';
import { good, orders } from '../scripts/otsuri-saki-free.mjs';

type Pay = { ok: boolean; reason?: string; after: number[]; change: number[]; out?: number[]; sum: number };
type Stop = { name: string; price: number; take?: number[]; back?: number[] | null; swap?: number[] };
type Day = { date: string; free?: boolean; best?: number; wallet: number[]; stops: Stop[] };
let L: any;
let S: { PIECES: number; pay(p: Stop, w: number[], o: number[]): Pay; ways(p: Stop, w: number[]): Pay[]; solve(s: Stop[], w: number[], at?: number): { best: number; path: number[][] } | null; stuck(p: Stop, w: number[]): boolean };
let T: { encode(h: number[], c: number): string; decode(t: string | undefined, n: number): { halts: number[]; coins: number } | null; story(h: number[], n: string[]): string; friends(m: string[], n: number): { halts: number[]; coins: number }[]; here(n: number[]): string; both(h: number[], c: number, f: { halts: number[]; coins: number }[]): string };
let all: Day[];
let days: Day[];
let free: Day[];

beforeAll(async () => {
  for (const f of ['logic', 'saki', 'saki-days', 'saki-tomo']) await import(`../public/play/otsuri/${f}.js`);
  ({ OtsuriLogic: L, OtsuriSaki: S, OtsuriDays: all, OtsuriTomo: T } = globalThis as any);
  days = all.filter((d) => !d.free);
  free = all.filter((d) => d.free);
});

/** Goes through a day with one habit; how many places were passed. */
function walk(day: Day, choose: (p: Stop, ways: Pay[]) => Pay): number {
  let w = day.wallet;
  for (const [k, p] of day.stops.entries()) {
    const ways = S.ways(p, w).filter((r) => !p.swap || r.out);
    if (ways.length) w = choose(p, ways).after;
    else if (!p.swap) return k;
  }
  return day.stops.length;
}
const pieces = (r: Pay) => L.pieces(r.out);
const few = (_: Stop, ws: Pay[]) => [...ws].sort((a, b) => pieces(a) - pieces(b) || a.sum - b.sum)[0]!;
const thin = (_: Stop, ws: Pay[]) => [...ws].sort((a, b) => L.coinCount(a.after) - L.coinCount(b.after) || pieces(a) - pieces(b))[0]!;
const exact = (p: Stop, ws: Pay[]) => ws.find((r) => r.sum === p.price) ?? few(p, ws);

describe('財布ひとつで年を越す', () => {
  it('every day can be done, with money left over, by paying as the answer says', () => {
    for (const d of days) {
      const r = S.solve(d.stops, d.wallet)!;
      expect(r, d.date).not.toBeNull();
      let w = d.wallet;
      for (const [k, out] of r.path.entries()) {
        const paid = S.pay(d.stops[k]!, w, out);
        expect(paid.ok, `${d.date} ${d.stops[k]!.name}`).toBe(true);
        w = paid.after;
      }
      expect(L.coinCount(w)).toBe(r.best);
      expect(L.total(w)).toBe(L.total(d.wallet) - d.stops.reduce((s, p) => s + p.price, 0));
    }
  });
  it('from the third day on none of three habits gets home; no day does it without looking ahead', () => {
    for (const [k, d] of days.entries()) {
      const done = [few, thin, exact].filter((h) => walk(d, h) === d.stops.length).length;
      expect(done, d.date).toBeLessThanOrEqual(k < 2 ? 1 : 0);
    }
  });
  it('the changing machine is needed on its day', () => {
    const d = days.find((x) => x.stops.some((p) => p.swap))!;
    expect(S.solve(d.stops.filter((p) => !p.swap), d.wallet)).toBeNull();
  });
  it('where the order is free, the memo from top to bottom never gets home, and few orders do', () => {
    expect(free.length).toBeGreaterThanOrEqual(5);
    for (const d of free) {
      const ok = good(d.stops, d.wallet) as { order: number[]; best: number }[];
      expect(ok.length, d.date).toBeGreaterThan(0);
      expect(ok.length / orders(d.stops).length, d.date).toBeLessThanOrEqual(0.34);
      expect(ok.some((o) => o.order.every((k, i) => k === i)), d.date).toBe(false);
      expect(Math.min(...ok.map((o) => o.best)), d.date).toBe(d.best);
      let w = d.wallet;
      const path = (S as any).solveFree(d.stops, w) as { at: number; out: number[] }[];
      expect(path.map((x) => x.at).sort()).toEqual(d.stops.map((_, k) => k));
      for (const x of path) {
        const paid = S.pay(d.stops[x.at]!, w, x.out);
        expect(paid.ok, `${d.date} ${d.stops[x.at]!.name}`).toBe(true);
        w = paid.after;
      }
    }
  });
  it('the count of days on the title is the count there is', () => {
    expect(readFileSync('public/play/otsuri/main.js', 'utf8')).toContain(`SAKI_DAYS = ${all.length};`);
    expect(readFileSync('public/play/otsuri/store.js', 'utf8')).toContain(`'/${all.length}日'`);
  });
  it('carries where a friend got stuck behind the day, in figures the page lets through', () => {
    for (const d of all) {
      const halts = d.stops.map((_, k) => (k === 1 ? 14 : k === 2 ? 3 : 0));
      const text = T.encode(halts, 7);
      expect(parseResultHash({ hash: `#saifu-hitotsu-de=1231-${text}` })).not.toBe('');
      expect(T.decode(text, d.stops.length)).toEqual({ halts: halts.map((n) => Math.min(n, 9)), coins: 7 });
      expect(T.decode(`${text}0`, d.stops.length)).toBeNull();
    }
    expect(T.decode(undefined, 4)).toBeNull();
    expect(T.story([0, 1, 0, 3], ['天ぷら屋', 'バス', 'そば屋', '神社'])).toBe('神社の前で3回、バスの前で1回止まって');
    expect(T.story([0, 0], ['花屋', '駅'])).toBe('1回も止まらずに');
  });
  it('carries the friend of a friend as well, and no third one', () => {
    const [one, two] = [T.encode([0, 2, 0, 1], 4), T.encode([3, 0, 0, 1], 12)];
    expect(parseResultHash({ hash: `#saifu-hitotsu-de=1231-${one}-${two}` })).not.toBe('');
    expect(T.friends([one, two, one], 4)).toEqual([{ halts: [0, 2, 0, 1], coins: 4 }, { halts: [3, 0, 0, 1], coins: 12 }]);
    expect(T.friends([one, '12'], 4)).toHaveLength(1);
    expect(T.friends(['', two], 4)).toEqual([]);
    expect(T.here([2, 1])).toBe('友だちもここで、2回と1回止まりました。');
    expect(T.here([0, 3])).toBe('その友だちもここで3回止まりました。');
    expect(T.both([1, 1], 5, T.friends([one, two], 4))).toBe('止まったのは、あなた2回、送ってくれた人3回、その友だち4回。小銭は、あなた5枚、送ってくれた人4枚、その友だち12枚。');
  });
  it('refuses what a place does not take', () => {
    const one = (i: number, n = 1) => L.DENOMS.map((_: number, k: number) => (k === i ? n : 0));
    const full = L.DENOMS.map(() => 12);
    const bus: Stop = { name: 'バス', price: 250, take: [3, 4, 5, 6], back: null };
    expect(S.pay(bus, full, one(3)).reason).toBe('exact');
    expect(S.pay(bus, full, one(2)).reason).toBe('kind');
    expect(S.pay(bus, full, one(4)).reason).toBe('short');
    const tens: Stop = { name: '券売機', price: 800, take: [2, 3, 4], back: [6] };
    expect(S.pay(tens, full, one(2)).change[6]).toBe(20);
    expect(S.pay({ ...tens, price: 795 }, full, one(2)).reason).toBe('nochange');
    expect(S.pay({ name: '店', price: 5 }, full, one(8, 11)).reason).toBe('many');
    expect(S.stuck(bus, one(2))).toBe(true);
  });
});
