/*
 * しりとりの決まり。画面のことは何も知らない。
 * 子どもは、あなたの「ん」のあとに、手持ちの紙のうち、つくもので「いちばん左」の1枚をはる。1枚は1回だけ。
 * はれる紙がなければ、しりとりは終わる（あなたの勝ち）。言える言葉がなくなったら、あなたの負け。
 */
import { TAILS, WORDS, headOf, tailOf } from './words.js';

export const wordOf = Object.fromEntries(WORDS.map((w) => [w.s, w]));
export const tailBy = Object.fromEntries(TAILS.map((t) => [t.s, t]));
export const fits = (tail, word) => tailBy[tail].of.includes(wordOf[word].k);

/**
 * stage: { open, words, tails, late?: [{ s, after }] }。late は、after 回言ったあとに左へ入ってくる紙。
 * 帰り道によっては、決まりが1つちがう:
 *   awake: n  n 回続けば家に着く。足せる紙がないと、ねてしまって負け
 *   friend: [紙]  ともだちも乗っている。1回ごとに、かわりばんこに足す（自分の番の人に、つく紙がなければ勝ち）
 *   smart: true  つく紙のうち、あなたの言える言葉がいちばん少なくなる紙をえらぶ（同じなら左）
 *   within: n  n 回までに終わらせないと、家に着いてしまって負け
 */
export function begin(stage) {
  return { letter: tailOf(stage.open), used: [], papers: [...stage.tails], ...(stage.friend ? { friend: [...stage.friend] } : {}), turn: 0, done: null };
}
export const canSay = (stage, st) => (st.done ? [] : stage.words.filter((s) => !st.used.includes(s) && headOf(s) === st.letter));
/** つぎに足すのは、ともだちか */
export const friendsTurn = (st) => !!st.friend && st.turn % 2 === 1;
/** その紙のあと、言える言葉がいくつ残るか */
export const left = (stage, st, word, tail) => stage.words.filter((s) => s !== word && !st.used.includes(s) && headOf(s) === tailOf(tail)).length;
/** その言葉を言うと、つぎに足される紙（なければ undefined） */
export function answer(stage, st, word) {
  const can = (friendsTurn(st) ? st.friend : st.papers).filter((p) => fits(p, word));
  if (!stage.smart || can.length < 2) return can[0];
  return can.reduce((best, p) => (left(stage, st, word, p) < left(stage, st, word, best) ? p : best));
}

/** done: 'win' か 'lose'。why: 負けたわけ（word 言葉がない・asleep ねてしまった・home 着いてしまった） */
export function say(stage, st, word) {
  const tail = answer(stage, st, word);
  const used = [...st.used, word];
  const turn = st.turn + 1;
  if (!tail) return { ...st, letter: null, used, turn, tail: null, ...(stage.awake ? { done: 'lose', why: 'asleep' } : { done: 'win' }) };
  const come = (stage.late ?? []).filter((l) => l.after === turn).map((l) => l.s);
  const rest = (list) => list.filter((p) => p !== tail);
  const next = { letter: tailOf(tail), used, papers: [...come, ...rest(st.papers)], ...(st.friend ? { friend: rest(st.friend) } : {}), turn, done: null, tail };
  if (stage.awake && turn >= stage.awake) next.done = 'win';
  else if (stage.within && turn >= stage.within) Object.assign(next, { done: 'lose', why: 'home' });
  else if (!canSay(stage, next).length) Object.assign(next, { done: 'lose', why: 'word' });
  return next;
}

/** いちばん短い勝ちかた（なければ null） */
export function solve(stage, st = begin(stage)) {
  let row = [{ st, path: [] }];
  while (row.length) {
    const next = [];
    for (const { st: now, path } of row) {
      for (const s of canSay(stage, now)) {
        const to = say(stage, now, s);
        if (to.done === 'win') return [...path, s];
        if (!to.done) next.push({ st: to, path: [...path, s] });
      }
    }
    row = next;
  }
  return null;
}
/** でたらめに言って勝つ割合 */
export function luck(stage, st = begin(stage)) {
  const all = canSay(stage, st);
  if (!all.length) return 0;
  return all.reduce((n, s) => { const to = say(stage, st, s); return n + (to.done === 'win' ? 1 : to.done ? 0 : luck(stage, to)); }, 0) / all.length;
}

/*
 * 役が入れかわる帰り道。相手が「ん」で終わらせ、こちらが紙をはって続ける（さいごの「駅まで」と、「うしろの席で」の10こ）。
 * stage: { open, words（相手の言葉。はじめの字が合う、いちばん左を言う）, tails（こちらの紙）, goal（何回続けるか） }
 * 「うしろの席で」では、決まりが1つちがう日がある:
 *   never: 言葉  相手にこの言葉を言われたら負け
 *   make: 言葉   goal 回より前に、相手にこの言葉を言わせれば勝ち
 *   yawn: true   同じしるしの言葉を2回つづけて言うと、あくびが出て負け
 *   kid: [紙]    となりの子と、かわりばんこにはる。子どもは、つく紙のうちいちばん左（kidFirst: 子どもから）
 */
export function beginBack(stage) {
  return { word: stage.open, used: [stage.open], papers: [...stage.tails], ...(stage.kid ? { kid: [...stage.kid], kidAt: stage.kidFirst ? 0 : 1 } : {}), turn: 0, done: null };
}
/** つぎにはるのは、となりの子か */
export const kidsTurn = (st) => !!st.kid && st.turn % 2 === st.kidAt;
export const canStick = (st) => {
  if (st.done) return [];
  return kidsTurn(st) ? st.kid.filter((p) => fits(p, st.word)).slice(0, 1) : st.papers.filter((p) => fits(p, st.word));
};
export const nextWord = (stage, st, tail) => stage.words.find((s) => !st.used.includes(s) && headOf(s) === tailOf(tail));
/** done: 'win'・'lose'（はれる紙がない）・'mute'（相手が思いつかない）・'never'・'yawn'・'home'（言わせる前に着いた） */
export function stick(stage, st, tail) {
  const rest = (list) => list.filter((p) => p !== tail);
  const turn = st.turn + 1;
  const base = { ...st, ...(kidsTurn(st) ? { kid: rest(st.kid) } : { papers: rest(st.papers) }), turn, tail };
  if (!stage.make && turn >= stage.goal) return { ...base, done: 'win' };
  const word = nextWord(stage, st, tail);
  if (!word) return { ...base, done: 'mute' };
  const next = { ...base, word, used: [...st.used, word], done: null };
  if (word === stage.make) next.done = 'win';
  else if (word === stage.never) next.done = 'never';
  else if (stage.yawn && wordOf[word].k === wordOf[st.word].k) next.done = 'yawn';
  else if (stage.make && turn >= stage.goal) next.done = 'home';
  else if (!canStick(next).length) next.done = 'lose';
  return next;
}
export function solveBack(stage, st = beginBack(stage)) {
  for (const p of canStick(st)) {
    const to = stick(stage, st, p);
    if (to.done === 'win') return [p];
    const rest = to.done ? null : solveBack(stage, to);
    if (rest) return [p, ...rest];
  }
  return null;
}
/** 勝つまでに、いちばん少なくて何枚か */
export function fewest(stage, st = beginBack(stage)) {
  return Math.min(...canStick(st).map((p) => { const to = stick(stage, st, p); return to.done === 'win' ? 1 : to.done ? Infinity : 1 + fewest(stage, to); }), Infinity);
}
export function luckBack(stage, st = beginBack(stage)) {
  const all = canStick(st);
  return all.length ? all.reduce((n, p) => { const to = stick(stage, st, p); return n + (to.done === 'win' ? 1 : to.done ? 0 : luckBack(stage, to)); }, 0) / all.length : 0;
}

/** 「あなたの言葉で」: 打った言葉を確かめる。よければ null、だめならわけ */
export function wrong(text, letter, used, same = (c) => c) {
  const s = kanaOnly(text);
  if (!s) return 'ひらがなか、カタカナで。';
  if (s.length < 2) return 'もうすこし長い言葉で。';
  if (same(headOf(s)) !== letter) return `「${letter}」からはじめてね。`;
  if (!/ん$/.test(s)) return '「ん」で、おわらせて。';
  if (/(.)\1\1/.test(s)) return 'そんな言葉、ある？';
  if (used.includes(s)) return 'それ、さっき言ったよ。';
  return null;
}
export const kanaOnly = (text) => {
  const s = text.trim().replace(/[\s　・]/g, '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return /^[ぁ-んー]{1,16}$/.test(s) ? s : '';
};

/** 帰り道が少なかったころの記録。はじめの12・16のそれぞれが、いま何番目か（記録は番号で残る。つぎに足すときは、20の行も足す） */
const WAS = {
  12: [0, 1, 2, 3, 4, 6, 7, 8, 9, 13, 16, 19],
  16: [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 13, 14, 16, 17, 19],
};
/** 保存してある「着いた」の列を、いまの帰り道の列に直す */
export function carry(done, n) {
  const old = Array.isArray(done) ? done : [];
  const at = WAS[old.length];
  return Array.from({ length: n }, (_, i) => old[at ? at.indexOf(i) : i] === true);
}
