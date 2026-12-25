/**
 * 「あっ、すみません」のじゃまする側: 廊下ごとに、いちばん長くかかる置き方をさがす（20秒）。
 * node scripts/sumimasen-jama.mjs [廊下の番号 1〜] [seed]。出たうちの1つを jama.js の ai に書く
 */
import { CARDS, JAMA, LINK, SPOTS, fits, pack, wayOf } from '../public/play/sumimasen/jama.js';
const [no = '1', seed = '1'] = process.argv.slice(2);
const hall = JAMA[Number(no) - 1];
let a = Number(seed) * 7919;
const rnd = () => (a = (a * 48271) % 2147483647) / 2147483647;
const int = (n) => Math.floor(rnd() * n);
/** put に、まだいない人を1人足す */
function add(put) {
  for (;;) {
    const p = { c: int(CARDS.length), x: int(hall.w), y: 1 + int(hall.h - 1), side: rnd() < 0.5 ? 1 : -1 };
    if (!put.some((q) => q.c === p.c) && fits(hall, put, p.c, p.x, p.y)) return [...put, p];
  }
}
const some = () => Array.from({ length: SPOTS }).reduce((put) => add(put), []);
const value = (put) => wayOf(hall, put)?.length ?? 0;
const hist = {};
let until = Date.now() + 5000;
while (Date.now() < until) {
  const v = value(some());
  hist[v] = (hist[v] ?? 0) + 1;
}
until = Date.now() + 15000;
let top = 0;
let best = [];
const ends = [];
while (Date.now() < until) {
  let put = some();
  let v = value(put);
  for (let s = 0; s < 200 && Date.now() < until; s += 1) {
    const out = int(SPOTS);
    const next = add(put.filter((_, i) => i !== out));
    const w = value(next);
    if (w >= v) {
      if (w > v) s = 0;
      put = next;
      v = w;
    }
  }
  ends.push(v);
  if (v > top) best = [];
  top = Math.max(top, v);
  if (v === top) best.push(pack(hall, put).slice(LINK.length));
}
console.log(hall.id, 'random', JSON.stringify(hist), '\n  top', top, 'reached by', ends.filter((v) => v === top).length, 'of', ends.length, 'climbs:', [...new Set(best)].slice(0, 4).join(' '));
