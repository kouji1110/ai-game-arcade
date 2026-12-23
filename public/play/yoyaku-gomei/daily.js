// 今日の宴会: 日本時間の0時にかわる、みんな同じ顔ぶれの1回。
// どの日も、画面で見えることだけから考えれば勝てて、だまっていては勝ちにくい（scripts/yoyaku-days.mjs が何百回も遊ばせてえらぶ）。
import { DAYS } from './days.js';

export const FIRST = '2026-12-24';
const DAY = 86400e3;
export const ymdNow = (now = Date.now()) => new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
const shift = (ymd, n) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** その日の場所と顔ぶれ。場所は1日おき。一巡したら、はじめにもどる */
export function todayOf(ymd = ymdNow()) {
  const n = Math.round((Date.parse(`${ymd}T00:00:00Z`) - Date.parse(`${FIRST}T00:00:00Z`)) / DAY);
  const k = ((n % DAYS.length) + DAYS.length) % DAYS.length;
  return { on: ymd, md: `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8))}`, place: k % 2 ? 'ryokan' : 'eki', seed: DAYS[k] };
}

/* ---- 続けた日数（src/lib/daily.ts と同じ数え方。1日休んでもつながる） ---- */
const KEY = 'arcade:daily:yoyaku-gomei';
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) : []; } catch { return []; } };
export function streakOf(days, today) {
  const set = new Set(days);
  let d = today;
  if (!set.has(d)) d = shift(today, -1);
  if (!set.has(d)) d = shift(today, -2);
  let n = 0;
  while (set.has(d)) { n++; const prev = shift(d, -1); d = set.has(prev) ? prev : shift(d, -2); }
  return n;
}
/** 今日を済みにして、続けた日数を返す */
export function markDay(ymd) {
  const days = [...new Set([...load(), ymd])].sort().slice(-400);
  try { localStorage.setItem(KEY, JSON.stringify(days)); } catch { /* 記録なしで遊べる */ }
  return streakOf(days, ymd);
}
export const streakLine = (n) => (n >= 2 ? `${n}日続けています` : '今日が1日目。あしたも来ると2日続きます');

/* ---- 結果を送る（だれが何だったかは書かない） ---- */
/** r: { md, place: 場所の名前, people: 人が勝ったか, days, votes: [当たったか], peak, streak } */
export const resultOf = (r) => [
  `予約は5名様です「今日の宴会」${r.md}（${r.place}）`,
  `${r.people ? 'みんなで見つけました' : 'だまされました'}・${r.days}`,
  `わたしの票 ${r.votes.map((t) => (t ? '○' : '×')).join('') || 'なし'}${r.peak ? `　いちばんうたがわれたとき ${r.peak}%` : ''}`,
  r.streak >= 2 ? `${r.streak}日続けています` : '同じ7人です。あなたなら、だれに入れますか',
].join('\n');
/** 絵にする（1280×800）。line: 7人がならんだ絵、own: 自分へのうたがいの動き（0〜100） */
export function cardOf(r, line, own, colors) {
  const t = (x, y, s, size, f, more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${f}" font-family="'Hiragino Sans','Noto Sans JP',sans-serif" ${more}>${s}</text>`;
  const X = (k) => 700 + (k / Math.max(1, own.length - 1)) * 500;
  const Y = (v) => 740 - v * 1.5;
  const marks = r.votes.map((hit, k) => `<circle cx="${110 + k * 104}" cy="690" r="42" fill="${hit ? '#ffe500' : '#ffffff'}"/>${hit ? `<circle cx="${110 + k * 104}" cy="690" r="20" fill="none" stroke="#22161f" stroke-width="9"/>` : `<path d="M${93 + k * 104} 673l34 34m0-34l-34 34" stroke="#22161f" stroke-width="9" stroke-linecap="round"/>`}`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><rect width="1280" height="800" fill="${colors[0]}"/>${line.replace('<svg', '<svg x="0" y="0" width="1280" height="450"')}` +
    `<rect y="450" width="1280" height="350" fill="${colors[0]}"/>${t(64, 548, r.people ? '見つけた' : 'だまされた', 76, '#ffffff')}${t(68, 606, `${r.place}・${r.days}`, 30, '#ffffff')}` +
    `${r.votes.length ? marks : t(68, 700, '票は、入れていません', 28, '#ffffff')}${r.votes.length ? t(68, 772, 'わたしの票（○は、当たり）', 24, '#ffffff') : ''}` +
    `<rect x="670" y="520" width="560" height="236" rx="24" fill="${colors[1]}"/>${t(700, 566, `わたしへのうたがい　最高${r.peak}%`, 28, '#ffffff')}` +
    (own.length > 1 ? `<path d="${own.map((v, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(v).toFixed(1)}`).join('')}" fill="none" stroke="#ffe500" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` : '') + '</svg>';
}
