import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAILY_GAMES } from '../src/lib/daily';
import { SERIES, sheetsOf } from '../src/lib/series';
import { BOARD_COLUMNS, FEW_COLUMNS, FOLD, FOLD_LONG, REST_FROM, FIRST, FIRST_NEXT, firstFor, firstOnes, foldAt, planWall, restsAt } from '../src/lib/poster-board';

/** Pastes the wall as a browser does with `grid-auto-flow: dense` and gives back the rows. */
function paste(count: number, columns: number, must: number[] = [], rests: number[] = []): { rows: boolean[][]; endRow: number } {
  const { big, end } = planWall(count, columns, must, rests);
  const rows: boolean[][] = [];
  let endRow = -1;
  const sheets = [[1, 1], ...Array.from({ length: count }, (_, i) => [...(rests.includes(i) && columns >= REST_FROM ? [[columns, 1]] : []), big.includes(i) ? [2, 2] : [1, 1]]).flat(), [end, 1]];
  for (const [w, h] of sheets) {
    for (let at = 0; ; at++) {
      const [r, c] = [Math.floor(at / columns), at % columns];
      const cells = [...Array(w * h).keys()].map((k) => [r + Math.floor(k / w), c + (k % w)]);
      if (c + w > columns || cells.some(([y, x]) => rows[y]?.[x])) continue;
      for (const [y, x] of cells) (rows[y] ??= Array(columns).fill(false))[x] = true;
      endRow = r;
      break;
    }
  }
  return { rows, endRow };
}

describe('the wall of posters', () => {
  it('ends straight, with no hole anywhere, however many games hang and however wide it is', () => {
    for (const columns of [...BOARD_COLUMNS, ...FEW_COLUMNS])
      // Fewer than seven hang in the columns of their own.
      for (let count = (FEW_COLUMNS as readonly number[]).includes(columns) ? 1 : 7; count <= ((FEW_COLUMNS as readonly number[]).includes(columns) ? 6 : 120); count++) {
        const { rows, endRow } = paste(count, columns);
        const at = `${count} games, ${columns} wide`;
        expect(rows.every((row) => Array.from({ length: columns }, (_, i) => row[i]).every(Boolean)), at).toBe(true);
        expect(endRow, at).toBe(rows.length - 1);
        // The way on is a sheet or a few, never a long empty strip.
        expect(planWall(count, columns).end, at).toBeLessThanOrEqual(3);
      }
  });

  it('still ends straight with a series hanging large, wherever it hangs', () => {
    for (const columns of BOARD_COLUMNS)
      for (let count = 12; count <= 100; count += 4)
        // Not in the last rows, where there is no room for it. It hangs where its newest part would.
        for (const at of [0, 1, 2, 5, 9, 30].filter((i) => i + columns * 2 < count)) {
          const { rows } = paste(count, columns, [at]);
          expect(planWall(count, columns, [at]).big, `${count}, ${columns} wide`).toContain(at);
          expect(rows.every((row) => Array.from({ length: columns }, (_, i) => row[i]).every(Boolean)), `${count} sheets, ${columns} wide, large at ${at}`).toBe(true);
        }
  });

  it('ends straight with bare stretches between the posters', () => {
    for (const columns of BOARD_COLUMNS.filter((c) => c >= REST_FROM))
      for (let count = 40; count <= 120; count++)
        for (const must of [[], [10]]) {
          const { rows, endRow } = paste(count, columns, must, restsAt(count));
          const at = `${count} games, ${columns} wide`;
          expect(rows.every((row) => Array.from({ length: columns }, (_, i) => row[i]).every(Boolean)), at).toBe(true);
          expect(endRow, at).toBe(rows.length - 1);
        }
  });

  it('hangs the parts of a series as one sheet, and a part alone as a poster', () => {
    const [a, b, c] = SERIES[0]!.parts.map((p) => ({ id: p.slug }));
    const [x, y] = [{ id: 'x' }, { id: 'y' }];
    expect(sheetsOf([x, c!, b!, y, a!]).map((s) => s.games.map((g) => g.id))).toEqual([['x'], [a!.id, b!.id, c!.id], ['y']]);
    expect(sheetsOf([x, b!])).toEqual([{ games: [x] }, { games: [b] }]);
    for (const s of SERIES) for (const p of s.parts) expect(existsSync(`public/play/${p.slug}/poster.jpg`), p.slug).toBe(true);
  });

  it('keeps the folded wall of a phone full above its button', () => {
    for (const want of [FOLD, FOLD_LONG])
      for (let count = want + 1; count <= 120; count++) {
        const n = foldAt(count, want);
        expect(n, `${count} games`).toBeGreaterThan(want - 6);
        expect(n, `${count} games`).toBeLessThanOrEqual(want);
        const big = planWall(count, 3).big.filter((i) => i < n).length;
        expect((1 + n + big * 3) % 3, `${count} games`).toBe(0);
      }
  });

  it('is as wide in the styles as it is counted here', () => {
    const css = readFileSync('src/styles/games-board.css', 'utf8');
    for (const c of [...BOARD_COLUMNS, ...FEW_COLUMNS]) expect(css).toContain(`--e${c}`);
    expect(new Set([...css.matchAll(/--cols: (\d+)/g)].map((m) => Number(m[1])))).toEqual(new Set([...BOARD_COLUMNS, ...FEW_COLUMNS]));
  });

  it('hangs the three to begin with first and large, and the wall still ends straight', () => {
    for (const slug of [...FIRST, ...FIRST_NEXT]) expect(JSON.parse(readFileSync(`public/play/${slug}/game.json`, 'utf8')).draft, slug).not.toBe(true);
    expect([...FIRST, ...FIRST_NEXT].filter((slug) => DAILY_GAMES.some((d) => d.slug === slug))).toEqual([]);
    const sheets = ['a', 'oyayubi', 'kabe-don', 'b', 'uchidokoro'].map((id) => ({ games: [{ id }] }));
    expect(firstOnes(sheets, FIRST).map((s) => s.games[0]!.id)).toEqual([...FIRST, 'a', 'b']);
    for (const columns of BOARD_COLUMNS)
      for (let count = 50; count <= 120; count++) {
        const must = [0, 1, 2, 30];
        const { rows, endRow } = paste(count, columns, must);
        const at = `${count} games, ${columns} wide`;
        expect(planWall(count, columns, must).big, at).toEqual(expect.arrayContaining(must));
        expect(rows.every((row) => Array.from({ length: columns }, (_, i) => row[i]).every(Boolean)), at).toBe(true);
        expect(endRow, at).toBe(rows.length - 1);
      }
  });

  it('hangs another in the place of one that was opened, and leaves the others where they are', () => {
    const with_ = (...opened: string[]) => firstFor((slug) => opened.includes(slug));
    expect(with_()).toEqual([...FIRST]);
    expect(with_(FIRST[1])).toEqual([FIRST[0], FIRST_NEXT[0], FIRST[2]]);
    expect(with_(...FIRST, FIRST_NEXT[0])).toEqual(FIRST_NEXT.slice(1, 4));
    expect(with_(...FIRST, ...FIRST_NEXT)).toEqual([...FIRST]);
  });
});
