/** Draws the card of nenga.ts on a canvas. */
import { FLOCK, ODDS, SHAPES, type Animal, type Flock, type OddId, type ShapeId } from './nenga';

export type ColorId = 'kusa' | 'asa' | 'sora' | 'yoru';
interface Colors { label: string; /** What the card lies on. */ hall: string; ground: string; field: string; fieldEdge: string; wool: string; woolEdge: string; dark: string; darkEdge: string; face: string; text: string }
export const COLORS: Record<ColorId, Colors> = {
  kusa: { label: '草原', hall: '#639a52', ground: '#7db268', field: '#a5cf8e', fieldEdge: '#5d9150', wool: '#fffdf3', woolEdge: '#8d9c7c', dark: '#4f463f', darkEdge: '#2c2723', face: '#2c2a28', text: '#16210f' },
  asa: { label: '初日の出', hall: '#dd7a50', ground: '#f39a72', field: '#f9bf9a', fieldEdge: '#cf6f4b', wool: '#fffaf0', woolEdge: '#c08a70', dark: '#6b3340', darkEdge: '#411b26', face: '#3a1f28', text: '#35121a' },
  sora: { label: '青空', hall: '#5a9ac2', ground: '#74b0d6', field: '#a9d2ea', fieldEdge: '#4c89b0', wool: '#ffffff', woolEdge: '#7d9cb0', dark: '#2f4660', darkEdge: '#182738', face: '#1e2c3a', text: '#0f2230' },
  yoru: { label: '夜', hall: '#262c57', ground: '#3a4379', field: '#6771b3', fieldEdge: '#252c57', wool: '#fdf2c4', woolEdge: '#8d8768', dark: '#10122a', darkEdge: '#05060f', face: '#0e1024', text: '#fdf6dc' },
};
export const GREETINGS = ['あけましておめでとうございます', '謹賀新年', '今年もよろしくお願いします'] as const;

export interface Card {
  shape: ShapeId;
  color: ColorId;
  odd: OddId;
  flock: Flock;
  greeting: string;
  /** 「○○へ」, or ''. */
  to: string;
  message: string;
  from: string;
  display: string;
  sans: string;
}

const RED = '#d8321f';

function sheep(g: CanvasRenderingContext2D, c: Colors, a: Animal, s: number, odd: OddId | null) {
  const [wool, edge, face] = a.tone === 'wool' ? [c.wool, c.woolEdge, c.face] : a.tone === 'dark' ? [c.dark, c.darkEdge, c.darkEdge] : [c.field, c.fieldEdge, c.face];
  g.save();
  g.translate(a.x, a.y);
  g.scale(a.left ? s : -s, odd === 'sakasa' ? -s : s);
  // legs
  g.strokeStyle = face;
  g.lineWidth = 0.075;
  g.lineCap = 'round';
  g.beginPath();
  for (const x of [-0.12, 0.02, 0.17, 0.28]) {
    g.moveTo(x, 0.16);
    g.lineTo(x, 0.4);
  }
  g.stroke();
  // wool
  const puff = (grow: number) => {
    g.beginPath();
    for (const [x, y, r] of [[-0.16, 0.02, 0.17], [-0.02, -0.12, 0.19], [0.18, -0.1, 0.19], [0.31, 0.04, 0.16], [0.16, 0.12, 0.17], [-0.04, 0.12, 0.17]]) {
      g.moveTo(x + r + grow, y);
      g.arc(x, y, r + grow, 0, Math.PI * 2);
    }
    g.fill();
  };
  g.fillStyle = edge;
  puff(0.035);
  g.fillStyle = wool;
  puff(0);
  // face, turned left
  g.fillStyle = face;
  g.beginPath();
  g.ellipse(-0.33, -0.05, 0.115, 0.16, 0.25, 0, Math.PI * 2);
  g.ellipse(-0.19, -0.13, 0.09, 0.045, 0.3, 0, Math.PI * 2);
  g.fill();
  if (odd === 'mafura') {
    g.strokeStyle = RED;
    g.lineWidth = 0.14;
    g.beginPath();
    g.moveTo(-0.26, 0.1);
    g.quadraticCurveTo(-0.14, 0.07, -0.13, -0.08);
    g.moveTo(-0.15, 0.08);
    g.lineTo(-0.07, 0.29);
    g.stroke();
  }
  g.restore();
}

/** A tortoise in the colours of the flock, so it hides among them. */
function tortoise(g: CanvasRenderingContext2D, c: Colors, a: Animal, s: number) {
  const [shell, edge] = a.tone === 'wool' ? [c.wool, c.woolEdge] : [c.field, c.fieldEdge];
  g.save();
  g.translate(a.x, a.y);
  g.scale(a.left ? s : -s, s);
  g.fillStyle = c.face;
  for (const x of [-0.14, 0.2]) g.fillRect(x - 0.06, 0.12, 0.13, 0.22);
  g.beginPath();
  g.ellipse(-0.38, 0.02, 0.12, 0.1, -0.2, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(0.36, 0.1);
  g.lineTo(0.5, 0.2);
  g.lineTo(0.34, 0.2);
  g.fill();
  const dome = (r: number) => {
    g.beginPath();
    g.ellipse(0.04, 0.16, 0.36 + r, 0.42 + r, 0, Math.PI, 0);
    g.closePath();
    g.fill();
  };
  g.fillStyle = edge;
  dome(0.035);
  g.fillStyle = shell;
  dome(0);
  g.strokeStyle = edge;
  g.lineWidth = 0.045;
  g.beginPath();
  g.moveTo(-0.08, -0.2);
  g.lineTo(-0.02, 0.14);
  g.moveTo(0.18, -0.2);
  g.lineTo(0.1, 0.14);
  g.moveTo(-0.26, 0);
  g.lineTo(0.34, 0);
  g.stroke();
  g.restore();
}

/** Writes on one line, smaller if it must be. */
function fit(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, max: number, weight: number, family: string) {
  const set = (px: number) => (g.font = `${weight} ${px}px ${family}`);
  set(size);
  const wide = g.measureText(text).width;
  if (wide > max) set((size * max) / wide);
  g.fillText(text, x, y);
}

/** One of the flock where it stands (or where `a` says it is just now). */
export function drawAnimal(g: CanvasRenderingContext2D, color: ColorId, a: Animal, size: number, odd: OddId | null): void {
  if (odd === 'kame') tortoise(g, COLORS[color], a, size);
  else sheep(g, COLORS[color], a, size, odd);
}

/** Paints the card at `scale` pixels to a unit; sizes the canvas itself. */
export function drawCard(canvas: HTMLCanvasElement, card: Card, scale: number): void {
  const { w, h } = SHAPES[card.shape];
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const g = canvas.getContext('2d');
  if (!g) return;
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.fillStyle = COLORS[card.color].ground;
  g.fillRect(0, 0, w, h);
  const { animals, odd, size } = card.flock;
  animals.forEach((a, i) => drawAnimal(g, card.color, a, size, i === odd ? card.odd : null));
  drawWords(g, card);
}

/** Everything written on the card, in its own units. */
export function drawWords(g: CanvasRenderingContext2D, card: Card): void {
  const { w, h, top, bottom } = SHAPES[card.shape];
  const c = COLORS[card.color];
  const m = 62;
  const tall = card.shape === 'tate';
  g.fillStyle = c.text;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  // Above: whom it is for, the greeting, the year.
  if (tall) {
    const long = card.greeting === GREETINGS[0];
    const lines = long ? ['あけまして', 'おめでとうございます'] : [card.greeting];
    if (card.to) fit(g, card.to, m, 62, 34, w - m * 2 - 230, 700, card.sans);
    const size0 = long ? 84 : 118;
    const y0 = (card.to ? 104 : 70) + size0 / 2;
    lines.forEach((t, i) => fit(g, t, m - 4, (long ? y0 : y0 + 26) + i * size0 * 1.16, size0, w - m * 2, 800, card.display));
    g.textAlign = 'right';
    fit(g, '2027', w - m, card.to ? 66 : 84, 74, 230, 800, card.display);
  } else {
    if (card.to) fit(g, card.to, m, 50, 32, w - m * 2 - 260, 700, card.sans);
    fit(g, card.greeting, m - 3, card.to ? 122 : top / 2 + 4, 78, w - m * 2 - 210, 800, card.display);
    g.textAlign = 'right';
    fit(g, '2027', w - m, card.to ? 122 : top / 2 + 4, 78, 220, 800, card.display);
  }
  // Below: the question on the left, the message and the sender under it.
  g.textAlign = 'left';
  const ask = `羊が${FLOCK}匹。${ODDS[card.odd].ask}`;
  const base = h - bottom;
  if (tall) {
    fit(g, ask, m, base + 44, 36, w - m * 2, 800, card.sans);
    fit(g, card.message, m, base + 100, 40, w - m * 2, 600, card.sans);
    g.textAlign = 'right';
    if (card.from) fit(g, card.from, w - m, base + 150, 42, w - m * 2, 700, card.sans);
  } else {
    fit(g, ask, m, base + 44, 36, w - m * 2, 800, card.sans);
    const from = card.from ? Math.min(w * 0.4, card.from.length * 34 + 20) : 0;
    fit(g, card.message, m, base + 98, 30, w - m * 2 - from, 600, card.sans);
    g.textAlign = 'right';
    if (card.from) fit(g, card.from, w - m, base + 98, 32, w * 0.4, 700, card.sans);
  }
}
