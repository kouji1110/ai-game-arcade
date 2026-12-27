/**
 * うちの家族で: 自分の家の人（2〜5人）に名前と寝方を付けて、こたつに寝かせる。
 * 名前は、このブラウザと、送るリンクの # のうしろだけにある（サーバーには届かない）。
 */
import { allPlaces, safeStrokes } from './logic.js';

export const HASH = '#uchi=';
export const MOST_PEOPLE = 5;
export const MOST_FEET = 6; // これより多いと、「かならず見分けられるか」の計算が何秒もかかる
export const MOST_NAME = 6;
/** リンクは番号でおぼえる。足すのは終わりにだけ */
export const LOOK_LIST = ['otou', 'otona', 'jii', 'gibo', 'otoko', 'onna', 'juudai', 'wakamono', 'takashi', 'akan', 'gifu', 'haha', 'wakai', 'neko', 'kame'];
export const WAY_LIST = ['futsu', 'okure', 'nibui', 'ichido', 'ugokanai', 'gyaku'];
const COLORS = ['ai', 'momo', 'kara', 'mido', 'aka'];

/** 字だけにする。HTML になる記号と、見えない字は取る */
export const cleanName = (v) => [...String(v ?? '').replace(/[<>&"'`\\/:\p{C}]/gu, '').trim()].slice(0, MOST_NAME).join('');

/** 1人ぶん: { name, look, way, apart }。数や人数がおかしければ null */
export function cleanFamily(list) {
  if (!Array.isArray(list) || list.length < 2 || list.length > MOST_PEOPLE) return null;
  const out = list.map((p, i) => ({ name: cleanName(p?.name) || `${i + 1}人め`, look: LOOK_LIST.includes(p?.look) ? p.look : LOOK_LIST[0], way: WAY_LIST.includes(p?.way) ? p.way : 'futsu', apart: p?.apart === true }));
  return allPlaces(out) <= MOST_FEET ? out : null;
}
export const toPeople = (family) => family.map((p, i) => ({ id: `p${i}`, color: COLORS[i], ...p }));

/** くすぐる回数と、はじめの1回の本数。4回でも見分けられない寝方なら null */
export function planOf(family) {
  const people = toPeople(family);
  const feet = Array.from({ length: allPlaces(people) }, () => []);
  for (let strokes = 1; strokes <= 4; strokes++) {
    const first = safeStrokes(people, feet, [], strokes)[0];
    if (first) return { strokes, first: first[0].take };
  }
  return null;
}

const to64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const from64 = (s) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
export const toHash = (family, plan) => HASH + to64(JSON.stringify([plan.strokes, plan.first, ...family.map((p) => [p.name, LOOK_LIST.indexOf(p.look), WAY_LIST.indexOf(p.way), p.apart ? 1 : 0])]));
export function fromHash(hash) {
  if (typeof hash !== 'string' || !hash.startsWith(HASH) || hash.length > 600) return null;
  try {
    const [strokes, first, ...list] = JSON.parse(from64(hash.slice(HASH.length)));
    const family = cleanFamily(list.map(([name, look, way, apart]) => ({ name, look: LOOK_LIST[look], way: WAY_LIST[way], apart: apart === 1 })));
    if (!family || !Number.isInteger(strokes) || strokes < 1 || strokes > 4 || !Number.isInteger(first) || first < 1 || first > allPlaces(family)) return null;
    return { family, plan: { strokes, first } };
  } catch {
    return null;
  }
}
