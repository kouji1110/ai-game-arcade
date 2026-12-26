/** 番組表 as HTML (bangumi.ts says what is on). Apart from it, because the home page reads the programme and shows none of this. */
import { MARKS, clock, nextOf, nowIn, onAir, type Guide, type Mark, type Show } from './bangumi';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const markOf = (m?: Mark) => (m ? `<abbr class="bg-mark" title="${MARKS[m]}">${m}</abbr>` : '');
/** 24:00 stands for the end of the day, and what goes on after it ends 「あす」. */
const endOf = (till: number) => (till <= 1440 ? `${clock(till)}まで` : 'あすまで');

/** The words of one entry: its marks, its title and what follows the ▽. */
export const wordsOf = (s: Show, again = false): string =>
  again && s.again
    ? `<span class="bg-title">${markOf('再')}${esc(s.again)}</span>`
    : `<span class="bg-title">${markOf(s.mark)}${esc(s.title)}</span>${s.note ? `<span class="bg-note">▽${esc(s.note)}</span>` : ''}`;
/** One line of the table: the minute, then the words. What comes round every hour is told in full only once (`said`). */
export function lineHtml(s: Show, said: Set<string>, now?: number, time = String(s.min % 60).padStart(2, '0')): string {
  // The one on the air: begun, and still going.
  const on = now !== undefined && s.min <= now && now < s.min + s.len && s.len <= 60;
  const over = now !== undefined && s.min + s.len <= now;
  const again = !!s.again && said.has(s.title);
  said.add(s.title);
  const inner = `<time class="num${time.length > 2 ? ' is-long' : ''}">${time}</time><span class="bg-words">${wordsOf(s, again)}</span>`;
  const cls = `bg-show${s.pick && !again ? ' is-pick' : ''}${on ? ' is-on' : ''}${over ? ' is-over' : ''}`;
  return s.href ? `<a class="${cls}" href="${esc(s.href)}">${inner}</a>` : `<span class="${cls}">${inner}</span>`;
}

const whenHtml = (s: Show, now?: number) =>
  now !== undefined && s.min <= now
    ? `<b>いま</b><span>${endOf(s.min + s.len)}</span>`
    : s.len === 1440
      ? '<b class="num">0:00</b><span>から1日</span>'
      : `<b class="num">${clock(s.min)}</b><span>${s.hourly && s.len === 2 ? '毎時48分' : s.len >= 420 ? 'から' : `${s.len}分`}</span>`;
const icsHtml = (s: Show, i: number, now?: number) =>
  now !== undefined && s.min <= now ? '' : `<button type="button" class="bg-ics" data-ics="${i}" aria-label="「${esc(s.title)}」をカレンダーに入れる">カレンダーに入れる</button>`;

/** What the day has to look forward to, a row each. The place in the list names each one for its calendar button. */
export function picksHtml(picks: readonly Show[], now?: number, top?: Show): string {
  return picks
    .map((s, i) => {
      if (s === top) return '';
      const name = s.href ? `<a href="${esc(s.href)}">${esc(s.title)}</a>` : esc(s.title);
      return `<li class="bg-pick"><p class="bg-when">${whenHtml(s, now)}</p><div class="bg-words"><h3>${markOf(s.mark)}${name}</h3>${s.note ? `<p class="bg-note">▽${esc(s.note)}</p>` : ''}</div>${icsHtml(s, i, now)}</li>`;
    })
    .join('');
}
/** The programme of the day, beside its photograph (its title is set upright by the page). */
export function topHtml(s: Show, i: number, now?: number): string {
  return `<p class="bg-when">${whenHtml(s, now)}</p>${s.note ? `<p class="bg-note">${markOf(s.mark)}▽${esc(s.note)}</p>` : ''}${icsHtml(s, i, now)}`;
}

/** Now, and what comes after it (a small screen shows the first four). */
export function airHtml(ms: number, guide: Guide): string {
  const { title, corner } = onAir(ms);
  const next = nextOf(ms, guide, 8)
    .map(({ show: s, wait, again }) => {
      const words = `<time class="num">${clock(s.min)}</time><span class="bg-words">${wordsOf(s, again)}</span><small>あと${wait < 60 ? `${wait}分` : `${Math.round(wait / 60)}時間`}</small>`;
      return `<li>${s.href ? `<a href="${esc(s.href)}">${words}</a>` : `<span>${words}</span>`}</li>`;
    })
    .join('');
  return `<a class="bg-now" href="${esc(guide.base)}radio/"><b>いま</b><time class="num">${clock(nowIn(ms).min)}</time><span class="bg-words"><small>ラジオ${title === corner ? '' : `「${esc(corner)}」`}</small><strong>${esc(title)}</strong></span></a><h2 id="bg-next">つぎ</h2><ol aria-labelledby="bg-next">${next}</ol>`;
}

/** The day by the hour, one under the other. `now` (minutes) marks what is on; hours before it are left out unless `all`. `most`: no more hours than these. */
export function hoursHtml(shows: readonly Show[], now?: number, all = false, most = 24): string {
  const first = now === undefined || all ? 0 : Math.floor(now / 60);
  let html = '';
  const said = new Set<string>();
  for (let h = first; h < Math.min(24, first + most); h++) {
    const list = shows.filter((s) => Math.floor(s.min / 60) === h);
    html += `<li class="bg-hour${now !== undefined && Math.floor(now / 60) === h ? ' is-now' : ''}"><h3 class="num">${h}<small>時</small></h3><ul>${list.map((s) => `<li>${lineHtml(s, said, now)}</li>`).join('')}</ul></li>`;
  }
  return html;
}
