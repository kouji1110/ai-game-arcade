import { MARGIN, clamp01, lerp, rand, type Pt, type View } from './engine';
import { TAU, box, disc, poly, type Ctx } from './kit';
import type { Figure } from './figures';

/** Colours and things that come back again and again in Lucía's film. */
export const GREEN = '#2f7d62';
export const RED = '#c8462f';
export const CREAM = '#f6ecd6';
export const PLASTER = '#e9cf96';
export const CORD = '#1f1b20';
export const WOOD = '#8a5a3a';
export const DARKWOOD = '#573524';
export const NIGHT = '#13223c';
export const DEEP = '#0b1528';
export const BRASS = '#e0ad4a';
export const LAMP = '#ffd27a';
export const RIVER = '#5b7f86';
export const STEEL = '#33424c';
export const SKIN = '#d9a27c';

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
export const LOOKS = {
  meo: { skin: '#cf9870', robe: '#e8dfc8', trim: '#a78a62', head: 'flat', hair: '#3a2a22', cloth: '#5d5348', cut: 'trousers', legs: '#4a4d58', look: { wide: 0.92, long: 1.08, jaw: 0.85, nose: 'hook', eyes: 'narrow', brow: 1.9, beard: 'moustache', stout: 1.06 } },
  rosa: { skin: '#dba680', robe: '#7a4b62', trim: '#f0dcc0', head: 'bun', hair: '#33211c', cut: 'dress', look: { wide: 1.08, long: 0.97, jaw: 0.5, nose: 'round', eyes: 'droop', brow: 0.9, stout: 1.14 } },
  child: { skin: SKIN, robe: '#d8a544', trim: '#fff4dc', head: 'bob', hair: '#3b2620', cut: 'dress', grown: 0.05, bare: true, look: { jaw: 0.4, eyes: 'round', mole: true } },
  young: { skin: SKIN, robe: '#2f6f73', trim: '#f6ecd6', head: 'bob', hair: '#3b2620', cut: 'dress', look: { wide: 0.96, long: 1.03, jaw: 0.15, nose: 'long', brow: 1.3, mole: true, stout: 0.92 } },
  mid: { skin: SKIN, robe: '#b5533c', trim: '#f6ecd6', head: 'bob', hair: '#4a332c', cut: 'dress', look: { wide: 0.98, long: 1.04, jaw: 0.25, nose: 'long', brow: 1.3, mole: true, lines: 0.35 } },
  old: { skin: '#d3a083', robe: '#5a5f8c', trim: '#f6ecd6', head: 'bun', hair: '#d9d3cb', cut: 'dress', look: { wide: 1.0, long: 1.02, jaw: 0.4, nose: 'long', brow: 1.2, mole: true, lines: 0.9, stout: 1.06 } },
  alberto: { skin: '#c99068', robe: '#9db4c0', trim: '#5f7683', head: 'short', hair: '#231a1a', cut: 'trousers', legs: '#3b3a45', look: { wide: 1.05, jaw: 0.75, nose: 'round', eyes: 'dot', brow: 1.5, stout: 1.16 } },
  tito: { skin: '#c99068', robe: '#5b5148', trim: '#d9cba8', head: 'grey', hair: '#cfc8bf', cut: 'trousers', legs: '#33313a', look: { wide: 0.92, long: 1.1, jaw: 0.8, nose: 'hook', eyes: 'narrow', brow: 1.9, beard: 'moustache', lines: 0.9 } },
  martina: { skin: '#cf9871', robe: '#e2b23f', trim: '#3a5f8a', head: 'tail', hair: '#2c1d1b', cut: 'trousers', legs: '#3a5f8a', look: { wide: 1.04, long: 0.98, jaw: 0.55, eyes: 'narrow', brow: 1.7, nose: 'small' } },
} as const satisfies Record<string, Look>;

/** 照代, the other operator, in Osaka. */
export const TERUYO = { skin: '#e3b48e', robe: '#33507d', trim: '#f0e3cd', head: 'bob', hair: '#17141a', cut: 'dress', look: { wide: 1.1, long: 0.96, jaw: 0.45, eyes: 'narrow', brow: 0.8, glasses: '#2a2630', stout: 0.94 } } as const;

/** Corrugated tin: upright waves of light and dark. */
export function tin(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string, shade = 0.16) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < w / 22; i++) {
    ctx.fillStyle = `rgba(20,12,20,${shade})`;
    ctx.fillRect(x + i * 22, y, Math.min(9, w - i * 22), h);
    ctx.fillStyle = `rgba(255,248,226,${shade * 0.9})`;
    ctx.fillRect(x + i * 22 + 12, y, Math.min(4, Math.max(0, w - i * 22 - 12)), h);
  }
}

/** A flat city of lit windows. `lit` says which windows are on (0–1). */
export function city(ctx: Ctx, view: View, a: number, base: number, colour: string, lit: (n: number) => number, height = 200, seed = 0) {
  const n = Math.ceil((view.hw + MARGIN) / 62);
  for (let i = -n; i < n; i++) {
    const h = 70 + rand(i + 77 + seed) * height;
    ctx.globalAlpha = a;
    box(ctx, i * 62, base - h, 60, h + 2, 0, colour);
    for (let j = 0; j < Math.floor(h / 44); j++) {
      for (let k = 0; k < 2; k++) {
        const on = clamp01(lit(rand(i * 9 + j * 3 + k + seed)));
        if (on <= 0) continue;
        ctx.globalAlpha = a * on;
        box(ctx, i * 62 + 12 + k * 22, base + 14 - h + j * 42, 13, 20, 1, LAMP);
      }
    }
  }
  ctx.globalAlpha = a;
}

export interface PhoneState {
  /** How far apart its pieces are, 0 whole – 1 laid out. */
  apart?: number;
  /** How far the receiver is lifted off, 0–1. */
  lift?: number;
  shake?: number;
  dial?: number;
  /** Screws in place, 0–4. */
  screws?: number;
}
/** Where the cord goes in, for a phone drawn at x, y with scale s. */
export const phoneBack = (x: number, y: number, s: number): Pt => [x - 104 * s, y - 14 * s];

/** The black telephone from Alberto's table, standing on y. */
export function phone(ctx: Ctx, x: number, y: number, s: number, st: PhoneState = {}) {
  const k = st.apart ?? 0;
  const lift = st.lift ?? 0;
  const shake = st.shake ?? 0;
  ctx.save();
  ctx.translate(x + shake * 2.5, y);
  ctx.scale(s, s);
  if (k < 0.5) {
    ctx.fillStyle = 'rgba(16,8,16,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 128, 10, 0, 0, TAU);
    ctx.fill();
  }
  // Inside: base plate, two bells, a coil of wire. Seen only when it is open.
  if (k > 0.01) {
    box(ctx, -96, -20 + k * 26, 192, 14, 4, '#6d6f74');
    disc(ctx, -52 - k * 150, -44 - k * 80, 27, BRASS);
    disc(ctx, -52 - k * 150, -44 - k * 80, 8, '#7c5a22');
    disc(ctx, 52 + k * 150, -44 - k * 80, 27, BRASS);
    disc(ctx, 52 + k * 150, -44 - k * 80, 8, '#7c5a22');
    box(ctx, -20 + k * 225, -58 + k * 34, 44, 34, 5, '#a8432c');
    for (let i = 0; i < 6; i++) box(ctx, -17 + k * 225 + i * 7, -58 + k * 34, 3, 34, 1, '#e59a63');
  }
  // The shell.
  ctx.save();
  ctx.translate(-k * 235, k * 12);
  poly(ctx, [[-104, 0], [-98, -26], [-62, -104], [62, -104], [98, -26], [104, 0]], '#17151a');
  poly(ctx, [[-90, -28], [-57, -98], [-30, -98], [-58, -28]], 'rgba(255,255,255,0.09)');
  box(ctx, -104, -10, 208, 10, 5, '#0d0c10');
  box(ctx, -60, -122, 22, 24, 5, '#17151a');
  box(ctx, 38, -122, 22, 24, 5, '#17151a');
  ctx.restore();
  // The dial.
  ctx.save();
  ctx.translate(0, -52 + k * -112);
  disc(ctx, 0, 0, 41, '#c9c2b4');
  disc(ctx, 0, 0, 38, '#26232a');
  for (let i = 0; i < 10; i++) {
    const g = -0.9 - i * 0.47;
    disc(ctx, Math.cos(g) * 27, Math.sin(g) * 27, 6.6, CREAM);
  }
  ctx.rotate(st.dial ?? 0);
  for (let i = 0; i < 10; i++) {
    const g = -0.9 - i * 0.47;
    ctx.strokeStyle = '#26232a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(Math.cos(g) * 27, Math.sin(g) * 27, 7, 0, TAU);
    ctx.stroke();
  }
  disc(ctx, 0, 0, 13, '#c9c2b4');
  ctx.restore();
  // The receiver.
  ctx.save();
  ctx.translate(lift * 20, -122 - lift * 130 - k * 145);
  ctx.rotate(-lift * 0.5 + shake * 0.03);
  receiver(ctx, 1);
  ctx.restore();
  // The four screws.
  for (let i = 0; i < 4; i++) {
    const there = clamp01((st.screws ?? 4) - i);
    if (k < 0.02 || there <= 0) continue;
    ctx.globalAlpha *= there;
    const sx = lerp((i - 1.5) * 50, (i - 1.5) * 64, k);
    screw(ctx, sx, lerp(-14, 62, k), 1);
    ctx.globalAlpha /= there;
  }
  ctx.restore();
}
export function receiver(ctx: Ctx, s: number) {
  ctx.save();
  ctx.scale(s, s);
  ctx.strokeStyle = '#1b181e';
  ctx.lineWidth = 19;
  ctx.beginPath();
  ctx.moveTo(-78, 6);
  ctx.quadraticCurveTo(0, -26, 78, 6);
  ctx.stroke();
  box(ctx, -108, -4, 48, 28, 11, '#1b181e');
  box(ctx, 60, -4, 48, 28, 11, '#1b181e');
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-66, -4);
  ctx.quadraticCurveTo(0, -31, 66, -4);
  ctx.stroke();
  ctx.restore();
}
export function screw(ctx: Ctx, x: number, y: number, s: number) {
  disc(ctx, x, y, 8.5 * s, '#d8d2c4');
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.6);
  box(ctx, -6.5 * s, -1.2 * s, 13 * s, 2.4 * s, 1, '#5f5a55');
  ctx.restore();
}

/** A plug from the switchboard, tip up. */
export function plug(ctx: Ctx, x: number, y: number, s: number, turn = 0, colour: string = RED) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(s, s);
  box(ctx, -4, -46, 8, 30, 3, BRASS);
  disc(ctx, 0, -47, 6, '#f3cd7c');
  box(ctx, -5.5, -34, 11, 3.5, 1, '#2a2320');
  box(ctx, -9, -20, 18, 34, 5, colour);
  box(ctx, -6, 12, 12, 10, 3, '#1b181e');
  ctx.restore();
}

/** Meo's carved boat, half green and half red; `funnel` is the colour of its chimney. */
export function boat(ctx: Ctx, x: number, y: number, s: number, funnel: string, k = 1, rim = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const hull: Pt[] = [[-120, -34], [-92, 22], [84, 22], [122, -40], [70, -30], [-80, -30]];
  if (rim) {
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 12;
    ctx.beginPath();
    hull.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.closePath();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.rect(-130, -140, 130 + 260 * (k - 0.5) * (k > 0.5 ? 1 : 0), 200);
  ctx.save();
  ctx.clip();
  poly(ctx, hull, GREEN);
  ctx.restore();
  if (k > 0.5) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -140, 260 * (k - 0.5), 200);
    ctx.clip();
    poly(ctx, hull, RED);
    ctx.restore();
  }
  box(ctx, -62, -66, 104, 34, 4, CREAM);
  for (let i = 0; i < 3; i++) disc(ctx, -42 + i * 32, -49, 7, STEEL);
  box(ctx, -18, -112, 30, 48, 2, funnel);
  ctx.restore();
}

/** The transporter bridge; the gondola hangs at `at` (-1 left bank – 1 right bank). */
export const BRIDGE = { half: 330, top: -290, foot: 130 };
export const gondolaX = (at: number) => at * (BRIDGE.half - 95);
export function bridge(ctx: Ctx, at: number, colour: string) {
  const { half, top, foot } = BRIDGE;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const x = side * half;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 9;
    for (const dx of [-34, 34]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * 1.25, foot);
      ctx.lineTo(x + dx * 0.7, top);
      ctx.stroke();
    }
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 7; i++) {
      const y0 = lerp(foot, top, i / 7);
      const y1 = lerp(foot, top, (i + 1) / 7);
      const w = lerp(42, 24, i / 7);
      ctx.beginPath();
      ctx.moveTo(x - w, y0);
      ctx.lineTo(x + w, y1);
      ctx.moveTo(x + w, y0);
      ctx.lineTo(x - w, y1);
      ctx.stroke();
    }
    box(ctx, x - 62, foot - 10, 124, 26, 3, '#a89a86');
  }
  // The girder along the top.
  ctx.strokeStyle = colour;
  ctx.lineWidth = 6;
  ctx.strokeRect(-half - 60, top - 2, half * 2 + 120, 40);
  ctx.lineWidth = 2.6;
  for (let x = -half - 60; x < half + 60; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, top + 38);
    ctx.lineTo(x + 20, top);
    ctx.lineTo(x + 40, top + 38);
    ctx.stroke();
  }
  const g = gondolaX(at);
  box(ctx, g - 70, top + 36, 140, 12, 4, CORD);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.4;
  for (const [a, b] of [[-60, -82], [-20, 30], [20, -30], [60, 82]]) {
    ctx.beginPath();
    ctx.moveTo(g + a, top + 46);
    ctx.lineTo(g + b, 40);
    ctx.stroke();
  }
}
/** The floor and rail of the gondola, drawn over the people on it. */
export function gondola(ctx: Ctx, at: number) {
  const g = gondolaX(at);
  box(ctx, g - 100, 112, 200, 16, 3, DARKWOOD);
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(g - 96, 74);
  ctx.lineTo(g + 96, 74);
  for (const x of [-96, -48, 0, 48, 96]) {
    ctx.moveTo(g + x, 74);
    ctx.lineTo(g + x, 112);
  }
  ctx.stroke();
}
export function ripples(ctx: Ctx, t: number, a: number, view: View, top: number, colour: string) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4;
  for (let i = 0; i < 40; i++) {
    const y = top + 14 + (i % 8) * 26;
    const x = lerp(-view.hw - 60, view.hw + 60, rand(i)) + Math.sin(t * 0.6 + i) * 16;
    const w = 14 + rand(i + 60) * 38;
    ctx.globalAlpha = a * (0.25 + 0.3 * Math.abs(Math.sin(t * 0.9 + i * 1.3)));
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = a;
}

/** Counts rings: one dot a ring, in a row. `n` rings have gone, the newest still swelling. */
export function rings(ctx: Ctx, a: number, y: number, total: number, n: number, colour: string, dark: string, gap = 40) {
  for (let i = 0; i < total; i++) {
    const p = clamp01((n - i) * 4);
    const x = (i - (total - 1) / 2) * gap;
    ctx.globalAlpha = a * 0.55;
    disc(ctx, x, y, 8, dark);
    ctx.globalAlpha = a * p;
    disc(ctx, x, y, 8 + 9 * Math.max(0, 1 - Math.max(0, n - i)) * p, colour);
  }
  ctx.globalAlpha = a;
}

export function snow(ctx: Ctx, t: number, a: number, view: View, n = 130) {
  for (let i = 0; i < n; i++) {
    const h = view.hh * 2 + 60;
    const y = -view.hh - 30 + ((rand(i) * h + t * (46 + rand(i + 9) * 50)) % h);
    ctx.globalAlpha = a * 0.9;
    disc(ctx, lerp(-view.hw - 40, view.hw + 40, rand(i + 50)) + Math.sin(t * 0.9 + i) * 16, y, 2.4 + rand(i + 90) * 3.8, '#ffffff');
  }
  ctx.globalAlpha = a;
}

/** A window in a wall, with whatever is seen through it. */
export function pane(ctx: Ctx, x: number, y: number, w: number, h: number, glass: string, frame: string, inside?: () => void) {
  box(ctx, x - 12, y - 12, w + 24, h + 24, 4, frame);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = glass;
  ctx.fillRect(x, y, w, h);
  inside?.();
  ctx.restore();
}
export const bars = (ctx: Ctx, x: number, y: number, w: number, h: number, frame: string) => {
  ctx.fillStyle = frame;
  ctx.fillRect(x + w / 2 - 4, y, 8, h);
  ctx.fillRect(x, y + h * 0.4, w, 7);
};
