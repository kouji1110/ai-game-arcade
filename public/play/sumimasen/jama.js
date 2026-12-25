/**
 * じゃまする側。廊下に人を3人おいて、トイレへ急ぐ人の「いちばん短い道」を、できるだけ長くする。
 * 急ぐ人は、いつもいちばん短い道を歩く（logic.js の solve）。だれも通れない廊下は、数えない。画面のことは何も知らない。
 *
 * CARDS の順番と JAMA の順番は、送ったリンクと記録に入っている。足すのは、うしろにだけ。
 */
import { begin, solve, step } from './logic.js';

const card = (id, kind, name, note, up = false, full = name) => ({ id, kind, name, note, up, full });
export const CARDS = [
  card('yoke', 'yoke', 'よける人', '目の前に来ると同じほうによける'),
  card('ushiro', 'yoke', '後ろ向き', 'よける人。急ぐ人と同じほうへ歩く', true, '後ろ向きの人'),
  card('sumaho', 'sumaho', 'スマホ', '前を見ないでまっすぐ来る', false, 'スマホの人'),
  card('douzo', 'douzo', 'ゆずる人', '2歩まで近づくと立ち止まる'),
  card('daisha', 'daisha', '台車', '2人ぶんの幅でまっすぐ来る'),
  card('mane', 'mane', 'まねする子', '急ぐ人と同じことをする'),
  card('hanashi', 'hanashi', '話が長い', '急ぐ人の列に寄ってくる', false, '話の長い人'),
  card('ueki', 'ueki', 'うえ木', '動かない'),
];
export const SPOTS = 3;
const F = (kind, x, y, side = 1) => ({ kind, x, y, side });
/** ai は、運営のAIが見つけたいちばん長い廊下（scripts/sumimasen-jama.mjs が見つけて、テストが確かめる） */
/** @type {any[]} */
export const JAMA = [
  { id: 'j1', look: 'kaisha', name: '会社の3階', w: 3, h: 7, me: 1, goal: 1, off: [], fixed: [], say: '', ai: '00802o04l0' },
  { id: 'j2', look: 'depato', name: '百貨店の6階', w: 3, h: 7, me: 0, goal: 2, off: ['hanashi'], fixed: [], say: '話の長い人はお休みです。', ai: '13c04p15d1' },
  { id: 'j3', look: 'youchien', name: '幼稚園', w: 3, h: 7, me: 2, goal: 0, off: ['mane'], fixed: [F('mane', 1, 5)], say: 'まねする子は、はじめからいます。', ai: '21604o07e1' },
  { id: 'j4', look: 'kouji', name: '工事中のビル', w: 3, h: 7, me: 0, goal: 0, off: ['ueki', 'yoke'], fixed: [F('ueki', 1, 3)], say: 'まん中のうえ木は動かせません。', ai: '34o15l16q1' },
  { id: 'j5', look: 'fune', name: '船の中', w: 4, h: 7, me: 1, goal: 2, off: [], fixed: [], say: '1列広い廊下です。', ai: '41714a06o1' },
];
const cells = (kind, x, y) => (kind === 'daisha' ? [`${x},${y}`, `${x + 1},${y}`] : [`${x},${y}`]);

/** そこに置けるか。but は、いま動かしている人（自分のいた所には置ける） */
export function fits(hall, put, c, x, y, but = -1) {
  const k = CARDS[c];
  if (!k || hall.off.includes(k.id) || !Number.isInteger(x) || !Number.isInteger(y)) return false;
  if (y < 1 || y >= hall.h || x < 0 || x + (k.kind === 'daisha' ? 2 : 1) > hall.w) return false;
  const taken = new Set([...hall.fixed.flatMap((p) => cells(p.kind, p.x, p.y)), ...put.filter((p) => p.c !== but).flatMap((p) => cells(CARDS[p.c].kind, p.x, p.y))]);
  return !cells(k.kind, x, y).some((q) => taken.has(q));
}
const sorted = (put) => [...put].sort((a, b) => a.c - b.c);
/** 廊下の形にする。人の順番は、置いた順によらない */
export function stageOf(hall, put, steps = 40) {
  const people = sorted(put).map((p) => ({ kind: CARDS[p.c].kind, x: p.x, y: p.y, side: p.side, ...(CARDS[p.c].up ? { up: true } : {}) }));
  return { id: hall.id, look: hall.look, name: hall.name, w: hall.w, h: hall.h, me: hall.me, goal: hall.goal, steps, people: [...hall.fixed, ...people] };
}
/** 急ぐ人が歩く道。だれも通れなければ null */
export const wayOf = (hall, put) => solve(begin(stageOf(hall, put)));
/** どのマスで何歩つかうか。[{ x, y, n }]。通れなければ空 */
export function spent(hall, put) {
  let s = begin(stageOf(hall, put));
  const n = new Map();
  for (const m of wayOf(hall, put) ?? []) {
    const k = `${s.me.x},${s.me.y}`;
    n.set(k, (n.get(k) ?? 0) + 1);
    s = step(s, m);
  }
  return [...n].map(([k, v]) => ({ x: Number(k.split(',')[0]), y: Number(k.split(',')[1]), n: v }));
}
/** いちばん足止めした人: その人がいないと何歩か。通れない廊下では、だれをどけると通れるか */
export function blame(hall, put) {
  const all = wayOf(hall, put)?.length ?? 0;
  const without = put.map((p) => ({ c: p.c, n: wayOf(hall, put.filter((q) => q !== p))?.length ?? 0 })).filter((w) => w.n);
  if (!all) return without.sort((a, b) => b.n - a.n)[0] ?? null;
  const w = without.sort((a, b) => a.n - b.n)[0];
  return w && w.n < all ? w : null;
}

/* ---- 送るリンク: 廊下の番号と、1人3文字（だれ・場所・矢印） ---- */
export const LINK = '#tomodachi-no-rouka=';
export const pack = (hall, put) => LINK + JAMA.indexOf(hall).toString(36) + sorted(put).map((p) => p.c.toString(36) + (p.y * 4 + p.x).toString(36) + (p.side > 0 ? 1 : 0)).join('');
/** 読めない、置けない、通れない廊下は null */
export function unpack(hash) {
  const m = /^#tomodachi-no-rouka=([0-9a-z])((?:[0-9a-z]{2}[01]){1,3})$/.exec(String(hash ?? ''));
  const hall = m && JAMA[parseInt(m[1], 36)];
  if (!hall) return null;
  const put = [];
  for (const [q] of m[2].matchAll(/.{3}/g)) {
    const at = parseInt(q[1], 36);
    const p = { c: parseInt(q[0], 36), x: at % 4, y: Math.floor(at / 4), side: q[2] === '1' ? 1 : -1 };
    if (put.some((o) => o.c === p.c) || !fits(hall, put, p.c, p.x, p.y)) return null;
    put.push(p);
  }
  return wayOf(hall, put) ? { hall, put } : null;
}
/** 運営のAIの、いちばん長い廊下 */
export const aiPut = (hall) => unpack(LINK + hall.ai)?.put ?? null;

/** 何歩よけいに歩かせたかの、ひとこと */
const PRAISE = [
  [0, '素通りされました。'],
  [1, '少しだけ足止めしました。'],
  [3, '時計を見はじめました。'],
  [5, '歩き方が変わってきました。'],
  [7, 'もう、だれとも目を合わせません。'],
  [9, '足ぶみが始まりました。'],
  [12, '別の階へ行こうか考えています。'],
];
export const praise = (more) => (PRAISE.filter(([n]) => more >= Number(n)).at(-1) ?? PRAISE[0])[1];
/** だれもいないときの歩数 */
export const straight = (hall) => wayOf(hall, [])?.length ?? hall.h;
/** いまの歩数の、すぐ上の目標。3歩ずつ近い所から出して、さいごが運営のAIの記録。こえたら 0 */
export function nextGoal(hall, n) {
  const ai = wayOf(hall, aiPut(hall) ?? [])?.length ?? 0;
  return [3, 6, 9].map((k) => straight(hall) + k).filter((g) => g < ai).concat(ai).find((g) => g > n) ?? 0;
}
/** はじめて来た人の廊下。2人はもういて、あと1人で大きく変わる（3回に1回はのびる） */
export const FIRST = [{ c: 3, x: 0, y: 3, side: 1 }, { c: 4, x: 1, y: 6, side: 1 }];
