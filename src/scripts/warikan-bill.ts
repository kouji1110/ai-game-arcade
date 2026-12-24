/**
 * 「もめない割り勘」の伝票の、ひとり分の行（HTML の文字列）。ページを組むとき（見本）と、入力のたびに使う。
 * 行を押すと、名前・多め・少なめ・幹事と、その金額になったわけが開く。
 */
import { esc } from '../lib/html';
import { displayName, yen, type Line, type Person } from '../lib/warikan';

/** 画面の1行。ghost は見本の名前（名前の欄は空のまま、うすい字で出る）。 */
export interface Row extends Person {
  id: number;
  ghost: string;
}

export const nameOf = (r: Row, i: number): string => displayName(r.name || r.ghost, i);

/** 名前の下の小さな字: ふつうとちがうところだけ（お酒は、となりのしるしで分かる）。 */
export function marksOf(row: Row, line: Line | undefined, organizer: boolean): string {
  const out: string[] = [];
  if (organizer) out.push('幹事');
  if (row.share === 'more') out.push('多め');
  if (row.share === 'less') out.push('少なめ');
  if (line && line.extra > 0) out.push(`端数\u00a0${yen(line.extra)}`);
  return out.join('・\u200b'); // 折るなら、点のうしろで
}

const SHARES = [
  ['more', '多め'],
  ['normal', 'ふつう'],
  ['less', '少なめ'],
] as const;

export function rowHtml(row: Row, i: number, o: { line?: Line; organizer: boolean; open: boolean; alone: boolean }): string {
  const name = esc(nameOf(row, i));
  const { id } = row;
  return `<li class="wk-row" data-id="${id}">
<div class="wk-line">
<button type="button" class="wk-who" data-open aria-expanded="${o.open}" aria-controls="wk-edit-${id}"><b data-name>${name}</b><small data-marks>${marksOf(row, o.line, o.organizer)}</small></button>
<label class="wk-chip"><input type="checkbox" data-f="drank" aria-label="${name}はお酒を飲んだ"${row.drank ? ' checked' : ''}><span>お酒</span></label>
<output class="wk-amount" data-amount>${o.line ? yen(o.line.amount) : '—'}</output>
</div>
<div class="wk-edit" id="wk-edit-${id}"${o.open ? '' : ' hidden'}>
<p class="wk-reason" data-reason>${o.line ? esc(o.line.reason) : ''}</p>
<input type="text" maxlength="20" data-f="name" autocomplete="off" enterkeyhint="done" aria-label="${i + 1}人目の名前" placeholder="${name}" value="${esc(row.name)}">
<div class="wk-seg" role="group" aria-label="出す量">${SHARES.map(([v, label]) => `<label class="wk-chip"><input type="radio" name="wk-s-${id}" value="${v}" data-f="share"${row.share === v ? ' checked' : ''}><span>${label}</span></label>`).join('')}</div>
<div class="wk-more"><label class="wk-chip"><input type="checkbox" data-f="org"${o.organizer ? ' checked' : ''}><span>幹事（端数を持つ）</span></label><button type="button" class="tool-pick tool-pick-quiet" data-remove${o.alone ? ' disabled' : ''}>この人を消す</button></div>
</div>
</li>`;
}
