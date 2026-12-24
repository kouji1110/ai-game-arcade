/**
 * The café of 「喫茶」 from a seat by the window of an aeroplane that stays where it is: the town outside, dishcloths
 * drying along the wing, the seat belt sign that is the clock of the place, and what stands on the folding table.
 */
import { lerp } from '../film/engine';
import type { Cafe } from './cafe';
import { jst } from './clock';
import { drawTown, lightAt, mix } from './draw';
import { mulberry } from './rng';
import type { Slot } from './schedule';

/** Units: the picture is at least so high and so wide. */
const H = 900;
const NARROW = 700;
const TAU = Math.PI * 2;

/** The town is painted on a sheet of its own first, then seen through the windows. */
const views = new WeakMap<object, { sheet: HTMLCanvasElement; at: number }>();

/** Who sits in front; somebody else every half hour. */
const GUESTS: readonly { hair: string; coat: string; hat?: string; long?: boolean; bun?: boolean }[] = [
  { hair: '#2c2422', coat: '#c4532d', bun: true }, { hair: '#d9d5cc', coat: '#46518c' }, { hair: '#4a3123', coat: '#5d7a4a', long: true },
  { hair: '#2a2a30', coat: '#d9a441', hat: '#7d2f36' }, { hair: '#8a5a34', coat: '#6b4a7a', bun: true }, { hair: '#22252e', coat: '#3c7d86', long: true },
];

type P = readonly [number, number];

export function drawCafe(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, slot: Slot & { cafe: Cafe }, on: boolean, still = false, words = 0, aside = false): void {
  if (!width || !height) return;
  const s = Math.min(height / H, width / NARROW);
  const w = width / s;
  // Under the words nothing is drawn that matters; `aside`: the name of the station hangs where the sign would be.
  const h = (height / s) * (1 - words);
  const cx = w / 2;
  const { hour: hh, minute } = jst(sec);
  const { dark, wash } = lightAt(hh + minute / 60);
  const t = still ? 0 : sec;
  const { seated } = slot.cafe;
  // By day the cabin has the light of the windows, at night that of its own small lamps.
  const lit = (hex: string) => mix(mix(hex, wash, 0.1), '#2a2033', dark * 0.42);

  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const rect = (x: number, y: number, a: number, b: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, a, b, r);
    ctx.fill();
  };
  const disc = (x: number, y: number, rx: number, ry: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  };
  const shape = (fill: string, pts: readonly P[]) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  const line = (pts: readonly P[], stroke: string, wide: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = wide;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };

  // The wall: panels between the windows, and the shelf for bags above
  rect(0, 0, w, height / s, 0, lit('#e9dfcc'));
  const table = h - 236;
  const mid = Math.max(300, Math.min(h * 0.44, table - 200));
  const shelf = mid - 236;
  rect(0, 0, w, shelf, 0, lit('#cdbfa6'));
  rect(0, shelf - 16, w, 16, 0, lit('#a8987d'));
  rect(0, mid + 214, w, height / s, 0, lit('#c6694a'));
  rect(0, mid + 206, w, 12, 0, lit('#f4ecdc'));

  // Outside: the town, and the wing before it
  const GAP = 340;
  const many = Math.ceil(w / GAP / 2) + 1;
  const wide = 244;
  const tall = 330;
  const windows = Array.from({ length: many * 2 + 1 }, (_, i) => cx + (i - many) * GAP).filter((x) => x > -wide && x < w + wide);
  if (typeof document !== 'undefined') {
    const there = views.get(ctx.canvas) ?? { sheet: document.createElement('canvas'), at: -1 };
    views.set(ctx.canvas, there);
    const pw = Math.round(width);
    const ph = Math.round((tall + 20) * s);
    const { sheet } = there;
    if (sheet.width !== pw || sheet.height !== ph) {
      sheet.width = pw;
      sheet.height = ph;
      there.at = -1;
    }
    // Snow falls well enough at fifteen pictures a second.
    const now = performance.now();
    if (there.at < 0 || now - there.at > 62) {
      there.at = now;
      const out = sheet.getContext('2d');
      if (out) drawTown(out, pw, ph, sec, slot, on, still);
    }
    ctx.save();
    ctx.beginPath();
    for (const x of windows) ctx.roundRect(x - wide / 2, mid - tall / 2, wide, tall, 104);
    ctx.clip();
    ctx.drawImage(sheet, 0, mid - tall / 2 - 10, w, tall + 20);
    wing();
    ctx.restore();
  }
  // Frames, the light that falls from them, and the small hole at the foot of each
  for (const x of windows) {
    ctx.strokeStyle = lit('#fbf6ea');
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.roundRect(x - wide / 2 - 9, mid - tall / 2 - 9, wide + 18, tall + 18, 113);
    ctx.stroke();
    ctx.strokeStyle = lit('#b9ab92');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x - wide / 2 - 21, mid - tall / 2 - 21, wide + 42, tall + 42, 125);
    ctx.stroke();
    disc(x, mid + tall / 2 - 24, 3.4, 3.4, 'rgba(255,255,255,0.75)');
    // One blind is always a little down.
    if (Math.round((x - cx) / GAP) % 3 === 1) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x - wide / 2, mid - tall / 2, wide, tall, 104);
      ctx.clip();
      rect(x - wide / 2, mid - tall / 2, wide, 82, 0, lit('#f1e7d3'));
      rect(x - 26, mid - tall / 2 + 68, 52, 9, 4, lit('#b9ab92'));
      ctx.restore();
    }
    for (const dx of [-GAP / 2]) line([[x + dx, shelf], [x + dx, mid + 206]], lit('#d3c6ae'), 3);
  }

  sign();
  seat();
  onTable();

  /** The wing from the window seat: it reaches away from us, and dishcloths are pegged along a line over it. */
  function wing() {
    const y = mid + 118;
    shape(lit('#aeb6bd'), [[cx - 470, y + 60], [cx + 60, y - 8], [cx + 420, y - 34], [cx + 452, y - 30], [cx + 250, y + 40], [cx + 40, y + 120], [cx - 470, y + 200]]);
    shape(lit('#8b949d'), [[cx - 470, y + 60], [cx + 60, y - 8], [cx + 420, y - 34], [cx + 418, y - 28], [cx + 60, y + 4], [cx - 470, y + 76]]);
    // Winter on it
    if (slot.sky === 'snow') shape('rgba(255,255,255,0.86)', [[cx - 470, y + 56], [cx + 60, y - 14], [cx + 420, y - 38], [cx + 330, y - 18], [cx + 60, y + 14], [cx - 470, y + 92]]);
    line([[cx + 420, y - 34], [cx + 446, y - 104]], lit('#d2321f'), 12);
    line([[cx - 190, y + 26], [cx - 190, y - 62]], lit('#6d5a45'), 6);
    line([[cx + 190, y - 14], [cx + 190, y - 76]], lit('#6d5a45'), 5);
    const sag = (k: number) => lerp(y - 60, y - 74, k) + Math.sin(k * Math.PI) * 14;
    line(Array.from({ length: 13 }, (_, i): P => [cx - 190 + (380 * i) / 12, sag(i / 12)]), lit('#f6f1e6'), 2.5);
    if (slot.sky === 'rain') return;
    const blow = slot.sky === 'wind' ? 15 : 4;
    ['#f7f3ea', '#c4532d', '#f7f3ea', '#46518c', '#e0b32f'].forEach((colour, i) => {
      const k = 0.1 + i * 0.19;
      const x = cx - 190 + 380 * k;
      const top = sag(k);
      const sway = Math.sin(t * (slot.sky === 'wind' ? 5 : 1.4) + i) * blow + (slot.sky === 'wind' ? 14 : 0);
      shape(lit(colour), [[x, top], [x + 44, top + 1], [x + 44 + sway, top + 48], [x + sway * 0.9, top + 46]]);
      if (colour === '#f7f3ea') line([[x + 3 + sway * 0.6, top + 34], [x + 42 + sway * 0.7, top + 36]], lit('#c4261a'), 3);
      for (const dx of [5, 39]) line([[x + dx, top - 5], [x + dx, top + 5]], lit('#8a6a48'), 4);
    });
  }

  /** ベルト着用のサイン: the clock of the café. */
  function sign() {
    const y = Math.max(20, shelf - 118);
    const sx = aside ? Math.max(cx, w * 0.75) : cx;
    const x = sx - 128;
    rect(x, y, 256, 84, 18, lit('#efe6d4'));
    rect(x + 10, y + 10, 236, 64, 12, seated ? '#2b2412' : '#24252b');
    const ink = seated ? '#ffe500' : '#585a64';
    if (seated) {
      const g = ctx.createRadialGradient(sx, y + 42, 10, sx, y + 42, 240);
      g.addColorStop(0, 'rgba(255,229,0,0.28)');
      g.addColorStop(1, 'rgba(255,229,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx - 240, y - 190, 480, 460);
    }
    // A belt with its buckle, and next to it the minutes as twelve (or three) lamps
    line([[x + 26, y + 32], [x + 44, y + 44], [x + 58, y + 44]], ink, 9);
    line([[x + 112, y + 32], [x + 94, y + 44], [x + 84, y + 44]], ink, 9);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(x + 56, y + 32, 28, 24, 5);
    ctx.stroke();
    const all = seated ? 12 : 3;
    for (let i = 0; i < all; i++) {
      const col = seated ? i % 6 : i * 2;
      const row = seated ? Math.floor(i / 6) : 0.5;
      const lamp = i < all - slot.cafe.left ? '#4b4c55' : seated ? '#ffe500' : '#ffffff';
      disc(x + 140 + col * 18, y + 32 + row * 20, 6, 6, lamp);
    }
  }

  /** The seat in front and whoever sits in it; in the rest it is empty. */
  function seat() {
    const guest = GUESTS[((slot.cafe.half % GUESTS.length) + GUESTS.length) % GUESTS.length];
    const x = Math.max(116, cx - 420);
    const top = mid + 96;
    if (seated) {
      // Head down over something, and up now and then
      const up = Math.max(0, Math.sin(t / 7)) ** 6;
      const nod = 10 - up * 16 + Math.sin(t * 0.9) * 1.5;
      const hy = top - 38 + nod;
      disc(x + 6, top + 48, 92, 66, lit(guest.coat));
      if (guest.long) rect(x - 56, hy - 6, 124, 104, 40, lit(guest.hair));
      disc(x + 6, hy, 58, 62, lit(guest.hair));
      disc(x + 62, hy + 12, 10, 15, lit('#e2b594'));
      if (guest.bun) disc(x + 4, hy - 64, 26, 23, lit(guest.hair));
      if (guest.hat) {
        disc(x + 6, hy - 18, 64, 52, lit(guest.hat));
        rect(x - 60, hy - 8, 132, 20, 10, lit(mix(guest.hat, '#000000', 0.2)));
        disc(x + 6, hy - 74, 15, 14, lit('#f3ead8'));
      }
    }
    rect(x - 134, top + 34, 268, H * 2, 58, lit('#2f5d62'));
    rect(x - 112, top + 34, 224, 82, 34, lit('#f2ead9'));
    line([[x - 96, top + 104], [x + 96, top + 104]], lit('#d5c8ae'), 3);
    rect(x - 100, top + 190, 200, H * 2, 16, lit('#264c51'));
    // The map of the town in its pocket
    rect(x - 58, top + 158, 72, 80, 4, lit('#e7ecd9'));
    line([[x - 50, top + 178], [x - 22, top + 170], [x + 8, top + 182]], lit('#6fa0b8'), 5);
    rect(x - 100, top + 202, 200, 14, 6, lit('#3b6e74'));
  }

  function onTable() {
    const far = table + 26;
    // The folding table, its edge towards us
    shape('rgba(40,20,16,0.24)', [[cx - 372, far + 18], [cx + 372, far + 18], [cx + 520, h + 60], [cx - 520, h + 60]]);
    shape(lit('#dcd3c1'), [[cx - 352, far], [cx + 352, far], [cx + 470, h + 6], [cx - 470, h + 6]]);
    shape(lit('#efe8d9'), [[cx - 330, far + 12], [cx + 330, far + 12], [cx + 432, h - 14], [cx - 432, h - 14]]);
    rect(cx - 470, h + 6, 940, 26, 10, lit('#b8ab93'));
    rect(0, h + 32, w, height / s, 0, lit('#39242a'));

    // A notebook, half written; a line more every two minutes
    const nx = cx - 62;
    const ny = far + 40;
    shape('rgba(60,40,30,0.18)', [[nx - 124, ny + 6], [nx + 132, ny + 6], [nx + 158, ny + 138], [nx - 152, ny + 138]]);
    shape(lit('#fffdf6'), [[nx - 122, ny], [nx, ny - 5], [nx, ny + 126], [nx - 150, ny + 130]]);
    shape(lit('#fbf6e8'), [[nx, ny - 5], [nx + 122, ny], [nx + 150, ny + 130], [nx, ny + 126]]);
    line([[nx, ny - 4], [nx, ny + 126]], lit('#d8cdb6'), 2.5);
    const lines = seated ? 12 - slot.cafe.left : 12;
    const r = mulberry(slot.cafe.half);
    for (let i = 0; i < 12; i++) {
      const right = i >= 6;
      const k = (i % 6) / 6;
      const y = ny + 16 + k * 108;
      const from = right ? nx + 14 : nx - 110 - k * 24;
      const len = (0.55 + r() * 0.4) * (94 + k * 24);
      if (i < lines) line(Array.from({ length: 12 }, (_, j): P => [from + (len * j) / 11, y + Math.sin(j * 2.1 + i) * 2]), lit('#5a6480'), 2.6);
      else line([[from, y + 3], [from + 94 + k * 24, y + 3]], lit('#e4dcc8'), 1.4);
    }
    // The pencil lies down when the sign goes off
    const pen: readonly [P, P] = seated ? [[nx + 72, ny + 78], [nx + 128, ny + 4]] : [[nx - 70, ny + 146], [nx + 40, ny + 142]];
    line(pen, lit('#e0a02b'), 9);
    line([pen[0], [lerp(pen[0][0], pen[1][0], 0.1), lerp(pen[0][1], pen[1][1], 0.1)]], lit('#3a3330'), 5);

    // Coffee; it steams most when it has just been poured
    const kx = cx + 154;
    const ky = far + 88;
    disc(kx, ky + 32, 78, 26, 'rgba(60,40,30,0.18)');
    disc(kx, ky + 26, 76, 25, lit('#ffffff'));
    disc(kx, ky + 22, 50, 14, lit('#e6dfd2'));
    ctx.strokeStyle = lit('#ffffff');
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(kx + 50, ky - 8, 17, 16, 0, -1.4, 1.7);
    ctx.stroke();
    ctx.fillStyle = lit('#ffffff');
    ctx.beginPath();
    ctx.moveTo(kx - 48, ky - 34);
    ctx.bezierCurveTo(kx - 46, ky + 14, kx - 30, ky + 28, kx, ky + 28);
    ctx.bezierCurveTo(kx + 30, ky + 28, kx + 46, ky + 14, kx + 48, ky - 34);
    ctx.fill();
    disc(kx, ky - 34, 48, 13, lit('#f4efe5'));
    const drunk = seated ? (12 - slot.cafe.left) / 12 : 0;
    disc(kx, ky - 32 + drunk * 5, 42 - drunk * 8, 9.5 - drunk * 3, lit('#4a2a1c'));
    const warm = seated ? 1 - drunk : 1;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${(0.34 * (0.25 + warm * 0.75)).toFixed(3)})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      for (let j = 0; j <= 14; j++) {
        const k = j / 14;
        const x = kx - 20 + i * 20 + Math.sin(k * 5 + t * 1.1 + i * 2) * 12 * k;
        const y = ky - 44 - k * (64 + warm * 42);
        if (j) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // The record player, turning as long as somebody listens
    const px = Math.min(cx + 322, w - 60);
    const py = far + 52;
    shape(lit('#7a4a32'), [[px - 86, py - 34], [px + 84, py - 34], [px + 104, py + 58], [px - 96, py + 58]]);
    rect(px - 96, py + 58, 200, 20, 5, lit('#5a3423'));
    disc(px - 2, py + 11, 76, 38, '#1d1a1e');
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    for (const k of [0.86, 0.72, 0.58]) {
      ctx.beginPath();
      ctx.ellipse(px - 2, py + 11, 76 * k, 38 * k, 0, 0, TAU);
      ctx.stroke();
    }
    const turn = on ? t * 3.5 : 0.6;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (const q of [0, Math.PI]) {
      ctx.beginPath();
      ctx.moveTo(px - 2, py + 11);
      ctx.ellipse(px - 2, py + 11, 74, 37, 0, turn + q, turn + q + 0.4);
      ctx.fill();
    }
    disc(px - 2, py + 11, 26, 13, lit('#c4532d'));
    disc(px - 2 + Math.cos(turn) * 15, py + 11 + Math.sin(turn) * 7.5, 4, 2.4, '#ffffff');
    line([[px + 78, py - 22], [px + 70, py + 20], [px + (on ? 38 : 62), py + (on ? 30 : 44)]], lit('#e8e2d4'), 6);
    disc(px + 78, py - 22, 11, 8, lit('#3a3330'));
  }
}
