/*
 * 自分で作る面。画面のことは何も知らない。
 * 面: { cells: 49字（床の物。S と G の所は .）, s, g: ますの番号, big: 新品の回数（0 は、はじめから小さい）, kit: かけらのビット か null }
 */
import { begin, moveOf, parse, solve } from './rules.js';

export const SIDE = 7;
export const SPOTS = SIDE * SIDE;
export const MAX_BIG = 6;
/** 置ける数。多いと、いちばん短い道を数えきれない */
export const MOST = { '*': 5, b: 3 };
const KINDS = '.omx*=b';
const LIMIT = 60000;

/** はじめて開いた人の盤。桶を1つ動かすだけで、道が変わる */
export const FIRST = { cells: '.........o............................o..........', s: 36, g: 18, big: 0, kit: null };

/** 使える面なら true */
export function sound(f) {
  if (!f || f.cells.length !== SPOTS || [...f.cells].some((c) => !KINDS.includes(c))) return false;
  if (![f.s, f.g].every((p) => Number.isInteger(p) && p >= 0 && p < SPOTS && f.cells[p] === '.') || f.s === f.g) return false;
  if (Object.entries(MOST).some(([c, n]) => f.cells.split(c).length - 1 > n)) return false;
  if (f.kit === null) return f.big >= 0 && f.big <= MAX_BIG;
  return f.kit > 0 && f.kit < 64 && f.big === 0 && !f.cells.includes('*');
}
export function rowsOf(f) {
  const all = [...f.cells];
  all[f.s] = 'S';
  all[f.g] = 'G';
  const edge = '#'.repeat(SIDE + 2);
  return [edge, ...Array.from({ length: SIDE }, (_, y) => `#${all.slice(y * SIDE, (y + 1) * SIDE).join('')}#`), edge];
}
/** c を p へ置いた面。S と G は動かす。同じ物の上なら、どける。置けなければ、わけの字 */
export function put(f, p, c) {
  if (c === 'S' || c === 'G') {
    const [me, other] = c === 'S' ? ['s', 'g'] : ['g', 's'];
    if (p === f[other]) return c === 'S' ? 'そこはゴール' : 'そこは石けんの場所';
    return { ...f, [me]: p, cells: swap(f.cells, p, '.') };
  }
  if (p === f.s || p === f.g) return c === '.' ? '石けんとゴールは、消せない' : p === f.s ? 'そこは石けんの場所' : 'そこはゴール';
  if (c === '*' && f.kit !== null) return 'かけらの面には、泡を置けない';
  const next = { ...f, cells: swap(f.cells, p, f.cells[p] === c ? '.' : c) };
  return next.cells.split(c).length - 1 > (MOST[c] ?? 99) ? `${c === '*' ? '泡' : '黄色い桶'}は${MOST[c]}つまで` : next;
}
const swap = (cells, p, c) => cells.slice(0, p) + c + cells.slice(p + 1);

/** いちばん短い道 { len, ways, p: 手順 }。着けなければ { len: 0 }、数えきれなければ { len: 0, cut: true } */
export function judge(f, limit = LIMIT) {
  const L = parse(rowsOf(f), f.big, f.kit);
  const note = {};
  const a = solve(L, begin(L), limit, note);
  if (!a) return { len: 0, cut: note.cut };
  return { len: a.len, ways: a.ways, p: a.moves.map((m) => moveOf(m)).map(([d, k]) => `${'abcdef'[k] ?? ''}${d}`).join('') };
}
/**
 * おまかせ: 物を置いて、道がいちばん長くなる形。{ f, len, put: 置いた物 }。いまより長くならなければ null
 * まず c を1つ。だめなら c を2つ、ほかの物を1つ、c とほかの物を1つずつ、の順
 */
export function longest(f, c, until = Infinity, clock = Date.now) {
  const now = judge(f).len;
  const others = ['o', 'm', 'x', 'b', '='].filter((k) => k !== c);
  let best = null;
  const level = []; // 長さが変わらなかった置きかた
  const tryAll = (from, kind, put1) => {
    for (let i = 0; i < SPOTS && clock() < until; i++) {
      const p = (i * 24 + 24) % SPOTS; // まんなかから、とびとびに
      if (from.cells[p] !== '.' || p === from.s || p === from.g) continue;
      const next = put(from, p, kind);
      if (typeof next === 'string') return;
      const { len, ways } = judge(next, 20000);
      if (len > now && (!best || len > best.len || (len === best.len && ways < best.ways))) best = { f: next, len, ways, put: [...put1, kind] };
      if (len && len === now && kind === c && !put1.length) level.push(next);
    }
  };
  tryAll(f, c, []);
  if (!best) for (const l of level) tryAll(l, c, [c]);
  for (const k of others) if (!best) tryAll(f, k, []);
  if (!best) for (const l of level) for (const k of others) if (clock() < until) tryAll(l, k, [c]);
  return best;
}

/* ---- リンクの字 ---- */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** 面と、そのときの手数 n（0 は、まだ解いていない）。reply: 受けとった人が解いて、返したもの */
export function pack(f, n = 0, reply = false) {
  let v = 1n; // 上の 1 は、はじめの 0 をなくさないため
  const add = (x, base) => (v = v * BigInt(base) + BigInt(x));
  for (const c of f.cells) add(KINDS.indexOf(c), KINDS.length);
  add(f.s, SPOTS);
  add(f.g, SPOTS);
  add(f.kit === null ? 0 : 1, 2);
  add(f.kit ?? f.big, 64);
  add(Math.min(n, 199), 200);
  add(reply ? 1 : 0, 2);
  let s = '';
  for (; v > 0n; v /= 64n) s = ABC[Number(v % 64n)] + s;
  return s;
}
/** { f, n, reply } か null */
export function unpack(s) {
  if (typeof s !== 'string' || s.length < 20 || s.length > 40 || /[^\w-]/.test(s)) return null;
  let v = 0n;
  for (const c of s) v = v * 64n + BigInt(ABC.indexOf(c));
  const take = (base) => {
    const x = Number(v % BigInt(base));
    v /= BigInt(base);
    return x;
  };
  const reply = take(2) === 1;
  const n = take(200);
  const how = take(64);
  const kit = take(2) === 1;
  const g = take(SPOTS);
  const from = take(SPOTS);
  let cells = '';
  for (let i = 0; i < SPOTS; i++) cells = KINDS[take(KINDS.length)] + cells;
  const f = { cells, s: from, g, big: kit ? 0 : how, kit: kit ? how : null };
  return v === 1n && sound(f) ? { f, n, reply } : null;
}
/** 遊ぶ形の面 */
export const levelFrom = (f, par, more = {}) => ({ rows: rowsOf(f), big: f.big, kit: f.kit ?? undefined, par, made: true, i: 0, id: 'made', f, ...more });
/** いまの面についての、ひとこと */
export function remark({ len, ways, cut }) {
  if (cut) return '道が多すぎて、数えきれない';
  if (!len) return 'まだ、どうやっても着かない';
  const word = len < 4 ? 'すぐ解ける' : len < 7 ? 'かんたん' : len < 10 ? '少しなやむ' : len < 13 ? 'むずかしい' : 'とてもむずかしい';
  return `${len}手で着く道は${ways === 1 ? '1つだけ' : `${ways}通り`}。むずかしさは「${word}」`;
}
