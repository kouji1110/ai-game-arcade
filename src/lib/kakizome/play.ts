/** Writes a sheet again from its strokes, one sixtieth of a second at a time. */
import { Brush, Paper, SHEETS, TICKS } from './ink';
import { handAt, type Writing } from './code';

/** Longer pauses in the air are not waited out: the page says how long they were. */
export const LONGEST_REST = 3 * TICKS;

export class Player {
  readonly paper: Paper;
  readonly brushes: readonly [Brush, Brush];
  /** Which stroke, and how far into it (below 0: still in the air before it). */
  stroke = 0;
  /** The page has said that it is over. */
  told = false;
  private t: number;
  private ticks = 0;
  private readonly writing: Writing;
  constructor(writing: Writing, paper = new Paper(SHEETS[writing.sheet]!)) {
    this.writing = writing;
    this.paper = paper;
    this.brushes = [new Brush(paper, 0), new Brush(paper, 1)];
    this.t = -30;
  }

  get done(): boolean { return this.stroke >= this.writing.strokes.length; }
  /** The pause before the stroke that comes, in whole seconds, while the brush is in the air. */
  get resting(): number { return !this.done && this.t < 0 ? Math.round(this.writing.strokes[this.stroke]!.wait / TICKS) : 0; }

  /** Where the brush is, and whether it touches the paper. */
  hand(): { x: number; y: number; down: boolean; brush: number; r: number } {
    const s = this.writing.strokes[Math.min(this.stroke, this.writing.strokes.length - 1)]!;
    const b = this.brushes[s.brush]!;
    if (!this.done && this.t >= 0) return { x: b.x, y: b.y, down: true, brush: s.brush, r: b.r };
    // In the air: from where it left to where it comes down next.
    const before = this.writing.strokes[this.stroke - 1]?.points.at(-1);
    const next = this.done ? before! : s.points[0]!;
    const from = before ?? { x: next.x + 60, y: next.y - 80 };
    const air = Math.min(s.wait || 30, LONGEST_REST);
    const f = this.done ? 1 : Math.min(1, Math.max(0, 1 + this.t / Math.min(air, 40)));
    const k = f * f * (3 - 2 * f);
    return { x: from.x + (next.x - from.x) * k, y: from.y + (next.y - from.y) * k, down: false, brush: s.brush, r: b.r };
  }

  tick(): void {
    this.ticks++;
    const s = this.writing.strokes[this.stroke];
    if (s) {
      const b = this.brushes[s.brush]!;
      if (this.t < 0) this.t++;
      if (this.t === 0 && !b.down) {
        if (s.dip) b.dip();
        b.press(s.points[0]!.x, s.points[0]!.y);
      }
      if (this.t >= 0 && b.down) {
        const p = handAt(s, this.t);
        b.move(p.x, p.y);
        if (this.t >= s.points.at(-1)!.t) {
          b.release();
          this.stroke++;
          this.t = -Math.max(1, Math.min(this.writing.strokes[this.stroke]?.wait ?? 0, LONGEST_REST));
        } else this.t++;
      }
    }
    for (const b of this.brushes) if (!b.down) b.move(b.x, b.y);
    if (this.ticks % 2 === 0) this.paper.step();
  }

  /** To the end, and until the paper has drunk everything (or `rest` seconds have passed). */
  finish(rest = 20): Paper {
    while (!this.done) this.tick();
    for (let k = 0; k < rest * TICKS && (this.paper.drying || this.brushes.some((b) => b.busy)); k++) this.tick();
    return this.paper;
  }
}
