import { CHANNELS, clock, type Channel, type Show } from './bangumi';
import { lineHtml, wordsOf } from './bangumi-html';

/**
 * 番組表 on a wide screen, as the television page of a newspaper: the hours down the side, a column for each channel.
 * What goes on for six hours and more runs down the page as one upright strip, the way papers print a marathon;
 * the others are cells, from where they begin down to the next one in the same column. Where a column has nothing, the
 * ground of the masthead shows.
 */
const LONG = 360;
/** A strip needs this many hours of page to be read. */
const TALL = 6;
/** From this many hours on, a cell is set in large type. */
const DEEP = 3;
export interface Box {
  /** From which hour, and for how many. */
  row: number;
  span: number;
  shows: Show[];
  strip: boolean;
}
export interface Lane {
  ch: Channel;
  boxes: Box[];
}

/** The columns of a day from hour `first` on. */
export function lanesOf(shows: readonly Show[], first = 0): Lane[] {
  const lanes: Lane[] = [];
  for (const ch of Object.keys(CHANNELS) as Channel[]) {
    const cells: Box[] = [];
    const strips: Lane[] = [];
    for (const s of shows) {
      const till = Math.min(24, s.len < 60 ? Math.floor(s.min / 60) + 1 : Math.round((s.min + s.len) / 60));
      const row = Math.max(first, Math.floor(s.min / 60));
      if (s.ch !== ch || till <= first) continue;
      const box = { row, span: Math.max(1, till - row), shows: [s], strip: s.len >= LONG && till - row >= TALL };
      if (s.len >= LONG) {
        // The next strip that is free takes it.
        const free = strips.find((l) => l.boxes.every((b) => b.row + b.span <= row || row + box.span <= b.row));
        if (free) free.boxes.push(box);
        else strips.push({ ch, boxes: [box] });
        continue;
      }
      const last = cells.at(-1);
      if (last?.row === row) last.shows.push(s);
      else {
        if (last) last.span = row - last.row;
        cells.push({ ...box, span: 24 - row });
      }
    }
    lanes.push(...strips, ...(cells.length ? [{ ch, boxes: cells }] : []));
  }
  return lanes;
}

const WIDTH: Record<Channel, string> = { radio: 'minmax(0, 2.7fr)', read: 'minmax(10.2rem, 1fr)', play: 'minmax(8.5rem, 1fr)', ai: 'minmax(8.5rem, 1fr)', sky: 'minmax(8.5rem, 0.8fr)' };

/** Hour after hour in the order of the page, each part put into its place: a reader of screens hears the day in order. */
export function gridHtml(shows: readonly Show[], first = 0, now?: number): string {
  const lanes = lanesOf(shows, first);
  const said = new Set<string>();
  const col = (i: number) => i + 2;
  const row = (h: number) => h - first + 2;
  const names = (Object.entries(CHANNELS) as [Channel, string][])
    .map(([ch, name], n) => {
      const from = lanes.findIndex((l) => l.ch === ch);
      const wide = lanes.filter((l) => l.ch === ch).length;
      return wide ? `<p class="bg-chan" style="grid-area:1/${col(from)}/2/${col(from + wide)}"><b class="num">${n + 1}</b>${name}</p>` : '';
    })
    .join('');
  // The rule of every column, all the way down, and the ground where nothing is on.
  let html = lanes
    .map((lane, i) => {
      const gaps: string[] = [];
      let from = first;
      for (const b of [...lane.boxes, { row: 24, span: 0 }]) {
        if (b.row > from) gaps.push(`<i class="bg-ground" style="grid-area:${row(from)}/${col(i)}/${row(b.row)}"></i>`);
        from = b.row + b.span;
      }
      return `<i class="bg-line${i > 0 && lanes[i - 1].ch === lane.ch ? '' : ' is-first'}" style="grid-area:2/${col(i)}/-1"></i>${gaps.join('')}`;
    })
    .join('');
  for (let h = first; h < 24; h++) {
    html += `<h3 class="bg-h num${now !== undefined && Math.floor(now / 60) === h ? ' is-now' : ''}" style="grid-row:${row(h)}">${h}<small>時</small></h3>`;
    for (const [i, lane] of lanes.entries())
      for (const box of lane.boxes.filter((b) => b.row === h)) {
        const at = `grid-area:${row(h)}/${col(i)}/span ${box.span}`;
        const [s] = box.shows;
        if (box.strip) {
          said.add(s.title);
          const words = `<span><time class="num">${s.min ? clock(s.min) : ''}</time>${wordsOf(s)}</span>`;
          html += `<${s.href ? `a href="${s.href}"` : 'div'} class="bg-strip" style="${at};--span:${box.span}">${words}</${s.href ? 'a' : 'div'}>`;
          continue;
        }
        const lines = box.shows.map((x) => lineHtml(x, said, now, x.min < h * 60 ? clock(x.min) : undefined));
        html += `<div class="bg-cell${lane.ch !== 'radio' && box.span / box.shows.length >= DEEP ? ' is-deep' : ''}" style="${at}${lane.ch === 'radio' ? `;--lines:${Math.ceil(lines.length / 2)}` : ''}">${lines.join('')}</div>`;
      }
  }
  const tracks = lanes.map((l) => (l.boxes.some((b) => !b.strip) ? WIDTH[l.ch] : 'auto')).join(' ');
  return `<div class="bg-grid" style="--tracks:${tracks};--rows:${24 - first}">${names}${html}</div>`;
}
