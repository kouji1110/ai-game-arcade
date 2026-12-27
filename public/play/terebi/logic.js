/* 画面のないところ: 切っているあいだに何が起きるか、何を見つけたか */
export const SHOWS = ['ryouri', 'tenki', 'news', 'taisou', 'jidai'];
export const EACH = 5;
export const TOTAL = SHOWS.length * EACH;
/** 休んでいる長さ。あとの番組ほど、すぐ仕事にもどる */
export const WINDOW = [3400, 3000, 2700, 2400, 2300];
/** いまの時刻の番組から始まる。朝は体操、昼は料理、夕方は天気、夜はニュース、夜中は時代劇の再放送 */
export const firstOf = (hour) => (hour < 5 ? 'jidai' : hour < 10 ? 'taisou' : hour >= 10 && hour < 16 ? 'ryouri' : hour >= 16 && hour < 20 ? 'tenki' : 'news');
export function orderFrom(first) {
  const at = Math.max(0, SHOWS.indexOf(first));
  return SHOWS.map((_, i) => SHOWS[(at + i) % SHOWS.length]);
}
export const fresh = (hour) => ({ order: orderFrom(firstOf(hour)), nth: 0, seen: [], presses: 0, misses: 0, longest: 0, quick: {}, first: null });
export const seenOf = (run, show) => run.seen.filter((s) => s.startsWith(`${show}:`)).map((s) => Number(s.split(':')[1]));
/**
 * 切っているあいだの予定。まだ見つけていない休みだけが、間をはさんで順に来る。
 * work は仕事の音（鍋の音など）で、つけても、だれも休んでいない。
 */
export function plan(run) {
  const show = run.order[run.nth];
  const left = [0, 1, 2, 3, 4].filter((i) => !seenOf(run, show).includes(i));
  const out = [{ kind: 'look', ms: 1000 }];
  const wide = run.seen.length === 0 ? 4600 : WINDOW[run.nth];
  left.forEach((i, n) => {
    out.push({ kind: 'gap', ms: n === 0 ? 800 : 1000 });
    // 残りが少なくなったら、仕事の音はまぜずに、すぐ来る
    if (left.length > 2 && ((i === 3 && run.nth === 0) || (run.nth > 0 && (i === 1 || i === 3)))) out.push({ kind: 'work', ms: 1600 }, { kind: 'gap', ms: 600 });
    out.push({ kind: 'rest', i, ms: wide });
  });
  return out;
}
/** 切ってから t ミリ秒たったとき。最後まで行ったら、はじめの間から、くりかえす */
export function at(items, t) {
  const first = items[0].ms;
  const lap = items.reduce((n, x) => n + x.ms, 0) - first;
  let rest = t < first ? t : first + ((t - first) % lap);
  for (let n = 0; n < items.length; n += 1) {
    if (rest < items[n].ms) return { ...items[n], n: t < first ? 0 : n + Math.floor((t - first) / lap) * items.length, into: rest };
    rest -= items[n].ms;
  }
  return { ...items[0], n: 0, into: 0 };
}
/** 音が消えかけているあいだは、まだ間に合う */
export const GRACE = 380;
export function heardAt(items, t) {
  const now = at(items, t);
  if (now.kind === 'rest' || now.into >= GRACE || t < items[0].ms) return now;
  const before = at(items, t - GRACE);
  return before.kind === 'rest' ? before : now;
}
/** つけた。見つけた休みがあれば書きとめる */
export function turnOn(run, now, away) {
  const show = run.order[run.nth];
  run.presses += 1;
  run.longest = Math.max(run.longest, Math.round(away / 1000));
  if (now.kind !== 'rest') {
    run.misses += 1;
    return false;
  }
  const id = `${show}:${now.i}`;
  if (!run.seen.includes(id)) run.seen.push(id);
  if (!run.first) run.first = id;
  run.quick[id] = now.into;
  return true;
}
export const showDone = (run) => seenOf(run, run.order[run.nth]).length === EACH;
export function nextShow(run) {
  if (run.nth >= SHOWS.length - 1) return false;
  run.nth += 1;
  return true;
}
/** 覚えておいたものは、たしかめてから使う */
export function clean(d, hour) {
  const r = fresh(hour);
  if (!d || typeof d !== 'object') return r;
  // 番組が4つだったころの続きには、ふえた番組をうしろに足す
  if (Array.isArray(d.order)) {
    const order = d.order.length === 4 ? [...d.order, ...SHOWS.filter((s) => !d.order.includes(s))] : d.order;
    if (order.length === SHOWS.length && SHOWS.every((s) => order.includes(s))) r.order = [...order];
  }
  const all = SHOWS.flatMap((s) => [0, 1, 2, 3, 4].map((i) => `${s}:${i}`));
  r.seen = Array.isArray(d.seen) ? all.filter((id) => d.seen.includes(id)) : [];
  const n = (v, top) => Math.max(0, Math.min(top, Math.floor(Number(v)) || 0));
  r.presses = n(d.presses, 9999);
  r.misses = n(d.misses, 9999);
  r.longest = n(d.longest, 86400);
  r.first = r.seen.includes(d.first) ? d.first : (r.seen[0] ?? null);
  for (const id of r.seen) r.quick[id] = n(d.quick?.[id] ?? 9999, 9999);
  // 前の番組が、のこったまま先へは進まない
  while (r.nth < SHOWS.length - 1 && showDone(r)) r.nth += 1;
  return r;
}
/** 送る絵にのせる4枚: 番組ごとのいちばん早いもののうち、早い4つ（番組の順） */
export function bests(run) {
  const q = (id) => run.quick[id] ?? 9999;
  const each = run.order.map((s) => run.seen.filter((id) => id.startsWith(`${s}:`)).sort((a, b) => q(a) - q(b))[0]).filter(Boolean);
  const four = [...each].sort((a, b) => q(a) - q(b)).slice(0, 4);
  return each.filter((id) => four.includes(id));
}
export function verdict({ misses }) {
  if (misses === 0) return '1回もはずさなかった';
  if (misses <= 5) return '耳がいい';
  if (misses <= 14) return 'だいたい気づいている';
  return 'つけたり切ったり、いそがしい人';
}
