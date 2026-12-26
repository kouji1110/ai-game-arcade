import { lerp, ramp, type Pt } from './engine';
import { person, type Figure } from './figures';
import { box, disc, type Ctx } from './kit';

/**
 * What the people round about do by themselves while the story goes on in front of them: small everyday things, each at
 * a time of their own. Pure functions of the time. None of them lifts a hand the way a bid does, except the head
 * scratcher, who is kept to the ends of a scene.
 */
export type Doing = 'fan' | 'whisper' | 'listen' | 'doze' | 'scratch' | 'count' | 'watch' | 'read' | 'peer' | 'yawn' | 'arms' | 'cup' | 'dab';
export type Habit = readonly [what: Doing, from: number, to: number];

/** How long it takes to begin and to leave off. */
const EASE = 0.5;
export const share = (t: number, from: number, to: number) => ramp(t, from, from + EASE) * (1 - ramp(t, to - EASE, to));

type Prop = 'paper' | 'notes' | 'watch' | 'sheet' | 'cup' | 'cloth';
interface Pose { near?: Pt; far?: Pt; lean?: number; nod?: number; sing?: number; shut?: number; lift?: number; prop?: Prop }

/** `s` is the height of the shoulders, in the figure's units: hands are placed from there. */
function pose(what: Doing, t: number, from: number, to: number, s: number, sit: boolean): Pose {
  switch (what) {
    case 'fan': return { near: [14 + Math.sin(t * 8) * 1.6, s + 2], nod: -0.1, prop: 'paper' };
    case 'whisper': return { near: [10.5, s - 4], lean: sit ? 0.22 : 0.09, nod: 0.08, sing: 0.12 + 0.14 * Math.abs(Math.sin(t * 9)) };
    case 'listen': return { lean: sit ? -0.14 : -0.07, nod: -0.17 };
    case 'doze': {
      // The head sinks slowly, then comes up with a start.
      const woke = ramp(t, to - 1, to - 0.78); const down = ramp(t, from, from + 1.4) * (1 - woke);
      return { nod: 0.46 * down - 0.14 * woke * (1 - ramp(t, to - 0.7, to - 0.2)), lean: 0.09 * down, shut: down > 0.3 ? 1 : 0 };
    }
    case 'scratch': return { far: [-8.5 + Math.sin(t * 13) * 1.3, s - 19], nod: 0.16 };
    case 'count': return { near: [11, s + 18 + Math.sin(t * 9) * 0.9], far: [15, s + 17], nod: 0.3, prop: 'notes' };
    case 'watch': return { near: [13, s + 7], nod: 0.26, prop: 'watch' };
    case 'read': return { near: [15, s + 9], far: [18, s + 7], nod: 0.14, prop: 'sheet' };
    case 'peer': return { lean: sit ? 0.15 : 0.04, nod: -0.18, lift: sit ? 0.035 : 0.045 };
    case 'yawn': return { near: [9, s - 5], nod: -0.2, sing: 0.9, shut: 1 };
    case 'arms': return { near: [3, s + 14], far: [12, s + 11], nod: 0.06 };
    case 'cup': {
      const sip = ramp(t, from + 0.8, from + 1.2) * (1 - ramp(t, to - 1, to - 0.6));
      return { near: [lerp(13, 10, sip), lerp(s + 9, s - 3, sip)], nod: -0.1 * sip, prop: 'cup' };
    }
    case 'dab': return { near: [9.5, s - 9 + Math.sin(t * 5) * 0.8], nod: 0.2, shut: 1, prop: 'cloth' };
  }
}

/** The figure with whatever it is doing now mixed in, and what it has in its hand. */
export function acting(f: Figure, habits: readonly Habit[], t: number): { f: Figure; prop?: { kind: Prop; at: Pt; k: number } } {
  const s = f.sit ? -41 : -77;
  let out: Figure = f; let prop: { kind: Prop; at: Pt; k: number } | undefined;
  for (const [what, from, to] of habits) {
    const k = share(t, from, to); if (k <= 0) continue;
    const p = pose(what, t, from, to, s, !!f.sit);
    const mix = (a: Pt, b: Pt): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    out = {
      ...out,
      ...(p.near ? { near: mix(out.near ?? [6, s + 30], p.near) } : {}),
      ...(p.far ? { far: mix(out.far ?? [-3, s + 30], p.far) } : {}),
      lean: lerp(out.lean ?? 0, p.lean ?? out.lean ?? 0, k), nod: lerp(out.nod ?? 0, p.nod ?? out.nod ?? 0, k),
      sing: lerp(out.sing ?? 0, p.sing ?? out.sing ?? 0, k), shut: lerp(out.shut ?? 0, p.shut ?? out.shut ?? 0, k),
      y: out.y - (p.lift ?? 0) * out.h * k,
    };
    if (p.prop) prop = { kind: p.prop, at: out.near!, k };
  }
  return prop ? { f: out, prop } : { f: out };
}

/** The thing in the hand, drawn over it, in the figure's own units. */
function thing(ctx: Ctx, t: number, f: Figure, { kind, at: [x, y], k }: { kind: Prop; at: Pt; k: number }) {
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale((f.h / 100) * f.face, f.h / 100); ctx.translate(x, y); ctx.globalAlpha *= Math.min(1, k * 2);
  if (kind === 'paper') { ctx.rotate(0.1 + Math.sin(t * 8) * 0.42); box(ctx, -3, -15.5, 10, 13, 0.8, '#f4ecdc'); for (let i = 0; i < 3; i++) box(ctx, -1.4, -13.1 + i * 3.2, 6.6, 0.9, 0, '#8d7f96'); }
  else if (kind === 'notes') { for (const [i, c] of ['#7fa37a', '#a8c49a', '#8fb389'].entries()) { ctx.save(); ctx.rotate(-0.28 + i * 0.2 + (i === 2 ? Math.sin(t * 9) * 0.16 : 0)); box(ctx, -1, -6 - i * 0.6, 10, 5.4, 0.6, c); ctx.restore(); } }
  else if (kind === 'watch') { disc(ctx, -3.2, -0.2, 2.1, '#c99a34'); disc(ctx, -3.2, -0.2, 1.2, '#e9e2d0'); }
  else if (kind === 'sheet') { ctx.rotate(0.12); box(ctx, -1, -12, 12, 15, 0.8, '#f4ecdc'); for (let i = 0; i < 4; i++) box(ctx, 1, -9 + i * 2.8, 8 - (i % 2) * 2.4, 0.9, 0, '#8d7f96'); }
  else if (kind === 'cup') { box(ctx, 0, -5, 5.4, 6.4, 1.2, '#f4ecdc'); box(ctx, 0, -5, 5.4, 1.4, 0.6, '#6a4634'); }
  else { box(ctx, -1.4, -3, 6, 5.4, 2, '#f7f3ea'); }
  ctx.restore();
}

/** Somebody who is there for their own reasons. */
export function bystander(ctx: Ctx, t: number, f: Figure, habits: readonly Habit[] = []) {
  const now = acting(f, habits, t);
  person(ctx, now.f);
  if (now.prop) thing(ctx, t, now.f, now.prop);
}
