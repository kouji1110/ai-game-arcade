/**
 * The picture of 「半分だけ聞こえる電話」: a house on each bank of the river and the wire between them. Whoever is on the
 * air stands behind a lit blind as a shadow; the other window stays dark. Heard together, the blinds go up, and the
 * rooms show what the call was about.
 */
import { lit, penOn, shade, type Dot, type Pen } from '../kasa/pen';
import { formsOn, person, still as sheet, type Forms, type Look } from '../near';
import { rooms, type Room } from './rooms';
import type { Call, Side } from './words';

export interface HalfMoment {
  call: Call['id'];
  /** Which side can be heard now. */
  on: Readonly<Record<Side, boolean>>;
  /** Who is speaking, and since when (seconds); tapping counts, too. */
  talk: Readonly<Record<Side, { since: number; words: boolean } | undefined>>;
  /** How far the blinds are up, 0 to 1. */
  up: number;
}
/** The window, in the units of the picture. */
const S = 300;

const shadows = new Map<string, HTMLCanvasElement>();
/** Somebody as the lamp throws them on the blind: the same drawing, filled with one colour. */
function shadowOf(key: string, k: number, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const name = `${key}|${k.toFixed(3)}`;
  let c = shadows.get(name);
  if (!c) {
    if (shadows.size > 30) shadows.clear();
    c = document.createElement('canvas');
    c.width = c.height = Math.ceil(S * k);
    const ctx = c.getContext('2d')!;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.lineCap = ctx.lineJoin = 'round';
    paint(ctx);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#3a1d1c';
    ctx.fillRect(0, 0, S, S);
    shadows.set(name, c);
  }
  return c;
}

/** A handset at the ear, and the arm that holds it. */
export function handset(pen: Pen, f: Forms, x: number, y: number, k: number, way: 1 | -1, look: Look): void {
  pen.at(x, y, 0, () => {
    f.limb([[way * 27, 74], [way * 39, 44], [way * 26, 13]], look.coat, 14);
    pen.at(way * 22, 4, way * -0.16, () => {
      f.form([[-5, -18], [5, -18], [6, -8], [3, 0], [6, 14], [5, 22], [-5, 22], [-6, 12], [-2, 0], [-6, -8]], '#2a2c36', 2, 1);
    });
    f.form([[way * 17, 0], [way * 29, 0], [way * 31, 11], [way * 20, 14]], look.skin ?? '#ecc4a0', 2, 1);
  }, k);
}

function paintSitter(ctx: CanvasRenderingContext2D, room: Room, mouth: number): void {
  const pen = penOn(ctx);
  const f = formsOn(pen, 1);
  if (room.machine) return room.machine(pen, f, mouth);
  const { look, x, y, k, way } = room.who!;
  person(pen, f, x, y, k, look, room.shut ? 'shut' : 'open', 110, mouth);
  handset(pen, f, x, y, k, way, look);
}

export function drawHalves(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, m: HalfMoment, still = false): void {
  if (!width || !height || typeof document === 'undefined') return;
  const s = Math.min(height / 520, width / 730);
  const W = width / s;
  const H = height / s;
  const t = still ? 0 : sec;
  const free = W - 2 * S;
  const gap = Math.max(96, Math.min(free * 0.62, 380));
  const top = Math.max(84, (H - S) * 0.46);
  const left: Record<Side, number> = { a: W / 2 - gap / 2 - S, b: W / 2 + gap / 2 };
  const ground = top + S + 34;
  const mid = W / 2;
  /** Where the water begins on each side. */
  const bank = gap / 2 - 30;

  sheet(ctx, width, height, 'halves', (own) => {
    own.setTransform(s, 0, 0, s, 0, 0);
    own.lineCap = own.lineJoin = 'round';
    const pen = penOn(own);
    const night = own.createLinearGradient(0, 0, 0, H);
    night.addColorStop(0, '#171b3a');
    night.addColorStop(0.7, '#3c3f78');
    night.addColorStop(1, '#5b4f86');
    own.fillStyle = night;
    own.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) pen.oval((i * 197.3) % W, (i * 71.9) % (top + 120), 1 + (i % 3) * 0.5, 1 + (i % 3) * 0.5, `rgba(255,244,214,${0.35 + (i % 4) * 0.15})`);
    // Far hills, and the bridge that is half green and half blue
    pen.blob([[-60, ground, 1], [W * 0.2, ground - 120], [mid - 40, ground - 60], [mid + 90, ground - 96], [W * 0.85, ground - 130], [W + 60, ground, 1]], '#2d2f5e');
    const deck = ground - 26;
    for (const side of [-1, 1] as const) {
      const c = side < 0 ? '#3f9e78' : '#4a86d8';
      pen.flow([[mid, deck - 26], [mid + side * bank * 0.6, deck - 18], [mid + side * (bank + 30), deck]], c, 11);
      for (let i = 0; i < 4; i++) {
        const x = mid + side * (8 + (i * bank) / 3.4);
        pen.line([[x, deck - 24 + i * 3], [x, deck - 46 + i * 4]], lit(c, 0.2), 4);
      }
      pen.flow([[mid, deck - 48], [mid + side * bank * 0.6, deck - 40], [mid + side * (bank + 26), deck - 28]], lit(c, 0.2), 5);
    }
    // The river comes towards us
    pen.poly([[mid - bank, ground], [mid + bank, ground], [mid + bank + 90, H], [mid - bank - 90, H]], '#20284f');
    // Banks under snow
    pen.blob([[-20, ground - 8, 1], [mid - bank - 20, ground - 6], [mid - bank + 4, ground + 6], [mid - bank - 60, H + 10, 1], [-20, H + 10, 1]], '#9aa3cf');
    pen.blob([[W + 20, ground - 8, 1], [mid + bank + 20, ground - 6], [mid + bank - 4, ground + 6], [mid + bank + 60, H + 10, 1], [W + 20, H + 10, 1]], '#9aa3cf');
    for (const side of ['a', 'b'] as const) {
      const x = left[side];
      const out = side === 'a' ? -1 : 1;
      const wall = side === 'a' ? '#b4574a' : '#4f7c8f';
      const [x0, x1] = out < 0 ? [-30, x + S + 24] : [x - 24, W + 30];
      pen.rect(x0, top - 30, x1 - x0, ground - top + 30, wall);
      for (let y = top - 6; y < ground; y += 26) pen.line([[x0, y], [x1, y]], shade(wall, 0.16), 2);
      // Roof with its snow
      const inner = out < 0 ? x1 + 20 : x0 - 20;
      const outer = out < 0 ? -30 : W + 30;
      const ridge = Math.max(top - 118, 14);
      const slope = (k: number): Dot => [inner + out * 74 * k, top - 28 + (ridge - top + 28) * k];
      pen.poly([slope(0), [outer, top - 28], [outer, ridge], slope(1)], shade(wall, 0.55));
      for (let y = top - 46; y > ridge + 8; y -= 18) pen.line([slope((top - 28 - y) / (top - 28 - ridge)), [outer, y]], shade(wall, 0.72), 2);
      // Snow along the ridge and on the eaves
      const r1 = slope(1);
      pen.blob([[outer, ridge + 14, 1], [r1[0] + out * 120, ridge + 20], [r1[0] + out * 30, ridge + 10], [r1[0] - out * 16, ridge + 22], [r1[0] - out * 8, ridge - 6], [r1[0] + out * 50, ridge - 11], [outer, ridge - 12, 1]], '#cfd5ee');
      pen.blob([[outer, top - 25, 1], [inner - out * 6, top - 24], [inner - out * 5, top - 35], [inner + out * 40, top - 38], [inner + out * 130, top - 34], [outer, top - 38, 1]], '#dfe3f4');
      // Window frame and sill
      pen.rect(x - 13, top - 13, S + 26, S + 26, '#f3ead6', 5);
      pen.rect(x - 22, top + S + 10, S + 44, 13, '#d9ccb0', 4);
      pen.blob([[x - 22, top + S + 11, 1], [x + 40, top + S + 3], [x + 150, top + S + 7], [x + S - 30, top + S + 2], [x + S + 22, top + S + 11, 1]], '#eef0fa');
    }
  }, 'land');

  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.lineCap = ctx.lineJoin = 'round';
  const pen = penOn(ctx);
  const f = formsOn(pen, 1);

  for (const side of ['a', 'b'] as const) {
    const room = rooms[m.call][side];
    const x = left[side];
    const on = m.on[side];
    const said = m.talk[side];
    const talking = on && said;
    const beat = talking && !still ? Math.max(0, Math.sin(t * 15) * 0.5 + 0.4) : 0;
    const mouth = said?.words ? beat : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, top, S, S);
    ctx.clip();
    if (m.up > 0.01) {
      sheet(ctx, width, height, `${m.call}`, (own) => {
        own.setTransform(s, 0, 0, s, 0, 0);
        own.translate(x, top);
        own.lineCap = own.lineJoin = 'round';
        const p = penOn(own);
        p.rect(0, 0, S, S, room.wall);
        room.behind(p, formsOn(p, 1));
        p.glow(150, 20, 260, '255,232,180', 0.35);
      }, `room-${side}`);
      ctx.setTransform(s, 0, 0, s, x * s, top * s);
      ctx.save();
      ctx.translate(0, talking ? -beat * 2 : 0);
      paintSitter(ctx, room, mouth);
      ctx.restore();
      room.front(pen, f, t);
      ctx.setTransform(s, 0, 0, s, 0, 0);
    }
    if (m.up < 0.99) {
      // The blind: lit when this side is on the air
      const y = top - S * m.up;
      const cloth = on ? '#f7cf7a' : '#2f3560';
      pen.rect(x, y, S, S, cloth);
      if (on) {
        pen.glow(x + 150, y + 130, 210, '255,250,225', 0.75);
        const img = shadowOf(`${m.call}|${side}`, s, (own) => paintSitter(own, room, 0));
        ctx.save();
        ctx.globalAlpha = 0.86;
        const big = 1 + beat * 0.012;
        ctx.drawImage(img, x + (S * (1 - big)) / 2, y + S * (1 - big), S * big, S * big);
        ctx.restore();
      }
      for (let i = 1; i < 12; i++) pen.line([[x, y + i * 25], [x + S, y + i * 25]], on ? 'rgba(150,88,30,0.22)' : 'rgba(12,14,40,0.4)', 2);
      pen.rect(x, y + S - 10, S, 10, on ? '#e2a94c' : '#23284c');
    }
    ctx.restore();
    // What is said goes out as rings (a tap is one short mark)
    if (talking && m.up < 0.5) {
      const face = room.who ? { x: x + room.who.x, y: top + room.who.y } : { x: x + 150, y: top + 160 };
      const way = side === 'a' ? 1 : -1;
      for (let i = 0; i < 3; i++) {
        const r = 74 + i * 20 + (still ? 0 : ((t * 34) % 20));
        pen.arc(face.x, face.y, r, way > 0 ? -0.42 : Math.PI - 0.42, way > 0 ? 0.42 : Math.PI + 0.42, 'rgba(110,46,30,0.55)', said.words ? 5 : 3);
      }
    }
    if (on) pen.glow(x + S / 2, ground + 36, 190, '255,206,120', 0.28);
  }

  // The wire over the river, and what runs along it
  const a: Dot = [left.a + S + 24, top - 6];
  const b: Dot = [left.b - 24, top - 6];
  const sag = 34;
  const on = (k: number): Dot => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + sag * 4 * k * (1 - k)];
  pen.flow([on(0), on(0.25), on(0.5), on(0.75), on(1)], '#0f1130', 4);
  for (const e of [a, b]) f.ball(e[0], e[1], 7, 9, '#f3f0e6');
  for (const side of ['a', 'b'] as const) {
    const said = m.talk[side];
    if (!said) continue;
    for (let i = 0; i < 4; i++) {
      const k = (((still ? 0.3 : t * 0.9) + i / 4) % 1);
      const [x, y] = on(side === 'a' ? k : 1 - k);
      pen.glow(x, y, 20, '255,229,60', 0.8);
      pen.oval(x, y, 4.5, 4.5, '#fff3a0');
    }
  }
  // Water and snow
  for (let i = 0; i < 9; i++) {
    const k = ((i * 0.13 + (still ? 0 : t * 0.02)) % 1);
    const y = ground + 14 + k * (H - ground);
    const w = bank * 0.5 + k * 70;
    const x = mid + Math.sin(i * 2.4 + t * 0.4) * w * 0.6;
    pen.line([[x - 14 - k * 16, y], [x + 14 + k * 16, y]], 'rgba(180,196,255,0.32)', 2.4);
  }
  for (let i = 0; i < 46; i++) {
    const x = (i * 83.7 + Math.sin(t * 0.5 + i) * 14) % W;
    const y = (i * 57.1 + t * (18 + (i % 5) * 5)) % H;
    if (y > top - 14 && y < top + S + 14 && (x < left.a + S + 14 || x > left.b - 14)) continue;
    pen.oval(x, y, 1.8 + (i % 3), 1.8 + (i % 3), 'rgba(255,255,255,0.8)');
  }
}
