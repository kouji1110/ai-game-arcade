import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIR = join(import.meta.dirname, '../public/play/yofuke-oden');
new Function(readFileSync(join(DIR, 'jouren.js'), 'utf8'))();
const J = (globalThis as any).Jouren;
const html = readFileSync(join(DIR, 'index.html'), 'utf8');
const logic = /==LOGIC==[^\n]*\n[^\n]*\n([\s\S]*?)\/\/ ==\/LOGIC==/.exec(html)![1];
const G = new Function(`${logic}; return { ING, mulberry32, newState, place, serve, endTurn, needsOf, isReady, isPeak, isBroken, scoop, pickSeat };`)();

/** いちばんを待って出す人。 */
function night(seed: number, book: any, first: boolean) {
  const rng = G.mulberry32(seed);
  const s = G.newState(rng, J.plan(book, rng, first));
  while (!s.over) {
    for (let c = 0; c < 9; c++) {
      const p = s.pot[c];
      if (!p) continue;
      if (G.isBroken(p)) G.scoop(s, c);
      else if (G.isPeak(p) || (G.isReady(p) && p.sim > G.ING[p.k].peak)) {
        // まだ聞いていない話の具だけを、常連に出す
        const seat = s.seats[G.pickSeat(s, p.k, null)];
        if (seat?.regular && book[seat.regular][p.k] === 2 && p.sim < G.ING[p.k].max) continue;
        const r = G.serve(s, c, null);
        if (r?.cust.regular) J.hear(book, r.cust.regular, r.k, r.peak);
      }
    }
    // 同じ具は2つまで。鍋に入れられない札は捨てる
    for (let c = 0; c < 9; c++) {
      const hi = s.hand.findIndex((k: string) => s.pot.filter((p: any) => p?.k === k).length < 2);
      if (!s.pot[c] && hi >= 0) G.place(s, hi, c);
    }
    if (s.hand.length > 3) s.hand.splice(0, s.hand.length - 3);
    G.endTurn(s);
  }
}

describe('常連帳', () => {
  it('has a half and the rest for every person and food, short enough for a phone', () => {
    for (const k of J.KINDS) {
      expect(J.FOODS[k].paper).toHaveLength(2);
      for (const p of J.PEOPLE) {
        const t = J.FOODS[k].talks[p.id];
        expect(t, `${k} ${p.id}`).toHaveLength(2);
        for (const x of t) expect(x.length, x).toBeLessThanOrEqual(62);
      }
    }
    expect(Object.keys(G.ING).sort()).toEqual([...J.KINDS].sort());
  });

  it('keeps the best of what was heard and opens the paper once', () => {
    const b = J.cleanBook({ yama: { daikon: 2, tamago: 9 }, nobody: {} });
    expect(b.yama).toEqual({ daikon: 2 });
    expect(J.hear(b, 'yama', 'daikon', false).level).toBe(0);
    for (const p of J.PEOPLE.slice(1, -1)) expect(J.hear(b, p.id, 'daikon', true).row).toBe(false);
    expect(J.hear(b, 'kado', 'daikon', false)).toMatchObject({ level: 1, row: false });
    expect(J.hear(b, 'kado', 'daikon', true)).toMatchObject({ level: 2, from: 1, row: true });
    expect(J.person(b, 'kado').name).toBe('角の席の人');
  });

  it('gives a waiting order before おまかせ, and never the same food twice', () => {
    const s = G.newState(G.mulberry32(1), []);
    const reg = { order: [], plated: [{ k: 'tamago' }], patience: 1, regular: 'yama' };
    s.seats = [reg, { order: ['daikon'], plated: [], patience: 9, regular: null }, null];
    expect(G.pickSeat(s, 'daikon', null)).toBe(1);
    expect(G.pickSeat(s, 'daikon', 0)).toBe(0);
    expect(G.pickSeat(s, 'tamago', null)).toBe(-1);
    expect(G.pickSeat(s, 'chikuwa', null)).toBe(0);
  });

  it('fills up over a fair number of nights of ordinary play', () => {
    const nights: number[] = [];
    for (let run = 0; run < 12; run++) {
      const book = J.cleanBook(null);
      let n = 0;
      while (J.total(book) < J.ALL && n < 80) {
        night(run * 1000 + n, book, n === 0);
        n++;
      }
      nights.push(n);
    }
    nights.sort((a, b) => a - b);
    expect(nights[6]).toBeGreaterThan(6);
    expect(nights[6]).toBeLessThan(30);
  });
});
