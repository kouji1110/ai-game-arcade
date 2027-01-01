/** A day on the white board as HTML, for the build and for the page (src/lib/board.ts has the days). */
import { PEN_NAMES, countOf, type BoardDay, type BoardLine } from './board';
import { jstDay, writtenBy } from './techo';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** From the 11th on the old man draws a ring around his number, since somebody has changed one. */
const RING = '2027-02-11';

/** Who signs stays together at the end of a line. */
const SIGN = /(?:管理人 )?土屋$|\d{3}(?:の[夫妻])?$/;

function lineHtml(l: BoardLine, key: string): string {
  const count = l.pen === 'black' ? countOf(l.words) : undefined;
  const words = count
    ? `${count.before ? `<span class="bd-say">${esc(count.before)}</span>` : ''}<span class="bd-count">${esc(count.label)} <b${key >= RING ? ' class="is-ringed"' : ''}>${count.n}</b></span>${count.after ? `<span class="bd-say">${esc(count.after)}</span>` : ''}`
    : esc(l.words).replace(SIGN, '<span class="bd-sign">$&</span>');
  return `<li class="bd-l is-${l.pen}"><span class="bd-t">${l.time}<span class="bd-sr"> ${PEN_NAMES[l.pen]}</span></span><p>${words}</p></li>`;
}

/** The board as far as it is written. A day without a word yet is not shown. */
export function boardHtml(days: readonly BoardDay[], now: number): string {
  const today = jstDay(now);
  return writtenBy(days, now)
    .filter((d) => d.lines.length)
    .map((d) => `<section class="bd-day${d.key === today ? ' is-today' : ''}" id="d-${d.key}"><h2>${d.month}月${d.day}日<i>${d.week}</i></h2><ul>${d.lines.map((l) => lineHtml(l, d.key)).join('')}</ul></section>`)
    .join('');
}
