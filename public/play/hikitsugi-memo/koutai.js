/*
 * 交代ではたらく: 眠ったあと、起きるのを友だちにする。リンクに入るのは、その日の番号と、したことの字と、書いたメモだけ。
 * サーバーは使わない。開いた電話が、はじめから同じことをあてはめなおして、同じ日を作る（rules.js の replay）。
 */
import { SHIFTS } from './logic.js';
import { HOUR, replay } from './rules.js';

export const HASH = '#hikitsugi=';
const LINE = 20;
const SLOT = 3 * HOUR;
/** メモの字は2バイトずつ（UTF-16）。ひらがなと漢字ばかりなので、UTF-8 より短い。 */
const bytesOf = (s) => String.fromCharCode(...Array.from({ length: s.length * 2 }, (_, i) => (i % 2 ? s.charCodeAt(i >> 1) & 255 : s.charCodeAt(i >> 1) >> 8)));
const textOf = (b) => Array.from({ length: b.length >> 1 }, (_, i) => String.fromCharCode((b.charCodeAt(i * 2) << 8) | b.charCodeAt(i * 2 + 1))).join('');

export const canHand = (run) => !!run?.did && run.did.length === run.shift && !run.ato;
/** 眠ったところ（か、4回目を終えたところ）の1日を、リンクのうしろにする。 */
export function toHash(run) {
  const memos = run.memos.slice(1).map((m) => m.join('\n')).join('\t');
  const slot = Math.floor(run.shiftBase / SLOT) - (run.shift - 1);
  const head = [run.w.seed.toString(36), run.short ? 's' : 'n', slot.toString(36), run.waited.map((x) => (x ? 1 : 0)).join('') || '-', run.did.join('_')];
  return HASH + head.join('.') + '.' + btoa(bytesOf(memos)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** 渡された1日。形がおかしければ null。 */
export function fromHash(hash) {
  const s = String(hash ?? '');
  if (!s.startsWith(HASH) || s.length > 2400) return null;
  try {
    const [seed, kind, slot, wait, did, text] = s.slice(HASH.length).split('.');
    if (!/^[0-9a-z]{1,6}$/.test(seed) || !/^[0-9a-z]{1,7}$/.test(slot) || !/^[sn]$/.test(kind) || !/^([01]{1,3}|-)$/.test(wait) || !/^[a-z0-9_]*$/.test(did)) return null;
    const all = did.split('_');
    const memos = textOf(atob(text.replace(/-/g, '+').replace(/_/g, '/'))).split('\t').map((m) => m.split('\n'));
    const waited = wait === '-' ? [] : [...wait].map((x) => x === '1');
    if (all.length > SHIFTS || memos.length !== all.length || waited.length !== all.length - 1) return null;
    if (memos.some((m) => m.length !== 3 || m.some((l) => l.length > LINE || /[\u0000-\u001f]/.test(l)))) return null;
    // 3時間おきの23分（前の人が起きた時刻のつづき）
    const base = parseInt(slot, 36) * SLOT + 23 * 60 * 1000;
    return replay({ seed: parseInt(seed, 36), short: kind === 's', did: all, memos, waited, base });
  } catch {
    return null;
  }
}

/** この端末ではたらいた回（ビット）。リンクには、だれがどこをやったかは入らない。 */
export function markMine(mine, seed, shift) {
  const rest = Object.entries(mine ?? {}).filter(([k]) => k !== ' ' + seed).slice(-19);
  return { ...Object.fromEntries(rest), [' ' + seed]: (mine?.[' ' + seed] ?? 0) | (1 << shift) };
}
export const isMine = (mine, seed, shift) => !!((mine?.[' ' + seed] ?? 0) & (1 << shift));

/** いっしょに送る文。3行そのものが、呼びこみになる。 */
export const inviteText = (lines) => '3時間はたらいて、ぜんぶ忘れました。つづきをおねがいします。残せたのはこの3行だけです。\n' + lines.map((l) => '・' + (l || '（なし）')).join('\n') + '\nゲーム「引き継ぎメモ」。あなたの番は1回だけ';
/** 大事なことを書かなかった前の人へ。 */
export const grumble = (lost) => '引き継いだけど、' + lost.map((x) => '「' + x.label + '」').join('と') + (lost.every((x) => x.old) ? 'が、古いままだったよ！' : 'のこと、メモに書いておいてよ！');
