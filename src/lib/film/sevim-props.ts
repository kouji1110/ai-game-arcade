import { MARGIN, lerp, rand, type Pt, type View } from './engine';
import type { Figure } from './figures';
import { TAU, box, disc, poly, type Ctx } from './kit';

/** Colours and things of Sevim's film: the yellow of the bus, the green of the strait, brick red for her, pencil and paper. */
export const PENCIL = '#2b2522';
export const CHALK = '#fbf1d9';
export const BUS = '#f0b323';
export const BUSDARK = '#b97d12';
export const STRAIT = '#2c7377';
export const NIGHT = '#17243a';
export const RED = '#c9452f';
export const PAPER = '#f7efdc';
export const PLASTER = '#e3c58c';
export const LAMP = '#ffd98a';
export const WOOD = '#8b5a3a';
export const wide = (v: View) => v.hw + MARGIN;

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const SKIN = '#dda47c';
const SHE = { wide: 1.04, long: 1, jaw: 0.55, nose: 'hook', eyes: 'round', brow: 1.7, stout: 1 } as const;
const HE = { wide: 0.95, long: 1.08, jaw: 0.35, nose: 'long', eyes: 'droop', brow: 1, glasses: '#2b2522', stout: 0.9 } as const;
const BROTHER = { wide: 1.1, long: 1, jaw: 0.9, nose: 'hook', eyes: 'narrow', brow: 1.9, stout: 1.15 } as const;
const GRAN = { wide: 1.08, long: 0.96, jaw: 0.5, nose: 'hook', eyes: 'narrow', brow: 1.4, lines: 1, stout: 1.1 } as const;
const MOTHER = { wide: 1.02, long: 1, jaw: 0.4, nose: 'long', eyes: 'droop', brow: 1.3, stout: 1.12 } as const;
const ELIF = { wide: 0.98, long: 1.02, jaw: 0.45, nose: 'small', eyes: 'round', brow: 1.6, stout: 0.94 } as const;
export const LOOKS = {
  kid3: { skin: SKIN, robe: RED, trim: CHALK, head: 'puffs', hair: '#2a1a15', cut: 'dress', bare: true, grown: 0.06, look: SHE },
  kid9: { skin: SKIN, robe: RED, trim: CHALK, head: 'braids', hair: '#2a1a15', cut: 'dress', grown: 0.34, look: SHE },
  kid12: { skin: SKIN, robe: RED, trim: CHALK, head: 'braids', hair: '#2a1a15', cut: 'dress', grown: 0.5, look: SHE },
  teen: { skin: SKIN, robe: RED, trim: CHALK, head: 'tail', hair: '#2a1a15', cut: 'dress', grown: 0.92, look: SHE },
  young: { skin: SKIN, robe: RED, trim: CHALK, head: 'tail', hair: '#2a1a15', cut: 'dress', look: SHE },
  bride: { skin: SKIN, robe: '#fbf5e8', trim: '#e6d5b0', head: 'tail', hair: '#2a1a15', cut: 'robe', look: SHE },
  driver: { skin: SKIN, robe: RED, trim: CHALK, head: 'tail', hair: '#2a1a15', cut: 'trousers', legs: '#34405a', look: { ...SHE, lines: 0.15, stout: 1.05 } },
  mid: { skin: '#d9a07a', robe: RED, trim: CHALK, head: 'tail', hair: '#3a2720', cut: 'trousers', legs: '#34405a', look: { ...SHE, lines: 0.4, stout: 1.14 } },
  late: { skin: '#d8a27e', robe: RED, trim: CHALK, head: 'tail', hair: '#8d827a', cut: 'trousers', legs: '#34405a', look: { ...SHE, lines: 0.75, stout: 1.16 } },
  old: { skin: '#d6a383', robe: RED, trim: CHALK, head: 'tail', hair: '#d6cfc6', cut: 'trousers', legs: '#34405a', look: { ...SHE, lines: 1, stout: 1.08 } },
  gran: { skin: '#cf9772', robe: '#5c4470', trim: '#e6c987', pattern: 'dots', head: 'bun', hair: '#e8e2d8', look: GRAN },
  mother: { skin: '#d59d78', robe: '#3f7f73', trim: '#f0dfb4', head: 'bun', hair: '#2d1d18', look: MOTHER },
  midMother: { skin: '#d19b79', robe: '#3f7f73', trim: '#f0dfb4', head: 'bun', hair: '#8d837c', look: { ...MOTHER, lines: 0.65 } },
  father: { skin: '#c98f68', robe: '#6d7f96', trim: '#f0e3c8', head: 'flat', cloth: '#4a4238', hair: '#221814', cut: 'trousers', legs: '#4a4238', look: { wide: 1.08, long: 1.02, jaw: 0.75, nose: 'hook', eyes: 'round', brow: 1.8, beard: 'moustache', stout: 1.14 } },
  kemal4: { skin: SKIN, robe: '#35639a', trim: '#e9e2cf', head: 'short', hair: '#231713', cut: 'trousers', legs: '#5a4a3c', grown: 0.12, look: { ...BROTHER, brow: 1.4 } },
  kemal: { skin: '#cd946c', robe: '#35639a', trim: '#e9e2cf', head: 'short', hair: '#231713', cut: 'trousers', legs: '#2f3c50', look: { ...BROTHER, beard: 'stubble' } },
  kemalMid: { skin: '#cb9470', robe: '#35639a', trim: '#e9e2cf', head: 'short', hair: '#4a403a', cut: 'trousers', legs: '#2f3c50', look: { ...BROTHER, beard: 'stubble', lines: 0.45 } },
  kemalOld: { skin: '#c99575', robe: '#35639a', trim: '#e9e2cf', head: 'grey', hair: '#cfc8bf', cut: 'trousers', legs: '#2f3c50', look: { ...BROTHER, lines: 0.95 } },
  murat: { skin: '#e2b08c', robe: '#7f9a72', trim: '#f2ead2', head: 'short', hair: '#3a2a20', cut: 'trousers', legs: '#54493c', look: HE },
  muratMid: { skin: '#dfae8c', robe: '#7f9a72', trim: '#f2ead2', head: 'short', hair: '#6d6056', cut: 'trousers', legs: '#54493c', look: { ...HE, lines: 0.45 } },
  muratOld: { skin: '#dbab8c', robe: '#7f9a72', trim: '#f2ead2', head: 'grey', hair: '#e6e0d6', cut: 'trousers', legs: '#54493c', look: { ...HE, lines: 0.95 } },
  hanna: { skin: '#f0c4a4', robe: '#4c6aa3', trim: '#f0e6d2', head: 'bob', hair: '#c99a4e', cut: 'dress', look: { wide: 1.02, long: 1.05, jaw: 0.65, nose: 'small', eyes: 'narrow', brow: 1.1, lines: 0.3, stout: 1.04 } },
  elif6: { skin: '#e0ab86', robe: '#3aa08e', trim: '#fff3d8', head: 'puffs', hair: '#3a2118', cut: 'dress', bare: true, grown: 0.16, look: ELIF },
  elif: { skin: '#e0ab86', robe: '#3aa08e', trim: '#fff3d8', head: 'bob', hair: '#3a2118', cut: 'trousers', legs: '#3a3f55', look: ELIF },
  boardMan: { skin: '#c48f6b', robe: '#7a6a58', trim: '#d8c8a4', head: 'cap', cloth: '#51483d', hair: '#7a6d62', cut: 'trousers', legs: '#40382f', look: { wide: 0.92, long: 1.12, jaw: 0.6, nose: 'long', eyes: 'droop', brow: 1.4, beard: 'stubble', lines: 0.7, stout: 0.86 } },
  fisher: { skin: '#c08a66', robe: '#46617a', trim: '#d8c8a4', head: 'grey', hair: '#a79c90', cut: 'trousers', legs: '#40382f', look: { wide: 0.94, long: 1.1, jaw: 0.6, nose: 'long', eyes: 'droop', brow: 1.4, beard: 'full', lines: 0.6, stout: 0.9 } },
} as const satisfies Record<string, Look>;

/**
 * The line of this film is the pencil of her notebook: it runs along flat, and goes once round where the life says a name got its
 * circle. `rings` are [x, half width, half height]; a half width of 0 leaves the line flat.
 */
export function row(v: View, y: number, rings: readonly (readonly [x: number, rx: number, ry?: number])[] = []): Pt[] {
  const out: Pt[] = [[-wide(v), y]];
  for (const [x, rx, ry = rx] of rings) if (rx > 1) for (let i = 0; i <= 72; i++) { const a = Math.PI / 2 - (i / 72) * TAU * 1.035; out.push([x + Math.cos(a) * rx * (1 + 0.03 * Math.sin(a * 2)), y - ry + Math.sin(a) * ry]); }
  return [...out, [wide(v), y]];
}

/** The other shore: hills, domes, thin towers. */
export function shore(ctx: Ctx, v: View, y: number, colour: string, s = 1, from = -Infinity) {
  ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(-wide(v), y);
  for (let x = -wide(v); x <= wide(v); x += 20) ctx.lineTo(x, y - s * (26 + 22 * Math.sin(x / 190 + 1) + 12 * Math.sin(x / 71)));
  ctx.lineTo(wide(v), y); ctx.fill();
  for (const [x, k] of [[-760, 0.8], [-330, 1], [260, 0.72], [690, 0.95]] as const) {
    if (x < from) continue; const b = y - 34 * s; const r = 44 * k * s;
    ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, b, r, Math.PI, 0); ctx.fill(); box(ctx, x - r * 1.5, b - 2, r * 3, 40 * s, 2, colour); for (const q of [-1, 1]) { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x + q * r * 1.1, b, r * 0.42, Math.PI, 0); ctx.fill(); }
    for (const q of [-1.75, 1.75]) { box(ctx, x + q * r - 3 * s, b - r * 1.9, 6 * s, r * 2.3, 0, colour); poly(ctx, [[x + q * r - 4 * s, b - r * 1.88], [x + q * r, b - r * 2.4], [x + q * r + 4 * s, b - r * 1.88]], colour); }
  }
}
/** The sea between, with a few strokes of light. */
export function sea(ctx: Ctx, v: View, y: number, h: number, colour: string, t: number, light = 'rgba(255,240,205,0.4)') {
  box(ctx, -wide(v), y, wide(v) * 2, h, 0, colour);
  for (let i = 0; i < 34; i++) { const w = 26 + rand(i) * 70; const x = ((rand(i + 40) * wide(v) * 2 + t * (4 + rand(i + 3) * 7)) % (wide(v) * 2)) - wide(v); box(ctx, x, y + 10 + rand(i + 80) * (h - 20), w, 3.5, 2, light); }
}

/** 「おばあさん」, her father's old American car, seen from its right side, driving to the right. `inside` is seen through its windows. */
export function oldCar(ctx: Ctx, x: number, y: number, s: number, inside?: () => void, colour = '#4f8f86', soot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20,12,16,0.3)'; ctx.beginPath(); ctx.ellipse(0, 6, 440, 17, 0, 0, TAU); ctx.fill();
  const glass = () => { ctx.beginPath(); ctx.moveTo(-262, -146); ctx.quadraticCurveTo(-246, -268, -176, -274); ctx.lineTo(96, -274); ctx.quadraticCurveTo(156, -268, 206, -146); ctx.closePath(); };
  glass(); ctx.fillStyle = '#c4d6cd'; ctx.fill();
  if (inside) { ctx.save(); glass(); ctx.clip(); box(ctx, -300, -196, 560, 90, 0, '#6d5140'); inside(); ctx.restore(); }
  glass(); ctx.strokeStyle = '#eee3c9'; ctx.lineWidth = 22; ctx.stroke();
  box(ctx, -196, -298, 312, 22, 11, soot ? '#3a3330' : '#eee3c9'); box(ctx, -42, -276, 13, 132, 0, '#eee3c9');
  ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(-430, -54); ctx.lineTo(-436, -140); ctx.quadraticCurveTo(-424, -164, -396, -152); ctx.lineTo(222, -152); ctx.quadraticCurveTo(396, -150, 424, -112); ctx.lineTo(430, -54); ctx.closePath(); ctx.fill();
  box(ctx, -434, -76, 866, 26, 6, 'rgba(20,20,30,0.22)'); box(ctx, -432, -112, 860, 7, 3, '#eee3c9'); for (const dx of [-36, 214]) box(ctx, dx, -150, 3, 92, 0, 'rgba(20,20,30,0.3)'); for (const dx of [-24, 150]) box(ctx, dx, -136, 34, 7, 3, '#eee3c9');
  box(ctx, 404, -64, 44, 16, 7, '#d8d3c6'); box(ctx, -452, -64, 44, 16, 7, '#d8d3c6'); disc(ctx, 412, -110, 16, '#fff2c4'); box(ctx, -442, -136, 12, 28, 4, RED);
  for (const wx of [-270, 280]) { ctx.fillStyle = 'rgba(20,16,20,0.75)'; ctx.beginPath(); ctx.arc(wx, -46, 66, Math.PI, 0); ctx.fill(); disc(ctx, wx, -42, 47, '#201c20'); disc(ctx, wx, -42, 27, '#eee3c9'); disc(ctx, wx, -42, 12, '#8f8a80'); }
  ctx.restore();
}

/** The windows of the yellow bus: three behind, the front one with the slope of the windscreen. */
const PANES = [[-400, 158], [-226, 158], [-52, 158]] as const;
/** The yellow bus from its right side, driving to the right (`way` -1: from its left side, to the left). */
export function yellowBus(ctx: Ctx, x: number, y: number, s: number, o: { inside?: () => void; way?: 1 | -1; t?: number; go?: number; hang?: 'ring' | 'clock'; dents?: boolean; mirror?: boolean } = {}) {
  const t = o.t ?? 0; const shake = o.go ? Math.sin(t * 17) * 1.4 * o.go : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.way ?? 1), s);
  ctx.fillStyle = 'rgba(20,12,16,0.3)'; ctx.beginPath(); ctx.ellipse(0, 5, 440, 16, 0, 0, TAU); ctx.fill(); ctx.translate(0, shake);
  ctx.fillStyle = BUS; ctx.beginPath(); ctx.moveTo(-430, -40); ctx.lineTo(-430, -326); ctx.quadraticCurveTo(-428, -356, -398, -356); ctx.lineTo(300, -356); ctx.quadraticCurveTo(334, -354, 352, -322); ctx.lineTo(420, -170); ctx.quadraticCurveTo(436, -150, 436, -120); ctx.lineTo(436, -40); ctx.closePath(); ctx.fill();
  const glass = () => { ctx.beginPath(); for (const [wx, w] of PANES) ctx.roundRect(wx, -318, w, 158, 9); ctx.moveTo(130, -318); ctx.lineTo(306, -318); ctx.lineTo(378, -160); ctx.lineTo(130, -160); ctx.closePath(); };
  glass(); ctx.fillStyle = '#bfd3cf'; ctx.fill();
  ctx.save(); glass(); ctx.clip(); box(ctx, -440, -196, 900, 60, 0, '#7e93a0'); o.inside?.(); ctx.restore();
  box(ctx, 222, -318, 8, 158, 0, BUS); box(ctx, -430, -140, 866, 20, 0, CHALK); box(ctx, -430, -62, 866, 24, 0, BUSDARK); box(ctx, 118, -330, 3, 282, 0, 'rgba(90,50,10,0.45)'); box(ctx, 134, -112, 30, 7, 3, BUSDARK);
  if (o.dents) for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(120,70,10,0.28)'; ctx.beginPath(); ctx.ellipse(-400 + i * 50, -346 + rand(i) * 9, 9, 4, 0, 0, TAU); ctx.fill(); }
  const sway = Math.sin(t * 2.6) * 0.16 * (o.go ?? 0.3);
  if (o.hang === 'ring') { ctx.save(); ctx.translate(-322, -318); ctx.rotate(sway); box(ctx, -1.5, 0, 3, 32, 0, '#3a3330'); ctx.strokeStyle = '#3a3330'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 56, 24, 0, TAU); ctx.stroke(); ctx.restore(); }
  if (o.hang === 'clock') wallClock(ctx, -322, -270, 0.44, 10 * 60 + 4, t);
  if (o.mirror !== false) { box(ctx, 372, -262, 7, 66, 2, '#3a3330'); box(ctx, 368, -268, 22, 46, 6, '#3a3330'); }
  disc(ctx, 420, -92, 17, '#fff2c4'); box(ctx, -436, -126, 10, 40, 3, RED);
  for (const wx of [-262, 268]) { ctx.fillStyle = 'rgba(30,20,10,0.8)'; ctx.beginPath(); ctx.arc(wx, -42, 62, Math.PI, 0); ctx.fill(); disc(ctx, wx, -40 - shake, 45, '#201c20'); ctx.save(); ctx.translate(wx, -40 - shake); ctx.rotate(t * 5 * (o.go ?? 0)); disc(ctx, 0, 0, 22, '#cfc8ba'); for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); disc(ctx, 0, 13, 3.4, '#5a534c'); } ctx.restore(); }
  ctx.restore();
}

/** A clock in a case on the wall: `min` is what it says, in minutes from twelve; the pendulum goes by itself. */
export function wallClock(ctx: Ctx, x: number, y: number, s: number, min: number, t: number, wood: string = WOOD, still = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [[-52, -58], [0, -92], [52, -58]], wood); box(ctx, -46, -60, 92, 176, 6, wood); box(ctx, -30, 44, 60, 60, 4, '#2a1c16');
  ctx.save(); ctx.translate(0, 34); ctx.rotate(still ? 0.02 : Math.sin(t * 4.4 + x) * 0.32); box(ctx, -2, 0, 4, 52, 1, '#e5bd62'); disc(ctx, 0, 54, 11, '#e5bd62'); ctx.restore();
  disc(ctx, 0, -10, 40, '#e5bd62'); disc(ctx, 0, -10, 35, PAPER); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; box(ctx, Math.sin(a) * 29 - 1.5, -10 - Math.cos(a) * 29 - 1.5, 3, 3, 1, PENCIL); }
  ctx.strokeStyle = PENCIL; for (const [turn, long, w] of [[min / 720, 17, 5], [min / 60, 26, 3.4]] as const) { const a = turn * TAU; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(Math.sin(a) * long, -10 - Math.cos(a) * long); ctx.stroke(); }
  ctx.restore();
}
/** The eleven clocks of the shop: where each hangs, and how many minutes it is off. */
export const ELEVEN = [[-420, -330, 0.95, -2, '#6d4430'], [-300, -350, 0.8, 1, '#8b5a3a'], [-190, -322, 1, 0, '#54392c'], [-70, -350, 0.78, 3, '#a06a3f'], [40, -326, 0.96, -1, '#6d4430'], [156, -352, 0.8, 2, '#8b5a3a'], [268, -324, 1, -3, '#54392c'], [384, -346, 0.86, 1, '#a06a3f'], [-360, -176, 0.8, 4, '#8b5a3a'], [-20, -182, 0.8, -1, '#54392c'], [330, -170, 0.84, 2, '#6d4430']] as const;
export const clocks = (ctx: Ctx, t: number, min: number, n = 11, still = false) => { for (const [x, y, s, off, wood] of ELEVEN.slice(0, n)) wallClock(ctx, x, y, s, min + off, t, wood, still); };

/** Writing in pencil. */
export function write(ctx: Ctx, text: string, x: number, y: number, size: number, colour = PENCIL, align: CanvasTextAlign = 'left', turn = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillStyle = colour; ctx.font = `600 ${size}px "Klee One", "Hiragino Maru Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 0); ctx.restore();
}
/** A pencil going round a name; `k` 0–1 is how far. */
export function circled(ctx: Ctx, x: number, y: number, rx: number, ry: number, k: number, colour = PENCIL, w = 7) {
  if (k <= 0) return; ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i <= 60; i++) { const a = -2.2 + (i / 60) * TAU * 1.06 * k; const g = 1 + (i / 60) * 0.05; ctx.lineTo(x + Math.cos(a) * rx * g, y + Math.sin(a) * ry * g); } ctx.stroke();
}
/** The open notebook from edge to edge, with its ruled lines. */
export function page(ctx: Ctx, v: View, gap: number, first: number) {
  box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, 4000, 0, PAPER); for (let y = first - gap * 12; y < 900; y += gap) box(ctx, -wide(v), y, wide(v) * 2, 3, 0, '#c9d3cd'); box(ctx, -404, -v.hh - 420, 4, 4000, 0, '#e2a99a');
}

export function pot(ctx: Ctx, x: number, y: number, s: number, turn = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); ctx.strokeStyle = '#59616a'; ctx.lineWidth = 7; for (const q of [-1, 1]) { ctx.beginPath(); ctx.arc(q * 50, -4, 13, 0, TAU); ctx.stroke(); } box(ctx, -46, -36, 92, 66, 13, '#8f9aa3'); box(ctx, -52, -40, 104, 11, 5, '#b9c2c8'); box(ctx, 14, -26, 24, 50, 9, 'rgba(30,40,50,0.18)'); ctx.restore(); }
export function spoon(ctx: Ctx, x: number, y: number, turn: number) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); box(ctx, -5, -70, 10, 82, 5, '#a06a3f'); ctx.fillStyle = '#a06a3f'; ctx.beginPath(); ctx.ellipse(0, -80, 14, 20, 0, 0, TAU); ctx.fill(); ctx.restore(); }
export function can(ctx: Ctx, x: number, y: number, colour: string, s = 1) { box(ctx, x - 19 * s, y - 46 * s, 38 * s, 46 * s, 4, colour); ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(x, y - 47 * s, 13 * s, Math.PI, 0); ctx.stroke(); }
/** A leather jacket on its hanger. */
export function jacket(ctx: Ctx, x: number, y: number, s: number, colour: string, turn = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); ctx.strokeStyle = '#d8c8a4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.arc(8, -18, 8, Math.PI, 0.6); ctx.stroke();
  poly(ctx, [[-20, 0], [20, 0], [58, 16], [76, 128], [52, 134], [44, 66], [46, 150], [-46, 150], [-44, 66], [-52, 134], [-76, 128], [-58, 16]], colour); poly(ctx, [[-20, 0], [0, 42], [20, 0], [30, 14], [6, 62], [-6, 62], [-30, 14]], 'rgba(0,0,0,0.3)'); box(ctx, -2, 60, 4, 90, 0, '#d8c8a4'); ctx.restore();
}
export function kitchen(ctx: Ctx, v: View, floor: number, wall: string, sky: string, lamp: number) {
  ctx.fillStyle = wall; ctx.fillRect(-wide(v), -v.hh - 420, wide(v) * 2, v.hh + 420 + floor); box(ctx, -wide(v), -10, wide(v) * 2, floor + 10, 0, 'rgba(60,40,60,0.16)');
  for (let i = -9; i < 10; i++) box(ctx, i * 100, floor, 98, 900, 0, i % 2 ? '#a9634a' : '#96543f'); box(ctx, -wide(v), floor - 5, wide(v) * 2, 9, 0, '#5a3528');
  box(ctx, -92, -372, 184, 172, 3, '#efe2c4'); box(ctx, -80, -360, 160, 148, 0, sky); box(ctx, -4, -360, 8, 148, 0, '#efe2c4'); box(ctx, -80, -290, 160, 7, 0, '#efe2c4');
  box(ctx, -440, -230, 190, 12, 2, WOOD); for (const [i, c] of ['#b9c2c8', RED, '#e5bd62', '#8f9aa3'].entries()) box(ctx, -426 + i * 45, -230 - 34 - (i % 2) * 14, 34, 34 + (i % 2) * 14, 5, c);
  if (lamp > 0) { box(ctx, 176, -v.hh - 420, 4, v.hh + 420 - 262, 0, '#3a2a28'); poly(ctx, [[146, -232], [162, -266], [194, -266], [210, -232]], '#4f8f86'); ctx.save(); ctx.globalAlpha *= lamp * 0.2; poly(ctx, [[150, -230], [206, -230], [470, floor], [-120, floor]], LAMP); ctx.restore(); disc(ctx, 178, -230, 12, '#fff2c8'); }
}
export function tableAt(ctx: Ctx, y: number, half: number, floor: number) { box(ctx, -half, y, half * 2, 17, 3, '#b5794c'); box(ctx, -half + 16, y + 17, half * 2 - 32, 14, 0, WOOD); for (const s of [-1, 1]) box(ctx, s * (half - 32) - 8, y + 20, 16, floor - y - 10, 1, WOOD); }
export function stool(ctx: Ctx, x: number, y: number, h = 74) { box(ctx, x - 38, y - 4, 76, 11, 3, WOOD); for (const s of [-1, 1]) box(ctx, x + s * 28 - 4, y + 6, 8, h, 1, '#6b4230'); }
/** A black cargo ship going by, bow to the left. */
export function bigShip(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); poly(ctx, [[-520, -150], [560, -120], [560, 20], [-430, 20]], '#1f2630'); poly(ctx, [[-446, -10], [560, -10], [560, 20], [-430, 20]], '#8d352b'); box(ctx, 300, -330, 190, 215, 4, '#ece7d8'); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) box(ctx, 314 + i * 29, -316 + r * 44, 18, 16, 2, '#38505a'); box(ctx, 392, -398, 56, 74, 3, '#c8622f');
  for (let i = 0; i < 6; i++) box(ctx, -360 + i * 106, -176, 94, 42, 3, ['#5f7d85', '#b5673c', '#8b8f62'][i % 3]!); ctx.restore();
}
/** Broken slabs and the bars that stick out of them. */
export function rubble(ctx: Ctx, v: View, y: number, colour: string, seed = 0) {
  for (let i = 0; i < 26; i++) { const x = lerp(-wide(v), wide(v), i / 25) + rand(i + seed) * 40; const w = 90 + rand(i + 3 + seed) * 130; ctx.save(); ctx.translate(x, y + rand(i + 8) * 50); ctx.rotate((rand(i + 5 + seed) - 0.5) * 1.1); box(ctx, -w / 2, -16, w, 30, 2, i % 3 ? colour : '#8d8580'); box(ctx, -w / 2, 8, w, 7, 0, 'rgba(10,10,20,0.3)'); if (i % 4 === 0) { ctx.strokeStyle = '#7d5a45'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.quadraticCurveTo(w / 2 + 34, -6, w / 2 + 42, -34); ctx.stroke(); } ctx.restore(); }
}
