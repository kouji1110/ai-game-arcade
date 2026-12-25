/**
 * 羊2027匹の年賀状 (/tools/nenga/): where every animal of the flock stands, and which one is odd.
 * Pure: the same card for the same shape, seed and text height. The drawing is in nenga-draw.ts.
 */
export const FLOCK = 2027;

export type ShapeId = 'tate' | 'yoko' | 'mashikaku';
/** Units: 10 to a millimetre on a postcard. `top`/`bottom` are kept free of sheep for the words. */
export const SHAPES: Record<ShapeId, { label: string; note: string; w: number; h: number; top: number; bottom: number }> = {
  tate: { label: 'たて', note: 'はがき', w: 1000, h: 1480, top: 330, bottom: 190 },
  yoko: { label: 'よこ', note: 'はがき', w: 1480, h: 1000, top: 190, bottom: 150 },
  mashikaku: { label: '正方形', note: 'トーク用', w: 1240, h: 1240, top: 210, bottom: 170 },
};
export type OddId = 'mafura' | 'kame' | 'sakasa';
export const ODDS: Record<OddId, { label: string; note: string; ask: string; what: string }> = {
  mafura: { label: 'マフラーの羊', note: 'やさしい', ask: '1匹だけ赤いマフラーの羊がいます。', what: '赤いマフラーの羊' },
  kame: { label: '羊ではないもの', note: 'ふつう', ask: '1匹だけ羊ではないものがいます。', what: '羊ではないもの' },
  sakasa: { label: 'さかさまの羊', note: 'むずかしい', ask: '1匹だけさかさまの羊がいます。', what: 'さかさまの羊' },
};

/** Part of the big picture an animal belongs to: field, the big sheep's wool, its face and legs. */
export type Tone = 'field' | 'wool' | 'dark';
export interface Animal {
  x: number;
  y: number;
  tone: Tone;
  left: boolean;
}
export interface Flock {
  animals: Animal[];
  /** Index of the odd one. */
  odd: number;
  /** Width of one animal. */
  size: number;
}

export function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The big sheep, in a frame about 2.2 wide and 1.6 high around (0,0), looking left. */
export function bigSheep(u: number, v: number): Tone {
  const within = (x: number, y: number, rx: number, ry = rx) => ((u - x) / rx) ** 2 + ((v - y) / ry) ** 2 < 1;
  // Eye and ear come first: they lie on the face.
  if (within(-0.8, -0.2, 0.062)) return 'wool';
  if (within(-0.78, -0.12, 0.23, 0.33) || within(-0.52, -0.27, 0.19, 0.085)) return 'dark';
  if (within(-0.72, -0.46, 0.2, 0.15)) return 'wool';
  const puffs = [[-0.42, -0.2], [-0.2, -0.38], [0.12, -0.43], [0.44, -0.36], [0.68, -0.14], [0.68, 0.14], [0.42, 0.28], [0.1, 0.32], [-0.22, 0.28], [-0.42, 0.08], [0.1, -0.05]];
  if (puffs.some(([x, y], i) => within(x, y, i === puffs.length - 1 ? 0.55 : 0.27))) return 'wool';
  if (v > 0.2 && v < 0.82 && [-0.32, -0.06, 0.3, 0.56].some((x) => Math.abs(u - x) < 0.068)) return 'dark';
  return 'field';
}

export function makeFlock(shape: ShapeId, seed: number): Flock {
  const { w, h, top, bottom } = SHAPES[shape];
  const rand = random(seed);
  const field = { x: 0, y: top, w, h: h - top - bottom };
  const spots = (pitch: number) => {
    const row = pitch * 0.84;
    const rows = Math.floor((field.h - pitch * 0.7) / row) + 1;
    const cols = Math.floor((field.w - pitch * 1.6) / pitch) + 1;
    const x0 = (field.w - (cols - 1) * pitch) / 2;
    const y0 = field.y + (field.h - (rows - 1) * row) / 2;
    const out: [number, number][] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push([x0 + (c + (r % 2 ? 0.25 : -0.25)) * pitch, y0 + r * row]);
    return out;
  };
  // The widest spacing that still seats everybody.
  let pitch = 60;
  let all = spots(pitch);
  while (all.length < FLOCK) all = spots((pitch -= 0.05));
  const unit = Math.min(field.w / 2.15, field.h / 1.66);
  const cx = field.x + field.w / 2 + unit * 0.02;
  const cy = field.y + field.h / 2 - unit * 0.02;
  const toneAt = (x: number, y: number) => bigSheep((x - cx) / unit, (y - cy) / unit);
  // Those too many leave from the field, never from the big sheep.
  const free = all.map((_, i) => i).filter((i) => toneAt(...all[i]) === 'field');
  const gone = new Set<number>();
  while (all.length - gone.size > FLOCK) gone.add(free[Math.floor(rand() * free.length)]);
  const animals = all
    .filter((_, i) => !gone.has(i))
    .map(([x, y]) => ({
      x: x + (rand() - 0.5) * pitch * 0.26,
      y: y + (rand() - 0.5) * pitch * 0.3,
      tone: toneAt(x, y),
      left: rand() < 0.5,
    }));
  // Not at the very edge, and not in the dark parts, where nothing can be told apart.
  const inner = animals
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => a.tone !== 'dark' && a.x > w * 0.06 && a.x < w * 0.94 && a.y > top + pitch * 1.5 && a.y < h - bottom - pitch * 1.5);
  return { animals, odd: inner[Math.floor(rand() * inner.length)].i, size: pitch * 1.06 };
}

export const MAX_TO = 60;
/** One name a line; blank lines and repeats are dropped. */
export function parseNames(text: string): string[] {
  return [...new Set(text.split(/\r?\n/).map((s) => s.trim().slice(0, 20)).filter(Boolean))].slice(0, MAX_TO);
}
/** Where the odd one stands for a person; `turn` moves it. */
export const seedFor = (name: string, turn: number) => hash(`${name}#${turn}`);

/** Whether a finger at (x, y) on the card is on the odd one. */
export function isFound(flock: Flock, x: number, y: number, slack = 1): boolean {
  const o = flock.animals[flock.odd];
  return Math.hypot(o.x - x, o.y - y) < flock.size * slack;
}

/** A file name without the marks file systems refuse. */
export function fileName(name: string): string {
  const safe = name.replace(/[\\/:*?"<>|.\s]+/g, '');
  return `nenga-2027${safe ? `-${safe}` : ''}.png`;
}
