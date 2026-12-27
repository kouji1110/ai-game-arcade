import { beforeAll, describe, expect, it } from 'vitest';

type Pay = { ok: boolean; reason?: string; after: number[]; change: number[]; out?: number[]; sum: number };
type Stop = { name: string; price: number; take?: number[]; back?: number[] | null; swap?: number[] };
type Day = { date: string; wallet: number[]; stops: Stop[] };
let L: any;
let S: { PIECES: number; pay(p: Stop, w: number[], o: number[]): Pay; ways(p: Stop, w: number[]): Pay[]; solve(s: Stop[], w: number[], at?: number): { best: number; path: number[][] } | null; stuck(p: Stop, w: number[]): boolean };
let days: Day[];

beforeAll(async () => {
  for (const f of ['logic', 'saki', 'saki-days']) await import(`../public/play/otsuri/${f}.js`);
  ({ OtsuriLogic: L, OtsuriSaki: S, OtsuriDays: days } = globalThis as any);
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
