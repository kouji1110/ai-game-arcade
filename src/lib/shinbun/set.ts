import { phrasesOf } from '../phrase-break';

/** How となり町日報 is set: upright, as papers are. Only the setting; the words are those of issues.ts. */

export type Piece = string | { side: string };
/**
 * Numbers in an upright line: one digit stands by itself, two lie side by side in the space of one letter, longer ones go
 * down digit by digit (their comma is not set), and a decimal point becomes a dot in the middle.
 */
export function upright(text: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const m of text.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    const digits = m[0].replaceAll(',', '');
    if (/^\d\d$/.test(digits)) out.push({ side: digits });
    else out.push([...digits].map((d) => (d === '.' ? '・' : String.fromCharCode(d.charCodeAt(0) + 0xfee0))).join(''));
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  // Neighbouring strings become one.
  return out.reduce<Piece[]>((list, p) => {
    const last = list.at(-1);
    if (typeof p === 'string' && typeof last === 'string') list[list.length - 1] = last + p;
    else list.push(p);
    return list;
  }, []);
}
/** How many letters long an upright line is. */
export const lengthOf = (text: string): number => upright(text).reduce((n, p) => n + (typeof p === 'string' ? [...p].length : 1), 0);

/** A number and what it counts (「210円」「1.4キロ」), which no line or column may cut in two: every second piece is one. */
export const wholes = (text: string): string[] =>
  text.split(/(\d[\d,]*(?:\.\d+)?[万億]?(?:円|人|個|本|枚|日|月|年|歳|度|分|秒|時間|時|回|匹|件|台|通|足|冊|軒|号|票|羽|頭|杯|歩|段|点|割|番地|番|か月|週間|キロ|メートル|センチ|グラム|トン|％|%)?)/);

function keep(el: Element, text: string, nodes: (part: string) => Node[]): void {
  el.replaceChildren(
    ...wholes(text).flatMap((part, i) => {
      if (!(i % 2)) return part ? nodes(part) : [];
      const span = document.createElement('span');
      span.style.whiteSpace = 'nowrap';
      span.append(...nodes(part));
      return [span];
    }),
  );
}

/** For upright lines. */
export function put(el: Element, text: string): void {
  keep(el, text, (part) => upright(part).map((p) => (typeof p === 'string' ? document.createTextNode(p) : Object.assign(document.createElement('span'), { className: 'nip-side2', textContent: p.side }))));
}

/** For lines that lie down. */
export const lay = (el: Element, text: string): void => keep(el, text, (part) => [document.createTextNode(part)]);

/**
 * The headline as large as its place allows: `width` × `height` pixels, lines `lead` of the letter apart. Of the ways to turn
 * it that give (nearly) the same size, the one with the fewest and most even lines wins.
 */
export function setHead(head: string, width: number, height: number, lead = 1.12): { lines: string[]; size: number } {
  // 「…」は stays one piece.
  const parts = phrasesOf(head).reduce<string[]>((list, part) => {
    if (/」$/.test(list.at(-1) ?? '') && /^[ぁ-ゖ]/.test(part)) list[list.length - 1] += part;
    else list.push(part);
    return list;
  }, []);
  let best = { lines: [head], size: 0, score: -1 };
  for (let cut = 0; cut < 2 ** (parts.length - 1); cut++) {
    const lines = [''];
    for (const [i, part] of parts.entries()) {
      lines[lines.length - 1] += part;
      if ((cut >> i) & 1) lines.push('');
    }
    const lengths = lines.map(lengthOf);
    const most = Math.max(...lengths);
    const size = Math.min(height / most, width / (lines.length * lead));
    // A line of one or two letters before a long one looks like a mistake; so does a turn that no comma asked for.
    const thin = lengths.filter((n) => n < 3).length;
    const loose = lines.slice(0, -1).filter((l) => !/[、。」]$/.test(l)).length;
    // What somebody said, or a word held up, stays together when it can.
    const open = lines.slice(0, -1).filter((l, i) => !l.endsWith('、') && lines.slice(0, i + 1).join('').lastIndexOf('「') > lines.slice(0, i + 1).join('').lastIndexOf('」')).length;
    const score = size * (1 - 0.07 * thin - 0.035 * loose - 0.2 * open - 0.03 * (lines.length - 1));
    if (score > best.score) best = { lines, size, score };
  }
  return { lines: best.lines, size: best.size };
}

/** The columns of the body: how many one above the other, and how many letters deep, so that the text fills lines `across` wide. */
export function setColumns(paragraphs: readonly string[], across: number, least = 11, most = 16): { rows: number; deep: number; used: number } {
  const need = (deep: number) => paragraphs.reduce((n, p) => n + Math.ceil((lengthOf(p) + 1.5) / deep), 0);
  for (let rows = 1; rows < 9; rows++) for (let deep = least; deep <= most; deep++) if (need(deep) + rows * 0.5 <= rows * across) return { rows, deep, used: need(deep) + 1 };
  return { rows: 9, deep: most, used: across };
}
