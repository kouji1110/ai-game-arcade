import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARD_COLUMNS, FEW_COLUMNS, bigSpots, endSpans } from '../src/lib/poster-board';

/** Pastes the wall as a browser does with `grid-auto-flow: dense` and gives back the rows. */
function paste(count: number, columns: number): boolean[][] {
  const big = new Set(bigSpots(count));
  const rows: boolean[][] = [];
  const free = (r: number, c: number, s: number) => c + s <= columns && [...Array(s * s).keys()].every((k) => !rows[r + Math.floor(k / s)]?.[c + (k % s)]);
  const sheets = [1, ...Array.from({ length: count }, (_, i) => (big.has(i) ? 2 : 1))];
  for (const s of sheets) {
    for (let at = 0; ; at++) {
      const [r, c] = [Math.floor(at / columns), at % columns];
      if (!free(r, c, s)) continue;
      for (let k = 0; k < s * s; k++) (rows[r + Math.floor(k / s)] ??= Array(columns).fill(false))[c + (k % s)] = true;
      break;
    }
  }
  return rows;
}

describe('the wall of posters', () => {
  it('has no hole before its last row, however many games hang and however wide it is', () => {
    for (const columns of [...BOARD_COLUMNS, ...FEW_COLUMNS])
      for (let count = 1; count <= ((FEW_COLUMNS as readonly number[]).includes(columns) ? 6 : 90); count++) {
        const rows = paste(count, columns);
        expect(rows.slice(0, -1).every((row) => row.every(Boolean)), `${count} games, ${columns} wide`).toBe(true);
        const last = rows.at(-1)!;
        const taken = last.filter(Boolean).length;
        expect(last.lastIndexOf(true) + 1, `${count} games, ${columns} wide`).toBe(taken);
        expect(endSpans(count + 1 + bigSpots(count).length * 3)[columns]).toBe(taken === columns ? columns : columns - taken);
      }
  });

  it('is as wide in the styles as it is counted here', () => {
    const css = readFileSync('src/styles/games-board.css', 'utf8');
    for (const c of [...BOARD_COLUMNS, ...FEW_COLUMNS]) expect(css).toContain(`--e${c}`);
    expect(new Set([...css.matchAll(/--cols: (\d+)/g)].map((m) => Number(m[1])))).toEqual(new Set([...BOARD_COLUMNS, ...FEW_COLUMNS]));
  });
});
