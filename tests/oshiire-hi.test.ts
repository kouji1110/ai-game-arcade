/** 押し入れにしまう「つかう日の順」: 日の順に出せること、日が本当に効くこと。前からの押し入れが変わらないこと。 */
import { createHash } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let G: any, H: any;
beforeAll(async () => {
  await import('../public/play/oshiire/gen.js');
  await import('../public/play/oshiire/hi.js');
  ({ OshiireGen: G, OshiireHi: H } = globalThis as unknown as { OshiireGen: unknown; OshiireHi: unknown });
});

/** 作ったときの詰め方を、そのまま盤にする */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function packed(p: any) {
  const board = G.emptyBoard(p.w, p.h);
  for (const piece of p.pieces) for (const [x, y] of piece.solution) board.cells[y * p.w + x] = piece.id;
  return board;
}

describe('oshiire: the day each parcel is taken out', () => {
  it('leaves the numbered and daily cupboards of the other modes exactly as they were', () => {
    const all: unknown[] = [];
    for (const l of [1, 3, 5, 7, 9, 11, 12, 20]) for (const s of [1, 4321, 899999]) all.push(G.generate(l, s));
    all.push(G.dailyCodes('2026-12-26', { start: '2026-12-14', days: [] }));
    expect(createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 16)).toBe('f70606550ae2534a');
  });

  it('cannot take out a parcel with something on it', () => {
    const p = H.first();
    const board = G.emptyBoard(3, 3);
    // 重箱を先に落とすと、毛布が上にのる
    G.place(board, p.pieces[0].shape, 0, 0, 0);
    G.place(board, p.pieces[2].shape, 2, 0, 2);
    G.place(board, p.pieces[1].shape, 0, 2, 1);
    expect(H.openDays(board, p.info)).toEqual([{ id: 0, on: [1] }]);
    expect(H.ok(packed(p), p.info)).toBe(true);
  });

  it('makes cupboards that can be done, where most full packings cannot', () => {
    for (let level = 1; level <= 10; level++) {
      for (let seed = 1; seed <= 6; seed++) {
        const p = H.generate(level, seed * 137);
        const name = level + '-' + seed;
        const days = p.info.filter((i: { day: string }) => i.day).length;
        expect(days, name).toBeGreaterThanOrEqual(2);
        expect(days, name).toBeLessThanOrEqual(4);
        expect(H.ok(packed(p), p.info), name).toBe(true);
        const n = H.count(p);
        expect(n.good, name).toBeGreaterThan(0);
        expect(n.good / n.all, name).toBeLessThanOrEqual(0.5);
        // ヒントの手順どおりに落とすと、本当に全部しまえて出せる
        const board = G.emptyBoard(p.w, p.h);
        for (const m of H.solve(board, p.pieces, p.info)) {
          expect(G.dropY(board, m.shape, m.x), name).toBe(m.y);
          G.place(board, m.shape, m.x, m.y, m.id);
        }
        expect(G.isFull(board) && H.ok(board, p.info), name).toBe(true);
      }
    }
  });
});
