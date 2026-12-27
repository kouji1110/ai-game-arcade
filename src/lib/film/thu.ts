import { clamp01, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot } from './engine';
import { person } from './figures';
import { trip } from './gait';
import { box, disc, poly, type Ctx } from './kit';
import { withFaces } from './closeup';
import { THU_ENTER, THU_MOVES, withMoves } from './moves';
import { THU_FACES } from './thu-faces';
import {
  DAY, DEEP, FERN, INK, LAMP, LEAF, LOOKS, MOSS, NIGHT, SNOW, at, awning, basket, beans, boat, bowl, chair, clockFace, cushion, dial, dog, extra, fish, fly, hub, key, lathe, needle, noise, panOf, paper, phone, rod, sea, seat, shop, sky, sparks, stall, stars, tag, waits, wide, works,
} from './thu-props';

/**
 * グエン・ティ・トゥー (2006–2087), who learned from her mother to let the other one name the price. The line is the needle of the old scale:
 * it trembles while a price is waited for and rests when it is said. The page only says "watch the needle".
 */
const talk = (t: number, from: number, to: number, pace = 8) => (t > from && t < to ? 0.2 + 0.5 * Math.abs(Math.sin((t - from) * pace)) : 0);
const reach = (t: number, from: number, to: number, a: Pt, b: Pt): Pt => { const k = ramp(t, from, to); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
const during = (t: number, a: number, b: number, edge = 0.4) => ramp(t, a, a + edge) * (1 - ramp(t, b, b + edge));
const LEG = 13.5;
const OUT = { sky: DAY, ground: FERN, groundY: 206, ink: INK, width: 8 } as const;
const IN = { sky: FERN, ground: DEEP, groundY: 206, ink: INK, width: 8 } as const;
const floor = (ctx: Ctx, v: { hw: number; hh: number }, y: number, colour: string) => box(ctx, -wide(v), y, wide(v) * 2, 1300, 0, colour);

/** What the mackerel costs in `backs`, by the second. */
const PRICES = [[0, 980], [1.3, 1020], [2.9, 940], [3.9, 780], [4.6, 860], [5.3, 700], [6.6, 550], [7.4, 420], [8.1, 400], [8.9, 1400]] as const;
const priceAt = (t: number) => PRICES.findLast(([s]) => t >= s)![1];
/** The table the five sit at in `end`, and where the scale stands on it. */
const TABLE = 96;

const shots: Shot[] = [
  {
    id: 'title', dur: 6.5, caption: '', ...OUT, line: (t, v) => needle(v, 140, -40, 0.02 + 0.13 * ramp(t, 3.1, 3.4), t < 3.1 ? 0.16 : 1.1 * Math.exp(-(t - 3.1) * 1.1), t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); sea(ctx, v, 110, t); floor(ctx, v, 196, FERN); dial(ctx, 140, -40, 132); const [x, y] = panOf(140, -40, 132); if (t > 2.4) fish(ctx, x, lerp(-760, y - 26, ramp(t, 2.4, 3.1)), 1.9, 0, LEAF); },
    over: (ctx, t, a) => { ctx.globalAlpha = a; hub(ctx, 140, -40, 132); person(ctx, { ...LOOKS.child, side: true, x: -170, y: 196, h: 190, face: 1, near: t > 3.1 ? [20, -92] : [10, -42], nod: -0.3, sing: talk(t, 3.6, 4.4), smile: 0.6, t }); },
  },
  {
    id: 'market', age: 2, dur: 9.5, caption: '市場の秤の横が、自分の席。\n「いくら」をおぼえる。', ...OUT, line: (t, v) => needle(v, 10, -22, 0.08 * ramp(t, 8, 8.3), waits(t, 2.6, 7.3) + 0.7 * during(t, 8, 8.5, 0.2), t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); sea(ctx, v, 20, t, LEAF); awning(ctx, v, -250); dial(ctx, 10, -22, 62); const [x, y] = panOf(10, -22, 62); if (t > 7.6) fish(ctx, ...fly(t, 7.6, 8.1, [190, -60], [x, y - 12], 30), 0.95, 0, SNOW); floor(ctx, v, 200, FERN); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; hub(ctx, 10, -22, 62); const up = t > 1 && t < 7.2;
      person(ctx, { ...LOOKS.ma, x: 206, y: 236, h: 352, face: -1, near: t > 7.5 ? [18, -66] : up ? [21, -74] : [13, -50], far: [12, -46], sing: talk(t, 1.1, 2.4), nod: t > 3 && t < 7 ? 0.06 : 0, smile: t > 7.3 ? 0.8 : 0, t });
      stall(ctx, 150, 74, 440, 5); stall(ctx, -130, 74, 160, 0); box(ctx, -148, 40, 74, 34, 3, INK); box(ctx, -142, 45, 62, 24, 1, FERN);
      person(ctx, { ...LOOKS.child, x: -112, y: 42, h: 216, sit: true, face: t > 4.8 ? -1 : 1, near: [16, -12], far: [13, -12], sing: talk(t, 8.6, 9.3), smile: t > 8.4 ? 0.9 : 0.1, t });
      const c = trip(t, [0, 1.2], [-640, -318], 356, LEG); person(ctx, { ...extra(10), head: 'cap', side: true, x: c.x, walk: c.walk, going: c.going, y: 238, h: 356, face: 1, near: t > 2.7 && t < 6.6 ? [15, -86] : [20, -56], sing: talk(t, 7, 7.7), nod: t > 7 ? 0.14 : 0, t });
    },
  },
  {
    id: 'fish', age: 10, dur: 9, caption: '', silent: '沖に工場ができて、浜に死んだ魚が上がりつづける。父は海に出られず、市場の母の台は空になった', ...OUT, ink: SNOW, line: (_, v) => needle(v, 0, 14, 0, 0, 0),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, FERN); works(ctx, 250, 14, 0.82, t); sea(ctx, v, 14, t * 0.4, DEEP); ctx.fillStyle = DAY; ctx.beginPath(); ctx.moveTo(-wide(v), 1300); ctx.lineTo(-wide(v), 118); ctx.quadraticCurveTo(-100, 70 + Math.sin(t * 1.2) * 7, wide(v), 122); ctx.lineTo(wide(v), 1300); ctx.fill(); for (let i = 0; i < 46; i++) { const from = 0.4 + (i / 46) * 6.4; if (t < from) continue; const x = (rand(i) * 2 - 1) * 760; const y = 116 + rand(i + 70) * 150; if (Math.abs(x + 230) < 70 || Math.abs(x + 60) < 104) continue; const k = ramp(t, from, from + 0.8); fish(ctx, x, lerp(70, y, k), 0.5 + (y - 100) / 260, (rand(i + 20) - 0.5) * 0.9, i % 3 ? SNOW : LEAF, true); } },
    over: (ctx, t, a) => { ctx.globalAlpha = a; person(ctx, { ...LOOKS.pa, side: true, x: -230, y: 230, h: 368, face: 1, near: [6, -40], far: reach(t, 6.8, 7.4, [4, -40], [11, -86]), nod: 0.24 - 0.14 * during(t, 5.9, 6.7) + 0.16 * ramp(t, 6.8, 7.4), lean: 0.1 * ramp(t, 6.8, 7.6), smile: -0.8, t }); poly(ctx, [[-214, 90], [-168, 104], [-150, 224], [-246, 236], [-240, 150]], MOSS); for (let i = 0; i < 5; i++) { rod(ctx, [-214 + i * 13, 100 + i * 2], [-238 + i * 20, 230], 3, SNOW); rod(ctx, [-226, 122 + i * 22], [-160, 118 + i * 22], 3, SNOW); } const g = trip(t, [1.4, 3.4], [-560, -60], 236, LEG);
      const turn = ramp(t, 5.4, 5.8); const way = turn > 0.5 ? -1 : 1; const down = during(t, 3.7, 4.6, 0.5); const hand: Pt = [lerp(8, lerp(22, 24, turn), ramp(t, 3.7, 4.2)), lerp(lerp(-42, -12, ramp(t, 3.7, 4.2)), lerp(-46, -74, turn), ramp(t, 4.6, 5.1))];
      person(ctx, { ...LOOKS.girl, side: true, x: g.x, walk: g.walk, going: g.going, y: 238, h: 236, face: way, turn: Math.abs(1 - 2 * turn), rise: 1 - down, near: hand, grip: t > 4.2 ? 0.8 : 0.3, nod: turn > 0.5 ? -0.16 : t > 3.2 ? 0.2 : 0, smile: -0.7, hold: t > 4.2 ? () => { const [x, y] = at(g.x, 238, 236, way, hand); fish(ctx, x + way * 6, y + 4, 0.62, way * 0.1 + 0.5 * ramp(t, 5, 5.4), SNOW, true); } : undefined, t }); },
  },
  {
    id: 'scale', age: 24, dur: 9.4, caption: '母は新しい秤を買い、\n古い秤はトゥーと日本へ。', ...OUT, sky: MOSS, ink: SNOW,
    line: (t, v) => { const w = trip(t, [6, 8.8], [-150, -430], 352, LEG); const x = lerp(150, w.x + (t > 6 ? -56 : 60), ramp(t, 3, 4.4)); return needle(v, x, lerp(-14, 34, ramp(t, 3, 4.4)), 0, t < 3 ? 0.05 : 0.5 + 0.3 * during(t, 3, 4.6), t); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, MOSS); stars(ctx, v, -80); sea(ctx, v, 20, t, LEAF); works(ctx, -470, 22, 0.6, t); awning(ctx, v, -250); floor(ctx, v, 200, FERN); rod(ctx, [330, -240], [330, -170], 5, INK); disc(ctx, 330, -150, 46, MOSS); disc(ctx, 330, -150, 24, LAMP); if (t < 4.4) { const k = ramp(t, 3, 4.4); dial(ctx, lerp(150, -90, k), lerp(-14, 34, k), 58); } else { const w = trip(t, [6, 8.8], [-150, -430], 352, LEG); dial(ctx, w.x + (t > 6 ? -56 : 60), 34, 58); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const k = ramp(t, 3, 4.4); const w = trip(t, [6, 8.8], [-150, -430], 352, LEG); const go = t > 6;
      person(ctx, { ...LOOKS.maMid, x: 230, y: 236, h: 350, face: -1, near: t < 3 ? [15, -52] : reach(t, 3, 4.2, [22, -56], [33, -54]), far: t > 6.6 ? [14, -90 + Math.sin(t * 9) * 5] : [12, -48], sing: talk(t, 1.6, 2.8) || talk(t, 7, 8.4), t }); stall(ctx, 250, 74, 420, 4);
      // The new one has figures that light up.
      box(ctx, 236, 24, 120, 42, 6, INK); box(ctx, 228, 10, 136, 16, 4, SNOW); box(ctx, 262, 34, 68, 24, 2, LAMP); ctx.fillStyle = INK; ctx.font = '700 21px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('0.00', 296, 53); ctx.textAlign = 'start';
      person(ctx, { ...LOOKS.thu, side: go, x: w.x, walk: w.walk, going: w.going, y: 238, h: 356, face: go ? -1 : 1, near: go ? [18, -52] : reach(t, 3.6, 4.4, [12, -46], [22, -50]), far: go ? [15, -46] : reach(t, 3.6, 4.4, [10, -44], [18, -44]), smile: k * 0.6, nod: k * 0.14, t });
    },
  },
  {
    id: 'ask', age: 25, dur: 10.6, caption: '「いくらがいい」と社長。\n三日考えて、自分で言う。', ...IN,
    line: (t, v) => needle(v, 0, -196, 0, waits(t, 1.8, 8.5), t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; const n = clamp01((t - 2.4) / 5.4) * 3; const k = n % 1; const on = t > 2.4 && t < 7.8; shop(ctx, v, { night: on && k > 0.55 ? 1 : 0, ...(on ? { day: k > 0.55 ? (k - 0.55) / 0.45 : k / 0.55 } : {}) }); box(ctx, -88, -134, 176, 12, 2, INK); dial(ctx, 0, -196, 38); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; hub(ctx, 0, -196, 38); const work = t > 2.4 && t < 7.4; person(ctx, { ...LOOKS.thu, side: work || t > 7.6, x: -196, y: 228, h: 356, face: 1, near: work ? [27, -40] : t > 7.6 ? [12, -44] : [10, -42], far: work ? [24, -36] : undefined, nod: work ? 0.24 : -0.05, sing: talk(t, 8.2, 9), smile: t > 9.2 ? 0.5 : 0, t });
      box(ctx, -130, 118, 150, 14, 2, SNOW); box(ctx, -122, 132, 12, 96, 0, INK); box(ctx, 0, 132, 12, 96, 0, INK); if (work) sparks(ctx, -78, 94, 96, t);
      person(ctx, { ...LOOKS.boss, side: true, x: 214, y: 232, h: 350, face: -1, near: t < 2 ? [20, -58] : t > 8.8 ? [6, -84] : t < 5 ? reach(t, 2.4, 2.8, [-8, -46], [3, -86]) : t < 6.8 ? reach(t, 5, 5.4, [3, -86], [17, -34]) : [6, -44], far: t > 5 && t < 6.7 ? [15, -34] : [6, -46], rise: 1 - 0.95 * during(t, 5, 6.4), lean: during(t, 2.4, 4.6) * 0.2 + during(t, 6.9, 8.1, 0.3) * (0.1 + 0.05 * Math.sin(t * 3)), sing: talk(t, 0.8, 1.8) || (t > 7 && t < 8.2 ? 0.35 : 0), shut: during(t, 6.9, 8.2, 0.2), nod: t > 8.9 ? -0.16 : during(t, 5.1, 6.4) * -0.24 + during(t, 6.9, 8.2, 0.2) * 0.42, t });
    },
  },
  {
    id: 'stall', age: 27, dur: 9.4, caption: '休みをとって母の台に立つ。\n朝の七時に、ぜんぶ売れた。', ...OUT,
    // Nobody has to wait: it only jumps.
    line: (t, v) => { let kick = 0; for (let i = 0; i < 7; i++) { const s = 1.5 + i * 0.42; if (t > s) kick += Math.exp(-(t - s) * 6); } return needle(v, 10, -22, 0, Math.min(1.4, kick), t * 2.2); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); sea(ctx, v, 20, t, LEAF); awning(ctx, v, -250); clockFace(ctx, -250, -150, 46, 6.6 + 0.4 * ramp(t, 1, 4.4)); dial(ctx, 10, -22, 62); floor(ctx, v, 200, FERN); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; hub(ctx, 10, -22, 62); const m = trip(t, [4.7, 6], [720, 300], 344, LEG); const rush = t > 1.4 && t < 4.5;
      person(ctx, { ...LOOKS.thu, x: 118, y: 236, h: 356, face: t > 5.6 ? 1 : -1, near: rush ? [20, -56 + Math.sin(t * 15) * 16] : [12, -46], far: rush ? [-18, -56 + Math.cos(t * 15) * 16] : [10, -44], smile: t < 5.9 ? 0.9 : -0.6, nod: t > 6.2 ? 0.2 : 0, t }); person(ctx, { ...LOOKS.maMid, side: true, x: m.x, walk: m.walk, going: m.going, y: 238, h: 344, face: -1, near: t > 6 ? [25, -70 + Math.sin(t * 10) * 7] : [12, -46], far: t > 6 ? [-6, -48] : undefined, lean: t > 6 ? 0.12 : 0.05, sing: talk(t, 6, 8.6, 12), smile: -1, t });
      stall(ctx, 60, 74, 620, 7, clamp01(1 - (t - 1.5) / 2.9));
      for (let i = 0; i < 5; i++) { const s = 0.6 + i * 0.5; const end = -400 + i * 62; const c = trip(t, [s, s + 0.7], [-1000, end], 340 + (i % 3) * 14, LEG); const o = trip(t, [s + 1.5, s + 2.4], [end, -1100], 340 + (i % 3) * 14, LEG); const gone = t > s + 1.5; const q = gone ? o : c; if (t < s || t > s + 2.4) continue; person(ctx, { ...extra(i * 3 + 1), side: true, x: q.x, walk: q.walk, going: q.going, y: 246 + i * 3, h: 340 + (i % 3) * 14, face: gone ? -1 : 1, near: gone ? [18, -56] : [26, -60], sing: gone ? 0 : 0.6, hold: gone ? () => fish(ctx, q.x - 84, 56, 0.8, 0.2, SNOW) : undefined, t }); }
    },
  },
  {
    id: 'factory', age: 32, dur: 11.6, caption: '「この工場、いくらだと思う」\nトゥーは、機械をふいている。', ...IN,
    // How much he asks for: he lowers it himself, twice.
    line: (t, v) => needle(v, 0, -200, 0.16 - 0.13 * ramp(t, 5.9, 6.3) - 0.13 * ramp(t, 8.9, 9.3), t < 2.4 ? 0.05 : waits(t, 2.4, 9), t),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; shop(ctx, v); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const rub = t * 5; lathe(ctx, 268, 214, 1.15, 0); const low = ramp(t, 5.9, 6.3) + ramp(t, 8.9, 9.3);
      person(ctx, { ...LOOKS.thu, side: true, x: 96, y: 230, h: 356, face: 1, near: [26 + Math.cos(rub) * 4, -46 + Math.sin(rub) * 3], far: [12, -40], nod: 0.16, smile: t > 9.6 ? 0.4 : 0, hold: () => box(ctx, 96 + (26 + Math.cos(rub) * 4) * 3.56 - 8, 230 - (46 - Math.sin(rub) * 3) * 3.56 - 6, 46, 24, 7, SNOW), t });
      const b = trip(t, [5, 5.8], [-260, -200], 350, LEG); person(ctx, { ...LOOKS.boss, side: true, x: b.x, walk: b.walk, going: b.going, y: 234, h: 350, face: 1, near: [lerp(20, 24, low / 2), lerp(-106, -20, low / 2)], far: [lerp(6, 17, low / 2), lerp(-42, -30, low / 2)], rise: 1 - 0.46 * low, sing: talk(t, 0.9, 2.3) || talk(t, 5.8, 6.7) || talk(t, 8.8, 9.7), nod: during(t, 3, 5.6) * 0.12 - low * 0.16, lean: 0.03 + low * 0.05, smile: -low * 0.4, t });
    },
  },
  {
    id: 'keys', age: 34, dur: 10.4, caption: '', silent: 'どこの鍵か分からない五本を、古い秤の皿から取って工場じゅうの穴にためす。一本が、壁の小さな扉に合った。昼を知らせるサイレンの箱だった', ...IN,
    line: (t, v) => { let kick = 0; for (let i = 0; i < 5; i++) { const s = 0.9 + i * 0.36; if (t > s) kick += Math.exp(-(t - s) * 5) * 0.8; } return needle(v, -300, -24, 0.011 * Math.min(5, Math.max(0, (t - 0.9) / 0.36)), t > 7.4 ? 1.5 : Math.min(1, kick), t > 7.4 ? t * 3 : t * 1.6); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, FERN); box(ctx, -wide(v), 206, wide(v) * 2, 1300, 0, DEEP); box(ctx, -400, 70, 200, 140, 2, INK); box(ctx, -390, 82, 180, 54, 0, MOSS); box(ctx, -390, 144, 180, 54, 0, MOSS); dial(ctx, -300, -24, 60); const [x, y] = panOf(-300, -24, 60); const taken = t > 3.2; for (let i = 0; i < 5; i++) { const s = 0.4 + i * 0.36; if (t < s || (taken && i === 4)) continue; key(ctx, ...fly(t, s, s + 0.5, [x + 300, y - 260], [x - 40 + i * 14, y - 4 - (i % 2) * 7], 40), 0.9, i * 0.8 - 1, i % 2 ? SNOW : FERN); }
      // The little door behind the calendar, and the horn over it.
      box(ctx, 206, -130, 130, 150, 4, INK); const open = ramp(t, 6.2, 6.7); box(ctx, 214, -122, 114, 134, 0, open > 0 ? LAMP : MOSS); if (open > 0) { box(ctx, 246, -80, 50, 60, 6, INK); box(ctx, 264, lerp(-98, -62, ramp(t, 7.1, 7.4)), 14, 50, 4, SNOW); } if (open < 1) poly(ctx, [[214, -122], [lerp(328, 226, open), -122 - open * 12], [lerp(328, 226, open), 12 + open * 12], [214, 12]], MOSS); disc(ctx, lerp(312, 224, open), -54, 7, SNOW); rod(ctx, [270, -130], [270, -250], 9, INK); poly(ctx, [[250, -262], [320, -308], [320, -210], [250, -244]], INK); poly(ctx, [[320, -308], [330, -308], [330, -210], [320, -210]], SNOW); const ring = t > 7.4; if (ring) for (let i = 0; i < 3; i++) noise(ctx, 330, -258, 0, (t * 1.3 + i / 3) % 1, INK, 5, 0.34, 40); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; hub(ctx, -300, -24, 60); const w = trip(t, [3.4, 5.2], [-190, 130], 356, LEG); const f = trip(t, [3, 5.6], [-560, -10], 350, LEG); const loud = t > 7.4;
      person(ctx, { ...LOOKS.fon, side: !loud, x: f.x, walk: f.walk, going: f.going, y: 232, h: 350, face: 1, near: loud ? [10, -88] : [12, -46], far: loud ? [-10, -88] : [9, -44], sing: loud ? 0.7 : 0, smile: loud ? 0.4 : 0, t });
      person(ctx, { ...LOOKS.thu, side: !loud, x: w.x, walk: w.walk, going: w.going, y: 236, h: 356, face: t < 3.2 ? -1 : 1, near: loud ? [10, -90] : t > 5.2 ? [27, -78] : t < 3.2 ? [24, -78] : [14, -50], far: loud ? [-10, -90] : undefined, nod: loud ? 0.1 : 0, sing: loud ? 0.5 : 0, smile: loud ? 0.9 : 0, hold: t > 3.2 && t < 6.9 ? () => { const [x, y] = at(w.x, 236, 356, 1, t > 5.2 ? [27, -78] : [14, -50]); key(ctx, x, y, 0.9, t > 5.6 ? 0.9 * ramp(t, 5.7, 6.1) : 0); } : undefined, t });
    },
  },
  {
    id: 'boat', age: 38, dur: 9.6, caption: '漁師の父に、舟を作る。\nまっすぐ走らない。', ...OUT, ink: SNOW,
    line: (t, v) => { const p = turning(t); return needle(v, p.x, p.y + 12, p.lean, 0.2, t); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); for (let i = -7; i < 8; i++) { const h = 60 + rand(i + 20) * 120; box(ctx, i * 130 - 50, -30 - h, 104, h + 40, 0, i % 2 ? LEAF : FERN); for (let q = 0; q < 3; q++) box(ctx, i * 130 - 34 + q * 28, -16 - h, 16, 18, 0, SNOW); } box(ctx, -wide(v), -4, wide(v) * 2, 24, 0, INK); sea(ctx, v, 18, t, MOSS); const past = Math.min(t, 9.4); for (let q = 1.2; q < past; q += 0.16) { const p = turning(q); disc(ctx, p.x, p.y + 28, 6, SNOW); } },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const p = turning(t); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-p.lean * 1.6); ctx.translate(-p.x, -p.y);
      boat(ctx, p.x, p.y, 1.05 * p.s, p.way, () => { person(ctx, { ...LOOKS.fon, x: p.x + p.way * 40 * p.s, y: p.y + 62, h: 268 * p.s, face: p.way, near: [24, -66 + Math.sin(t * 8) * 5], sing: t > 3 ? 0.6 : 0, t }); person(ctx, { ...LOOKS.mid, x: p.x - p.way * 66 * p.s, y: p.y + 66, h: 276 * p.s, face: p.way, near: [-16, -38], far: [-12, -36], lean: -0.1, smile: t > 5 ? -0.8 : 0.5, t }); }); ctx.restore();
      floor(ctx, v, 236, FERN); for (let i = 0; i < 3; i++) person(ctx, { ...extra(i * 4 + 2), x: -400 + i * 92, y: 306, h: 240, face: p.x > -400 + i * 92 ? 1 : -1, near: i === 1 && t > 5 ? [20, -72] : [8, -42], sing: t > 5 && i ? 0.5 : 0, smile: 0.8, t });
    },
  },
  {
    id: 'crane', age: 39, dur: 9.4, caption: '舟は海をわたって村へ。\nおろすクレーンに、兄がいた。', ...OUT, sky: FERN, width: 11,
    line: (t, v) => needle(v, 60, -330, 0.03 * Math.sin(t * 1.4), 0.1, t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, FERN); works(ctx, -640, 60, 0.7, t); sea(ctx, v, 60, t, MOSS); floor(ctx, v, 168, LEAF); for (const [p, q] of [[330, 390], [470, 410]] as const) rod(ctx, [p, 200], [q, -330], 15, INK); for (let i = 0; i < 5; i++) rod(ctx, [340 + i * 12, 170 - i * 96], [462 - i * 11, 122 - i * 96], 7, INK); box(ctx, 326, -338, 150, 118, 6, INK); box(ctx, 336, -326, 124, 82, 3, SNOW); ctx.save(); ctx.beginPath(); ctx.rect(336, -326, 124, 82); ctx.clip(); person(ctx, { ...LOOKS.quan, x: 398, y: -62, h: 250, face: -1, near: [18, -48], sing: t > 6.6 ? 0.6 : 0, smile: 0.8, t }); ctx.restore(); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const y = t < 5.6 ? lerp(70, -170, ramp(t, 1, 5)) : lerp(-170, -60, ramp(t, 5.6, 8.4)); const s = Math.sin(t * 1.6) * 0.09; const x = 20 + Math.sin(t * 1.6) * 16; rod(ctx, [60, -330], [x, y - 90], 6, INK); ctx.save(); ctx.translate(x, y); ctx.rotate(s); rod(ctx, [0, -92], [-120, -44], 5, INK); rod(ctx, [0, -92], [120, -44], 5, INK); boat(ctx, 0, 0, 0.95, 1); ctx.restore();
      const cry = t > 3.4; const up = ramp(t, 3.2, 3.8); const hop = cry ? Math.abs(Math.sin(t * 5.5)) * 7 : 0;
      for (const y of [150, 196]) rod(ctx, [-wide(v), y], [-196, y], 8, INK); for (let i = 0; i < 7; i++) rod(ctx, [-200 - i * 118, 122], [-200 - i * 118, 240], 11, INK);
      person(ctx, { ...LOOKS.paOld, side: true, x: -268, y: 238 - up * 42 - hop, h: 350, face: 1, lying: cry, near: cry ? [21, -92 + Math.sin(t * 11) * 6] : [14, -44], far: cry ? [15, -36] : [12, -42], lean: up * 0.16, nod: -0.24, sing: cry ? talk(t, 3.6, 8.2, 11) : 0, smile: -0.6, t });
      const pull = during(t, 6.2, 8.8, 0.3); person(ctx, { ...LOOKS.maMid, side: true, x: -378, y: 244, h: 330, face: 1, near: reach(t, 6, 6.4, [15, -56], [25 + Math.sin(t * 6) * 1.5, -62]), far: reach(t, 6, 6.4, [13, -52], [24, -58]), nod: 0.24 - 0.3 * ramp(t, 5.9, 6.2), lean: -0.2 * pull * (0.7 + 0.3 * Math.sin(t * 6)), sing: talk(t, 6.3, 7.4), hold: t < 6 ? () => paper(ctx, -324, 58, 40, 54) : undefined, t });
    },
  },
  {
    id: 'phone', age: 42, dur: 11, caption: 'サイレンのきらいな犬の家に、\n毎週電話した。犬はもういない。', ...IN,
    line: (t, v) => needle(v, 0, -168, 0, t < 3.4 ? 0.05 : waits(t, 3.8, 8.7), t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, FERN); box(ctx, 0, -wide(v) - 900, wide(v) + 40, 4000, 0, SNOW); floor(ctx, v, 206, DEEP); box(ctx, -440, -300, 130, 130, 3, INK); box(ctx, -432, -292, 114, 114, 0, SNOW); ctx.fillStyle = INK; ctx.font = '700 74px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('土', -375, -208); ctx.textAlign = 'start';
      // His side: a piano, a bowl, a lead on its nail.
      box(ctx, 330, -60, 230, 270, 6, INK); box(ctx, 316, 50, 60, 20, 2, SNOW); for (let i = 0; i < 5; i++) box(ctx, 318 + i * 12, 50, 5, 12, 0, INK); dog(ctx, 222, -262); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; box(ctx, -7, -1200, 14, 2600, 0, INK); const ring = t > 2.6 && t < 3.4 ? 1 : 0; const up = t > 3.4;
      person(ctx, { ...LOOKS.mid, x: -210, y: 232, h: 356, face: 1, near: t > 1.6 ? [8, -84] : [14, -52], far: [10, -44], call: t > 1.6, sing: talk(t, 8.7, 9.4), smile: t > 8.9 ? 0.6 : 0, nod: t > 3.6 && t < 8.6 ? 0.12 : 0, t }); box(ctx, -110, 96, 86, 12, 2, INK); box(ctx, -74, 108, 14, 120, 0, INK); phone(ctx, -68, 96, 0, t, t > 1.6);
      box(ctx, 40, 110, 106, 12, 2, INK); box(ctx, 86, 122, 14, 108, 0, INK); phone(ctx, 92, 110, ring, t, up); if (ring) noise(ctx, 92, 70, -Math.PI / 2, (t * 2.4) % 1, INK, 5, 0.5, 30); chair(ctx, 220, 230, 92, -1); person(ctx, { ...LOOKS.koga, x: 212, y: 138, h: 372, sit: true, chair: 24, face: -1, near: up ? [8, -47] : reach(t, 2.7, 3.3, [18, -20], [28, -26]), far: t < 3.6 ? [16, -18] : t < 9 ? [-18 + Math.sin(t * 3.4) * 5 * (1 - ramp(t, 8.1, 8.5)), -9 + Math.cos(t * 3.4) * 1.5] : reach(t, 9, 9.4, [-18, -9], [16, -18]), call: up, nod: up && t < 8.6 ? 0.18 : 0, sing: talk(t, 9.5, 10.3), smile: t > 9.2 ? 0.6 : -0.3, t });
      basket(ctx, 336, 246);
    },
  },
  {
    id: 'pay', age: 47, dur: 10.2, caption: '母は古賀さんに給料を聞く。\nトゥーは、訳さない。', ...OUT, sky: LEAF,
    line: (t, v) => needle(v, 0, -118, 0, 0.7 * waits(t, 2.3, 9.2), t),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; sky(ctx, v, LEAF); box(ctx, -110, -330, 220, 170, 2, INK); box(ctx, -102, -322, 204, 154, 0, DAY); for (let i = 0; i < 4; i++) { box(ctx, -96 + i * 52, -236, 42, 68, 0, FERN); poly(ctx, [[-100 + i * 52, -236], [-75 + i * 52, -262], [-50 + i * 52, -236]], INK); } floor(ctx, v, 190, MOSS); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; person(ctx, { ...LOOKS.thu, x: 8, y: 150, h: 360, sit: true, chair: 22, face: 1, near: bite(t), far: [13, -30], nod: t > 2.6 ? 0.2 - 0.12 * Math.max(0, Math.sin(t * 7)) : 0, sing: t > 2.7 ? 0.12 + 0.3 * Math.max(0, Math.sin(t * 7)) : 0, smile: 0.1, grip: 0.8, hold: () => { const [x, y] = at(8, 150, 360, 1, bite(t)); for (const d of [0, 9]) { rod(ctx, [x + 16, y - 12 + d], [x - 26, y - 6 + d * 0.4], 8, INK); rod(ctx, [x + 14, y - 12 + d], [x - 24, y - 6 + d * 0.4], 3.5, SNOW); } }, t }); chair(ctx, -262, 236, 90, 1); chair(ctx, 262, 236, 90, -1);
      person(ctx, { ...LOOKS.maOld, side: true, x: -254, y: 146, h: 340, sit: true, chair: 24, face: 1, near: t > 1 && t < 2.6 ? [27, -52] : [26, -34], far: [22, -32], lean: 0.12 + 0.12 * ramp(t, 3, 4), sing: talk(t, 1, 2.3) || talk(t, 7.5, 8.6), nod: during(t, 7.5, 8.6, 0.2) * -0.1, smile: 0.2, t }); person(ctx, { ...LOOKS.koga, side: true, x: 254, y: 146, h: 376, sit: true, chair: 24, face: -1, near: t > 4 && t < 8 ? [24, -44] : [24, -32], far: [22, -30], nod: t > 7.4 ? 0.2 : 0, smile: -0.2, t });
      box(ctx, -170, 60, 340, 18, 6, INK); box(ctx, -160, 63, 320, 8, 3, SNOW); box(ctx, -130, 78, 16, 160, 0, INK); box(ctx, 114, 78, 16, 160, 0, INK); bowl(ctx, 0, 60, 88, 0.4); for (const x of [-104, 108]) { box(ctx, x - 18, 26, 36, 34, 5, INK); box(ctx, x - 14, 30, 28, 8, 2, SNOW); }
    },
  },
  {
    id: 'family', age: 58, dur: 10.2, caption: '手術には、家族の名前がいる。\n「一時間ください」', ...OUT, sky: MOSS, ink: SNOW,
    line: (t, v) => needle(v, 0, -172, 0, 0.6 * waits(t, 0.4, 2.7), t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, MOSS); box(ctx, -wide(v), 30, wide(v) * 2, 180, 0, LEAF); box(ctx, -wide(v), 24, wide(v) * 2, 8, 0, INK); clockFace(ctx, 40, -218, 62, 11.4 + ramp(t, 4.6, 7)); floor(ctx, v, 206, DEEP); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const back = t > 7; const g = trip(t, [3.4, 4.8], [-30, -900], 372, LEG); const b = trip(t, [7, 8.2], [-900, -30], 372, LEG); const w = back ? b : g; const go = t > 3.3 && !back; const face = go ? -1 : 1;
      person(ctx, { ...LOOKS.nurse, x: 260, y: 234, h: 346, face: -1, near: t < 3.2 ? [24, -56] : t > 8.6 ? [22, -58] : [10, -42], sing: talk(t, 0.5, 1.4), nod: t > 8.6 ? 0.16 : 0, smile: t > 8.4 ? 0.8 : 0, hold: t < 3.2 ? () => { paper(ctx, 166, 26, 66, 84); box(ctx, 144, 0, 44, 6, 0, INK); box(ctx, 144, 14, 36, 6, 0, INK); box(ctx, 142, 34, 48, 26, 0, INK); box(ctx, 146, 38, 40, 18, 0, SNOW); } : undefined, t }); box(ctx, 300, 96, 300, 150, 4, INK); box(ctx, 292, 88, 320, 16, 3, SNOW);
      person(ctx, { ...LOOKS.late, side: true, x: w.x - face * 104, walk: w.walk, going: w.going, y: 238, h: 350, face, near: go ? [22, -54] : [14, -48], sing: go ? 0.5 : 0, lean: w.going * 0.2, smile: back ? 0.4 : 0, t }); person(ctx, { ...LOOKS.kogaOld, robe: SNOW, trim: INK, side: true, x: w.x + 30, walk: w.walk, going: w.going, y: 236, h: 372, face, near: back ? reach(t, 8.2, 8.7, [14, -46], [25, -60]) : t < 3.2 ? [16, -56] : [14, -46], lean: w.going * 0.14, sing: talk(t, 1.8, 3), smile: back ? 0.8 : 0.1, hold: back ? () => { const [x, y] = at(w.x + 30, 236, 372, 1, reach(t, 8.2, 8.7, [14, -46], [25, -60])); paper(ctx, x + 20, y - 8, 58, 74); disc(ctx, x + 32, y + 12, 9, MOSS); box(ctx, x, y - 30, 38, 6, 0, INK); } : undefined, t });
    },
  },
  {
    id: 'backs', age: 61, dur: 12.6, caption: '見られると、上がる値札。\n母は、背中をむけた。', ...OUT, sky: FERN,
    line: (t, v) => needle(v, -290, 14, (priceAt(t) - 980) / 4200, 0.3 * during(t, 3, 8.6) + 1.4 * during(t, 8.9, 9.6, 0.2), t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, FERN); for (let i = -6; i < 8; i++) box(ctx, i * 150, -400, 6, 610, 0, LEAF); floor(ctx, v, 206, MOSS); const p = priceAt(t); const last = PRICES.findLast(([s]) => t >= s)!; const i = PRICES.indexOf(last); const flash = i > 0 && p > PRICES[i - 1]![1] && t - last[0] < 0.5 ? 1 : 0; box(ctx, -400, 40, 210, 200, 4, INK); box(ctx, -392, 48, 194, 60, 0, SNOW); fish(ctx, -300, 74, 1.5, 0, LEAF); box(ctx, -302, -150, 12, 190, 0, INK); tag(ctx, -296, -152, 206, String(p), flash);
      // The eye that counts who looks.
      box(ctx, -330, -268, 68, 44, 10, INK); disc(ctx, -296, -246, 15, SNOW); disc(ctx, -296 + (t > 2.2 && t < 8.6 ? 6 * Math.sin(t * 3) : 3), -246, 7, INK); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const turned = t > 8.6; const who = [{ l: LOOKS.maOld, x: -112, h: 330, from: -1, turn: 2.4 }, { l: LOOKS.kogaOld, x: -8, h: 370, from: -1, turn: 3 }, { l: { ...extra(4), look: { ...extra(4).look, lines: 1 } }, x: 100, h: 320, from: 3.7, turn: 5 }, { l: extra(2), x: 204, h: 366, from: 5, turn: 6.3 }, { l: extra(3), x: 304, h: 340, from: 5.9, turn: 7.1 }];
      for (const [i, p] of who.entries()) { if (t < p.from) continue; const w = trip(t, [p.from, p.from + 0.9], [i ? 900 : p.x, p.x], p.h, LEG); const away = t > p.turn && !turned; person(ctx, { ...p.l, side: true, x: p.from < 0 ? p.x : w.x, walk: p.from < 0 ? undefined : w.walk, going: p.from < 0 ? 0 : w.going, y: 234 + (i % 2) * 8, h: p.h, face: away ? 1 : -1, near: turned ? [21, -98 + Math.sin(t * 9 + i) * 4] : away ? ([[-9, -46], [9, -89], [16, -66], [9, -89], [-9, -46]] as const)[i]! : i === 0 && t > 1 && t < 2.2 ? [18, -76] : [14, -58], far: turned ? [17, -94 + Math.cos(t * 9 + i) * 4] : away && i !== 2 ? [-7, -44] : [8, -42], rise: away ? 1 - [0, 0.14, 0, 0.5, 0.16][i]! : 1, lean: turned ? 0.18 : away ? [0.05, 0.16, 0.2, 0.1, 0.22][i]! : 0.14, nod: away ? (i === 0 && t > 7.6 ? -0.2 : 0.22) : -0.12, shut: away && i < 2 ? 1 : 0, sing: turned && t > 9 ? (i === 3 ? 0.9 : 0.5) : 0, smile: i === 3 && t > 9.4 ? 1 : i === 0 && t > 9 ? -0.8 : 0, t }); }
    },
  },
  {
    id: 'two', age: 64, dur: 9.8, caption: '相棒のフォンと、売り値を書く。\nせーの、であける。', ...IN,
    line: (t, v) => needle(v, 0, -164, 0.11 * ramp(t, 4.6, 5) - 0.11 * ramp(t, 7, 7.4), t < 7 ? waits(t, 0.8, 4.6) : Math.exp(-(t - 7) * 2), t),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; shop(ctx, v); box(ctx, 0, -wide(v) - 900, wide(v) + 40, 966 + wide(v), 0, MOSS); box(ctx, 330 - 70, -310, 180, 170, 2, INK); box(ctx, 330 - 62, -302, 164, 154, 0, FERN); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const write = t < 3.4; const open = ramp(t, 4.4, 4.8); const crush = ramp(t, 6.6, 7.1); for (const s of [-1, 1] as const) { chair(ctx, s * 262, 240, 92, s === -1 ? 1 : -1); const l = s < 0 ? LOOKS.late : LOOKS.fonOld; person(ctx, { ...l, side: true, x: s * 252, y: 148, h: s < 0 ? 356 : 350, sit: true, chair: 24, face: s < 0 ? 1 : -1, near: write ? [28 + Math.sin(t * 17 + s) * 1.6, -30] : t < 4.4 ? [27, -32] : s < 0 && crush > 0 ? [27, -42] : [27, -48], far: [24, -28], nod: write ? 0.26 : t > 5 ? 0.05 : -0.02, smile: s > 0 ? (t > 7.4 ? 0.5 : -0.2) : t > 7.2 ? 0.5 : 0, sing: s > 0 && t > 5.2 && t < 6 ? 0.6 : 0, t }); }
      box(ctx, -190, 58, 380, 18, 5, INK); box(ctx, -182, 61, 364, 8, 3, SNOW); box(ctx, -150, 76, 16, 164, 0, INK); box(ctx, 134, 76, 16, 164, 0, INK);
      // Three heaps of money and two.
      for (const s of [-1, 1]) { const x = s * 92; if (open <= 0) { box(ctx, x - 50, 48, 100, 12, 1, INK); box(ctx, x - 46, 50, 92, 7, 0, SNOW); continue; } if (s < 0 && crush >= 1) { poly(ctx, [[x - 26, 56], [x - 30, 30], [x - 8, 16], [x + 20, 22], [x + 28, 44], [x + 12, 57]], INK); poly(ctx, [[x - 19, 50], [x - 22, 32], [x - 6, 24], [x + 15, 28], [x + 21, 43], [x + 9, 51]], SNOW); continue; } const h = 118 * open * (s < 0 ? 1 - crush * 0.6 : 1); paper(ctx, x, 54 - h / 2, 104, h); if (open > 0.7) for (let i = 0; i < (s < 0 ? 3 : 2); i++) { const y = 54 - (h * (i + 0.6)) / 3.3; disc(ctx, x - 22, y, 13, INK); disc(ctx, x, y, 13, INK); disc(ctx, x + 22, y, 13, INK); } }
    },
  },
  {
    id: 'half', age: 67, dur: 9.8, caption: '母が亡くなる。前の日に、\n台のもう半分を貸していた。', ...OUT, ink: INK,
    line: (_, v) => needle(v, -120, -22, 0, 0, 0),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); sea(ctx, v, 20, t, LEAF); disc(ctx, 40, -130, 40, LEAF); awning(ctx, v, -250); floor(ctx, v, 200, FERN); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const give = during(t, 2.4, 5.8, 0.5); const no = t > 3.6 && t < 7;
      person(ctx, { ...extra(1), robe: SNOW, trim: INK, x: 196, y: 236, h: 346, face: -1, near: no ? [22, -56 + Math.sin(t * 7) * 3] : [14, -48], far: [8, -46], nod: no ? Math.sin(t * 6) * 0.09 : 0, sing: talk(t, 3.6, 5), t });
      stall(ctx, 60, 74, 620, 0); for (let i = 0; i < 3; i++) fish(ctx, 250 + (i % 2) * 74 - i * 20, 50 - i * 15, 0.85, 0.1 * i, i % 2 ? SNOW : LEAF);
      // Her apron on the empty half.
      poly(ctx, [[-214, 66], [-60, 66], [-52, 78], [-66, 172], [-196, 176], [-222, 78]], INK); poly(ctx, [[-206, 72], [-68, 72], [-62, 82], [-74, 164], [-190, 168], [-212, 82]], FERN); for (let i = 0; i < 12; i++) disc(ctx, -190 + (i % 4) * 36, 92 + Math.floor(i / 4) * 27, 5, INK); rod(ctx, [-60, 70], [-20, 104], 7, INK);
      const over = t > 6.5; const q = over ? trip(t, [6.7, 7.7], [-20, -136], 366, LEG) : trip(t, [0.4, 1.8], [-900, -20], 366, LEG); const w = trip(t, [0.2, 2.4], [-1000, -330], 346, LEG); const bow = ramp(t, 4.8, 6.2);
      person(ctx, { ...LOOKS.late, side: true, x: w.x, walk: w.walk, going: w.going, y: 252, h: 346, face: 1, near: t > 2.8 ? reach(t, 2.8, 3.5, [10, -44], [28, -52]) : [10, -44], far: t > 4.4 ? [31, -52] : undefined, lean: bow * 0.62, nod: 0.2 + bow * 0.4, shut: bow, smile: -0.2, t });
      person(ctx, { ...LOOKS.quanOld, side: true, x: q.x, walk: q.walk, going: q.going, y: 250, h: 366, face: over ? -1 : 1, near: over ? reach(t, 7.6, 8.2, [10, -44], [27, -64 + Math.sin(t * 5) * 1.5]) : give > 0 ? [lerp(12, 28, give), -56] : [10, -44], lean: over ? 0.1 * ramp(t, 7.6, 8.2) : 0, nod: over ? 0.2 : 0, sing: talk(t, 2.4, 3.4), smile: -0.4, hold: give > 0.1 && !over ? () => { const [x, y] = at(q.x, 250, 366, 1, [lerp(12, 28, give), -56]); box(ctx, x - 4, y - 24, 62, 34, 2, INK); box(ctx, x, y - 20, 54, 26, 1, SNOW); } : undefined, t });
    },
  },
  {
    id: 'low', age: 70, dur: 10.4, caption: '工場のサイレンは、もう鳴らない。\n「きょうは高いな」', ...OUT,
    line: (t, v) => needle(v, 200, -150, 0, t < 5 ? 0 : 0.8 * during(t, 5, 8.6), t * 1.8),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); box(ctx, 20, -170, 1400, 380, 0, FERN); for (let i = 0; i < 8; i++) poly(ctx, [[20 + i * 150, -170], [20 + i * 150, -230], [170 + i * 150, -170]], INK); for (let i = 0; i < 5; i++) { box(ctx, 90 + i * 170, -90, 110, 110, 2, INK); box(ctx, 98 + i * 170, -82, 94, 94, 0, SNOW); } rod(ctx, [200, -200], [200, -300], 11, INK); poly(ctx, [[206, -302], [136, -344], [136, -250], [206, -286]], INK); box(ctx, 126, -346, 10, 98, 0, MOSS); poly(ctx, [[170, -318], [196, -330], [214, -322], [230, -326], [212, -308], [186, -306]], INK); if (t < 6.4) disc(ctx, 172, -322, 7, INK); floor(ctx, v, 206, LEAF); clockFace(ctx, 330, -258, 38, 12); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const laugh = t > 5; const s = laugh ? Math.abs(Math.sin(t * 9)) * 5 * during(t, 5, 8.8) : 0;
      const fold = during(t, 5.6, 9.4, 0.5); const c = trip(t, [7, 8], [-40, -84], 368, LEG);
      person(ctx, { ...LOOKS.rin, side: true, x: -390, y: 240, h: 350, face: 1, rise: 1 - fold * 0.9, near: fold > 0.2 ? [15, -16 - Math.abs(Math.sin(t * 9)) * 16] : laugh ? [12, -84] : [8, -42], far: fold > 0.2 ? [6, -34] : undefined, lean: fold * 0.3 + s * 0.012, sing: laugh ? 0.85 : 0, smile: laugh ? 1 : 0, shut: fold, nod: laugh ? -0.12 : 0, t });
      person(ctx, { ...LOOKS.old, side: true, x: -250, y: 242, h: 342, face: 1, near: laugh ? [10, -48] : [8, -42], far: laugh ? [-16, -50] : undefined, lean: laugh ? -0.2 * during(t, 5.2, 6.8, 0.4) + 0.4 * during(t, 7, 9.2, 0.4) + s * 0.01 : 0, sing: t > 5.4 ? 0.7 * during(t, 5.4, 9) : 0, shut: during(t, 5.6, 9), smile: laugh ? 0.9 : -0.1, nod: t < 5 ? -0.1 : -0.1 * during(t, 5.2, 6.8, 0.4), t });
      person(ctx, { ...LOOKS.kogaOld, side: true, stoop: 0.4, x: t > 7 ? c.x : -40, walk: t > 7 ? c.walk : undefined, going: t > 7 ? c.going : 0, y: 238, h: 368, face: t > 6.4 ? -1 : 1, near: t < 1.2 ? [10, -44] : t < 5 ? reach(t, 1.2, 1.8, [10, -44], [25, -98 + Math.sin(t * 5) * 3]) : t > 8 ? [20, -58] : [10, -44], far: t > 1 && t < 4.8 ? [2, -90] : t > 6.4 ? [17, -56] : undefined, nod: t < 5 ? -0.34 : 0, sing: talk(t, 2.6, 3.8, 6), smile: t > 6.8 ? 1 : 0.2, t });
    },
  },
  {
    id: 'aisle', age: 74, dur: 11.8, caption: '夫が亡くなる。村へ行く切符は、\n二枚、もう買ってあった。', ...IN, ink: SNOW,
    line: (t, v) => needle(v, 0, -170, 0, 0.05, t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, FERN); box(ctx, -wide(v), -430, wide(v) * 2, 170, 0, SNOW); box(ctx, -wide(v), -262, wide(v) * 2, 8, 0, INK); for (const x of [-560, -430, 430, 560]) { box(ctx, x - 34, -220, 68, 92, 30, INK); box(ctx, x - 26, -212, 52, 76, 24, DAY); } poly(ctx, [[-60, -254], [60, -254], [110, 1300], [-110, 1300]], DEEP); for (const s of [-1, 1]) { seat(ctx, s * 420, 110); seat(ctx, s * 204, 110); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const gone = t > 5.75; for (const s of [-1, 1]) cushion(ctx, s * 420, 110);
      person(ctx, { ...LOOKS.old, x: -204, y: 116, h: 356, sit: true, face: 1, near: gone ? (t > 7.6 ? reach(t, 7.6, 8.6, [15, -22], [30, -26]) : [15, -20]) : t > 1.4 ? [28, -34] : [14, -20], far: [-13, -20], nod: t > 6 ? 0.1 : 0, sing: talk(t, 1.2, 2), smile: gone ? 0 : 0.6, t }); if (!gone) person(ctx, { ...LOOKS.kogaOld, x: 204, y: 116, h: 378, sit: true, face: -1, near: t > 1.8 ? [26, -32] : [14, -18], far: [-13, -18], sing: talk(t, 2.1, 3), smile: 0.7, t }); cushion(ctx, -204, 110); cushion(ctx, 204, 110);
      if (gone) { rod(ctx, [130, 106], [196, 118], 9, SNOW); rod(ctx, [280, 106], [212, 118], 9, SNOW); box(ctx, 190, 108, 30, 22, 4, INK); }
      // The trolley comes down the aisle, straight at us; behind it the seat is empty.
      const k = clamp01((t - 2.9) / 3.4); if (k > 0 && k < 1) { const z = 0.42 + 9 * k ** 4; const y = lerp(60, 300, Math.min(1, k * 1.3)); const w = 150 * z; if (k < 0.72) person(ctx, { ...LOOKS.nurse, robe: INK, trim: SNOW, x: 0, y: y - 8, h: 330 * z, face: 1, near: [10, -46], far: [-10, -46], t }); box(ctx, -w / 2 - 6, y - 178 * z, w + 12, 178 * z + (k > 0.6 ? 900 : 0), 6 * z, INK); box(ctx, -w / 2 + 4, y - 168 * z, w - 8, 160 * z + (k > 0.6 ? 900 : 0), 4 * z, SNOW); for (let i = 0; i < 3; i++) box(ctx, -w / 2 + 14 * z, y - (150 - i * 48) * z, w - 28 * z, 34 * z, 3 * z, i % 2 ? FERN : LEAF); }
    },
  },
  {
    id: 'last', age: 81, dur: 12, caption: '「来月の切符、いくらなら買う」\n「考えておく」', ...IN, sky: NIGHT, ink: SNOW,
    // Nobody ever says it: it goes on.
    line: (t, v) => needle(v, -330, 30, 0.01, t < 2.2 ? 0.05 : lerp(waits(t, 2.2, 99), 0.5, ramp(t, 7, 9)), t),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; const dawn = t > 8.2; sky(ctx, v, MOSS); box(ctx, 0, -wide(v) - 900, wide(v) + 40, 4000, 0, t < 5.6 ? LEAF : NIGHT); floor(ctx, v, 210, NIGHT); box(ctx, -196, -320, 170, 170, 2, INK); box(ctx, -188, -312, 154, 154, 0, dawn ? DAY : NIGHT); if (!dawn) for (let i = 0; i < 9; i++) disc(ctx, -178 + rand(i) * 134, -300 + rand(i + 5) * 120, 3.4, SNOW); box(ctx, -115, -320, 8, 170, 0, INK); box(ctx, -430, 114, 180, 12, 2, INK); box(ctx, -418, 126, 14, 100, 0, INK); box(ctx, -276, 126, 14, 100, 0, INK); dial(ctx, -330, 30, 54); const [x, y] = panOf(-330, 30, 54); box(ctx, x - 34, y - 14, 72, 24, 2, INK); box(ctx, x - 30, y - 10, 64, 16, 1, SNOW); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; hub(ctx, -330, 30, 54); box(ctx, -7, -1200, 14, 2600, 0, INK); const off = t > 5.6; const asleep = ramp(t, 7.4, 8.6);
      chair(ctx, -152, 236, 92, 1, INK); person(ctx, { ...LOOKS.old, side: false, x: -146, y: 144, h: 346, sit: true, chair: 24, face: 1, near: off ? reach(t, 5.8, 6.6, [8, -47], [16, -18]) : [8, -47], far: [15, -18], call: !off, sing: talk(t, 1, 2.2, 6), nod: asleep * 0.34, shut: asleep, smile: 0.5, t: t > 9 ? 9 : t });
      if (t < 5.6) { box(ctx, 290, 104, 110, 12, 2, INK); box(ctx, 338, 116, 14, 120, 0, INK); phone(ctx, 344, 104, 0, t, true); person(ctx, { ...LOOKS.fonOld, x: 190, y: 236, h: 346, face: -1, near: [8, -84], far: [10, -42], call: true, sing: talk(t, 4.3, 5.1, 6), nod: during(t, 2.6, 4.2) * 0.12, smile: t > 4.2 ? 0.5 : 0, t }); }
    },
  },
  {
    id: 'end', dur: 11, caption: '', ...OUT, sky: LEAF,
    // The one time it comes to rest by itself.
    line: (t, v) => needle(v, 0, -46, 0.1 * ramp(t, 2, 2.4), t < 2 ? 0.05 : 1.3 * Math.exp(-(t - 2) * 0.42) * (1 - ramp(t, 8, 9.4)), t),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; sky(ctx, v, LEAF); floor(ctx, v, 200, MOSS); boat(ctx, -470, 190, 1.35, 1, undefined, FERN); dial(ctx, 0, -46, 78); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; hub(ctx, 0, -46, 78); const [x, y] = panOf(0, -46, 78); const drop = lerp(-90, 0, ramp(t, 1.4, 2)); poly(ctx, [[x - 46, y + 12 + drop], [x - 52, y - 30 + drop], [x - 14, y - 52 + drop], [x + 14, y - 52 + drop], [x + 52, y - 30 + drop], [x + 46, y + 12 + drop]], INK); poly(ctx, [[x - 38, y + 5 + drop], [x - 43, y - 26 + drop], [x - 10, y - 45 + drop], [x + 10, y - 45 + drop], [x + 43, y - 26 + drop], [x + 38, y + 5 + drop]], SNOW); box(ctx, x - 14, y - 60 + drop, 28, 12, 3, MOSS);
      const away = t > 3; const shell = (i: number): Pt => [21 + Math.sin(t * 5 + i * 1.7) * 2.2, -30 + Math.cos(t * 5 + i * 1.7) * 1.6]; const seats = [{ l: LOOKS.quanOld, p: -330, f: 1, h: 356 }, { l: extra(7), p: -196, f: 1, h: 320 }, { l: LOOKS.rin, p: 182, f: -1, h: 330 }, { l: LOOKS.fonOld, p: 320, f: -1, h: 344 }] as const;
      for (const [i, s] of seats.entries()) { const rin = i === 2; const far = away && !rin; person(ctx, { ...s.l, side: rin || !far, x: s.p, y: 172, h: s.h, sit: true, chair: 20, face: (far ? -s.f : s.f) as 1 | -1, near: t < 2 && rin ? [30, -70] : far ? [-21 + Math.sin(t * 5 + i) * 2, -30] : shell(i), far: far ? [-18, -28] : [18, -27], nod: far ? -0.06 : rin && away ? -0.14 : 0.2, t }); }
      box(ctx, -410, TABLE, 820, 20, 6, INK); box(ctx, -402, TABLE + 3, 804, 9, 3, SNOW); box(ctx, -370, TABLE + 20, 18, 150, 0, INK); box(ctx, 352, TABLE + 20, 18, 150, 0, INK); beans(ctx, -170, TABLE, 190, t / 14); beans(ctx, 196, TABLE, 150, t / 14); bowl(ctx, -300, TABLE, 92, 0.3 + t / 20); bowl(ctx, 312, TABLE, 92, 0.3 + t / 20);
    },
  },
];

/** From the bowl to the mouth, twice a second, once mother has asked. */
const bite = (t: number): Pt => { const k = t > 2.6 ? Math.max(0, Math.sin(t * 7)) : 0; return [lerp(18, 11, k), lerp(-29, -45, k)]; };
/** The boat of `boat`: away over the river and round to the left, again and again. */
function turning(t: number): { x: number; y: number; s: number; way: 1 | -1; lean: number } { const q = Math.max(0, t - 1) * 1.15 - 1.1; const x = 40 + Math.sin(q) * 270; const y = 118 - Math.cos(q) * -34; return { x, y, s: 0.84 + (y - 84) / 340, way: Math.cos(q) >= 0 ? 1 : -1, lean: Math.cos(q) * 0.06 }; }

/** Two notes that rub while a price is waited for, and one low bell when it is said. She never gets the bell at the end of the last call; the end has the whole tune. */
const G = 174.6;
const hz = (semis: number) => G * 2 ** (semis / 12);
const TUNE = [[0, 0], [1, 2], [1.5, 5], [3, 7], [4, 9], [4.5, 7], [6, 5], [7, 2], [7.5, 5], [9, 0]] as const;
function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const from = (id: string) => starts[shots.findIndex((s) => s.id === id)]!;
  const notes: Note[] = [];
  const add = (id: string, s: number, kind: Note['kind'], n: number, len: number, gain: number) => notes.push({ at: from(id) + s, kind, hz: hz(n), len, gain });
  const sing = (id: string, s: number, beat: number, gain = 0.1, n: number = TUNE.length, up = 0) => TUNE.slice(0, n).forEach(([d, q]) => add(id, s + d * beat, 'pluck', q + up, 1.3, gain));
  const hit = (id: string, times: readonly number[], f = 160, gain = 0.12) => times.forEach((s) => notes.push({ at: from(id) + s, kind: 'knock', hz: f, len: 0.09, gain }));
  /** The needle: two plucks a half tone apart, closer together the longer it takes. */
  const hold = (id: string, a: number, b: number, said = true) => { let s = a; let i = 0; while (s < b - 0.1) { add(id, s, 'pluck', i % 2 ? 13 : 12, 0.35, 0.05); s += lerp(0.46, 0.2, clamp01((s - a) / Math.max(1, b - a))); i++; } if (said) { add(id, b, 'bell', 0, 2.4, 0.15); add(id, b, 'pluck', 12, 1.6, 0.1); } };
  sing('title', 0.7, 0.5, 0.1); hit('title', [3.1], 90, 0.22);
  hold('market', 2.6, 7.3); hit('market', [8.1], 110, 0.18); add('market', 8.7, 'pluck', 12, 1, 0.1); add('market', 9, 'pluck', 16, 1, 0.1);
  for (const [s, n] of [[0.8, -12], [3.4, -13], [6, -15]] as const) add('fish', s, 'hum', n, 2.7, 0.07);
  sing('scale', 3, 0.42, 0.1, 9); hit('scale', [3], 200, 0.1);
  hold('ask', 1.8, 8.5); for (let s = 2.5; s < 7.4; s += 0.21) notes.push({ at: from('ask') + s, kind: 'cut', hz: 2100, len: 0.05, gain: 0.025 });
  hit('stall', Array.from({ length: 7 }, (_, i) => 1.5 + i * 0.42), 240, 0.13); sing('stall', 1.5, 0.21, 0.09, 10, 12); hit('stall', [6, 6.5, 7.1, 7.6, 8.1], 120, 0.12);
  hold('factory', 2.4, 5.9, false); add('factory', 5.95, 'pluck', 5, 1.2, 0.1); hold('factory', 6.6, 9);
  hit('keys', Array.from({ length: 5 }, (_, i) => 0.9 + i * 0.36), 900, 0.09); hit('keys', [6.1, 7.4], 130, 0.16); add('keys', 7.45, 'hum', 11, 2.4, 0.13); add('keys', 7.5, 'hum', 11.2, 2.3, 0.08);
  sing('boat', 0.9, 0.7, 0.09, 10); hit('boat', [3.2, 6], 100, 0.08);
  for (let s = 1; s < 5; s += 0.5) hit('crane', [s], 420, 0.05); add('crane', 1, 'hum', -12, 3.8, 0.06); sing('crane', 5.6, 0.36, 0.1, 8);
  for (const s of [2.6, 2.68, 2.76, 2.84, 2.92, 3, 3.08]) add('phone', s, 'pip', 31, 0.07, 0.05); hold('phone', 3.8, 8.7); hold('pay', 2.3, 9.2);
  hold('family', 0.4, 2.7); for (let i = 0; i < 9; i++) hit('family', [3.5 + i * 0.16, 7 + i * 0.15], 180, 0.06); sing('family', 4.7, 0.27, 0.09, 8, 12); add('family', 8.7, 'bell', 0, 2, 0.13);
  for (const [i, [s, p]] of PRICES.entries()) if (i) add('backs', s, 'pip', p > PRICES[i - 1]![1] ? 24 : 24 - i, 0.09, 0.06); add('backs', 3, 'hum', -12, 5.4, 0.06); hit('backs', [8.6], 70, 0.25); add('backs', 8.92, 'bell', 13, 1.4, 0.14); add('backs', 8.95, 'bell', 6, 1.4, 0.12); sing('backs', 9.8, 0.22, 0.1, 8, 12);
  hold('two', 0.8, 4.6); hit('two', [6.7, 6.8, 6.95], 700, 0.06); add('two', 7.2, 'pluck', 5, 1.4, 0.1);
  add('half', 0.6, 'hum', -12, 3.6, 0.07); add('half', 4.6, 'hum', -10, 4, 0.06); sing('half', 1.4, 0.8, 0.07, 9);
  add('low', 2.6, 'pluck', 11, 0.8, 0.07); sing('low', 5.1, 0.32, 0.12, 10, 12);
  sing('aisle', 0.6, 0.62, 0.09, 6); for (let s = 3; s < 5; s += 0.17) hit('aisle', [s], 300, 0.035 + (s - 3) * 0.025); add('aisle', 5.6, 'hum', -12, 4.6, 0.06); for (const [s, n] of [[7.6, 7], [8.8, 5], [10, 2]] as const) add('aisle', s, 'pluck', n, 2, 0.08);
  hold('last', 2.2, 6.2, false); for (const s of [7, 8, 9.1, 10.3, 11.3]) add('last', s, 'pluck', s === 8 || s === 10.3 ? 13 : 12, 1.2, 0.05); add('last', 8.2, 'hum', -12, 3, 0.05);
  hit('end', [2], 90, 0.2); sing('end', 2.4, 0.74, 0.11); add('end', 9.2, 'bell', 0, 1.7, 0.14);
  return notes.toSorted((x, y) => x.at - y.at);
}

/** A wide screen comes nearer than an upright phone (see edna.ts). */
const NEARER: Readonly<Record<string, number>> = { title: 1.12, crane: 1.06, aisle: 1.38, end: 1.12, backs: 1.16, low: 1.12, boat: 1.14 };
const nearer = (all: readonly Shot[]): readonly Shot[] => all.map((s) => ({ ...s, cam: (t, v) => { const c = s.cam?.(t, v) ?? { x: 0, y: 0, zoom: 1.03 }; if (v.hw < v.hh * 1.3) return c; return { x: c.x, y: c.y + 6, zoom: Math.min(Math.max(c.zoom, 2), c.zoom * (NEARER[s.id] ?? 1.34)) }; } }));

export const thu: Film = {
  slug: 'nguyen-thi-thu', title: 'トゥーの81年', pitch: '値段を聞かれたら、黙って手を動かす人の一生。先に言ったほうが負けです。だれかが値段を言うまで、秤の針がゆれています。', born: 2006,
  shots: withFaces(nearer(withMoves(shots, THU_MOVES, THU_ENTER)), THU_FACES), notes: score(),
  air: { title: { sea: 0.4 }, market: { sea: 0.3 }, fish: { sea: 0.6 }, scale: { sea: 0.3 }, stall: { sea: 0.3 }, boat: { river: 0.4 }, crane: { sea: 0.5 }, half: { sea: 0.4 }, last: { insects: 0.2 } },
};
