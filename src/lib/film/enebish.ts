import { clamp01, ease, lerp, mix, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { STRIDE, trip } from './gait';
import { TAU, box, disc, poly, type Ctx } from './kit';
import { AXLES, DEEP, INK, LOOKS, MID, PAST, R, SNOW, at, bag, board, car, chair, coat, ger, goat, lorry, other, pod, rod, rolled, shop, tuft, wheel, whirl, who, type Look, type Lorry, type Wheel } from './enebish-props';

/**
 * 「エネビシの77年」: one ride without a cut. The camera goes to the right along one road for seventy-seven years; the places stand
 * beside it one after another, and the line of the film is the ground. The four wheels of a truck are shared out at the beginning,
 * and wheels that belong to the family roll along with the camera from one place to the next, until all four are on the truck again.
 */
/** From one place to the next, and the seconds the camera takes for it. */
const WAY = 1700;
const MOVE = 2.3;
/** How far the camera still goes while a scene plays. */
const DRIFT = 70;
const GROUND = 186;

interface Scene {
  id: string;
  age?: number;
  dur: number;
  caption?: string;
  silent?: string;
  sky: string;
  soil: string;
  /** The colour of the edge of the ground. */
  ink?: string;
  /** Height of the place over the steppe, and how steep it is (down is positive). */
  high?: number;
  slope?: number;
  /** The camera goes this far during the scene. */
  run?: number;
  /** How much of `run` is behind it at `t`, when it follows somebody: from 0 to 1, never back. */
  ride?: (t: number) => number;
  /** The ground of a long scene, over `high`, by the way from the place (instead of `slope`). */
  hill?: (dx: number) => number;
  /** The camera comes close to somebody and goes back: from, to (seconds), where, and how close. */
  near?: readonly [number, number, number, number, number];
  /** Height of the grass: 0 none. */
  grass?: number;
  /** Wheels that come rolling from the scene before: from where in that one to where in this one. */
  rolls?: readonly (readonly [Wheel, number, number])[];
  /** Behind everything, with x = 0 in the middle of the place. */
  play: (ctx: Ctx, t: number, v: View, x: number) => void;
  /** After the people: grass, rain, night. */
  front?: (ctx: Ctx, t: number, v: View, x: number) => void;
}
const walk = (t: number, when: readonly [number, number], way: readonly [number, number], h = 270, stride: number = STRIDE.trousers) => ({ ...trip(t, when, way, h, stride), face: (way[1] < way[0] ? -1 : 1) as 1 | -1, h });
const talk = (t: number, a: number, b: number) => (t > a && t < b && Math.sin(t * 11) > -0.1 ? 0.7 : 0);
const wave = (t: number): Pt => [15, -98 + Math.sin(t * 8) * 6];
const ALL: Lorry['on'] = {};
/** Somebody small behind a window. */
const face = (ctx: Ctx, look: Look, x: number, y: number, h: number, t: number, o: object = {}) => who(ctx, look, { x, y, h, t, face: 1, lying: true, ...o });
const gull = (ctx: Ctx, x: number, y: number, t: number, s: number, c: string = INK) => { const w = Math.sin(t * 7 + x) * 9; ctx.strokeStyle = c; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(x - 26 * s, y - w * s); ctx.quadraticCurveTo(x - 9 * s, y - 13 * s, x, y); ctx.quadraticCurveTo(x + 9 * s, y - 13 * s, x + 26 * s, y - w * s); ctx.stroke(); };
/** A boulder: dark, with light on one side, so that nobody takes it for a sack. */
const stone = (ctx: Ctx, x: number, y: number, turn: number) => at(ctx, x, y, turn, () => { poly(ctx, [[-50, -12], [-26, -46], [18, -49], [48, -18], [45, 26], [12, 49], [-32, 43]], INK); poly(ctx, [[-42, -10], [-22, -38], [15, -41], [40, -15], [37, 21], [10, 41], [-27, 35]], DEEP); poly(ctx, [[-36, -12], [-20, -33], [13, -35], [2, -14]], SNOW); rod(ctx, [-4, 8], [22, 20], 5, INK); rod(ctx, [-22, 12], [-10, 26], 5, INK); });
const nest = (ctx: Ctx, x: number, y: number) => { for (let i = 0; i < 9; i++) rod(ctx, [x - 25 + i * 2, y - (i % 3) * 5], [x + 9 + i * 2, y - 9 + (i % 4) * 5], 4, i % 2 ? INK : MID); };

/** The truck on its four wheels (69): pushed from `PUSH`, it runs down the slope and stops with its nose in the high grass at `SUNK`. */
const PUSH = 9;
const SUNK = 15.2;
const SLIDE = 0.8;
const DOWNHILL = 1900;
const gone = (t: number) => {
  const u = clamp01((t - PUSH) / (SUNK - PUSH));
  const s = clamp01((t - SUNK) / SLIDE);
  return DOWNHILL * u ** 2 + ((DOWNHILL * 2) / (SUNK - PUSH)) * SLIDE * (s - s ** 2 / 2);
};
const ALL_GONE = gone(99);
/** Level, then down, and a hollow at the end where water stands and the grass is high. */
const hillside = (dx: number) => 250 * ramp(dx, 120, 1900) + 46 * ramp(dx, 1750, 2130) - 130 * ramp(dx, 2250, 2900);

const scenes: readonly Scene[] = [
  {
    id: 'title', dur: 4.6, sky: SNOW, soil: MID, grass: 16, run: 900,
    play: (ctx, t, _, x) => {
      // In its first years the truck still ran: it goes along with the picture, and then ahead of it.
      const go = x - 30 + Math.max(0, t - 3) ** 2 * 640;
      if (t > 5.5) return;
      const jolt = Math.abs(Math.sin(t * 9)) * 7;
      for (let i = 0; i < 8; i++) { const k = (t * 0.9 + i / 8) % 1; disc(ctx, go - 300 - k * 320, -18 - k * 60 - Math.sin(i * 3) * 12, 12 + k * 34, i % 2 ? SNOW : '#e9b67c'); }
      lorry(ctx, go, 0, { on: ALL, turn: rolled(go), up: jolt, tilt: Math.sin(t * 7) * 0.012, inside: () => face(ctx, LOOKS.pa, 134, -24, 200, t), load: () => { box(ctx, -250, -190, 130, 90, 30, INK); box(ctx, -244, -184, 118, 84, 26, SNOW); rod(ctx, [-90, -110], [-60, -214], 10, INK); rod(ctx, [-60, -110], [-26, -206], 10, INK); box(ctx, -20, -166, 70, 60, 4, INK); } });
    },
  },
  {
    id: 'born', age: 0, dur: 7.6, caption: 'エネビシ、「これじゃない」。\n悪いものがまちがえて帰る名。', sky: SNOW, soil: MID, grass: 20, near: [3.2, 6, -150, -150, 1.35],
    play: (ctx, t) => {
      ger(ctx, 210, 0, 1.28, t);
      const stop = ramp(t, 4.1, 4.5);
      const away = ramp(t, 5, 7.4);
      const x = lerp(-900, -262, ramp(t, 1.4, 4.1)) - stop * 26 - away * 900;
      whirl(ctx, x, 0, t, 1.02 - away * 0.35, away > 0.02 ? -1 : 1);
      who(ctx, LOOKS.gran, { x: -40, y: 8, t, face: -1, h: 262, baby: 'arms', near: [lerp(13, 27, stop), lerp(-50, -80, stop)], far: [13, -48], lean: stop * 0.12, sing: talk(t, 4.1, 5.2), smile: away > 0.3 ? 0.6 : -0.5 });
    },
  },
  {
    id: 'tug', age: 4, dur: 9, caption: '四軒で分けた一台。\n父のぶんは車輪一つ。', sky: MID, soil: SNOW, grass: 14, near: [4.3, 7.9, 120, -120, 1.25],
    play: (ctx, t) => {
      const pull = ramp(t, 4.4, 4.9);
      // Three good heaves, and every one moves the truck.
      const gone = [5.2, 6.1, 7].reduce((n, s) => n + ease(clamp01((t - s) / 0.5)) * 38, 0);
      const x = 42 - gone;
      const heave = [5.2, 6.1, 7].reduce((n, s) => Math.max(n, 1 - Math.abs(t - s - 0.2) * 3), 0);
      const people = [[LOOKS.man, -296, 268], [LOOKS.woman, -372, 254], [LOOKS.herder, -446, 272]] as const;
      const sag = (1 - pull) * 50;
      const rope = (a: Pt, b: Pt) => { ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag, ...b); ctx.stroke(); };
      lorry(ctx, x, 0, { on: ALL, turn: -gone / R, tilt: -heave * 0.014 });
      (['rb', 'lf', 'rf'] as const).forEach((_, i) => rope([x + [AXLES[0], AXLES[1] + PAST, AXLES[1]][i]!, -R - (i === 1 ? 16 : 0)], [people[i]![1] - gone + 30, -142]));
      people.forEach(([look, px, h], i) => who(ctx, look, { x: px - gone, y: 6 + i * 5, h, t, face: 1, near: [19, -54], far: [23, -53], lean: -0.1 - heave * 0.26, walk: gone / 22 + i, going: heave * 0.8, sing: heave > 0.2 ? 0.6 : 0, smile: 0.5 }));
      const pa = 404 - gone;
      rope([x + AXLES[0] + PAST, -R - 16], [pa - 34, -128]);
      // He digs his heels in, and is drawn along.
      for (let i = 0; i < 2; i++) rod(ctx, [pa - 14 + i * 24, 14], [pa + gone + 18 + i * 24, 14], 5, INK);
      who(ctx, LOOKS.pa, { x: pa, y: 8, t, face: -1, near: [20, -48], far: [24, -47], lean: -0.16 - heave * 0.14, feet: [[14, 0], [22, 0]], shut: heave > 0.3 ? 1 : 0, sing: heave > 0.3 ? 0.9 : 0, smile: -0.8 });
      if (t > 3.2) who(ctx, LOOKS.tiny, { ...walk(t, [7.2, 8.4], [470, pa + 66], 128, 10), y: 14, t, near: [16, -60], far: [18, -56] });
    },
  },
  {
    id: 'stone', age: 6, dur: 7.2, caption: '車輪を一つはずして、\n一軒が町へ出ていく。', sky: SNOW, soil: MID, grass: 18,
    play: (ctx, t) => {
      const off = ramp(t, 2.5, 3.2);
      const drop = ramp(t, 3, 3.4);
      const go = walk(t, [3.3, 7.6], [232, 980], 268);
      const wx = t < 3.3 ? -40 + AXLES[1] + off * 120 : go.x + 92;
      lorry(ctx, -40, 0, { on: { rf: 'stones' }, tilt: drop * 0.055 });
      who(ctx, LOOKS.woman, { ...walk(t, [3.9, 8.2], [330, 1150], 254, STRIDE.dress), y: 14, t, near: [10, -42], baby: 'back' });
      wheel(ctx, 'rf', wx, 16, rolled(wx));
      who(ctx, LOOKS.man, { ...go, x: t < 3.3 ? 232 : go.x, y: 20, t, face: t < 3.3 ? -1 : 1, lean: t > 3.3 ? 0.2 : 0.1, near: t > 3.3 ? [25, -46] : [18, -40], far: t > 3.3 ? [28, -40] : [16, -38] });
      const shrug = ramp(t, 3.6, 4) * (1 - ramp(t, 5.2, 5.6));
      who(ctx, LOOKS.pa, { x: -360, y: 20, t, face: 1, near: [lerp(8, 20, shrug), lerp(-44, -70, shrug)], far: [lerp(8, -18, shrug), lerp(-44, -68, shrug)], smile: -0.5 });
      who(ctx, LOOKS.girl, { x: -262, y: 26, h: 156, t, face: 1, near: t > 4.4 ? wave(t) : undefined });
    },
  },
  {
    id: 'seventy', age: 8, dur: 9.4, caption: '残れるのは、七十頭から。\n同じヤギを八回、数えさせた。', sky: '#c9834a', soil: SNOW,
    play: (ctx, t) => {
      ger(ctx, 420, -26, 0.86, t);
      // The goat with the broken horn goes out by the gap, round the outside, and is lifted in again at the back.
      const beat = 1.15;
      const lap = (t - 3.1) / beat;
      const k = lap - Math.floor(lap);
      const over = lap > 4.2;
      const out = k < 0.28;
      const gx = over ? lerp(-60, 96, ramp(t, 3.1 + beat * 4.2, 3.1 + beat * 4.2 + 0.9)) : out ? lerp(-90, 50, k / 0.28) : lerp(50, -404, clamp01((k - 0.28) / 0.5));
      const lift = over || lap < 0 ? 0 : clamp01((k - 0.78) / 0.14);
      who(ctx, LOOKS.gran, { x: -330, y: -14, h: 250, t, face: -1, near: [lerp(12, 18, lift), lerp(-62, -78, lift)], far: [lerp(14, 20, lift), lerp(-58, -76, lift)], smile: 0.7 });
      // First those that are there.
      for (let i = 0; i < 9; i++) { const x = -250 + Math.max(0, t - 0.4 - i * 0.3) * 230; if (x > -250 && x < 1000) goat(ctx, x, -6 + (i % 2) * 8, 1, t * 11 + i, { sheep: i % 3 !== 1, s: 0.66 }); }
      if (lap > 0 && lift < 1) goat(ctx, lift ? -404 + lift * 30 : gx, lift ? -lift * 92 : out || over ? 6 : 34, out || over ? 1 : -1, over ? t * 5 : t * 17, { broken: true, s: 0.82, sits: over && t > 9 });
      // The wall of the pen, with the gap at its right end.
      for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const x = -386 + i * 36 + (r % 2) * 12; box(ctx, x - 2, -32 - r * 27, 37, 29, 8, INK); box(ctx, x + 1, -29 - r * 27, 31, 22, 7, (i + r) % 3 ? DEEP : MID); }
      if (!over && !out && lap > 0) goat(ctx, lift ? -404 + lift * 30 : gx, lift ? -lift * 92 : 34, -1, t * 17, { broken: true, s: 0.82 });
      const up = lift > 0 ? lift : 0;
      who(ctx, LOOKS.girl, { x: -456, y: 30, h: 172, t, face: 1, near: [lerp(20, 24, up), lerp(-44, -92, up)], far: [lerp(18, 22, up), lerp(-40, -88, up)], smile: 0.8 });
      who(ctx, LOOKS.clerk, { x: 196, y: 12, t, face: -1, near: [15, -58 + Math.sin(t * 9) * 1.4], far: [19, -56], nod: 0.2, hold: () => { box(ctx, 128, -166, 44, 32, 2, INK); box(ctx, 131, -163, 38, 26, 1, SNOW); } });
      who(ctx, LOOKS.pa, { x: 306, y: 4, t, face: 1, nod: -0.34, near: [-9, -46], far: [-8, -46] });
    },
  },
  {
    id: 'city', age: 11, dur: 7, caption: 'また一軒、車輪を持っていく。\n残る二つと、首都の坂へ。', sky: MID, soil: DEEP, ink: SNOW, high: -250, slope: -0.17, run: 240,
    play: (ctx, t) => {
      const s = -0.17;
      for (const [a, b, z] of [[-420, -46, 0.5], [-190, -66, 0.56], [60, -58, 0.5], [290, -74, 0.58], [520, -60, 0.54], [-330, -150, 0.38], [-90, -160, 0.4], [150, -168, 0.38], [390, -170, 0.4], [620, -160, 0.38]] as const) ger(ctx, a, a * s + b, z, t + a);
      // On the steppe behind: the right rear goes off with its family, the other way.
      const off = walk(t, [0, 3.4], [-1010, -1560], 268);
      const low = (x: number) => road(PLACES[scenes.findIndex((q) => q.id === 'city')]!.x + x) - scenes.find((q) => q.id === 'city')!.high!;
      if (t < 2.6) { who(ctx, LOOKS.herder, { ...off, y: low(off.x) + 24, t, face: -1, lean: 0.2, near: [25, -46], far: [28, -40] }); wheel(ctx, 'rb', off.x - 92, low(off.x - 92) + 20, rolled(off.x)); }
      const go = lerp(-620, 190, ramp(t, 0.9, 5.8));
      const n = scenes.findIndex((x) => x.id === 'city');
      const g = (x: number) => road(PLACES[n]!.x + x) - scenes[n]!.high!;
      at(ctx, go, (g(go - 170) + g(go + 170)) / 2, Math.atan((g(go + 170) - g(go - 170)) / 340), () => lorry(ctx, 0, 0, {
        on: ALL, plain: true, paint: MID, turn: rolled(go), up: Math.abs(Math.sin(t * 8)) * 4,
        inside: () => face(ctx, LOOKS.man, 134, -24, 200, t),
        load: () => {
          box(ctx, -286, -168, 120, 90, 24, INK); box(ctx, -280, -162, 108, 84, 20, SNOW);
          who(ctx, LOOKS.gran, { x: -72, y: -104, h: 236, sit: true, t, face: 1, near: [20, -24], far: [18, -22], smile: 0.1 });
          who(ctx, LOOKS.girl, { x: -214, y: -166, h: 168, sit: true, t, face: 1, near: t > 2.4 && t < 5 ? [16, -96 + Math.sin(t * 8) * 6] : [18, -28], smile: 0.8 });
          wheel(ctx, 'lb', -10, -94); wheel(ctx, 'lf', 42, -94);
        },
      }));
    },
  },
  {
    id: 'roof', age: 14, dur: 7.4, caption: '屋根の重しになっていた車輪。\n石と替えてはくれなかった。', sky: SNOW, soil: DEEP, ink: SNOW, high: -430,
    play: (ctx, t) => {
      ger(ctx, 236, 0, 1.3);
      at(ctx, 318, -188, 0.56, () => wheel(ctx, 'rf', 0, R * 0.8));
      const w = walk(t, [1.4, 3.3], [-620, -116]);
      const back = walk(t, [5.3, 7.6], [-116, -820]);
      const gone = t > 5.1;
      const sx = gone ? -28 - ease(clamp01((t - 4.9) / 3)) * 980 : w.x + 90;
      // A stone rolls: that is what is wrong with it.
      stone(ctx, sx, -48, sx / 48);
      const push = ramp(t, 4.6, 4.9) * (1 - ramp(t, 5.3, 5.6));
      const no = t > 3.5 && t < 4.5;
      who(ctx, LOOKS.man, { x: 62, y: 14, t, face: -1, near: no ? [18 + Math.sin(t * 13) * 5, -84] : [lerp(9, 24, push), lerp(-44, -34, push)], lean: push * 0.3, sing: talk(t, 3.5, 4.5) });
      if (gone) who(ctx, LOOKS.pa, { ...(t < 5.3 ? { ...w, x: -116 } : back), y: 10, t, face: -1, lean: 0.24, near: [24, -46], far: [26, -42], sing: 0.5 });
      else who(ctx, LOOKS.pa, { ...w, y: 10, t, face: 1, lean: w.going * 0.2, near: t > 3.4 ? [22, -72] : [24, -44], far: [25, -38], smile: 0.4 });
    },
  },
  {
    id: 'flood', age: 17, dur: 8, caption: '大水で、青い車輪が流される。\n祖母をおぶって、坂の上へ。', sky: DEEP, soil: INK, ink: SNOW, high: -560, slope: -0.22,
    play: (ctx, t) => {
      const s = -0.22;
      for (const [a, b, z] of [[-330, -70, 0.5], [250, -74, 0.5], [500, -90, 0.54]] as const) ger(ctx, a, a * s + b, z);
      const w = walk(t, [0.6, 8.4], [-250, 190], 270, 9);
      const right = Math.floor(t / 0.9) % 2 ? 1 : 0;
      const turn = ease(clamp01(((t / 0.9) % 1) * 3));
      const dir = right ? turn : 1 - turn;
      const y = w.x * s + 2 + Math.sin(w.walk * 2) * 3;
      who(ctx, LOOKS.gran, { x: w.x - 24, y: y - 62, h: 196, t, face: 1, lying: true, lean: 0.16, near: [lerp(-26, 30, dir), lerp(-88, -84, dir)], far: [14, -58], sing: Math.sin(t * 7) > 0 ? 0.8 : 0 });
      who(ctx, LOOKS.teen, { ...w, y: w.x * s + 4, t, lean: 0.3, near: [-9, -44], far: [-7, -46], smile: -0.4, shut: Math.sin(t * 2) > 0.8 ? 1 : 0 });
    },
    front: (ctx, t, v) => {
      const s = -0.22;
      // The water comes down the whole slope, and what was standing there comes with it.
      const deep = ramp(t, 1.6, 3) * 46;
      const hill = (x: number) => road(PLACES[FLOOD]!.x + x) - scenes[FLOOD]!.high!;
      const top = (x: number) => hill(x) - deep * (1 - ramp(Math.abs(x), 620, 1050)) - Math.sin(x * 0.02 + t * 7) * 7;
      const shape: Pt[] = [];
      for (let x = -1100; x <= 1100; x += 20) shape.push([x, top(x)]);
      const float = (x0: number, t0: number, v0: number, draw: (x: number, y: number, k: number) => void) => { const k = t - t0; if (k < 0) return; const x = x0 - k * v0; if (x < -1500) return; draw(x, top(Math.max(x, -900)) + 26 + Math.sin(k * 5) * 9, k); };
      float(820, 2.5, 300, (x, y) => wheel(ctx, 'lf', x, y, rolled(x), R * 1.05));
      float(760, 4.3, 360, (x, y, k) => at(ctx, x, y, Math.sin(k * 3) * 0.3, () => { box(ctx, -36, -30, 72, 42, 12, INK); box(ctx, -30, -24, 60, 30, 9, MID); rod(ctx, [-20, -36], [20, -36], 6, INK); }));
      poly(ctx, [...shape, ...shape.toReversed().map(([x]) => [x, hill(x) + 50 * (1 - ramp(Math.abs(x), 620, 1050))] as Pt)], DEEP);
      for (let i = 0; i < 46; i++) { const x = 820 - ((rand(i) * 1640 + t * (330 + rand(i + 3) * 160)) % 1640); const y = top(x) + 7 + rand(i + 8) * Math.max(0, deep - 2); rod(ctx, [x, y], [x + 54, y + 54 * s], 4, i % 3 ? SNOW : MID); }
      rain(ctx, v, t, ramp(t, 0, 1.6) * (1 - ramp(t, 8, 9.6)));
    },
  },
  {
    id: 'coal', age: 20, dur: 8, caption: '石炭を運びながら、すれちがう\n車に、青い車輪をさがす。', sky: INK, soil: INK, ink: MID, run: 2300,
    play: (ctx, t, v, x) => {
      // She drives, the picture goes beside her.
      for (let i = 0; i < 70; i++) { const sx = x - v.hw - 200 + rand(i) * (v.hw * 2 + 400); disc(ctx, sx, -v.hh - 20 + rand(i + 50) * (v.hh - 180), 2 + rand(i + 2) * 2, SNOW); }
      const tx = x - 190 + Math.sin(t * 0.8) * 14 - (1 - ramp(t, 1.2, 2.6)) * 1100 + Math.max(0, t - 7.4) ** 2 * 900;
      const beam = ramp(t, 2.2, 2.9);
      if (beam > 0.02) poly(ctx, [[tx + 292, -84], [tx + 292 + 628 * beam, -84 - 112 * beam], [tx + 292 + 628 * beam, -84 + 102 * beam]], MID);
      for (let i = 0; i < 4; i++) {
        // They come towards her on the far side of the road, each with its left front wheel to us.
        const cx = x + 1100 - (t - 1.5 - i * 1.45) * 640;
        if (Math.abs(cx - x) > 1500) continue;
        const near = clamp01(1.3 - Math.abs(cx - x - 400) / 200);
        car(ctx, cx, -24, { paint: i % 2 ? DEEP : SNOW, turn: -rolled(cx, 42) % TAU, night: true });
        if (near > 0.01) { ctx.strokeStyle = SNOW; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx - 124, -66, 62 + (1 - near) * 30, -Math.PI / 2, -Math.PI / 2 + TAU * near); ctx.stroke(); }
      }
      lorry(ctx, tx, 16, {
        on: ALL, plain: true, paint: MID, turn: rolled(tx) % TAU, up: Math.abs(Math.sin(t * 9)) * 4, night: true,
        inside: () => face(ctx, LOOKS.her, 128, -20, 204, t, { near: [22, -64], nod: 0.04 }),
        load: () => { poly(ctx, [[-286, -104], [-230, -152], [-150, -174], [-60, -158], [10, -168], [70, -106]], INK); ctx.strokeStyle = MID; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-286, -108); ctx.lineTo(-230, -156); ctx.lineTo(-150, -178); ctx.lineTo(-60, -162); ctx.lineTo(10, -172); ctx.lineTo(70, -110); ctx.stroke(); },
      });
    },
  },
  {
    id: 'returned', age: 29, dur: 7.6, caption: '屋根の重しが、いらなくなる。\n車輪が一つ、返ってきた。', sky: SNOW, soil: MID, high: -430, near: [3.4, 6, -60, -110, 1.35],
    play: (ctx, t) => {
      // Where the tent stood the ground is bare, and its people wave from the new house.
      box(ctx, 150, -392, 300, 392, 0, INK); box(ctx, 158, -384, 284, 384, 0, DEEP);
      for (let i = 0; i < 12; i++) { const [x, y] = [180 + (i % 3) * 86, -356 + Math.floor(i / 3) * 88]; box(ctx, x - 4, y - 4, 62, 58, 0, INK); box(ctx, x, y, 54, 50, 0, i === 4 ? MID : SNOW); }
      ctx.save(); ctx.beginPath(); ctx.rect(266, -268, 54, 50); ctx.clip(); who(ctx, LOOKS.man, { x: 290, y: -148, h: 120, t, face: -1, lying: true, near: wave(t) }); ctx.restore();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-150, 22, 200, 14, 0, 0, TAU); ctx.fill(); ctx.fillStyle = SNOW; ctx.beginPath(); ctx.ellipse(-150, 22, 190, 9, 0, 0, TAU); ctx.fill();
      stone(ctx, -250, -26, 0.3);
      const go = ramp(t, 4.8, 7.6);
      const up = ramp(t, 3.3, 4.2);
      const wx = -60 + go * 190;
      const w = walk(t, [1.3, 2.9], [-520, -150]);
      if (t < 7.6) { if (up < 1) at(ctx, wx, 18, 0, () => { ctx.scale(1, lerp(0.34, 1, up)); wheel(ctx, 'rf', 0, 0); }); else wheel(ctx, 'rf', wx, 18, rolled(wx + 60)); }
      who(ctx, LOOKS.paMid, { ...(go > 0 ? { x: wx - 90, walk: go * 9, going: 0.7 } : w), y: 26, t, face: 1, lean: go > 0 ? 0.16 : ramp(t, 2.9, 3.3) * (1 - up) * 0.5, near: t > 3 ? [25, lerp(-16, -42, up)] : [9, -44], far: t > 3 ? [26, lerp(-14, -38, up)] : undefined, smile: 0.9 });
    },
  },
  {
    id: 'shop', age: 36, dur: 8.6, caption: '青い車輪をつけた車が来た。\n持ち主は、売ってくれない。', sky: SNOW, soil: MID, high: -120, near: [3.2, 5.6, -300, -90, 1.6], rolls: [['rf', 130, 60]],
    play: (ctx, t) => {
      shop(ctx, 190, 0);
      // Inside stands the table: a door on two wheels, and her mother writes at it.
      who(ctx, LOOKS.ma, { x: 226, y: -6, h: 250, t, face: -1, near: [18, -56 + Math.sin(t * 10)], far: [16, -54], nod: 0.24 });
      wheel(ctx, 'rf', 60, 0); wheel(ctx, 'lb', 200, 0); board(ctx, 130, -R * 2 - 8, 290);
      const x = lerp(1500, -170, ramp(t, 0.7, 2.9));
      car(ctx, x, 26, { lf: 'lf', turn: rolled(x), paint: SNOW, r: 46 });
      const see = ramp(t, 3.4, 3.9);
      const bolt = t > 4.4 && t < 6.2;
      const p = walk(t, [2.6, 3.4], [-560, -404]);
      who(ctx, LOOKS.paOld, { ...p, y: 34, t, face: 1, rise: 1 - see, lean: see * 0.16, near: [lerp(10, 28, see), lerp(-44, bolt ? -18 + Math.sin(t * 7) * 3 : -18, see)], far: [lerp(8, 22, see), lerp(-44, -24, see)], nod: see * 0.1, smile: see });
      const offer = ramp(t, 4, 4.4) * (1 - ramp(t, 7.4, 7.8));
      who(ctx, LOOKS.mid, { x: 300, y: 32, t, face: 1, near: [lerp(9, 27, offer), lerp(-44, -66, offer)], sing: talk(t, 4, 5), smile: 0.2, hold: offer > 0.1 ? () => { for (const q of [0, 1, 2]) at(ctx, 380, -148, -0.3 + q * 0.28, () => { box(ctx, -5, -42, 27, 42, 0, INK); box(ctx, -2, -39, 21, 36, 0, SNOW); }); } : undefined });
      who(ctx, LOOKS.man, { x: 446, y: 34, t, face: -1, near: t > 4.8 && t < 7.6 ? [17 + Math.sin(t * 12) * 6, -86] : [8, -44], nod: t > 4.8 && t < 7.6 ? Math.sin(t * 6) * 0.07 : 0, sing: talk(t, 4.9, 6.2) });
    },
  },
  {
    id: 'wed', age: 45, dur: 7.6, caption: '結婚届に「これじゃない」。\n「では、どなたと」', sky: MID, soil: SNOW, high: -120, near: [3.1, 6.2, 130, -190, 1.5],
    play: (ctx, t) => {
      // The window of the office: her name is 「not this one」.
      box(ctx, 118, -366, 360, 366, 0, INK); box(ctx, 126, -358, 344, 358, 0, DEEP);
      box(ctx, 160, -300, 262, 190, 0, INK); box(ctx, 168, -292, 246, 176, 0, SNOW);
      const ask = ramp(t, 3.4, 3.8) * (1 - ramp(t, 5.2, 5.6));
      ctx.save(); ctx.beginPath(); ctx.rect(168, -292, 246, 176); ctx.clip();
      who(ctx, LOOKS.clerk, { x: 300, y: 10, h: 290, t, face: -1, near: [lerp(16, 24, ask), lerp(-60, -74, ask)], sing: talk(t, 3.4, 4.8) });
      ctx.restore();
      box(ctx, 138, -122, 306, 20, 2, INK); box(ctx, 142, -118, 298, 11, 1, MID); box(ctx, 176, -150, 46, 30, 1, INK); box(ctx, 180, -146, 38, 22, 1, SNOW);
      who(ctx, LOOKS.late, { ...walk(t, [1.2, 2.6], [-330, 60]), y: 12, t, face: 1, near: t > 2.7 && t < 5 ? [25, -50] : [-12, lerp(-44, -60, ramp(t, 5, 5.4))], smile: ramp(t, 4.9, 5.3) });
      const laugh = ramp(t, 4.6, 5);
      who(ctx, LOOKS.tem, { ...walk(t, [1.2, 2.7], [-460, -74]), y: 18, t, face: 1, near: [lerp(8, 14, laugh), lerp(-44, -56, laugh)], lean: laugh * (0.14 + Math.sin(t * 15) * 0.05), nod: laugh * -0.14, sing: laugh * 0.9, shut: laugh, smile: 1 });
    },
  },
  {
    id: 'mount', age: 48, dur: 8.8, silent: '草原にのこした青い車体に、もどった車輪を二つはめる。のこりの二つは、まだ石', sky: SNOW, soil: MID, grass: 24,
    play: (ctx, t) => {
      const lift = ramp(t, 3.3, 3.8) * (1 - ramp(t, 5.1, 5.5));
      const inn = ramp(t, 4, 4.9);
      const on = inn >= 1;
      const x = 20;
      const drop = Math.max(0, Math.sin(clamp01((t - 5.5) / 0.7) * Math.PI * 2)) * 5 * (1 - ramp(t, 5.5, 6.2));
      if (!on) wheel(ctx, 'lb', lerp(-330, x + AXLES[0] + PAST, inn), -16 * inn - Math.sin(inn * Math.PI) * 6, rolled(-330 + inn * 250));
      lorry(ctx, x, 0, { on: { rf: on ? undefined : 'none', lb: on ? undefined : 'none', rb: 'stones', lf: 'stones' }, up: lift * 26 + drop, tilt: on ? 0 : lerp(0.03, 0, lift), inside: () => { nest(ctx, 126, -134); } });
      if (!on) wheel(ctx, 'rf', lerp(-440, x + AXLES[1], inn), 6, rolled(-440 + inn * 640));
      // The bird goes out and looks on.
      const fly = ramp(t, 2.6, 4);
      gull(ctx, lerp(140, 250, fly) + Math.sin(t * 2) * 60 * fly, lerp(-230, -372, fly) + Math.sin(t * 3) * 14, t * 1.6, 1);
      const strain = lift > 0.3;
      for (const [look, px] of [[LOOKS.tem, -366], [LOOKS.bayar, -442]] as const) who(ctx, look, { x: px, y: 24, t, face: 1, h: 268, rise: lerp(1, 0.72, ramp(t, 2.9, 3.3) * (1 - lift)), lean: 0.14 - lift * 0.1, near: [25, lerp(-32, -42, lift)], far: [23, lerp(-30, -41, lift)], shut: strain ? 1 : 0, sing: strain ? 0.5 : 0 });
      who(ctx, LOOKS.late, { x: 402, y: 26, t, face: -1, near: on ? wave(t) : [16, -52], far: on ? [18, -92 + Math.sin(t * 8 + 2) * 6] : [14, -50], smile: on ? 1 : 0.2 });
    },
  },
  {
    id: 'pen', age: 57, dur: 8.2, caption: '青い車輪は、戸の重しだった。\nもっと重い鍵の束と替える。', sky: SNOW, soil: MID, grass: 26, high: 20, near: [3.2, 6.9, 170, -110, 1.4],
    play: (ctx, t) => {
      const take = ramp(t, 3.4, 3.9);
      const put = ramp(t, 5.6, 6.1);
      const swing = Math.max(0, Math.sin((t - 3.9) * 6)) * ramp(t, 3.9, 4.3) * (1 - ramp(t, 5.7, 6));
      box(ctx, 90, -190, 380, 190, 0, INK); box(ctx, 98, -182, 364, 182, 0, MID); for (const q of [-142, -100, -58, -16]) rod(ctx, [98, q], [462, q], 4, INK);
      poly(ctx, [[66, -186], [110, -250], [450, -250], [494, -186]], INK); poly(ctx, [[82, -193], [116, -243], [444, -243], [478, -193]], DEEP);
      box(ctx, 126, -150, 110, 150, 0, INK); if (swing > 0.1) goat(ctx, 178, -6, -1, t * 8, { sheep: true, s: 0.62 });
      at(ctx, 132, 0, 0, () => { ctx.transform(1 - swing * 0.75, swing * 0.16, 0, 1, 0, 0); box(ctx, 0, -144, 100, 142, 0, INK); box(ctx, 5, -139, 90, 132, 0, SNOW); rod(ctx, [8, -12], [92, -134], 7, INK); });
      const lx = lerp(206, -150, ramp(t, 3.7, 5));
      if (t < 8.2) wheel(ctx, 'lf', lx, 20, rolled(lx - 206));
      who(ctx, LOOKS.herder, { x: 330, y: 22, t, face: -1, near: t > 3.9 && t < 5.4 ? [22, -60 + Math.sin(t * 9) * 5] : [10, -46], sing: talk(t, 4, 5.3), smile: put });
      who(ctx, LOOKS.late, { ...(t < 3.6 ? walk(t, [1.8, 2.9], [-420, 92]) : walk(t, [3.7, 5], [92, -250])), y: 30, t, face: t < 3.6 || t > 5.1 ? 1 : -1, near: take > 0 && t < 5 ? [20, -38] : [9, -44], lean: 0.1, smile: 0.5 });
      const w = walk(t, [4.1, 5.5], [-400, 110]);
      const bx = lerp(w.x + 52, 206, put);
      bag(ctx, bx, lerp(-84, 24, put), 1.15);
      if (t > 5.9) for (let i = 0; i < 5; i++) rod(ctx, [bx - 22 + i * 11, 8], [bx - 26 + i * 13, 26], 4, SNOW);
      who(ctx, LOOKS.tem, { ...w, y: 30, t, face: 1, near: [20, lerp(-42, -24, put)], far: [18, -40], lean: 0.12 + put * 0.2 * (1 - ramp(t, 6.4, 7)), smile: 0.5 });
    },
  },
  {
    id: 'key', age: 58, dur: 8.8, caption: '父が鍵を回す。動かない。\n真夏に「寒いからな」', sky: MID, soil: SNOW, grass: 22, high: 10, rolls: [['lf', -150, -280]], near: [3.9, 7.9, 120, -190, 1.9],
    play: (ctx, t, v) => {
      disc(ctx, -250, v.hh > v.hw ? -440 : -300, 66, SNOW);
      const inn = ramp(t, 2.7, 3.5);
      const x = 30;
      if (t > 2.5 && inn < 1) wheel(ctx, 'lf', lerp(-280, x + AXLES[1] + PAST, inn), -16 * inn, rolled(-280 + inn * 550));
      const turn = [4.4, 5.3, 6.1].reduce((n, s) => Math.max(n, 1 - Math.abs(t - s) * 4), 0);
      lorry(ctx, x, 0, { on: { rb: 'stones', lf: inn < 1 ? 'none' : undefined }, tilt: turn * 0.008, inside: () => face(ctx, LOOKS.paOld, 128, -22, 198, t, { near: [25, lerp(-62, -56, turn)], far: [20, -64], sing: talk(t, 6.9, 7.8), nod: turn * 0.12, smile: 0.5 }) });
      const fan = (i: number): Pt => [15 + Math.sin(t * 13 + i) * 5, -86];
      const drip = (px: number, py: number, i: number) => { const k = (t * 0.8 + i * 0.37) % 1; for (const [r, c] of [[11, INK], [6.5, SNOW]] as const) { poly(ctx, [[px - r * 0.86, py + k * 60 - r * 0.4], [px, py + k * 60 - r * 2.3], [px + r * 0.86, py + k * 60 - r * 0.4]], c); disc(ctx, px, py + k * 60, r, c); } };
      [[LOOKS.late, -326, 1, 268], [LOOKS.tem, -424, 1, 272], [LOOKS.bayarOld, 400, -1, 268], [LOOKS.boy, 492, -1, 262]].forEach(([look, px, f, h], i) => {
        who(ctx, look as Look, { x: px as number, y: 30, h: h as number, t, face: f as 1 | -1, near: fan(i), nod: turn * 0.1, smile: 0.2 });
        drip((px as number) + (f as number) * -28, -230, i);
      });
    },
  },
  {
    id: 'seat', age: 58, dur: 6.8, caption: 'その年の十一月、\n父がいすで亡くなる。', sky: '#8fa0bd', soil: DEEP, ink: SNOW, high: -60, near: [2.3, 5.4, 60, -130, 1.55],
    play: (ctx, t) => {
      shop(ctx, 130, 0);
      const rest = ramp(t, 2.2, 3.4);
      chair(ctx, 170, 12, -1);
      who(ctx, LOOKS.paOld, { x: 170, y: -52, h: 262, sit: true, chair: 24, t: t < 3 ? t : 3, face: -1, near: [18, -22], far: [19, -21], lean: rest * 0.05, nod: rest * 0.34, shut: rest > 0.4 ? 1 : 0, smile: 0.4 });
      const x = lerp(-1100, -250, ramp(t, 1.6, 4.2));
      pod(ctx, x, 34, { face: 1, turn: rolled(x, 34), lit: t > 4.6 ? (Math.sin((t - 4.6) * 3.2) > 0 ? 0 : 1) : 1 });
    },
    front: (ctx, t, v, x) => snow(ctx, v, x, t, 6.8, 26),
  },
  {
    id: 'east', age: 62, dur: 8.8, caption: '夫が東へ行って、二年。\n合わない車輪ばかり届く。', sky: SNOW, soil: MID, high: -60,
    play: (ctx, t) => {
      shop(ctx, -170, 0);
      // Three times: a wheel comes, a coat goes.
      const beat = 2.1;
      const n = Math.min(2, Math.max(0, Math.floor((t - 1.9) / beat)));
      const k = t < 1.9 ? 0 : Math.min(1, (t - 1.9 - n * beat) / beat);
      const SIZES = [78, 36, 52] as const;
      const spot = (i: number) => -430 + i * 118;
      SIZES.forEach((r, i) => {
        if (i > n || (i === n && k < 0.3)) return;
        const px = i < n ? spot(i) : lerp(150, spot(i), ease(clamp01((k - 0.3) / 0.42)));
        wheel(ctx, 'x', px, 22, px / r, r);
        if (i === 1) for (let q = 0; q < 6; q++) at(ctx, px, 22 - r, px / r + q * 0.52, () => rod(ctx, [-r * 0.6, 0], [r * 0.6, 0], 4, INK));
      });
      const x = k < 0.34 ? lerp(1100, 330, ease(k / 0.3)) : lerp(330, 1200, clamp01((k - 0.72) / 0.28) ** 2);
      const give = clamp01((k - 0.5) / 0.16);
      if (t > 1.9 && t < 8.8) pod(ctx, x, 30, { face: k < 0.5 ? -1 : 1, turn: rolled(x, 34), paint: SNOW, in: give >= 1 ? () => coat(ctx, -4, -152, 0.5) : k < 0.28 ? () => wheel(ctx, 'x', -6, -84, 0, 32) : undefined });
      const reach = ramp(k, 0.3, 0.5) * (1 - ramp(k, 0.68, 0.84));
      who(ctx, LOOKS.late, { x: 92, y: 30, t, face: 1, near: [lerp(10, 29, reach), lerp(-46, -62, reach)], far: [lerp(8, 24, reach), lerp(-46, -60, reach)], smile: reach * 0.4, nod: 0.06, hold: give < 1 && k > 0.24 ? () => coat(ctx, lerp(122, 180, reach), lerp(-140, -182, reach), 0.72) : undefined });
      for (let i = n + (give >= 1 ? 1 : 0); i < 3; i++) coat(ctx, -288 + i * 62, -226, 0.5);
    },
  },
  {
    id: 'back', age: 65, dur: 8, caption: '五年たって、夫が帰る。\n「遅かったな」', sky: MID, soil: DEEP, ink: SNOW, high: -60, near: [4.6, 7.2, -40, -150, 1.6],
    play: (ctx, t) => {
      shop(ctx, -190, 0);
      const x = lerp(1200, 360, ramp(t, 0.9, 2.5)) + ramp(t, 6.4, 8.6) * 1000;
      const out = t > 2.9;
      pod(ctx, x, 20, { face: t < 5.8 ? -1 : 1, turn: rolled(x, 34), in: out ? undefined : () => face(ctx, LOOKS.temOld, 8, -40, 190, t, { face: 1 }) });
      const w = walk(t, [3.2, 5], [250, 64], 272, 9);
      if (out) {
        if (t < 8) wheel(ctx, 'rb', w.x - 72, lerp(-84, 30, ramp(t, 5.6, 6)), rolled(w.x - 72));
        who(ctx, LOOKS.temOld, { ...w, y: 30, t, face: -1, near: [24, lerp(-52, -42, ramp(t, 5.6, 6))], far: [25, lerp(-44, -40, ramp(t, 5.6, 6))], sing: talk(t, 6.2, 7.4), smile: 0.6 });
      }
      who(ctx, LOOKS.late, { ...walk(t, [2.4, 3.6], [-330, -206]), y: 30, t, face: 1, near: [9, -44], far: [-8, -46], sing: talk(t, 5, 5.7), smile: ramp(t, 5.8, 6.3) * 0.9, nod: -0.05 });
    },
  },
  {
    id: 'four', age: 69, dur: 19.4, silent: '右のうしろがはまる。四つそろうのは、六つの年からはじめて。エネビシが運転席にすわり、みんなで押すと、トラックは坂をころがりだす。止めるものはない。くぼ地の高い草に、鼻から入って止まる',
    sky: SNOW, soil: MID, grass: 26, run: ALL_GONE + 60, rolls: [['rb', -8, -400]],
    ride: (t) => (gone(t) + 30 * ramp(t, MOVE, PUSH) + 30 * ramp(t, SUNK, 19)) / (ALL_GONE + 60), hill: hillside,
    play: (ctx, t, v) => {
      // The rays of her cover, once in the film.
      const shine = ramp(t, 5, 6) * (1 - ramp(t, 6.9, 7.7));
      const far = gone(t);
      const x = 30 + far;
      if (shine > 0) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU + t * 0.05; const long = (v.hw + v.hh) * 1.5 * shine; if (Math.sin(a) > -0.02) continue; const w = 0.07; poly(ctx, [[x + Math.cos(a) * 60, -110 + Math.sin(a) * 60], [x + Math.cos(a - w) * long, -110 + Math.sin(a - w) * long], [x + Math.cos(a + w) * long, -110 + Math.sin(a + w) * long]], i % 2 ? MID : DEEP); }
      const inn = ramp(t, 3.2, 4.4);
      const on = inn >= 1;
      const hop = Math.abs(Math.sin(clamp01((t - 4.4) / 0.9) * Math.PI * 2)) * 14 * (1 - ramp(t, 4.4, 5.3)) + Math.abs(Math.sin(far * 0.021)) * 9 * clamp01(far / 500) * (1 - ramp(t, SUNK, SUNK + SLIDE));
      const joy = ramp(t, 4.7, 5.1) * (1 - ramp(t, 6.3, 6.6));
      const up = (i: number): Pt => [lerp(9, 12, joy), lerp(-46, -112 + Math.sin(t * 9 + i) * 7, joy)];
      // She goes round behind it to the door, and then she is at the wheel.
      const sat = t > 8.2;
      const push = 1 - inn;
      const w = walk(t, [6.5, 8.2], [-302, 150], 262);
      if (on && !sat) who(ctx, LOOKS.old, { ...w, y: t < 6.5 ? 32 : 4, t, near: joy ? up(0) : undefined, far: joy ? up(3) : undefined, smile: 1, sing: joy * 0.6 });
      const [a, b] = [hillside(x + AXLES[0]), hillside(x + AXLES[1])];
      const laugh = ramp(t, 10.6, 11.2);
      at(ctx, x, (a + b) / 2, Math.atan((b - a) / (AXLES[1] - AXLES[0])), () => lorry(ctx, 0, 0, {
        on: { rb: on ? undefined : 'none' }, turn: far / R, up: lerp(8, 0, inn) + hop, tilt: on ? 0 : -0.01,
        inside: sat ? () => face(ctx, LOOKS.old, 128, -22, 198, t, { near: laugh && t < SUNK + 1 ? [24, -98 + Math.sin(t * 15) * 5] : [25, -62], far: [20, -64], sing: t > 10.6 && t < SUNK ? 0.5 + Math.sin(t * 12) * 0.4 : 0, smile: 1, nod: -0.16 * ramp(t, SUNK, SUNK + 0.3) }) : undefined,
      }));
      if (t > 2.5 && !on) wheel(ctx, 'rb', lerp(-400, x + AXLES[0], inn), 10 * (1 - inn), rolled(-400 + inn * 260));
      if (!on) who(ctx, LOOKS.old, { x: lerp(-486, -302, inn), y: 32, t, face: 1, h: 262, walk: inn * 9, going: push * 0.7, lean: 0.2, near: [25, -42], far: [26, -38], smile: 1 });
      // The others come round to the back and push, until it goes faster than they can run; and when it stands, they push on.
      const team = [[LOOKS.bayarOld, 378, 26, 266, -342], [LOOKS.saran, 306, 40, 136, -310], [LOOKS.temOld, 466, 28, 270, -430], [LOOKS.herder, 566, 30, 268, -520]] as const;
      team.forEach(([look, x0, y, h, back], i) => {
        const come = walk(t, [6.5 + i * 0.1, 8.6 + i * 0.1], [x0, back], h, STRIDE.trousers * 1.5);
        const late = (330 + i * 70) * ramp(t, 11.4, SUNK) * (1 - ramp(t, SUNK + 0.2, 17.1 + i * 0.12));
        const px = t < PUSH ? come.x : back + far - late;
        const here = t >= PUSH;
        const running = here && t < 17.1 + i * 0.12;
        const hands = here && late < 30;
        who(ctx, look, {
          x: px, y: y + (here ? hillside(px) : 0) - (look === LOOKS.saran ? Math.abs(Math.sin(t * 7)) * 22 * joy : 0), h, t, face: here || t > 8.6 ? 1 : -1,
          walk: here ? (px / h) * 12 : come.walk, going: here ? (running ? 1 : 0.35) : come.going, lean: here ? 0.3 : 0,
          near: hands ? [26, -62] : here ? [20 + Math.sin(t * 16 + i) * 10, -74] : i === 3 && t > 5.6 && t < 6.5 ? [22, -66 + Math.sin(t * 10) * 6] : up(i + 1), far: hands ? [26, -54] : here ? [18 - Math.sin(t * 16 + i) * 10, -66] : up(i + 4),
          smile: i === 3 ? 0.3 : 0.9, sing: here && t < 17 ? talk(t + i * 0.2, PUSH, 17) : joy * 0.6,
        });
      });
    },
    front: (ctx, t) => {
      // The high grass of the hollow closes over its nose.
      const nose = 30 + gone(t) + 290;
      for (let i = 0; i < 64; i++) { const gx = 2150 + i * 15; const in_ = clamp01((nose - gx + 30) / 90); tuft(ctx, gx, hillside(gx) + 36 + (i % 3) * 16, 210 + (i % 5) * 22, t, i + 300, i % 4 === 0 ? INK : i % 2 ? MID : DEEP, in_ * 0.55); }
      const fly = t - SUNK - 0.1;
      if (fly > 0 && fly < 3) for (const q of [0, 1, 2]) gull(ctx, 2420 + fly * (210 + q * 50), -40 - fly * (150 + q * 40), t * 1.5 + q, 1.1);
    },
  },
  {
    id: 'coat', age: 74, dur: 6.4, caption: '夫が亡くなる。\n上着が一枚、のこっていた。', sky: INK, soil: INK, ink: MID, high: -60, near: [2.9, 5.6, 20, -170, 1.5],
    play: (ctx, t) => {
      box(ctx, -470, -380, 940, 380, 0, MID); for (const q of [-470, -236, 0, 234, 462]) box(ctx, q, -380, 9, 380, 0, INK); box(ctx, -470, -384, 940, 14, 0, INK);
      box(ctx, 230, -268, 138, 268, 0, INK); box(ctx, 239, -259, 120, 259, 0, DEEP); disc(ctx, 254, -128, 7, SNOW);
      rod(ctx, [-20, -262], [166, -262], 9, INK); for (const q of [0, 49, 98, 147]) rod(ctx, [q, -262], [q, -244], 6, INK);
      const sway = Math.sin(t * 1.4) * 0.025;
      at(ctx, 147, -244, sway, () => coat(ctx, 0, 0, 1.06));
      // His bed is made.
      box(ctx, -430, -70, 250, 18, 2, INK); for (const q of [-420, -198]) box(ctx, q, -62, 12, 62, 0, INK); box(ctx, -428, -96, 246, 30, 8, INK); box(ctx, -423, -91, 236, 21, 6, SNOW); box(ctx, -424, -120, 70, 32, 12, INK); box(ctx, -419, -115, 60, 23, 9, SNOW);
      chair(ctx, -84, 4, -1);
      const look = ramp(t, 3.2, 3.9);
      who(ctx, LOOKS.old, { x: -84, y: -60, h: 256, sit: true, chair: 23, t, face: look > 0.5 ? 1 : -1, turn: Math.abs(look * 2 - 1), near: [19, -22], far: [18, -21], nod: look > 0.5 ? -0.08 : 0.26, smile: -0.1 });
    },
  },
  {
    id: 'ask', age: 77, dur: 7.4, caption: '「どちらへ」と車が聞く。「考えてる」\n車は、昼まで待った。', sky: SNOW, soil: MID, grass: 12, near: [3, 6.2, -90, -130, 1.7],
    play: (ctx, t, v) => {
      // The sun goes up while nothing else does.
      const k = ramp(t, 2, 7);
      const [sx, sy] = [lerp(-420, 120, k), lerp(-130, v.hh > v.hw ? -470 : -310, k)];
      disc(ctx, sx, sy, 62, INK); disc(ctx, sx, sy, 55, MID);
      box(ctx, 250, -330, 420, 330, 0, INK); box(ctx, 258, -322, 404, 322, 0, DEEP); for (const q of [300, 430, 560]) for (const z of [-286, -166]) { box(ctx, q, z, 76, 76, 0, INK); box(ctx, q + 7, z + 7, 62, 62, 0, SNOW); }
      who(ctx, LOOKS.bayarOld, { x: 292, y: 14, h: 258, t, face: -1, near: [9, -46], far: [-8, -46] });
      at(ctx, -90, 30, 0, () => pod(ctx, 0, 0, { face: -1, lit: t > 2.4 && t < 3.6 && Math.sin(t * 14) > 0 ? 0 : 1, in: () => { ctx.save(); ctx.beginPath(); ctx.roundRect(-106, -154, 202, 72, 22); ctx.clip(); who(ctx, LOOKS.old, { x: -6, y: 36, h: 200, t, face: -1, lying: true, near: [13, -80], far: [9, -40], nod: 0.06 + Math.sin(t * 0.9) * 0.05, smile: 0.6, sing: talk(t, 3.9, 4.9) }); ctx.restore(); } }), 1.5);
    },
  },
  {
    id: 'grass', age: 77, dur: 9.6, caption: 'エネビシを送る日。\n草が高くて、トラックがない。', sky: SNOW, soil: MID, grass: 250, run: 240,
    play: (ctx, t) => {
      const seen = ramp(t, 6.3, 7.3);
      lorry(ctx, 260, 10, { on: ALL, inside: () => nest(ctx, 130, -134) });
      // It stands there all the time, behind grass as high as itself.
      const hide: Pt[] = [[-90, 30]];
      for (let gx = -90; gx <= 620; gx += 10) { const k = clamp01(1 - Math.abs(gx - 260) / 360); hide.push([gx, 30 - (360 * clamp01(k * 3.2) * (1 - seen * 0.86) + (Math.round(gx / 10) % 2 ? 46 : 0) * clamp01(k * 3)) + Math.sin(t * 1.3 + gx * 0.02) * 9]); }
      poly(ctx, [...hide, [620, 30]], MID);
      for (let i = 0; i < 34; i++) { const gx = -60 + i * 20; const k = clamp01(1 - Math.abs(gx - 260) / 330); tuft(ctx, gx, 24, 380, t, i, i % 3 ? DEEP : MID, (gx < 260 ? -1 : 1) * seen * k * 0.9); }
      // They go to and fro and look everywhere else.
      for (let i = 0; i < 7; i++) { const from = [-900, -520, -260, 40, 430, 700, -700][i]!; const to = from + [520, -360, -70, 480, 460, -100, 240][i]!; who(ctx, other(i), { ...walk(t, [0.3 + i * 0.1, 6 + i * 0.1], [from, to], 262), y: 20, t, face: t > 6.6 ? (to < 260 ? 1 : -1) : to < from ? -1 : 1, near: t > 6.8 ? wave(t + i) : [13, -90], smile: t > 6.8 ? 1 : 0 }); }
    },
    front: (ctx, t) => {
      for (let i = 0; i < 130; i++) { const gx = -1100 + i * 19; const part = ramp(t, 6.3, 7.3) * clamp01(1 - Math.abs(gx - 260) / 360); tuft(ctx, gx, 60 + (i % 3) * 14, 200 - part * 110, t, i + 40, i % 4 === 0 ? INK : i % 2 ? MID : DEEP, (gx < 260 ? -1 : 1) * part * 0.8); }
      const s = walk(t, [1.6, 5.8], [-520, -60], 172, 10);
      const point = ramp(t, 5.9, 6.2);
      who(ctx, { ...LOOKS.saran, grown: 0.5 }, { ...s, y: 56, h: 186, t, face: 1, near: [lerp(9, 27, point), lerp(-42, -76, point)], sing: talk(t, 6.1, 7.4), smile: point });
      for (let i = 0; i < 26; i++) tuft(ctx, -720 + i * 58, 120 + (i % 2) * 26, 96, t, i + 200, i % 3 ? DEEP : INK);
      const fly = Math.max(0, t - 6.9);
      if (fly) for (const q of [0, 1, 2]) gull(ctx, 380 + fly * (150 + q * 34), -240 - fly * (72 + q * 26), t * 1.5 + q, 1.1);
    },
  },
  { id: 'end', dur: 5.4, sky: SNOW, soil: MID, grass: 90, run: 420,
    play: () => {},
    front: (ctx, t) => { for (let i = 0; i < 100; i++) { const gx = -800 + i * 24; tuft(ctx, gx, 50 + (i % 4) * 16, 210 - clamp01((gx + 800) / 1700) * 130, t, i + 90, i % 3 === 1 ? MID : i % 3 ? DEEP : INK); } },
  },
];

function rain(ctx: Ctx, v: View, t: number, k: number) {
  if (k <= 0) return;
  ctx.strokeStyle = SNOW; ctx.lineWidth = 4; ctx.beginPath();
  for (let i = 0; i < 90 * k; i++) { const p = (i * 0.618 + t * (1.9 + (i % 5) * 0.2)) % 1; const x = -760 + ((i * 0.371) % 1) * 1560 - p * 110; const y = -v.hh - 60 + p * (v.hh + 460); ctx.moveTo(x, y); ctx.lineTo(x - 11, y + 58); }
  ctx.stroke();
}
function snow(ctx: Ctx, v: View, x: number, t: number, dur: number, n = 60) {
  n *= ramp(t, 0.4, 1.8) * (1 - ramp(t, dur, dur + 1.8));
  for (let i = 0; i < n; i++) { const p = (rand(i) + t * (0.1 + rand(i + 4) * 0.08)) % 1; disc(ctx, x - v.hw - 60 + ((rand(i + 9) * (v.hw * 2 + 120) + Math.sin(t + i) * 22) % (v.hw * 2 + 120)), -v.hh - 20 + p * (v.hh * 2), 4 + rand(i + 2) * 5, SNOW); }
}

const FLOOD = scenes.findIndex((s) => s.id === 'flood');
/** Where each place stands on the one road, and where the camera is when its scene begins. */
const PLACES = (() => {
  let x = 0;
  return scenes.map((s) => { const own = { x, from: x - DRIFT / 2, to: x - DRIFT / 2 + (s.run ?? DRIFT) }; x = own.to + WAY; return own; });
})();
const STARTS = (() => { let n = 0; return scenes.map((s) => (n += s.dur) - s.dur); })();

/** The height of the road at x, without a step anywhere. */
export function road(x: number): number {
  const own = (i: number) => { const s = scenes[i]!; if (s.hill) return (s.high ?? 0) + s.hill(x - PLACES[i]!.x); const dx = Math.min(780, Math.max(-780, x - PLACES[i]!.x)); return (s.high ?? 0) + (s.slope ?? 0) * dx; };
  let i = PLACES.findLastIndex((p) => p.x <= x);
  if (i < 0) i = 0;
  const next = PLACES[i + 1];
  if (!next) return own(i);
  const mid = lerp(PLACES[i]!.to, next.x, 0.5);
  return lerp(own(i), own(i + 1), ramp(x, mid - 420, mid + 420));
}
const eye = (x: number) => [-500, -250, 0, 250, 500].reduce((n, d) => n + road(x + d), 0) / 5;

/** Where the camera is, `t` seconds into scene `i`. */
export function cameraAt(i: number, t: number): number {
  const p = PLACES[i]!;
  const s = scenes[i]!;
  if (i && t < MOVE) return lerp(PLACES[i - 1]!.to, p.from, ease(t / MOVE));
  if (s.ride) return lerp(p.from, p.to, clamp01(s.ride(t)));
  const from = i ? MOVE : 0;
  const k = clamp01((t - from) / (s.dur - from));
  return lerp(p.from, p.to, s.run ? lerp(k, ease(k), i ? 1 : 0.5) : k);
}

const soilAt = (x: number): string => {
  const i = Math.max(0, PLACES.findLastIndex((p) => p.x <= x));
  const next = PLACES[i + 1];
  if (!next) return scenes[i]!.soil;
  const mid = lerp(PLACES[i]!.to, next.x, 0.5);
  return mix(scenes[i]!.soil, scenes[i + 1]!.soil, clamp01((x - mid + 130) / 260));
};
const grassAt = (x: number): number => {
  const i = Math.max(0, PLACES.findLastIndex((p) => p.x <= x));
  const next = PLACES[i + 1];
  const a = scenes[i]!.grass ?? 0;
  return next ? lerp(a, scenes[i + 1]!.grass ?? 0, clamp01((x - lerp(PLACES[i]!.to, next.x, 0.5) + 300) / 600)) : a;
};
/** The half of the picture that can be seen at most, in the road's own measure. */
const span = (v: View, i = -1) => v.hw + (scenes[i]?.near ? 440 : 60);

function drawWorld(ctx: Ctx, i: number, t: number, v: View) {
  const cam = cameraAt(i, t);
  const cy = eye(cam);
  const X = span(v, i);
  // Far hills, slower than the road.
  const dark = scenes[i]!.sky === INK || scenes[i]!.sky === DEEP;
  for (const [slow, high, c] of [[0.14, 92, dark ? '#4d6089' : '#e6ac6c'], [0.3, 52, dark ? '#2c3a58' : '#c77c33']] as const) {
    const pts: Pt[] = [[-X, v.hh + 500]];
    for (let x = -X; x <= X + 24; x += 24) { const w = x + cam * slow; pts.push([x, GROUND - 18 - high * (0.9 + 0.55 * Math.sin(w * 0.0042) + 0.32 * Math.sin(w * 0.011 + 1.7)) - cy * 0.05 * slow]); }
    poly(ctx, [...pts, [X + 24, v.hh + 500]], c);
  }
  const soil = ctx.createLinearGradient(-X, 0, X, 0);
  for (let q = 0; q <= 20; q++) soil.addColorStop(q / 20, soilAt(cam + lerp(-X, X, q / 20)));
  ctx.fillStyle = soil;
  ctx.beginPath(); ctx.moveTo(-X, v.hh + 900);
  for (let x = -X; x <= X + 20; x += 20) ctx.lineTo(x, GROUND + road(cam + x) - cy);
  ctx.lineTo(X + 20, v.hh + 900); ctx.closePath(); ctx.fill();
}
/** Short grass and stones along the road; never the same twice. */
function verge(ctx: Ctx, i: number, t: number, v: View) {
  const cam = cameraAt(i, t);
  const cy = eye(cam);
  const X = span(v, i);
  for (let n = Math.floor((cam - X) / 34); n * 34 < cam + X; n++) {
    const x = n * 34 + rand(n) * 26;
    const y = GROUND + road(x) - cy + 30 + rand(n + 0.3) * (v.hh - GROUND + 10);
    const tall = grassAt(x);
    if (tall > 4 && rand(n + 0.7) < 0.7) tuft(ctx, x - cam, y, Math.min(tall, 90), t, n, rand(n + 0.1) < 0.5 ? INK : DEEP);
    else if (rand(n + 0.9) < 0.34) { const w = 12 + rand(n + 2) * 26; box(ctx, x - cam, y, w, 8 + w * 0.2, 6, rand(n + 5) < 0.5 ? INK : scenes[i]!.soil === SNOW ? DEEP : SNOW); }
  }
}
/** The places that can be seen from here, each with its own clock. */
function places(ctx: Ctx, i: number, t: number, v: View, what: 'play' | 'front') {
  const cam = cameraAt(i, t);
  const cy = eye(cam);
  // The place before is left behind as soon as the camera has come to this one.
  for (const n of t < MOVE + 0.1 ? [i - 1, i] : [i]) {
    const s = scenes[n];
    const p = PLACES[n];
    if (!s?.[what] || !p || cam + span(v, i) < p.x - 1000 || cam - span(v, i) > p.x + 1000 + (s.run ?? 0)) continue;
    ctx.save();
    ctx.translate(p.x - cam, GROUND + (s.high ?? 0) - cy);
    s[what]!(ctx, STARTS[i]! + t - STARTS[n]!, v, cam - p.x);
    ctx.restore();
  }
  const s = scenes[i]!;
  if (what !== 'play' || t >= 2.5) return;
  s.rolls?.forEach(([id, a, b], n) => {
    const x = lerp(PLACES[i - 1]!.x + a, PLACES[i]!.x + b, ease(clamp01((t - 0.06 * n) / 2.44)));
    const hop = Math.abs(Math.sin(t * 5.2 + n * 1.3)) * 26 * Math.sin(clamp01(t / 2.5) * Math.PI);
    wheel(ctx, id, x - cam, GROUND + road(x) - cy - hop + 4, rolled(x));
  });
}

function lens(i: number, t: number, v: View) {
  const wide = v.hw > v.hh;
  const far = { x: 0, y: wide ? 34 : 72, zoom: wide ? 1.22 : 1 };
  const s = scenes[i]!;
  if (!s.near) return far;
  const [a, b, x, y, close] = s.near;
  const k = ramp(t, a, a + 0.9) * (1 - ramp(t, b, Math.min(b + 0.9, s.dur - 0.05)));
  const cam = cameraAt(i, t);
  // Whoever is looked at stands a little over the middle, clear of the words.
  const zoom = far.zoom * close;
  return { x: lerp(0, PLACES[i]!.x + x - cam, k), y: lerp(far.y, GROUND + (s.high ?? 0) + (s.slope ?? 0) * x - eye(cam) + y + (wide ? 50 : 95) / close, k), zoom: lerp(far.zoom, zoom, k) };
}

/** Which of the four the family has, and from which second of a scene on. */
const OWN: Readonly<Record<string, readonly (readonly [number, readonly Wheel[]])[]>> = {
  title: [[0, ['lb', 'rb', 'lf', 'rf']]], stone: [[3.1, ['lb', 'rb', 'lf']]], city: [[1.6, ['lb', 'lf']]], flood: [[4.4, ['lb']]],
  returned: [[4.2, ['lb', 'rf']]], pen: [[3.9, ['lb', 'rf', 'lf']]], back: [[5.8, ['lb', 'rf', 'lf', 'rb']]],
};
/** The wheels the family has in scene `i` at `t`, and the seconds since that changed. */
export function owned(i: number, t: number): { has: readonly Wheel[]; since: number } {
  for (let n = i; n >= 0; n--) for (const [from, has] of (OWN[scenes[n]!.id] ?? []).toReversed()) if (n < i || t >= from) return { has, since: STARTS[i]! + t - STARTS[n]! - from };
  return { has: [], since: 99 };
}
/** In the corner the four wheels in a row, and a hole for each that is not there. */
function tally(ctx: Ctx, i: number, t: number, v: View) {
  const c = lens(i, t, v);
  const { has, since } = owned(i, t);
  const wide = v.hw > v.hh;
  const jump = 1 + 0.3 * Math.max(0, 1 - since * 1.6);
  const show = i ? 1 : 0;
  if (!show || scenes[i]!.id === 'end') return;
  const size = 1.25;
  ctx.save();
  ctx.translate(c.x + (v.hw - (wide ? 24 : 26) - 134 * size) / c.zoom, c.y + (-v.hh + (wide ? 74 : 78)) / c.zoom);
  ctx.scale(size / c.zoom, size / c.zoom);
  box(ctx, -139, -43, 278, 86, 43, INK); box(ctx, -132, -36, 264, 72, 36, SNOW);
  (['lb', 'rf', 'lf', 'rb'] as const).forEach((id, n) => {
    const x = -93 + n * 62;
    if (has.includes(id)) { disc(ctx, x, 0, 28 * jump, INK); disc(ctx, x, 0, { lb: 7, rf: 13, lf: 18, rb: 18, x: 0 }[id] * jump, { lb: SNOW, rf: MID, lf: DEEP, rb: MID, x: INK }[id]); if (id === 'lf' || id === 'rb') disc(ctx, x, 0, 6 * jump, id === 'lf' ? SNOW : INK); }
    else { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, 0, 22, 0, TAU); ctx.stroke(); }
  });
  ctx.restore();
}

const shots: readonly Shot[] = scenes.map((s, i) => ({
  id: s.id, ...(s.age === undefined ? {} : { age: s.age }), dur: s.dur, caption: s.caption ?? '', ...(s.silent ? { silent: s.silent } : {}),
  sky: s.sky, ground: s.soil, groundY: GROUND, ink: s.ink ?? INK, width: 9, enter: [0, 0], stays: true as const,
  // On a wide screen everything comes nearer, and the ground keeps clear of the words.
  cam: (t: number, v: View) => lens(i, t, v),
  line: (t: number, v: View): Pt[] => { const cam = cameraAt(i, t); const cy = eye(cam); return Array.from({ length: 200 }, (_, n) => { const x = lerp(-span(v, i), span(v, i), n / 199); return [x, GROUND + road(cam + x) - cy] as Pt; }); },
  under: (ctx: Ctx, t: number, _: number, v: View) => drawWorld(ctx, i, t, v),
  over: (ctx: Ctx, t: number, _: number, v: View) => { places(ctx, i, t, v, 'play'); verge(ctx, i, t, v); places(ctx, i, t, v, 'front'); tally(ctx, i, t, v); },
}));

/** One note for each wheel the family has, at every place; the chord is whole only when there are four. */
const hz = (n: number) => 174.6 * 2 ** (n / 12);
const CHORD = { lb: 0, rf: 7, lf: 4, rb: 12 } as const;
const HAVE: Readonly<Record<string, readonly (keyof typeof CHORD)[]>> = {
  title: ['lb', 'rf', 'lf', 'rb'], born: ['lb', 'rf', 'lf', 'rb'], tug: ['lb', 'rf', 'lf', 'rb'], stone: ['lb', 'lf', 'rb'], seventy: ['lb'], city: ['lb', 'lf'], roof: ['rf'], coal: ['lb'],
  returned: ['lb', 'rf'], shop: ['lb', 'rf'], wed: ['lb', 'rf'], flood: ['lb'], mount: ['lb', 'rf'], pen: ['lf'], key: ['lb', 'rf', 'lf'], east: ['lb', 'rf', 'lf'], back: ['rb'], four: ['lb', 'rf', 'lf', 'rb'], coat: ['lb'], ask: ['lb', 'rf', 'lf', 'rb'], grass: ['lb', 'rf', 'lf', 'rb'], end: ['lb', 'rf', 'lf', 'rb'],
};
function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const notes: Note[] = [];
  const when = (id: string, s: number) => starts[shots.findIndex((x) => x.id === id)]! + s;
  for (const [id, own] of Object.entries(HAVE)) own.forEach((w, i) => notes.push({ at: when(id, 1.5 + i * 0.34), kind: 'pluck', hz: hz(CHORD[w]), len: 1.7, gain: 0.12 }));
  const knock = (id: string, times: readonly number[], f: number, gain: number, len = 0.12) => times.forEach((s) => notes.push({ at: when(id, s), kind: 'knock', hz: f, len, gain }));
  // Wheels roll on, knocking over the stones.
  for (const s of scenes) if (s.rolls) knock(s.id, [0.5, 0.9, 1.25, 1.6, 2], 90, 0.14);
  knock('tug', [5.2, 6.1, 7], 62, 0.22, 0.25); knock('stone', [3.2], 58, 0.26, 0.3); knock('roof', [4.9, 5.4, 5.8, 6.3], 70, 0.16);
  knock('mount', [5, 5.4], 58, 0.24, 0.3); knock('key', [4.4, 5.3, 6.1], 190, 0.14); knock('four', [4.4, 4.85], 56, 0.28, 0.35); knock('four', [0.9, 1.9, 2.7, 3.4, 4, 4.5, 4.95, 5.35, 5.7, 6].map((s) => PUSH + s), 74, 0.14, 0.14); knock('four', [SUNK + 0.1], 44, 0.3, 0.5); knock('pen', [4.3, 5.3, 6], 110, 0.16);
  for (const [i, s] of [3.1, 4.25, 5.4, 6.55, 7.9].entries()) notes.push({ at: when('seventy', s), kind: 'pluck', hz: hz(12 + i * 2), len: 0.5, gain: 0.1 });
  for (const s of [4.6, 5.6]) notes.push({ at: when('seat', s), kind: 'bell', hz: 880, len: 0.5, gain: 0.05 });
  for (const s of [2.4, 2.7]) notes.push({ at: when('ask', s), kind: 'bell', hz: 880, len: 0.4, gain: 0.05 });
  for (const [i, n] of [12, 16, 19, 24].entries()) notes.push({ at: when('four', 5 + i * 0.3), kind: 'pluck', hz: hz(n), len: 2.2, gain: 0.12 });
  for (const [id, n] of [['wed', 0], ['seat', -12], ['coat', -12], ['grass', -12], ['end', -12]] as const) notes.push({ at: when(id, 2.6), kind: 'hum', hz: hz(n), len: 2.6, gain: 0.05 });
  notes.push({ at: when('grass', 7), kind: 'pluck', hz: hz(24), len: 2.4, gain: 0.1 });
  return notes.toSorted((a, b) => a.at - b.at);
}

export const enebish: Film = {
  slug: 'dorjiin-enebish', title: 'エネビシの77年', born: 1992,
  pitch: '四軒で分けたトラックの車輪が散らばって、63年ぶりに四つそろう。一度も切れない、ひとつづきの道の映画。',
  before: '白い服がエネビシです。四つの車輪が散らばって、また四つそろうまで',
  shots, notes: score(),
  air: { flood: { river: 1 }, coal: { hum: 0.5 }, seat: { snow: 0.5 }, key: { insects: 0.6 }, mount: { insects: 0.5 }, seventy: { snow: 0.6 }, grass: { insects: 0.6, snow: 0.3 }, end: { insects: 0.5, snow: 0.3 } },
};
