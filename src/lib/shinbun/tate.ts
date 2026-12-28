/**
 * Upright lines for a canvas, which cannot set them itself (the picture of a 号外, src/scripts/gougai-picture.ts):
 * how each letter stands, where a line may turn, and how large a body of text may be in its place.
 * The page's own setting (CSS, src/lib/shinbun/set.ts) is followed.
 */
import { upright, wholes } from './set';

/**
 * How a letter stands. up: as it is. turn: lying on its side (brackets, dashes, words in Latin letters). long: ー and 〜,
 * turned and mirrored. point: 、。 move to the upper right. small: っ and its like, a little up and right.
 */
export type How = 'up' | 'turn' | 'long' | 'point' | 'small';
export interface Cell {
  t: string;
  how: How;
  /** How much of the line it takes, in letters. */
  em: number;
}

/** The width of a word in Latin letters, in letters. */
export type Latin = (word: string) => number;

const TURN = /^[「」『』（）()［］\[\]【】〈〉《》｛｝{}：；＝=…‥―—－\-–_]$/;
const LONG = /^[ー～〜]$/;
const POINT = /^[、。，．]$/;
const SMALL = /^[ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ]$/;

const letters = (s: string): string[] => [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(s)].map((p) => p.segment);

function cell(t: string): Cell {
  const how: How = TURN.test(t) ? 'turn' : LONG.test(t) ? 'long' : POINT.test(t) ? 'point' : SMALL.test(t) ? 'small' : 'up';
  return { t, how, em: 1 };
}

function cellsOfPart(text: string, latin: Latin): Cell[] {
  return upright(text).flatMap((p) => {
    // Two digits side by side in the space of one letter.
    if (typeof p !== 'string') return [{ t: p.side, how: 'up' as How, em: 1 }];
    return p.split(/([A-Za-z][A-Za-z .,'!?&]*[A-Za-z!?.]|[A-Za-z])/).flatMap((s, i) => (i % 2 ? [{ t: s, how: 'turn' as How, em: latin(s) }] : letters(s).map(cell)));
  });
}

/** The text in pieces no line may cut: a letter, or a number with what it counts. */
export function groupsOf(text: string, latin: Latin = (w) => w.length * 0.55): Cell[][] {
  return wholes(text).flatMap((part, i) => (i % 2 ? [cellsOfPart(part, latin)] : cellsOfPart(part, latin).map((c) => [c])));
}

export const emOf = (cells: readonly Cell[]): number => cells.reduce((n, c) => n + c.em, 0);

/** Never at the head of a line. */
const NOT_FIRST = /^[、。，．！？!?」』）)］】〉》｝・…‥ー～〜：々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ]/;
/** Never at its end. */
const NOT_LAST = /[「『（(［【〈《｛]$/;

export interface Line {
  cells: Cell[];
  /** Left empty at its head, in letters. */
  indent: number;
  /** The last line of its paragraph, which is not spread to the foot. */
  last: boolean;
}

/** The lines of one paragraph, `deep` letters each. What may not stand at a head takes the letter before it along. */
export function breakLines(text: string, deep: number, indent = 1, latin?: Latin): Line[] {
  const groups = groupsOf(text, latin);
  const lines: Line[] = [];
  let from = 0;
  while (from < groups.length) {
    const head = lines.length ? 0 : indent;
    let to = from;
    let used = head;
    while (to < groups.length && (to === from || used + emOf(groups[to]!) <= deep + 1e-6)) used += emOf(groups[to++]!);
    const bad = (at: number) => NOT_FIRST.test(groups[at]![0]!.t) || NOT_LAST.test(groups[at - 1]!.at(-1)!.t);
    let turn = to;
    while (turn < groups.length && turn > from + 1 && bad(turn)) turn--;
    // Nowhere to turn: let it be.
    if (turn < groups.length && bad(turn)) turn = to;
    lines.push({ cells: groups.slice(from, turn).flat(), indent: head, last: turn === groups.length });
    from = turn;
  }
  return lines;
}

/** Sentences, never cut inside what somebody said. */
export function sentences(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let now = '';
  for (const c of text) {
    now += c;
    if ('「『（'.includes(c)) depth++;
    else if ('」』）'.includes(c)) depth = Math.max(0, depth - 1);
    else if (c === '。' && !depth) {
      out.push(now);
      now = '';
    }
  }
  if (now) out.push(now);
  return out;
}

export interface Body {
  size: number;
  /** Rows of columns, one above the other. */
  rows: number;
  /** Letters in a column. */
  deep: number;
  lines: Line[];
}

/**
 * The body in `width` × `height` pixels, as large as `sizes` (from the largest) allow, in one row of columns or two.
 * What does not fit even at the smallest is left out by whole sentences from the end.
 */
export function fitBody(paragraphs: readonly string[], width: number, height: number, sizes: readonly number[], { lead = 1.75, between = 30, latin }: { lead?: number; between?: number; latin?: Latin } = {}): Body {
  let told = paragraphs.map(sentences);
  for (;;) {
    const text = told.map((p) => p.join('')).filter(Boolean);
    for (const size of sizes) {
      for (const rows of [1, 2]) {
        const deep = Math.floor((height - (rows - 1) * between) / rows / size);
        // A column too short breaks every word; one too long is hard to follow.
        if (deep < 9 || deep > 22) continue;
        const lines = text.flatMap((p) => breakLines(p, deep, 1, latin));
        if (lines.length <= rows * Math.floor(width / (size * lead))) return { size, rows, deep, lines };
      }
    }
    const at = told.findLastIndex((p) => p.length);
    if (at < 0) return { size: sizes.at(-1)!, rows: 1, deep: Math.floor(height / sizes.at(-1)!), lines: [] };
    told = told.map((p, i) => (i === at ? p.slice(0, -1) : p));
  }
}
