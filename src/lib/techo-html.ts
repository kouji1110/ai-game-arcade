/** A day of 「とくになし、2冊め」 as HTML, for the build and for the page (src/lib/techo.ts has the days). */
import { farOut } from './ketsuatsu';
import { jstDay, writtenBy, type Hand, type Line, type TechoDay } from './techo';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const x = (who: 'he' | 'she', at: number): number => +(who === 'he' ? 50 - at * 46 : 50 + at * 46).toFixed(2);
const PEOPLE = [['he', '夫'], ['she', '妻']] as const;
const press = (l: Line): string => (l.upper ? `<span class="kt-press"><b>${l.upper}</b><small>/${l.lower}</small></span>` : '');

const clinic = (l: Line, extra = ''): string => `<div class="kt-clinic"><p>${esc(l.words)}${extra}</p><p class="kt-stamp">みどり医院</p></div>`;

/** One day as HTML. `next` is the day after it, when that has been begun; `today`: whoever has not written yet is said to be missing. */
export function dayHtml(d: TechoDay, next: TechoDay | undefined, opts: { today?: boolean; mine?: string; reader?: boolean } = {}): string {
  const of = (day: TechoDay | undefined, who: Hand) => day?.lines.find((l) => l.hand === who);
  const opening = d.lines[0]?.hand === 'clinic' ? d.lines[0] : undefined;
  const slips = d.lines.filter((l) => l !== opening && l.hand !== 'he' && l.hand !== 'she').map((l) =>
    l.hand === 'clinic'
      ? clinic(l, opts.reader ? '数字のない、黒い字の方はどなたですか。' : '')
      : `<div class="kt-slip kt-${l.hand === 'call' ? 'call' : l.name === 'りく' ? 'riku' : 'michiko'}"><p class="kt-num"><span class="kt-who-else">${esc(l.name ?? '')}${l.hand === 'call' ? 'の電話' : ''}</span>${press(l)}<span class="kt-at">${l.time}</span></p><p class="kt-words">${esc(l.words)}</p></div>`);
  if (opts.mine) slips.push(`<div class="kt-slip kt-you"><p class="kt-num"><span class="kt-who-else">あなた</span></p><p class="kt-words">${esc(opts.mine)}</p></div>`);
  const sides = PEOPLE.map(([who, name]) => {
    const l = of(d, who);
    const date = who === 'he' ? `<span class="kt-date">${d.day}<i>${d.week}</i></span>` : '';
    return `<div class="kt-side kt-${who}"><p class="kt-num">${date}<span class="kt-sr">${name}</span>${l ? `${press(l)}<span class="kt-at">${l.time}</span>` : ''}</p>${l ? `<p class="kt-words">${esc(l.words)}</p>` : opts.today ? '<p class="kt-yet">まだ はかっていません</p>' : ''}</div>`;
  }).join('');
  const lines = PEOPLE.map(([who]) => {
    const [a, b] = [of(d, who), of(next, who)];
    return a?.upper && b?.upper ? `<line class="kt-l-${who}" x1="${x(who, farOut(a.upper))}" x2="${x(who, farOut(b.upper))}" y1="0" y2="100" vector-effect="non-scaling-stroke"/>` : '';
  }).join('');
  const dots = PEOPLE.map(([who]) => {
    const l = of(d, who);
    return l?.upper ? `<i class="kt-dot kt-l-${who}" style="left:${x(who, farOut(l.upper))}%"></i>` : '';
  }).join('');
  return `${opening ? clinic(opening) : ''}<div class="kt-day${opts.today ? ' is-today' : ''}" data-kt-day="${d.key}" id="d-${d.key}">${sides}<div class="kt-strip" style="grid-row:1 / span ${slips.length + 1}" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${dots}</div>${slips.join('')}</div>`;
}

/** The notebook as far as it is written, and two empty days under it. */
export function techoHtml(days: readonly TechoDay[], now: number, mine: Readonly<Record<string, string>> = {}): string {
  const out = writtenBy(days, now);
  const today = jstDay(now);
  const reader = Object.keys(mine).length > 0;
  const blank = days.slice(out.length, out.length + 2);
  let month = 0;
  const head = (d: TechoDay) => (d.month === month ? '' : ((month = d.month), `<h2>${d.month}月</h2><p class="kt-heads" aria-hidden="true"><span class="kt-he">夫</span><span></span><span class="kt-she">妻</span></p>`));
  return (
    out.map((d, i) => head(d) + dayHtml(d, out[i + 1], { today: d.key === today, mine: mine[d.key], reader })).join('') +
    blank.map((d) => `${head(d)}<div class="kt-day is-blank"><div class="kt-side kt-he"><p class="kt-num"><span class="kt-date">${d.day}<i>${d.week}</i></span></p></div></div>`).join('')
  );
}
