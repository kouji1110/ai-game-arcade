import { clamp01, lerp, ramp, rand, shotStarts, type Film, type Note, type Shot, type View } from './engine';
import { behind, person } from './figures';
import { trip } from './gait';
import { box, disc, poly, type Ctx } from './kit';
import { withFaces } from './closeup';
import { EDNA_ENTER, EDNA_MOVES, withMoves } from './moves';
import { EDNA_FACES } from './edna-faces';
import {
  FLOOR, INK, LOOKS, MID, NIGHT, ROCK, SEA, SKY, SNOW, WALL, WOOD, YELLOW, boat, butter, chair, chimney, crest, cup, cutaway, extra, flat, frontDoor, hammering, hills, house, hut, lantern,
  moon, mummer, noise, pile, rises, rod, room, sea, smoke, spout, stars, stove, van, wide,
} from './edna-props';

/**
 * エドナ・ピアシー (1949–2037), whose house was towed across the bay and came ashore the wrong way round. The film has next to no words. Its line is what
 * rises from a fire: it goes up wherever somebody is at home, on the sea as well, and lies flat where nobody is. Never say so on the page.
 */
const talk = (t: number, from: number, to: number, pace = 8) => (t > from && t < to ? 0.2 + 0.5 * Math.abs(Math.sin((t - from) * pace)) : 0);
const reach = (t: number, from: number, to: number, a: readonly [number, number], b: readonly [number, number]) => { const k = ramp(t, from, to); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)] as const; };
/** 0–1–0 between two moments. */
const during = (t: number, a: number, b: number, edge = 0.4) => ramp(t, a, a + edge) * (1 - ramp(t, b, b + edge));
const IN = { sky: WALL, ground: FLOOR, groundY: 214, ink: SNOW, width: 11 } as const;
const OUT = { sky: SKY, ground: SEA, groundY: 160, ink: SNOW, width: 13 } as const;
/** A white day: the smoke is the dark thing in it. */
const DAY = { sky: '#eeeada', ground: SEA, groundY: 160, ink: '#4f4b9e', width: 13 } as const;
/** Her house where it stood first, and where it stands now. */
const HOME = { x: -190, y: 150, s: 0.92 } as const;
const HERE = { x: 120, y: 128, s: 0.92 } as const;
const TOW = { x: -170, y: 128, s: 1 } as const;
const DOOR = 40;

/** When the last scene goes round to the side of the house (it is cut under the face of her husband). */
const THROUGH = 5;

const shots: Shot[] = [
  {
    id: 'title', dur: 6.5, caption: '', ...DAY, line: (t, v) => smoke(v, 140, chimney(HOME.x, HOME.y, HOME.s), 330, t, 0.3),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; hills(ctx, v, 170, SEA, 150, 2); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; poly(ctx, [[-wide(v), 400], [-wide(v), 120], [-420, 142], [20, 150], [130, 190], [170, 400]], ROCK); house(ctx, HOME.x, HOME.y, HOME.s, { front: true, nan: 0 });
      box(ctx, 40, 150, 260, 9, 0, INK); for (const q of [70, 150, 230, 288]) box(ctx, q, 150, 9, 90, 0, INK); person(ctx, { ...LOOKS.child, x: 232, y: 152, h: 104, face: 1, far: [16, -62], smile: 0.6, t }); sea(ctx, v, 206, t);
    },
  },
  {
    id: 'born', age: 0, dur: 9, caption: '生まれて三十七日で、国がなくなる。', ...IN, line: (t) => [[-1400, 214], [-300, 214], ...rises(-264, 20, 210, t, 0.12, 16)],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; room(ctx, v, 214); const [w, h] = [220, 424]; box(ctx, DOOR - 20, 214 - h - 20, w + 40, h + 20, 0, SNOW); box(ctx, DOOR, 214 - h, w, h, 0, '#a9b0d8'); ctx.save(); ctx.beginPath(); ctx.rect(DOOR, 214 - h, w, h); ctx.clip(); box(ctx, DOOR, 60, w, 200, 0, SNOW); for (let i = 0; i < 16; i++) disc(ctx, DOOR + rand(i) * w + Math.sin(t + i) * 8, -210 + ((rand(i + 9) * 424 + t * 46) % 424), 4.5, SNOW);
      // He has come home and finds a black cloth where his door was.
      const down = ramp(t, 4.6, 5.3); const p = trip(t, [1.8, 3.6], [430, 236], 392, 13.5); person(ctx, { ...LOOKS.father, x: p.x, walk: p.walk, going: p.going, y: 218, h: 392, face: -1, lean: 1.2 * down, near: [12, -44], nod: -0.8 * down, t }); ctx.restore();
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const hang = Math.sin(t * 1.3) * 5; const up = ramp(t, 0.6, 1.7); poly(ctx, [[DOOR - 14, -214], [DOOR + 234, -214], [DOOR + 226 + hang, lerp(-190, -56, up)], [DOOR + 150 + hang, lerp(-190, -64, up)], [DOOR + 70 + hang, lerp(-190, -54, up)], [DOOR - 4 + hang, lerp(-190, -62, up)]], INK);
      chair(ctx, -340, 224, 112, 1); person(ctx, { ...LOOKS.nan, x: -336, y: 116, h: 372, sit: true, chair: 29, face: 1, near: [18, -30], far: [13, -24], nod: 0.04, shut: t > 6.4 && t < 7.4 ? 1 : 0, smile: -0.4, hold: () => cup(ctx, -264, 16, 1.5), t });
      person(ctx, { ...LOOKS.mother, x: -92, y: 226, h: 364, face: 1, baby: 'arms', near: [15, -52], far: [12, -50], nod: lerp(0.24, -0.05, ramp(t, 5, 5.5)), smile: 0.4, t });
    },
  },
  {
    id: 'cloth', age: 4, dur: 8.5, caption: 'お化けの靴下に、\n見おぼえのある穴。', ...IN, sky: '#6a7296', line: (t) => [[-1400, 214], [-420, 214], ...rises(...spout(-352, 214, 1.1), 170, t, 0.2, 16)],
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214, '#7b83a8'); stove(ctx, -352, 214, 1.1); box(ctx, 330, -190, 130, 150, 0, SNOW); box(ctx, 340, -180, 110, 130, 0, NIGHT); box(ctx, 392, -180, 6, 130, 0, SNOW); box(ctx, 340, -118, 110, 6, 0, SNOW); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const stop = ramp(t, 4.3, 4.8); const hop = (n: number) => Math.max(0, Math.sin(t * 7 + n)) * 26 * (1 - stop); const swing = (n: number) => Math.sin(t * 3.5 + n) * (1 - stop);
      mummer(ctx, { ...LOOKS.mother, robe: '#38457e', x: 330 + swing(1) * 26, y: 214 - hop(2), h: 344, face: -1, near: [16, -78 - swing(2) * 12], far: [-12, -80 + swing(2) * 12], lean: swing(1) * 0.13, t }, SNOW);
      mummer(ctx, { ...LOOKS.wince, robe: '#8b7a9a', x: -170 + swing(3) * 30, y: 214 - hop(0), h: 300, face: 1, near: [16, -76 + swing(0) * 12], far: [-12, -80 - swing(0) * 12], lean: swing(3) * 0.15, t }, '#c5b8dc');
      const off = ramp(t, 6.7, 7.3); mummer(ctx, { ...LOOKS.father, head: 'short', robe: '#c5b8dc', trim: INK, cut: 'trousers', x: 130 + swing(4.4) * 24, y: 226 - hop(4), h: 400, face: -1, feet: [[-7, 0], [6, 0]], near: off > 0 ? [13, -96] : [17, -80 + swing(1) * 12], far: [-12, -76 - swing(1) * 12], lean: swing(4.4) * 0.12, smile: 1, t }, SNOW, off);
      // The sock with the hole that she made herself.
      const foot = { x: 104 + swing(4.4) * 24, y: 224 - hop(4) }; box(ctx, foot.x - 62, foot.y - 34, 96, 36, 16, SNOW); box(ctx, foot.x + 4, foot.y - 84, 32, 70, 8, SNOW); for (const q of [-70, -54]) box(ctx, foot.x + 4, foot.y + q, 32, 7, 0, '#38457e'); disc(ctx, foot.x - 50, foot.y - 16, 17, INK); disc(ctx, foot.x - 58 + Math.sin(t * 9) * 3 * ramp(t, 3, 3.4), foot.y - 16, 12, '#eec9a6');
      person(ctx, { ...LOOKS.child, grown: 0.1, x: -20, y: 236, h: 186, face: 1, near: reach(t, 5, 5.4, [8, -34], [30, -26]), nod: lerp(-0.25, 0.22, ramp(t, 3.4, 4)), smile: lerp(-0.2, 1, ramp(t, 5, 5.4)), sing: talk(t, 5.4, 6.4), t });
    },
  },
  {
    id: 'fog', age: 8, dur: 8.4, caption: '霧。父が帰らない。', ...OUT, sky: '#b9bedd', line: (t, v) => { const k = ramp(t, 5, 6.2); return smoke(v, 170, [-408, lerp(100, 30, k)], lerp(120, 260, k), t, -0.12, 16); },
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; hills(ctx, v, 180, '#4a5590', 70, 1); hut(ctx, -440, 172, 0.95, SNOW); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const clearing = ramp(t, 4.7, 6.1); const rock = Math.sin(t * 1.1) * 0.02; sea(ctx, v, 184, t, { a: 5 });
      ctx.save(); ctx.translate(250, 226); ctx.rotate(rock); const ears = t > 6.3 && t < 9; boat(ctx, 0, 0, 1.35, -1, () => person(ctx, { ...LOOKS.father, x: 10, y: -10, h: 300, sit: true, face: -1, near: [7, -55], far: [-3, -54], shut: ears && t < 7.2 ? 1 : 0, nod: 0.22, smile: -1, t })); rod(ctx, [-150, -60], [-186, 60], 5, SNOW); ctx.restore();
      if (clearing < 1) { ctx.save(); for (let i = 0; i < 20; i++) { ctx.globalAlpha = a * (1 - clearing); box(ctx, -wide(v) + (i % 2) * 60 - clearing * 300 * (i % 2 ? 1 : -1), -980 + i * 62, wide(v) * 2, 78, 39, i % 2 ? '#d9dbea' : '#e6e6ee'); } ctx.restore(); }
      ctx.globalAlpha = a; box(ctx, -900, 172, 800, 16, 0, INK); for (const q of [-420, -290, -170, -116]) box(ctx, q, 172, 12, 130, 0, INK);
      const beat = 0.62; const on = t < 5.7; const p = (t % beat) / beat; const hit = on ? Math.sin(Math.PI * clamp01(p / 0.5)) : 0; const tired = ramp(t, 5.7, 6.3);
      person(ctx, { ...LOOKS.mother, x: -210, y: 176, h: 336, face: 1, far: [22, -58], near: [lerp(22, 14, hit), lerp(-62, -84, hit)], nod: 0.06 - 0.2 * tired, lean: 0.06, sing: tired * 0.7, hold: () => rod(ctx, [-210 + lerp(22, 14, hit) * 3.36, 176 + lerp(-62, -84, hit) * 3.36], [-210 + lerp(37, 26, hit) * 3.36, 176 + lerp(-58, -99, hit) * 3.36], 9, INK), t });
      box(ctx, -128, -46, 62, 52, 14, INK); box(ctx, -134, -50, 74, 10, 3, SNOW); if (on) noise(ctx, -92, -24, -0.6, (p + 0.5) % 1, INK, 5, 0.4, 52);
    },
  },
  {
    id: 'vote', age: 12, dur: 8, caption: '入り江ごと引っこすか。\n「いや」は、一人だけ。', ...IN, sky: '#6a7296', line: (t) => [[-1400, 214], [0, 214], ...rises(66, 6, 230, t, 0.1, 16)],
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; room(ctx, v, 170, '#8791b6'); for (const x of [-420, -140, 140, 420]) { box(ctx, x - 52, -300, 104, 260, 52, SNOW); box(ctx, x - 40, -288, 80, 236, 40, '#a9b0d8'); box(ctx, x - 3, -300, 6, 250, 0, INK); } },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const row = (y: number, n: number, seed: number, h: number, skip = 99) => { for (let i = -n; i <= n; i++) { const x = i * 112 + (seed % 2) * 56; if (i === skip || Math.abs(x) > v.hw + 90) continue; const at = 1.9 + rand(i + seed) * 1; const up = ramp(t, at, at + 0.3); person(ctx, { ...extra(i + seed + 30), robe: i % 2 ? '#a7a0cc' : '#8b8fc0', x, y, h, face: i % 2 ? 1 : -1, near: [lerp(8, 9, up), lerp(-40, -112, up)], nod: 0.06, t }); } };
      row(196, 9, 3, 320); row(226, 8, 8, 344, 0); box(ctx, -wide(v), 180, wide(v) * 2, 1200, 0, INK); chair(ctx, 0, 262, 120, 1, SNOW); person(ctx, { ...LOOKS.nan, robe: '#22232e', x: 0, y: 144, h: 390, sit: true, chair: 30, face: 1, near: [17, -34], far: [12, -26], nod: 0.02, smile: -0.7, hold: () => cup(ctx, 68, 6, 1.5), t }); person(ctx, { ...LOOKS.child, grown: 0.45, x: -108, y: 268, h: 262, face: 1, near: [7, -42], nod: -0.1, smile: 0, t });
    },
  },
  {
    id: 'tow', age: 13, dur: 11.4, caption: '「家が動くのは家の勝手だよ」', ...OUT, groundY: 130, line: (t, v) => { const [x, y] = chimney(TOW.x, TOW.y + crest(TOW.x, t, 6), TOW.s); return smoke(v, 128, [x, y], 420, t, 0, 12); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; hills(ctx, v, 140, '#6f79b6', 100, 3, t * 16); hills(ctx, v, 142, SEA, 48, 7, t * 26); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const y = TOW.y + crest(TOW.x, t, 6); ctx.save(); ctx.translate(TOW.x, y); ctx.rotate(Math.sin(t * 0.8) * 0.014); ctx.translate(-TOW.x, -y); house(ctx, TOW.x, y + 18, TOW.s, { front: true, nan: -6 }); for (let i = 0; i < 7; i++) box(ctx, TOW.x - 150 + i * 44, y - 24, 38, 50, 12, i % 2 ? MID : '#6f79b6'); ctx.restore();
      const fleet = [[120, 108, 0.42], [250, 112, 0.46], [176, 196, 0.82], [396, 124, 0.52], [380, 214, 0.76]] as const; const pull = Math.sin(t * 1.6) * 3;
      for (const [x, q] of fleet) { ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(TOW.x + 120, y - 10); ctx.quadraticCurveTo((x + TOW.x) / 2 + 60, q + 14 - pull, x - 30, q - 14); ctx.stroke(); }
      sea(ctx, v, 134, t, { a: 6, drift: t * 60 });
      fleet.forEach(([x, q, s], i) => boat(ctx, x + pull * (i % 2 ? 1 : -1), q + crest(x, t, 5) + 14, s, 1, () => { if (i === 2) { person(ctx, { ...LOOKS.father, x: x + 46, y: q + 8, h: 232 * s * 1.3, sit: true, face: 1, near: [16, -30], t }); person(ctx, { ...LOOKS.teen, x: x - 48, y: q + 12, h: 214 * s * 1.3, sit: true, face: -1, near: [12, -22], nod: -0.14, sing: talk(t, 5.4, 6.4), t }); } else for (const z of i === 4 ? [-46, 34] : [-10]) person(ctx, { ...extra(i * 2 + z + 90), x: x + z * s * 1.4, y: q + 8, h: 300 * s, sit: true, face: 1, near: [16, -40], t }); }, i === 2 ? '#38457e' : INK));
    },
  },
  {
    id: 'rock', age: 14, dur: 8.6, caption: '後ろむきに着いた。\n表の戸をあけると、岩。', ...IN, line: (t) => [[-1400, 214], [-420, 214], ...rises(...spout(-352, 214, 1.1), 170, t, 0.2, 16)],
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214); stove(ctx, -352, 214, 1.1); frontDoor(ctx, DOOR, 214, ramp(t, 3, 3.8)); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const w = trip(t, [5, 6.1], [-190, 30], 330, 13.5); const put = ramp(t, 6.2, 6.6);
      const b = trip(t, [4.7, 5.6], [0, -110], 388, 13.5); person(ctx, { ...LOOKS.father, x: b.x, y: 224, h: 388, face: 1, near: t > 4.7 ? reach(t, 4.7, 5.1, [15, -56], [8, -42]) : reach(t, 2.4, 3, [8, -40], [15, -56]), lean: 0.06 * ramp(t, 3.6, 4), nod: 0, sing: during(t, 3.9, 4.8, 0.2) * 0.6, smile: -0.8, t });
      // His son sees what it is good for.
      person(ctx, { ...LOOKS.wince, x: w.x, walk: w.walk, going: w.going, y: 240, h: 330, face: 1, near: reach(t, 6, 6.6, [13, -54], [33, -62]), smile: ramp(t, 6.6, 7), t }); if (put < 1) butter(ctx, w.x + lerp(13, 33, ramp(t, 6, 6.6)) * 3.3 + 6, 240 - lerp(54, 62, ramp(t, 6, 6.6)) * 3.3 + 4, 1); else butter(ctx, 150, 40, 1);
      person(ctx, { ...LOOKS.teen, x: 304, y: 236, h: 318, face: -1, near: [6, -40], nod: 0.04, sing: during(t, 4.2, 5, 0.2) * 0.4, smile: 0.4, t });
    },
  },
  {
    id: 'wedding', age: 21, dur: 8, caption: '結婚式。花嫁は、表の戸から。', ...IN, line: (t) => [[-1400, 214], [-420, 214], ...rises(...spout(-352, 214, 1.1), 170, t, 0.2, 16)],
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214); stove(ctx, -352, 214, 1.1); frontDoor(ctx, DOOR, 214, ramp(t, 2.5, 3.2) * (1 - ramp(t, 4.9, 5.3)), 0.4); if (t > 2.6 && t < 5.2) butter(ctx, 150, 40, 1); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const turn = t > 6; person(ctx, { ...LOOKS.fatherOld, hair: '#8d8580', robe: '#1b1c26', x: 270, y: 224, h: 384, face: -1, near: t < 5.6 ? [15, -56] : [8, -40], nod: 0.05, smile: -0.6, sing: during(t, 5.6, 6.4, 0.2) * 0.4, t });
      const b = trip(t, [6.2, 8], [-120, -360], 356); const g = trip(t, [6.2, 8], [-226, -470], 384, 13.5);
      person(ctx, { ...LOOKS.groom, x: g.x, walk: g.walk, going: g.going, y: 226, h: 384, face: turn ? -1 : 1, near: [9, -44], smile: 0.4, t }); disc(ctx, g.x + (turn ? -22 : 22), 226 - 262, 9, SNOW);
      person(ctx, { ...LOOKS.bride, x: b.x, walk: b.walk, going: b.going, y: 234, h: 356, face: turn ? -1 : 1, near: [13, -52], smile: 0.9, sing: during(t, 3.4, 5, 0.2) * 0.5, t }); const s = turn ? -1 : 1; for (let i = 0; i < 6; i++) disc(ctx, b.x + s * (46 + (i % 3) * 10), 40 + (i % 2) * 15, 10, i % 2 ? YELLOW : MID);
    },
  },
  {
    id: 'van', age: 24, dur: 8.2, caption: '図書館の車を運転する。\n二週間で、一まわり。', ...OUT, ground: ROCK, groundY: 200, line: (t, v) => [[-wide(v), 176], [-300, 176], ...rises(-300, 170, 150, t, -1.5, 18)],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const m = t * 190; const snow = ramp(t, 3.6, 4.4); hills(ctx, v, 210, '#6f79b6', 250, 4, m * 0.25); hills(ctx, v, 214, snow > 0.5 ? SNOW : SEA, 120, 6, m * 0.6);
      for (let i = 0; i < 7; i++) { const W = 1500; const x = (((i * W) / 7 - m * 0.95) % W + W) % W - W / 2; hut(ctx, x, 206, 0.6, i % 2 ? '#c9c4d2' : MID, INK); }
      box(ctx, -wide(v), 200, wide(v) * 2, 1200, 0, INK); for (let i = -12; i < 13; i++) box(ctx, i * 150 - ((m * 1.6) % 150), 262, 70, 10, 2, SNOW);
    },
    over: (ctx, t, a, v) => { ctx.globalAlpha = a; const j = Math.abs(Math.sin(t * 6)) * 5; van(ctx, 0, 236 - j, 1.42, 1, t * 11, LOOKS.edna); if (t > 3.6) for (let i = 0; i < 70; i++) { const x = (((rand(i) * 2400 - t * 330) % 2400) + 2400) % 2400 - 1200; if (Math.abs(x) < wide(v)) disc(ctx, x, -520 + ((rand(i + 50) * 800 + t * 190) % 800), 5 + rand(i) * 4, SNOW); } },
  },
  {
    // Nobody drinks here any more: nothing rises.
    id: 'sack', age: 25, dur: 8.6, caption: '祖母は、カナダから来たお金の封筒を\n一通もあけていなかった。', ...IN, line: (_, v) => flat(v, 208),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214, WALL, FLOOR, true); box(ctx, 270, -170, 130, 160, 0, SNOW); box(ctx, 280, -160, 110, 140, 0, '#a9b0d8'); box(ctx, 332, -160, 6, 140, 0, SNOW); poly(ctx, [[-430, -196], [-330, -196], [-300, 0], [-346, -20], [-390, 6], [-446, -14]], INK); disc(ctx, -380, -200, 9, SNOW); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const out = ramp(t, 2.2, 3.4); const x = lerp(-190, -40, out); const spill = clamp01((t - 3.8) / 3.4);
      box(ctx, -470, 60, 370, 36, 6, SNOW); box(ctx, -470, 86, 370, 16, 0, INK); box(ctx, -474, -40, 16, 262, 0, INK); box(ctx, -112, 20, 14, 202, 0, INK); box(ctx, -452, 34, 100, 34, 14, '#d6d6ea');
      ctx.save(); ctx.translate(x, 226); ctx.rotate(-0.5 * ramp(t, 3.5, 4)); poly(ctx, [[-60, 0], [52, 0], [60, -80], [40, -128], [-34, -128], [-66, -70]], '#d8cbb0'); box(ctx, -36, -92, 66, 36, 2, '#38457e'); ctx.restore();
      for (let i = 0; i < 34; i++) { const k = clamp01(spill * 1.7 - i * 0.024); if (k <= 0) continue; const e = 1 - (1 - k) ** 2; const q = lerp(x - 40, -160 + rand(i) * 470, e); const y = lerp(130, 256 - rand(i + 8) * 40 - Math.max(0, 5 - Math.abs(q - 60) / 36) * 13, e) - Math.sin(k * Math.PI) * 50; ctx.save(); ctx.translate(q, y); ctx.rotate((rand(i + 20) - 0.5) * 1.2 * e); box(ctx, -31, -18, 62, 36, 2, INK); box(ctx, -28, -15, 56, 30, 1, i % 4 ? SNOW : '#c5b8dc'); box(ctx, 12, -11, 10, 10, 0, '#38457e'); ctx.restore(); }
      person(ctx, { ...LOOKS.edna, x: 236, y: 250, h: 366, rise: 0.1, face: -1, near: t < 3.6 ? [lerp(36, 25, out), -24] : reach(t, 5.6, 6.2, [22, -24], [15, -58]), lean: 0.14, nod: lerp(0.26, 0.06, ramp(t, 5.6, 6.2)), smile: lerp(-0.3, 0.7, ramp(t, 6.6, 7.2)), hold: t > 5.7 ? () => box(ctx, 236 - 86, 26, 60, 38, 2, SNOW) : undefined, t });
      chair(ctx, 390, 236, 112, -1); box(ctx, 372, 104, 26, 20, 5, SNOW);
    },
  },
  {
    id: 'weeks', age: 33, dur: 8.6, caption: '海から帰らなかった息子の本。\n「もう二週間」', ...OUT, ground: '#5d5470', groundY: 200, line: (t, v) => [[-wide(v), 68], [-104, 68], ...rises(-104, 28, 120, t, 0.2, 14)],
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; hills(ctx, v, 204, SEA, 120, 8); box(ctx, -wide(v), 200, wide(v) * 2, 900, 0, '#5d5470'); box(ctx, -wide(v), -330, wide(v) - 20, 540, 0, SNOW); box(ctx, -wide(v), 150, wide(v) - 20, 34, 0, INK); box(ctx, -430, -250, 380, 320, 8, INK); box(ctx, -418, -238, 356, 296, 4, '#5a5f88'); for (const y of [-160, -70]) { box(ctx, -418, y, 356, 8, 0, INK); for (let i = 0; i < 12; i++) box(ctx, -412 + i * 29, y - 62 + rand(i + y) * 14, 23, 62 - rand(i + y) * 14, 1, [SNOW, MID, INK, '#c9c4d2'][(i * 7 + Math.abs(y)) % 4]!); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const HITS = [2.9, 3.9, 4.7, 5.3, 5.75, 6.1, 6.4, 6.65, 6.9, 7.1, 7.3, 7.5]; const n = HITS.filter((h) => t >= h).length; const last = HITS[n - 1] ?? -9; const next = HITS[n] ?? 99; const lift = Math.min(ramp(t, last + 0.05, last + 0.2), 1 - ramp(t, next - 0.12, next));
      behind(ctx, 66, { ...LOOKS.edna, x: -300, y: 0, h: 372, face: 1, near: [20, lerp(-46, -60, lift)], far: [16, -46], nod: 0.16, smile: 0, t }); box(ctx, -440, 58, 420, 20, 4, WOOD); cup(ctx, -104, 54, 1.4); box(ctx, -252, 48, 70, 9, 1, SNOW);
      const sad = ramp(t, 1, 7); person(ctx, { ...LOOKS.dorothy, hair: sad > 0.6 ? '#a8a29b' : '#6d655f', x: 120, y: 236, h: 362, face: -1, near: [11, -58], far: [14, -54], nod: 0.18, smile: -0.4, hold: () => { box(ctx, 52, -10, 56, 74, 3, INK); box(ctx, 57, -5, 46, 64, 2, '#38457e'); }, t });
      // The card, larger than life.
      box(ctx, 236, -330, 226, 330, 5, INK); box(ctx, 242, -324, 214, 318, 3, SNOW); for (let i = 0; i < 7; i++) box(ctx, 256, -270 + i * 38, 186, 3, 0, MID); HITS.forEach((h, i) => { if (t < h) return; const x = 272 + (i % 3) * 64; const y = -284 + Math.floor(i / 3) * 72; ctx.save(); ctx.translate(x + 12, y + 24); ctx.rotate((rand(i) - 0.5) * 0.35); const s = lerp(1.5, 1, ramp(t, h, h + 0.12)); ctx.scale(s, s); box(ctx, -26, -16, 52, 32, 4, '#38457e'); box(ctx, -19, -9, 38, 5, 0, SNOW); box(ctx, -19, 2, 26, 5, 0, SNOW); ctx.restore(); });
    },
  },
  {
    id: 'boat', age: 34, dur: 8.6, caption: '台所で、舟を作った人がいる。', ...OUT, ground: '#5d5470', groundY: 200, line: (t, v) => [[-wide(v), 200], [184, 200], ...rises(184, -330, 170, t, 0.3, 18)],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; hills(ctx, v, 204, '#6f79b6', 170, 11); box(ctx, -wide(v), 200, wide(v) * 2, 900, 0, '#5d5470'); box(ctx, 166, -334, 36, 90, 0, INK); poly(ctx, [[-330, -210], [-250, -300], [250, -300], [330, -210]], INK); box(ctx, -300, -214, 600, 420, 0, SNOW); box(ctx, -290, -206, 580, 412, 0, '#c9ae86'); box(ctx, -290, 120, 580, 86, 0, '#6b5a5c'); stove(ctx, 214, 170, 0.8);
      // The bow, seen from the front: it was built from the one book there is.
      const out = ramp(t, 5.2, 7.6); const s = lerp(1, 1.24, out); ctx.save(); ctx.translate(0, lerp(196, 244, out)); ctx.scale(s, s); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-186, -268); ctx.quadraticCurveTo(-150, -60, 0, 0); ctx.quadraticCurveTo(150, -60, 186, -268); ctx.lineTo(0, -236); ctx.fill(); for (let i = 0; i < 5; i++) { ctx.strokeStyle = SNOW; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-172 + i * 22, -226 + i * 38); ctx.quadraticCurveTo(-80 + i * 10, -120 + i * 24, 0, -170 + i * 36); ctx.quadraticCurveTo(80 - i * 10, -120 + i * 24, 172 - i * 22, -226 + i * 38); ctx.stroke(); } box(ctx, -8, -244, 16, 250, 0, SNOW); ctx.restore();
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const D = 72;
      // The wall, board by board; only the door shows how wide a door is.
      for (let i = 0; i < 10; i++) { const x = -290 + i * 58; const at = 3.3 + Math.abs(i - 4.5) * 0.16; const k = clamp01((t - at) / 0.8); if (k >= 1) continue; ctx.save(); ctx.translate(x + 29, 206 + k * k * 260); ctx.rotate(k * (i < 5 ? -0.5 : 0.5)); if (Math.abs(x + 29) < D) box(ctx, -29, -412, 58, 118, 0, SNOW); else box(ctx, -29, -412, 57, 412, 0, SNOW); box(ctx, 27, -412, 3, Math.abs(x + 29) < D ? 118 : 412, 0, INK); ctx.restore(); }
      if (t < 3.6) { ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.strokeRect(-61, -92, 122, 300); }
      const pull = ramp(t, 5, 5.5); const h = Math.sin(t * 5) * 0.03 * pull * (1 - ramp(t, 7.4, 7.8)); const out = ramp(t, 5.2, 7.6);
      for (const [q, i] of [[-1, 0], [-1, 1], [1, 2], [1, 3]] as const) { const w = trip(t, [2.6 + i * 0.1, 4.9], [q * (760 + (i % 2) * 96), q * (292 + (i % 2) * 96)], 372, 13.5); const x = w.x + q * out * 18; if (Math.abs(x) > v.hw + 40) continue; if (t > 4.9) rod(ctx, [q * lerp(120, 170, out), lerp(60, 80, out)], [x - q * 40, 60], 6, SNOW); person(ctx, { ...extra(i * 3 + 12), cut: 'trousers', x, walk: w.walk, going: w.going, y: 238 + (i % 2) * 14, h: 372, face: q > 0 ? -1 : 1, near: [14, -46], far: [18, -47], lean: -0.22 * pull + h, nod: 0.05, t }); }
      person(ctx, { ...LOOKS.silas, x: 0, y: 250, h: 366, face: t < 2.4 ? -1 : 1, near: t < 3 ? [15, -56] : reach(t, 3, 3.5, [15, -56], [8, -92]), far: t < 3 ? [12, -52] : [12, -90], nod: t < 3 ? 0.25 : -0.12, smile: -0.4, sing: talk(t, 3.4, 4.6), hold: t < 3.2 ? () => { box(ctx, (t < 2.4 ? -1 : 1) * 56 - 30, 12, 60, 44, 2, YELLOW); } : undefined, t });
    },
  },
  {
    id: 'last', age: 44, dur: 8.8, caption: '鱈の漁が止まる夜。\n十一匹。', ...OUT, sky: NIGHT, ground: '#1b2348', line: (_, v) => flat(v, 150),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, v.hh + 580, 0, NIGHT); stars(ctx, v, 40); moon(ctx, -250, -270, 40); poly(ctx, [[180, 200], [240, 96], [wide(v), 60], [wide(v), 200]], INK); box(ctx, 150, 120, 230, 9, 0, INK); van(ctx, 352, 112, 0.42, -1, 0); ctx.save(); ctx.globalAlpha = a * 0.5; poly(ctx, [[268, 92], [-90, 120 + Math.sin(t) * 6], [-90, 230], [268, 104]], '#8f97cc'); ctx.restore(); for (const q of [0, 14]) disc(ctx, 272, 88 + q, 9, '#fff3c4'); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; person(ctx, { ...LOOKS.mid, x: 206, y: 122, h: 132, face: -1, near: [18, -74 - Math.sin(t * 3) * 5], smile: 0.2, t }); sea(ctx, v, 162, t, { a: 4, colour: '#1b2348' });
      const p = (t % 2.1) / 2.1; const pull = p < 0.45 ? ramp(p, 0, 0.45) : 1 - ramp(p, 0.45, 1); const x = -230 + t * 9; const lift = p > 0.45 ? -26 * Math.sin(((p - 0.45) / 0.55) * Math.PI) : 14;
      ctx.save(); ctx.translate(x, 236); ctx.rotate(Math.sin(t * 1.2) * 0.02);
      boat(ctx, 0, 0, 1.5, 1, () => { person(ctx, { ...LOOKS.fatherOld, x: -30, y: -8, h: 312, sit: true, face: -1, near: [lerp(26, 10, pull), -36], far: [lerp(24, 9, pull), -34], lean: lerp(0.28, -0.12, pull), nod: 0.05, smile: -0.1, t }); person(ctx, { ...LOOKS.grandson, x: 116, y: -10, h: 296, sit: true, face: -1, near: [14, -66], nod: 0.05, hold: () => lantern(ctx, 72, -170, 1.1), t }); }, INK);
      for (let i = 0; i < 11; i++) { const q = -126 + i * 17; ctx.save(); ctx.translate(q, -58 - (i % 2) * 8); ctx.rotate(-0.5 + rand(i) * 0.5); ctx.fillStyle = SNOW; ctx.beginPath(); ctx.ellipse(0, 0, 21, 7, 0, 0, 7); ctx.fill(); poly(ctx, [[17, 0], [31, -9], [31, 9]], SNOW); disc(ctx, -14, -1, 2, INK); ctx.restore(); }
      const hand = -30 - lerp(26, 10, pull) * 3.12; rod(ctx, [hand + 6, -124], [hand - 80 - (1 - pull) * 60, 22 + lift], 9, WOOD); ctx.restore();
    },
  },
  {
    id: 'books', age: 50, dur: 8.8, caption: '', silent: 'しまった学校の本を二階に入れると、天井がさがる。支えの柱に、冷蔵庫の戸がぶつかる', ...IN, line: (t) => [[-1400, 214], [-420, 214], ...rises(...spout(-352, 214, 1), 96, t, 0.1, 10)],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; room(ctx, v, 214); const trips = clamp01((t - 1.2) / 3.2); const sag = 46 * ramp(t, 1.8, 4.8) - 12 * ramp(t, 5, 5.5); box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, v.hh + 420 - 170, 0, '#c9c4d2');
      for (let i = 0; i < 13; i++) { const x = -420 + i * 70; const dip = sag * (1 - (x / 520) ** 2); const n = Math.floor(clamp01(trips * 7 - (i * 5) % 7) * (9 + rand(i) * 7)); pile(ctx, x, -170 + dip, n, i * 11); }
      ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-wide(v), -172); ctx.lineTo(-520, -172); ctx.quadraticCurveTo(0, -172 + sag * 2, 520, -172); ctx.lineTo(wide(v), -172); ctx.lineTo(wide(v), -144); ctx.lineTo(520, -144); ctx.quadraticCurveTo(0, -144 + sag * 2, -520, -144); ctx.lineTo(-wide(v), -144); ctx.fill();
      stove(ctx, -352, 214, 1);
      const open = lerp(0, 0.34, ramp(t, 6.4, 6.8)); box(ctx, 256, -92, 160, 306, 10, SNOW); box(ctx, 266, -82, 140, 286, 6, '#c9d2ee'); for (const y of [-10, 60, 130]) box(ctx, 266, y, 140, 5, 0, INK); butter(ctx, 366, -10, 0.9); for (const q of [300, 332]) box(ctx, q, 22, 20, 38, 5, MID); const w = lerp(160, 60, open * 2); poly(ctx, [[416, -92], [416 - w, -92 - 40 * open], [416 - w, 214 + 40 * open], [416, 214]], SNOW); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(416, -92); ctx.lineTo(416 - w, -92 - 40 * open); ctx.lineTo(416 - w, 214 + 40 * open); ctx.lineTo(416, 214); ctx.closePath(); ctx.stroke();
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const k = ramp(t, 4.6, 5.2); const sag = 46 * ramp(t, 1.8, 4.8) - 12 * ramp(t, 5, 5.5); const bump = t > 6.7 && t < 7.1 ? Math.sin((t - 6.7) * 40) * 5 : 0; ctx.save(); ctx.translate(196 + bump, 220); ctx.rotate(0.7 * (1 - k)); if (t > 3.6) { box(ctx, -16, -364 + sag, 32, 364 - sag, 0, INK); box(ctx, -11, -364 + sag, 22, 364 - sag, 0, SNOW); }; ctx.restore();
      person(ctx, { ...LOOKS.renLate, hair: '#7d7570', look: { ...LOOKS.ren.look, lines: 0.5 }, x: lerp(40, 96, k), y: 230, h: 376, face: 1, near: t > 3.6 ? [lerp(16, 24, k), lerp(-52, -60, k)] : [8, -40], far: t > 3.6 ? [18, -66] : [8, -40], lean: 0.1 * k, nod: t < 3.6 ? -0.28 : -0.05, smile: t > 6.9 ? -1 : 0, t });
      const c = trip(t, [1.4, 3.2], [-520, -170], 352, 13.5); const load = t < 3.3; person(ctx, { ...LOOKS.mid, x: c.x, walk: c.walk, going: c.going, y: 240, h: 352, face: 1, near: load ? [17, -46] : [8, -40], far: load ? [16, -42] : [8, -40], nod: load ? 0 : -0.26, smile: 0.4, sing: during(t, 6.9, 7.9, 0.2) * 0.5, hold: load ? () => pile(ctx, c.x + 72, 92, 5, 77, 74) : undefined, t });
    },
  },
  {
    id: 'stuck', age: 60, dur: 9.2, caption: '「どっちが動いてる?」', sky: WALL, ground: FLOOR, groundY: 214, ink: SNOW, width: 11, line: (t, v) => [[-wide(v), 214], [-420, 214], ...rises(...spout(-352, 214, 1.1), 170, t, 0.2, 16)],
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; cutaway(ctx, v, 214, 58, { sky: '#727bb0' }); stove(ctx, -352, 214, 1.1); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const pop = ramp(t, 6.6, 6.95); const tug = t > 5 && t < 6.6 ? Math.sin(t * 9) * 5 : 0; const mx = lerp(44, -76, pop) + tug * 0.4; const cry = t < 6.6;
      ctx.save(); ctx.translate(mx, 214 - Math.sin(pop * Math.PI) * 40); person(ctx, { ...LOOKS.marie5, turn: 0.55, x: 0, y: 0, h: 176, face: -1, near: cry ? [20, -72 + Math.sin(t * 6) * 6] : [10, -84], far: cry ? [16, -56] : [-8, -84], sing: cry ? 0.35 + 0.3 * Math.abs(Math.sin(t * 5)) : 0.2, smile: cry ? -1 : 1, t }); ctx.restore();
      // One pound of it, on both sides.
      const k = ramp(t, 3.4, 4.6); for (let i = 0; i < 7; i++) if (k > i / 7) { const y = 62 + i * 21 + rand(i + 6) * 12; const w = 6 + rand(i + 4) * 9; poly(ctx, [[2, y - w * 1.6], [2 + w, y - w * 0.4], [2 + w * 0.7, y + w], [2, y + w * 1.7]], YELLOW); poly(ctx, [[78, y - w], [78 - w * 0.9, y + 2], [78 - w * 0.6, y + w * 1.2], [78, y + w * 2]], YELLOW); } if (t > 2.6 && t < 5.2) butter(ctx, lerp(-60, -30, k), lerp(90, 160, k), 0.9);
      person(ctx, { ...LOOKS.winceOld, x: lerp(-128, -190, pop), y: 232, h: 372, rise: lerp(0.3, 0.02, pop), face: 1, near: t < 5 ? [lerp(20, 27, k), lerp(-36, -24, k)] : [lerp(37, 16, pop), -30], far: t < 5 ? [16, -30] : [lerp(36, 14, pop), -26], lean: lerp(0.12, -0.25, ramp(t, 5, 5.5)), smile: pop, t });
      person(ctx, { ...LOOKS.mid, hair: '#b5aca4', x: -300, y: 246, h: 352, rise: 0.4, face: 1, near: [13, -40], far: [10, -36], lean: 0.12, nod: 0.02, sing: talk(t, 1.6, 3), smile: 0.7, t });
    },
  },
  {
    id: 'far', age: 61, dur: 9, caption: '道が流れた。\n本の続きを、向こう岸へ読む。', ...OUT, ground: '#5d5470', groundY: 170, line: (t, v) => [[wide(v), 96], [472, 96], ...rises(472, 30, 230, t, -0.25, 16)],
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; hills(ctx, v, 174, '#6f79b6', 150, 13); poly(ctx, [[300, 176], [390, 112], [430, 98], [560, 104], [wide(v), 70], [wide(v), 176]], '#4a5590'); hut(ctx, 455, 104, 0.5, SNOW); sea(ctx, v, 232, t, { a: 12, colour: SEA, drift: t * 240 }); poly(ctx, [[-wide(v), 1300], [-wide(v), 168], [-70, 168], [-96, 214], [-60, 250], [-110, 330], [-120, 1300]], INK); poly(ctx, [[wide(v), 1300], [wide(v), 168], [228, 168], [250, 206], [218, 250], [268, 330], [270, 1300]], INK); box(ctx, -wide(v), 164, wide(v) - 72, 10, 0, SNOW); box(ctx, 230, 164, wide(v), 10, 0, SNOW); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; van(ctx, -520, 170, 0.98, 1, 0); const read = t > 2.4 && t < 6.2; const p = (t * 1.5) % 1;
      rod(ctx, [-236, 170], [-236, -30], 9, SNOW); const oct = Array.from({ length: 8 }, (_, i) => [-236 + Math.cos(((i + 0.5) * Math.PI) / 4) * 48, -74 + Math.sin(((i + 0.5) * Math.PI) / 4) * 48] as const); poly(ctx, oct, INK); poly(ctx, oct.map(([x, y]) => [-236 + (x + 236) * 0.84, -74 + (y + 74) * 0.84] as const), '#38457e'); box(ctx, -262, -80, 52, 13, 2, SNOW);
      person(ctx, { ...LOOKS.late, x: -318, y: 172, h: 318, face: 1, near: [8, -42], smile: 0.5, nod: 0, t });
      person(ctx, { ...LOOKS.declan, robe: '#e9b35c', x: -150, y: 172, h: 338, face: 1, near: [14, -82], far: [14, -54], nod: lerp(0.08, -0.04, ramp(t, 6.2, 6.6)), sing: read ? 0.3 + 0.3 * Math.abs(Math.sin(t * 7)) : 0, t }); poly(ctx, [[-110, -112], [-110, -98], [-36, -72], [-36, -140]], SNOW); poly(ctx, [[-36, -72], [-36, -140], [-24, -140], [-24, -72]], INK); box(ctx, -120, -32, 48, 9, 1, SNOW); if (read) for (const q of [0, 0.5]) noise(ctx, -30, -106, 0.06, (p + q) % 1, SNOW, 3, 0.26, 40 + ((p + q) % 1) * 60);
      const stop = ramp(t, 5.9, 6.3); chair(ctx, 352, 170, 86, -1); person(ctx, { ...LOOKS.dorothyOld, x: 350, y: 88, h: 316, sit: true, chair: 26, face: -1, near: [lerp(15, 21, stop), lerp(-34, -82, stop)], far: [15, -28], nod: 0.02, shut: read && t > 4 && t < 5.4 ? 1 : 0, smile: lerp(0.1, 0.6, stop), t }); box(ctx, 286, -10, 42, 10, 1, SNOW); box(ctx, 286, -2, 42, 6, 1, INK);
    },
  },
  {
    id: 'back', age: 69, dur: 8.6, caption: '三十六年と七か月。', ...OUT, ground: '#5d5470', groundY: 200, line: (t, v) => [[-wide(v), 68], [-104, 68], ...rises(-104, 28, 120, t, 0.2, 14)],
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; hills(ctx, v, 204, SEA, 120, 8); box(ctx, -wide(v), 200, wide(v) * 2, 900, 0, '#5d5470'); box(ctx, -wide(v), -330, wide(v) - 20, 540, 0, SNOW); box(ctx, -wide(v), 150, wide(v) - 20, 34, 0, INK); box(ctx, -430, -250, 380, 320, 8, INK); box(ctx, -418, -238, 356, 296, 4, '#5a5f88'); for (const y of [-160, -70]) { box(ctx, -418, y, 356, 8, 0, INK); for (let i = 0; i < 12; i++) box(ctx, -412 + i * 29, y - 62 + rand(i + y) * 14, 23, 62 - rand(i + y) * 14, 1, [SNOW, MID, INK, '#c9c4d2'][(i * 7 + Math.abs(y)) % 4]!); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const k = ramp(t, 2.2, 3); const take = ramp(t, 3.1, 3.7); const away = trip(t, [5.8, 8.6], [110, 300], 356); const book = (x: number, y: number) => { box(ctx, x - 28, y - 37, 56, 74, 3, INK); box(ctx, x - 23, y - 32, 46, 64, 2, '#38457e'); };
      behind(ctx, 66, { ...LOOKS.late, x: -290, y: 0, h: 372, face: 1, near: [lerp(16, lerp(27, 13, take), k), lerp(-46, lerp(-60, -58, take), k)], far: [14, -46], nod: 0.06, smile: 0.4, hold: take > 0.02 ? () => book(lerp(-176, -230, take), lerp(-10, 14, take)) : undefined, t }); box(ctx, -440, 58, 420, 20, 4, WOOD); cup(ctx, -104, 54, 1.4);
      const go = t > 5.7; person(ctx, { ...LOOKS.abe, x: away.x + 190, walk: away.walk, going: away.going, y: 230, h: 366, face: go ? -1 : -1, near: go ? [15, -72 + Math.sin(t * 6) * 9] : [8, -42], nod: 0, sing: talk(t, 5.9, 7.2, 6), smile: 0.4, t });
      person(ctx, { ...LOOKS.dorothyOld, x: away.x, walk: away.walk, going: away.going, y: 238, h: 356, face: go ? 1 : -1, near: go ? [14, -66 + Math.sin(t * 6 + 2) * 9] : [lerp(11, lerp(34, 9, take), k), lerp(-56, lerp(-68, -42, take), k)], nod: 0.04, sing: talk(t, 6.8, 8, 7), smile: 0.6, hold: take <= 0.02 ? () => book(lerp(64, -14, k), lerp(26, -6, k)) : undefined, t });
    },
  },
  {
    id: 'moss', age: 87, dur: 9, caption: '「わたしは裏からでいいからね」', ...IN, line: (t) => [[-1400, 214], [-420, 214], ...rises(...spout(-352, 214, 1.1), 170, t, 0.2, 16)],
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214, WALL, FLOOR, true); stove(ctx, -352, 214, 1.1); frontDoor(ctx, DOOR, 214, 1, 1); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; chair(ctx, -210, 226, 112, -1); person(ctx, { ...LOOKS.renLate, head: 'grey', look: { ...LOOKS.ren.look, lines: 1 }, x: -212, y: 118, h: 368, sit: true, chair: 29, face: -1, near: [18, -24], nod: lerp(0.05, -0.16, ramp(t, 6.4, 6.8)), smile: -0.3, t });
      // Her bed stands before the door now.
      box(ctx, -110, 148, 210, 62, 10, SNOW); box(ctx, -114, 196, 218, 20, 0, INK); person(ctx, { ...LOOKS.old, x: 6, y: 152, h: 350, sit: true, face: 1, near: [21, -40], far: [19, -36], nod: 0.06, sing: talk(t, 5.9, 6.9, 5), smile: 0.6, t }); box(ctx, -108, 128, 200, 46, 16, '#38457e'); for (const q of [-70, -20, 30]) box(ctx, q, 128, 14, 46, 0, YELLOW);
      const grab = ramp(t, 3.2, 3.8) * (1 - ramp(t, 4.6, 5)); ctx.save(); ctx.translate(112, 84); ctx.scale(0.86, 0.86); disc(ctx, 0, -44, 27, LOOKS.edna.skin); disc(ctx, -8, -58, 18, '#7a5a40'); box(ctx, -30, -24, 58, 82, 26, INK); box(ctx, -26, -20, 50, 74, 23, '#c5b8dc'); rod(ctx, [14, -4], [lerp(38, 72, grab), lerp(0, -26, grab)], 15, LOOKS.edna.skin); disc(ctx, 15, -44, 3.4, INK); disc(ctx, 0, -44, 3.4, INK); if (t > 3.9) for (const q of [0, 9, -8]) disc(ctx, lerp(42, 76, grab) + q, lerp(0, -28, grab) + Math.abs(q) * 0.5, 9, '#c5cfa8'); ctx.restore();
    },
  },
  {
    id: 'turn', age: 88, dur: 10, caption: '「こんどは、岩の番だ」', sky: '#5a6288', ground: FLOOR, groundY: 214, ink: SNOW, width: 11, line: (t, v) => [[-wide(v), 214], [-420, 214], ...rises(...spout(-352, 214, 1.1), 170, t, 0.2, 16)],
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; cutaway(ctx, v, 214, lerp(150, 290, clamp01((t - 1.6) / 7.4)), { wall: '#6d76a0', sky: NIGHT, night: true, first: 58 }); stove(ctx, -352, 214, 1.1); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const gap = 14 + lerp(150, 290, clamp01((t - 1.6) / 7.4)); for (const [x, y] of [[-60, -150], [96, -262], [210, -262]] as const) { if (x < 0) continue; rod(ctx, [x, -300], [x, y], 4, SNOW); lantern(ctx, x, y + 40, 1.1); }
      const beat = 1.1; [0, 1].forEach((i) => { const up = hammering(t, beat, i * 0.55); const x = gap - 66 - i * 118; if (i && gap < 236) return; const hand = [lerp(20, 4, up), lerp(-52, -104, up)] as const; const h = 356; person(ctx, { ...(i ? LOOKS.grandson : LOOKS.declan), ...(i ? { robe: '#b9a6d4', hair: '#8d8580' } : {}), x, y: 222 + i * 16, h, face: 1, near: hand, far: [hand[0] - 3, hand[1] + 6], lean: lerp(0.18, -0.08, up), nod: 0.05, hold: () => { const [hx, hy] = [x + hand[0] * h / 100, 222 + i * 16 + hand[1] * h / 100]; const a2 = lerp(0.15, -2.2, up); const e = [hx + Math.cos(a2) * 78, hy + Math.sin(a2) * 78] as const; rod(ctx, [hx, hy], e, 10, WOOD); ctx.save(); ctx.translate(e[0], e[1]); ctx.rotate(a2); box(ctx, -14, -26, 28, 52, 4, SNOW); ctx.restore(); }, t }); const since = ((t - i * 0.55) / beat - 0.74) % 1; const f = since < 0 ? since + 1 : since; for (let q = 0; q < 4; q++) { if (f > 0.5) continue; const k = f * 2; disc(ctx, gap - 6 - k * (30 + q * 22), 40 + i * 30 - k * 60 * (1 - k) * 4 * rand(q) + k * k * 150, 8 - q, '#c9c4d2'); } });
      for (let i = 0; i < 26 * ramp(t, 1, 9); i++) { const w = 18 + rand(i) * 20; box(ctx, lerp(40, gap - 20, rand(i + 5)) - w / 2, 214 - rand(i + 9) * 14 - 10, w, 16, 3, i % 2 ? '#8f8bb0' : '#c9c4d2'); }
      chair(ctx, -120, 232, 112, 1); person(ctx, { ...LOOKS.renLate, head: 'grey', look: { ...LOOKS.ren.look, lines: 1 }, x: -122, y: 124, h: 372, sit: true, chair: 29, face: 1, near: [20, -44 + Math.sin(t * 1.4) * 3], nod: 0, sing: talk(t, 1.6, 3), smile: -0.2, hold: () => rod(ctx, [-60, -42 + Math.sin(t * 1.4) * 11], [36, -62 + Math.sin(t * 1.4) * 34], 9, WOOD), t });
      if (v.hw > 0) person(ctx, { ...LOOKS.marie, x: -262, y: 246, h: 356, face: 1, baby: 'arms', near: [15, -52], far: [12, -50], nod: 0.1, smile: 0.5, t });
    },
  },
  {
    id: 'out', age: 88, dur: 13, caption: '', silent: '六十六年と七か月まえ、結婚した日にしめた戸が、あく', sky: SKY, ground: '#5d5470', groundY: 206, ink: SNOW, width: 9, enter: [0, 0], line: (_, v) => flat(v, 210),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; if (t > THROUGH) { cutaway(ctx, v, 214, 290, { first: 58 }); stove(ctx, -352, 214, 1.1); for (let i = 0; i < 26; i++) { const w = 18 + rand(i) * 20; box(ctx, lerp(40, 284, rand(i + 5)) - w / 2, 214 - rand(i + 9) * 14 - 10, w, 16, 3, i % 2 ? '#8f8bb0' : ROCK); } return; }
      box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, v.hh + 630, 0, MID); for (let i = 0; i < 26; i++) box(ctx, -wide(v), 180 - i * 42, wide(v) * 2, 5, 0, INK); box(ctx, -wide(v), 206, wide(v) * 2, 1200, 0, '#5d5470'); box(ctx, -132, -262, 264, 470, 0, SNOW); box(ctx, -106, -238, 212, 446, 0, '#ffe3a6');
      const open = ramp(t, 2.6, 4);
      const w = lerp(212, 26, open); poly(ctx, [[-106, -238], [-106 + w, -238 + 20 * open], [-106 + w, 208 - 14 * open], [-106, 208]], '#4b4780'); if (open < 0.6) { box(ctx, -106 + w * 0.16, -204, w * 0.68, 150, 0, '#8f97cc'); box(ctx, -106 + w * 0.16, -22, w * 0.68, 196, 0, '#8f97cc'); } disc(ctx, -106 + w * 0.9, 0, 9, SNOW);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; if (t > THROUGH) {
        // The same cut from the side as in `stuck` and `turn`: now she goes through. One of them walks ahead in a black coat.
        const k = trip(t, [6.8, 12.4], [-300, -62], 372, 13.5); const y = 66 + Math.sin(k.walk * 2) * 2 * k.going; const four = [-168, -62, 62, 168] as const;
        four.forEach((q, i) => { if (k.x + q > 270) return; person(ctx, { ...[LOOKS.grandson, extra(41), LOOKS.declan, extra(28)][i]!, cut: 'trousers', ...(i === 0 ? { hair: '#8d8580' } : {}), x: k.x + q, y: 226, walk: k.walk + i * 0.4, going: k.going, h: 372, face: 1, near: [12, -44], far: [13, -44], nod: 0.14, smile: -0.2, t }); });
        const [x0, x1] = [k.x - 214, k.x + 214]; poly(ctx, [[x0, y], [x0 + 60, y - 34], [x1 - 26, y - 34], [x1, y], [x1 - 22, y + 62], [x0 + 36, y + 62]], INK); poly(ctx, [[x0 + 14, y + 1], [x0 + 65, y - 27], [x1 - 30, y - 27], [x1 - 11, y + 1]], SNOW); poly(ctx, [[x0 + 13, y + 9], [x1 - 11, y + 9], [x1 - 27, y + 55], [x0 + 41, y + 55]], '#c9ae86'); poly(ctx, [[k.x - 90, y - 38], [k.x + 60, y - 38], [k.x + 66, y + 40], [k.x - 96, y + 40]], YELLOW); for (const q of [-60, -10, 40]) box(ctx, k.x + q - 8, y - 38, 10, 78, 0, SEA); rod(ctx, [x0 + 40, y + 30], [k.x - 104, y + 30], 6, INK); rod(ctx, [k.x + 74, y + 30], [x1 - 34, y + 30], 6, INK);
        const w = trip(t, [6.4, 11.6], [30, 236], 380, 13.5); person(ctx, { ...LOOKS.renCoat, x: w.x, walk: w.walk, going: w.going, y: 236, h: 380, face: 1, near: [6, -40], lean: 0.08, nod: 0.1, t }); return;
      }
      for (let i = 0; i < 30; i++) { const x = -480 + i * 34; if (Math.abs(x) < 120) continue; box(ctx, x, 232 + rand(i) * 30, 18 + rand(i + 4) * 26, 15, 3, i % 2 ? '#c9c4d2' : ROCK); }
      person(ctx, { ...LOOKS.renCoat, x: -226, y: 244, h: 384, face: 1, near: t < 2.4 ? [7, -56 + Math.sin(t * 5) * 1.5] : [6, -40], lean: 0.07, nod: lerp(0.16, 0, ramp(t, 2.2, 2.8)), smile: ramp(t, 4, 5) * 0.4 - 0.1, t }); person(ctx, { ...LOOKS.marie, x: 256, y: 246, h: 352, face: -1, near: [9, -52], far: [11, -50], nod: 0.18, t }); person(ctx, { ...LOOKS.dorothyOld, x: 366, y: 250, h: 330, face: -1, near: [9, -50], nod: 0.14, t });
    },
  },
  {
    id: 'end', dur: 9.6, caption: '', ...DAY, line: (t, v) => smoke(v, 118, chimney(HERE.x, HERE.y, HERE.s), 330, t, 0.3),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; hills(ctx, v, 170, SEA, 150, 2); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; poly(ctx, [[-90, 400], [-60, 176], [0, 128], [306, 128], [316, 60], [318, -170], [350, -210], [400, -300], [wide(v), -340], [wide(v), 400]], ROCK); for (let i = 0; i < 22; i++) { const x = 350 + rand(i) * 620; const y = -250 + rand(i + 4) * 330; poly(ctx, [[x, y], [x + 60, y - 26], [x + 54, y - 17], [x + 8, y + 7]], '#8f8bb0'); } for (let i = 0; i < 9; i++) box(ctx, 250 + rand(i) * 60, 118 - rand(i + 3) * 10, 16, 12, 2, i % 2 ? SNOW : '#8f8bb0'); box(ctx, 306, -112, 13, 240, 0, SNOW); house(ctx, HERE.x, HERE.y, HERE.s, { ajar: true });
      sea(ctx, v, 196, t, { a: 7 }); const far = t * 13; for (let i = 6; i >= 0; i--) { const x = -10 - i * 68 - far; const y = 214 + ((i * 37) % 60) * 0.5 + crest(x, t, 5); const s = i === 3 ? 0.62 : 0.42 + ((i * 37) % 60) * 0.002; boat(ctx, x, y, s, -1, () => { for (const z of i === 3 ? [46, -60] : [0]) person(ctx, { ...(i === 3 && z < 0 ? LOOKS.renCoat : extra(i * 2 + z + 50)), x: x + z * s * 1.4, y: y - 6, h: 300 * s, sit: true, face: -1, near: [14, -26], t }); }); if (i === 3) { box(ctx, x - 50 * s, y - 74 * s, 120 * s, 36 * s, 3, INK); box(ctx, x - 44 * s, y - 68 * s, 108 * s, 26 * s, 2, YELLOW); } }
    },
  },
];

/**
 * Three notes go up wherever the line does (`UP`); they are missing in `sack` and in `last`. The tune is a slow one for towing something heavy,
 * four strokes to a bar, and in `cloth` the same tune is danced. In `turn` the hammers take it over.
 */
const D = 146.83;
const hz = (semis: number) => D * 2 ** (semis / 12);
const TUNE = [[0, 0], [1, 7], [1.5, 9], [2, 10], [3, 9], [4, 7], [5, 5], [5.5, 3], [6, 5], [8, 0], [9, 3], [9.5, 5], [10, 7], [11, 5], [12, 3], [13, 2], [14, 0]] as const;
const UP = [[0, 12], [0.34, 19], [0.68, 24]] as const;
function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const at = (id: string) => starts[shots.findIndex((s) => s.id === id)]!;
  const notes: Note[] = [];
  const sing = (id: string, s: number, tune: readonly (readonly [number, number])[], beat = 1, gain = 0.1, len = 1, kind: Note['kind'] = 'pluck') => tune.forEach(([d, n]) => notes.push({ at: at(id) + s + d * beat, kind, hz: hz(n), len, gain }));
  const hum = (id: string, tune: readonly (readonly [number, number, number])[], gain = 0.05) => tune.forEach(([s, n, len]) => notes.push({ at: at(id) + s, kind: 'hum', hz: hz(n), len, gain }));
  const hit = (id: string, times: readonly number[], f = 160, gain = 0.12) => times.forEach((s) => notes.push({ at: at(id) + s, kind: 'knock', hz: f, len: 0.09, gain }));
  const pot = (id: string, times: readonly number[]) => times.forEach((s) => notes.push({ at: at(id) + s, kind: 'bell', hz: 740, len: 0.35, gain: 0.07 }));
  for (const id of ['title', 'born', 'vote', 'rock', 'wedding', 'van', 'weeks', 'boat', 'stuck', 'far', 'back', 'moss', 'end']) sing(id, 1.3, UP, 1, 0.055, 1.6, 'bell');
  hum('title', [[1, 0, 2.4], [3.6, 7, 2]]); hum('born', [[1.8, 0, 2], [4, -2, 1.6], [6, -5, 2]]); sing('born', 5.2, [[0, 12], [0.3, 7]], 1, 0.1);
  sing('cloth', 0.9, TUNE.map(([d, n]) => [d, n + 12] as const), 0.22, 0.11, 0.35); hit('cloth', Array.from({ length: 8 }, (_, i) => 0.9 + i * 0.44), 110, 0.13); sing('cloth', 5.1, [[0, 19], [0.25, 24]], 1, 0.11); sing('cloth', 7, UP, 0.5, 0.1);
  pot('fog', Array.from({ length: 8 }, (_, i) => 0.62 * (i + 1) - 0.31 + 0.1)); hum('fog', [[0.6, -12, 4]], 0.06); sing('fog', 6.4, [[0, 7], [0.3, 5], [0.6, 3]], 1, 0.1);
  hum('vote', [[1.6, 0, 1.6], [2.4, 7, 1.6], [3.2, 10, 1.4]]); sing('vote', 5.6, [[0, 0]], 1, 0.15);
  for (let b = 0; b < 17; b++) if (TUNE[b]) notes.push({ at: at('tow') + 0.8 + TUNE[b]![0] * 0.62, kind: 'pluck', hz: hz(TUNE[b]![1] + 12), len: 1.1, gain: 0.1 }); hum('tow', [[0.8, 0, 2.4], [3.3, 0, 2.4], [5.8, -2, 2.4], [8.2, 0, 2.6]], 0.075); hit('tow', [0.8, 3.28, 5.76, 8.24], 70, 0.15);
  hit('rock', [3.75], 80, 0.26); sing('rock', 6.6, [[0, 12], [0.2, 19]], 1, 0.11); hit('wedding', [3.1, 5.25], 80, 0.24); sing('wedding', 6.2, TUNE.slice(0, 7).map(([d, n]) => [d, n + 12] as const), 0.25, 0.1, 0.5);
  sing('van', 0.8, TUNE.slice(0, 16).map(([d, n]) => [d, n + 12] as const), 0.42, 0.085, 0.6); hum('van', [[0.6, -12, 6]], 0.05); hum('sack', [[1.6, -5, 2.4], [5, -7, 2]], 0.04); for (let i = 0; i < 9; i++) notes.push({ at: at('sack') + 3.9 + i * 0.28, kind: 'cut', hz: 1500 + rand(i) * 500, len: 0.05, gain: 0.03 });
  hit('weeks', [2.9, 3.9, 4.7, 5.3, 5.75, 6.1, 6.4, 6.65, 6.9, 7.1, 7.3, 7.5], 130, 0.13); hum('weeks', [[1.4, 0, 2.4], [4.4, -2, 2], [7.2, -5, 1.4]], 0.05); hit('boat', [3.4, 3.55, 3.75, 3.9, 4.1], 100, 0.13); sing('boat', 5.2, TUNE.slice(0, 6).map(([d, n]) => [d, n + 12] as const), 0.45, 0.1); hum('boat', [[5.2, 0, 2.6]], 0.06);
  hum('last', [[1.2, -12, 3], [4.6, -5, 1.6], [6.4, -12, 2]], 0.07); sing('last', 7.6, [[0, 7], [0.5, 3]], 1, 0.06); hum('books', [[1.4, 0, 1], [2.4, -1, 1], [3.4, -2, 1], [4.4, -4, 1]], 0.06); hit('books', [5.15, 6.75], 120, 0.2);
  sing('stuck', 4.9, [[0, 12], [0.3, 12], [0.6, 13], [0.9, 13], [1.2, 14]], 1, 0.09, 0.4); sing('stuck', 6.75, [[0, 24], [0.12, 19]], 1, 0.13); for (let i = 0; i < 10; i++) sing('far', 2.4 + i * 0.37, [[0, [7, 9, 7, 5, 7, 10, 9, 7, 5, 9][i]! + 12]], 1, 0.06, 0.3); hum('far', [[0.8, -12, 5]], 0.06);
  sing('back', 3.3, [[0, 0], [0.4, 7], [0.8, 12]], 1, 0.11, 1.4); sing('back', 6, TUNE.slice(1, 7).map(([d, n]) => [d, n + 12] as const), 0.25, 0.07, 0.4); hum('moss', [[1.4, 0, 2.4], [5.6, 7, 1.4], [7, 5, 1.6]], 0.045);
  hit('turn', Array.from({ length: 15 }, (_, i) => 1 + i * 0.55), 210, 0.15); for (const [d, n] of TUNE) sing('turn', 1 + d * 0.55, [[0, n]], 1, 0.09, 0.9);
  hit('out', [2.7, 4], 90, 0.14); hum('out', [[4.2, 0, 2.4], [6.8, 7, 2.4], [9.2, 12, 2.6]], 0.055); hit('out', Array.from({ length: 9 }, (_, i) => 7 + i * 0.6), 90, 0.05); hum('end', [[0.8, 0, 3], [3.6, 5, 2], [5.6, 0, 3]], 0.06); for (const [d, n] of TUNE.slice(9)) sing('end', 1.6 + (d - 8) * 0.8, [[0, n + 12]], 1, 0.08, 1.4);
  return notes.toSorted((x, y) => x.at - y.at);
}

/** Everything happens between the two sides of a phone held upright; a wide screen may come nearer, so that nobody is small in an empty room. */
const NEARER: Readonly<Record<string, number>> = { tow: 1.16, title: 1.2, end: 1.2, books: 1.18 };
const nearer = (all: readonly Shot[]): readonly Shot[] => all.map((s) => ({ ...s, cam: (t, v) => { const c = s.cam?.(t, v) ?? { x: 0, y: 0, zoom: 1.03 }; if (v.hw < v.hh * 1.3) return c; return { x: c.x, y: c.y + 8, zoom: Math.min(Math.max(c.zoom, 2), c.zoom * (NEARER[s.id] ?? 1.32)) }; } }));

export const edna: Film = {
  slug: 'edna-piercey', title: 'エドナの88年', pitch: '家ごと海をわたって、後ろむきに着いた人の一生。言葉はほとんど出ません。煙と湯気を見ていてください。', born: 1949,
  shots: withFaces(nearer(withMoves(shots, EDNA_MOVES, EDNA_ENTER)), EDNA_FACES), notes: score(),
  air: { title: { sea: 0.4 }, fog: { sea: 0.4 }, tow: { sea: 0.6 }, van: { hum: 0.4 }, last: { sea: 0.4, insects: 0.1 }, far: { river: 0.7 }, turn: { snow: 0.2 }, end: { sea: 0.5 } },
};
