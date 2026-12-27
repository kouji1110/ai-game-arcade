import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARD_COLUMNS, FEW_COLUMNS, FOLD, FOLD_LONG, foldAt, planWall } from '../src/lib/poster-board';

/** Pastes the wall as a browser does with `grid-auto-flow: dense` and gives back the rows. */
function paste(count: number, columns: number): { rows: boolean[][]; endRow: number } {
  const { big, end } = planWall(count, columns);
  const rows: boolean[][] = [];
  let endRow = -1;
  const sheets = [[1, 1], ...Array.from({ length: count }, (_, i) => (big.includes(i) ? [2, 2] : [1, 1])), [end, 1]];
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
});
