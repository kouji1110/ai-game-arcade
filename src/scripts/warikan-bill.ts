/**
 * 「もめない割り勘」の席（HTML の文字列）。ページを組むとき（見本）と、入力のたびに使う。
 * 1人に、座布団（押すと、名前と多め・少なめが開く）、払うお金（押すと、お盆へ行く）、飲みもの（お酒とお茶）が1つずつ。
 */
import { esc } from '../lib/html';
import { displayName, yen, type Line, type Person } from '../lib/warikan';

/** 画面の1人。ghost は見本の名前（名前の欄は空のまま、うすい字で出る）。paid は、もう受けとった金額。 */
export interface Row extends Person {
  id: number;
  ghost: string;
  paid: number;
  /** お酒や多め・少なめを、自分で直した（見本の人のままではない）。 */
  own?: boolean;
}

export const nameOf = (r: Row, i: number): string => displayName(r.name || r.ghost, i);

/** 受けとった金額が、いまの金額と同じか。あとから金額が変わった人は、まだ終わっていない。 */
export const settled = (r: Row, line: Line | undefined): boolean => !!line && r.paid > 0 && r.paid === line.amount;

/** 金額の下の小さな字: ふつうとちがうところだけ（お酒は、となりの飲みもので分かる）。 */
export function marksOf(row: Row, line: Line | undefined, organizer: boolean): string {
  const out: string[] = [];
  if (organizer) out.push('幹事');
  if (row.share === 'more') out.push('多め');
  if (row.share === 'less') out.push('少なめ');
  if (line && line.extra > 0) out.push(`端数\u00a0${yen(line.extra)}`);
  if (line && row.paid > 0 && row.paid !== line.amount) out.push(`前に${yen(row.paid)}受けとった`);
  return out.join('・\u200b'); // 折るなら、点のうしろで
}

const COINS = [10000, 5000, 1000, 500, 100, 50, 10, 5, 1] as const;

/** いちばん少ない枚数の、お札と硬貨。 */
export function cash(amount: number): number[] {
  const out: number[] = [];
  let rest = amount;
  for (const v of COINS) {
    for (let k = Math.floor(rest / v); k > 0 && out.length < 40; k--) out.push(v);
    rest %= v;
  }
  return out;
}

const NOTE: Record<number, string> = { 10000: '#c9a77c', 5000: '#a58bb8', 1000: '#8db4c4' };
const COIN: Record<number, [string, number]> = { 500: ['#e3c766', 7], 100: ['#dfe3e6', 6], 50: ['#dfe3e6', 5.5], 10: ['#b9693a', 6], 5: ['#d9b13b', 5.5], 1: ['#eef0f1', 5] };

/** お札は下に少しずつずらして重ね、硬貨は手前に並べる。本物のお札には似せない（数字だけの色紙）。 */
export function cashArt(amount: number): string {
  const all = cash(amount);
  const notes = all.filter((v) => v >= 1000).slice(-6);
  const coins = all.filter((v) => v < 1000);
  let out = '';
  notes.forEach((v, i) => {
    const x = 4 + i * 2.6;
    const y = 2 + i * 3;
    out += `<g transform="translate(${x} ${y})"><rect width="40" height="19" rx="1.5" fill="${NOTE[v]}" stroke="#20242a" stroke-width="1.4"/><text x="20" y="13.6" text-anchor="middle" font-size="11" font-weight="800" fill="#20242a">${v}</text></g>`;
  });
  coins.forEach((v, i) => {
    const [color, r] = COIN[v]!;
    const row = Math.floor(i / 8);
    const step = Math.min(8, 44 / Math.min(8, coins.length));
    out += `<circle cx="${9 + (i % 8) * step}" cy="${(notes.length ? 35 : 24) + row * 4}" r="${r}" fill="${color}" stroke="#20242a" stroke-width="1.2"/>`;
    if (v === 50 || v === 5) out += `<circle cx="${9 + (i % 8) * step}" cy="${(notes.length ? 35 : 24) + row * 4}" r="1.6" fill="#20242a"/>`;
  });
  return `<svg viewBox="0 0 62 44" aria-hidden="true">${out}</svg>`;
}

const CUPS = `<svg viewBox="0 0 34 34" aria-hidden="true"><g class="wk-beer"><path d="M24 13h5q3 0 3 3v6q0 3-3 3h-5" fill="none" stroke="#20242a" stroke-width="2.6"/><rect x="6" y="9" width="19" height="23" rx="3" fill="#f3b21b" stroke="#20242a" stroke-width="2"/><path d="M12 17v10M19 17v10" stroke="#c98a08" stroke-width="2.4" stroke-linecap="round"/><path d="M4 11q-1-5 5-5 2-4 7-3 5-1 6 3 6 0 5 5-2 3-6 1-3 3-6 0-3 3-6 0-3 2-5-1z" fill="#fffdf6" stroke="#20242a" stroke-width="1.8"/></g><g class="wk-tea"><path d="M7 10h20l-2 21q0 1-2 1H11q-2 0-2-1z" fill="#dff0e4" stroke="#20242a" stroke-width="2"/><path d="M8.7 16h16.6l-1.4 14H10.1z" fill="#9a7a35"/></g></svg>`;

export function seatHtml(row: Row, i: number, o: { line?: Line; organizer: boolean; open: boolean }): string {
  const name = esc(nameOf(row, i));
  const { line } = o;
  const got = settled(row, line);
  const what = line ? yen(line.amount) : '—';
  return `<li class="wk-seat${got ? ' is-paid' : ''}" data-id="${row.id}" style="--c:var(--c${i % 5})">
<button type="button" class="wk-who" data-open aria-expanded="${o.open}" aria-controls="wk-edit" aria-label="${name}の名前や多め・少なめを直す"><b data-name>${name}</b><i aria-hidden="true">直す</i></button>
<div class="wk-place">
<p class="wk-pay"><output class="wk-amount" data-amount>${what}</output><small data-marks>${marksOf(row, line, o.organizer)}</small></p>
<button type="button" class="wk-cash" data-pay aria-pressed="${got}" aria-label="${name}の${what}を受けとった"${line ? '' : ' disabled'}><span data-cash>${line ? cashArt(line.amount) : ''}</span><small>済み</small></button>
<label class="wk-cup"><input type="checkbox" data-drank aria-label="${name}はお酒を飲んだ"${row.drank ? ' checked' : ''}>${CUPS}<small class="wk-beer">お酒</small><small class="wk-tea">お茶</small></label>
</div>
</li>`;
}
