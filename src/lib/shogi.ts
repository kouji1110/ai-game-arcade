/**
 * A story in the record of a game of shogi with one move a year (「正月に1手だけ」): `## <year>　<who and age>　<time taken>` a New
 * Year, `指し手: 7776歩` the move (from, to, what), `ずれ: 4857銀` a piece that somebody put back on another square: the board of
 * the page moves it like the others, and nothing on the page remarks on it before the story does. Everything else is what
 * the keeper of the record wrote. The moves are checked here: nothing is ever taken in this game.
 */
export type Side = 'sente' | 'gote';
export interface Piece { id: number; kind: string; side: Side; file: number; rank: number }
export interface Step { id: number; from: readonly [number, number]; to: readonly [number, number]; slipped: boolean }
export interface Year { year: string; who: string; took: string; lines: string[]; step?: Step; move: string }

const BACK = ['香', '桂', '銀', '金', '玉', '金', '銀', '桂', '香'] as const;

export function startBoard(): Piece[] {
  const out: Piece[] = [];
  const put = (kind: string, side: Side, file: number, rank: number) => out.push({ id: out.length, kind, side, file, rank });
  for (const side of ['gote', 'sente'] as const) {
    const g = side === 'gote';
    BACK.forEach((kind, i) => put(g && kind === '玉' ? '王' : kind, side, i + 1, g ? 1 : 9));
    // Seen from his own side, the bishop stands on the left and the rook on the right.
    put('角', side, g ? 2 : 8, g ? 2 : 8);
    put('飛', side, g ? 8 : 2, g ? 2 : 8);
    for (let f = 1; f <= 9; f++) put('歩', side, f, g ? 3 : 7);
  }
  return out;
}

const GOLD = [[-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [0, -1]];
const STEPS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  歩: [[0, 1]],
  銀: [[-1, 1], [0, 1], [1, 1], [-1, -1], [1, -1]],
  金: GOLD,
  玉: [...GOLD, [-1, -1], [1, -1]],
  桂: [[-1, 2], [1, 2]],
};
/** Those that slide: any number of squares, until something stands in the way. */
const SLIDES: Readonly<Record<string, readonly (readonly number[])[]>> = {
  角: [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  飛: [[0, 1], [0, -1], [1, 0], [-1, 0]],
  香: [[0, 1]],
};

/** Whether this piece may go there (`ahead` = towards the other side). Rook, lance and knight never move in the story, only in the reader's hand (`shogi-itte.ts`). */
export function mayGo(p: Piece, to: readonly [number, number], board: readonly Piece[]): boolean {
  const dir = p.side === 'sente' ? -1 : 1;
  const [df, ahead] = [to[0] - p.file, (to[1] - p.rank) * dir];
  if (board.some((q) => q.file === to[0] && q.rank === to[1])) return false;
  const slides = SLIDES[p.kind];
  if (slides) {
    const far = Math.max(Math.abs(df), Math.abs(ahead));
    if (!slides.some(([f, a]) => f! * far === df && a! * far === ahead)) return false;
    return Array.from({ length: far - 1 }, (_, i) => i + 1).every((i) => !board.some((q) => q.file === p.file + Math.sign(df) * i && q.rank === p.rank + Math.sign(ahead) * dir * i));
  }
  return (STEPS[p.kind === '王' ? '玉' : p.kind] ?? []).some(([f, a]) => f === df && a === ahead);
}

const KANJI = '一二三四五六七八九';
export const nameOfMove = (side: Side, file: number, rank: number, kind: string): string => `${side === 'sente' ? '▲' : '△'}${file}${KANJI[rank - 1]}${kind}`;

export function parseShogi(body: string): Year[] {
  const board = startBoard();
  const years: Year[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^## (\d{4}年)　([^　]+)(?:　考慮 (.+))?$/.exec(block);
    if (head) { years.push({ year: head[1]!, who: head[2]!, took: head[3] ?? '', lines: [], move: '' }); continue; }
    const at = years.at(-1);
    if (!at) throw new Error(`Before the first year: ${block.slice(0, 20)}`);
    const step = /^(指し手|ずれ): (\d)(\d)(\d)(\d)(\S)$/.exec(block);
    if (!step) { at.lines.push(block); continue; }
    const [f1, r1, f2, r2] = step.slice(2, 6).map(Number) as [number, number, number, number];
    const p = board.find((q) => q.file === f1 && q.rank === r1);
    if (!p || (p.kind !== step[6] && !(p.kind === '王' && step[6] === '玉'))) throw new Error(`${at.year}: no ${step[6]} on ${f1}${r1}`);
    if (!mayGo(p, [f2, r2], board)) throw new Error(`${at.year}: ${block} cannot be`);
    at.step = { id: p.id, from: [f1, r1], to: [f2, r2], slipped: step[1] === 'ずれ' };
    if (!at.step.slipped) at.move = nameOfMove(p.side, f2, r2, step[6]!);
    [p.file, p.rank] = [f2, r2];
  }
  return years;
}

/** The words alone, for counting and for the search page. */
export const shogiText = (body: string): string => body.replace(/^## /gm, '').replace(/^(指し手|ずれ): .+$/gm, '');
