/* もとはといえば: 決まり。部屋の姿は、起きた出来事の数 n だけで決まる */
import { HANDS } from './hands.js';
import { ROOMS_DATA } from './rooms.js';

export const ROOMS = ROOMS_DATA;
/** はじめから n 個の出来事が起きたあとの、部屋の全部の物 */
export function stateAt(room, n) {
  const s = Object.fromEntries(Object.entries(room.first).map(([k, v]) => [k, { r: 0, p: '', flip: false, ...v }]));
  for (const e of room.events.slice(0, n)) for (const [k, v] of Object.entries(e.set)) Object.assign(s[k], v);
  return s;
}
/** その物が最後に変わった出来事の番号。変わっていなければ -1 */
export function lastOf(room, thing, n) {
  for (let i = n - 1; i >= 0; i--) if (thing in room.events[i].set) return i;
  return -1;
}
const pick = (v, thing) => (typeof v === 'string' ? v : v?.[thing] ?? '');
/** 押したときの手がかり */
export function clueOf(room, thing, n) {
  const i = lastOf(room, thing, n);
  const e = room.events[i];
  if (e) return (i === n - 1 && pick(e.bare, thing)) || pick(e.clue, thing);
  if (room.still[thing]) return room.still[thing];
  return `${room.names[thing]}。もとどおり。`;
}
/** もどせるか。'ok' もどる、'wait' まだ、'same' 何も変わっていない */
export function tryBack(room, thing, n) {
  const i = lastOf(room, thing, n);
  if (i < 0) return { how: 'same', at: i };
  if (i < n - 1) return { how: 'wait', at: i, why: room.events[i].hold };
  const why = room.events[i].along?.[thing];
  // つれていかれただけの物は、順番としては合っている（すねない）
  return why ? { how: 'wait', at: i, why, near: true } : { how: 'ok', at: i };
}
/** 順番をまちがえて押した相手は、うたがわれたと思って、すねる */
export const hurts = (t) => t.how === 'same' || (t.how === 'wait' && !t.near);
/** すねている相手には、手を出させてもらえない */
export const refused = (stop, sulk) => stop.touch.some((k) => sulk.includes(k));
/** 静かに終わったはずの部屋から、すねていた物が1つ、出ていく */
export function leaving(room, i, k) {
  const base = handRoom(room, i);
  const s = stateAt(base, base.events.length)[k];
  const x = s.x < 200 ? -520 : 920;
  return {
    ...base,
    events: [...base.events, { set: { [k]: { x, r: 0 }, tegami: { x: s.x, y: s.y, p: 'on' } }, ms: 2600, hop: 9, snd: 'step', play: `${room.names[k]}が、出ていった。` }],
  };
}
/** 手を、あやまるのに使った部屋。話は、もとのまま進む */
export function sorryRoom(room, n, k, all = false) {
  const s = stateAt(room, n)[k];
  // 手のひらは、相手のすぐ下。床にいる相手には、少し高く
  const [x, y] = [s.x, Math.min(s.y + 14, 430)];
  const name = room.names[k];
  return {
    ...room,
    first: { ...room.first, te: { x, y: 640, p: 'catch' } },
    names: { ...room.names, te: 'あなたの手' },
    top: [...(room.top ?? []), 'te'],
    events: [
      ...room.events.slice(0, n),
      { set: { te: { x, y } }, ms: 700, snd: 'put', play: `「うたがって、ごめん」。${name}は、しばらく考えた。` },
      { set: { te: { y: 640 } }, ms: 700, snd: 'yes', play: `${name}は、ゆるしてくれた。${all ? 'それを見て、ほかのみんなも。' : ''}` },
      ...room.events.slice(n),
    ],
  };
}
/** 動いているとちゅう。t は 0（起きる前）から 1（起きたあと） */
export function between(a, b, t, arc = 0) {
  const e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  const m = (p, q) => p + (q - p) * e;
  return { x: m(a.x, b.x), y: m(a.y, b.y) - arc * 4 * e * (1 - e), r: m(a.r, b.r), p: t > 0.35 ? b.p : a.p, flip: t > 0.35 ? b.flip : a.flip };
}
/** 手を出せる所。at の小さい順 */
export const stopsOf = (room) => HANDS[room.id].stops;
export const hintOf = (room) => HANDS[room.id].hint ?? '';
/** さわっても話の変わらない物の、ひとこと */
export const idleOf = (room, thing) => HANDS[room.id].idle?.[thing] ?? '';
/** だれもどならない終わりを、もう見たか */
export const calm = (room, log) => (log[room.id]?.ends ?? []).some((i) => !stopsOf(room)[i].loud);
/** n 個起きたときに物にさわると: 'ok' 話が変わる（i 番めの手）、'early' まだ早い、'late' もうおそい、'none' その物では変わらない */
export function reach(room, thing, n) {
  const mine = stopsOf(room).map((s, i) => ({ i, at: s.at, mine: s.touch.includes(thing) })).filter((s) => s.mine);
  const hit = mine.find((s) => s.at === n);
  if (hit) return { how: 'ok', i: hit.i };
  if (!mine.length) return { how: 'none' };
  return { how: mine.some((s) => s.at > n) ? 'early' : 'late' };
}
/** まだ早い・もうおそいとき、いつならよいか。いちばん近い時を、出来事の名前で言う */
export function whenOf(room, thing, n) {
  const ats = stopsOf(room).filter((s) => s.touch.includes(thing)).map((s) => s.at);
  const later = ats.filter((a) => a > n);
  const what = (i) => `「${room.events[i].play.replace(/。$/, '').replaceAll('「', '『').replaceAll('」', '』')}」`;
  if (later.length) return `${what(Math.min(...later) - 1)}のすぐあとなら、できることがある。`;
  return ats.length ? `${what(Math.max(...ats))}の前なら、できることがあった。` : '';
}
/** i 番めの所で手を出した部屋。前半は同じ、そのあとは別の話。手（te）は、画面の下で待っている */
export function handRoom(room, i) {
  const s = stopsOf(room)[i];
  return {
    ...room,
    first: { ...room.first, ...HANDS[room.id].more, te: { x: s.x, y: 640, p: s.hand }, tegami: { x: 200, y: 640 } },
    names: { ...room.names, mizu: '水', te: 'あなたの手', tegami: '置き手紙' },
    top: [...(room.top ?? []), 'te', ...(s.held ?? [])],
    events: [...room.events.slice(0, s.at), ...s.events],
  };
}
export const ENDS = ROOMS.reduce((a, r) => a + stopsOf(r).length, 0);
export const countEnds = (log) => ROOMS.reduce((a, r) => a + (log[r.id]?.ends?.length ?? 0), 0);
/** 家出している物は、まだすねている物。ゆるしてもらったら、もう家出ではない */
const awayOf = (v, sulk) => (sulk.includes(v.away) ? { away: v.away } : {});
const known = (r, k) => typeof k === 'string' && Object.hasOwn(r.first, k);
/** 友だちに送る部屋: `#saigo=noren-kame`。部屋と、送る人が最初にうたがった物。さいごの部屋は、先に見せない */
export const roomHash = (room, guess) => (known(room, guess) && !room.you ? `#saigo=${room.id}-${guess}` : '');
export function fromHash(hash) {
  const m = /^#saigo=([a-z]+)-([a-zA-Z0-9]+)$/.exec(hash);
  const i = m ? ROOMS.findIndex((r) => r.id === m[1]) : -1;
  return i >= 0 && !ROOMS[i].you && known(ROOMS[i], m[2]) ? { i, guess: m[2] } : null;
}
/** 最初の1回を、友だちとくらべる */
export function against(room, mine, theirs) {
  const hit = (k) => tryBack(room, k, room.events.length).how === 'ok';
  const name = room.names[theirs];
  if (hit(mine)) return hit(theirs) ? '1回で当たり。友だちも、1回で当てました。' : `1回で当たり。友だちが最初にうたがったのは、${name}でした。`;
  if (hit(theirs)) return '友だちは、1回で当てました。';
  return mine === theirs ? '友だちも、最初に同じ相手をうたがいました。' : `友だちが最初にうたがったのは、${name}。それも、ちがいます。`;
}
/** 覚えていたものから、ありえるものだけを残す */
export function clean(raw) {
  const out = {};
  for (const r of ROOMS) {
    const v = raw && typeof raw === 'object' ? raw[r.id] : null;
    if (!v || !Number.isInteger(v.miss) || v.miss < 0) continue;
    const sulk = Array.isArray(v.sulk) ? [...new Set(v.sulk)].filter((k) => typeof k === 'string' && Object.hasOwn(r.first, k)) : [];
    const ends = Array.isArray(v.ends) ? [...new Set(v.ends)].filter((i) => Number.isInteger(i) && i >= 0 && i < stopsOf(r).length) : [];
    out[r.id] = { miss: Math.min(v.miss, 99), ends, sulk, ...awayOf(v, sulk), ...(known(r, v.guess) ? { guess: v.guess } : {}) };
  }
  return out;
}
/** 次に開く部屋。あとから間に足した部屋があっても、まだの部屋の先頭へ。全部すんでいれば、静かな終わりをまだ見ていない部屋（それもなければ、さいご） */
export function nextRoom(log) {
  const i = ROOMS.findIndex((r) => !log[r.id]);
  if (i >= 0) return i;
  const j = ROOMS.findIndex((r) => !calm(r, log));
  return j < 0 ? ROOMS.length - 1 : j;
}
export const countDone = (log) => ROOMS.filter((r) => log[r.id]).length;
