import { MARGIN, lerp, ramp, type Close, type View } from './engine';
import { closeup, sideways, fill, near } from './closeup';
import { box, disc, poly, type Ctx } from './kit';
import { LOOKS, NIGHT, PENCIL, RED, STRAIT, circled, page, wallClock, wide, write } from './sevim-props';

const top = (v: View) => -v.hh - MARGIN;
/** A shoe from the side, heel at (x, y), the toe toward `way`; `toe` lifts it. */
function shoe(ctx: Ctx, x: number, y: number, way: 1 | -1, turn: number, colour: string, sole: string, heel: number, leg: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(way, 1); ctx.rotate(turn); box(ctx, 6, -700, 128, 610, 20, leg);
  ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(-6, -118); ctx.quadraticCurveTo(60, -78, 134, -122); ctx.quadraticCurveTo(200, -60, 318, -44); ctx.quadraticCurveTo(352, -30, 344, -8); ctx.lineTo(120, -heel * 0.4); ctx.lineTo(0, -heel); ctx.closePath(); ctx.fill();
  poly(ctx, [[-2, -heel - 2], [62, -heel * 0.75], [48, 0], [6, 0]], sole); box(ctx, 118, -12, 230, 13, 5, sole); ctx.restore();
}
/** Four fingers round something from the right, the arm going out of the picture. */
function grip(ctx: Ctx, x: number, y: number, skin: string, sleeve: string) {
  box(ctx, x + 120, y - 70, 1600, 180, 40, sleeve); box(ctx, x + 60, y - 56, 150, 152, 54, skin);
  for (let i = 0; i < 4; i++) { box(ctx, x - 66 + i * 5, y - 58 + i * 39, 172, 35, 17, skin); box(ctx, x - 40, y - 26 + i * 39, 130, 4, 2, 'rgba(60,20,14,0.35)'); }
}
/** A fist from the left against the back of a seat. */
function fist(ctx: Ctx, x: number, y: number, skin: string, sleeve: string) {
  box(ctx, x - 1700, y - 84, 1500, 176, 50, sleeve); box(ctx, x - 230, y - 66, 120, 140, 40, skin); box(ctx, x - 170, y - 96, 170, 196, 58, skin);
  for (let i = 0; i < 4; i++) { box(ctx, x - 60, y - 92 + i * 46, 66, 42, 19, skin); box(ctx, x - 58, y - 52 + i * 46, 56, 4, 2, 'rgba(60,20,14,0.35)'); } box(ctx, x - 150, y - 30, 104, 44, 21, '#bd8a6b');
}

/** What her deaf side cannot hear: the window on the left, from her seat. Twice the same picture, once with a scooter in it and once without. */
function leftWindow(ctx: Ctx, v: View, t: number, scooter?: number) {
  const w = wide(v); fill(ctx, v, '#dcd9c6'); box(ctx, -w, 20, w * 2, 130, 0, '#4b8788'); box(ctx, -w, 130, w * 2, 60, 0, '#c9b48c');
  for (let i = -6; i < 7; i++) box(ctx, i * 260 - ((t * 420) % 260), 96, 40, 94, 4, '#b39c74');
  box(ctx, -w, 190, w * 2, 900, 0, '#66646a'); for (let i = -6; i < 7; i++) box(ctx, i * 330 - ((t * 900) % 330), 262, 170, 14, 0, '#e9e2cf');
  if (scooter !== undefined) {
    ctx.save(); ctx.translate(scooter, 300); ctx.scale(2.1, 2.1);
    for (const q of [-62, 62]) { disc(ctx, q, -26, 30, '#201c20'); disc(ctx, q, -26, 13, '#cfc8ba'); }
    poly(ctx, [[-74, -34], [-40, -78], [40, -70], [72, -32]], '#3f6f8f'); poly(ctx, [[52, -40], [70, -44], [58, -122], [44, -118]], '#201c20');
    poly(ctx, [[-34, -74], [10, -74], [22, -146], [-22, -150]], RED); poly(ctx, [[4, -142], [18, -128], [58, -112], [56, -100], [2, -112]], '#a5301f'); poly(ctx, [[-20, -80], [24, -82], [36, -36], [20, -34], [8, -62], [-20, -60]], '#2c3550');
    disc(ctx, 4, -174, 25, LOOKS.kemalOld.skin); disc(ctx, 0, -182, 28, '#f0b323'); box(ctx, -8, -184, 36, 14, 4, '#201c20'); ctx.restore();
  }
  // The frame of the bus, and the back of the seat under it.
  box(ctx, -w, top(v), w * 2, -top(v) - 330, 0, '#f0b323'); box(ctx, -w, -342, w * 2, 14, 0, '#c98f17'); box(ctx, -w, 356, w * 2, 900, 0, '#f0b323'); box(ctx, -w, 356, w * 2, 14, 0, '#c98f17');
  for (const q of [-1, 1]) box(ctx, q < 0 ? -w : 470, top(v), w - 470, 3000, 0, '#7e93a0');
}
/** Her hand from the seat beside the driver, pointing at the road; `loose` 0–1 lets go of what it was saying. */
function pointing(ctx: Ctx, x: number, y: number, turn: number, loose: number, skin: string, sleeve: string) {
  const line = 'rgba(60,20,14,0.35)';
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); box(ctx, 150, -84, 1500, 176, 40, sleeve); box(ctx, 150, -84, 34, 176, 14, '#a5301f'); box(ctx, 60, -58, 130, 124, 40, skin); box(ctx, -90, -78, 200, 158, 58, skin);
  // The pointing finger, from its knuckle; then the three that were folded.
  ctx.save(); ctx.translate(-66, -52); ctx.rotate(-loose * 0.95); box(ctx, -170, -22, 190, 44, 22, skin); box(ctx, -164, -14, 24, 24, 10, '#e9c4ab'); ctx.restore();
  for (let i = 2; i >= 0; i--) { ctx.save(); ctx.translate(-52 + i * 4, -8 + i * 38); ctx.rotate(-loose * (0.75 - i * 0.12)); box(ctx, lerp(-52, -126 + i * 12, loose), -19, lerp(74, 150 - i * 12, loose), 40, 19, skin); box(ctx, lerp(-44, -110, loose), 19, lerp(60, 120, loose), 4, 2, line); ctx.restore(); }
  ctx.save(); ctx.translate(18, 58); ctx.rotate(lerp(0.12, -0.3, loose)); box(ctx, -96, -20, 120, 42, 21, '#bd8a6b'); ctx.restore(); ctx.restore();
}

/** The faces of Sevim's film, by the id of the shot; and shoes, a page, a fist. */
export const SEVIM_FACES: Readonly<Record<string, readonly Close[]>> = {
  enough: [{ from: 4, to: 5.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#6d5140'); box(ctx, -wide(v), -330, wide(v) * 2, 300, 0, '#c4d6cd'); box(ctx, 250, top(v), 40, 3000, 0, '#eee3c9');
    closeup(ctx, { ...LOOKS.kid3, grown: 0.04, x: 0, y: 20, s: near(k, 2.6, 2.75), turn: -0.08, tip: -0.35, gaze: [-0.4, -0.35], worry: -0.7, sing: 0.12 + 0.7 * Math.abs(Math.sin((t - 4) * 5)), smile: -0.1, lit: 1, t: 2 });
  } }],
  // She whispers; it is what made her sister afraid.
  white: [{ from: 3.9, to: 5.7, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#5a566a'); box(ctx, -760, -420, 330, 330, 0, '#efe2c4'); box(ctx, -740, -400, 290, 290, 0, NIGHT);
    sideways(ctx, { ...LOOKS.gran, x: 0, y: -10, s: near(k, 2.6, 2.8), turn: -0.12, tip: 0.1, gaze: [-0.6, lerp(0.5, 0, ramp(t, 4.7, 4.85))], sing: 0.05 + 0.12 * Math.abs(Math.sin(t * 7)), smile: -0.25, worry: 0.65, tone: NIGHT, dim: 0.16, lit: 1, t: 2 });
  } }],
  fire: [{ from: 5.4, to: 7.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#5b4250'); const s = near(k, 2.6, 2.75);
    sideways(ctx, { ...LOOKS.murat, x: 0, y: -10, s, turn: 0.05, tip: 0, gaze: [0.35, 0], worry: 0.25, smile: 0, sing: 0.1 * Math.abs(Math.sin(t * 6)) * (1 - ramp(t, 6, 6.3)), tone: '#2a1c2c', dim: 0.14, lit: 1, t: 3.2 });
    // The ship burns in both glasses.
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const x = (q * 39 + 3) * s + (i - 1) * 15; const h = 34 + Math.sin(t * 8 + i * 2) * 10 + (i === 1 ? 14 : 0); poly(ctx, [[x - 12, 34], [x - 4, 34 - h * 0.6], [x, 34 - h], [x + 6, 34 - h * 0.5], [x + 12, 34]], i % 2 ? 'rgba(255,193,77,0.85)' : 'rgba(255,138,46,0.8)'); }
  } }],
  // Under the table: he draws his foot back twice, and then somebody has it by the ankle.
  foot: [{ from: 3.7, to: 6.8, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#6d4a44'); box(ctx, -wide(v), 190, wide(v) * 2, 2000, 0, '#a27c64'); for (let i = -6; i < 7; i++) box(ctx, i * 210, 190, 5, 2000, 0, 'rgba(60,30,24,0.3)'); ctx.save(); const z = near(k, 0.92, 1); ctx.scale(z, z);
    const held = t > 5; const flee = held ? 0 : ramp(t, 4.05, 4.18) * (1 - ramp(t, 4.45, 4.6)) + ramp(t, 4.7, 4.82) * (1 - ramp(t, 4.9, 5)); const up = held ? ramp(t, 5.4, 5.8) * (1 - ramp(t, 6.2, 6.28)) : ramp(t, 3.8, 3.95) * (1 - ramp(t, 4.1, 4.18)) + ramp(t, 4.5, 4.66) * (1 - ramp(t, 4.76, 4.84)); const on = held ? ramp(t, 6.2, 6.28) : 0;
    shoe(ctx, 250 + flee * 210, 204, -1, 0, '#201c22', '#0f0d12', 20, '#3b3d4c'); if (held) grip(ctx, 170, lerp(40, -60, ramp(t, 5, 5.2)), LOOKS.kemal.skin, '#3a4a63');
    shoe(ctx, -330 + (held ? 40 : 0), 204 - up * 150 - on * 46, 1, -up * 0.22 + on * 0.06, '#fbf5e8', '#d8c8a4', 64, '#fbf5e8'); if (on > 0.5) for (let i = 0; i < 7; i++) { const g = -2.5 + i * 0.32; ctx.save(); ctx.translate(-8 + Math.cos(g) * 180, 110 + Math.sin(g) * 150); ctx.rotate(g); box(ctx, 0, -5, 54, 10, 5, '#f0b323'); ctx.restore(); }
    box(ctx, -1600, -900, 3200, 560, 0, RED); for (let i = -12; i < 13; i++) box(ctx, i * 120, -900, 12, 560, 0, 'rgba(60,10,20,0.22)'); ctx.restore();
  } }],
  // Her mouth is open, and nothing comes.
  plate: [{ from: 5, to: 6.7, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#7c7686'); box(ctx, 420, -420, 330, 330, 0, '#efe2c4'); box(ctx, 440, -400, 290, 290, 0, '#8795a3');
    closeup(ctx, { ...LOOKS.young, x: 0, y: -10, s: near(k, 2.6, 2.75), turn: 0.05, tip: 0.05, gaze: [lerp(0.2, 0.7, ramp(t, 5.7, 5.85)), lerp(0, 0.35, ramp(t, 5.7, 5.85))], sing: 0.32 * ramp(t, 5.2, 5.5), worry: 0.75, smile: -0.2, lit: 1, t: 2 });
  } }],
  // The coin of one zloty stuck to the page, and her two circles beside it.
  again: [{ from: 4.4, to: 7.4, draw: (ctx, t, k, v) => {
    page(ctx, v, 150, 150); ctx.save(); const z = near(k, 1, 1.07); ctx.scale(z, z); ctx.rotate(-0.03); write(ctx, 'ハンナ', -350, -110, 92); disc(ctx, -254, 74, 74, '#8f9aa3'); disc(ctx, -254, 70, 72, '#cfd6d8'); disc(ctx, -254, 70, 60, '#b9c2c8'); ctx.fillStyle = PENCIL; ctx.font = '800 104px "Hiragino Sans", "Noto Sans JP", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1', -254, 74);
    circled(ctx, -60, 66, 82, 88, 1, PENCIL, 13); circled(ctx, 142, 68, 80, 90, ramp(t, 5.2, 6.2), PENCIL, 13); ctx.restore();
  } }],
  quiet: [{ from: 4.6, to: 6.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#3a3f52'); const hears = ramp(t, 5.3, 5.42);
    // Everybody stands still; she holds her breath to hear a tap from below.
    closeup(ctx, { ...LOOKS.mid, x: 0, y: -10, s: near(k, 2.6, 2.8), tilt: 0.34, turn: 0.1, tip: 0.3, cup: 1, gaze: [lerp(-0.6, 0.5, hears), lerp(0.2, 0.75, hears)], worry: 0.6, sing: 0, smile: lerp(-0.4, 0.05, hears), tone: NIGHT, dim: 0.14, lit: -1, t: 2 }); box(ctx, -wide(v), 392, wide(v) * 2, 900, 0, '#8f8a86'); box(ctx, -wide(v), 392, wide(v) * 2, 18, 0, '#b3aca6');
  } }],
  twice: [{ from: 3.1, to: 4.55, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#7e93a0'); box(ctx, -wide(v), top(v), wide(v) * 2, -top(v) - 260, 0, '#c7d3cf'); const s = near(k, 1, 1.04); ctx.save(); ctx.scale(s, s); box(ctx, 90, -330, 230, 1400, 60, '#5d6f7c'); box(ctx, 90, -330, 60, 1400, 40, '#495964'); const hit = Math.max(0, ...[3.6, 4].map((q) => 1 - Math.abs(t - q) / 0.13)); fist(ctx, lerp(20, 100, hit), 0, LOOKS.kemalOld.skin, LOOKS.kemalOld.robe); ctx.restore();
  } },
  // That is what the two knocks are for.
  { from: 4.5501, to: 6.1, draw: (ctx, t, _, v) => leftWindow(ctx, v, t, lerp(-900, 120, ramp(t, 4.6, 5.5))) }],
  hears: [{ from: 3.5, to: 6.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#cdb58c'); wallClock(ctx, -430, -250, 1.9, 661, t); wallClock(ctx, 440, -270, 1.9, 664, t, '#54392c'); const got = ramp(t, 4, 4.2);
    closeup(ctx, { ...LOOKS.muratOld, x: 0, y: -10, s: near(k, 2.55, 2.75), turn: 0.04, tip: lerp(0.3, -0.05, got), gaze: [t > 5 ? -0.7 : 0, lerp(0.6, 0, got)], shut: t > 4.35 && t < 4.47 ? 1 : t > 4.62 && t < 4.72 ? 1 : 0, worry: lerp(0.1, 0.85, got), smile: lerp(0.1, -0.15, got), sing: 0.08 * got, lit: 1, t: 2 }); disc(ctx, 226, 34, 15, '#e9dcc2'); disc(ctx, 230, 30, 6, '#8f8a80');
  } }],
  // Out of the front window: the road, and what she has to say about it. The hand stops in the middle of a word.
  drive: [{ from: 4.6, to: 7, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#dcd9c6'); const w = wide(v); poly(ctx, [[-w, -70], [-420, -92], [-120, -64], [w, -70], [w, -20], [-w, -20]], '#a9b5a4'); box(ctx, -w, -40, w * 2, 900, 0, '#4b8788'); poly(ctx, [[40, -40], [w, -40], [w, 900], [-w * 0.9, 900]], '#b9a98a'); poly(ctx, [[60, -40], [120, -40], [900, 700], [-820, 700]], '#66646a');
    for (let i = 0; i < 6; i++) { const q = ((t * 0.9 + i / 6) % 1) ** 2.4; const y = -40 + q * 640; const x = 90 - q * 50; poly(ctx, [[x - 1 - q * 13, y], [x + 1 + q * 13, y], [x + 1 + q * 20, y + 4 + q * 90], [x - 1 - q * 20, y + 4 + q * 90]], '#e9e2cf'); }
    box(ctx, -w, top(v), w * 2, -top(v) - 300, 0, '#f0b323'); box(ctx, -w, -306, w * 2, 12, 0, '#c98f17'); box(ctx, -w, 236, w * 2, 900, 0, '#3a3538'); box(ctx, -w, 236, w * 2, 16, 0, '#57504f');
    const says = 1 - ramp(t, 5.86, 5.94); const wag = Math.sin(t * 9.5) * 0.09 * says; const falls = ramp(t, 6.3, 7) ** 1.4; const z = near(k, 1, 1.03);
    ctx.save(); ctx.scale(z, z); pointing(ctx, 230 + falls * 60, 70 + Math.sin(t * 9.5) * 12 * says + falls * 420, 0.42 + wag - falls * 0.5, ramp(t, 6.05, 6.55), LOOKS.old.skin, RED); ctx.restore();
  } },
  // Herself, and nobody else, under the words that say it (review of 2026-12-27: her husband's face was taken for hers).
  { from: 7.0001, to: 8.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#dcd9c6'); box(ctx, -wide(v), 40, wide(v) * 2, 260, 0, STRAIT); box(ctx, -wide(v), 300, wide(v) * 2, 900, 0, '#7e93a0'); box(ctx, 400, top(v), 56, 3000, 0, '#f0b323'); const rest = ramp(t, 7.35, 8);
    closeup(ctx, { ...LOOKS.old, x: 0, y: -10, s: near(k, 2.6, 2.7), turn: lerp(-0.06, 0.02, rest), tip: lerp(0, 0.22, rest), gaze: [-0.2, 0], shut: rest, smile: 0.16, lit: 1, t: 2 });
  } }],
  knock: [{ from: 3.5, to: 4.95, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#7e93a0'); box(ctx, -wide(v), top(v), wide(v) * 2, -top(v) - 260, 0, '#dcd9c6'); const s = near(k, 1, 1.04); ctx.save(); ctx.scale(s, s); box(ctx, 90, -330, 230, 1400, 60, '#5d6f7c'); box(ctx, 90, -330, 60, 1400, 40, '#495964'); const hit = Math.max(0, ...[4, 4.4].map((q) => 1 - Math.abs(t - q) / 0.13)); fist(ctx, lerp(20, 100, hit), 0, LOOKS.kemalOld.skin, LOOKS.kemalOld.robe); ctx.restore();
  } }, 
  // The same window, and nothing in it.
  { from: 4.9501, to: 6.4, draw: (ctx, t, _, v) => leftWindow(ctx, v, t) },
  { from: 6.4001, to: 8.3, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#dcd9c6'); box(ctx, -wide(v), 40, wide(v) * 2, 260, 0, STRAIT); box(ctx, -wide(v), 300, wide(v) * 2, 900, 0, '#7e93a0'); box(ctx, -470, top(v), 56, 3000, 0, '#f0b323'); const ahead = ramp(t, 6.4, 6.52);
    // From the mirror, and the two behind her, to the road.
    closeup(ctx, { ...LOOKS.elif, x: 0, y: -10, s: near(k, 2.6, 2.75), turn: 0.06, tip: lerp(-0.1, 0, ahead), gaze: [lerp(0.55, 0, ahead), lerp(-0.75, 0, ahead)], worry: lerp(0.75, 0.4, ahead), sing: t > 6.4 && t < 7.2 ? 0.08 + 0.24 * Math.abs(Math.sin((t - 6.4) * 6)) : 0, smile: -0.2, lit: 1, t: 2 });
  } }],
};
