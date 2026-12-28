/**
 * 線を引いて、貸す: a reader draws pencil lines beside sentences of a story and lends the book to a friend, who meets the
 * lines while reading and draws some of their own. A line travels as numbers only (which sentence, a check of its letters,
 * one of five little drawings), so no link can write a word on the page. Rules: docs/works/stories.md.
 */
export { SEN_KEY } from './storage-keys';

/** The drawings in the margin. Links hold their places: add at the end only. */
export const NOTES = [
  { id: 'maru', label: '花丸' },
  { id: 'bikkuri', label: 'びっくり' },
  { id: 'hatena', label: 'はてな' },
  { id: 'wara', label: '笑い' },
  { id: 'namida', label: 'なみだ' },
] as const;
/** `n`: which sentence of the story; `h`: two letters worked out from its words; `note`: 0 none, else a place in NOTES + 1. */
export interface Line {
  n: number;
  h: string;
  note: number;
}
/** More than this is not underlining any more, and the link has to fit into a message. */
export const MOST_LINES = 40;

/** Where the sentences of one paragraph begin and end. A closing bracket belongs to the sentence before it. */
export function sentencesIn(text: string): [number, number][] {
  const out: [number, number][] = [];
  for (const m of text.matchAll(/[^。！？]*[。！？]+[」』）]*|[^。！？]+$/g)) {
    const from = m.index + (m[0].length - m[0].trimStart().length);
    const to = m.index + m[0].trimEnd().length;
    if (/[\p{L}\p{N}]/u.test(text.slice(from, to))) out.push([from, to]);
  }
  return out;
}

/** Two letters that change when the sentence does. */
export function markOf(sentence: string): string {
  let h = 5381;
  for (const c of sentence.replace(/\s+/g, '')) h = (h * 33 + c.codePointAt(0)!) % 1_679_616;
  return (h % 1296).toString(36).padStart(2, '0');
}

const tidy = (lines: readonly Line[]) => [...new Map(lines.map((l) => [l.n, l])).values()].toSorted((a, b) => a.n - b.n).slice(0, MOST_LINES);
export const pack = (lines: readonly Line[]): string => tidy(lines).map((l) => l.n.toString(36).padStart(2, '0') + l.h + l.note).join('');
export function unpack(code: string): Line[] {
  if (!/^(?:[0-9a-z]{4}[0-5])*$/.test(code)) return [];
  return tidy((code.match(/.{5}/g) ?? []).map((c) => ({ n: parseInt(c.slice(0, 2), 36), h: c.slice(2, 4), note: Number(c[4]) })));
}

/** `#sen=<lines>` a book lent, `#sen=<the lender's>-<the friend's>` the same book given back. */
export const lendHash = (mine: readonly Line[], friend?: readonly Line[]): string => `#sen=${friend ? `${pack(friend)}-` : ''}${pack(mine)}`;
export function parseHash(hash: string): { first: Line[]; second?: Line[] } | undefined {
  const m = /^#sen=([0-9a-z]*)(?:-([0-9a-z]*))?$/.exec(hash);
  if (!m) return undefined;
  const first = unpack(m[1]!);
  const second = m[2] === undefined ? undefined : unpack(m[2]);
  return first.length || second?.length ? { first, ...(second && { second }) } : undefined;
}

/** The lines on the story as it reads today: a sentence that has moved is found again, one that was rewritten loses its line. */
export function settle(lines: readonly Line[], marks: readonly string[]): Line[] {
  return tidy(
    lines.flatMap((l) => {
      if (marks[l.n] === l.h) return [l];
      for (let d = 1; d <= 30; d++) for (const n of [l.n - d, l.n + d]) if (marks[n] === l.h) return [{ ...l, n }];
      return [];
    }),
  );
}
export const both = (a: readonly Line[], b: readonly Line[]): number[] => a.filter((x) => b.some((y) => y.n === x.n)).map((x) => x.n);

/** What this browser keeps of one book. `back`: the friend's lines came with the book given back. `fin`: read to the end with their lines in it. */
export interface Copy {
  mine: string;
  friend?: string;
  back?: true;
  fin?: true;
  /** 古本: the owner that was guessed. */
  guess?: number;
}
const isCode = (x: unknown): x is string => typeof x === 'string' && x.length <= MOST_LINES * 5;
export function parseCopies(raw: string | null | undefined): Record<string, Copy> {
  try {
    const all: unknown = JSON.parse(raw ?? '{}');
    if (!all || typeof all !== 'object' || Array.isArray(all)) return {};
    return Object.fromEntries(
      Object.entries(all).flatMap(([id, c]: [string, Partial<Copy> | null]) =>
        c && isCode(c.mine)
          ? [[id, { mine: c.mine, ...(isCode(c.friend) && c.friend && { friend: c.friend }), ...(c.back === true && { back: true as const }), ...(c.fin === true && { fin: true as const }), ...(Number.isInteger(c.guess) && { guess: c.guess }) }]]
          : [],
      ),
    );
  } catch {
    return {};
  }
}
/** A book in which nothing stands any more is not kept. */
export const putCopy = (all: Readonly<Record<string, Copy>>, id: string, copy: Copy): Record<string, Copy> => {
  const { [id]: _, ...rest } = all;
  return copy.mine || copy.friend || copy.guess !== undefined ? { ...rest, [id]: copy } : rest;
};

/** 「おかえりなさい」: a friend's book that has not been read to its end. A thing to do, so it stays until it is done. */
export function lentRow(raw: string | null, begun: readonly string[]): { story: string; line: string; more: string } | undefined {
  const story = Object.entries(parseCopies(raw)).find(([, c]) => c.friend && !c.back && !c.fin)?.[0];
  if (!story) return undefined;
  return { story, line: begun.includes(story) ? '借りた本が、読みかけです' : '借りた本を、まだひらいていません', more: '友だちの線が入っています' };
}

/** The words that go with the link. They end in a question, and never say where a line stands. */
export function lendText(title: string, mine: number): string {
  return `「${title}」を読んで、${mine}か所に鉛筆で線を引きました。この本、貸します。あなたなら、どこに引く？`;
}
export function returnText(title: string, mine: number, same: number): string {
  return `「${title}」を返します。わたしも${mine}か所に線を引きました。${same ? `あなたと同じ所が${same}か所。どこだと思う？` : '同じ所は1つもありませんでした。どこに引いたか、見る？'}`;
}
