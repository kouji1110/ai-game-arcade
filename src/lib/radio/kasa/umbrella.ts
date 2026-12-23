/**
 * The umbrella itself, the same drawing on both sides of the picture. Its parts are what the town gave, and
 * each keeps its own look from the first day to the last: a listener can find the same needle on the desk
 * and on the platform.
 */
import { clamp01, ease, lerp } from '../../film/engine';
import { blend, lit, shade, type Dot, type Pen } from './pen';
import type { Kasa, Side } from './state';

export const GREEN = '#3a9a6a';
export const BLUE = '#2f78c4';
export const RED = '#d63a2c';
/** Where it is held (a hand, a clamp) in the coordinates of either half, and how it leans. */
export const HOLD: Dot = [243, 374];
export const LEAN = -0.285;
const TOP = -238;
const RIM = -158;
const SPREAD = 122;
const DEPTH = 16;

/** Eight needles, no two alike: where each points (degrees), how thick, its colour and the colour of its head. */
const NEEDLES = [
  { turn: 190, w: 4.4, body: '#c9ced8', head: '#f2c230' },
  { turn: 100, w: 6.2, body: '#c98f55', head: '#8a5a30' },
  { turn: 10, w: 3.6, body: '#f0a9bd', head: '#e0688c' },
  { turn: 145, w: 5.4, body: '#7fcfc4', head: '#3fa79a' },
  { turn: 55, w: 4, body: '#e9e2cf', head: '#ffffff' },
  { turn: 235, w: 6.6, body: '#b69ad6', head: '#7e5fae' },
  { turn: 280, w: 3.4, body: '#aab4c4', head: '#5d6a80' },
  { turn: 325, w: 5.8, body: '#f0b56a', head: '#e8862f' },
] as const;
const LENGTH = Math.hypot(SPREAD, RIM - TOP);
const WIDE = Math.atan2(SPREAD, RIM - TOP);
/** Where the head of a needle is; `open` from 0 (folded) to 1. */
const tipOf = (turn: number, open = 1): Dot => {
  const a = (turn * Math.PI) / 180;
  const phi = lerp(0.13, WIDE, open);
  const q = Math.sin(phi) / Math.sin(WIDE);
  return [LENGTH * Math.sin(phi) * Math.cos(a), TOP + LENGTH * Math.cos(phi) - DEPTH * q * Math.sin(a)];
};
const near = (turn: number) => turn % 360 < 180;

/** Panels between neighbouring needles, from 10 degrees on: the left half is green. */
const PANELS = Array.from({ length: 8 }, (_, i) => {
  const [a, b] = [10 + i * 45, 55 + i * 45];
  return { a, b, blue: Math.cos((((a + b) / 2) * Math.PI) / 180) > 0, near: near((a + b) / 2) };
});
/** The order in which they are sewn on: the green half, then the blue. */
const SEWN = [2, 3, 4, 5, 6, 7, 0, 1];

export function toHalf([x, y]: Dot, lean = LEAN): Dot {
  return [HOLD[0] + x * Math.cos(lean) - y * Math.sin(lean), HOLD[1] + x * Math.sin(lean) + y * Math.cos(lean)];
}

export function needle(p: Pen, i: number, from: Dot, to: Dot): void {
  const { w, body, head } = NEEDLES[i];
  p.line([from, to], shade(body, 0.42), w + 2);
  p.line([from, to], body, w);
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const l = Math.hypot(dx, dy) || 1;
  const off = w * 0.24;
  p.line([[from[0] + (dy / l) * off, from[1] - (dx / l) * off], [to[0] + (dy / l) * off, to[1] - (dx / l) * off]], lit(body, 0.6), w * 0.26);
  p.oval(to[0], to[1], w * 0.62 + 3.6, w * 0.62 + 3.6, shade(head, 0.35));
  p.oval(to[0] - 0.5, to[1] - 0.7, w * 0.62 + 2.6, w * 0.62 + 2.6, head);
  p.oval(to[0] - 1.8, to[1] - 2.2, 1.7, 1.5, lit(head, 0.7));
}

/** The bamboo of a broom, or the new black pole, from `top` down to `bottom` along x = 0. */
export function pole(p: Pen, kind: Kasa['pole'], top: number, bottom: number): void {
  if (kind === 'broom') {
    p.rect(-4.6, top, 9.2, bottom - top, '#a87b33', 2);
    p.rect(-4, top, 6.4, bottom - top, '#dcb567', 2);
    p.rect(-2.7, top + 1, 1.7, bottom - top - 2, '#f3dda0', 1);
    for (let y = top + 34; y < bottom - 6; y += 47) {
      p.rect(-5.6, y - 1.6, 11.2, 4.2, '#8d6426', 1.6);
      p.rect(-4.6, y - 2.4, 8, 1.6, '#f3dda0', 0.8);
    }
  } else {
    p.rect(-3.8, top, 7.6, bottom - top, '#20181c', 2.5);
    p.rect(-3, top, 4.8, bottom - top, '#54333a', 2);
    p.rect(-1.7, top + 2, 1.4, bottom - top - 4, '#c79a98', 0.7);
  }
}

/** A shoemaker's last for a left foot: the pole goes in where the ankle would be. (0,0) is the top of the ankle. */
export function last(p: Pen): void {
  const shape: Dot[] = [[-10, -2, 1], [10, -2, 1], [13, 11], [26, 21], [47, 27], [58, 35], [57, 43], [44, 46], [8, 46], [-13, 46], [-18, 36], [-15, 20], [-12, 8]];
  p.blob(shape.map(([x, y, c]) => [x + (x > 20 ? 1.4 : x < 0 ? -1.2 : 0), y + 1.8, c] as Dot), '#6f4319');
  p.blob(shape, '#cf9450');
  p.within(shape, () => {
    p.blob([[-22, 36], [10, 38], [62, 37], [66, 52], [-22, 52]], '#a86f33');
    // The grain runs round the foot like the lines of a map.
    for (const [dy, c] of [[0, '#e8bb7c'], [7, '#b67c3d'], [13, '#e0ae6c'], [19, '#b67c3d'], [25, '#96602a']] as const)
      p.flow([[-20, 8 + dy], [-6, 12 + dy], [12, 22 + dy * 0.8], [34, 30 + dy * 0.62], [62, 35 + dy * 0.5]], c, 1.5);
    p.oval(39, 38, 6.4, 2.6, '#96602a', 0.2);
    p.oval(39, 38, 3.4, 1.2, '#e0ae6c', 0.2);
  });
  // Sawn through at the instep and held by two pegs, so that it comes out of a shoe; which foot, burnt in; iron at the heel.
  p.line([[14, 12], [9, 45]], '#6f4319', 2);
  for (const [x, y] of [[3, 13], [20, 25]] as const) {
    p.oval(x, y, 2.6, 2.6, '#6f4319');
    p.oval(x - 0.4, y - 0.4, 1.4, 1.4, '#e8bb7c');
  }
  p.text('左', -3, 37, 13, '#5c3512');
  p.rect(-15, 43, 21, 4.4, '#7d8696', 1.5);
}

/** The red cord with its clip, hanging from (0,0). `cut` leaves a stump. */
export function strap(p: Pen, sway: number, cut = false): void {
  if (cut) {
    p.flow([[0, 0], [-3 + sway * 0.3, 8], [-1 + sway * 0.5, 15]], RED, 4);
    return;
  }
  p.flow([[0, 0], [-8 + sway * 0.4, 16], [-5 + sway, 36], [2 + sway * 1.2, 46]], shade(RED, 0.4), 5.4);
  p.flow([[0, 0], [-8 + sway * 0.4, 16], [-5 + sway, 36], [2 + sway * 1.2, 46]], RED, 4);
  p.flow([[0, 0], [9 + sway * 0.4, 14], [10 + sway, 34], [2 + sway * 1.2, 46]], RED, 4);
  p.rect(-1.6 + sway * 1.2, 45, 7, 9, '#b9c0cc', 2);
  p.arc(2 + sway * 1.2, 57, 3.4, 0, 7, '#b9c0cc', 2);
}

export interface Look {
  /** For each needle, whether it is on. */
  ribs: readonly boolean[];
  /** How much of the cloth is sewn on, 0 to 1. */
  cloth: number;
  handle: boolean;
  cord: boolean | 'cut';
  pole: Kasa['pole'];
  /** The pole has given way, 0 to 1. */
  crack?: number;
  /** 0 folded, 1 open. */
  open?: number;
}
export const lookOf = (k: Kasa): Look => ({ ribs: NEEDLES.map((_, i) => i < k.ribs), cloth: k.cloth ? 1 : 0, handle: k.handle, cord: k.cord, pole: k.pole });

/** `flap` moves the cloth: 0 still, 1 a gale. */
export function umbrella(p: Pen, look: Look, t: number, flap = 0.12, lean = LEAN): void {
  const { ribs, crack = 0, open = 1 } = look;
  const wave = (i: number) => Math.sin(t * (2 + flap * 9) + i * 1.9) * (1.5 + flap * 13);
  const upper = () => {
    const hub: Dot = [0, TOP];
    const runner: Dot = [0, RIM - 32 + (1 - open) * 34];
    const tips = NEEDLES.map((n) => tipOf(n.turn, open));
    const reach = (i: number) => clamp01(look.cloth * 8 - SEWN.indexOf(i));
    const panel = (i: number) => {
      const f = reach(i);
      if (!f) return;
      const { a, b, blue, near: front } = PANELS[i];
      const full = f === 1;
      const [ta, tb] = [tipOf(a, open), tipOf(b, open)];
      const A: Dot = [lerp(hub[0], ta[0], f), lerp(hub[1], ta[1], f)];
      const B: Dot = [lerp(hub[0], tb[0], f), lerp(hub[1], tb[1], f)];
      const mid: Dot = [(A[0] + B[0]) / 2 + wave(i) * 0.4, (A[1] + B[1]) / 2 - 9 * f + wave(i)];
      const colour = blue ? BLUE : GREEN;
      // The light comes from the upper right; inside it is in its own shade.
      const side = Math.cos((((a + b) / 2) * Math.PI) / 180);
      const base = front ? (side > 0.4 ? lit(colour, 0.2) : side < -0.6 ? shade(colour, 0.2) : colour) : shade(colour, 0.5);
      const { ctx } = p;
      const edge = () => {
        ctx.beginPath();
        ctx.moveTo(hub[0], hub[1]);
        ctx.lineTo(A[0], A[1]);
        ctx.quadraticCurveTo(mid[0], mid[1], B[0], B[1]);
        ctx.closePath();
      };
      ctx.fillStyle = base;
      edge();
      ctx.fill();
      ctx.save();
      edge();
      ctx.clip();
      if (front) {
        // Two curtains: the green one has woven stripes, the blue one small flowers.
        for (let j = 1; j < 5; j++) {
          const q = j / 5;
          const foot: Dot = [lerp(A[0], B[0], q), lerp(A[1], B[1], q) + 4];
          if (!blue) p.line([hub, foot], j % 2 ? '#5cb787' : '#2c7d54', j % 2 ? 2.4 : 1.2);
          else for (const r of [0.42, 0.64, 0.86]) p.oval(lerp(hub[0], foot[0], r + (j % 2) * 0.1), lerp(hub[1], foot[1], r + (j % 2) * 0.1), 1.7, 1.7, '#cfe4f8');
        }
        ctx.strokeStyle = shade(colour, 0.32);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(A[0], A[1] - 6);
        ctx.quadraticCurveTo(mid[0], mid[1] - 6, B[0], B[1] - 6);
        ctx.stroke();
      } else p.line([hub, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]], shade(colour, 0.62), 2);
      ctx.restore();
      if (!full) {
        // The needle still at work.
        p.line([A, [A[0] + 9, A[1] + 12]], '#eef1f6', 1.6);
      }
    };
    const rib = (i: number) => ribs[i] && needle(p, i, hub, tips[i]);
    const stay = (i: number) => ribs[i] && p.line([runner, [lerp(hub[0], tips[i][0], 0.56), lerp(hub[1], tips[i][1], 0.56)]], near(NEEDLES[i].turn) ? '#8a92a3' : '#5e6677', 2);
    const each = (front: boolean, draw: (i: number) => void) => NEEDLES.forEach((n, i) => near(n.turn) === front && draw(i));

    PANELS.forEach((q, i) => !q.near && panel(i));
    each(false, stay);
    each(false, rib);
    pole(p, look.pole, TOP - 8, -52);
    if (ribs.some(Boolean)) {
      p.rect(-6.4, runner[1] - 6, 12.8, 13, '#4a505e', 3);
      p.rect(-5, runner[1] - 5, 4, 11, '#9aa3b5', 2);
    }
    each(true, stay);
    if (look.cloth < 1) each(true, rib);
    PANELS.forEach((q, i) => q.near && panel(i));
    if (look.cloth >= 1) {
      // Near needles are felt through the cloth; only their heads look out.
      each(true, (i) => {
        p.line([hub, tips[i]], shade(tips[i][0] > -21 ? BLUE : GREEN, 0.3), 2.2);
        const { w, head } = NEEDLES[i];
        p.oval(tips[i][0], tips[i][1], w * 0.62 + 3.4, w * 0.62 + 3.4, shade(head, 0.35));
        p.oval(tips[i][0] - 0.6, tips[i][1] - 0.8, w * 0.62 + 2.4, w * 0.62 + 2.4, head);
      });
      // Where green and blue are sewn together, in white thread.
      const seam = tips[1];
      for (let q = 0.12; q < 0.97; q += 0.115) p.line([[lerp(hub[0], seam[0], q) - 3.4, lerp(hub[1], seam[1], q) - 1.4], [lerp(hub[0], seam[0], q) + 3.4, lerp(hub[1], seam[1], q) + 1.4]], '#fbf6e6', 1.7);
    }
    if (ribs.some(Boolean)) {
      // String round the top, where the needles are tied to the pole.
      for (let j = 0; j < 4; j++) p.line([[-7, TOP - 3 + j * 3.4], [7, TOP - 5 + j * 3.4]], j % 2 ? '#e7dcc0' : '#bfae86', 2.4);
    }
    if (look.pole === 'new') p.poly([[-3.4, TOP - 7], [3.4, TOP - 7], [1.2, TOP - 26], [-1.2, TOP - 26]], '#d9b25a');
    if (look.cord) p.at(tips[4][0], tips[4][1] - 2, -lean * 0.8, () => strap(p, Math.sin(t * (1.4 + flap * 5)) * (2 + flap * 16), look.cord === 'cut'));
  };
  p.at(HOLD[0], HOLD[1], lean, () => {
    pole(p, look.pole, -54, look.handle ? 34 : 46);
    if (look.pole === 'broom')
      // The wire that once held the twigs.
      for (const y of [17, 22, 27]) p.line([[-5.4, y], [5.4, y - 1.6]], '#6b6f7a', 2.2);
    if (crack) {
      p.at(0, -52, -0.55 * crack, upper);
      p.line([[-5, -54], [2, -47], [5, -56], [-2, -62]], '#f6e4b0', 2);
    } else p.at(0, -52, 0, () => (p.ctx.translate(0, 52), upper()));
    if (look.handle) p.at(0, 27, -lean * 0.5, () => last(p));
  });
}

const EACH = 0.34;
/** From one place to another through the air: `k` 0 to 1. */
const fly = (a: Dot, b: Dot, k: number, up: number): Dot => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * up];

export interface Places {
  /** Where needle `i` waits before it is put on, or lies after it has come off: its foot and its head. */
  needle(i: number): readonly [Dot, Dot];
  /** The top of the ankle, and how the last lies. */
  last: readonly [Dot, number];
  strap: Dot;
}
/**
 * One side: the umbrella as it is at this moment, with the parts that are on their way. Coming, they rise from
 * where they waited; going, they fall. `off` parts stay in sight where they fell for the rest of the day.
 */
export function side(p: Pen, s: Side, places: Places, t: number, more: { flap?: number; cloth?: number; crack?: number; cut?: boolean; open?: number } = {}): void {
  const { from, to, since } = s;
  const now = since === undefined ? from : to;
  if (!now) return;
  const look = lookOf(now);
  const coming = since !== undefined && !!to;
  const [was, will] = [from ?? now, to ?? now];
  const ribs = [...look.ribs];
  const moving: (() => void)[] = [];
  const done = since ?? 0;
  const swing = LEAN;
  NEEDLES.forEach((n, i) => {
    const [had, has] = [i < was.ribs, i < will.ribs];
    if (had === has || since === undefined) return;
    const step = i - Math.min(was.ribs, will.ribs);
    const on = [toHalf([0, TOP], swing), toHalf(tipOf(n.turn), swing)] as const;
    const off = places.needle(i);
    if (has) {
      const k = ease(clamp01((done - step * EACH) / 0.8));
      ribs[i] = k >= 1;
      if (k < 1) moving.push(() => needle(p, i, fly(off[0], on[0], k, 40), fly(off[1], on[1], k, 70)));
    } else {
      const k = clamp01((done - step * EACH) / 0.75);
      ribs[i] = k <= 0;
      if (k > 0) {
        const drop = k * k;
        const hop = k >= 1 ? 0 : Math.sin(k * 5) * 6;
        moving.push(() => needle(p, i, [lerp(on[0][0], off[0][0], k), lerp(on[0][1], off[0][1], drop) + hop], [lerp(on[1][0], off[1][0], k), lerp(on[1][1], off[1][1], drop)]));
      }
    }
  });
  let held = look.handle;
  if (since !== undefined && was.handle !== will.handle) {
    const on = toHalf([0, 27], swing);
    const [lie, turn] = places.last;
    const k = coming && will.handle ? 1 - ease(clamp01(done / 0.9)) : clamp01(done / 0.7);
    held = k === 0;
    if (k > 0) moving.push(() => p.at(lerp(on[0], lie[0], k), lerp(on[1], lie[1], will.handle ? k : k * k), lerp(swing * 0.5, turn, k), () => last(p)));
  }
  let tied: Look['cord'] = more.cut ? 'cut' : look.cord;
  if (since !== undefined && was.cord !== will.cord) {
    const on = toHalf(tipOf(NEEDLES[4].turn), swing);
    const k = will.cord ? 1 - ease(clamp01(done / 1)) : clamp01(done / 0.8);
    tied = will.cord ? k === 0 : false;
    if (k > 0) moving.push(() => p.at(lerp(on[0], places.strap[0], k), lerp(on[1], places.strap[1], will.cord ? k : k * k), k * (will.cord ? 0.4 : 1.7), () => strap(p, 0)));
  }
  umbrella(p, { ribs, cloth: more.cloth ?? look.cloth, handle: held, cord: tied, pole: look.pole, crack: more.crack, open: more.open }, t, more.flap);
  for (const draw of moving) draw();
}

/** What is the same on both sides, marked: the pole and the needles that both of them have. */
export function marked(p: Pen, ribs: number, k: number): void {
  p.ctx.globalAlpha = k;
  p.at(HOLD[0], HOLD[1], LEAN, () => {
    p.line([[0, TOP - 8], [0, 46]], '#ffe14a', 19);
    for (let i = 0; i < ribs; i++) p.line([[0, TOP], tipOf(NEEDLES[i].turn)], '#ffe14a', NEEDLES[i].w + 11);
  });
  p.ctx.globalAlpha = 1;
}

/** The cloth by itself, blown about: `w` and `h` are its size, `fold` how much it curls. */
export function sheet(p: Pen, w: number, h: number, t: number, fold: number): void {
  const wave = (x: number) => Math.sin(t * 6 + x * 5) * fold;
  const half = (from: number, to: number, colour: string) => {
    const xs = [0, 0.34, 0.67, 1].map((q) => lerp(from, to, q));
    p.blob([...xs.map((x, i) => [x * w, -h / 2 + wave(x), i % 3 ? undefined : 1] as unknown as Dot), ...xs.toReversed().map((x, i) => [x * w, h / 2 + wave(x + 0.3), i % 3 ? undefined : 1] as unknown as Dot)], colour);
  };
  half(-0.5, 0.02, GREEN);
  half(0, 0.5, BLUE);
  for (const x of [-0.38, -0.25, -0.12]) p.line([[x * w, -h / 2 + wave(x)], [x * w, h / 2 + wave(x + 0.3)]], '#5cb787', w * 0.018);
  for (const [x, y] of [[0.14, -0.2], [0.3, 0.1], [0.4, -0.25], [0.18, 0.28]]) p.oval(x * w, y * h + wave(x + 0.15), w * 0.014, w * 0.014, '#cfe4f8');
  p.line([[0, -h / 2 + wave(0)], [0, h / 2 + wave(0.3)]], blend(GREEN, '#fbf6e6', 0.8), w * 0.012);
}
