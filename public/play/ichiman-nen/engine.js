/* 島の計算への窓口。ふだんは Worker の中で動き、使えないときは、同じものを画面の側で動かす。 */
import { YEARS, createIsland } from './evolve.js';
import { line } from './words.js';
import { eventOf } from './words.js';

export function createEngine() {
  let island = null;
  const known = new Set(); // 画面にもう送った子
  function report() {
    const { world } = island;
    const lines = world.news.splice(0).map((n) => ({ gen: n.gen, type: n.type, ...line(n, world.kinds, world.book) })).filter((l) => l.text);
    const gone = world.gone.splice(0);
    const folk = world.folk.map(({ rig, strokes, gait, ...c }) => {
      if (known.has(c.id)) return c;
      known.add(c.id);
      return { ...c, strokes, gait };
    });
    return { gen: world.gen, folk, gone, lines, isle: world.isle, kinds: world.kinds, finds: world.finds, past: world.history.at(-1), births: world.births, kills: world.kills, more: { next: world.next, deaths: world.deaths, seen: world.seen, float: world.float, due: world.due, seed: island.rnd.mark() } };
  }
  return {
    start({ ancestor, guest, seed }) {
      known.clear();
      island = createIsland(ancestor, seed, guest || null);
      return island.begin() ? report() : null;
    },
    restore({ data }) {
      known.clear();
      island = createIsland(data.ancestor, 1);
      island.restore(data);
      return { ...report(), old: true };
    },
    age() {
      island.age();
      return report();
    },
    happen({ id }) {
      island.happen(eventOf(id));
      return report();
    },
    dump: () => island.dump(),
    /** この子から、はじめの子まで。 */
    line({ id }) {
      const list = [];
      for (let c = island.world.book.get(id); c; c = island.world.book.get(c.mom)) list.unshift(c);
      return list;
    },
    history: () => island.world.history,
  };
}
export { YEARS };
