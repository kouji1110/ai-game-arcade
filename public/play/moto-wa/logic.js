/* もとはといえば: 決まり。部屋の姿は、起きた出来事の数 n だけで決まる */
import { ROOMS_DATA } from './rooms.js';

export const ROOMS = ROOMS_DATA;
/** 3回からまると、テープは終わりからやり直し */
export const JAM = 3;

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
  return why ? { how: 'wait', at: i, why } : { how: 'ok', at: i };
}
/** 指さした物が、起きたことの何番めか（1 = もと）。関係なければ 0 */
export function rankOf(room, thing) {
  return room.events.findIndex((e) => Object.keys(e.set)[0] === thing || thing in e.set) + 1;
}
/** 動いているとちゅう。t は 0（起きる前）から 1（起きたあと） */
export function between(a, b, t, arc = 0) {
  const e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  const m = (p, q) => p + (q - p) * e;
  return { x: m(a.x, b.x), y: m(a.y, b.y) - arc * 4 * e * (1 - e), r: m(a.r, b.r), p: t > 0.35 ? b.p : a.p, flip: t > 0.35 ? b.flip : a.flip };
}
/** 覚えていたものから、ありえるものだけを残す */
export function clean(raw) {
  const out = {};
  for (const r of ROOMS) {
    const v = raw && typeof raw === 'object' ? raw[r.id] : null;
    if (v && Number.isInteger(v.miss) && v.miss >= 0) out[r.id] = { miss: Math.min(v.miss, 99), hit: v.hit === true };
  }
  return out;
}
/** 次に開く部屋。あとから間に足した部屋があっても、まだの部屋の先頭へ（全部すんでいれば、さいご） */
export function nextRoom(log) {
  const i = ROOMS.findIndex((r) => !log[r.id]);
  return i < 0 ? ROOMS.length - 1 : i;
}
export const countDone = (log) => ROOMS.filter((r) => log[r.id]).length;
