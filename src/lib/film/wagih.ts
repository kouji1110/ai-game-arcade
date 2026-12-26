import { clamp01, lerp, ramp, rand, shotStarts, type Film, type Note, type Shot, type View } from './engine';
import { person, type Figure } from './figures';
import { trip } from './gait';
import { box, disc, poly, type Ctx } from './kit';
import { closeup, withFaces } from './closeup';
import { WAGIH_MOVES, withMoves } from './moves';
import { shore } from './sevim-props';
import { WAGIH_FACES } from './wagih-faces';
import {
  BLUE, DUSK, INK, LIGHT, LOOKS, NIGHT, SAND, WOOD, alley, boxCamera, chair, crossways, drop, extra, falling, filmCamera, flash, flat, footIron, frame,
  ironHandle, king, outside, ribbon, room, screen, shirts, soles, strip, wide, type Rect,
} from './wagih-props';

/**
 * ワギーフ・ナッサール (1944–2023), whose name means a fine face and who wanted it in a film. The line of his film is the edge of what a
 * camera sees: a square that stands up where one is looking, and he is not in it, or not all of him. Where nobody looks the line
 * lies flat, and there he is seen by the people who know him. Never say so on the page.
 */
const talk = (t: number, from: number, to: number, pace = 8) => (t > from && t < to ? 0.2 + 0.5 * Math.abs(Math.sin((t - from) * pace)) : 0);
/** Between two poses of a hand. */
const reach = (t: number, from: number, to: number, a: readonly [number, number], b: readonly [number, number]) => { const k = ramp(t, from, to); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)] as const; };
const HOME = { sky: DUSK, ground: '#8a5f49', groundY: 160, glow: { x: 260, y: 60, r: 640, colour: '#ffe9b8', a: 0.85 } } as const;
const city = (ctx: Ctx, _: number, a: number, v: View) => { ctx.globalAlpha = a; disc(ctx, 260, 40, 44, '#fff3d0'); shore(ctx, v, 120, '#b9764e', 1.25); box(ctx, -wide(v), 116, wide(v) * 2, 60, 0, '#b9764e'); box(ctx, -wide(v), 158, wide(v) * 2, 1200, 0, '#8a5f49'); };
/** The square on the first and the last card. */
const small = (x: number): Rect => [x - 74, 66, x + 74, 206];
/** Heads and shoulders from behind, in a dark place. */
const heads = (ctx: Ctx, v: View, y: number, n: number, s: number, t: number, skip: (x: number) => boolean = () => false, colour = '#15121c') => { for (let i = -n; i <= n; i++) { const x = i * 74 * s + rand(i + 60) * 16; if (Math.abs(x) > wide(v) || skip(x)) continue; const h = y + rand(i + 9) * 18 + Math.sin(t * (0.6 + rand(i) * 0.5) + i) * 2; disc(ctx, x, h, 23 * s, colour); box(ctx, x - 36 * s, h + 20 * s, 72 * s, 500, 26 * s, colour); } };
/** His photograph on a wall: the husband who died. It never moves. */
const husband = (ctx: Ctx, [x0, y0, x1, y1]: Rect) => { box(ctx, x0, y0, x1 - x0, y1 - y0, 0, '#b8ad9c'); ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); const s = (y1 - y0) / 330; closeup(ctx, { ...LOOKS.photo, x: (x0 + x1) / 2, y: y0 + (y1 - y0) * 0.44, s, turn: 0, gaze: [0, 0], smile: 0, t: 1 }); ribbon(ctx, x0, y0, s * 1.5); ctx.restore(); };
/** The set with the door: how it looks in the one film where his face moves. `t` runs from his coming in. */
const doorSet = (ctx: Ctx, x: number, y: number, s: number, open: number) => { box(ctx, x - 78 * s, y - 330 * s, 156 * s, 330 * s, 4, '#3a2a2c'); box(ctx, x - 64 * s, y - 316 * s, 128 * s, 316 * s, 0, '#e9d3a0'); const w = lerp(128, 26, open) * s; poly(ctx, [[x - 64 * s, y - 316 * s], [x - 64 * s + w, y - (316 - 16 * open) * s], [x - 64 * s + w, y + 10 * open * s], [x - 64 * s, y]], '#8a4a3a'); disc(ctx, x - 64 * s + w * 0.84, y - 150 * s, 6 * s, '#e3bd62'); };

const SHOES: Rect = [-190, -240, 150, 236];
const FRONT: Rect = [-440, -210, 40, 236];
const OPEN: Rect = [-330, -360, 330, 10];
const WALL: Rect = [-104, -346, 104, -92];
const LAMP: Rect = [-420, -118, 420, 216];
const CELL: Rect = [-124, -334, 124, -130];
const BOTH: Rect = [-190, -240, 190, 240];
const FILM: Rect = [-330, -380, 330, -10];
const SET: Rect = [-160, -300, 220, -40];
const KING: Rect = [-232, -356, 4, -122];
const NEWS: Rect = [-250, -250, 250, 226];
const NINE: Rect = [-420, -290, -90, -70];

const shots: Shot[] = [
  {
    id: 'title', dur: 6.5, caption: '', ...HOME, ink: LIGHT, width: 6, line: (t, v) => frame(v, small(lerp(-150, 360, clamp01((t - 0.8) / 6.4)))), under: city,
    // It is always a little ahead of him.
    over: (ctx, t, a) => { ctx.globalAlpha = a; const w = trip(t, [0.4, 7.4], [-420, 220], 104, 13.5); person(ctx, { ...LOOKS.boy, x: w.x, walk: w.walk, going: w.going, y: 206, h: 104, face: 1, lean: 0.06, near: [14, -50], smile: 0.6, t }); },
  },
  {
    id: 'born', age: 0, dur: 8.75, caption: '足で踏むアイロンの店に生まれる。名前は「立派な顔の人」の意味。\n近所の人は、しばらくほめ言葉をさがした。', enter: [0, -420],
    sky: '#dcb27c', ground: '#8a6048', groundY: 214, ink: LIGHT, width: 6, line: (_, v) => flat(v, 214),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214, '#dcb27c', '#8a6048'); shirts(ctx, -wide(v) + 30, -330, 26, 98, 1, t); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const push = Math.sin(t * 1.7) * 26; footIron(ctx, -330, 236, -330 + push);
      person(ctx, { ...LOOKS.father, x: -392, y: 226, h: 388, face: 1, feet: [[-5, 0], [(62 + push) / 3.88, -21]], near: [(52 + push * 0.7) / 3.88, -47], lean: 0.05, nod: 0.16, t }); ironHandle(ctx, [-340 + push * 0.75, 40], [-330 + push, 152]);
      for (const [i, x, y, h, way] of [[0, -96, 214, 366, 1], [5, 300, 214, 380, -1]] as const) { const think = ramp(t, 2.4 + i * 0.12, 3 + i * 0.12); person(ctx, { ...extra(i), x, y, h, face: way, lean: 0.2, nod: 0.3 - 0.36 * ramp(t, 6.6, 7.2), near: [lerp(7, 13, think), lerp(-40, -74, think)], smile: -0.2, t }); }
      person(ctx, { ...LOOKS.mother, x: 206, y: 206, h: 372, face: -1, near: [18, -44], far: [22, -38], nod: 0.2, smile: 0.9, t });
      box(ctx, 8, 86, 190, 82, 26, WOOD); box(ctx, 20, 74, 166, 40, 18, LIGHT); disc(ctx, 66, 70, 26, LOOKS.baby.skin); disc(ctx, 62, 54, 18, '#1d1412'); box(ctx, 82, 66, 96, 52, 22, BLUE); for (const q of [26, 166]) box(ctx, q, 160, 13, 60, 3, WOOD);
      person(ctx, { ...extra(8), x: 58, y: 250, h: 352, face: 1, lean: 0.16, nod: 0.34, near: [lerp(8, 13, ramp(t, 3, 3.6)), lerp(-42, -73, ramp(t, 3, 3.6))], dim: 0.12, t });
    },
  },
  {
    id: 'shoes', age: 6, dur: 8.5, caption: '入学の日、写真屋が「動くな」と言う。いい顔をさがして\nずっと動いていた。写真には靴だけが写った。',
    sky: '#d6c79a', ground: '#a98a62', groundY: 214, ink: LIGHT, width: 7, line: (_, v) => frame(v, SHOES),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214, '#d9cba4', '#a98a62'); for (let i = -4; i < 5; i++) { box(ctx, i * 230 - 70, -250, 130, 230, 4, '#7d9c93'); box(ctx, i * 230 - 8, -250, 6, 230, 0, '#d9cba4'); } box(ctx, SHOES[0], SHOES[1], SHOES[2] - SHOES[0], SHOES[3] - SHOES[1], 0, 'rgba(255,248,220,0.28)'); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const done = t > 5; const f: Figure = { ...LOOKS.boy, legs: '#3c4a68', bare: false, x: -20, y: 226, h: 330, face: 1, t };
      if (!done) { const q = t * 2.3; person(ctx, { ...f, turn: Math.abs(Math.sin(q)), face: Math.sin(q) > 0 ? 1 : -1, nod: Math.sin(t * 3.7) * 0.16, lean: Math.sin(t * 2.9) * 0.07, smile: Math.sin(t * 5), near: [10 + Math.sin(t * 4) * 8, -44 - Math.max(0, Math.sin(t * 2.1)) * 28], sing: Math.max(0, Math.sin(t * 4.4)) * 0.4 }); }
      else {
        // What the plate kept: a smear above, and two good shoes.
        ctx.save(); ctx.beginPath(); ctx.rect(-300, -400, 600, 578); ctx.clip(); for (let i = 0; i < 9; i++) { ctx.globalAlpha = a * 0.17; person(ctx, { ...f, x: -20 + Math.sin(i * 1.9) * 34, turn: (i % 3) / 2.4, face: i % 2 ? 1 : -1, nod: Math.sin(i * 2.3) * 0.3, lean: Math.sin(i * 1.3) * 0.12, near: [12 + Math.sin(i) * 14, -46 - (i % 4) * 12], t: 1 }); } ctx.restore();
        ctx.globalAlpha = a; for (const q of [-52, 14]) { box(ctx, q, 206, 58, 24, 11, '#17131a'); box(ctx, q + 6, 188, 30, 26, 6, '#17131a'); box(ctx, q + 10, 194, 20, 4, 2, LIGHT); box(ctx, q + 34, 211, 14, 5, 3, '#8f8a94'); }
      }
      flash(ctx, SHOES, t, 5); outside(ctx, v, SHOES, ramp(t, 5.1, 5.7));
      boxCamera(ctx, 330, 236, -1, 1.1); person(ctx, { ...extra(4), x: 424, y: 240, h: 384, face: -1, near: [18, -56], sing: Math.max(talk(t, 1.8, 2.8), talk(t, 3.6, 4.5)), t });
    },
  },
  {
    id: 'dies', age: 7, dur: 8.4, caption: 'はじめての映画館で、悪者が倒れるのを見る。それから三日間、\n路地で死んだ。パン屋の前では二回。',
    sky: '#d9b07a', ground: '#a37b58', groundY: 210, ink: LIGHT, width: 6, line: (_, v) => flat(v, 210),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; alley(ctx, v, 210); box(ctx, 30, -70, 270, 280, 4, '#5a3a2c'); box(ctx, 20, -104, 290, 46, 4, '#c0503c'); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { ctx.fillStyle = '#e2b06a'; ctx.beginPath(); ctx.ellipse(66 + i * 50, 8 + r * 58, 22, 12, 0, 0, 7); ctx.fill(); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; person(ctx, { ...extra(7), x: 330, y: 214, h: 378, face: -1, near: [6, -38], nod: 0.2, smile: ramp(t, 6, 6.6) * 0.8 - 0.2, t });
      const legs = [trip(t, [0, 1.7], [-560, -330], 250, 13.5), trip(t, [3, 4.3], [-330, 60], 250, 13.5), trip(t, [6.9, 9.3], [60, 400], 250, 13.5)]; const w = t < 3 ? legs[0]! : t < 6.9 ? legs[1]! : legs[2]!;
      const k = drop(t, 1.8, 2.5) + drop(t, 4.4, 5.05) + drop(t, 5.75, 6.4); const shot = k > 0.02 || (t > 1.7 && t < 3);
      const p = trip(t, [1.4, 8.2], [560, -560], 372); person(ctx, { ...extra(3), cut: 'robe', x: p.x, walk: p.walk, going: p.going, y: 196, h: 372, face: -1, near: [6, -40], t });
      falling(ctx, { ...LOOKS.boy, x: w.x, walk: w.walk, going: shot ? 0 : w.going, y: 236, h: 250, face: 1, near: shot ? [6, -56] : [10, -40], far: shot ? [22, -78 + k * 10] : [8, -40], shut: k > 0.8 ? 1 : 0, smile: k > 0.8 ? 0.5 : 0, sing: k > 0.05 && k < 0.8 ? 0.7 : 0, t }, Math.min(1, k));
    },
  },
  {
    id: 'long', age: 15, dur: 8.6, caption: 'はじめての映画。撃たれて死ぬ役の二十九人のうち、\n一人だけ、まだ死んでいる。「長い」と助監督。', enter: [0, 420],
    sky: '#cfd3b4', ground: '#b69768', groundY: 200, ink: LIGHT, width: 7, line: (_, v) => frame(v, FRONT),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; room(ctx, v, 200, '#c8b48c', '#b69768'); for (let i = -5; i < 6; i++) { box(ctx, i * 210 - 60, -300, 120, 260, 60, '#9c845f'); box(ctx, i * 210 - 60, -170, 120, 370, 0, '#9c845f'); } box(ctx, FRONT[0], FRONT[1], FRONT[2] - FRONT[0], FRONT[3] - FRONT[1], 0, 'rgba(255,248,220,0.3)'); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; for (let i = 0; i < 8; i++) { const x = -470 + i * 76; if (i === 7) continue; const at = 2.2 + rand(i + 3) * 1; falling(ctx, { ...LOOKS.teen, look: extra(i).look, skin: extra(i).skin, hair: '#1d1412', x: x + 20, y: 204 + (i % 2) * 10, h: 344 + rand(i) * 30, face: 1, near: [lerp(16, 8, ramp(t, at, at + 0.3)), lerp(-60, -58, ramp(t, at, at + 0.3))], shut: t > at + 0.5 ? 1 : 0, t }, drop(t, at)); }
      for (let i = 0; i < 3; i++) { const at = 2.6 + i * 0.3; falling(ctx, { ...LOOKS.teen, look: extra(i + 5).look, x: -300 + i * 130, y: 246, h: 372, face: 1, near: [18, -62], shut: t > at + 0.5 ? 1 : 0, t }, drop(t, at)); }
      // His own death goes on: he turns, holds his chest, one hand to the sky, sinks, comes up again.
      const m = clamp01((t - 3) / 4.4); const sway = Math.sin(t * 2.6) * (1 - m * 0.4); const x = 150 + Math.sin(t * 1.5) * 40 * ramp(t, 3, 3.6); const end = drop(t, 7);
      falling(ctx, { ...LOOKS.teen, x, y: 226, h: 366, face: sway > -0.2 ? 1 : -1, lean: sway * 0.22 * ramp(t, 2.8, 3.2), nod: -0.2 * ramp(t, 2.8, 3.2), near: [6, -58], far: [lerp(12, 20 + sway * 8, ramp(t, 2.8, 3.2)), lerp(-40, -96 - sway * 10, ramp(t, 2.8, 3.2))], sing: t > 2.8 && t < 7.2 ? 0.7 : 0, shut: end > 0.8 ? 1 : 0, t }, end);
      outside(ctx, v, FRONT, ramp(t, 2, 2.6) * 0.8); filmCamera(ctx, 372, 250, -1, 0.95); person(ctx, { ...extra(2), x: 452, y: 246, h: 380, face: -1, near: reach(t, 5.6, 6, [8, -40], [20, -62]), nod: -0.05, sing: talk(t, 5.9, 6.9, 4), smile: -0.7, t });
    },
  },
  {
    id: 'soles', age: 15, dur: 8.2, caption: 'その映画を、路地の十九人で見に行った。\n映っていたのは、塀の下から出た左足が一本だった。', enter: [0, -420],
    sky: NIGHT, ground: '#141626', groundY: 180, ink: LIGHT, width: 6, line: (_, v) => frame(v, OPEN),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; for (let i = 0; i < 50; i++) disc(ctx, (rand(i) * 2 - 1) * wide(v), -rand(i + 50) * 560 - 20, 1.6 + rand(i + 7) * 1.6, 'rgba(255,244,214,0.7)'); box(ctx, -wide(v), 80, wide(v) * 2, 900, 0, '#171a2c');
      const [x0, y0, x1, y1] = OPEN; box(ctx, x0 - 14, y0 - 14, x1 - x0 + 28, y1 - y0 + 28, 0, '#0f1120'); box(ctx, x0, y0, x1 - x0, y1 - y0, 0, '#d9d2c2'); ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
      box(ctx, x0, -40, 700, 60, 0, '#8f897e'); for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) box(ctx, 20 + i * 44 - (r % 2) * 20, -190 + r * 32, 40, 28, 2, r % 2 ? '#a19a8d' : '#aea799'); soles(ctx, 216, -4, 1.05); person(ctx, { ...LOOKS.star, skin: '#c4bcae', robe: '#4a464a', trim: '#e8e2d6', x: -170, y: 6, h: 330, face: 1, near: [22, -66], t }); ctx.restore();
      ctx.fillStyle = 'rgba(255,244,214,0.09)'; ctx.beginPath(); ctx.moveTo(-60, 640); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.fill();
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; heads(ctx, v, 150, 13, 1, t, (x) => Math.abs(x - 110) < 66, '#0e0f1b'); const up = ramp(t, 2.6, 3.1);
      person(ctx, { ...LOOKS.teen, robe: BLUE, trim: LIGHT, head: 'short', x: 110, y: lerp(420, 330, up), h: 352, face: 1, near: [lerp(8, 23, up), lerp(-40, -98, up)], nod: -0.2, sing: talk(t, 3.1, 5.6), smile: 1, tone: '#0d1024', dim: 0.32, lit: 1, t });
      // One light round the left one.
      const ring = ramp(t, 3.4, 4); if (ring > 0) { ctx.strokeStyle = '#ffd21e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(214, -36, 36, 52, 0, -1.6, -1.6 + ring * 6.3); ctx.stroke(); }
      heads(ctx, v, 226, 11, 1.25, t, (x) => Math.abs(x - 110) < 70, '#07080f');
    },
  },
  {
    id: 'line', age: 17, dur: 9, caption: 'はじめてのせりふ「旦那さま、お車がまいりました」。扉の中には\nもうだれもいない。照明の係が「いま行く」。',
    sky: '#5b4a55', ground: '#4a3a3e', groundY: 214, ink: LIGHT, width: 6,
    // The camera has been switched off: the square sinks to the floor.
    line: (t, v) => frame(v, [-400, -260, 20, 214], 1 - ramp(t, 2, 2.9)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; room(ctx, v, 214, '#4b3d49', '#4a3a3e'); box(ctx, -440, -310, 720, 524, 0, '#8f6a5a'); for (let i = 0; i < 12; i++) box(ctx, -420 + i * 60, -310, 20, 524, 0, '#9b7462'); const on = 1 - 0.7 * ramp(t, 2, 2.6);
      ctx.fillStyle = `rgba(255,236,190,${0.3 * on + 0.06})`; ctx.beginPath(); ctx.moveTo(-250, -400); ctx.lineTo(-440, 214); ctx.lineTo(90, 214); ctx.fill(); box(ctx, -wide(v), -412, wide(v) * 2, 16, 0, '#2a2230'); doorSet(ctx, 170, 214, 1.06, ramp(t, 2.5, 3));
      box(ctx, -330, 60, 170, 20, 8, '#5c2f3a'); box(ctx, -340, -20, 26, 190, 8, '#5c2f3a'); for (const q of [-322, -176]) box(ctx, q, 80, 12, 134, 2, '#3a2026');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const w = trip(t, [2.7, 3.7], [190, 96], 376); person(ctx, { ...LOOKS.servant, x: w.x, walk: w.walk, going: w.going, y: 222, h: 376, face: -1, near: reach(t, 3.6, 4, [8, -40], [7, -58]), nod: lerp(0.14, -0.3, ramp(t, 6.9, 7.3)), sing: talk(t, 4, 6.2, 7), smile: ramp(t, 7.1, 7.5), dim: 0.08, t });
      if (t > 0) { person(ctx, { ...extra(6), x: -210, y: -232, h: 250, sit: true, face: 1, near: [16, -22], nod: 0.36, sing: talk(t, 6.4, 7.1, 6), smile: 0.6, dim: 0.2, t }); box(ctx, -300, -240, 190, 12, 2, '#2a2230'); for (const q of [-292, -124]) box(ctx, q, -404, 5, 166, 0, '#2a2230'); poly(ctx, [[-140, -256], [-96, -272], [-84, -226], [-134, -224]], '#1b1722'); disc(ctx, -88, -248, 18, '#ffe9b0'); }
    },
  },
  {
    id: 'train', age: 20, dur: 8.4, caption: '友だちのハムディが兵隊にとられる。見送る人ごみで左足を上げた。\n汽車の窓から、右足が一本出てきた。',
    sky: '#c9b38c', ground: '#6b5a50', groundY: 206, ink: LIGHT, width: 6, line: (_, v) => flat(v, 206),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; room(ctx, v, 206, '#c9b38c', '#6b5a50'); for (let i = -4; i < 5; i++) { ctx.strokeStyle = '#8c7a5e'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(i * 330, -180, 165, Math.PI, 0); ctx.stroke(); }
      const go = ramp(t, 5.6, 11) * 520; ctx.save(); ctx.translate(go, 0); box(ctx, -wide(v) - 900, -236, wide(v) * 2 + 1100, 380, 14, '#6f3a33'); box(ctx, -wide(v) - 900, -250, wide(v) * 2 + 1100, 30, 10, '#e3d3a6'); box(ctx, -wide(v) - 900, 60, wide(v) * 2 + 1100, 12, 0, '#e3d3a6');
      for (let i = -9; i < 6; i++) { const x = i * 200 + 40; if (x > wide(v)) continue; box(ctx, x, -170, 150, 150, 6, '#241c24'); if (i !== 0) { for (const q of [0, 1]) person(ctx, { ...LOOKS.hamdi, look: extra(i + q + 20).look, skin: extra(i + q + 20).skin, x: x + 44 + q * 62, y: 60, h: 230, sit: true, face: q ? -1 : 1, near: [q ? 12 : 6, q ? -60 - Math.max(0, Math.sin(t * 5 + i)) * 14 : -20], t }); box(ctx, x - 4, -22, 158, 90, 0, '#6f3a33'); } }
      ctx.restore();
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const go = ramp(t, 5.6, 11) * 520; const out = ramp(t, 4, 4.6);
      // Out of the one window where nobody was to be seen: the right one.
      ctx.save(); ctx.beginPath(); ctx.rect(40 + go, -290, 900, 340); ctx.clip(); ctx.translate(40 + go + lerp(-60, 60, out), -72); ctx.rotate(-0.24 + Math.sin(t * 7) * 0.1 * out); box(ctx, -190, -26, 220, 52, 18, '#7a7446'); box(ctx, 10, -34, 60, 68, 14, '#d9b06a'); box(ctx, 34, -92, 40, 120, 15, '#d9b06a'); box(ctx, 66, -92, 11, 124, 5, '#2a1a16'); ctx.restore();
      for (let i = 0; i < 24; i++) { const x = -wide(v) + i * 118 + rand(i) * 40; if ((x > -190 && x < 400) || x > v.hw + 300) continue; person(ctx, { ...extra(i), x, y: 236 + (i % 3) * 12, h: 330 + rand(i + 4) * 40, face: 1, near: [15, -84 - Math.max(0, Math.sin(t * 5 + i * 2)) * 10], nod: -0.12, t }); }
      const k = ramp(t, 2.1, 2.7); person(ctx, { ...LOOKS.young, look: { ...LOOKS.young.look, beard: undefined }, x: -70, y: 252, h: 372, face: 1, feet: [[-2, 0], [lerp(3, 27, k), lerp(0, -47 + Math.sin(t * 7) * 3 * k, k)]], lean: -0.12 * k, near: [lerp(8, 20, k), lerp(-40, -54, k)], far: [lerp(8, -14, k), lerp(-40, -60, k)], nod: -0.1, smile: ramp(t, 4.3, 4.9), t });
    },
  },
  {
    id: 'husband', age: 22, dur: 9, caption: 'はじめて顔が映った。壁の写真で、死んだ夫の役。泣く場面で\nとなりの部屋から女の声が「長い！」とどなる。', enter: [0, -420],
    sky: '#6d5a62', ground: '#4b3a3f', groundY: 214, ink: LIGHT, width: 7, line: (_, v) => frame(v, WALL),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214, '#80696e', '#4b3a3f'); for (let i = -9; i < 10; i++) box(ctx, i * 110, -v.hh - 420, 26, v.hh + 620, 0, '#77616a'); box(ctx, 330, -190, 150, 404, 4, '#3e2c30'); box(ctx, 344, -176, 122, 390, 0, '#5a3f41'); husband(ctx, WALL); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -350, 60, 240, 160, 18, '#5c2f3a'); box(ctx, -370, -60, 50, 280, 18, '#5c2f3a'); const wail = t < 6.2; person(ctx, { ...LOOKS.widow, x: -236, y: 78, h: 384, sit: true, face: 1, near: wail ? [9, -50 + Math.sin(t * 5) * 1.5] : [18, -20], far: [16, -14], nod: wail ? 0.3 + Math.sin(t * 3) * 0.05 : -0.05, shut: wail ? 1 : 0, sing: wail ? 0.3 + 0.3 * Math.abs(Math.sin(t * 3)) : 0, smile: wail ? -1 : 0, t });
      const yell = t > 6 && t < 7.4; if (yell) for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(332, 0); ctx.rotate(Math.PI + (i - 2) * 0.3); box(ctx, 26 + Math.sin(t * 30 + i) * 5, -5, 70 + (i % 2) * 34, 11, 5, '#ffd21e'); ctx.restore(); }
      outside(ctx, v, WALL, ramp(t, 1.9, 2.4) * 0.5 * (1 - ramp(t, 5, 5.6)));
    },
  },
  {
    id: 'lamp', age: 26, dur: 9, caption: '大統領の葬式の日、街灯に登って下りられなくなる。新聞の\n写真では、ひざから上が切れていた。',
    sky: '#d8c6a0', ground: '#8f7a66', groundY: 216, ink: LIGHT, width: 7, line: (_, v) => frame(v, LAMP),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, 2000, 0, '#d8c6a0'); for (let i = -6; i < 7; i++) { const h = 300 + rand(i + 30) * 240; box(ctx, i * 190 - 90, 216 - h, 184, h, 0, ['#bfa67e', '#b19570', '#c9b48e'][(i + 9) % 3]!); for (let r = 0; r < 5; r++) for (const q of [26, 78, 130]) box(ctx, i * 190 - 90 + q, 240 - h + r * 72, 28, 42, 1, '#8b765b'); } box(ctx, LAMP[0], LAMP[1], LAMP[2] - LAMP[0], LAMP[3] - LAMP[1], 0, 'rgba(255,248,220,0.18)'); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -8, -300, 16, 700, 4, '#34333d'); box(ctx, -26, -58, 52, 10, 4, '#34333d'); box(ctx, -70, -306, 140, 11, 5, '#34333d'); for (const q of [-66, 66]) { poly(ctx, [[q - 20, -296], [q + 20, -296], [q + 12, -258], [q - 12, -258]], '#efe3bd'); }
      person(ctx, { ...LOOKS.young, legs: '#f3ead2', x: 16, y: -54, h: 318, face: -1, near: [6, -62], far: [lerp(10, 26, ramp(t, 2.2, 2.8)), -78 - Math.sin(t * 6) * 12], nod: 0.18 + Math.sin(t * 1.4) * 0.1, sing: talk(t, 2.4, 4.6), smile: -0.2, t });
      for (let r = 0; r < 4; r++) for (let i = -13; i < 14; i++) { const x = i * 78 + (r % 2) * 38 + Math.sin(t * 0.8 + r + i) * 5; if (Math.abs(x) > v.hw + 80) continue; const n = i * 5 + r * 3 + 90; const e = extra(n); person(ctx, { ...e, x, y: 330 + r * 42, h: 330 + rand(n) * 26, face: i % 2 ? 1 : -1, near: [8, -50], nod: -0.05, t }); }
      flash(ctx, LAMP, t, 5); outside(ctx, v, LAMP, ramp(t, 5.1, 5.6) * 1.35);
      // His father at the paper, with a glass.
      const k = ramp(t, 6.2, 6.8); if (k > 0) { ctx.globalAlpha = a * k; ctx.strokeStyle = WOOD; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(74, 4); ctx.lineTo(150, 96); ctx.stroke(); disc(ctx, 26, -56, 72, '#e8dcc0'); ctx.save(); ctx.beginPath(); ctx.arc(26, -56, 62, 0, 7); ctx.clip(); box(ctx, -60, -140, 180, 180, 0, '#cdb990'); box(ctx, -60, -160, 180, 44, 0, '#6d6072'); box(ctx, -4, -118, 26, 86, 2, '#f7efdc'); box(ctx, 34, -118, 26, 86, 2, '#f7efdc'); for (const q of [8, 46]) box(ctx, q, -118, 3, 82, 0, '#9b8a6c'); box(ctx, -12, -36, 38, 16, 7, INK); box(ctx, 30, -36, 38, 16, 7, INK); box(ctx, -60, -18, 180, 60, 0, '#34333d'); ctx.restore(); ctx.strokeStyle = '#c79a45'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(26, -56, 68, 0, 7); ctx.stroke(); }
    },
  },
  {
    id: 'cutter', age: 28, dur: 9, caption: '死ぬ役の名簿で、二百六番になる。フィルムを切る係の人が\n顔を知っていた。「毎回、あなたのところで切るので」',
    sky: '#8fb0a0', ground: '#6f5a4c', groundY: 214, ink: LIGHT, width: 7, line: (_, v) => frame(v, CELL),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; room(ctx, v, 214, '#94b3a4', '#6f5a4c'); const move = Math.floor(clamp01((t - 1.9) / 6) * 5) * 248 + ramp((t - 1.9) % 1.2, 0, 0.35) * 248 * (t > 1.9 && t < 7.9 ? 1 : 0) - 124;
      // The strip runs through: each picture with him at its edge stops under the square, and falls out.
      strip(ctx, v, -364, 264, 248, t < 1.9 ? -124 : move, (i, x) => { box(ctx, x - 124, -334, 248, 204, 0, '#d8cdb8'); box(ctx, x - 124, -170, 248, 60, 0, '#a59a86'); person(ctx, { ...LOOKS.star, skin: '#b9ad9c', robe: '#4c464c', trim: '#ded6c6', x: x - 34 + (((i % 3) + 3) % 3) * 8, y: -60, h: 236, face: i % 2 ? 1 : -1, near: [16, -60], t: i }); person(ctx, { ...LOOKS.young, look: { ...HE_CUT }, skin: '#b9ad9c', robe: '#77828a', trim: '#e8e2d6', x: x + 82, y: -40, h: 206, face: -1, near: [16, -88], smile: 1, t: i }); });
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; outside(ctx, v, CELL, ramp(t, 1.9, 2.4) * 0.5); for (let i = 0; i < 4; i++) { const at = 2.9 + i * 1.2; const k = clamp01((t - at) / 1.1); if (k <= 0 || k >= 1) continue; ctx.save(); ctx.translate(82 - i * 6, -210 + k * k * 420); ctx.rotate(k * (i % 2 ? 1.4 : -1.2)); box(ctx, -46, -62, 92, 124, 2, '#1d191f'); box(ctx, -36, -52, 72, 104, 2, '#d8cdb8'); disc(ctx, 0, -18, 20, '#b9ad9c'); disc(ctx, 0, -30, 16, '#2a2224'); box(ctx, -24, 4, 48, 60, 12, '#77828a'); ctx.restore(); }
      person(ctx, { ...LOOKS.samiha, x: -190, y: 150, h: 380, sit: true, face: 1, near: [24, -36 + Math.sin(t * 8) * 1.6 * (t < 5 ? 1 : 0)], far: [20, -26], sing: Math.max(talk(t, 2.4, 4.2, 7), talk(t, 7.6, 8.3, 7)), smile: 0.2, t }); person(ctx, { ...LOOKS.young, x: 220, y: 150, h: 388, sit: true, face: -1, near: [20, -26], far: [18, -26], lean: 0.12, nod: -0.04, smile: ramp(t, 4, 4.8), t });
      box(ctx, -110, 92, 250, 16, 4, '#efe2c4'); box(ctx, 8, 104, 16, 130, 3, '#8d7c66'); for (const q of [-70, 70]) { box(ctx, q, 74, 44, 18, 9, LIGHT); box(ctx, q + 6, 70, 32, 8, 4, '#b0603c'); } box(ctx, -240, 150, 96, 14, 4, WOOD); box(ctx, 174, 150, 96, 14, 4, WOOD);
    },
  },
  {
    id: 'six', age: 30, dur: 8.6, caption: 'ハムディが十年で兵隊をやめる。朝の六時、だれもいない路地に\n立つ友だちに「二百六」と名のって並んだ。', enter: [0, 420],
    sky: '#a9a7b6', ground: '#6e6470', groundY: 210, ink: LIGHT, width: 6, line: (_, v) => flat(v, 210),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; alley(ctx, v, 210, { wall: ['#8f8598', '#837a90', '#9b91a0', '#7a7288'], shutter: '#596a78', lamp: '#4b5264', ground: '#6e6470' }); ctx.globalAlpha = a * ramp(t, 3, 8) * 0.5; poly(ctx, [[-wide(v), -v.hh - 400], [wide(v), -v.hh - 400], [wide(v), -330], [-wide(v), -120]], '#f0b47c'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const low = { tone: '#2c2a48', dim: 0.16 } as const; person(ctx, { ...LOOKS.hamdi, robe: '#d8cdb4', trim: '#a5977a', ...low, x: -90, y: 246, h: 372, face: 1, near: [2, -37], far: [1, -37], nod: -0.05 + 0.05 * ramp(t, 6.8, 7.4), smile: 0.5 * ramp(t, 7, 7.7), t });
      const w = trip(t, [1.6, 4.2], [470, 62], 384, 13.5); const still = ramp(t, 4.7, 5); person(ctx, { ...LOOKS.young, ...low, x: w.x, walk: w.walk, going: w.going, y: 246, h: 384, face: t < 4.5 ? -1 : 1, turn: t > 4.1 && t < 4.9 ? Math.abs(lerp(-1, 1, ramp(t, 4.1, 4.9))) : 1, near: [lerp(7, 2, still), lerp(-40, -37, still)], far: [lerp(5, 1, still), -37], nod: lerp(0.05, -0.08, still), sing: talk(t, 5.2, 6.4, 6), t });
    },
  },
  {
    id: 'both', age: 30, dur: 8.8, caption: 'サミーハと結婚する。写真屋が「動くな」と言った。\n写真には二人とも顔があった。「切るところがない」',
    sky: '#d79a78', ground: '#8f5f52', groundY: 214, ink: LIGHT, width: 8, line: (_, v) => frame(v, BOTH),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; room(ctx, v, 214, '#d79a78', '#8f5f52'); for (let r = 0; r < 2; r++) for (let i = 0; i < 40; i++) { const x = -wide(v) + i * 66; disc(ctx, x, -330 + r * 70 + Math.sin(i * 0.55 + r) * 34, 8, ['#ffd98a', '#fff4d6', '#f08c5a'][i % 3]!); } box(ctx, BOTH[0], BOTH[1], BOTH[2] - BOTH[0], BOTH[3] - BOTH[1], 0, 'rgba(255,248,220,0.3)'); void t; },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const hush = t > 3.2; for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * (268 + Math.floor(i / 2) * 82); if (Math.abs(x) > v.hw + 60 || i === 1) continue; const c = Math.sin(t * 11 + i * 1.7); const k = hush ? 0.4 : c; person(ctx, { ...extra(i + 40), x, y: 222 + (i % 3) * 10, h: 352 + rand(i) * 30, face: x > 0 ? -1 : 1, near: [16 + k * 3, -62], far: [19 - k * 3, -62], smile: 0.8, t }); }
      const f = { y: 236, h: 380, t: t > 3.3 && t < 5.4 ? 3.3 : t } as const; person(ctx, { ...LOOKS.samiha, robe: '#fdf6e6', trim: '#e7cfa0', cut: 'robe', cloth: LIGHT, ...f, x: 74, h: 358, face: -1, near: [3, -46], far: [8, -44], smile: 0.6 }); person(ctx, { ...LOOKS.groom, ...f, x: -66, face: 1, near: [4, -40], far: [12, -46], smile: 0.8 });
      person(ctx, { ...LOOKS.hamdiMid, look: { ...LOOKS.hamdi.look }, hair: '#1d1412', head: 'short', x: 268, y: 236, h: 368, face: -1, near: [2, -37], far: [1, -37], t: 1 });
      flash(ctx, BOTH, t, 5); outside(ctx, v, BOTH, ramp(t, 5.1, 5.7)); 
    },
  },
  {
    id: 'baba', age: 32, dur: 9, caption: '一歳の娘と映画館へ行く。未亡人の部屋の壁に写真が映ると、\n娘が指をさして「父さん」とよんだ。', enter: [0, -420],
    sky: '#1b1828', ground: '#120f1b', groundY: 190, ink: LIGHT, width: 6, line: (_, v) => frame(v, FILM),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, 2400, 0, '#1b1828'); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(ctx, s * (400 + i * 92) - 40, -v.hh - 400, 66, v.hh + 560, 0, i % 2 ? '#5a2230' : '#6d2a38'); const [x0, y0, x1, y1] = FILM; box(ctx, x0, y0, x1 - x0, y1 - y0, 0, '#a59d92'); for (let i = 0; i < 9; i++) box(ctx, x0 + 14 + i * 76, y0, 22, y1 - y0, 0, '#999187'); ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); husband(ctx, [40, -352, 214, -140]); ctx.strokeStyle = '#3c3638'; ctx.lineWidth = 9; ctx.strokeRect(40, -352, 174, 212); person(ctx, { ...LOOKS.widow, skin: '#cfc6b8', x: -170, y: 0, h: 330, face: 1, near: [9, -60], nod: 0.28, shut: 1, t: 2 }); ctx.restore(); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const low = { tone: '#0d0c18', dim: 0.42, lit: 1 } as const; heads(ctx, v, 96, 14, 0.9, t, (x) => Math.abs(x) < 250, '#0b0912'); const laugh = ramp(t, 7, 7.4);
      person(ctx, { ...LOOKS.young, ...low, x: -170, y: 200, h: 420, sit: true, face: 1, near: [16, -16], nod: -0.14, turn: 1, smile: ramp(t, 7.2, 7.9), t }); person(ctx, { ...LOOKS.samiha, ...low, x: 150, y: 210, h: 404, sit: true, face: -1, near: [18, -22], far: [16, -18], nod: 0.06, smile: 0.6, t });
      person(ctx, { ...LOOKS.najma1, ...low, dim: 0.25, x: 22, y: 172, h: 218, sit: true, face: 1, near: reach(t, 3.4, 3.9, [12, -30], [21, -86]), nod: -0.2, sing: talk(t, 6.8, 7.8, 5), smile: 1, t });
      heads(ctx, v, 262 - laugh * Math.abs(Math.sin(t * 11)) * 9, 11, 1.2, t, () => false, '#07060d');
    },
  },
  {
    id: 'neighbour', age: 43, dur: 8.8, caption: 'ナジュマが、父を「近所の人」だと友だちに言う。\nワギーフはその役をやった。帽子を取って、天気の話。',
    sky: '#d9b07a', ground: '#a37b58', groundY: 210, ink: LIGHT, width: 6, line: (_, v) => flat(v, 210),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; alley(ctx, v, 210); },
    over: (ctx, t, a) => { ctx.globalAlpha = a; for (const [i, x] of [[1, -330], [6, -226]] as const) person(ctx, { ...extra(i), head: i === 1 ? 'tail' : 'bob', hair: '#1d1412', cut: 'dress', grown: 0.5, x, y: 238, h: 318, face: 1, near: [9, -52], smile: 0.4, sing: talk(t, 6.4, 7.6, 7) * (i === 1 ? 1 : 0), t }); person(ctx, { ...LOOKS.najma12, x: -112, y: 242, h: 322, face: 1, near: [7, -46], far: [4, -44], nod: 0.2 * ramp(t, 3.6, 4.2), smile: -0.4, t }); tips(ctx, t, trip(t, [0.6, 3.2], [560, 130], 386, 13.5), 3.5, 0); },
  },
  {
    id: 'quake', age: 48, dur: 9, caption: '大きな地震。血の色の衣装のまま走って帰る。「きょうは、\nよく晴れて」と言いかけると、「父さん」と娘がさけんだ。', enter: [0, 0],
    sky: '#c9ad86', ground: '#8d7057', groundY: 210, ink: LIGHT, width: 6, line: (_, v) => [[-wide(v), 210], [-300, 210], [-286, 196], [-270, 222], [-250, 210], [190, 210], [204, 226], [222, 200], [240, 210], [wide(v), 210]],
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; alley(ctx, v, 210, { wall: ['#c6a67c', '#b88f6d', '#cbb48f', '#ae8767'], ground: '#8d7057' }); ctx.strokeStyle = '#4a342c'; ctx.lineWidth = 6; ctx.beginPath(); for (const [x, y] of [[250, -500], [226, -330], [262, -210], [234, -60], [256, 60], [238, 206]] as const) ctx.lineTo(x, y); ctx.stroke(); for (let i = 0; i < 18; i++) { const s = 16 + rand(i) * 40; poly(ctx, [[300 + rand(i + 5) * 260, 214], [300 + rand(i + 5) * 260 + s, 214 - s * 0.7], [330 + rand(i + 5) * 260 + s, 218]], ['#b88f6d', '#9a7658', '#cbb48f'][i % 3]!); } for (let i = 0; i < 12; i++) { ctx.globalAlpha = a * 0.16; disc(ctx, -500 + i * 100 + Math.sin(t * 0.3 + i) * 30, 170 - rand(i) * 130 - t * 6, 60 + rand(i + 3) * 70, '#efe0c4'); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; for (const [i, x] of [[1, -400], [6, -312], [4, -232]] as const) person(ctx, { ...extra(i), head: i === 1 ? 'tail' : 'bob', hair: '#1d1412', cut: 'dress', x, y: 236, h: 356, face: 1, near: [9, -60], far: [6, -58], smile: -0.6, t });
      const w = trip(t, [0.3, 3.3], [620, 130], 386, 13.5); const run = trip(t, [7.35, 8.1], [-112, 62], 360, 12); tips(ctx, t, w, 3.6, 1); person(ctx, { ...LOOKS.najma17, x: run.x, walk: run.walk, going: run.going, y: 246, h: 360, face: 1, near: reach(t, 7.4, 8, [6, -48], [24, -66]), far: reach(t, 7.4, 8, [4, -44], [21, -60]), lean: 0.12 * ramp(t, 7.4, 8.1), nod: 0.1, smile: -0.5, sing: talk(t, 7.3, 7.8), t });
    },
  },
  {
    id: 'video', age: 51, dur: 9.4, caption: '切ったところばかりをつないだ古いフィルムを、ビデオにする。\nせりふを言うところは、溶けてなくなっていた。', enter: [0, -420],
    sky: '#4a5a66', ground: '#54433f', groundY: 214, ink: LIGHT, width: 8, line: (_, v) => frame(v, SET), gap: (t) => (t > 4.4 ? [0.42, 0.11 * ramp(t, 4.4, 4.8) * (1 - ramp(t, 6.2, 6.6))] : undefined),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; room(ctx, v, 214, '#566a74', '#54433f'); box(ctx, -170, 2, 400, 24, 4, WOOD); for (const q of [-150, 196]) box(ctx, q, 26, 16, 190, 2, WOOD); const burn = t > 4.4 && t < 6.4;
      screen(ctx, SET, burn ? '#fff4d6' : '#9d8f86', () => {
        if (burn) { for (let i = 0; i < 9; i++) { const g = ramp(t, 4.4 + rand(i) * 0.4, 5.6); disc(ctx, 30 + (rand(i + 2) - 0.5) * 360, -170 + (rand(i + 5) - 0.5) * 240, g * (50 + rand(i) * 70), ['#c9772c', '#7a3a1e', '#e9b45a'][i % 3]!); } for (let i = 0; i < 5; i++) disc(ctx, 30 + (rand(i + 12) - 0.5) * 260, -170 + (rand(i + 25) - 0.5) * 180, ramp(t, 4.7, 5.8) * (24 + rand(i) * 46), '#fffaf0'); return; }
        doorSet(ctx, 116, -34, 0.74, ramp(t, 2.2, 2.7)); const w = trip(t, [2.6, 3.6], [116, 66], 256); person(ctx, { ...LOOKS.servant, skin: '#b9a896', cloth: '#6a5a58', trim: '#6a5a58', x: w.x, walk: w.walk, going: w.going, y: -30, h: 256, face: -1, near: [7, t < 6 ? -40 : -56], nod: t > 6 ? -0.32 : 0.1, smile: t > 6 ? 1 : 0, t });
      });
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const low = { tone: '#1c2434', dim: 0.24 } as const; chair(ctx, -390, 246, 1); person(ctx, { ...LOOKS.hamdiMid, ...low, x: -386, y: 164, h: 376, sit: true, face: 1, near: [16, -14], nod: -0.05, sing: talk(t, 7, 8.2, 5), smile: 0.3 * ramp(t, 7, 7.6), t }); person(ctx, { ...LOOKS.mid, ...low, x: -262, y: 176, h: 392, sit: true, face: 1, near: [18, -16], far: [16, -14], lean: 0.1 * ramp(t, 4.4, 4.9), nod: -0.05, sing: talk(t, 4.7, 6.2, 7) * 0.45, t });
      person(ctx, { ...LOOKS.samihaMid, ...low, x: 330, y: 172, h: 372, sit: true, face: -1, near: [18, -16], far: [16, -14], nod: 0.02, smile: 0.2, t });
    },
  },
  {
    id: 'eclipse', age: 55, dur: 8.6, caption: '太陽がかける日、外へ出るなと役所が言う。大通りのまん中を\n歩いた。どの窓も紙でふさいであった。',
    sky: '#6f7488', ground: '#5d5866', groundY: 90, ink: LIGHT, width: 5, line: (_, v) => flat(v, 90),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, v.hh + 510, 0, '#7a7f94'); disc(ctx, 0, -330, 52, '#ffedb0'); disc(ctx, lerp(-44, -14, clamp01(t / 9)), -340, 50, '#565b70');
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const near = 1 / (1 + i * 0.55); const next = 1 / (1 + (i + 1) * 0.55); const x0 = s * 620 * near; const x1 = s * 620 * next; const [g0, g1] = [90 + 170 * near, 90 + 170 * next]; const [u0, u1] = [90 - 620 * near, 90 - 620 * next]; poly(ctx, [[x0 * (i ? 1 : 4), i ? u0 : u0 * 3], [x1, u1], [x1, g1], [x0 * (i ? 1 : 4), i ? g0 : g0 * 1.6]], i % 2 ? '#8f8391' : '#80768a'); for (let r = 0; r < 4; r++) for (const q of [0.25, 0.7]) { const X = lerp(x0, x1, q); const N = lerp(near, next, q); const y = 90 - (520 - r * 150) * N; const w = 26 * N * s; poly(ctx, [[X, y], [X + w * -1, y + 5 * N], [X - w, y + 86 * N], [X, y + 88 * N]], '#efe6cf'); } }
      poly(ctx, [[-128, 108], [128, 108], [wide(v) + 500, 760], [-wide(v) - 500, 760]], '#6a6472'); for (let i = 0; i < 6; i++) { const k = 1 / (1 + i * 0.7); box(ctx, -7 * k, 104 + 300 * k * k, 14 * k, 70 * k * k, 0, '#c9c3cc'); }
    },
    over: (ctx, t, a) => { ctx.globalAlpha = a; const k = clamp01((t - 0.8) / 8); const h = lerp(210, 400, k); person(ctx, { ...LOOKS.late, x: Math.sin(t * 1.4) * 4, y: lerp(168, 256, k), h, face: 1, walk: t * 4.2, going: 0.5, stride: 6, near: [lerp(8, 17, Math.max(0, Math.sin(t * 1.3))), -46 - 34 * Math.max(0, Math.sin(t * 1.3))], far: [-8 * Math.cos(t * 1.1), -44], nod: -0.06, smile: 0.8, tone: '#2c2e44', dim: 0.16, t }); },
  },
  {
    id: 'king', age: 62, dur: 9, caption: '駅前の古い王の像が引っこす。その前を十時間歩いた。\nカメラは王の顔ばかり。妻は、あなたの足は映っていたと言う。', enter: [420, 0],
    sky: NIGHT, ground: '#2d2c3c', groundY: 206, ink: LIGHT, width: 7, line: (t, v) => { const x = lerp(-60, 50, clamp01(t / 9)); return [[-wide(v), 206], [KING[0] + x, 206], [KING[0] + x, KING[1]], [KING[2] + x, KING[1]], [KING[2] + x, KING[3]], [KING[0] + x, KING[3]], [KING[0] + x, 206], [wide(v), 206]]; },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, 2000, 0, NIGHT); for (let i = -7; i < 8; i++) { const h = 240 + rand(i + 70) * 260; box(ctx, i * 180 - 80, 206 - h, 172, h, 0, ['#252b46', '#2b3150', '#20263e'][(i + 9) % 3]!); for (let q = 0; q < 14; q++) if (rand(i * 20 + q) > 0.45) box(ctx, i * 180 - 60 + (q % 3) * 50, 230 - h + Math.floor(q / 3) * 56, 24, 30, 1, '#e8b765'); } box(ctx, -wide(v), 206, wide(v) * 2, 1200, 0, '#2d2c3c');
      const x = lerp(-60, 50, clamp01(t / 9)); ctx.save(); ctx.globalAlpha = a * 0.2; for (const q of [-520, 420]) poly(ctx, [[q, 220], [x - 230, -430], [x + 60, -520]], '#fff0c0'); ctx.restore(); ctx.save(); ctx.translate(x - 74, 214); ctx.scale(0.86, 0.86); king(ctx, 0, 0, t); ctx.restore();
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const x = 250 + lerp(-60, 50, clamp01(t / 9)); person(ctx, { ...LOOKS.late, x, y: 236, h: 236, face: 1, walk: (110 / 9 / 2.36) * t * 0.58 * 6.283 / 27 * 4 + t * 3.2, going: 0.32, near: [12 + Math.sin(t * 3.2) * 8, -48 - Math.max(0, Math.sin(t * 1.7)) * 34], nod: -0.1, smile: 0.9, lit: -1, t });
      const kx = lerp(-60, 50, clamp01(t / 9)); outside(ctx, v, [KING[0] + kx, KING[1], KING[2] + kx, KING[3]], ramp(t, 2.4, 3.2) * 0.7); heads(ctx, v, 236, 15, 0.8, t, () => false, '#12121e');
    },
  },
  {
    id: 'grandson', age: 65, dur: 9, caption: '孫のユースフに、撃たれて倒れるのを教える。何度教えても、\nユースフは倒れるほうをやらない。走ってきて起こす。', enter: [0, 420],
    sky: '#d9b07a', ground: '#a37b58', groundY: 210, ink: LIGHT, width: 6, line: (_, v) => flat(v, 210),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; alley(ctx, v, 210); box(ctx, -470, -60, 210, 270, 4, '#4c3428'); shirts(ctx, -450, -30, 4, 46, 0.8, t); chair(ctx, 330, 214, -1); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const falls = [[2, 3.9], [5.6, 7.5]] as const; const k = falls.reduce((n, [f, u]) => n + drop(t, f, u, 0.75), 0); const n = t < 4.8 ? 0 : 1; const [f, u] = falls[n]!; const go = trip(t, [f + 0.55, u - 0.35], [300, -34], 232, 13.5); const back = trip(t, [4.75, 5.45], [-34, 300], 232, 13.5); const away = n === 1 && t < 5.5; const p = away ? back : go; const pull = ramp(t, u - 0.4, u) * (1 - ramp(t, u + 0.5, u + 0.9));
      falling(ctx, { ...LOOKS.late, x: 20, y: 240, h: 384, face: 1, near: [6, -58], far: [lerp(10, 24, clamp01(k * 3)), lerp(-40, -84, clamp01(k * 3))], shut: k > 0.85 && t < u - 0.2 ? 1 : 0, sing: k > 0.05 && k < 0.8 && t < f + 1 ? 0.7 : talk(t, u + 0.5, u + 1.3, 7), smile: 0.4, t }, k, -1);
      person(ctx, { ...LOOKS.yusuf4, x: p.x, walk: p.walk, going: p.going, y: 252, h: 232, face: away ? 1 : -1, lean: lerp(0.08 * p.going, -0.18, pull), near: [lerp(10, 22, pull), lerp(-40, -40, pull)], far: [lerp(8, 24, pull), lerp(-40, -34, pull)], sing: p.going > 0.5 && !away ? 0.6 : 0, smile: 0.5, t });
    },
  },
  {
    id: 'ship', age: 77, dur: 9, caption: '大きな船が運河で横になる。白い背広で中継のうしろを三度\n横切った。何の役かと聞かれ「生きている人だ」。',
    sky: '#a9cfd6', ground: SAND, groundY: 130, ink: LIGHT, width: 8, line: (_, v) => frame(v, NEWS),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, 2000, 0, '#b4d6da'); box(ctx, -wide(v), 60, wide(v) * 2, 110, 0, '#3f8f9b'); for (let i = 0; i < 26; i++) box(ctx, ((rand(i) * 2 - 1) * wide(v) + t * 6), 76 + rand(i + 8) * 40, 60, 4, 2, 'rgba(255,255,255,0.4)'); crossways(ctx, v, 84); box(ctx, -wide(v), 130, wide(v) * 2, 1200, 0, SAND); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const go = [trip(t, [1.6, 3.8], [-560, 400], 372, 13.5), trip(t, [4.2, 6.2], [400, -400], 372, 13.5), trip(t, [6.8, 8.8], [-400, 420], 372, 13.5)]; const n = t < 4 ? 0 : t < 6.5 ? 1 : 2; const w = go[n]!; const tie = n === 2 ? 1 - ramp(t, 6.7, 6.9) : ramp(t, 6.05, 6.3) * (n === 1 ? 1 : 0);
      person(ctx, { ...LOOKS.white, x: w.x, walk: w.walk, going: w.going, y: 214, h: 372, face: n === 1 ? -1 : 1, near: [lerp(9, 8, tie), lerp(-42, -68, tie)], nod: -0.05, smile: 0.7, t }); 
      person(ctx, { ...LOOKS.reporter, x: 0, y: 250, h: 384, face: 1, near: [9, -66], far: [4, -40], sing: talk(t, 0.5, 8.8, 6), t }); box(ctx, 26, -26, 13, 34, 5, '#22202a'); disc(ctx, 32, -34, 13, '#22202a'); outside(ctx, v, NEWS, ramp(t, 1.8, 2.4) * 0.8);
    },
  },
  {
    id: 'nine', age: 79, dur: 9.6, caption: '孫のユースフが、祖父の映ったところだけをつなぐ。六十四年で\n九分。いすを引いて、もう一度はじめからかけさせた。', enter: [0, -420],
    sky: '#2b2a40', ground: '#33293a', groundY: 214, ink: LIGHT, width: 8, line: (_, v) => frame(v, NINE),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; room(ctx, v, 214, '#34334c', '#33293a'); ctx.save(); ctx.globalAlpha = a * 0.16; poly(ctx, [[NINE[2], NINE[1]], [NINE[2], NINE[3]], [420, 240], [420, -200]], '#cfe0ff'); ctx.restore(); box(ctx, -440, -32, 380, 20, 4, WOOD); for (const q of [-420, -90]) box(ctx, q, -14, 14, 230, 2, WOOD); const n = t > 7.8 ? 0 : Math.floor(clamp01((t - 1.2) / 6.6) * 4.99);
      screen(ctx, NINE, ['#d9d2c2', '#cdb990', '#a59d92', '#b4d6da', '#b7a998'][n]!, () => {
        if (n === 0) { for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) box(ctx, -420 + i * 46 - (r % 2) * 20, -290 + r * 32, 42, 28, 2, r % 2 ? '#a19a8d' : '#aea799'); soles(ctx, -190, -78, 1.3); }
        else if (n === 1) { box(ctx, -262, -140, 16, 200, 3, '#34333d'); box(ctx, -286, -140, 62, 9, 3, '#34333d'); person(ctx, { ...LOOKS.young, legs: '#f3ead2', x: -254, y: -140, h: 480, face: -1, t: 1 }); }
        else if (n === 2) husband(ctx, [-334, -278, -176, -80]);
        else if (n === 3) { const w = trip(t, [4.7, 7], [-470, -40], 210, 13.5); box(ctx, -440, -150, 400, 100, 0, '#2f6b4f'); box(ctx, -440, -100, 400, 40, 0, SAND); person(ctx, { ...LOOKS.white, x: w.x, walk: w.walk, going: w.going, y: -62, h: 210, face: 1, t }); }
        else { doorSet(ctx, -190, -66, 0.6, 1); person(ctx, { ...LOOKS.servant, skin: '#b9a896', cloth: '#6a5a58', trim: '#6a5a58', x: -234, y: -62, h: 206, face: -1, near: [7, -56], nod: -0.32, smile: 1, t }); }
      });
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const low = { tone: '#14152a', dim: 0.3, lit: 1 } as const; person(ctx, { ...LOOKS.samihaOld, ...low, x: 300, y: 178, h: 356, sit: true, face: -1, near: [18, -16], far: [16, -14], smile: 0.4, t }); person(ctx, { ...LOOKS.najmaLate, ...low, x: 408, y: 236, h: 372, face: -1, near: [8, -50], smile: 0.5, t }); person(ctx, { ...LOOKS.yusuf, ...low, x: 180, y: 226, h: 392, face: -1, near: reach(t, 7.4, 7.8, [6, -40], [22, -52]), nod: 0.1, smile: 0.4, t });
      const x = lerp(64, -14, ramp(t, 7.9, 8.6)); chair(ctx, x + 6, 256, -1, 1.02); person(ctx, { ...LOOKS.old, ...low, x, y: 172, h: 384, sit: true, face: -1, near: [16, -16], far: [18, -14], lean: 0.12 * ramp(t, 7.6, 8), nod: -0.06, sing: talk(t, 7.4, 7.9), smile: 0.5, t });
    },
  },
  {
    id: 'chair', age: 79, dur: 9.4, caption: '7月の朝、シャツが四十枚来た。二十三枚めにアイロンを踏んで、\n友だちのいすにすわった。ユースフが起こしに行った。',
    sky: '#e6c492', ground: '#b08a64', groundY: 210, ink: LIGHT, width: 6, glow: { x: -420, y: -260, r: 760, colour: '#fff3cf', a: 0.7 }, line: (_, v) => flat(v, 210),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; alley(ctx, v, 210, { wall: ['#e2c08e', '#d6a87c', '#e6cea2', '#cd9c74'], shutter: '#6f958c', ground: '#b08a64' }); box(ctx, 120, -150, 380, 360, 4, '#4c3428'); shirts(ctx, 150, -120, 8, 44, 0.9, t * 0.8); footIron(ctx, 330, 226, 300, 0.8); ironHandle(ctx, [280, 60], [300, 160]); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const rest = ramp(t, 4, 5.4); chair(ctx, -170, 246, 1, 1.02); person(ctx, { ...LOOKS.old, x: -166, y: 162, h: 384, sit: true, face: 1, near: [lerp(14, 13, rest), lerp(-22, -13, rest)], far: [16, -14], lean: -0.05 + rest * 0.04, nod: rest * 0.34, shut: rest > 0.7 ? 1 : 0, smile: 0.35, t: Math.min(t, 5.4) });
      // He comes the way he always came. The picture stops before he gets there.
      const p = trip(t, [6.3, 9.6], [440, -40], 388, 13.5); if (t > 6.1) person(ctx, { ...LOOKS.yusuf, x: p.x, walk: p.walk, going: p.going, y: 244, h: 388, face: -1, near: [lerp(8, 18, ramp(t, 8.4, 9.2)), lerp(-40, -48, ramp(t, 8.4, 9.2))], smile: 0.3, t });
    },
  },
  {
    id: 'end', dur: 8, caption: '', ...HOME, enter: [0, -420], ink: LIGHT, width: 6, line: (_, v) => frame(v, small(0)), under: city,
    // This time it stands still, and they all go through. The last one stays.
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; for (const [i, l, h] of [[0, LOOKS.boy, 92], [1, LOOKS.servant, 118], [2, LOOKS.young, 122], [3, LOOKS.late, 120]] as const) { const p = trip(t, [0.4 + i * 0.9, 4.6 + i * 0.9], [-560, 560], h, i === 1 ? undefined : 13.5); if (p.x > -560 && p.x < 560) person(ctx, { ...l, x: p.x, walk: p.walk, going: p.going, y: 206, h, face: 1, smile: 0.6, t }); }
      const w = trip(t, [2.8, 5.4], [-560, 0], 120, 13.5); const s = ramp(t, 5.5, 6); person(ctx, { ...LOOKS.white, x: w.x, walk: w.walk, going: w.going, y: 206, h: 120, face: 1, near: [lerp(8, 13, s), lerp(-42, -92 - Math.sin(t * 6) * 4, s)], smile: 1, t });
    },
  },
];
const HE_CUT = { wide: 0.98, long: 1.07, jaw: 0.55, nose: 'long', eyes: 'round', brow: 1.9, beard: 'moustache' } as const;
/** The neighbour: he comes along, takes off his cap and speaks of the weather. The same steps after the earthquake, in a run. */
function tips(ctx: Ctx, t: number, w: { x: number; walk: number; going: number }, at: number, hurt: 0 | 1) {
  const off = ramp(t, at, at + 0.4); const on = t < at + 0.3; const hand = [lerp(9, hurt ? 9 : 12, off), lerp(hurt ? -58 : -42, hurt ? -56 : -50, off)] as const;
  const lift = Math.sin(Math.PI * clamp01((t - at) / 0.75)); const hx = lerp(hand[0], 8, lift); const hy = lerp(hand[1], -92, lift);
  person(ctx, { ...LOOKS.mid, ...(on ? { head: 'flat' as const, cloth: '#4d4a56' } : {}), x: w.x, walk: w.walk, going: w.going, y: 246, h: 386, face: -1, lean: hurt ? 0.1 * w.going : 0, near: [hx, hy], nod: 0.12 * off, sing: hurt ? talk(t, 4.2, 5.4, 6) : talk(t, 4.4, 7.6, 6), smile: hurt ? -0.2 : 0.4, ...(on ? {} : { hold: () => { box(ctx, w.x - hx * 3.86 - 34, 246 + hy * 3.86 - 6, 62, 22, 11, '#4d4a56'); } }), t });
  if (hurt) for (const [q, y, r] of [[-6, -20, 15], [10, 2, 11], [-12, 20, 9], [4, -36, 8]] as const) disc(ctx, w.x + q, y + 14, r, '#a83228');
}

/**
 * The tune is in the scale that has a tone between two keys of a piano. `SAY` is his one line, eight notes; the answer from above is three.
 * In the video it is missing, and only the answer is left. On the last card it is heard whole, with the answer.
 */
const D = 146.83;
const hz = (semis: number) => D * 2 ** (semis / 12);
const BEAT = 0.29;
const SAY = [[0, 12], [0.22, 12], [0.44, 14], [0.66, 15.5], [1.02, 14], [1.3, 12], [1.52, 10.5], [1.84, 12]] as const;
const ANSWER = [[0, 19], [0.26, 17], [0.52, 15.5]] as const;
function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const index = (id: string) => shots.findIndex((s) => s.id === id); const at = (id: string) => starts[index(id)]!;
  const inside = (t: number, ...ids: string[]) => ids.some((id) => t >= at(id) && t < at(id) + shots[index(id)]!.dur);
  const notes: Note[] = [];
  const sing = (id: string, s: number, tune: readonly (readonly [number, number])[], gain = 0.12, len = 1, kind: 'pluck' | 'bell' = 'pluck') => tune.forEach(([d, n]) => notes.push({ at: at(id) + s + d, kind, hz: hz(n), len, gain }));
  const hum = (id: string, tune: readonly (readonly [s: number, semis: number, len: number])[], gain = 0.055) => tune.forEach(([s, n, len]) => notes.push({ at: at(id) + s, kind: 'hum', hz: hz(n), len, gain }));
  const hit = (id: string, times: readonly number[], f = 190, gain = 0.12) => times.forEach((s) => notes.push({ at: at(id) + s, kind: 'knock', hz: f, len: 0.09, gain }));
  /** Down he goes: the scale from top to bottom, and the floor. */
  const dies = (id: string, s: number, slow = 0.09, gain = 0.09) => { [19, 17, 15.5, 14, 12, 10.5, 9, 7].forEach((n, i) => notes.push({ at: at(id) + s + i * slow, kind: 'pluck', hz: hz(n), len: 0.3, gain })); hit(id, [s + 8 * slow], 90, 0.22); };
  const shutter = (id: string, s: number) => { notes.push({ at: at(id) + s, kind: 'cut', hz: 1500, len: 0.05, gain: 0.05 }); notes.push({ at: at(id) + s + 0.03, kind: 'bell', hz: hz(31), len: 1.2, gain: 0.02 }); };
  hum('title', [[1.2, 0, 1.6], [3, 3.5, 1.1], [4.3, 2, 1.4]]); sing('born', 6.6, [[0, 7], [0.4, 5], [0.8, 3.5]], 0.1); shutter('shoes', 5); sing('shoes', 5.8, [[0, 12], [0.2, 7]], 0.1);
  dies('dies', 1.8, 0.07); dies('dies', 4.4, 0.07); dies('dies', 5.75, 0.07); hit('long', [2.2, 2.35, 2.5, 2.75, 2.9, 3.1, 3.3], 100, 0.13); for (let i = 0; i < 9; i++) sing('long', 3.2 + i * 0.4, [[0, [19, 17, 19, 15.5, 17, 14, 15.5, 12, 14][i]!]], 0.09, 0.4); dies('long', 6.95, 0.05);
  hum('soles', [[1.8, 0, 2], [4.2, 5, 1.2], [5.6, 3.5, 2]], 0.05); sing('soles', 3.4, [[0, 12], [0.3, 15.5], [0.6, 19]], 0.1); sing('line', 4.1, SAY, 0.13); sing('line', 6.45, ANSWER, 0.06, 1.8, 'bell');
  sing('train', 2.2, [[0, 7], [0.2, 12]], 0.13); sing('train', 4.3, [[0, 12], [0.2, 7]], 0.13); for (let i = 0; i < 12; i++) hit('train', [5.6 + i * lerp(0.36, 0.17, i / 12)], 120, 0.07);
  hum('husband', [[1.9, 12, 1.2], [3.3, 10.5, 1.4], [4.8, 8.5, 1.1]], 0.05); [0, 0.07, 0.14].forEach((d) => notes.push({ at: at('husband') + 6 + d, kind: 'cut', hz: 620 + d * 900, len: 0.32, gain: 0.06 })); shutter('lamp', 5); sing('lamp', 6.6, [[0, 7], [0.3, 7], [0.6, 12]], 0.1);
  for (let i = 0; i < 4; i++) { notes.push({ at: at('cutter') + 2.9 + i * 1.2, kind: 'cut', hz: 2100, len: 0.05, gain: 0.05 }); } sing('cutter', 7.7, [[0, 12], [0.3, 15.5], [0.6, 19]], 0.09); hum('six', [[2, 0, 2.2], [5.2, 7, 1.2], [6.8, 5, 1.6]], 0.05); hit('six', [4.75], 150, 0.12);
  hit('both', Array.from({ length: 18 }, (_, i) => 1.5 + i * 0.095), 900, 0.045); shutter('both', 5); sing('both', 5.7, [[0, 12], [0.25, 15.5], [0.5, 19], [0.9, 24]], 0.13, 1.6); hum('baba', [[1.8, 5, 1.6], [3.4, 3.5, 1]], 0.045); sing('baba', 5.2, [[0, 19], [0.42, 19]], 0.14, 1.2); sing('baba', 6.8, [[0, 12], [0.2, 15.5], [0.4, 14], [0.6, 12]], 0.09);
  sing('neighbour', 4.4, [[0, 12], [0.25, 14], [0.5, 12], [1, 10.5], [1.25, 12], [2, 7]], 0.1); hum('quake', [[0.4, -12, 3]], 0.09); sing('quake', 4.2, [[0, 12], [0.25, 14], [0.5, 12]], 0.1); sing('quake', 5.9, [[0, 24], [0.3, 19]], 0.16, 1.8); hum('quake', [[7.4, 0, 1.5], [7.4, 7, 1.5]], 0.06);
  // Where his line was there is nothing at all; then the answer.
  sing('video', 6.5, ANSWER, 0.07, 1.8, 'bell'); hum('eclipse', [[1.6, -12, 3], [5, -7, 3]], 0.07); hum('king', [[1.6, -12, 2.4], [4.4, -8.5, 2], [6.8, -10, 1.8]], 0.1); sing('king', 7.2, [[0, 12], [0.2, 7]], 0.12);
  dies('grandson', 2, 0.09); dies('grandson', 5.6, 0.09); for (const s of [3.6, 7.2]) sing('grandson', s, [[0, 7], [0.09, 10.5], [0.18, 14], [0.27, 19]], 0.11, 0.8); for (const [s, r] of [[1.9, 0], [4.4, 2], [7.1, 3.5]] as const) sing('ship', s, [[0, 12 + r], [0.3, 15.5 + r], [0.6, 19 + r]], 0.11);
  sing('nine', 1.6, [[0, 7], [1.2, 12], [2.4, 14], [3.6, 15.5]], 0.08); sing('nine', 7.9, [[0, 7], [0.3, 12]], 0.1); hum('chair', [[1.4, 0, 2.4], [4, 3.5, 1.4]], 0.05); hit('chair', [6.9, 7.4, 7.9, 8.4], 140, 0.035); sing('chair', 7.4, [[0, 7], [0.5, 10.5], [1, 14]], 0.07);
  sing('end', 1.2, SAY, 0.13, 1.4); sing('end', 5.5, ANSWER, 0.08, 2.2, 'bell'); hum('end', [[1.2, 0, 2.4], [4.2, 7, 2.4]], 0.045);

  // Eight beats of a hand drum, low, high, high, low, high; quiet wherever somebody has to be heard.
  const bar = BEAT * 8; const bass = [0, 0, 5, 3.5] as const;
  for (let i = 0; 0.4 + i * bar < at('end') + 5; i++) {
    const t = 0.4 + i * bar; if (inside(t, 'line', 'six', 'husband', 'quake', 'video', 'eclipse', 'chair') || inside(t + bar, 'line', 'video', 'chair', 'eclipse')) continue; const r = bass[i % 4]!;
    for (const [b, low] of [[0, 1], [1, 0], [3, 0], [4, 1], [6, 0]] as const) notes.push({ at: t + b * BEAT, kind: 'knock', hz: low ? 95 : 310, len: 0.07, gain: low ? 0.12 : 0.045 });
    for (const [b, n] of [[0, 0], [2, 7], [3, 12], [4, 0], [6, 10.5], [7, 7]] as const) notes.push({ at: t + b * BEAT, kind: 'pluck', hz: hz(r + n - 12 + 12 * 0), len: 0.4, gain: n ? 0.035 : 0.07 });
  }
  return notes.filter((n) => n.at < at('end') + 7.8).toSorted((x, y) => x.at - y.at);
}

export const wagih: Film = {
  slug: 'wagih-nassar', title: 'ワギーフの79年', pitch: '映画に顔を出したかった人の一生。線はカメラにうつる四角で、本人はいつも、その外にいます。', born: 1944, still: 36.6,
  shots: withFaces(withMoves(shots, WAGIH_MOVES), WAGIH_FACES), notes: score(),
  air: { soles: { insects: 0.5, tape: 0.3 }, baba: { tape: 0.4 }, video: { tape: 0.6 }, king: { hum: 0.4 }, ship: { sea: 0.4 }, six: { insects: 0.2 }, nine: { insects: 0.2 } },
};
