/**
 * The picture of the long programme: the 当直's desk, the box with the pile getting lower, the letter
 * being read, and through the window the town on the day it was written (so the year runs backwards).
 */
import { clamp01, ease, lerp } from '../film/engine';
import { LETTERS, PARTS, boxLines, letterDate, type Letter, type SenderId } from './box';
import type { Voice } from './cast';
import { TAU, lit, penOn, shade } from './kasa/pen';
import { formsOn, person, still as sheet, townBehind, type Look } from './near';
import { mulberry } from './rng';
import type { Line } from './schedule';

const INK = '#1b1b22';
const FONT = '"M PLUS 1 Display", "Hiragino Sans", "Noto Sans JP", sans-serif';
type Pt = readonly [number, number];

export interface BoxMoment {
  /** The letter on the desk, 0 before the first. */
  no: number;
  /** Seconds since it was laid there. */
  since: number;
  /** The words of the letter itself said so far. */
  words: readonly string[];
  voice?: Voice;
  /** Seconds since the door was looked at, at the very end. */
  door?: number;
}

/** What lies on the desk `t` seconds into part `n`, whose lines have been laid out in time. */
export function boxMoment(n: number, laid: readonly Line[], t: number): BoxMoment {
  const script = boxLines(n);
  const said = laid.findLastIndex((l) => t >= l.at);
  if (said < 0) return { no: n === 1 ? 0 : PARTS[n - 2].letters[4].no, since: 99, words: [] };
  const { no } = script[Math.min(said, script.length - 1)];
  const first = script.findIndex((l) => l.no === no);
  const words = laid.slice(first, said + 1).filter((l) => l.voice !== 'desk').map((l) => l.text).filter((s) => no > 0 && s.startsWith('「')).map((s) => s.replace(/^「|」$/g, ''));
  const line = laid[said];
  const doorAt = laid.findIndex((l) => l.text.startsWith('観測する。戸の前'));
  return {
    no,
    since: t - laid[first].at,
    words,
    ...(t < line.at + line.len && { voice: line.voice }),
    ...(doorAt >= 0 && said >= doorAt && { door: t - laid[doorAt].at }),
  };
}

const WOOD = '#8f5f3f';

export function drawBox(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, m: BoxMoment, still = false): void {
  if (!width || !height) return;
  const s = Math.min(height / 560, width / 620);
  const W = width / s;
  const H = height / s;
  const D = H - 132;
  const t = still ? 0 : sec % 3600;
  const letter: Letter | undefined = LETTERS[m.no - 1];
  const total = LETTERS.length;

  // The window, and the season the letter was written in: the town itself, on that day.
  const date = letter?.date ?? '2026-12-23';
  const [year, month] = date.split('-').map(Number);
  const winter = month === 12 || month <= 2;
  const [wx, wy, ww, wh] = [34, 30, W - 68, D - 92];
  const hour = ['09:40', '11:30', '14:20', '13:10'][m.no % 4];
  townBehind(ctx, wx * s, wy * s, ww * s, wh * s, Date.parse(`${date}T${hour}:00+09:00`) / 1000 + t, winter ? 'snow' : month >= 6 && month <= 9 ? 'clear' : 'wind', still, { x: 760, y: 560, zoom: 1.12, bare: true });
  sheet(ctx, width, height, `box|${year}|${month}`, (own) => {
    own.setTransform(s, 0, 0, s, 0, 0);
    own.lineCap = 'round';
    own.lineJoin = 'round';
    room(own);
  });
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pen = penOn(ctx);
  const { form, ball, limb } = formsOn(pen, 1);
  const { rect } = pen;
  const oval = pen.oval;
  const shape = (fill: string, pts: readonly Pt[]) => pen.poly(pts, fill);
  const path = (pts: readonly Pt[], stroke: string, w: number) => pen.line(pts, stroke, w);
  const text = (words: string, x: number, y: number, size: number, fill = INK, align: CanvasTextAlign = 'left', weight = 700) => {
    ctx.fillStyle = fill;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(words, x, y);
  };

  // Leaves on the wind, outside
  if (month >= 10 && month <= 11) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, ww, wh);
    ctx.clip();
    const fall = mulberry(11);
    for (let i = 0; i < 22; i++) {
      const x = wx + ((fall() * ww + t * (16 + fall() * 20)) % (ww + 20)) - 10;
      const y = wy + ((fall() * wh + t * (22 + fall() * 22)) % wh);
      const q = 4 + fall() * 4;
      pen.at(x, y, t * 1.4 + i, () => form([[-q, 0], [-q * 0.2, -q * 0.6], [q, 0], [-q * 0.2, q * 0.6]], ['#b4532a', '#d8913a', '#8f3b22'][i % 3], 1, 0));
    }
    ctx.restore();
  }

  // The box that was a letter box, with what is left of the pile. Sheets lie a little crooked.
  const bx = 34;
  const bw = 132;
  const left = total - m.no;
  const jitter = mulberry(3);
  const pileTop = D - 84;
  oval(bx + bw / 2 - 8, D + 34, bw * 0.62, 11, 'rgba(30,14,10,0.36)');
  for (let i = 0; i < total; i++) {
    const dx = (jitter() - 0.5) * 16;
    const kind = jitter();
    if (i >= left) continue;
    const y = pileTop - i * 4.1 + 40;
    const tone = kind < 0.16 ? '#f2d8a0' : kind < 0.3 ? '#cfe0ea' : i % 2 ? '#fffaf0' : '#efe6d2';
    const lean = (kind - 0.5) * 3;
    pen.poly([[bx + 12 + dx, y + lean], [bx + bw - 12 + dx, y - lean], [bx + bw - 12 + dx, y - lean + 4.4], [bx + 12 + dx, y + lean + 4.4]], shade(tone, 0.22));
    pen.poly([[bx + 12 + dx, y + lean], [bx + bw - 12 + dx, y - lean], [bx + bw - 12 + dx, y - lean + 3.1], [bx + 12 + dx, y + lean + 3.1]], tone);
  }
  form([[bx, D - 50], [bx + 6, D - 58], [bx + bw - 6, D - 58], [bx + bw, D - 50], [bx + bw - 2, D + 32, 1], [bx + 2, D + 32, 1]], '#cf4630', 9, 2.4);
  rect(bx - 3, D - 58, bw + 6, 12, '#b13a27', 5);
  rect(bx - 1, D - 57, bw + 2, 3, '#e8745c', 2);
  rect(bx + 24, D - 25, bw - 48, 15, '#e3cfa0', 4);
  rect(bx + 29, D - 21, bw - 58, 7, '#2c0f0a', 3);
  for (const [x, y] of [[8, 24], [bw - 8, 24], [8, -38], [bw - 8, -38]] as const) oval(bx + x, D + y, 2.2, 2.2, '#8f2a1b');

  // The 当直's machine: a lamp that is lit while it talks, and its loudspeaker.
  const mx = W - 178;
  const talks = m.voice === 'desk';
  oval(mx + 66, D + 32, 92, 10, 'rgba(30,14,10,0.36)');
  form([[mx, D - 72], [mx + 12, D - 84], [mx + 134, D - 84], [mx + 146, D - 72], [mx + 146, D + 26, 1], [mx, D + 26, 1]], '#eadfc6', 9, 2.4);
  rect(mx + 8, D + 24, 18, 7, '#4a3a30', 2);
  rect(mx + 120, D + 24, 18, 7, '#4a3a30', 2);
  oval(mx + 48, D - 30, 38, 38, '#b8a583');
  oval(mx + 48, D - 30, 34, 34, '#33323b');
  const beat = talks && !still ? Math.sin(t * 22) * 1.4 : 0;
  for (let q = 28; q > 5; q -= 7) pen.arc(mx + 48, D - 30, q + beat, 0, TAU, q % 2 ? '#4b4a56' : '#565563', 2);
  oval(mx + 48, D - 30, 7 + beat, 7 + beat, '#77768a');
  if (talks) pen.glow(mx + 114, D - 58, 62, '255,226,84', 0.75);
  ball(mx + 114, D - 58, 11, 11, talks ? '#ffe34d' : '#9c9683');
  for (let i = 0; i < 3; i++) {
    rect(mx + 96, D - 34 + i * 16, 38, 5, '#8d8268', 2.5);
    ball(mx + 104 + [20, 6, 13][i], D - 31.5 + i * 16, 5, 5, '#c4402f');
  }

  if (m.door !== undefined) {
    // The two who heard it on the radio, each with a tray.
    const open = still ? 1 : ease(clamp01(m.door / 1.4));
    const dw = 262;
    const dx = W / 2 - dw / 2;
    const dy = D - 326;
    form([[dx - 16, dy - 16, 1], [dx + dw + 16, dy - 16, 1], [dx + dw + 16, D + 4, 1], [dx - 16, D + 4, 1]], '#efe6d3', 5, 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dw, D - dy + 4);
    ctx.clip();
    const hall = ctx.createLinearGradient(0, dy, 0, D);
    hall.addColorStop(0, '#fbe9b8');
    hall.addColorStop(1, '#e3b56c');
    ctx.fillStyle = hall;
    ctx.fillRect(dx, dy, dw, D - dy + 4);
    pen.glow(dx + dw / 2, dy + 26, 190, '255,250,220', 0.9);
    rect(dx + dw / 2 - 22, dy, 44, 12, '#fffbe8', 6);
    rect(dx, D - 26, dw, 32, '#b98549');
    const forms = { form, ball, limb };
    const visitor = (x: number, tall: number, look: Look) => {
      const top = D - tall;
      const y = top + 46 + (still ? 0 : Math.sin(t * 1.7 + x) * 1.2);
      person(pen, forms, x, y, 1.66, look, 'open', 150);
      const tray = y + 112;
      for (const e of [-1, 1]) limb([[x + e * 40, y + 66], [x + e * 54, y + 96], [x + e * 42, tray + 4]], look.coat, 21);
      form([[x - 54, tray, 1], [x + 54, tray, 1], [x + 49, tray + 11], [x - 49, tray + 11]], '#8a3324', 3, 2);
      pudding(x, tray + 1, 1.1);
      for (const e of [-1, 1]) ball(x + e * 45, tray + 6, 10, 9, '#ecc4a0');
    };
    visitor(dx + 72, 252, { coat: '#7a4d86', hair: 'bob', tone: '#33262e', collar: '#f3ead8' });
    visitor(dx + 192, 284, { coat: '#3f7a68', hair: 'short', tone: '#5a3a22', scarf: '#e0b32f' });
    ctx.restore();
    // The door swings away.
    const w = dw * (1 - open * 0.93);
    form([[dx, dy, 1], [dx + w, dy + open * 9, 1], [dx + w, D + 4 + open * 8, 1], [dx, D + 4, 1]], '#6b8f9c', 4, 2);
    if (w > 60) for (const [a, b] of [[0.08, 0.46], [0.54, 0.92]] as const) rect(dx + w * 0.16, dy + (D - dy) * a, w * 0.68, (D - dy) * (b - a), '#5c7f8c', 3);
    ball(dx + w - Math.min(16, w * 0.4), D - 140, Math.min(7, w * 0.3), 7, '#d9b34c');
    return;
  }

  // The letter on the desk.
  if (!letter) {
    pen.glow(W / 2, D * 0.46, 270, '10,18,38', 0.85);
    text(`${total}通`, W / 2, D * 0.5, 96, '#ffffff', 'center', 800);
    return;
  }
  const k = still ? 1 : ease(clamp01(m.since / 0.55));
  const pw = Math.min(330, W - 270);
  const ph = 296;
  const px = lerp(bx, W / 2 - pw / 2, k);
  const py = lerp(D - 120, Math.max(56, (D - ph) * 0.42), k);
  ctx.save();
  ctx.translate(px + pw / 2, py + ph / 2);
  ctx.rotate(lerp(-0.3, ((letter.no * 37) % 7 - 3) * 0.006, k));
  ctx.scale(lerp(0.35, 1, k), lerp(0.35, 1, k));
  ctx.translate(-pw / 2, -ph / 2);
  for (const q of [16, 9, 4]) rect(-q * 0.8, q, pw + q, ph + q * 0.5, 'rgba(18,22,44,0.13)', 5);
  // The mayor writes at length.
  const thick = letter.from === 'mayor' ? (letter.no === 8 ? 1 : 12) : 1;
  for (let i = thick; i > 0; i--) rect(i * 2.2, i * 2.6, pw, ph, i % 2 ? '#d6cdb8' : '#efe7d4', 3);
  const grey = letter.from === 'box';
  const paper = ctx.createLinearGradient(0, 0, pw * 0.4, ph);
  paper.addColorStop(0, grey ? '#eceff0' : '#fffdf6');
  paper.addColorStop(1, grey ? '#d5dadc' : '#f4ead4');
  rect(0, 0, pw, ph, grey ? '#e3e6e8' : '#fffaf0', 3);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, pw, ph);
  // It came folded in three.
  for (const y of [ph / 3, (ph * 2) / 3]) {
    path([[0, y], [pw, y]], 'rgba(120,96,60,0.16)', 1.6);
    path([[0, y + 1.6], [pw, y + 1.6]], 'rgba(255,255,255,0.8)', 1.4);
  }
  text(`${letter.no}`, 20, 44, 34, INK, 'left', 800);
  const noW = ctx.measureText(`${letter.no}`).width;
  text('通目', 24 + noW, 43, 15, '#5d5a55');
  text(letterDate(letter), 20, 68, 15, '#5d5a55');
  stamp(letter.from, pw - 56, 46);
  // The postmark
  if (!grey) {
    pen.arc(pw - 96, 34, 17, 0, TAU, 'rgba(40,44,74,0.42)', 1.8);
    pen.arc(pw - 96, 34, 11, 0, TAU, 'rgba(40,44,74,0.32)', 1.2);
    path([[pw - 106, 34], [pw - 86, 34]], 'rgba(40,44,74,0.42)', 1.8);
  }
  path([[20, 86], [pw - 20, 86]], '#d9cdb2', 1.6);

  if (letter.from === 'tiny' && letter.no === 7) {
    const word = m.words[m.words.length - 1];
    if (word) text(word, pw / 2, 252, 160, INK, 'center', 800);
  } else {
    const size = letter.from === 'tiny' ? (letter.no === 14 ? 17 : letter.no === 25 ? 5 : 2) : 20;
    let y = 86 + size * 1.7;
    ctx.font = `600 ${size}px ${FONT}`;
    for (const w of m.words) {
      let row = '';
      for (const ch of [...w, '\n']) {
        if (ch !== '\n' && (ctx.measureText(row + ch).width <= pw - 40 || '、。」』'.includes(ch))) row += ch;
        else {
          text(row, 20, y, size, INK, 'left', 600);
          y += size * 1.5;
          row = ch;
        }
      }
      y += size * 0.3;
    }
  }
  ctx.restore();

  /** What stands still: the season before the window, the window, the wall, the desk. */
  function room(own: CanvasRenderingContext2D) {
    const p = penOn(own);
    const f = formsOn(p, 1);
    const base = wy + wh;
    own.save();
    own.beginPath();
    own.rect(wx, wy, ww, wh);
    own.clip();
    const r = mulberry(5);
    const flowers = month >= 8 && month <= 9 ? (year === 2024 ? 1 : year === 2025 ? 40 : 160) : 0;
    for (let i = 0; i < flowers; i++) {
      const row = i / flowers;
      const x = flowers === 1 ? wx + 74 : wx + (((i * 61.8) % 100) / 100) * ww;
      const size = flowers === 1 ? 23 : lerp(10, flowers > 40 ? 27 : 19, row);
      const y = base - (flowers === 1 ? 128 : lerp(flowers > 40 ? 170 : 92, 24, row)) + r() * 12;
      const lean = (r() - 0.5) * 12;
      p.flow([[x, y], [x + lean, y + size * 2.4], [x + lean * 0.6, base + 30]], '#4c7c42', size * 0.24);
      for (const e of [-1, 1]) f.form([[x + lean, y + size * 2.6], [x + lean + e * size * 0.9, y + size * 2], [x + lean + e * size * 1.7, y + size * 2.5], [x + lean + e * size * 0.8, y + size * 3]], '#5f9450', size * 0.1, 0);
      const petals = 13;
      for (const [q, tone] of [[1.08, '#dd9a1b'], [0.9, '#f7c531']] as const)
        for (let j = 0; j < petals; j++) {
          const a = ((j + (q < 1 ? 0.5 : 0)) / petals) * TAU + i;
          p.oval(x + Math.cos(a) * size * 0.66 * q, y + Math.sin(a) * size * 0.66 * q, size * 0.38, size * 0.16, tone, a);
        }
      f.ball(x, y, size * 0.48, size * 0.48, '#6d4322');
      for (let j = 0; j < 12; j++) p.oval(x + Math.cos(j * 2.4) * Math.sqrt(j) * size * 0.11, y + Math.sin(j * 2.4) * Math.sqrt(j) * size * 0.11, size * 0.04, size * 0.04, '#b57b3c');
    }
    if (month >= 3 && month <= 11 && !flowers) {
      // A cherry tree close to the window: blossom, leaves, red leaves
      const tones = month <= 4 ? ['#f6cad5', '#efadbf', '#fbe3e8'] : month >= 10 ? ['#c4632d', '#a8432a', '#dc963c'] : ['#7fb65c', '#5f9a4c', '#a3cc78'];
      const boughs: Pt[][] = [[[wx - 10, base - 190], [wx + 60, base - 236], [wx + 128, base - 250], [wx + 190, base - 240]], [[wx + 40, base - 224], [wx + 84, base - 190], [wx + 140, base - 176]], [[wx + 90, base - 244], [wx + 130, base - 286], [wx + 176, base - 300]]];
      boughs.forEach((b, i) => f.limb(b, '#6d5140', i ? 7 : 12));
      const many = month >= 10 ? 70 : 170;
      for (let i = 0; i < many; i++) {
        const bough = boughs[i % 3];
        const j = Math.floor(r() * (bough.length - 1));
        const q = r();
        const [x, y] = [lerp(bough[j][0], bough[j + 1][0], q) + (r() - 0.5) * 60, lerp(bough[j][1], bough[j + 1][1], q) + (r() - 0.6) * 54];
        const tone = tones[Math.floor(r() * 3)];
        if (month <= 4) {
          for (let a = 0; a < 5; a++) p.oval(x + Math.cos((a / 5) * TAU) * 4, y + Math.sin((a / 5) * TAU) * 4, 3.8, 3.4, tone);
          p.oval(x, y, 1.8, 1.8, '#c9607c');
        } else p.oval(x, y, 9, 5, tone, r() * 3);
      }
    }
    // Glass: a soft slanting light
    p.poly([[wx + ww * 0.56, wy], [wx + ww * 0.7, wy], [wx + ww * 0.5, base], [wx + ww * 0.36, base]], 'rgba(255,255,255,0.09)');
    p.poly([[wx + ww * 0.73, wy], [wx + ww * 0.76, wy], [wx + ww * 0.56, base], [wx + ww * 0.53, base]], 'rgba(255,255,255,0.09)');
    own.restore();

    // The wall round the window
    const wall = '#2f5468';
    p.rect(0, 0, W, wy, wall);
    p.rect(0, 0, wx, D, wall);
    p.rect(wx + ww, 0, W - wx - ww, D, wall);
    p.rect(0, base, W, D - base, wall);
    p.rect(0, D - 38, W, 38, '#264557');
    p.rect(0, D - 40, W, 3, '#46748a');
    for (let x = 28; x < W; x += 62) p.line([[x, D - 34], [x, D]], '#1f3948', 2);
    const e = 8;
    for (const [x, y, w, h] of [[wx - e, wy - e, ww + e * 2, e], [wx - e, wy, e, wh], [wx + ww, wy, e, wh]] as const) {
      p.rect(x, y, w, h, '#efe6d3');
      if (h > e) p.rect(x + (x < wx ? w - 2.4 : 0), y, 2.4, h, '#bfb196');
      else p.rect(x, y + h - 2.4, w, 2.4, '#bfb196');
    }
    // The bar in the middle would stand behind the letter: two at the sides
    for (const q of [0.2, 0.8]) {
      p.rect(wx + ww * q - 4, wy, 8, wh, '#efe6d3');
      p.rect(wx + ww * q - 4, wy, 2.4, wh, '#cabca0');
    }
    p.rect(wx - 18, base + 9, ww + 36, 7, 'rgba(12,22,36,0.35)');
    f.form([[wx - 18, base - 3, 1], [wx + ww + 18, base - 3, 1], [wx + ww + 18, base + 10, 1], [wx - 18, base + 10, 1]], '#efe6d3', 3, 1.6);
    if (winter) for (let x = wx + 30; x < wx + ww - 20; x += 60) p.oval(x + r() * 20, base - 4, 44, 4 + r() * 4, '#f7fafd');

    // The desk, planks and grain
    p.rect(0, D, W, H - D, WOOD);
    for (let i = 0; i < 46; i++) {
      const y = D + 14 + r() * (H - D - 14);
      const x = r() * W;
      const len = 60 + r() * 200;
      p.flow([[x, y], [x + len * 0.5, y + (r() - 0.5) * 5], [x + len, y]], i % 3 ? shade(WOOD, 0.14) : lit(WOOD, 0.14), 1 + r() * 1.6);
    }
    for (const y of [D + 52, D + 98]) p.line([[0, y], [W, y]], shade(WOOD, 0.36), 1.8);
    p.rect(0, D - 2, W, 11, '#ab7650');
    p.rect(0, D - 2, W, 2.6, '#d6a378');
    p.rect(0, D + 9, W, 4, 'rgba(30,14,10,0.22)');
    // The room is lit from a lamp over the desk.
    own.save();
    own.translate(W * 0.52, D + 40);
    own.scale(1, 0.34);
    p.glow(0, 0, W * 0.5, '255,222,160', 0.5);
    own.restore();
    const corner = own.createLinearGradient(0, 0, W, 0);
    corner.addColorStop(0, 'rgba(16,14,36,0.3)');
    corner.addColorStop(0.24, 'rgba(16,14,36,0)');
    corner.addColorStop(0.8, 'rgba(16,14,36,0)');
    corner.addColorStop(1, 'rgba(16,14,36,0.3)');
    own.fillStyle = corner;
    own.fillRect(0, D, W, H - D);
    // Tea and a pencil
    const cx = W * 0.72;
    p.oval(cx - 6, D + 88, 30, 6, 'rgba(30,14,10,0.34)');
    f.form([[cx - 20, D + 50, 1], [cx + 20, D + 50, 1], [cx + 16, D + 84], [cx, D + 88], [cx - 16, D + 84]], '#e9e4d8', 6, 2);
    p.oval(cx, D + 50, 20, 5.4, '#f7f3ea');
    p.oval(cx, D + 51, 16.5, 3.8, '#8a5a2c');
    p.arc(cx + 21, D + 64, 8, -1.3, 1.5, '#d5cebf', 4);
    p.line([[W * 0.34, D + 92], [W * 0.34 + 86, D + 78]], '#d9a62c', 6);
    p.line([[W * 0.34, D + 90.6], [W * 0.34 + 86, D + 76.6]], '#f2cd68', 2);
    p.poly([[W * 0.34 - 2, D + 89], [W * 0.34 - 1, D + 95.4], [W * 0.34 - 13, D + 94.4]], '#e9cfa6');
    p.line([[W * 0.34 + 86, D + 78], [W * 0.34 + 92, D + 77]], '#c4632d', 7);
  }
  function sunflower(x: number, y: number, r: number, stem: number) {
    path([[x, y], [x, y + stem]], '#4f8a4a', r * 0.24);
    for (let i = 0; i < 12; i++) oval(x + Math.cos((i / 12) * TAU) * r * 0.72, y + Math.sin((i / 12) * TAU) * r * 0.72, r * 0.38, r * 0.2, i % 2 ? '#f7c531' : '#e6a422', (i / 12) * TAU);
    ball(x, y, r * 0.52, r * 0.52, '#6d4322');
  }
  function pudding(x: number, y: number, q: number) {
    form([[x - 31 * q, y], [x - 28 * q, y - 8 * q], [x - 21 * q, y - 34 * q], [x + 21 * q, y - 34 * q], [x + 28 * q, y - 8 * q], [x + 31 * q, y], [x, y + 3 * q]], '#f3cf6b', 6 * q, 0);
    form([[x - 24 * q, y - 23 * q], [x - 21 * q, y - 34 * q], [x + 21 * q, y - 34 * q], [x + 24 * q, y - 23 * q], [x + 12 * q, y - 17 * q], [x + 3 * q, y - 24 * q], [x - 10 * q, y - 16 * q]], '#7a431d', 4 * q, 0);
    oval(x, y - 34 * q, 21 * q, 5 * q, '#9a5a2a');
    oval(x + 7 * q, y - 35 * q, 7 * q, 1.6 * q, '#d29a5e');
  }

  /** What each writer sticks on the corner. */
  function stamp(from: SenderId, x: number, y: number) {
    const grounds: Record<SenderId, string> = {
      pudding: '#f2b8a6', next: '#bcd7c4', pan: '#c9d3dc', lid: '#c9d3dc', seed: '#a9d8f2', quiz: '#f6e27a', aim: '#d5c6ea',
      tiny: '#e6dfd0', mayor: '#cdb98a', stars: '#26305e', once: '#d8d8d0', tanaka: '#4a4a55', hut: '#b8c8d6', box: '#c8432f',
    };
    rect(x - 34, y - 32, 70, 70, 'rgba(60,44,24,0.2)', 2);
    rect(x - 35, y - 35, 70, 70, '#fffef9');
    for (let i = 0; i < 9; i++) for (const e of [-35, 35]) {
      oval(x - 32 + i * 8, y + e, 2.2, 2.2, grey ? '#e3e6e8' : '#fbf5e6');
      oval(x + e, y - 32 + i * 8, 2.2, 2.2, grey ? '#e3e6e8' : '#fbf5e6');
    }
    rect(x - 29, y - 29, 58, 58, grounds[from]);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 29, y - 29, 58, 58);
    ctx.clip();
    if (from === 'pudding') pudding(x, y + 18, 0.82);
    else if (from === 'next') {
      rect(x - 18, y - 4, 36, 26, '#fffaf0');
      shape('#8a4a3a', [[x - 25, y - 3], [x, y - 24], [x + 25, y - 3]]);
      rect(x - 5, y + 7, 10, 15, '#5b5f6b');
    } else if (from === 'pan') {
      rect(x - 20, y - 8, 40, 26, '#4a5563', 7);
      path([[x + 20, y - 2], [x + 30, y - 2]], '#4a5563', 6);
      path([[x - 24, y - 9], [x + 24, y - 9]], '#2d3540', 5);
    } else if (from === 'lid') {
      pen.blob([[x - 26, y + 11, 1], [x - 20, y - 3], [x, y - 9], [x + 20, y - 3], [x + 26, y + 11, 1]], '#4a5563');
      path([[x - 27, y + 11], [x + 27, y + 11]], '#2d3540', 5);
      oval(x, y - 12, 6, 6, '#2d3540');
    } else if (from === 'seed') sunflower(x, y - 6, 17, 38);
    else if (from === 'quiz') text('？', x, y + 17, 46, INK, 'center', 800);
    else if (from === 'aim') {
      path([[x - 12, y + 24], [x - 12, y - 23]], '#4a3b66', 5);
      shape('#e0573e', [[x - 10, y - 23], [x + 22, y - 12], [x - 10, y]]);
    } else if (from === 'tiny') oval(x, y, 1.6, 1.6, INK);
    else if (from === 'mayor') {
      oval(x, y + 15, 29, 7, INK);
      rect(x - 17, y - 22, 34, 36, INK, 3);
      rect(x - 17, y + 3, 34, 7, '#c8432f');
    } else if (from === 'stars') {
      const pts: Pt[] = [[-20, 14], [-6, -4], [8, 6], [21, -18]];
      path(pts.map(([dx, dy]) => [x + dx, y + dy] as const), '#8d97c9', 2);
      for (const [dx, dy] of pts) oval(x + dx, y + dy, 4, 4, '#ffffff');
    } else if (from === 'once') for (const [dx, dy] of [[-12, 14], [2, 2], [-8, -12], [8, -22]] as const) oval(x + dx, y + dy, 5, 8, '#6a6a62');
    else if (from === 'tanaka') {
      oval(x, y + 2, 20, 23, '#f3c49e');
      rect(x - 25, y - 9, 50, 14, '#111116', 3);
    } else if (from === 'hut') {
      rect(x - 13, y - 6, 26, 28, '#6d5140');
      shape('#2c435b', [[x - 19, y - 5], [x, y - 24], [x + 19, y - 5]]);
      rect(x - 6, y + 1, 12, 9, '#f4e04d');
    } else {
      rect(x - 20, y - 14, 40, 32, '#8f2a1b', 4);
      rect(x - 12, y - 4, 24, 6, '#fffaf0', 3);
    }
    ctx.restore();
  }
}
