/*
 * しりとりの決まり。画面のことは何も知らない。
 * 子どもは、あなたの「ん」のあとに、手持ちの紙のうち、つくもので「いちばん左」の1枚をはる。1枚は1回だけ。
 * はれる紙がなければ、しりとりは終わる（あなたの勝ち）。言える言葉がなくなったら、あなたの負け。
 */
import { TAILS, WORDS, headOf, tailOf } from './words.js';

export const wordOf = Object.fromEntries(WORDS.map((w) => [w.s, w]));
export const tailBy = Object.fromEntries(TAILS.map((t) => [t.s, t]));
export const fits = (tail, word) => tailBy[tail].of.includes(wordOf[word].k);

/** stage: { open, words, tails, late?: [{ s, after }] }。late は、after 回言ったあとに左へ入ってくる紙 */
export function begin(stage) {
  return { letter: tailOf(stage.open), used: [], papers: [...stage.tails], turn: 0, done: null };
}
export const canSay = (stage, st) => (st.done ? [] : stage.words.filter((s) => !st.used.includes(s) && headOf(s) === st.letter));
/** その言葉を言うと、子どもがはる紙（なければ undefined） */
export const answer = (st, word) => st.papers.find((p) => fits(p, word));

export function say(stage, st, word) {
  const tail = answer(st, word);
  const used = [...st.used, word];
  const turn = st.turn + 1;
  if (!tail) return { letter: null, used, papers: st.papers, turn, done: 'win', tail: null };
  const come = (stage.late ?? []).filter((l) => l.after === turn).map((l) => l.s);
  const next = { letter: tailOf(tail), used, papers: [...come, ...st.papers.filter((p) => p !== tail)], turn, done: null, tail };
  if (!canSay(stage, next).length) next.done = 'lose';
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
 * さいごの1つだけ、役が入れかわる。相手が「ん」で終わらせ、こちらが紙をはって続ける。
 * stage: { open, words（相手の言葉。はじめの字が合う、いちばん左を言う）, tails（こちらの紙）, goal（何回続けるか） }
 */
export function beginBack(stage) {
  return { word: stage.open, used: [stage.open], papers: [...stage.tails], turn: 0, done: null };
}
export const canStick = (st) => (st.done ? [] : st.papers.filter((p) => fits(p, st.word)));
export const nextWord = (stage, st, tail) => stage.words.find((s) => !st.used.includes(s) && headOf(s) === tailOf(tail));
export function stick(stage, st, tail) {
  const papers = st.papers.filter((p) => p !== tail);
  const turn = st.turn + 1;
  if (turn >= stage.goal) return { ...st, papers, turn, done: 'win', tail };
  const word = nextWord(stage, st, tail);
  if (!word) return { ...st, papers, turn, done: 'mute', tail };
  const next = { word, used: [...st.used, word], papers, turn, done: null, tail };
  if (!canStick(next).length) next.done = 'lose';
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
export function luckBack(stage, st = beginBack(stage)) {
  const all = canStick(st);
  return all.length ? all.reduce((n, p) => { const to = stick(stage, st, p); return n + (to.done === 'win' ? 1 : to.done ? 0 : luckBack(stage, to)); }, 0) / all.length : 0;
}

/** 「あなたの言葉で」: 打った言葉を確かめる。よければ null、だめならわけ */
export function wrong(text, letter, used) {
  const s = kanaOnly(text);
  if (!s) return 'ひらがなか、カタカナで。';
  if (s.length < 2) return 'もうすこし、長い言葉で。';
  if (headOf(s) !== letter) return `「${letter}」から、はじめてね。`;
  if (!/ん$/.test(s)) return '「ん」で、おわらせて。';
  if (/(.)\1\1/.test(s)) return 'そんな言葉、ある？';
  if (used.includes(s)) return 'それ、さっき言ったよ。';
  return null;
}
export const kanaOnly = (text) => {
  const s = text.trim().replace(/[\s　・]/g, '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return /^[ぁ-んー]{1,16}$/.test(s) ? s : '';
};
