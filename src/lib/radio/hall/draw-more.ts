/**
 * The stage for the pieces of acts-more.ts. The sheets of music in these pictures are the notes that are played, and the
 * mark on them is where the players are.
 */
import { clamp01, lerp } from '../../film/engine';
import { type Dot, type Pen } from '../kasa/pen';
import type { Forms, Look } from '../near';
import type { Act } from './acts';
import { flightOf, flyY, fromTheOtherSide, marksOf, PAGES, SHEET, SHOPPING, stepOf } from './acts-more';
import { BAND, bandsman, between, cueBefore, cueOf, FLOOR, folk, keyboard, ORDINARY, pianist, smooth, STAGE, tortoise } from './draw';

const INK = '#2a2430';
const PAPER = '#fbf6e8';
const MIDDLE = stepOf('B4');
const lenOf = (word: string) => Number(word.split(':')[1] ?? 1);

/* ---- written music ---- */
/** The sign at the beginning of a staff whose middle line is at `y`; `g` is the space between two lines. */
function clef(pen: Pen, x: number, y: number, g: number, ink: string): void {
  pen.flow([[1.1, 1.3], [0.2, 0.5], [-0.9, 1.1], [-0.4, 2.1], [1, 2], [1.4, 0.9], [0.2, 0.1], [-1.4, 1], [-1.2, -0.6], [0.6, -2], [0.7, -3.3], [0, -3.1], [0, -1.4], [0.6, 2.6], [0.2, 3.6], [-0.7, 3.2]].map(([a, b]): Dot => [x + a * g, y + b * g]), ink, g * 0.3);
}
function noteHead(pen: Pen, x: number, y: number, g: number, name: string, len: number, beat: number, mark?: string): void {
  const step = stepOf(name) - MIDDLE;
  const ny = y - (step * g) / 2;
  if (mark) pen.oval(x, ny, g * 1.6, g * 1.6, mark);
  for (let s = 6; s <= Math.abs(step); s += 2) pen.line([[x - g, y - (Math.sign(step) * s * g) / 2], [x + g, y - (Math.sign(step) * s * g) / 2]], INK, g * 0.13);
  const up = step < 0 ? 1 : -1;
  const open = len >= beat * 2;
  if (len < beat * 4) {
    const sx = x + up * g * 0.56;
    pen.line([[sx, ny], [sx, ny - up * g * 3]], INK, g * 0.17);
    if (len < beat) pen.flow([[sx, ny - up * g * 3], [sx + g * 0.9, ny - up * g * 2.1], [sx + g * 0.7, ny - up * g * 1.3]], INK, g * 0.24);
  }
  pen.oval(x, ny, g * 0.68, g * 0.52, INK, -0.35);
  if (open) pen.oval(x, ny, g * 0.44, g * 0.24, PAPER, -0.35);
  if (len === beat * 1.5 || len === beat * 3) pen.oval(x + g * 1.15, ny - g * 0.25, g * 0.18, g * 0.18, INK);
}
interface Score { words: readonly string[]; x: number; y: number; w: number; g: number; gap: number; perLine: number; beat: number }
function score(pen: Pen, { words, x, y, w, g, gap, perLine, beat }: Score, marks: ReadonlyMap<number, string>): void {
  const total = words.reduce((n, word) => n + lenOf(word), 0);
  for (let l = 0; l < total / perLine; l++) {
    for (let i = -2; i <= 2; i++) pen.line([[x, y + l * gap + i * g], [x + w, y + l * gap + i * g]], '#8b8494', g * 0.12);
    for (const b of [0, 0.5, 1]) pen.line([[x + w * b, y + l * gap - 2 * g], [x + w * b, y + l * gap + 2 * g]], '#8b8494', g * 0.16);
  }
  let at = 0;
  words.forEach((word, i) => {
    const line = Math.floor(at / perLine);
    // In the middle of its time: turned round it stands at the same place.
    noteHead(pen, x + (((at % perLine) + lenOf(word) / 2) / perLine) * w, y + line * gap, g, word.split(':')[0], lenOf(word), beat, marks.get(i));
    at += lenOf(word);
  });
}

/* ---- one sheet, two readers ---- */
const FLUTE = '#f2a27c';
const VIOLIN = '#8ec7e8';
/** Which word somebody has come to who began at `from` with `u` seconds an eighth. */
function wordAt(words: readonly string[], since: number, u: number): number {
  let at = 0;
  return since < 0 ? -1 : words.findIndex((w) => since < (at += lenOf(w)) * u);
}
function sheetPiece(pen: Pen, f: Forms, act: Act, t: number, bow: number): void {
  const words = SHEET.split(' ');
  const turned = cueOf(act, 'turn')!.at;
  const spin = smooth((t - turned - 0.7) / 2) * Math.PI;
  const page = cueBefore(act, 'page', t);
  const marks = new Map<number, string>();
  if (page) {
    const next = act.cues.find((c) => c.kind === 'page' && c.at > page.at);
    const first = act.notes.find((n) => n.at >= page.at && n.at < page.at + 0.01 && (n.inst === 'flute' || n.inst === 'strings'))!;
    // How fast this round goes is read from its own notes.
    const mine = act.notes.filter((n) => n.inst === first.inst && n.at >= page.at && n.at < (next?.at ?? Infinity));
    const text = first.inst === 'flute' === page.at < turned ? words : fromTheOtherSide(SHEET).split(' ');
    const u = (mine[1].at - mine[0].at) / lenOf(text[0]);
    const swapped = page.at > turned;
    for (const [bit, colour, back] of [[1, FLUTE, swapped], [2, VIOLIN, !swapped]] as const) {
      if (!(page.n! & bit)) continue;
      const i = wordAt(back ? [...words].reverse() : words, t - page.at, u);
      if (i >= 0) marks.set(back ? words.length - 1 - i : i, colour);
    }
  }
  const flutter = between(t, turned, turned + 0.5) * (1 - between(t, turned + 2.4, turned + 3));
  pen.line([[500 - 150, 60], [500 - 150, 112]], '#d8d3c8', 1.6);
  pen.line([[500 + 150, 60], [500 + 150, 112]], '#d8d3c8', 1.6);
  pen.at(500, 194 - Math.sin(spin) * 16, spin + Math.sin(t * 9) * 0.03 * flutter, () => {
    pen.rect(-206, -86, 416, 180, 'rgba(24,20,40,0.28)', 4);
    pen.rect(-210, -92, 420, 184, PAPER, 4);
    score(pen, { words, x: -172, y: -64.5, w: 344, g: 6, gap: 43, perLine: 16, beat: 2 }, marks);
    // A beginning at both ends: whoever sits there takes it for the top.
    clef(pen, -190, -64.5, 6, INK);
    pen.at(190, 64.5, Math.PI, () => clef(pen, 0, 0, 6, INK));
  });
  for (const who of ['piano', 'clarinet', 'guitar', 'bass'] as const) {
    if (who === 'piano') {
      keyboard(pen, f, ORDINARY, act, t, 74);
      pianist(pen, f, act, t, ORDINARY, undefined, bow > 0 ? 1 : 0);
    } else bandsman(pen, f, who, act, t, { clarinet: 326, guitar: 684, bass: 764 }[who], undefined, bow);
  }
  bandsman(pen, f, 'flute', act, t, 408, undefined, bow);
  bandsman(pen, f, 'strings', act, t, 596, undefined, bow);
  // The table with the same sheet, small
  pen.oval(500, FLOOR + 14, 62, 8, 'rgba(30,16,20,0.28)');
  for (const x of [458, 534]) pen.rect(x, FLOOR - 42, 7, 54, '#6b4630');
  pen.poly([[452, FLOOR - 58], [548, FLOOR - 58], [562, FLOOR - 40], [438, FLOOR - 40]], '#b98553');
  pen.rect(438, FLOOR - 40, 124, 6, '#7d5536');
  pen.at(500, FLOOR - 49 - Math.sin(spin) * 20, 0, () => {
    const turnBy = (x: number, y: number): Dot => [Math.cos(spin) * x - Math.sin(spin) * y * 1.6, (Math.sin(spin) * x * 0.3 + Math.cos(spin) * y)];
    pen.poly([turnBy(-26, -6), turnBy(26, -6), turnBy(26, 6), turnBy(-26, 6)], PAPER);
    for (const y of [-3, 0, 3]) pen.line([turnBy(-20, y), turnBy(20, y)], '#8b8494', 1);
  });
  tortoise(pen, f, 866, FLOOR + 6, 0.62, 0.04, 99, false);
}

/* ---- the fly ---- */
export function hallScenery(pen: Pen): void {
  for (const step of [2, 4, 6, 8, 10]) pen.line([[STAGE[0], flyY(step)], [STAGE[1], flyY(step)]], 'rgba(110,44,66,0.5)', 2.4);
  clef(pen, 122, flyY(6), 26, 'rgba(110,44,66,0.55)');
}
interface Spot { x: number; y: number; sits: boolean }
export function flyAt(act: Act, t: number): Spot | undefined {
  const path = flightOf(act);
  const i = path.findLastIndex((p) => p.at <= t);
  if (i < 0 || i === path.length - 1) return undefined;
  const [a, b] = [path[i], path[i + 1]];
  const k = clamp01((t - a.at) / (b.at - a.at));
  const sits = a.x === b.x && a.step === b.step;
  return { x: lerp(a.x, b.x, k), y: flyY(lerp(a.step, b.step, k)), sits };
}
const MAESTRO: Look = { coat: '#2b2836', hair: 'bob', tone: '#e6e2da' };
/** Where the conductor stands: in the middle, or a little behind the fly. */
function maestroAt(act: Act, t: number): number {
  const fly = cueOf(act, 'fly')!.at;
  const gone = cueOf(act, 'gone')!.at;
  const spot = (at: number) => {
    const sits = cueBefore(act, 'land', at);
    const p = flyAt(act, at);
    const bang = cueOf(act, 'bang')!.at;
    if (sits && p?.sits) return p.x - lerp(122, 62, between(at, sits.at + 1.4, sits.at + (at < bang ? 5.2 : 3.6)));
    return p ? Math.max(170, Math.min(760, p.x - 34)) : 495;
  };
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += spot(t - i * 0.09);
  return lerp(495, lerp(sum / 12, 495, between(t, gone + 1.4, gone + 3.2)), between(t, fly - 0.6, fly + 0.6));
}
function flyPiece(pen: Pen, f: Forms, act: Act, t: number, bow: number): void {
  keyboard(pen, f, ORDINARY, act, t, 74);
  pianist(pen, f, act, t, ORDINARY, undefined, bow > 0 ? 1 : 0);
  for (const who of ['flute', 'clarinet', 'strings', 'guitar', 'bass'] as const) bandsman(pen, f, who, act, t, BAND[who].x, undefined, bow);
  const spared = cueOf(act, 'gone')!.at;
  tortoise(pen, f, 850, FLOOR + 4, 0.72, 0.04, 99, false);
  const spot = flyAt(act, t);
  // The way it has come in the last second
  if (spot && !spot.sits) for (let i = 1; i < 16; i++) {
    const was = flyAt(act, t - i * 0.055);
    if (was) pen.oval(was.x, was.y, 2, 2, `rgba(60,24,40,${(0.62 * (1 - i / 16)).toFixed(2)})`);
  }
  if (spot) pen.at(spot.x, spot.y + (spot.sits ? 0 : Math.sin(t * 31) * 1.6), spot.sits ? 0 : Math.sin(t * 5) * 0.2, () => {
    const beat = spot.sits ? 0.25 : Math.abs(Math.sin(t * 60));
    for (const e of [-1, 1]) pen.oval(e * 5, -6 - beat * 3, 7, 3.4, 'rgba(236,244,255,0.86)', e * (0.5 + beat * 0.5));
    pen.oval(0, 0, 7.4, 5.4, '#241a26');
    for (const e of [-4, 4]) pen.oval(e, -3, 2.4, 2.4, '#c8402f');
    if (spot.sits) for (const e of [-1, 1]) pen.line([[e * 3, 3], [e * 5 + Math.sin(t * 22) * 1.6, 8]], '#241a26', 1.3);
  }, 1.75);

  const x = maestroAt(act, t);
  const speed = Math.abs(x - maestroAt(act, t - 0.1)) * 10;
  const [k, y] = [0.94, FLOOR + 20];
  const top = y - 146 * k;
  const beatNow = Math.sin((t / 0.46) * Math.PI);
  const land = cueBefore(act, 'land', t);
  const bang = cueOf(act, 'bang')!;
  let aim: Dot = [30 + beatNow * 12, -8 - Math.abs(beatNow) * 26];
  if (spot && t > cueOf(act, 'fly')!.at - 1.2) aim = [(spot.x - x) / k, (spot.y - top) / k];
  if (land && spot?.sits) {
    // High above it, and then either down or not
    const high = between(t, land.at + 1, land.at + 3);
    const spare = land.at > bang.at ? between(t, land.at + 3.6, land.at + 5) : 0;
    aim = [lerp(aim[0], lerp(aim[0] * 0.7, 34, spare), high), lerp(aim[1], lerp(-74, 92, spare), high)];
  }
  const hit = t >= bang.at && t < bang.at + 1.4 ? 1 - between(t, bang.at + 0.8, bang.at + 1.4) : 0;
  if (hit) aim = [lerp(aim[0], 70, hit), lerp(aim[1], 10, hit)];
  if (t > spared + 3) aim = [30 + beatNow * 12, -8 - Math.abs(beatNow) * 26];
  const from: Dot = [23, 38];
  const far = Math.hypot(aim[0] - from[0], aim[1] - from[1]) || 1;
  const reach = Math.min(50, far * 0.6);
  const hand: Dot = [from[0] + ((aim[0] - from[0]) / far) * reach, from[1] + ((aim[1] - from[1]) / far) * reach];
  const long = Math.min(54, Math.max(26, far - reach - 8));
  const tip: Dot = [hand[0] + ((aim[0] - from[0]) / far) * long, hand[1] + ((aim[1] - from[1]) / far) * long];
  const elbow: Dot = [(from[0] + hand[0]) / 2 + 7, (from[1] + hand[1]) / 2 + 9];
  // The other hand waves it goodbye.
  const bye = between(t, spared + 1.2, spared + 1.7) * (1 - between(t, spared + 3.4, spared + 4));
  const other: Dot = bye > 0 ? [-40 + Math.sin(t * 9) * 9, lerp(74, -6, bye)] : [-38 - Math.abs(beatNow) * 5, 66 - (t < spared && land && spot?.sits ? 0 : Math.abs(beatNow) * 20)];
  folk(pen, f, x, y, k, MAESTRO, {
    back: bow === 0, lean: bow * 0.24 + (land && spot?.sits ? 0.1 : 0), walk: speed > 14 && bow === 0 ? t * Math.min(2, 0.5 + speed / 160) : undefined,
    arms: bow > 0 ? [[[-32, 58], [-16, 76]], [[32, 58], [16, 76]]] : [[[-36, 54], other], undefined],
    after: () => {
      if (bow > 0) return;
      f.limb([from, elbow, hand], MAESTRO.coat, 13);
      f.ball(hand[0], hand[1], 6.4, 6, '#ecc4a0');
      pen.line([hand, tip], '#fffaf0', 3.2);
    },
  });
}

/* ---- whoever turns the pages ---- */
const HELPER: Look = { coat: '#e0b43c', hair: 'child', tone: '#5a3626' };
const EASEL = { x: 352, y: 116, w: 252, h: 208 };
function pagePiece(pen: Pen, f: Forms, act: Act, t: number, bow: number): void {
  const { x, y, w, h } = EASEL;
  const now = cueBefore(act, 'page', t) ?? act.cues.find((c) => c.kind === 'page')!;
  const old = act.cues.findLast((c) => c.kind === 'page' && c.at < now.at);
  const flip = clamp01((t - now.at) / 0.34);
  const drop = cueOf(act, 'drop')!.at;
  const last = act.cues.findLast((c) => c.kind === 'page' && c.n === 4)!.at;
  const falseEnd = cueOf(act, 'stop')!.at;
  keyboard(pen, f, ORDINARY, act, t, 74);
  pianist(pen, f, act, t, ORDINARY, undefined, bow > 0 || (t > falseEnd + 0.2 && t < falseEnd + 3) || (t > drop + 0.6 && t < drop + 4) || (t > last - 1.2 && t < last + 1.6) ? 1 : 0);

  for (const e of [-1, 1]) pen.line([[x + w / 2 + e * 50, y + h], [x + w / 2 + e * 96, FLOOR + 6]], '#6b4630', 7);
  pen.rect(x - 12, y - 10, w + 24, h + 20, '#7d5536', 5);
  pen.rect(x - 16, y + h + 6, w + 32, 9, '#5f3f2a', 3);
  const mark = marksOf(act).findLast((q) => q.at <= t);
  const sheet = (n: number) => {
    if (n < 0) return;
    pen.rect(x, y, w, h, PAPER, 2);
    if (n === 0) {
      SHOPPING.forEach((what, i) => {
        const on = mark?.page === 0 && mark.word === i && t >= now.at;
        const wy = y + 36 + i * 45;
        if (on) pen.rect(x + 14, wy - 21, w - 28, 38, '#f7d23e', 5);
        pen.rect(x + 24, wy - 9, 14, 14, INK, 2);
        pen.rect(x + 26.5, wy - 6.5, 9, 9, PAPER, 1);
        pen.text(what, x + w / 2 + 14, wy + 7, 27, INK);
      });
      return;
    }
    const lit = new Map<number, string>();
    if (mark?.page === n && t >= now.at && t < mark.at + 1) lit.set(mark.word, '#f7d23e');
    score(pen, { words: PAGES[n].split(' '), x: x + 30, y: y + 78, w: w - 44, g: 9, gap: 82, perLine: 8, beat: 1 }, lit);
    for (const l of [0, 1]) clef(pen, x + 18, y + 78 + l * 82, 7, INK);
    pen.rect(x + w - 44, y + 8, 34, 30, '#c8503c', 5);
    pen.text(String(n), x + w - 27, y + 32, 25, PAPER);
  };
  sheet(now.n!);
  // The page before goes over the left edge.
  if (old && flip < 1 && old.n! >= 0) {
    const { ctx } = pen;
    ctx.save();
    ctx.translate(x, 0);
    ctx.transform(1 - flip, -flip * 0.12, 0, 1, 0, 0);
    ctx.translate(-x, 0);
    sheet(old.n!);
    pen.rect(x, y, w, h, `rgba(40,30,50,${(flip * 0.3).toFixed(2)})`);
    ctx.restore();
  }
  // Everything on the floor
  const picked = drop + 4.4;
  if (t > drop && t < picked) for (let i = 0; i < 4; i++) {
    const k = clamp01((t - drop - i * 0.14) / 1.9);
    const gone = i < 3 && t > picked - 1.5 + i * 0.5;
    if (gone) continue;
    const px = x + 40 + i * 62 + Math.sin(k * 9 + i * 2) * 36 * (1 - k) + (i - 1.5) * 26 * k;
    const py = lerp(y + 60, FLOOR + 6 + (i % 2) * 9, k * k);
    pen.at(px, py, Math.sin(k * 7 + i) * 0.8 * (1 - k) + i * 0.06, () => {
      const flat = lerp(1, 0.2, k);
      pen.poly([[-34, -26 * flat], [34, -26 * flat], [42, 26 * flat], [-42, 26 * flat]], PAPER);
      for (const q of [-0.4, 0, 0.4]) pen.line([[-28, 26 * flat * q], [30, 26 * flat * q]], '#8b8494', 1.2);
    });
  }
  const hx = 668;
  const turning = Math.max(...act.cues.filter((c) => c.kind === 'page' && c.n! >= 0).map((c) => (t > c.at - 0.5 && t < c.at + 0.6 ? Math.sin(clamp01((t - c.at + 0.5) / 1.1) * Math.PI) : 0)));
  const bent = between(t, drop + 1.4, drop + 2) * (1 - between(t, picked - 0.3, picked + 0.2));
  // One page nobody has found: she stands on it.
  if (t > drop + 1.9 && t < last - 0.4) pen.poly([[hx - 40, FLOOR + 10], [hx + 6, FLOOR + 9], [hx + 14, FLOOR + 17], [hx - 34, FLOOR + 18]], PAPER);
  const lifts = between(t, last - 0.9, last - 0.5) * (1 - between(t, last, last + 0.4));
  folk(pen, f, hx + lifts * 14 - turning * 14, FLOOR + 10, 0.9, HELPER, {
    lean: -bent * 0.5 - turning * 0.08 + bow * 0.24, mouth: t > drop && t < drop + 1.2 ? 1 : 0,
    arms: [[[-38, lerp(52, 42, turning)], bent > 0 ? [-46, 92] : [lerp(-20, -72, turning), lerp(76, 12, turning)]], [[32, 58], bent > 0 ? [-20, 96] : [20, 78]]],
  });
  tortoise(pen, f, 850, FLOOR + 4, 0.72, 0.04, 99, false);
}

export function stageMore(pen: Pen, f: Forms, act: Act, t: number, bow: number): void {
  if (act.id === 'kagami') sheetPiece(pen, f, act, t, bow);
  if (act.id === 'hae') flyPiece(pen, f, act, t, bow);
  if (act.id === 'mekuri') pagePiece(pen, f, act, t, bow);
}
/** Where a narrow window looks. */
export function hallFocus(act: Act, t: number): number {
  if (act.id === 'mekuri') return 450;
  if (act.id === 'hae' && t > cueOf(act, 'fly')!.at - 3 && t < cueOf(act, 'gone')!.at + 1.6) return flyAt(act, t)?.x ?? 500;
  return 500;
}
