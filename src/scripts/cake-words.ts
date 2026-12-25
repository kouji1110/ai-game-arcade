/** 「ケーキを5人で同じに切る」の、テーブルの上と下に出す短い言葉。 */
import { ROUND_SIZES, chord, pieceTurns, rectPieces, round1, straightAcross, type State } from '../lib/cake';
import { STICK_MAX, guessTurns } from './cake-table';

export const STAGE_NAMES = ['はかる', '印', '切る', 'くばる'] as const;

const nw = (...parts: string[]) => parts.map((p) => `<span class="nw">${p}</span>`).join('');

export function whoseOf(s: State): string {
  const name = ROUND_SIZES.find((r) => r.d === s.d)?.name;
  const cake = s.shape === 'round' ? `${name ?? `${s.d}cm`}の丸いケーキ` : `${s.a}×${s.b}cmのケーキ`;
  return `${cake}を、${s.n}人で${s.big ? '（1人は1.5人ぶん）' : ''}`;
}

/** わりばしに付ける長さ。[ふつうの人, 誕生日の人] */
const lengths = (s: State) => pieceTurns(s.n, s.big).toReversed().map((f) => round1(chord(s.d, f)));

export function headlineOf(s: State): string {
  if (s.shape === 'square') {
    const pieces = rectPieces(s.a, s.b, s.n, s.big);
    return s.a === s.b && !s.big ? nw('ふちを、', `<em>${round1(pieces[0]!.rim)}cm</em>ずつ`) : nw('角から、', 'ものさしで');
  }
  const list = lengths(s);
  const big = list.at(-1)!;
  const tool = Math.max(...list) > STICK_MAX ? '紙の帯に、' : 'わりばしに、';
  return s.big ? nw(tool, `<em>${list[0]}cm</em>と<em>${big}cm</em>`) : nw(tool, `<em>${list[0]}cm</em>の印`);
}

/** stage: 0=はじめ、1〜4=いま見せている段。 */
export function captionOf(s: State, stage: number): string {
  const round = s.shape === 'round';
  if (stage <= 0) return s.big ? 'ろうそくの人は、1.5人ぶん。お皿を押すと、元に戻ります。' : '誕生日の人がいたら、お皿を押すと1.5人ぶんになります。';
  if (stage === 1) {
    if (!round) return 'ものさしの0を、ケーキの角に合わせます。';
    const list = lengths(s);
    return Math.max(...list) > STICK_MAX ? '紙の帯に、端からの長さで印をつけます。' : '先からはかって、わりばしに輪ゴムを巻くか、印をつけます。';
  }
  if (stage === 2) {
    if (!round) return '角からの長さで、ふちに小さく印をつけます。長さは、下にも書いてあります。';
    return s.big
      ? `長いほうを1回、短いほうを${s.n - 1}回。はじめの印に戻れば、合っています。`
      : `先を当てて、次の印へ。${s.n}回で、はじめの印に戻れば、合っています。`;
  }
  if (stage === 3) return round && straightAcross(s.n, s.big) ? '向かい合う印を結んで、まっすぐ切ります。' : '真ん中と印を結んで、1つずつ切ります。';
  if (s.big) return `ほかの${s.n - 1}人は、みんな同じ。誕生日の人は、ちょうど1.5倍。`;
  return round ? `${s.n}人とも、同じ大きさ。` : `形はちがっても、${s.n}人とも同じ大きさ。`;
}

/** いちばん大きい切れはしは、いちばん小さい切れはしの何倍か。 */
export function unfair(cuts: readonly number[]): number {
  const sizes = guessTurns(cuts).map((p) => p.f);
  return Math.max(...sizes) / Math.min(...sizes);
}

export function guessCaption(n: number, cuts: readonly number[], served: boolean): string {
  if (served) return 'お皿の数字は、ちょうど1人ぶんを100%として。';
  if (!cuts.length) return 'ケーキの、切りたいところを押すと、真ん中から切れます。';
  return cuts.length < n ? `あと${n - cuts.length}回。` : 'くばっています。';
}

export function guessHeadline(n: number, cuts: readonly number[], served: boolean): string {
  if (!served && cuts.length >= n) return nw('同じに、', '見える？');
  if (!served) return nw(`${n}人ぶんに、`, `あと${n - cuts.length}回`);
  const times = Math.round(unfair(cuts) * 10) / 10;
  if (times <= 1.1) return nw('ほとんど', '同じ。', 'すごい目');
  return nw('大きい人は、', `小さい人の<em>${times}倍</em>`);
}
