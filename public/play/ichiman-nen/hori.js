/*
 * 地面を掘る: 島の記録から、土の中に何が埋まっているかを決める。絵は描かない。
 * 埋まっているのは、本当にいなくなった種類だけ。深さは、いなくなった年。
 * 「子孫は、いまもいるか」は、いま生きている子の先祖を1ぴきずつたどって答える（形が似ているかでは決めない）。
 */
import { nearName, whyOf, yearOf } from './words.js';
import { HOMES, LAND } from './world.js';

/** 掘り出せるのは、はじめの子もいれて、いちばん多くて7つ。 */
export const MOST = 7;
/** これより少ないと、掘る所を出さない。 */
export const FEWEST = 3;

const ring = (s) => s.pts.length > 3 && Math.hypot(s.pts[0][0] - s.pts.at(-1)[0], s.pts[0][1] - s.pts.at(-1)[1]) < 1;
/** 骨にしたときの、見た目のちがい（色は、土の中では分からないので、数えない）。 */
function unlike(a, b) {
  const rings = (q) => q.strokes.filter(ring).length;
  return Math.abs(Math.log(a.h / b.h)) + Math.abs(Math.log(a.w / b.w)) + Math.abs(a.strokes.length - b.strokes.length) * 0.22 + Math.abs(rings(a) - rings(b)) * 0.35;
}
/** この子から、はじめの子まで。 */
function* up(book, id) {
  for (let q = book.get(id); q; q = book.get(q.mom)) yield q;
}

/** 深さが散らばって、たがいに似ていないものを、n こ。同じ島なら、いつも同じ。 */
export function choose(dead, n, gen) {
  const list = dead.slice().sort((a, b) => b.peak - a.peak || a.id - b.id);
  const taken = list.splice(0, 1);
  const far = (k) => Math.min(...taken.map((q) => Math.min(1, (Math.abs(q.died - k.died) / gen) * n * 0.9) + Math.min(1, unlike(q.type, k.type)) * 0.7));
  while (list.length && taken.length < n) {
    const best = list.reduce((a, b) => (far(b) > far(a) ? b : a));
    taken.push(best);
    list.splice(list.indexOf(best), 1);
  }
  return taken.sort((a, b) => b.died - a.died || a.id - b.id);
}

/** 島の記録から: { gen, folk: いま何ひき, living: いまの種類, finds: 上から順に, events }。掘るほどのものがなければ finds は空。 */
export function survey(isl) {
  const { kinds, book, gen } = isl;
  const folk = [...isl.folk.values()];
  const first = kinds[0]?.type;
  const dead = kinds.filter((k) => k.known && k.id !== 0 && !k.alive && k.type && k.died !== null);
  const living = kinds.filter((k) => k.known && k.alive).sort((a, b) => b.alive - a.alive).map((k) => {
    const all = folk.filter((q) => q.kind === k.id).sort((a, b) => b.age - a.age);
    const one = all.find((q) => q.home === k.home) || all[0];
    return one && { kind: k.id, name: k.name, n: k.alive, home: one.home, one };
  }).filter(Boolean).sort((a, b) => HOMES.indexOf(a.home) - HOMES.indexOf(b.home));
  const events = isl.lines.filter((l) => l.type === 'event' && l.event).map((l) => ({ gen: l.gen, id: l.event }));
  if (!first || dead.length + 1 < FEWEST) return { gen, folk: folk.length, living, events, finds: [] };

  // いま生きている子それぞれの、先祖の種類と番号
  const roots = folk.map((q) => {
    const line = [...up(book, q.id)];
    return { q, kinds: new Set(line.map((c) => c.kind)), ids: new Set(line.map((c) => c.id)) };
  });
  const rest = choose(dead, MOST - 1, gen);
  // 「いまもいる」と「いない」のどちらもある島なら、どちらも1つは入れる
  const goesOn = (k) => roots.some((r) => r.kinds.has(k.id));
  for (const yes of [true, false]) {
    if (rest.some((k) => goesOn(k) === yes)) continue;
    const other = dead.filter((k) => goesOn(k) === yes).sort((a, b) => b.peak - a.peak)[0];
    if (other && rest.length > 1) rest.splice(rest.length >> 1, 1, other);
  }
  rest.sort((a, b) => b.died - a.died || a.id - b.id);
  const finds = [...rest, kinds[0]].map((k) => {
    const one = k.id === 0 ? k.type : mother(k, folk, book) || k.type;
    const mine = roots.filter((r) => r.ids.has(one.id));
    const by = new Map();
    for (const { q } of mine) by.set(q.kind, (by.get(q.kind) || 0) + 1);
    const kin = [...by].map(([id, n]) => {
      const k2 = kinds[id];
      const kept = living.find((l) => l.kind === id);
      const some = mine.find((r) => r.q.kind === id).q;
      return kept ? { ...kept, n } : { kind: id, name: `${nearName(k2, kinds).replace(/[「」]/g, '')}の、変わった子`, n, home: some.home, one: some, odd: true };
    }).sort((a, b) => !!a.odd - !!b.odd || b.n - a.n);
    // もういないとき: この種類から分かれて、いちばん後までいた種類（見本の子の先祖に、この種類がいる）
    const last = mine.length ? null : dead.filter((d) => d !== k && [...up(book, d.type.id)].some((c) => c.kind === k.id)).sort((a, b) => b.died - a.died)[0] || null;
    return {
      id: k.id, first: k.id === 0, name: k.name, one, home: k.home, born: k.born, died: k.died,
      at: k.id === 0 ? 0 : k.died, peak: k.peak, n: mine.length, kin,
      until: last && last.died > (k.died ?? 0) ? { name: last.name, died: last.died } : null, why: k.id === 0 ? '' : reason(k, events),
    };
  });
  return { gen, folk: folk.length, living, events, finds };
}
/** この種類の中で、いま生きている子の先祖になった1ぴき（いちばん多くの子の）。いなければ null。骨は、この子の形で埋める。 */
function mother(k, folk, book) {
  const n = new Map();
  for (const q of folk) for (const c of up(book, q.id)) if (c.kind === k.id) n.set(c, (n.get(c) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || b[0].gen - a[0].gen)[0]?.[0] || null;
}
/** いなくなったわけ。記録にないときは、何も言わない。 */
function reason(k, events) {
  const why = Object.values(k.ends || {}).reduce((a, b) => a + b, 0) ? whyOf(k) : '';
  if (!why) return '';
  if (k.ends.jiko === Math.max(...Object.values(k.ends))) {
    const e = events.find((q) => ['inseki', 'hashika'].includes(q.id) && k.died - q.gen >= 0 && k.died - q.gen <= 1);
    if (e) return e.id === 'inseki' ? 'いん石が落ちたあとにいなくなりました。' : 'はやり病のあとにいなくなりました。';
  }
  return `いなくなったわけで多いのは「${why}」。`;
}

/** 掘り出したとき。 */
export const tellFind = (f) => (f.first
  ? `いちばん下は紙でした。0年に島に放した「${f.name}」の絵です。`
  : `${yearOf(f.born)}から${yearOf(f.died)}までいました。${LAND[f.home].name}で見つかった種類です。${f.why}`);
const many = (n) => `${n}${[1, 6, 8, 0].includes(n % 10) ? 'ぴき' : n % 10 === 3 ? 'びき' : 'ひき'}`;
/** 「この子の子孫は、いまもいる？」への答え: { head, text }。 */
export function answer(f, s) {
  if (f.n) {
    const head = 'はい、います。';
    if (f.first) return { head, text: f.n === s.folk ? `いま島にいる${many(f.n)}は、ぜんぶこの1ぴきの子孫です。` : `いま島にいる${many(s.folk)}のうち、${many(f.n)}がこの1ぴきの子孫です。` };
    const named = f.kin.filter((q) => !q.odd).length;
    const who = `「${f.kin[0].name}」${named > 1 ? `など${named}種類` : ''}`;
    return { head, text: `この1ぴきはいまいる${who}の先祖でした。子孫は${many(f.n)}います。` };
  }
  return { head: 'いいえ、もういません。', text: f.until ? `ここから分かれた「${f.until.name}」も${yearOf(f.until.died)}にいなくなりました。` : 'この子の線はここで終わりでした。' };
}
/** ぜんぶ掘ったあと。 */
export function summary(s) {
  const on = s.finds.filter((f) => f.n).length;
  const off = s.finds.length - on;
  if (!off) return `${s.finds.length}つともいまの島に子孫がいます。`;
  if (!on) return `${s.finds.length}つとも子孫はもういません。`;
  return `${s.finds.length}つのうち${on}つはいまの島に子孫がいます。${off}つはとちゅうで終わりでした。`;
}

/**
 * 置く場所。area: { x0, x1, top, bottom }。縦は、いなくなった年のとおり（はしで、はみ出すぶんだけ内がわへ）。横は、たがいに離れる所。
 */
export function place(finds, gen, { x0, x1, top, bottom }, size) {
  const done = [];
  const y = (f) => Math.max(top + size * 0.5, Math.min(f.first ? bottom : bottom - size * 0.45, bottom - (f.at / gen) * (bottom - top)));
  const wide = x1 - x0 - size;
  // いちばん下の紙から、上へ
  for (const [i, f] of finds.slice().reverse().entries()) {
    let best = null;
    for (let n = 0; n <= 12; n++) {
      const p = { x: x0 + size / 2 + (wide * n) / 12, y: y(f) };
      const near = done.length ? Math.min(...done.map((q) => Math.hypot(q.x - p.x, q.y - p.y))) : -Math.abs(n - 7);
      // 同じくらい離れるなら、すぐ前のものと反対がわ
      const score = Math.min(near, size * 1.7) + (done.length ? Math.abs(p.x - done.at(-1).x) * 0.08 : 0) + ((i * 5 + n * 7) % 11) * 0.01;
      if (!best || score > best.score) best = { ...p, score };
    }
    done.push({ x: best.x, y: best.y });
  }
  return done.reverse();
}
