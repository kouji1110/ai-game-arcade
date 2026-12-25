/** The stage for 「もちは、のばすほど低い」: the piece between the two is as long as the note that sounds. */
import { clamp01, lerp } from '../../film/engine';
import type { Dot, Pen } from '../kasa/pen';
import type { Forms, Look } from '../near';
import type { Act } from './acts';
import { HELD, lengthFor, longAt, mochiOf } from './acts-mochi';
import { bandsman, between, cueBefore, cueOf, FLOOR, folk, STAGE, tortoise } from './draw';

const HOLDER: Look = { coat: '#c8503c', hair: 'bun', tone: '#2f2622' };
const RUNNER: Look = { coat: '#3f6fa8', hair: 'short', tone: '#3a2c26' };
const RICE = '#fffaf0';
/** Where the two stand when each has a piece. */
const APART = [196, 520] as const;
const K = 0.94;

/** The middle of a long one is thin when it is long: there is only so much of it. */
function rice(pen: Pen, a: number, b: number, y: number, much: number, sag: number, shake: number): void {
  const w = b - a;
  const fat = Math.min(15, Math.max(2.4, (much * 5200) / w / 2));
  const mid = (k: number) => y + sag * 4 * k * (1 - k) + Math.sin(k * Math.PI) * shake;
  const steps = [0, 0.15, 0.35, 0.5, 0.65, 0.85, 1];
  const half = (k: number) => fat * (0.92 + 0.34 * (2 * k - 1) ** 6);
  const body: Dot[] = [...steps.map((k): Dot => [a + w * k, mid(k) - half(k)]), ...[...steps].reverse().map((k): Dot => [a + w * k, mid(k) + half(k)])];
  pen.blob(body.map(([x, q]): Dot => [x, q + 2.4]), 'rgba(90,60,50,0.45)');
  pen.blob(body, RICE);
  // Some flour, and the side away from the light
  pen.flow([0.06, 0.35, 0.65, 0.94].map((k): Dot => [a + w * k, mid(k) + half(k) * 0.55]), 'rgba(214,188,150,0.55)', Math.max(1.2, fat * 0.3));
}

/** Pine, a rising sun and two round rice cakes. */
export function mochiScenery(pen: Pen): void {
  pen.oval(500, 236, 132, 132, 'rgba(214,72,56,0.86)');
  for (const [y, r] of [[318, 92], [262, 62]] as const) {
    pen.oval(500, y + 4, r, r * 0.42, '#e2d3bd');
    pen.oval(500, y - 3, r, r * 0.42, RICE);
  }
  pen.oval(500, 226, 18, 16, '#ef8a2c');
  pen.poly([[494, 212], [500, 200], [518, 202], [506, 213]], '#4f8a4a');
  for (const e of [-1, 1]) for (const [dx, y, r] of [[330, 180, 62], [270, 226, 50], [352, 262, 70]] as const) {
    pen.oval(500 + e * dx, y, r, r * 0.42, 'rgba(62,112,84,0.8)');
    pen.oval(500 + e * dx, y - 8, r * 0.76, r * 0.26, 'rgba(98,150,106,0.8)');
  }
}

/** Past the right curtain the way goes on behind the painted cloth, back to the left. */
const behind = (x: number) => 2 * STAGE[1] - x;
/** Somebody on the other side of the cloth, with the light at their back. */
function shadow(pen: Pen, x: number, t: number, falls: number): void {
  const ink = 'rgba(74,34,40,0.5)';
  const step = Math.sin(t * 17) * (falls > 0 ? 0.3 : 1);
  // Only the cloth takes it, not the boards.
  pen.ctx.save();
  pen.ctx.beginPath();
  pen.ctx.rect(STAGE[0], 60, STAGE[1] - STAGE[0], 336);
  pen.ctx.clip();
  if (!falls) pen.line([[STAGE[1], 306], [x + 30, 306]], ink, 6);
  pen.at(x, 396 - Math.sin(Math.min(1, falls) * Math.PI) * 26, -falls * 1.5, () => {
    // One outline, so that nothing is darker where two parts lie over each other
    pen.blob([[-10, -152], [10, -152], [24, -138], [24, -114], [13, -100], [26, -90], [30, -40], [12 + step * 20, -2], [2 + step * 20, 0], [0, -36], [-2 - step * 20, 0], [-14 - step * 20, -2], [-30, -40], [-26, -90], [-13, -100], [-24, -114], [-24, -138]], ink);
    pen.poly([[24, -96], [32, -94], [32, -82], [24, -78]], ink);
  }, 1.16);
  pen.ctx.restore();
}

/** Where the runner's end of the whole piece is. */
export const runsTo = (act: Act, t: number): number => HELD + longAt(mochiOf(act).one, t);

export function mochiPiece(pen: Pen, f: Forms, act: Act, t: number, bow: number): void {
  // How high the ends are held, and the middle of a face.
  const HANDS = FLOOR - 62;
  const TOP = FLOOR + 8 - 146 * K;
  const { one, halves } = mochiOf(act);
  const snap = cueOf(act, 'snap')!.at;
  const back = cueOf(act, 'join')!.at;
  const gone = cueOf(act, 'gone')!.at;
  const duet = halves[0][0]!.at;
  // The notes are written on the boards, each where the runner has to be.
  for (const [name, key] of [['ド', 48], ['ソ', 55], ['ド', 60], ['ミ', 64], ['ソ', 67], ['ド', 72]] as const) {
    const x = HELD + lengthFor(key);
    const on = t < snap && Math.abs(runsTo(act, t) - x) < 5;
    pen.oval(x, FLOOR + 1, 17, 9, on ? '#f7d23e' : '#fbf6e8');
    pen.text(name, x, FLOOR + 6, 15, '#2a2430');
  }
  // On the cloth, so before everybody who stands on this side of it
  const far = runsTo(act, Math.min(t, snap));
  if (far > STAGE[1] && t < snap + 1.6) shadow(pen, behind(far), t, between(t, snap, snap + 0.45));
  for (const [who, x] of [['clarinet', 268], ['guitar', 652], ['bass', 746]] as const) bandsman(pen, f, who, act, t, x, undefined, bow);
  tortoise(pen, f, 864, FLOOR - 4, 0.62, 0.04, 99, false);

  /** A person whose hands are at these places of the stage. */
  const hands = (x: number, look: Look, a: Dot, b: Dot, more: { walk?: number; mouth?: number; lean?: number; eyes?: 'open' | 'shut' }) => {
    const own = ([hx, hy]: Dot): Dot => [(hx - x) / K, (hy - TOP) / K];
    const arm = (e: number, h: Dot): readonly [Dot, Dot] => [[(e * 25 + h[0]) / 2 + e * 3, (38 + h[1]) / 2 + 9], h];
    folk(pen, f, x, FLOOR + 8, K, look, { ...more, lean: 0, arms: [arm(-1, own(a)), arm(1, own(b))] });
  };
  const idle = (x: number, look: Look, more = {}) => folk(pen, f, x, FLOOR + 8, K, look, { lean: bow * 0.24, arms: [[[-32, 58], [-14, 76]], [[32, 58], [14, 76]]], ...more });

  if (t < snap) {
    const x = runsTo(act, t);
    const speed = Math.abs(x - runsTo(act, t - 0.06));
    const now = one.findLast((p) => p.at <= t);
    const sounds = !!now && t < now.at + now.len;
    const hard = t > 64 * 0.24;
    if (x < STAGE[1] + 40) {
      hands(x + 34, RUNNER, [x, HANDS], [x + 6, HANDS + 9], { walk: speed > 2 ? t * 1.9 : undefined, mouth: hard ? 0.5 + 0.4 * Math.sin(t * 11) : 0 });
      if (hard) for (const i of [0, 1, 2]) {
        const k = (t * 1.7 + i / 3) % 1;
        pen.oval(x + 34 + (i - 1) * 26 + (i - 1) * k * 16, TOP - 24 - Math.sin(k * Math.PI) * 18 + k * 18, 3.4, 5, `rgba(70,150,200,${(1 - k).toFixed(2)})`);
      }
    }
    rice(pen, HELD, Math.min(x, STAGE[1] + 20), HANDS, x > STAGE[1] ? 0.95 : 1, 3 + (sounds ? 0 : 7), sounds ? Math.sin(t * 47) * 2.6 : 0);
    hands(HELD - 36, HOLDER, [HELD - 6, HANDS + 9], [HELD, HANDS], { mouth: x > STAGE[1] ? 1 : 0, eyes: x > STAGE[1] ? 'shut' : 'open' });
    return;
  }
  /** Both cheeks full, first one and then the other. */
  const cheeks = (x: number, i: number, full: number) => {
    for (const e of [-1, 1]) pen.oval(x + e * 13 * K, TOP + 9 * K, (6 + 6 * full + e * 2.4 * Math.sin(t * 7 + i * 1.6)) * K, (6 + 5 * full) * K, '#f0bf9c');
    pen.oval(x, TOP + 10 * K, 4 * K, 2.2 * K, '#8c4a3c');
  };
  ([[HOLDER, 0], [RUNNER, 1]] as const).forEach(([look, i]) => {
    const pulls = halves[i];
    const comes = between(t, back, back + 2.4);
    const x = i ? lerp(1060, APART[1], comes) : lerp(HELD - 36, APART[0], comes);
    const mine = pulls.at(-1)!;
    const eaten = t > mine.at + 0.45;
    if (bow > 0 || eaten) {
      const full = bow > 0 ? 0 : 1 - between(t, gone + 3.4, gone + 4.2);
      idle(x, look, { eyes: full > 0.5 ? 'shut' : 'open' });
      if (full > 0) cheeks(x, i, full);
      return;
    }
    // She falls back when it gives way, and her end comes flying after.
    if (!i && t < snap + 1.5) {
      const down = between(t, snap, snap + 0.25) * (1 - between(t, snap + 1, snap + 1.5));
      const flies = Math.exp(-(t - snap) * 4);
      const end: Dot = [HELD + 30 - down * 20 + flies * 420, HANDS + 46 - 40 * flies];
      pen.at(x - down * 8, FLOOR + 8, -down * 0.32, () => pen.at(-x, -FLOOR - 8, 0, () => hands(x, look, [HELD - 12, HANDS + 9], [HELD, HANDS - 30 * down], { mouth: 1 })));
      pen.flow([[HELD - down * 34, HANDS - 18 * down], [HELD + 14, HANDS + 34 * (1 - flies)], end], RICE, 8);
      pen.oval(end[0], end[1], 9, 8, RICE);
      return;
    }
    if (t < duet - 1) {
      // The end that flew back, hanging from the hand
      const fell = clamp01((t - snap) / 0.5);
      const drop = lerp(40, 96, fell);
      const h: Dot = [x + (i ? -34 : 36), HANDS - 8];
      hands(x, look, i ? h : [x - 26, HANDS + 22], i ? [x + 26, HANDS + 22] : h, { walk: comes > 0 && comes < 1 ? t * 1.2 : undefined, eyes: 'open' });
      const swing = Math.sin((t - snap) * 7) * 16 * Math.exp(-(t - snap) * 0.8);
      pen.flow([h, [h[0] + swing * 0.4, h[1] + drop * 0.5], [h[0] + swing, h[1] + drop]], RICE, 9);
      pen.oval(h[0] + swing, h[1] + drop, 7, 9, RICE);
      return;
    }
    const w = longAt(pulls, t);
    const bite = cueBefore(act, 'bite', t);
    const at = t > duet + 9 && bite && bite.n === i ? Math.exp(-(t - bite.at) * 5) : 0;
    const y = lerp(HANDS + 4, HANDS - 34, between(t, act.cues.find((c) => c.kind === 'bite')!.at - 1, act.cues.find((c) => c.kind === 'bite')!.at)) - at * 6;
    hands(x, look, [x - w / 2, y], [x + w / 2, y], { mouth: at > 0.3 ? 1 : 0 });
    if (at < 0.3 && t > act.cues.find((c) => c.kind === 'bite')!.at) cheeks(x, i, 0.6);
    const now = pulls.findLast((p) => p.at <= t);
    rice(pen, x - w / 2, x + w / 2, y, 0.4 * Math.min(1, w / 110), 2, now && t < now.at + now.len ? Math.sin(t * 61) * 1.8 : 0);
  });
}
/** Where a narrow window looks: at both ends when they fit, else at whoever runs, on this side of the cloth or the other. */
export function mochiFocus(act: Act, t: number): number {
  const snap = cueOf(act, 'snap')!.at;
  const at = (u: number) => {
    const x = runsTo(act, Math.max(0, u));
    return u >= snap ? 400 : Math.max(400, Math.min(640, x > STAGE[1] ? behind(x) + 40 : x - 215));
  };
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += at(t - i * 0.07);
  return sum / 12;
}
