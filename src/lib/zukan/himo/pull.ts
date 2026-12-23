/**
 * What happens when a rope is pulled. It may not stretch, not bend sharper than a rope does, not pass through itself, and it rubs;
 * nothing else is told to it. The knots of 第4巻 were tightened with this beforehand (scripts/musubi-tie.mjs), and the shaken cord
 * is pulled with it in the visitor's browser, a few steps a frame.
 */
export type P3 = [number, number, number];
/** The nails the rope goes round, left and right (the sheet is 16 wide). */
export const [LEFT, RIGHT] = [2.4, 13.6];
export interface Pulling {
  /** Height of the level line between the nails. */
  yc: number;
  /** How much of the pulling is done over the left nail (0 to 1). */
  left?: number;
  /** Round things in the way: x, y, radius. */
  posts?: readonly (readonly [number, number, number])[];
  /** How strongly it rubs on itself. */
  rub?: number;
  /** How much it wants to lie flat; how much it hangs down. */
  flat?: number;
  sag?: number;
  stiff?: number;
  /** Distance between two points of the rope. */
  h?: number;
  zmax?: number;
}
export interface Shot {
  points: P3[];
  /** Rope between the nails, and what has gone out over the left one. */
  length: number;
  gone: number;
}

/** Places `h` apart along a line. */
export function even(points: readonly P3[], h: number): P3[] {
  const out: P3[] = [[...points[0]!]];
  let rest = h;
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1]!;
    const b = points[i]!;
    let d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    while (d >= rest) {
      const f = rest / d;
      a = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      out.push(a);
      d -= rest;
      rest = h;
    }
    rest -= d;
  }
  return out;
}

export class Rope {
  readonly n: number;
  readonly x: Float64Array;
  /** 1 = nothing left to pull out; more = it is stretched. */
  tight = 1;
  pulled = 0;
  /** Cut between this point and the next. */
  cut = -1;
  /** It is laid out thin and grows to its thickness, so that nothing is pushed to the wrong side. */
  thick = 1;
  private readonly was: Float64Array;
  private readonly from: number;
  private readonly far: number;
  private out = 0;
  private near: number[] = [];
  private readonly o: Required<Pulling>;

  constructor(points: readonly P3[], o: Pulling) {
    this.o = { left: 0.5, posts: [], rub: 0, flat: 0.02, sag: 0, stiff: 0.16, h: 0.4, zmax: 3, ...o };
    const { h, yc, left } = this.o;
    const q = even(points, h);
    const last = q.at(-1)!;
    // More rope out to both sides, in a straight line, for the ends that are pulled
    for (let i = 1; i <= 4; i++) q.push([last[0] + h * i, yc, 0]);
    if (left) for (let i = 1; i <= 4; i++) q.unshift([LEFT - h * i, yc, 0]);
    this.n = q.length;
    this.x = Float64Array.from(q.flat());
    this.was = new Float64Array(this.x);
    this.from = this.x[0]!;
    this.far = this.x[(this.n - 1) * 3]!;
  }

  private push(i: number, j: number, want: number, only: boolean): number {
    const { x } = this;
    const [a, b] = [i * 3, j * 3];
    const [dx, dy, dz] = [x[b]! - x[a]!, x[b + 1]! - x[a + 1]!, x[b + 2]! - x[a + 2]!];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
    if (only && d >= want) return 0;
    const f = ((d - want) / d) * 0.5;
    x[a] = x[a]! + dx * f;
    x[a + 1] = x[a + 1]! + dy * f;
    x[a + 2] = x[a + 2]! + dz * f;
    x[b] = x[b]! - dx * f;
    x[b + 1] = x[b + 1]! - dy * f;
    x[b + 2] = x[b + 2]! - dz * f;
    return want - d;
  }

  step(pull: number, rounds = 30, carry = 0.6) {
    const { x, was, n, near, cut } = this;
    const { h, yc, left, posts, rub, flat, sag, stiff, zmax } = this.o;
    const fast = 0.12;
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      const v = [(x[k]! - was[k]!) * carry, (x[k + 1]! - was[k + 1]!) * carry, (x[k + 2]! - was[k + 2]!) * carry] as const;
      const s = Math.hypot(...v);
      const f = s > fast ? fast / s : 1;
      for (let c = 0; c < 3; c++) {
        was[k + c] = x[k + c]!;
        x[k + c] = x[k + c]! + v[c]! * f;
      }
      x[k + 1] = x[k + 1]! + sag;
      x[k + 2] = x[k + 2]! * (1 - flat);
    }
    this.pulled += pull;
    this.out += pull * left;
    const end = this.far + this.pulled - this.out;
    near.length = 0;
    const skip = Math.ceil(1.5 / h);
    for (let i = 0; i < n; i++) {
      const [ax, ay, az] = [x[i * 3]!, x[i * 3 + 1]!, x[i * 3 + 2]!];
      for (let j = i + skip; j < n; j++) {
        const [dx, dy, dz] = [x[j * 3]! - ax, x[j * 3 + 1]! - ay, x[j * 3 + 2]! - az];
        if (dx * dx + dy * dy + dz * dz < 2.1) near.push(i, j);
      }
    }
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < n - 1; i++) if (i !== cut) this.push(i, i + 1, h, false);
      for (let i = n - 2; i >= 0; i--) if (i !== cut) this.push(i, i + 1, h, false);
      // Not sharper than a rope bends, and rather straight
      for (let i = 2; i < n - 2; i++) if (cut < i - 2 || cut >= i + 2) this.push(i - 2, i + 2, 4 * h * 0.8, true);
      if (r % 3 === 0)
        for (let i = 1; i < n - 1; i++) {
          if (cut === i || cut === i - 1) continue;
          for (let c = 0; c < 3; c++) {
            const k = i * 3 + c;
            const v = ((x[k - 3]! + x[k + 3]!) / 2 - x[k]!) * stiff;
            x[k] = x[k]! + v;
            x[k - 3] = x[k - 3]! - v * 0.5;
            x[k + 3] = x[k + 3]! - v * 0.5;
          }
        }
      for (let k = 0; k < near.length; k += 2) {
        const [i, j] = [near[k]!, near[k + 1]!];
        const deep = this.push(i, j, this.thick, true);
        if (deep > 0 && rub) this.rubs(i * 3, j * 3, deep * rub);
      }
      for (const [px, py, pr] of posts)
        for (let i = 0; i < n; i++) {
          const [dx, dy] = [x[i * 3]! - px, x[i * 3 + 1]! - py];
          const d = Math.hypot(dx, dy) || 1e-6;
          if (d >= pr + 0.5) continue;
          x[i * 3] = px + (dx / d) * (pr + 0.5);
          x[i * 3 + 1] = py + (dy / d) * (pr + 0.5);
        }
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        const z = x[k + 2]!;
        if (Math.abs(z) > zmax) x[k + 2] = Math.sign(z) * zmax;
        if ((x[k]! > RIGHT - 0.5 && i > n * 0.6) || (x[k]! < LEFT + 0.5 && i < n * 0.4)) {
          // On its way round the nail
          x[k + 1] = x[k + 1]! + (yc - x[k + 1]!) * 0.7;
          x[k + 2] = x[k + 2]! * 0.3;
        } else if (x[k]! < 2.6 && x[k + 1]! < yc - 0.8) x[k] = 2.6;
        else if (x[k]! > 13.4 && Math.abs(x[k + 1]! - yc) > 0.8) x[k] = 13.4;
      }
      for (const i of [0, 1]) {
        x[i * 3] = this.from - this.out + h * i;
        x[i * 3 + 1] = yc;
        x[i * 3 + 2] = 0;
      }
      x[(n - 1) * 3] = end;
      x[(n - 1) * 3 + 1] = yc;
      x[(n - 1) * 3 + 2] = 0;
    }
    let long = 0;
    for (let i = 0; i < n - 1; i++) if (i !== cut) long += Math.hypot(x[i * 3 + 3]! - x[i * 3]!, x[i * 3 + 4]! - x[i * 3 + 1]!, x[i * 3 + 5]! - x[i * 3 + 2]!);
    this.tight = long / (cut < 0 ? n - 1 : n - 2) / h;
  }

  /** Two places that press on each other do not slide freely. */
  private rubs(a: number, b: number, most: number) {
    const { x, was } = this;
    const [dx, dy, dz] = [x[b]! - x[a]!, x[b + 1]! - x[a + 1]!, x[b + 2]! - x[a + 2]!];
    const l = dx * dx + dy * dy + dz * dz || 1;
    const [vx, vy, vz] = [x[a]! - was[a]! - x[b]! + was[b]!, x[a + 1]! - was[a + 1]! - x[b + 1]! + was[b + 1]!, x[a + 2]! - was[a + 2]! - x[b + 2]! + was[b + 2]!];
    const along = (vx * dx + vy * dy + vz * dz) / l;
    const t = [vx - along * dx, vy - along * dy, vz - along * dz] as const;
    const s = Math.hypot(...t);
    if (s < 1e-9) return;
    const f = Math.min(1, most / s) * 0.5;
    for (let c = 0; c < 3; c++) {
      x[a + c] = x[a + c]! - t[c]! * f;
      x[b + c] = x[b + c]! + t[c]! * f;
    }
  }

  private held = 0;
  /** Pull a little; where it catches, wait for the knot to give. False when it has not given for a long time: that is all. */
  haul(pull: number, rounds = 30): boolean {
    const free = this.tight < 1.018;
    this.step(free ? pull : 0, rounds);
    this.held = free ? 0 : this.held + 1;
    return this.held < 40;
  }

  settle(steps = 120) {
    for (let i = 0; i < steps; i++) {
      this.thick = Math.min(1, 0.3 + (0.9 * i) / steps);
      this.step(0, 30, 0.3);
    }
    this.thick = 1;
  }

  /** The rope between the nails. */
  shot(): Shot {
    const { x, n } = this;
    const { yc, h } = this.o;
    const p = Array.from({ length: n }, (_, i): P3 => [x[i * 3]!, x[i * 3 + 1]!, x[i * 3 + 2]!]);
    let [a, b] = [0, n - 1];
    while (a < n - 2 && p[a + 1]![0] < LEFT) a++;
    while (b > 1 && p[b - 1]![0] > RIGHT) b--;
    const at = (from: number, to: number, where: number) => (where - p[from]![0]) / (p[to]![0] - p[from]![0] || 1);
    const t = p[a]![0] < LEFT ? at(a, a + 1, LEFT) : 0;
    const u = p[b]![0] > RIGHT ? at(b - 1, b, RIGHT) : 1;
    const list = p.slice(a + 1, b);
    if (1 - t < 0.15) list.shift();
    if (u < 0.15) list.pop();
    return { points: [[LEFT, yc, 0], ...list, [RIGHT, yc, 0]], length: (b - 1 + u - a - t) * h, gone: (a + t) * h };
  }
}
