/**
 * Words and a small picture for the wool of 「ほどいて、編む」, and the link that carries them to somebody else.
 * They stand behind the # of the address, so no server ever sees them. **People hold these links**: a new form
 * gets a new first letter, and this reader stays.
 */
import { phrasesOf } from './phrase-break';

export const LINES = 3;
/** Full-width letters in a line; ASCII letters count as half. */
export const LINE = 5;
export const CHART = { cols: 15, rows: 12 } as const;
/** `chart`: the cells row by row from the top, '.' nothing, '#' the first wool, 'o' the second; '' without a picture. */
export interface Knit {
  text: string;
  chart: string;
}

/** Pictures to begin from, one button each. '#' the first wool, 'o' the second; the names are read on the buttons. */
export const MODELS: Readonly<Record<string, readonly string[]>> = {
  ハート: ['', '', '...##...##', '..####.####', '..#########', '..#########', '...#######', '....#####', '.....###', '......#'],
  ねこ: ['', '...#.......#', '...##.....##', '...#########', '...##o###o##', '...#########', '...####o####', '....#######', '...#########..#', '..###########.#', '..#############'],
  ひつじ: ['', '....##.##.##', '...###########', '.oo###########', 'oooo##########', 'o#oo##########', 'oooo##########', '.oo.#########', '.....##.##.##', '.....oo....oo', '.....oo....oo'],
  鏡もち: ['.......oo', '......oooo', '......oooo', '.....######', '....########', '....########', '...##########', '..############', '..############', '...##########', '..oooooooooooo', '....oo....oo'],
  カメ: ['', '', '', '....ooooo', '..oooo#oooo.##', '.oo#ooooo#oo###', '.oooo#o#ooo####', 'ooooooooooooo#', '.############', '..##......##', '..##......##'],
  雪だるま: ['......###', '.....#####', '.....#o#o#', '.....#####', '....ooooooo', '...#######oo', '..#########oo', '..####o####', '..#########', '..####o####', '...#######'],
};
export const modelChart = (name: string): string =>
  Array.from({ length: CHART.rows }, (_, y) => (MODELS[name]?.[y] ?? '').padEnd(CHART.cols, '.')).join('');

const wide = (s: string) => [...s].reduce((n, c) => n + (/[ -~]/.test(c) ? 0.55 : 1), 0);

const MOST = LINE + 0.3;
/** Pieces put together to at most `parts` lines, as even as can be; null when they do not fit. */
function packed(pieces: readonly string[], parts: number): string[] | null {
  let best: string[] | null = null;
  const size = (lines: readonly string[]) => Math.max(...lines.map(wide));
  const go = (at: number, lines: string[]): void => {
    if (at === pieces.length) {
      if (size(lines) <= MOST && (!best || size(lines) < size(best))) best = lines;
      return;
    }
    if (lines.length && wide(lines.at(-1)! + pieces[at]) <= MOST) go(at + 1, [...lines.slice(0, -1), lines.at(-1)! + pieces[at]]);
    if (lines.length < parts) go(at + 1, [...lines, pieces[at]!]);
  };
  go(0, []);
  return best;
}
/** A long line is broken between phrases, else between words, and only when neither fits in the middle of one. */
function broken(line: string): string[] {
  const parts = Math.ceil(wide(line) / MOST);
  if (parts <= 1) return [line];
  if (parts > LINES) return Array.from({ length: parts }, () => line);
  const words = [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(line)].map((x) => x.segment);
  const all = [...line];
  const each = Math.ceil(all.length / parts);
  const lines = packed(phrasesOf(line), parts) ?? packed(words, parts) ?? Array.from({ length: parts }, (_, i) => all.slice(i * each, (i + 1) * each).join(''));
  return lines.map((l) => l.trim()).filter(Boolean);
}

/** The lines as they are knitted, or null when there are too many letters. Emoji have no shape in one colour and are left out. */
export function linesOf(text: string): string[] | null {
  const lines = text
    .normalize('NFC')
    .replace(/[\p{Extended_Pictographic}\p{Cc}\u200d\ufe0f]/gu, (c) => (c === '\n' || /[0-9#*]/.test(c) ? c : ''))
    .split(/[\n\u3000]+/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .flatMap(broken);
  return lines.length <= LINES ? lines : null;
}

/** The rows of the picture without the empty ones round it; null when nothing is drawn. */
export function chartRows(chart: string): string[] | null {
  if (!/[#o]/.test(chart)) return null;
  const rows = Array.from({ length: CHART.rows }, (_, y) => chart.slice(y * CHART.cols, (y + 1) * CHART.cols));
  const used = rows.map((r) => /[#o]/.test(r));
  const inner = rows.slice(used.indexOf(true), used.lastIndexOf(true) + 1);
  const left = Math.min(...inner.map((r) => r.search(/[#o]/)).filter((n) => n >= 0));
  const right = Math.max(...inner.map((r) => Math.max(r.lastIndexOf('#'), r.lastIndexOf('o'))));
  return inner.map((r) => r.slice(left, right + 1));
}

const whole = (chart: string) => chart.length === CHART.cols * CHART.rows && /^[.#o]+$/.test(chart);

export function encodeKnit({ text, chart }: Knit): string {
  // Four cells in one byte.
  const cells = whole(chart) && /[#o]/.test(chart) ? Array.from({ length: chart.length / 4 }, (_, i) => [...chart.slice(i * 4, i * 4 + 4)].reduce((n, c) => n * 4 + '.#o'.indexOf(c), 0)) : [];
  const bytes = [cells.length, ...cells, ...new TextEncoder().encode(text)];
  return `a${btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}

/** Null for anything that is not a whole message that can be knitted. */
export function decodeKnit(code: string): Knit | null {
  if (!/^a[\w-]{2,240}$/.test(code)) return null;
  try {
    const bytes = Uint8Array.from(atob(code.slice(1).replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    const n = bytes[0]!;
    if (n !== 0 && n !== (CHART.cols * CHART.rows) / 4) return null;
    const chart = [...bytes.subarray(1, 1 + n)].map((b) => [6, 4, 2, 0].map((s) => '.#o'[(b >> s) & 3] ?? '?').join('')).join('');
    if (n && !whole(chart)) return null;
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(1 + n));
    const lines = linesOf(text);
    return lines && (lines.length || chartRows(chart)) ? { text, chart } : null;
  } catch {
    return null;
  }
}
