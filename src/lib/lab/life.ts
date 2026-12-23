import type { Rnd } from './rng';

/** B3/S23 as bits: bit n is set when n living neighbours bring a cell to life / keep it alive. */
export interface Law {
  born: number;
  stay: number;
}
export const LAW: Law = { born: 1 << 3, stay: (1 << 2) | (1 << 3) };
export const lawName = ({ born, stay }: Law) => {
  const list = (bits: number) => Array.from({ length: 9 }, (_, i) => i).filter((i) => bits & (1 << i)).join('');
  return `B${list(born)}/S${list(stay)}`;
};

/** A world whose edges meet: what leaves on the right comes back on the left. */
export class World {
  readonly w: number;
  readonly h: number;
  cells: Uint8Array;
  private next: Uint8Array;
  constructor(w: number, h: number) {
    [this.w, this.h] = [w, h];
    this.cells = new Uint8Array(w * h);
    this.next = new Uint8Array(w * h);
  }
  step({ born, stay }: Law = LAW) {
    const { w, h, cells, next } = this;
    for (let y = 0; y < h; y++) {
      const [up, row, down] = [((y + h - 1) % h) * w, y * w, ((y + 1) % h) * w];
      // Columns of three, slid along the row.
      let a = cells[up + w - 1]! + cells[row + w - 1]! + cells[down + w - 1]!;
      let b = cells[up]! + cells[row]! + cells[down]!;
      for (let x = 0; x < w; x++) {
        const r = x + 1 === w ? 0 : x + 1;
        const c = cells[up + r]! + cells[row + r]! + cells[down + r]!;
        const me = cells[row + x]!;
        next[row + x] = ((me ? stay : born) >> (a + b + c - me)) & 1;
        a = b;
        b = c;
      }
    }
    [this.cells, this.next] = [next, cells];
  }
  set(x: number, y: number, on = 1) {
    this.cells[((y % this.h + this.h) % this.h) * this.w + ((x % this.w + this.w) % this.w)] = on;
  }
  get(x: number, y: number) {
    return this.cells[((y % this.h + this.h) % this.h) * this.w + ((x % this.w + this.w) % this.w)]!;
  }
  count() {
    let n = 0;
    for (const c of this.cells) n += c;
    return n;
  }
  scatter(rnd: Rnd, share = 0.28) {
    for (let i = 0; i < this.cells.length; i++) this.cells[i] = rnd() < share ? 1 : 0;
  }
  put(rows: readonly string[], cx: number, cy: number) {
    const wide = Math.max(...rows.map((r) => r.length));
    rows.forEach((r, y) => [...r].forEach((c, x) => c === 'O' && this.set(cx - (wide >> 1) + x, cy - (rows.length >> 1) + y)));
  }
  /** What reaches the rim leaves the world whole, so that no torn half of it drifts back. `keep`: how far in from the rim cells may be cleared. */
  trim(keep: number) {
    const { w, h, cells } = this;
    const found: number[] = [];
    const take = (x: number, y: number) => {
      const i = y * w + x;
      if (x < 0 || y < 0 || x >= w || y >= h || !cells[i]) return;
      cells[i] = 0;
      found.push(x, y);
    };
    for (let x = 0; x < w; x++) for (const y of [0, 1, h - 2, h - 1]) take(x, y);
    for (let y = 0; y < h; y++) for (const x of [0, 1, w - 2, w - 1]) take(x, y);
    while (found.length) {
      const y = found.pop()!;
      const x = found.pop()!;
      if (x >= keep && x < w - keep && y >= keep && y < h - keep) continue;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) take(x + a, y + b);
    }
  }
  copy() {
    const twin = new World(this.w, this.h);
    twin.cells.set(this.cells);
    return twin;
  }
}

export const SEEDS: { id: string; name: string; note: string; rows: string[] }[] = [
  { id: 'glider', name: '歩く形', note: '5マスだけで、ななめに歩いていきます。', rows: ['.O.', '..O', 'OOO'] },
  { id: 'acorn', name: 'どんぐり', note: 'たった7マス。静かになるまでに、5000回以上かかります。', rows: ['.O.....', '...O...', 'OO..OOO'] },
  { id: 'gun', name: '歩く形を、うみ出す形', note: '30回ごとに、歩く形を1つ送り出します。', rows: ['........................O...........', '......................O.O...........', '............OO......OO............OO', '...........O...O....OO............OO', 'OO........O.....O...OO..............', 'OO........O...O.OO....O.O...........', '..........O.....O.......O...........', '...........O...O....................', '............OO......................'] },
  { id: 'pulsar', name: '脈うつ形', note: '3回でもとにもどります。心臓のように、ずっと。', rows: ['..OOO...OOO..', '.............', 'O....O.O....O', 'O....O.O....O', 'O....O.O....O', '..OOO...OOO..', '.............', '..OOO...OOO..', 'O....O.O....O', 'O....O.O....O', 'O....O.O....O', '.............', '..OOO...OOO..'] },
  { id: 'ship', name: '宇宙船', note: 'まっすぐ横へ飛びます。', rows: ['.O..O', 'O....', 'O...O', 'OOOO.'] },
];
/** How many cells differ between two worlds of one size. */
export function differ(a: World, b: World) {
  let n = 0;
  for (let i = 0; i < a.cells.length; i++) n += a.cells[i]! ^ b.cells[i]!;
  return n;
}
/** How far apart two worlds get within `turns` when only the cell (x, y) of the second is turned over. */
export function spread(from: World, x: number, y: number, turns: number, law: Law = LAW, tick: (w: World) => void = () => {}) {
  const [a, b] = [from.copy(), from.copy()];
  b.set(x, y, b.get(x, y) ? 0 : 1);
  let end = 0;
  for (let i = 1; i <= turns; i++) {
    for (const w of [a, b]) {
      w.step(law);
      tick(w);
    }
    if (i % 20 === 0) end = differ(a, b);
    // The same again: it will never differ any more.
    if (i % 20 === 0 && !end) return 0;
  }
  return end;
}
