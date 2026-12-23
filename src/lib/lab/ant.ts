/** An ant on squared paper (Christopher Langton, 1986). `law`: which way it turns on each colour; every square it leaves goes on to the next colour. */
export class Ant {
  readonly size: number;
  readonly law: string;
  readonly cells: Uint8Array;
  x: number;
  y: number;
  /** 0 up, 1 right, 2 down, 3 left */
  way = 0;
  steps = 0;
  /** The corner squares of everything it has touched. */
  box: { x0: number; y0: number; x1: number; y1: number };
  /** The step at which it began to repeat itself while moving on, or null. */
  road: number | null = null;
  private trail: Int32Array;
  private same = 0;
  constructor(law = 'RL', size = 1024) {
    [this.size, this.law] = [size, law];
    this.cells = new Uint8Array(size * size);
    this.x = this.y = size >> 1;
    this.box = { x0: this.x - 4, y0: this.y - 4, x1: this.x + 4, y1: this.y + 4 };
    this.trail = new Int32Array(ROUND * 2);
  }
  set(x: number, y: number, on = 1) {
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return;
    this.cells[y * this.size + x] = on;
    this.touch(x, y);
  }
  private touch(x: number, y: number) {
    const b = this.box;
    b.x0 = Math.min(b.x0, x);
    b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y);
    b.y1 = Math.max(b.y1, y);
  }
  /** False when it has come to the edge of the paper. */
  step(): boolean {
    const { cells, size, law, trail } = this;
    if (this.x < 1 || this.y < 1 || this.x >= size - 1 || this.y >= size - 1) return false;
    const at = this.y * size + this.x;
    const colour = cells[at]!;
    this.way = (this.way + (law[colour] === 'R' ? 1 : 3)) & 3;
    cells[at] = (colour + 1) % law.length;
    if (this.way === 0) this.y--;
    else if (this.way === 1) this.x++;
    else if (this.way === 2) this.y++;
    else this.x--;
    this.touch(this.x, this.y);
    this.steps++;
    // A road: 104 steps ago it stood two squares off, to the side and up or down; and so on for ten rounds.
    const k = (this.steps % ROUND) * 2;
    const [dx, dy] = [this.x - trail[k]!, this.y - trail[k + 1]!];
    [trail[k], trail[k + 1]] = [this.x, this.y];
    this.same = Math.abs(dx) === 2 && Math.abs(dy) === 2 && this.steps > ROUND ? this.same + 1 : 0;
    if (this.road === null && this.same >= ROUND * 10) this.road = this.steps - this.same - ROUND;
    return true;
  }
}
export const ROUND = 104;
export const LAWS: { id: string; name: string; note: string }[] = [
  { id: 'RL', name: 'もとのアリ', note: '白で右、黒で左。色は2つだけです。' },
  { id: 'LLRR', name: '色が4つのアリ', note: '左、左、右、右。どこまで育っても、半分に折ると、だいたい重なる形です。' },
  { id: 'LRRRRRLLR', name: '四角くうめるアリ', note: '色は9つ。外がわを、きっちり四角くうめていきます。' },
  { id: 'RRLLLRLLLRRR', name: '三角になるアリ', note: '色は12。だんだん、大きな三角に育ちます。' },
];
