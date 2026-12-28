/** 「同い年」: one's own sentence for a friend. It travels in the link only. */
import { cut } from './kakushigoto';

/** The ages with a page (tests/onaidoshi.test.ts): the browser knows them without the sentences. */
export const FIRST_AGE = 3;
export const LAST_AGE = 86;

/** How long one's own sentence may be, after 「34歳のとき、わたしは」. */
export const LINE_MOST = 40;
export interface Letter {
  line: string;
  /** Sent for a birthday. */
  birthday: boolean;
}

/** One's own sentence, closed as a sentence. An address in it is refused. */
export function lineOf(raw: unknown): string {
  const line = cut(raw, LINE_MOST);
  if (!line || /https?:|www\.|:\/\//i.test(line)) return '';
  return /[。！？!?…」）)]$/.test(line) ? line : `${line}。`;
}

export function hashOf({ line, birthday }: Letter): string {
  const code = btoa(String.fromCharCode(...new TextEncoder().encode(line))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return line || birthday ? `#${birthday ? 'b' : 'l'}=${code}` : '';
}

/** Anyone can write a link: what is in it is checked like something typed. */
export function readHash(hash: string): Letter | undefined {
  const found = /^#([bl])=([\w-]{0,300})$/.exec(hash);
  if (!found) return undefined;
  const birthday = found[1] === 'b';
  try {
    const line = lineOf(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(found[2]!.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    return line || birthday ? { line, birthday } : undefined;
  } catch {
    return undefined;
  }
}

/** What goes with the link. */
export function wordsFor(age: number, { line, birthday }: Letter): string {
  const mine = line && `${age}歳のとき、わたしは${line}`;
  if (birthday) return `${age}歳、おめでとう。${mine || `${age}歳の人たちが何をしていたか、送ります。偉人は1人もいないので安心です。`}`;
  return mine ? `${mine}そっちは何してた？` : `${age}歳のとき、何してた？ 偉人が1人も出てこないので、安心して見てください。`;
}

/** One sentence of the page picked for a friend: it stands first there (`#n=2`). */
export const pickHash = (at: number): string => `#n=${at}`;
export const readPick = (hash: string): number | undefined => {
  const at = /^#n=(\d)$/.exec(hash)?.[1];
  return at === undefined ? undefined : Number(at);
};
export const pickWords = (age: number, said: string): string => `${said}\n${age}歳のとき、何してた？`;
