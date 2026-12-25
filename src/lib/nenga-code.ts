/**
 * The card inside a link (/tools/nenga/#...): what was chosen and written, never the flock itself.
 * makeFlock() seats the same 2027 again from name and turn, so **people hold these links**: do not change makeFlock,
 * bigSheep, seedFor or the order of the lists below. A new form gets a new first number, and this reader stays.
 */
import { GREETINGS, type ColorId } from './nenga-draw.ts';
import type { OddId, ShapeId } from './nenga.ts';

export interface Sent {
  shape: ShapeId;
  color: ColorId;
  odd: OddId;
  greeting: string;
  turn: number;
  to: string;
  message: string;
  from: string;
}
const SHAPE_LIST: ShapeId[] = ['tate', 'yoko', 'mashikaku'];
const COLOR_LIST: ColorId[] = ['kusa', 'asa', 'sora', 'yoru'];
const ODD_LIST: OddId[] = ['mafura', 'kame', 'sakasa'];
const LIMITS = [20, 30, 20];
const cut = (text: string, most: number) => [...text.replace(/\s+/g, ' ').trim()].slice(0, most).join('');

export function encodeCard(c: Sent): string {
  const words = [c.to, c.message, c.from].map((t, i) => [...new TextEncoder().encode(cut(t, LIMITS[i]))]);
  const bytes = [
    1,
    SHAPE_LIST.indexOf(c.shape),
    COLOR_LIST.indexOf(c.color),
    ODD_LIST.indexOf(c.odd),
    Math.max(0, (GREETINGS as readonly string[]).indexOf(c.greeting)),
    c.turn >> 8,
    c.turn & 255,
    ...words.flatMap((w) => [w.length, ...w]),
  ];
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Null for anything that is not a whole card. */
export function decodeCard(code: string): Sent | null {
  if (!/^[\w-]{10,480}$/.test(code)) return null;
  try {
    const bytes = [...atob(code.replaceAll('-', '+').replaceAll('_', '/'))].map((c) => c.charCodeAt(0));
    let at = 0;
    const one = () => {
      if (at >= bytes.length) throw new Error('short');
      return bytes[at++];
    };
    if (one() !== 1) return null;
    const shape = SHAPE_LIST[one()];
    const color = COLOR_LIST[one()];
    const odd = ODD_LIST[one()];
    const greeting = GREETINGS[one()];
    const turn = one() * 256 + one();
    const [to, message, from] = LIMITS.map((most) => {
      const raw = Array.from({ length: one() }, one);
      return cut(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw)), most);
    });
    if (!shape || !color || !odd || !greeting || at !== bytes.length) return null;
    return { shape, color, odd, greeting, turn, to, message, from };
  } catch {
    return null;
  }
}
