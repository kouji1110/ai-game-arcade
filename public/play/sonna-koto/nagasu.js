/*
 * 自分の一言を流す: 入れた言葉をととのえ、町をまわる順番を決め、いまどこまで伝わったかを時計から出す。画面はない。
 * 入れた言葉は、この端末の中だけで使う。
 */
import { TOP, changed, split, tell, up, walk } from './logic.js';
import { IDS, PLACES } from './words.js';

export const LONGEST = 10;
/** 一言は、いつも10人をまわる（町の8人と、もう一度話す2人）。 */
export const ROUND = 10;
/** 町に流しておくと、20分に1人ずつ。 */
export const STEP = 20 * 60e3;

const letters = (text) => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('ja').segment(text)].map((x) => x.segment) : [...text]);
/** 入れた言葉。改行や見えない記号を取り、10字まで。空なら spare。「プリンを」と書いた人の「を」も取る。 */
export function clean(text, spare) {
  const t = String(text ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(.)[をヲ]$/u, '$1');
  return letters(t).slice(0, LONGEST).join('').trim() || spare;
}

/** おかしさの点。大きくなる所、入れかわる所、さいごのひと押しがそろうほど高い。 */
function taste(from, route) {
  const steps = route.reduce((list, id) => [...list, tell(id, list.at(-1))], [from]);
  const end = steps.at(-1);
  const at = route.indexOf('kutsu');
  const sizes = [from.who, from.what].filter((w) => ![end.who, end.what].includes(w)).length;
  const swapped = route.filter((id) => id === 'kutsu').length % 2;
  const no = route.reduce((list, id, i) => (id === 'sankai' ? [...list, i] : list), []);
  return (
    end.lv * 2 + sizes * 3 + swapped * 3 + (end.n >= 8 && end.n <= 40 ? 3 : end.n > 64 ? -4 : 0) + (end.neg ? 0 : 2) +
    (at >= 2 && at <= route.length - 2 ? 2 : 0) + (['kutsu', 'soba', 'shinbun', 'sakana', 'sankai'].includes(route.at(-1)) ? 2 : 0) + (route[0] === 'sankai' ? -2 : 0) +
    (no.length > 1 ? (no[1] - no[0] > 1 ? 1 : -3) : 0) +
    // 「していない」は、話がふくらんでからのほうが、おかしい
    (no[0] >= route.length * 0.45 ? 2 : 0)
  );
}
/** 町の8人を1回は通り、10人で帰ってくる道。pick(n) は 0〜n-1 の乱数。 */
export function routeFor(from, pick) {
  const extra = ['shinbun', 'soba', 'sankai', 'shinbun', 'sakana', 'soba', 'ekichou', 'bucho', 'kutsu', 'soba'];
  let best;
  for (let i = 0; i < 90; i++) {
    const route = [...IDS];
    while (route.length < ROUND) route.push(extra[pick(extra.length)]);
    for (let k = route.length - 1; k > 0; k--) {
      const j = pick(k + 1);
      [route[k], route[j]] = [route[j], route[k]];
    }
    if (route.some((id, k) => id === route[k - 1])) continue;
    // 変わらない人が通る道は、間がぬける
    if (route.some((id, k) => !changed(walk(from, route.slice(0, k)), walk(from, route.slice(0, k + 1))).length)) continue;
    const at = taste(from, route) + pick(5);
    if (!best || at > best.at) best = { at, route };
  }
  // だれが と 何を が同じ言葉だと、入れかえても変わらないので、どの道でもよいことにする
  return best?.route ?? ['ekichou', 'soba', 'bucho', 'shinbun', 'kutsu', 'unten', 'soba', 'sankai', 'sakana', 'shinbun'];
}

/** 町に流した一言が、いま何人めか。 */
export function progress(run, now) {
  const done = Math.max(0, Math.min(run.route.length, Math.floor((now - run.at) / STEP)));
  return { done, home: done === run.route.length, next: Math.max(0, run.at + (done + 1) * STEP - now) };
}
/** 端末に取っておいた一言。こわれていたら null。 */
export function parseRun(raw) {
  try {
    const r = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!r || !Number.isFinite(r.at) || !Array.isArray(r.route) || !r.route.length || r.route.length > 20 || !r.route.every((id) => IDS.includes(id))) return null;
    const { place, who, what, n, v } = r.from;
    const from = { day: 0, place, who: clean(who, 'わたし'), what: clean(what, 'プリン'), n, v, lv: 0, neg: false };
    walk(from, r.route);
    if (!Number.isInteger(place) || place < 0 || place >= PLACES.length || !Number.isInteger(n) || n < 1 || n > 99) return null;
    changed(from, from);
    return { at: r.at, route: r.route, from, heard: r.heard === true };
  } catch {
    return null;
  }
}
export { TOP, split, up };
