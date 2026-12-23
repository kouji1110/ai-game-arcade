/*
 * いままでの島。1つの島は、絵にするぶん（save の past）と、島ぜんぶ（isle-番号。keep.js でたたんだもの）に分けてしまう。
 * 8つまで。9つめからは、お気に入りでない、いちばん古い島から消える。
 */
import { okStrokes } from './egg.js';

export const KEEP = 8;
/** お気に入りは7つまで（新しい島の場所を、かならず1つあけておく）。 */
export const FAVS = KEEP - 1;

/** 前の版がしまった島（絵だけ）も、そのまま読む。 */
export const okPast = (p) => !!p && okStrokes(p.first?.strokes) && Array.isArray(p.folk) && p.folk.every((q) => okStrokes(q?.strokes));

/** list: save の past（古い順）。io: { put(name, value): 書けたら true, get(name), drop(name) }。 */
export function createShelf(list, io) {
  const key = (id) => `isle-${id}`;
  const remove = (p) => {
    const i = list.indexOf(p);
    if (i >= 0) list.splice(i, 1);
    if (p.id) io.drop(key(p.id));
  };
  return {
    list,
    /** 島をしまう。同じ番号の島があれば、入れかえる。空きがなくて、絵だけになったら false。 */
    add(entry, island) {
      const old = list.findIndex((p) => p.id && p.id === entry.id);
      if (old >= 0) list.splice(old, 1);
      list.push(entry);
      while (list.length > KEEP) remove(list.find((p) => p !== entry && !p.fav) ?? list[0]);
      for (;;) {
        if (io.put(key(entry.id), island)) return true;
        // 入りきらないときは、古い島から、島のほうだけを消して絵を残す
        const next = list.find((p) => p !== entry && p.id && !p.fav);
        if (!next) break;
        io.drop(key(next.id));
        delete next.id;
      }
      io.drop(key(entry.id));
      delete entry.id;
      return false;
    },
    /** 進んだ島を、前の島と入れかえる。空きがなければ、ほかの島は消さずに、前のまま残して false。 */
    renew(p, entry, island) {
      const i = list.indexOf(p);
      if (i < 0 || !p.id || !io.put(key(p.id), island)) return false;
      list.splice(i, 1);
      list.push(entry);
      return true;
    },
    load: (p) => (p.id ? io.get(key(p.id)) : null),
    remove,
    /** お気に入りにする・やめる。もう入らなければ false。 */
    star(p, on) {
      if (on && !p.fav && list.filter((q) => q.fav).length >= FAVS) return false;
      if (on) p.fav = true;
      else delete p.fav;
      return true;
    },
  };
}
