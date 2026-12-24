/**
 * 「迷うとにじむ書き初め」: the paper and the brush, with no screen in it.
 * The paper takes water: whatever is more than its fibres hold (`HOLD`) runs on to the next fibre and carries ink with
 * it, so a brush that stands still keeps pouring and the blot really grows. Nobody draws a blot. Only + − × ÷ and square
 * roots, one step at a time (60 a second for the brush, 30 for the paper), so that the same strokes give the same sheet.
 */
export interface Sheet { w: number; h: number }
/** 半紙, and the long sheet of a 書き初め. Points are kept in these units: never change them (links hold them). */
export const SHEETS: readonly Sheet[] = [{ w: 640, h: 880 }, { w: 480, h: 1120 }];
/** How wide each brush is pressed at rest, in the units of the sheet. */
export const BRUSHES = [23, 8.5] as const;
export const TICKS = 60;

const HOLD = 0.16;
const RUN = 0.25;
const CARRY = 0.92;
const FIX = 0.012;
const AIR = 0.0014;
/** How fast paper under the brush gets soaked: a slow hand leaves more water than a quick one. */
const SOAK = 0.013;
const THICK = 1.5;
const HAIRS = 90;
/** And as many along the rim, for a clean edge. */
const RIM = 44;
/** Cosine and sine of 360 / 44 degrees. */
const TURN = [0.98982144, 0.14231484] as const;

function luck(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SheetState { water: Float32Array; loose: Float32Array; set: Float32Array; wet: number[] }

export class Paper {
  readonly w: number;
  readonly h: number;
  /** Water, ink on its way, ink that stays. */
  readonly water: Float32Array;
  readonly loose: Float32Array;
  readonly set: Float32Array;
  /** How rough the paper is here (0–1): dry hairs only reach the tops. */
  readonly tooth: Float32Array;
  private readonly ease: Float32Array;
  private wet: number[] = [];
  private readonly isWet: Uint8Array;
  /** Dried since the screen last looked. */
  private dried: number[] = [];

  constructor(sheet: Sheet) {
    const { w, h } = sheet;
    this.w = w;
    this.h = h;
    const size = w * h;
    this.water = new Float32Array(size);
    this.loose = new Float32Array(size);
    this.set = new Float32Array(size);
    this.isWet = new Uint8Array(size);
    this.tooth = new Float32Array(size);
    this.ease = new Float32Array(size).fill(0.42);
    const r = luck(2027);
    for (let i = 0; i < size; i++) this.tooth[i] = r();
    // Two neighbours together: grains, not dust.
    for (let i = 0; i + w + 1 < size; i++) this.tooth[i] = (this.tooth[i]! + this.tooth[i + 1]! + this.tooth[i + w]! + this.tooth[i + w + 1]!) / 4;
    for (let i = 0; i < size; i++) this.tooth[i] = Math.min(1, Math.max(0, (this.tooth[i]! - 0.2) / 0.6));
    // The fibres: thousands of short threads along which water runs easily.
    for (let k = 0; k < size / 34; k++) {
      let x = r() * w;
      let y = r() * h;
      let dx = r() - 0.5;
      let dy = r() - 0.5;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      dx /= len;
      dy /= len;
      const long = 8 + r() * 26;
      const bend = (r() - 0.5) * 0.09;
      for (let s = 0; s < long; s++) {
        x += dx;
        y += dy;
        dx -= dy * bend;
        dy += dx * bend;
        if (x < 0 || y < 0 || x >= w || y >= h) break;
        const i = (y | 0) * w + (x | 0);
        this.ease[i] = Math.min(1.15, this.ease[i]! + 0.5);
      }
    }
  }

  get drying(): boolean { return this.wet.length > 0; }

  private touch(i: number): void {
    if (this.isWet[i]) return;
    this.isWet[i] = 1;
    this.wet.push(i);
  }

  /**
   * One hair on the paper: blackens what it touches at once, and lets water in little by little (`soak`), up to `level`.
   * Says how much it gave.
   */
  pour(x: number, y: number, r: number, level: number, reach: number, soak: number): number {
    const { w, h, water, loose, set, tooth } = this;
    const x0 = Math.max(0, Math.ceil(x - r));
    const x1 = Math.min(w - 1, Math.floor(x + r));
    const y0 = Math.max(0, Math.ceil(y - r));
    const y1 = Math.min(h - 1, Math.floor(y + r));
    let gave = 0;
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const dx = px - x;
        const dy = py - y;
        const far = dx * dx + dy * dy;
        if (far > r * r) continue;
        const i = py * w + px;
        if (tooth[i]! > reach) continue;
        // Paler towards the rim of a hair, or edges would show the squares of the sheet.
        const dark = level * 1.2 * Math.min(1, (1 - far / (r * r)) * 1.6 + 0.12);
        if (set[i]! < dark) {
          gave += (dark - set[i]!) * 0.5;
          set[i] = dark;
        }
        const more = (level - water[i]!) * soak;
        if (more > 0) {
          water[i]! += more;
          loose[i]! += more * THICK;
          gave += more;
        }
        this.touch(i);
      }
    }
    return gave;
  }

  /** A thirtieth of a second. */
  step(): void {
    for (let k = 0; k < 5; k++) this.run();
    this.dry();
  }

  private run(): void {
    const { w, h, water, loose, ease, wet } = this;
    const many = wet.length;
    for (let k = 0; k < many; k++) {
      const i = wet[k]!;
      if (water[i]! <= HOLD) continue;
      const x = i % w;
      const y = (i / w) | 0;
      for (let side = 0; side < 4; side++) {
        // Another side first every time, or all blots would lean the same way.
        const way = (side + k) & 3;
        if (way === 0 ? x === 0 : way === 1 ? x === w - 1 : way === 2 ? y === 0 : y === h - 1) continue;
        const j = way === 0 ? i - 1 : way === 1 ? i + 1 : way === 2 ? i - w : i + w;
        const more = water[i]! - water[j]!;
        const spare = water[i]! - HOLD;
        if (more <= 0 || spare <= 0) continue;
        const runs = Math.min(spare * 0.3, more * RUN * ease[j]!);
        const ink = loose[i]! * (runs / water[i]!) * CARRY;
        water[i]! -= runs;
        water[j]! += runs;
        loose[i]! -= ink;
        loose[j]! += ink;
        if (!this.isWet[j]) this.touch(j);
      }
    }
  }

  private dry(): void {
    const { water, loose, set, wet } = this;
    let kept = 0;
    for (let k = 0; k < wet.length; k++) {
      const i = wet[k]!;
      const stays = loose[i]! * FIX;
      set[i]! += stays;
      loose[i]! -= stays;
      water[i]! -= AIR;
      if (water[i]! <= 0.02) {
        set[i]! += loose[i]!;
        loose[i] = 0;
        water[i] = 0;
        this.isWet[i] = 0;
        this.dried.push(i);
      } else wet[kept++] = i;
    }
    wet.length = kept;
  }

  /** Calls `each` for every spot that may look different from last time, and says the box they lie in. */
  changed(each: (i: number) => void): { x: number; y: number; w: number; h: number } | null {
    let left = this.w;
    let right = -1;
    let top = this.h;
    let bottom = -1;
    for (const list of [this.wet, this.dried]) {
      for (const i of list) {
        each(i);
        const x = i % this.w;
        const y = (i / this.w) | 0;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
    this.dried = [];
    return right < 0 ? null : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
  }

  /** The sheet as it is now, to come back to. */
  copy(): SheetState { return { water: this.water.slice(), loose: this.loose.slice(), set: this.set.slice(), wet: [...this.wet] }; }
  restore(s: SheetState): void {
    this.water.set(s.water);
    this.loose.set(s.loose);
    this.set.set(s.set);
    this.isWet.fill(0);
    this.wet = [...s.wet];
    this.dried = [];
    for (const i of this.wet) this.isWet[i] = 1;
  }

  /** How black (0–1). */
  black(i: number): number {
    const d = (this.set[i]! + this.loose[i]!) * 2.5;
    // 1 − e^−d without Math.exp: near enough, and the same on every device.
    const q = 1 + d + d * d * 0.5 + d * d * d * 0.18;
    return 1 - 1 / q;
  }
}

export class Brush {
  x = 0;
  y = 0;
  r = 0;
  down = false;
  /** How much ink is left (0–1). */
  ink = 1;
  private vx = 0;
  private vy = 0;
  private lift = 0;
  private since = 0;
  private readonly base: number;
  private readonly hairs: { x: number; y: number; ink: number; dries: number }[] = [];
  private readonly paper: Paper;
  constructor(paper: Paper, kind: number) {
    this.paper = paper;
    this.base = BRUSHES[kind === 1 ? 1 : 0];
    const r = luck(77 + kind);
    let rimX = 1;
    let rimY = 0;
    for (let k = 0; k < HAIRS + RIM; k++) {
      // Spread evenly over a round: whatever falls outside is thrown again.
      let x = 0;
      let y = 0;
      do { x = r() * 2 - 1; y = r() * 2 - 1; } while (x * x + y * y > 1);
      if (k >= HAIRS) {
        // Once round in RIM equal turns.
        x = rimX * 0.95;
        y = rimY * 0.95;
        const turned = rimX * TURN[0] - rimY * TURN[1];
        rimY = rimX * TURN[1] + rimY * TURN[0];
        rimX = turned;
      }
      // The point of the brush looks to the upper left: that is what gives a stroke its slanted beginning.
      if (x < 0) y *= 1 + x * 0.75;
      this.hairs.push({ x, y, ink: 0.62 + r() * 0.6, dries: r() });
    }
  }

  dip(): void { this.ink = 1; }

  press(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.vx = this.vy = 0;
    this.r = this.base * 0.34;
    this.lift = 0;
    this.since = 0;
    this.down = true;
  }

  /** Leaves the paper: fast hands sweep out to a point (はらい), slow ones just stop (とめ). */
  release(): void {
    if (!this.down) return;
    this.down = false;
    this.lift = Math.sqrt(this.vx * this.vx + this.vy * this.vy) > 3.2 ? 1 : 0;
  }

  /** Off the paper at once, whatever it was doing. */
  stop(): void {
    this.down = false;
    this.lift = 0;
  }

  get busy(): boolean { return this.down || this.lift > 0; }

  /** A sixtieth of a second towards (tx, ty). */
  move(tx: number, ty: number): void {
    if (!this.busy) return;
    const fx = this.x;
    const fy = this.y;
    const before = this.r;
    if (this.down) {
      this.x += (tx - this.x) * 0.42;
      this.y += (ty - this.y) * 0.42;
      this.vx += (this.x - fx - this.vx) * 0.35;
      this.vy += (this.y - fy - this.vy) * 0.35;
      const v = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
      const pressed = this.base * (1.12 - Math.min(0.62, v * 0.052));
      // Pressed down at first; after that a brush gets thin at once and thick again only slowly, or every とめ would be a ball.
      this.r += (pressed - this.r) * (this.since++ < 16 || pressed < this.r ? 0.13 : 0.022);
    } else {
      this.x += this.vx * this.lift;
      this.y += this.vy * this.lift;
      this.lift -= 0.17;
      this.r = Math.max(0.6, this.r * 0.62);
      if (this.lift <= 0.05) this.lift = 0;
    }
    this.lay(fx, fy, before);
  }

  private lay(fx: number, fy: number, before: number): void {
    const dx = this.x - fx;
    const dy = this.y - fy;
    const far = Math.sqrt(dx * dx + dy * dy);
    const thin = Math.min(this.r, before);
    const steps = Math.max(1, Math.ceil(far / Math.max(0.9, thin * 0.1)));
    let given = 0;
    for (let s = 1; s <= steps; s++) {
      const r = before + ((this.r - before) * s) / steps;
      const dot = Math.max(0.9, r * 0.15);
      // Held at 45 degrees: longer from upper left to lower right.
      const long = r * 1.25 * 0.7071;
      const wide = r * 0.82 * 0.7071;
      const x = fx + (dx * s) / steps;
      const y = fy + (dy * s) / steps;
      // A brush that runs dry splits: fewer and fewer hairs still give ink, and the paper shows between them.
      const wetHairs = Math.max(0.05, this.ink * this.ink * 1.75 + 0.06 - Math.min(0.35, (far / r) * 0.35));
      for (const hair of this.hairs) {
        if (hair.dries > wetHairs) continue;
        const has = this.ink * hair.ink;
        const reach = has * 2.2 + 0.2 - Math.min(0.6, far * 0.02);
        if (reach <= 0) continue;
        given += this.paper.pour(x + hair.x * long + hair.y * wide, y + hair.x * long - hair.y * wide, dot, 0.4 + 0.6 * Math.min(1, has * 1.3), reach, SOAK / steps);
      }
    }
    this.ink = Math.max(0.05, this.ink - given / 64000);
  }
}
