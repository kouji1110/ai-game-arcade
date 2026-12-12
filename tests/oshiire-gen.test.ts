/** 押し入れにしまう: 作った盤面がかならず埋められることを確かめる。 */
import { beforeAll, describe, expect, it } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let G: any;
beforeAll(async () => {
  await import('../public/play/oshiire/gen.js');
  G = (globalThis as unknown as { OshiireGen: unknown }).OshiireGen;
});

describe('oshiire generator', () => {
  it('always makes a closet that can be filled by dropping the pieces in some order', () => {
    for (const level of [1, 2, 3, 5, 8, 11, 12, 20]) {
      for (let seed = 1; seed <= 25; seed++) {
        const p = G.generate(level, seed);
        expect(p, `${level}-${seed}`).toBeTruthy();
        const area = p.pieces.reduce((n: number, piece: { shape: number[][] }) => n + piece.shape.length, 0);
        expect(area).toBe(p.w * p.h);
        // 回された形のまま、答えの順に、答えの列から落とせば埋まる
        const board = G.emptyBoard(p.w, p.h);
        for (const id of p.order) {
          const piece = p.pieces[id];
          let shape = piece.shape;
          const target = G.normalize(piece.solution);
          for (let t = 0; t < 4 && G.shapeKey(shape) !== G.shapeKey(target); t++) shape = G.rotate(shape);
          expect(G.shapeKey(shape)).toBe(G.shapeKey(target));
          const x = Math.min(...piece.solution.map((c: number[]) => c[0]));
          const y = G.dropY(board, shape, x);
          expect(y).toBe(Math.min(...piece.solution.map((c: number[]) => c[1])));
          G.place(board, shape, x, y, id);
        }
        expect(G.isFull(board)).toBe(true);
      }
    }
  });

  it('makes the same closet from the same number', () => {
    const a = G.generate(7, 4321);
    const b = G.generate(7, 4321);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(G.generate(7, 4322))).not.toBe(JSON.stringify(a));
  });

  it('grows with the level', () => {
    expect(G.levelSpec(1)).toMatchObject({ w: 4, h: 3 });
    expect(G.levelSpec(12)).toMatchObject({ w: 8, h: 6 });
    expect(G.levelSpec(40).hooks).toBeGreaterThan(G.levelSpec(12).hooks);
    expect(G.levelSpec(0)).toEqual(G.levelSpec(1));
  });

  it('finds gaps that can no longer be filled, and refuses pieces that stick out', () => {
    const board = G.emptyBoard(3, 2);
    // ┐ の形を左から落とすと、右下にすきまができる
    G.place(board, [[0, 0], [0, 1], [1, 1]], 0, 0, 0);
    expect(G.countGaps(board)).toBe(1);
    expect(G.dropY(board, [[0, 0], [0, 1], [0, 2]], 2)).toBeNull(); // 3段は入らない
    expect(G.dropY(board, [[0, 0]], 1)).toBeNull(); // ひさしの下には上から入れない
    expect(G.dropY(board, [[0, 0], [0, 1]], 2)).toBe(0);
    expect(G.dropY(board, [[0, 0]], 3)).toBeNull(); // 押し入れの外
  });

  it('reads and writes closet numbers', () => {
    expect(G.parseCode('7-3021')).toEqual({ level: 7, seed: 3021 });
    expect(G.parseCode(' 12 ー 5 ')).toEqual({ level: 12, seed: 5 });
    expect(G.parseCode('0-5')).toBeNull();
    expect(G.parseCode('abc')).toBeNull();
    expect(G.makeCode(3, 99)).toBe('3-99');
  });

  it('gives everyone the same five closets on the same day', () => {
    const a = G.dailyCodes('2026-12-12');
    expect(a).toHaveLength(5);
    expect(a).toEqual(G.dailyCodes('2026-12-12'));
    expect(a).not.toEqual(G.dailyCodes('2026-12-13'));
    expect(a.map((c: { level: number }) => c.level)).toEqual([3, 5, 7, 9, 11]);
  });
});

describe('oshiire hint solver', () => {
  // 手順を実際に落としてみて、押し入れが埋まるかを確かめる
  function play(p: { w: number; h: number }, plan: { id: number; shape: number[][]; x: number; y: number }[], board = G.emptyBoard(p.w, p.h)) {
    for (const m of plan) {
      expect(G.dropY(board, m.shape, m.x)).toBe(m.y);
      G.place(board, m.shape, m.x, m.y, m.id);
      expect(G.countGaps(board)).toBe(0);
    }
    return board;
  }

  it('finds a way to fill every generated closet from empty', () => {
    for (const level of [1, 3, 6, 9, 12, 16]) {
      for (let seed = 1; seed <= 12; seed++) {
        const p = G.generate(level, seed);
        const plan = G.solve(G.emptyBoard(p.w, p.h), p.pieces.map((x: { id: number; shape: number[][] }) => ({ id: x.id, shape: x.shape })));
        expect(plan, `${level}-${seed}`).toBeTruthy();
        expect(G.isFull(play(p, plan))).toBe(true);
      }
    }
  });

  it('accepts a correct placement that differs from the generated answer', () => {
    // 2-4242: レビューで「正しい置き方なのにちがうと言われた」盤面。どの1手目からでも、解けるなら手順が出る。
    const p = G.generate(2, 4242);
    const all = p.pieces.map((x: { id: number; shape: number[][] }) => ({ id: x.id, shape: x.shape }));
    const full = G.solve(G.emptyBoard(p.w, p.h), all);
    let alternatives = 0;
    for (const first of all) {
      let s = first.shape;
      for (let k = 0; k < 4; k++, s = G.rotate(s)) {
        for (let x = 0; x + G.width(s) <= p.w; x++) {
          const board = G.emptyBoard(p.w, p.h);
          const y = G.dropY(board, s, x);
          if (y === null) continue;
          G.place(board, s, x, y, first.id);
          const rest = G.solve(board, all.filter((o: { id: number }) => o.id !== first.id));
          if (rest) {
            expect(G.isFull(play(p, rest, board))).toBe(true);
            if (full && (full[0].id !== first.id || full[0].x !== x)) alternatives++;
          }
        }
      }
    }
    expect(alternatives).toBeGreaterThan(0);
  });

  it('says null when a gap makes the closet impossible', () => {
    const board = G.emptyBoard(3, 2);
    G.place(board, [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]], 0, 0, 0); // 右下があいたまま、上がふさがる
    expect(G.countGaps(board)).toBe(1);
    expect(G.solve(board, [{ id: 1, shape: [[0, 0]] }])).toBeNull();
    // 入れる場所がない荷物しか残っていないときも null
    expect(G.solve(G.emptyBoard(2, 1), [{ id: 0, shape: [[0, 0], [1, 0], [2, 0]] }])).toBeNull();
  });
});
