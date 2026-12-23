/**
 * The search field on 町の地図: a work by its name. Forgiving about how it is typed:
 * hiragana or katakana, full or half width, capitals, spaces and punctuation.
 */
import { sameAs } from './sagasu';

export interface MachiName {
  /** Element id of the place on the map page. */
  id: string;
  /** The name on the map first, then any other name of the same work. */
  names: string[];
  /** Where it stands. */
  near: string;
}
export interface MachiHit {
  id: string;
  /** The name that matched. */
  name: string;
  near: string;
}

export function nameKey(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s、。,.!?・「」『』]/g, '');
}

/** Names that begin with the words come first; otherwise the order of the list. */
export function findNames(list: readonly MachiName[], query: string): MachiHit[] {
  const typed = nameKey(query);
  if (!typed) return [];
  // 「かめ」 also finds 「亀」, as in ことばでさがす.
  const ways = [typed, ...sameAs(query.trim()).map(nameKey)];
  return list
    .flatMap(({ id, names, near }) => {
      const name = names.find((n) => ways.some((w) => nameKey(n).includes(w)));
      return name === undefined ? [] : [{ id, name, near, first: ways.some((w) => nameKey(name).startsWith(w)) }];
    })
    .sort((a, b) => Number(b.first) - Number(a.first))
    .map(({ id, name, near }) => ({ id, name, near }));
}
