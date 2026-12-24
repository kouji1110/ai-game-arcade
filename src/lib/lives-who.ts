/**
 * Who the people around somebody are, for readers who begin in the middle of a life: 「ナン（祖母）」 after the first
 * mention. Reviewers and visitors opened a life at 30 and met names explained twenty years earlier.
 * The list is src/data/lives-who.json: `who` in at most ten letters, true from the age `from` on and telling nothing
 * that comes later; when somebody becomes something else, the same name gets a second line.
 */
import list from '../data/lives-who.json';

export interface Around {
  name: string;
  who: string;
  from: number;
}
const ALL: Record<string, Around[]> = list;

/** Everybody around a person at an age, each as what they are by then; long names first, so that no name is cut in two. */
export function castAt(slug: string, age: number, all = ALL): Around[] {
  const by = new Map<string, Around>();
  for (const a of (all[slug] ?? []).toSorted((x, y) => x.from - y.from)) if (a.from <= age) by.set(a.name, a);
  return [...by.values()].toSorted((x, y) => y.name.length - x.name.length);
}

export interface Named {
  name: string;
  who: string;
  /** The line itself says it: 「祖母のナン」. */
  said: boolean;
}
const KATAKANA = /[ァ-ヶー・]/;
/** A line in pieces, its names lifted out. A katakana name inside a longer katakana word is not that name. */
export function splitNames(text: string, cast: readonly Around[]): (string | Named)[] {
  const out: (string | Named)[] = [];
  let from = 0;
  for (let i = 0; i < text.length; ) {
    const hit = cast.find(({ name }) => {
      if (!text.startsWith(name, i)) return false;
      const [before, after] = [text[i - 1] ?? '', text[i + name.length] ?? ''];
      if (text.startsWith('の通り', i + name.length)) return false; // a street
      return !(KATAKANA.test(name[0]!) && KATAKANA.test(before)) && !(KATAKANA.test(name.at(-1)!) && KATAKANA.test(after));
    });
    if (!hit) {
      i++;
      continue;
    }
    if (i > from) out.push(text.slice(from, i));
    const lead = text.slice(0, i);
    out.push({ name: hit.name, who: hit.who, said: ['の', '、', ''].some((j) => lead.endsWith(hit.who + j)) });
    i += hit.name.length;
    from = i;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}
