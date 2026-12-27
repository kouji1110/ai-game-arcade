/**
 * The lines of the picture of a talk in the street (scripts/soudan-picture.ts): lines turn between phrases, never
 * leave one letter alone, and the type is as large as the words allow.
 */
import { phrasesOf } from './phrase-break';

/** The width of a piece of text at one size of type. */
export type Measure = (text: string) => number;

/** Never at the head of a line. */
const NOT_FIRST = /^[、。，．！？!?」』）〉》】・…〜ー～:：,.)\]ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ々]/;
/** Never at the end of one. */
const NOT_LAST = /[「『（〈《【([]$/;
/** 「部屋が」: a particle after kanji or katakana is as good a place as between two phrases, even inside one. */
const PARTICLE = /[一-龥々ァ-ヴー][がをはにもでへ]$/;

export interface Wrapped {
  lines: string[];
  /** A line had to turn inside a phrase. */
  cut: boolean;
}

export function wrapLines(text: string, width: number, measure: Measure): Wrapped {
  const chars = [...text];
  const n = chars.length;
  const between = new Set<number>();
  let at = 0;
  for (const phrase of phrasesOf(text)) between.add((at += [...phrase].length));
  const best: { cost: number; from: number; cut: boolean }[] = [{ cost: 0, from: 0, cut: false }];
  for (let end = 1; end <= n; end++) {
    best[end] = { cost: Infinity, from: end - 1, cut: true };
    for (let from = end - 1; from >= 0; from--) {
      const line = chars.slice(from, end).join('').trim();
      const w = measure(line);
      if (w > width && end - from > 1) break;
      const cut = end < n && !between.has(end) && !PARTICLE.test(chars.slice(0, end).join(''));
      const alone = [...line].length < 2 && n > 1;
      const bad = alone || (from > 0 && NOT_FIRST.test(line)) || (end < n && NOT_LAST.test(line));
      // In this order: nothing forbidden, no phrase cut, few lines, lines of a length.
      const cost = best[from]!.cost + (bad ? 1e9 : 0) + (cut ? 1e7 : 0) + 1e6 + ((width - w) / width) ** 2 * 1e4;
      if (cost < best[end]!.cost) best[end] = { cost, from, cut: cut || best[from]!.cut };
    }
  }
  const lines: string[] = [];
  for (let end = n; end > 0; end = best[end]!.from) lines.unshift(chars.slice(best[end]!.from, end).join('').trim());
  return { lines, cut: n > 0 && best[n]!.cut };
}

/**
 * The largest of `sizes` (given from the largest) at which the words take at most `most` lines and no phrase is cut.
 * Failing that the largest that keeps to the lines, and at the last the smallest.
 */
export function fitLines(text: string, sizes: readonly number[], width: number, most: number, measureAt: (size: number) => Measure): { size: number; lines: string[] } {
  const all = sizes.map((size) => ({ size, ...wrapLines(text, width, measureAt(size)) }));
  const { size, lines } = all.find((t) => t.lines.length <= most && !t.cut) ?? all.find((t) => t.lines.length <= most) ?? all.at(-1)!;
  return { size, lines };
}
