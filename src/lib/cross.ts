/**
 * A story told in crosswords (「タテは夫、ヨコは妻」): every heading is one Sunday's puzzle. In the file:
 *   盤 アシ#/ト…      the rows, # a black square
 *   タテ 言葉: カギ   a clue; the word finds its own place in the grid
 *   作者 …            the line under the grid
 * Everything else is a note, before or after the grid. A week may lack the clues of one direction; every square must
 * still stand in a word that has one (tests/cross.test.ts).
 */
export type Way = 'タテ' | 'ヨコ';
export interface CrossWord {
  way: Way;
  word: string;
  clue: string;
  /** The number printed in its first square. */
  no: number;
  /** Its squares, row * width + column. */
  cells: number[];
}
export interface CrossWeek {
  name: string;
  by: string;
  before: string[];
  after: string[];
  rows: string[];
  width: number;
  words: CrossWord[];
  /** The printed numbers, by square. */
  numbers: Record<number, number>;
}

/** Every run of two or more white squares. */
export function runs(rows: readonly string[]): { way: Way; word: string; cells: number[] }[] {
  const width = rows[0]!.length;
  const out: { way: Way; word: string; cells: number[] }[] = [];
  const walk = (way: Way, lines: number[][]) => {
    for (const line of lines) {
      let run: number[] = [];
      for (const at of [...line, -1]) {
        const letter = at < 0 ? '#' : rows[Math.floor(at / width)]![at % width]!;
        if (letter !== '#') run.push(at);
        else {
          if (run.length > 1) out.push({ way, cells: run, word: run.map((i) => rows[Math.floor(i / width)]![i % width]).join('') });
          run = [];
        }
      }
    }
  };
  walk('ヨコ', rows.map((_, r) => Array.from({ length: width }, (_, c) => r * width + c)));
  walk('タテ', Array.from({ length: width }, (_, c) => rows.map((_, r) => r * width + c)));
  return out;
}

export function parseCross(body: string): CrossWeek[] {
  return body.split(/^## /m).slice(1).map((part) => {
    const [name = '', ...blocks] = part.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    const week: CrossWeek = { name, by: '', before: [], after: [], rows: [], width: 0, words: [], numbers: {} };
    const clues: { way: Way; word: string; clue: string }[] = [];
    for (const block of blocks) {
      const clue = /^(タテ|ヨコ) (\S+): (.+)$/.exec(block);
      if (clue) clues.push({ way: clue[1] as Way, word: clue[2]!, clue: clue[3]! });
      else if (block.startsWith('盤 ')) week.rows = block.slice(2).split('/');
      else if (block.startsWith('作者 ')) week.by = block.slice(3);
      else (week.rows.length ? week.after : week.before).push(block);
    }
    week.width = week.rows[0]?.length ?? 0;
    const all = runs(week.rows);
    [...new Set(all.map((r) => r.cells[0]!))].toSorted((a, b) => a - b).forEach((at, i) => (week.numbers[at] = i + 1));
    week.words = clues.map((c) => {
      const run = all.find((r) => r.way === c.way && r.word === c.word);
      if (!run) throw new Error(`${name}: ${c.way} ${c.word} is not in the grid`);
      return { ...c, no: week.numbers[run.cells[0]!]!, cells: run.cells };
    }).toSorted((a, b) => (a.way === b.way ? a.no - b.no : a.way === 'タテ' ? -1 : 1));
    // Numbers without a clue would only puzzle people.
    const used = new Set(week.words.map((w) => w.no));
    for (const [at, no] of Object.entries(week.numbers)) if (!used.has(no)) delete week.numbers[Number(at)];
    return week;
  });
}

const KANA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワンガギグゴダヅデドバブボ';
/** The letters to choose from for a word: its own and a few others, in the order of the kana, the same every time. */
export function tiles(word: string, count = 10): string[] {
  const set = new Set(word);
  let seed = [...word].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7);
  while (set.size < count) {
    seed = (seed * 137 + 41) % 9973;
    set.add(KANA[seed % 45]!);
  }
  return [...set].toSorted((a, b) => KANA.indexOf(a) - KANA.indexOf(b));
}

/** What the search page may read of such a story: notes and clues, no answers and no grid. */
export const crossText = (body: string) => body.replace(/^盤 .*$/gm, '').replace(/^(タテ|ヨコ) \S+: /gm, '');
