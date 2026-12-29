/*
 * 自分で書いて、じゃまする: 言葉、町の3人の数えかた、リンク。画面のことは知らない（画面は jibun-play.js）。
 * 言ったこと says = [何番めの言葉か, 何秒に（0.1秒きざみ）]。時間はほかと同じ 1/100秒の整数。
 */
import { GOAL, LAST } from './logic.js';

export const LONGEST = 10;
export const MANY = 6; // 書ける言葉の数
export const MOST = 14; // 言える回数
export const GAP = 0.4; // つぎを言えるまで（秒）
export const TILL = 14; // ここまで言える（秒）
/** 押させたい秒。9と11は選べない: ふつうに数えただけの人も、ねらいどおりになる */
export const AIMS = [5, 6, 7, 8, 12, 13, 14];
/** 話しかける口。リンクの中の番号なので、並びは変えない */
export const MOUTHS = ['baa', 'kuku', 'shitsumon', 'kushami'];

export const clean = (s) => [...String(s ?? '').normalize('NFC').replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim()].slice(0, LONGEST).join('');
export const fine = (s) => /[\p{L}\p{N}]/u.test(s) && !/(https?:|www\.|\.(com|net|jp|org)\b)/i.test(s);

/** ねらった秒の前後1秒なら、ねらいどおり */
export const hit = (time, aim) => Math.abs(time - aim * 100) <= 100;
/** 友だちの1回。hit ねらいどおり、off つられたが、ねらいとはちがう、no つられていない */
export const verdict = (time, aim) => (hit(time, aim) ? 'hit' : Math.abs(time - GOAL) > 100 ? 'off' : 'no');

/* ---- 町の3人。書いた言葉を聞かせると、それぞれの数えかたで押す ---- */
const KANA = { いち: 1, に: 2, さん: 3, し: 4, よん: 4, ご: 5, ろく: 6, しち: 7, なな: 7, はち: 8, く: 9, きゅう: 9, じゅう: 10 };
const KANJI = '〇一二三四五六七八九十';
/** 言葉の中の、さいごの数。なければ null */
export function numberIn(words) {
  const s = words.normalize('NFKC').replace(/一(?=緒|番|回|度|人|言|つ)/g, '');
  const all = s.match(/\d+|[〇一二三四五六七八九十]+/g);
  // かなの数は、それだけを言ったとき（「にー」「はちだよ」）。「さんぽ」や「おにいちゃん」は数ではない
  if (!all) return KANA[s.replace(/[^ぁ-ん]/g, '').replace(/(?:びょう)?(?:だよ|だね|だっけ|かな)?$/, '')] ?? null;
  const last = all.at(-1);
  if (/\d/.test(last)) return Number(last);
  const [tens, ones] = last.includes('十') ? last.split('十') : ['', last];
  if (!last.includes('十')) return ones.length === 1 ? KANJI.indexOf(ones) : 10;
  return (tens ? KANJI.indexOf(tens) : 1) * 10 + (ones ? KANJI.indexOf(ones) : 0);
}
export const CUE = /いま|今|押|おし|おせ|はい|どうぞ|ストップ/;
const REACT = 40; // 聞いてから指が動くまで
const cs = (sec) => Math.round(sec * 100);
/** by = つられた言葉 */
const press = (time, note, by = null) => ({ time: Math.min(time, LAST), note, by });

export const TOWN = {
  /** 校長先生: 数を聞くと、その数のつづきを数える */
  kouchou(words, says) {
    let end = GOAL;
    let why = null;
    for (const [i, at] of says) {
      const n = numberIn(words[i]);
      if (n === null || cs(at) >= end) continue;
      why = i;
      if (n >= 10) return press(cs(at) + REACT, '10まで来たと思って押した', i);
      end = cs(at) + (10 - n) * 100;
    }
    return press(end, why === null ? '1人で10まで数えた。数を聞くと弱い' : `${numberIn(words[why])}のつづきから数えた`, why);
  },
  /** おじさん: 自分では数えず、合図を待っている */
  uso(words, says) {
    const cue = says.find(([i]) => CUE.test(words[i]));
    return cue ? press(cs(cue[1]) + REACT, '合図だと思って押した', cue[0]) : press(LAST, '数えずに「いま」を待っていた');
  },
  /** 部長: カメなので、数はゆっくり。かわりに、聞こえた字の数を数えてしまう */
  kame(words, says) {
    let sum = 0;
    for (const [i, at] of says) {
      sum += letters(words[i]);
      if (sum >= GOAL / 100) return press(cs(at) + REACT, '聞こえた字の数を10まで数えた', i);
    }
    return press(LAST, `聞こえた字の数を数えていた。まだ${sum}`);
  },
};
/** 字の数。「、」や「？」は数えない */
export const letters = (words) => (words.match(/[\p{L}\p{N}]/gu) ?? []).length;
/** 言っているあいだに見える、3人の「いまの数」。time = もう押したときの秒 */
export const live = ({ words, says }, t) => Object.entries(TOWN).map(([id, count]) => {
  const { time } = count(words, says);
  if (time < LAST && time <= t * 100 + 0.01) return { id, time, now: null };
  if (id === 'uso') return { id, time: null, now: 'まだ' };
  if (id === 'kame') return { id, time: null, now: `${says.reduce((n, [i]) => n + letters(words[i]), 0)}字` };
  const last = says.map(([i, at]) => [numberIn(words[i]), at]).filter(([n]) => n !== null).at(-1) ?? [0, 0];
  return { id, time: null, now: String(Math.min(9, Math.max(0, Math.floor(last[0] + t - last[1] + 0.001)))) };
});
/** 3人ぶん: { id, time, note, by, ok }。押さなかった人は、つられていない */
export const trial = ({ words, says, aim }) => Object.entries(TOWN).map(([id, count]) => {
  const r = count(words, says);
  return { id, ...r, ok: r.time < LAST && hit(r.time, aim) };
});
/** 押す前の、さいごの言葉 [言葉, 何秒前（1/100秒）] か null */
export function lastHeard({ words, says }, time) {
  const heard = says.filter(([, at]) => cs(at) <= time).at(-1);
  return heard ? [words[heard[0]], time - cs(heard[1])] : null;
}

/* ---- リンク。#jamasuru=。サイトのほかの所を通るので、小文字と数字だけ ---- */
export const HASH = '#jamasuru=';
const two = (n, wide = 2) => n.toString(36).padStart(wide, '0');
const check = (d) => 'abcdefghjkmnpqrstuvwxyz'[[...d].reduce((a, c, i) => a + (parseInt(c, 36) + 3) * ((i % 11) * 7 + 5), 0) % 23];
export function pack({ mouth, aim, words, says }, time = null) {
  // 言わなかった言葉は、送らない
  const used = [...new Set(says.map(([i]) => i))].sort((a, b) => a - b);
  let d = `1${MOUTHS.indexOf(mouth)}${two(aim)}${time === null ? 'zzz' : two(time, 3)}${used.length}`;
  for (const i of used) {
    d += two(words[i].length);
    for (let k = 0; k < words[i].length; k += 1) d += words[i].charCodeAt(k).toString(36).padStart(4, '0');
  }
  for (const [i, at] of says) d += `${used.indexOf(i)}${two(Math.round(at * 10))}`;
  return HASH + d + check(d);
}
/** { mouth, aim, words, says, time } か null */
export function unpack(hash) {
  const m = /^#jamasuru=(1[0-9a-z]+)([a-z])$/.exec(String(hash ?? ''));
  if (!m || check(m[1]) !== m[2]) return null;
  const d = m[1];
  let p = 1;
  const take = (n) => d.slice(p, (p += n));
  const num = (n) => {
    const s = take(n);
    return s.length === n ? parseInt(s, 36) : NaN;
  };
  const mouth = MOUTHS[num(1)];
  const aim = num(2);
  const mark = take(3);
  const time = mark === 'zzz' ? null : parseInt(mark, 36);
  const count = num(1);
  if (!mouth || !AIMS.includes(aim) || !(count >= 1 && count <= MANY) || (time !== null && !(time >= 0 && time <= LAST))) return null;
  const words = [];
  for (let i = 0; i < count; i += 1) {
    const len = num(2);
    if (!(len >= 1 && len <= LONGEST * 2)) return null;
    const w = String.fromCharCode(...Array.from({ length: len }, () => num(4)));
    if (w !== clean(w) || !fine(w)) return null;
    words.push(w);
  }
  const says = [];
  while (p < d.length) says.push([num(1), num(2) / 10]);
  if (!says.length || says.length > MOST) return null;
  if (says.some(([i, at], k) => !words[i] || !(at >= 0 && at <= TILL) || (k > 0 && at < says[k - 1][1]))) return null;
  return { mouth, aim, words, says, time };
}

/** 覚えてあるもの。こわれていても書ける。won[秒] = その秒でつられた人数の、いちばん多いとき */
export function mend(x) {
  const words = Array.from({ length: MANY }, (_, i) => clean(x?.words?.[i]));
  const won = {};
  for (const a of AIMS) if (Number.isInteger(x?.won?.[a]) && x.won[a] > 0) won[a] = Math.min(3, x.won[a]);
  return {
    words: Array.isArray(x?.words) ? words : ['いま何時？', 'もう8秒だよ', 'ねえねえ', '', '', ''],
    aim: AIMS.includes(x?.aim) ? x.aim : 7,
    mouth: MOUTHS.includes(x?.mouth) ? x.mouth : 'baa',
    won,
  };
}
