/**
 * 「きょうのうそつき」: the posters at the head of /mysteries/ each say one thing that can be checked on the wall
 * itself, and exactly one of them is lying. Everything is worked out from the titles, so a new case joins by itself.
 */
import { mulberry } from './kakushi';

export interface Poster {
  title: string;
  /** What the others call it. */
  nick: string;
}
export interface Claim {
  text: string;
  honest: boolean;
  /** Of the liar only: what would have been true. */
  truth?: string;
}
interface Fact {
  /** No two posters say the same kind of thing on one day. */
  kind: string;
  true: string;
  lie: string;
}

/** The letters of a title as somebody counts them on a poster: without 「、」 and 「。」. */
export const letters = (title: string) => [...title].filter((c) => !/[、。・「」\s]/u.test(c));
const isKanji = (c: string) => /\p{Script=Han}/u.test(c);
const hasDigit = (title: string) => /[0-9０-９]/u.test(title);

function factsOf(posters: readonly Poster[], at: number, random: () => number): Fact[] {
  const titles = posters.map((p) => p.title);
  const own = letters(titles[at]!);
  const sizes = titles.map((t) => letters(t).length);
  const size = sizes[at]!;
  const kanji = own.filter(isKanji).length;
  const digits = titles.filter(hasDigit).length;
  const off = random() < 0.5 ? 1 : -1;
  const facts: Fact[] = [
    { kind: 'size', true: `わたしの題名は、${size}文字です。`, lie: `わたしの題名は、${size + off}文字です。` },
    { kind: 'kanji', true: `わたしの題名に、漢字は${kanji}つです。`, lie: `わたしの題名に、漢字は${Math.max(0, kanji + off) === kanji ? kanji + 1 : Math.max(0, kanji + off)}つです。` },
    { kind: 'digits', true: `数字の入った題名は、${titles.length}枚のうち${digits}枚です。`, lie: `数字の入った題名は、${titles.length}枚のうち${digits === 0 ? 1 : digits + off}枚です。` },
  ];
  const last = own.at(-1)!;
  const same = titles.filter((t) => letters(t).at(-1) === last).length - 1;
  facts.push({
    kind: 'last',
    true: same ? `わたしと同じ「${last}」で終わる題名が、ほかに${same}枚あります。` : `「${last}」で終わる題名は、わたしだけです。`,
    lie: same ? `「${last}」で終わる題名は、わたしだけです。` : `わたしと同じ「${last}」で終わる題名が、ほかにあります。`,
  });
  const other = (at + 1 + Math.floor(random() * (titles.length - 1))) % titles.length;
  if (sizes[other] !== size) {
    const say = (longer: boolean) => `わたしの題名は、「${posters[other]!.nick}」の題名より${longer ? '長い' : '短い'}です。`;
    facts.push({ kind: 'longer', true: say(size > sizes[other]!), lie: say(size < sizes[other]!) });
  }
  return facts;
}

/** What each poster says on the day with this number; one of them lies. */
export function claimsOf(posters: readonly Poster[], day: number): Claim[] {
  const random = mulberry((day * 7919 + 17) >>> 0);
  const pick = (n: number) => Math.floor(random() * n);
  const liar = pick(posters.length);
  /** One poster tells on another one: true when it points at the liar, or the lie itself. */
  const teller = posters.length > 2 ? pick(posters.length) : -1;
  const used = new Set<string>();
  return posters.map((_, i) => {
    if (i === teller) {
      let whom = liar;
      while (whom === i) whom = pick(posters.length);
      return { text: `うそつきは、「${posters[whom]!.nick}」です。`, honest: i !== liar, ...(i === liar && { truth: 'うそつきは、わたしでした。' }) };
    }
    const facts = factsOf(posters, i, random);
    const fresh = facts.filter((f) => !used.has(f.kind));
    const from = fresh.length ? fresh : facts;
    const fact = from[pick(from.length)]!;
    used.add(fact.kind);
    return i === liar ? { text: fact.lie, honest: false, truth: fact.true } : { text: fact.true, honest: true };
  });
}
