import { SAGASU_KINDS, textFragment, type Found, type Hit, type SagasuKind, type SagasuWork } from './sagasu';

/** One line of the first screen: the same word stands in the middle of every one of them. */
export interface Row {
  before: string;
  word: string;
  after: string;
  from: string;
  href: string;
  kind: SagasuKind;
}

export const linkOf = (work: SagasuWork, hit?: Hit): string => {
  if (work.k === '一生' && hit?.a !== undefined) return `${work.h}#age-${hit.a}`;
  if (work.k === '小説' && hit) return work.h + textFragment(hit);
  return work.h;
};
/** Who says it, or where it stands. */
export const whereOf = (work: SagasuWork, hit: Hit): string =>
  work.b !== undefined && hit.a !== undefined ? `${work.t.split('・')[0]} ${hit.a}歳の年（${work.b + hit.a}年）` : `${work.k}「${work.t}」`;

const SIDE = 34;
/** How well a line fills both sides of the middle: a word at the very edge of its line leaves one side empty. */
const filled = (hit: Hit): number => {
  const [from, to] = hit.at[0]!;
  return Math.min(from, 14) + Math.min(hit.s.length - to, 14) + (from >= 5 && hit.s.length - to >= 5 ? 20 : 0);
};

/** Up to `most` lines, one a work, the kinds taking turns, so that the word is seen running through all of them. */
export function rowsOf(found: readonly Found[], most: number): Row[] {
  const lines = found
    .filter((f) => f.hits.length)
    .map((f) => ({ work: f.work, hit: f.hits.filter((h) => !h.off).concat(f.hits).reduce((a, b) => (filled(b) > filled(a) ? b : a)) }))
    .toSorted((a, b) => filled(b.hit) - filled(a.hit));
  const byKind = SAGASU_KINDS.map((k) => lines.filter((l) => l.work.k === k)).filter((l) => l.length);
  const taken: typeof lines = [];
  for (let i = 0; taken.length < most && byKind.some((l) => l.length > i); i++) for (const l of byKind) if (l[i] && taken.length < most) taken.push(l[i]);
  return taken.map(({ work, hit }) => {
    const [from, to] = hit.at[0]!;
    return {
      before: hit.s.slice(Math.max(0, from - SIDE), from),
      word: hit.s.slice(from, to),
      after: hit.s.slice(to, to + SIDE),
      from: whereOf(work, hit),
      href: linkOf(work, hit),
      kind: work.k,
    };
  });
}
