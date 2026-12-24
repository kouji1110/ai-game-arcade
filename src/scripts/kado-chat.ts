/**
 * 「この返事、冷たく見えない？」のトークの画面（HTML の文字列）。ページを組むとき（見本）と、入力のたびに使う。
 * 右に送る文、左に、読んだ人が口には出さないこと。番号が、文の中の印と、かわりの言い方をつなぐ。
 */
import { esc } from '../lib/html';
import { LIMITS, type Reading } from '../lib/kado';

/** 見本の文（このサイトで書いたもの）と、いちばん合う読み手。1つめが、はじめに出る。 */
export const SAMPLES = [
  { reader: 'down', text: 'そっか。\nでも、みんな同じだよ。がんばって！' },
  { reader: 'friend', text: 'なんで連絡くれなかったの？\n別にいいけど。\n次は早く言って。' },
  { reader: 'boss', text: '了解です。\nとりあえず資料は作りましたが、前にも言いましたが数字がまだ出ていません。' },
  { reader: 'coworker', text: '資料まだですか？\n今日中に必要です。ちゃんと確認してから送ってください。' },
] as const;

/** 読んだ人の顔。口と眉が、気になる度合いで変わる。 */
export function faceSvg(level: Reading['overall']): string {
  const mouth = ['M17 31Q24 38 31 31', 'M18 33H30', 'M18 35Q24 31 30 35', 'M16 37Q24 28 32 37'][level]!;
  const brows = ['', '', 'M13 15L19 16M35 15L29 16', 'M12 17L19 13M36 17L29 13'][level]!;
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="${mouth}${brows}"/><path class="kd-eyes" d="M17 22V23M31 22V23"/></svg>`;
}

const no = (n: number | string) => `<b class="kd-no">${n}</b>`;

/** 送る文。気になる所に印と番号が付く。位置は UTF-16 の位置なので、文字列のまま切る。 */
export function bubbleHtml(src: string, r: Reading): string {
  let pos = 0;
  let out = '';
  r.hits.forEach((h, i) => {
    out += `${esc(src.slice(pos, h.start))}<mark data-level="${h.level}">${esc(src.slice(h.start, h.end))}</mark>${no(i + 1)}`;
    pos = h.end;
  });
  return out + esc(src.slice(pos));
}

/** 印ごとのことを、同じもの（同じ心の声、同じ直し方）はまとめて、番号をならべる。 */
function grouped(r: Reading, same: 'voice' | 'fix') {
  const out = new Map<string, { nos: number[]; voice: string; fix: string; note: string }>();
  [...r.hits, ...r.whole].forEach(({ voice, fix, note }, i) => {
    const known = out.get(same === 'voice' ? voice : fix);
    if (known) known.nos.push(i + 1);
    else out.set(same === 'voice' ? voice : fix, { nos: [i + 1], voice, fix, note });
  });
  return [...out.values()];
}
const nos = (list: number[]) => `<span class="kd-nos">${list.map(no).join('')}</span>`;

/** 心の声。 */
export const voicesHtml = (r: Reading): string => grouped(r, 'voice').map((g) => `<li>${nos(g.nos)}${esc(g.voice)}</li>`).join('');

/** かわりの言い方と、そのわけ。何も見つからなければ、この道具に分からないことを言う。 */
export function fixesHtml(r: Reading): string {
  if (r.overall === 0) return `<li class="is-none">${esc(LIMITS)}</li>`;
  return grouped(r, 'fix')
    .map((g) => `<li>${nos(g.nos)}<p class="kd-fix">${esc(g.fix)}</p><p class="kd-why">${esc(g.note)}</p></li>`)
    .join('');
}
