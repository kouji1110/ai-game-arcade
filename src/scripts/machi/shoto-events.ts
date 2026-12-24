/**
 * What passes over the dark town at 消灯 (EVENTS in lib/shoto.ts), drawn over the part of the map that is in the window.
 * Everything follows from the seconds since it began, so everybody sees the same at the same moment.
 */
import { mulberry } from '../../lib/radio/rng';
import { EVENT_BEFORE, EVENT_SECONDS, type EventKind } from '../../lib/shoto';

type G = CanvasRenderingContext2D;
interface View { w: number; h: number; /** Below the header. */ top: number; /** Dark houses in the window. */ homes: readonly (readonly [number, number])[] }
type Draw = (g: G, t: number, v: View) => void;

const PALE = '#fff3c4';
const NIGHT = '#060922';
const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** Comes in and goes out softly. */
const breath = (t: number, len: number, edge = 2) => ease(t / edge) * ease((len - t) / edge);
function glow(g: G, x: number, y: number, r: number, colour: string, a = 1) {
  const s = g.createRadialGradient(x, y, 0, x, y, r);
  s.addColorStop(0, colour);
  s.addColorStop(1, `${colour}00`);
  g.globalAlpha = a;
  g.fillStyle = s;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.globalAlpha = 1;
}
function shape(g: G, colour: string, draw: () => void) { g.fillStyle = colour; g.beginPath(); draw(); g.fill(); }
function stroke(g: G, colour: string, w: number, draw: () => void) { g.strokeStyle = colour; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); draw(); g.stroke(); }

const stars: Draw = (g, t, { w, h, top }) => {
  const dice = mulberry(41);
  for (let i = 0; i < 190; i++) {
    // Few at first, a shower in the middle
    const at = 2 + 72 * (0.5 + (dice() - 0.5) * (i % 3 ? 0.62 : 1));
    const [x, y, long, big] = [dice() * w * 1.1, top + dice() * (h - top) * 0.62, 150 + dice() * 260, i % 9 === 4 ? 2.4 : 1];
    const k = (t - at) / (big > 2 ? 2 : 1.25);
    if (k < 0 || k > 1.5) continue;
    const head = ease(k) * long * big;
    const tail = ease(k - 0.45) * long * big;
    const [dx, dy] = [-0.86, 0.5];
    const line = g.createLinearGradient(x + dx * tail, y + dy * tail, x + dx * head, y + dy * head);
    line.addColorStop(0, `${PALE}00`);
    line.addColorStop(1, '#ffffff');
    g.strokeStyle = line;
    g.lineWidth = 1.6 + big;
    g.lineCap = 'round';
    g.globalAlpha = Math.min(1, (1.5 - k) * 2);
    g.beginPath(); g.moveTo(x + dx * tail, y + dy * tail); g.lineTo(x + dx * head, y + dy * head); g.stroke();
    glow(g, x + dx * head, y + dy * head, 9 * big, PALE, Math.min(1, (1.5 - k) * 1.4));
  }
};

/** Eleven people of all sizes with paper lanterns, and one who has fallen behind. */
const lanterns: Draw = (g, t, { w, h, top }) => {
  const dice = mulberry(7);
  const base = top + (h - top) * 0.62;
  const step = Math.max(34, w / 60);
  const span = w + 14 * step + 160;
  const people = Array.from({ length: 12 }, (_, i) => (i === 11 ? 0.62 : 0.8 + dice() * 0.45) * (w < 720 ? 1 : 1.35));
  // The light of all of them first, so that nobody is lost in the light of the next one.
  for (const lit of [true, false]) people.forEach((size, i) => {
    const late = i === 11;
    const speed = late ? span / 58 : span / 70;
    const x = -60 - i * step + (late ? Math.max(0, t - 10) : t) * speed;
    if (x < -60 || x > w + 60) return;
    const y = base + Math.sin(x / 90) * 5;
    const gait = Math.sin(t * (late ? 11 : 5.4) + i * 1.7);
    const up = Math.abs(gait) * 2 * size;
    const swing = Math.sin(t * 2.6 + i) * 2.5;
    const [lx, ly] = [x + 17 * size + swing, y - 26 * size - up];
    if (lit) return glow(g, lx, ly, 70 * size, '#ffb347', 0.36);
    shape(g, NIGHT, () => {
      g.ellipse(x, y - 45 * size - up, 6 * size, 6.6 * size, 0, 0, 7);
      g.roundRect(x - 7 * size, y - 39 * size - up, 14 * size, 25 * size, 5 * size);
    });
    stroke(g, NIGHT, 4.4 * size, () => {
      g.moveTo(x - 2 * size, y - 16 * size - up); g.lineTo(x - 2 * size + gait * 6 * size, y);
      g.moveTo(x + 2 * size, y - 16 * size - up); g.lineTo(x + 2 * size - gait * 6 * size, y);
      g.moveTo(x + 3 * size, y - 34 * size - up); g.lineTo(x + 15 * size, y - 37 * size - up);
    });
    stroke(g, '#3a2a1a', 1.4, () => { g.moveTo(x + 15 * size, y - 37 * size - up); g.lineTo(lx, ly - 8 * size); });
    shape(g, '#ffd27a', () => g.ellipse(lx, ly, 6.6 * size, 8.6 * size, 0, 0, 7));
    shape(g, '#d8322b', () => g.rect(lx - 4 * size, ly - 9.4 * size, 8 * size, 2.4 * size));
  });
};

/** A searchlight from a ship: where it lies, the town is seen for a moment. */
const beam: Draw = (g, t, { w, h, top }) => {
  const a = breath(t, EVENT_SECONDS, 3);
  const [x, y] = [w * 0.5, h + 60];
  // Three sweeps, then it stops and goes slowly back to one spot
  const turn = t < 58 ? Math.sin((t / 58) * Math.PI * 3) : Math.sin(Math.PI * 3) + ease((t - 58) / 8) * 0.34;
  const angle = -Math.PI / 2 + turn * (w < 720 ? 0.62 : 0.95);
  const long = Math.hypot(w, h) * 1.1;
  const wide = 0.13;
  const s = g.createRadialGradient(x, y, 0, x, y, long);
  s.addColorStop(0, '#fff8dccc');
  s.addColorStop(0.55, '#fff3c466');
  s.addColorStop(1, '#fff3c411');
  g.globalAlpha = a;
  for (const k of [1, 0.72]) {
    g.fillStyle = s;
    g.globalAlpha = a * (k === 1 ? 0.45 : 0.7);
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, long, angle - wide * k, angle + wide * k); g.fill();
  }
  g.globalAlpha = 1;
  const r = (h - top) * 0.6;
  glow(g, x + Math.cos(angle) * r, y + Math.sin(angle) * r, 130, PALE, a * 0.4);
};

/** Swans on their way: a long wedge, one of them carrying a suitcase. */
const swans: Draw = (g, t, { w, h, top }) => {
  const big = w < 720 ? 0.8 : 1.25;
  const lead = -80 + (t / 62) * (w + 620 * big);
  const bird = (x: number, y: number, s: number, i: number) => {
    const flap = Math.sin(t * 4.4 - i * 0.55);
    g.save();
    g.translate(x, y + flap * 3 * s);
    g.scale(s, s);
    shape(g, '#c9d2f0', () => { g.moveTo(-4, 0); g.quadraticCurveTo(-22, -10 - flap * 26, -40, -6 - flap * 36); g.quadraticCurveTo(-20, 2 - flap * 8, 12, 5); });
    shape(g, '#ffffff', () => g.ellipse(0, 2, 21, 7.6, -0.06, 0, 7));
    stroke(g, '#ffffff', 4.6, () => { g.moveTo(16, 0); g.quadraticCurveTo(32, -6, 46, -5); });
    shape(g, '#ffffff', () => g.ellipse(48, -5, 5.4, 3.8, 0.1, 0, 7));
    shape(g, '#f59a23', () => { g.moveTo(52, -7); g.lineTo(60, -3.4); g.lineTo(52, -2); });
    shape(g, '#eef1ff', () => { g.moveTo(9, 2); g.quadraticCurveTo(-6, -16 - flap * 28, -26, -14 - flap * 42); g.quadraticCurveTo(-14, 0 - flap * 6, -9, 5); });
    if (i === 7) {
      stroke(g, NIGHT, 1.6, () => { g.moveTo(0, 8); g.lineTo(-1, 20); });
      shape(g, '#b0683a', () => g.roundRect(-14, 20, 26, 18, 3));
      shape(g, '#ffd21e', () => g.rect(-14, 27, 26, 3));
    }
    g.restore();
  };
  for (let i = 12; i >= 0; i--) {
    const side = i % 2 ? 1 : -1;
    const back = Math.ceil(i / 2);
    const x = lead - back * 78 * big;
    if (x < -90 || x > w + 90) continue;
    bird(x, top + (h - top) * 0.36 + side * back * 27 * big - (x / w) * 50, big * (1 - back * 0.025), i);
  }
};

/** Torches behind dark windows: one asks, another answers in the same rhythm, at last the whole street says good night. */
const signals: Draw = (g, t, { w, h, top, homes }) => {
  const dice = mulberry(19);
  const spots = homes.length > 3 ? homes : Array.from({ length: 9 }, () => [w * (0.1 + dice() * 0.8), top + (h - top) * (0.15 + dice() * 0.6)] as const);
  const lamp = (i: number, a: number) => {
    const [x, y] = spots[i % spots.length]!;
    if (a <= 0) return;
    glow(g, x, y, 62, PALE, a * 0.75);
    shape(g, '#ffffff', () => g.arc(x, y, 5.5 * Math.min(1, a + 0.3), 0, 7));
  };
  const beat = (at: number, long: number) => ease((t - at) / 0.08) * ease((at + long - t) / 0.14);
  const words = [[0.2, 0.2, 0.7], [0.7, 0.2], [0.2, 0.7, 0.2, 0.7], [0.2, 0.2, 0.2], [0.7, 0.7, 0.2], [0.2, 0.7]];
  words.forEach((word, k) => {
    [k * 2, k * 2 + 1].forEach((who, turn) => {
      let at = 2 + k * 9 + turn * 4;
      for (const long of word) { lamp(who * 3 + k, beat(at, long + 0.15)); at += long + 0.45; }
    });
  });
  // おやすみ
  spots.forEach((_, i) => lamp(i, beat(58 + ((i * 7) % 10) * 0.5, 1) + beat(66, 1.1) * 0.9 + beat(69, 3.4)));
};

const balloon: Draw = (g, t, { w, h, top }) => {
  const k = t / (EVENT_SECONDS - 4);
  const size = w < 720 ? 1 : 1.35;
  const x = w * 0.66 + Math.sin(t * 0.34) * w * 0.13 - k * w * 0.18;
  const y = h + 60 - k * (h - top + 240);
  const lean = Math.cos(t * 0.34) * 0.16;
  glow(g, x, y, 150 * size, '#ff6a5a', 0.34);
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  g.scale(size, size);
  stroke(g, '#ffffffb0', 1.5, () => { g.moveTo(0, 40); g.bezierCurveTo(9, 66, -9, 88, 3 - lean * 40, 116); });
  shape(g, '#e3362c', () => { g.moveTo(0, 36); g.bezierCurveTo(-40, 14, -34, -36, 0, -36); g.bezierCurveTo(34, -36, 40, 14, 0, 36); });
  shape(g, '#e3362c', () => { g.moveTo(-5, 42); g.lineTo(5, 42); g.lineTo(0, 33); });
  shape(g, '#ff9a8c', () => g.ellipse(-11, -17, 5, 9, 0.5, 0, 7));
  g.translate(3 - lean * 40, 116);
  g.rotate(Math.sin(t * 1.3) * 0.25);
  shape(g, '#fffdf6', () => g.rect(-15, 0, 30, 20));
  stroke(g, '#c3a98a', 1.6, () => { g.moveTo(-15, 0); g.lineTo(0, 11); g.lineTo(15, 0); });
  g.restore();
};

/** Seen once a year, and not for long. */
const sled: Draw = (g, t, { w, h, top }) => {
  const size = w < 720 ? 0.72 : 1.15;
  // First only sparks, far off; then it comes over the town.
  const k = (t - 14) / 34;
  const way = (q: number) => [-0.12 * w + q * w * 1.5, top + (h - top) * (0.66 - q * 0.5) + Math.sin(q * 9) * 16] as const;
  const dice = mulberry(24);
  for (let i = 0; i < 150; i++) {
    const born = (i / 150) * 1.02;
    const age = (k - born) * 34;
    const [sx, sy, r] = [dice(), dice(), dice()];
    if (age < 0 || age > 13) continue;
    const [x, y] = way(born);
    const a = (1 - age / 13) * (0.5 + 0.5 * Math.sin(t * 6 + i));
    glow(g, x + (sx - 0.5) * 34, y + age * (5 + sy * 9), 4 + r * 7, i % 5 ? PALE : '#ffffff', a);
  }
  if (k < 0 || k > 1) return;
  const deer = (x: number, y: number, slope: number, i: number) => {
    const run = Math.sin(t * 9 + i * 1.1);
    g.save();
    g.translate(x, y + run * 1.5);
    g.rotate(slope);
    g.scale(size, size);
    stroke(g, NIGHT, 3.4, () => {
      g.moveTo(-13, 4); g.lineTo(-20 - run * 7, 21); g.moveTo(-9, 4); g.lineTo(-12 + run * 8, 21);
      g.moveTo(12, 4); g.lineTo(18 + run * 8, 20); g.moveTo(9, 4); g.lineTo(11 - run * 8, 21);
      g.moveTo(14, -2); g.lineTo(24, -17);
    });
    stroke(g, NIGHT, 2, () => { g.moveTo(25, -21); g.lineTo(20, -35); g.moveTo(22, -29); g.lineTo(14, -33); g.moveTo(28, -21); g.lineTo(30, -35); g.moveTo(29, -29); g.lineTo(36, -34); });
    shape(g, NIGHT, () => { g.ellipse(0, 0, 18, 8, 0, 0, 7); g.ellipse(29, -18, 8, 4.6, 0.35, 0, 7); });
    if (i === 0) glow(g, 38, -15, 15, '#ff5a4a', 1);
    g.restore();
  };
  const step = 0.062 * Math.max(1, (720 / w) * 0.62);
  glow(g, ...way(k), 230 * size, '#fff3c4', 0.58);
  glow(g, ...way(k + step * 1.5), 210 * size, '#fff3c4', 0.42);
  const at = (q: number) => { const [a, b] = [way(q), way(q + 0.01)]; return [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])] as const; };
  stroke(g, '#d9b35c', 1.6, () => { g.moveTo(...way(k)); for (let i = 1; i <= 10; i++) g.lineTo(...way(k + (step * 3.1 * i) / 10)); });
  for (let i = 0; i < 3; i++) { const [x, y, s] = at(k + step * (3 - i)); deer(x, y, s, i); }
  const [x, y, s] = at(k);
  g.save();
  g.translate(x, y);
  g.rotate(s);
  g.scale(size, size);
  shape(g, NIGHT, () => { g.moveTo(-34, -18); g.quadraticCurveTo(-36, 12, -20, 12); g.lineTo(20, 12); g.quadraticCurveTo(34, 8, 32, -12); g.quadraticCurveTo(22, 0, 6, -2); g.lineTo(-20, -3); });
  shape(g, NIGHT, () => { g.ellipse(-20, -20, 17, 20, -0.2, 0, 7); g.ellipse(6, -14, 11, 14, 0, 0, 7); g.arc(9, -32, 7.4, 0, 7); g.moveTo(2, -36); g.lineTo(-7, -46); g.lineTo(15, -39); });
  shape(g, '#ffffff', () => g.arc(-8, -46, 3, 0, 7));
  stroke(g, '#d9b35c', 3, () => { g.moveTo(-32, 21); g.lineTo(30, 21); g.quadraticCurveTo(44, 19, 40, 8); g.moveTo(-18, 12); g.lineTo(-18, 21); g.moveTo(16, 12); g.lineTo(16, 21); });
  g.restore();
};

const fireworks: Draw = (g, t, { w, h, top }) => {
  const dice = mulberry(31);
  const colours = ['#ffd45c', '#ff8a70', '#9fd0ff', '#ffffff', '#b8f0b0'];
  for (let i = 0; i < 11; i++) {
    // One, a long wait, one more, and then all that are left
    const at = [3, 16, 30, 40, 47, 55, 57, 59, 61, 62.5, 64][i]!;
    const [x, y, r] = [w * (0.18 + dice() * 0.64), top + (h - top) * (0.14 + dice() * 0.34), Math.min(w, h) * (0.15 + dice() * 0.12) * (i === 10 ? 1.6 : 1)];
    const k = t - at;
    if (k < 0 || k > 5.5) continue;
    if (k < 1.4) { const up = h - (h - y) * ease(k / 1.4); glow(g, x + Math.sin(k * 14) * 2, up, 12, PALE, 1); continue; }
    const b = k - 1.4;
    const open = 1 - Math.exp(-b * 2.4);
    glow(g, x, y, r * 1.5, colours[i % 5]!, Math.max(0, 0.5 - b * 0.6));
    for (const [ring, n] of [[1, 34], [0.62, 22], [0.3, 11]] as const)
      for (let s = 0; s < n; s++) {
        const q = (s / n) * Math.PI * 2 + ring;
        const [px, py] = [x + Math.cos(q) * r * ring * open, y + Math.sin(q) * r * ring * open + b * b * 5];
        glow(g, px, py, 7, ring === 0.62 ? '#ffffff' : colours[i % 5]!, Math.max(0, Math.min(1, 1.35 - b / 3)));
      }
  }
};

/** Where a light is seen first, as parts of the window. */
const FROM: Readonly<Record<EventKind, readonly [number, number]>> = { stars: [0.8, 0], lanterns: [0, 0.62], beam: [0.5, 1], swans: [0, 0.4], signals: [0.5, 0.5], balloon: [0.8, 1], sled: [0, 0.66], fireworks: [0.5, 1] };
/** Before it comes: a light at the edge it will come from, a little larger every second, and the first sparks. */
function coming(g: G, kind: EventKind, t: number, { w, h, top }: View) {
  const near = Math.min(1, Math.max(0, (t + EVENT_BEFORE) / EVENT_BEFORE)) * (t > 0 ? ease(1 - t / 4) : 1);
  if (near <= 0) return;
  const [x, y] = [FROM[kind][0] * w, top + FROM[kind][1] * (h - top)];
  glow(g, x, y, (90 + near * 230) * (w < 720 ? 0.75 : 1), PALE, near * (0.42 + Math.sin(t * 2.4) * 0.1));
  const dice = mulberry(5);
  for (let i = 0; i < 16; i++) {
    const [a, r, own] = [dice() * 7, 0.3 + dice() * 0.7, dice() * 7];
    glow(g, x + Math.cos(a + t * 0.05) * r * near * 190, y + Math.sin(a + t * 0.05) * r * near * 150, 7, '#ffffff', near * Math.max(0, Math.sin(t * 2 + own)));
  }
}

const DRAW: Readonly<Record<EventKind, Draw>> = { stars, lanterns, beam, swans, signals, balloon, sled, fireworks };
/** The second that stands for the whole of it where nothing should move. */
const STILL: Readonly<Record<EventKind, number>> = { stars: 38, lanterns: 34, beam: 10, swans: 34, signals: 70.5, balloon: 38, sled: 31, fireworks: 62 };

export function openEvent(root: HTMLElement, kind: EventKind, since: () => number | undefined, calm: boolean): { close(): void } {
  const canvas = document.createElement('canvas');
  canvas.className = 'shoto-event';
  canvas.setAttribute('aria-hidden', 'true');
  root.append(canvas);
  const g = canvas.getContext('2d')!;
  let frame = 0;
  let wait = 0;
  const view = (): View => {
    const top = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
    const homes = kind !== 'signals' ? [] : [...root.querySelectorAll<HTMLElement>('[data-place]:not(.is-been) .machi-name')].flatMap((el) => {
      const b = el.getBoundingClientRect();
      const [x, y] = [b.left + b.width / 2, b.top - 46];
      return b.height && x > 20 && x < innerWidth - 20 && y > top + 30 && y < innerHeight - 170 ? [[x, y] as const] : [];
    });
    return { w: innerWidth, h: innerHeight, top: Math.max(0, top), homes };
  };
  const draw = () => {
    const t = since();
    if (t === undefined || t < -EVENT_BEFORE - 1) return g.clearRect(0, 0, innerWidth, innerHeight);
    const v = view();
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(v.w * dpr) || canvas.height !== Math.round(v.h * dpr)) { canvas.width = Math.round(v.w * dpr); canvas.height = Math.round(v.h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, v.w, v.h);
    coming(g, kind, t, v);
    if (t >= 0) DRAW[kind](g, calm ? STILL[kind] : t, v);
    if (!calm) frame = requestAnimationFrame(draw);
    else wait = window.setTimeout(draw, 1000);
  };
  draw();
  return { close: () => { cancelAnimationFrame(frame); clearTimeout(wait); canvas.remove(); } };
}
