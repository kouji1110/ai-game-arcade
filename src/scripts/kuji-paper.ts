import { type Rung, way } from '../lib/kuji-amida';

/**
 * The sheet of 「ずるができないくじ引き」: names at the top, one line each, numbers at the foot, and a folded-up flap over
 * the middle that hangs shut on one padlock a person. The rungs are drawn only once every lock is open, because before
 * that nobody has them. Drawn in real pixels, so that letters keep their size on every window.
 */
export type LockState = 'none' | 'shut' | 'open' | 'wrong';
export interface Seat {
  name: string;
  code?: string;
  state: LockState;
}
export interface Paper {
  w: number;
  h: number;
  seats: readonly Seat[];
  /** Only when it has been drawn. */
  rungs?: readonly Rung[];
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const f = (n: number) => String(Math.round(n * 10) / 10);

export function measure({ w, h, seats }: Pick<Paper, 'w' | 'h' | 'seats'>) {
  const n = Math.max(1, seats.length);
  const step = Math.min((w - 24) / n, 236);
  const left = w / 2 - (step * (n - 1)) / 2;
  /** Narrow columns: names stand upright, one letter under the other. */
  const upright = step < 66;
  const longest = Math.max(1, ...seats.map((s) => [...s.name].length));
  const head = upright ? 12 + Math.min(longest, 5) * 16 : 34;
  return { n, step, x: (c: number) => left + step * c, upright, top: head + 6, foot: h - 44 };
}
export type Measure = ReturnType<typeof measure>;

/** Corners of a way in pixels. */
export const wayPoints = (m: Measure, rungs: readonly Rung[], start: number): [number, number][] =>
  way(rungs, start).map(([c, y]) => [m.x(c), m.top + (m.foot - m.top) * (0.05 + y * 0.9) + (y === 0 ? -(m.foot - m.top) * 0.05 : y === 1 ? (m.foot - m.top) * 0.05 : 0)]);

function nameArt(seat: Seat, x: number, m: Measure): string {
  const letters = [...seat.name];
  if (m.upright) {
    const cut = letters.length > 5 ? [...letters.slice(0, 4), '︙'] : letters;
    return `<text class="kj-name" font-size="15" text-anchor="middle">${cut.map((c, i) => `<tspan x="${f(x)}" y="${18 + i * 16}">${esc(c === 'ー' ? '｜' : c)}</tspan>`).join('')}</text>`;
  }
  const room = Math.floor((m.step - 10) / 17);
  const cut = letters.length > room ? [...letters.slice(0, Math.max(1, room - 1)), '…'] : letters;
  return `<text class="kj-name" x="${f(x)}" y="25" font-size="17" text-anchor="middle">${esc(cut.join(''))}</text>`;
}

/** `room`: from the edge of the flap to its foot. On a low sheet the locks get smaller, never cut; on a wide one they fill it. */
function lockArt(seat: Seat, x: number, top: number, room: number, m: Measure): string {
  const s = Math.min(2, (m.step - 6) / 74, Math.max(0.4, (room - 68) / 88));
  const y = top + 14 + 36 * s + Math.max(0, (room - 68 - 88 * s) * 0.4);
  const word = { none: 'まだ', shut: seat.code ? '鍵まち' : '', open: 'あいた', wrong: '合わない' }[seat.state];
  const code = !seat.code || m.upright ? '' : m.step < 92
    ? seat.code.split('-').map((c, i) => `<text class="kj-code" y="${56 * s + 16 + i * 15}">${c}</text>`).join('')
    : `<text class="kj-code" y="${f(56 * s + 17)}">${seat.code}</text>`;
  const low = 56 * s + (code ? (m.step < 92 ? 47 : 33) : 17);
  return `<g class="kj-lock is-${seat.state}" transform="translate(${f(x)} ${f(y)})"><g transform="scale(${s.toFixed(3)})">
    <path class="kj-shackle" d="M-19 4V-16a19 19 0 0 1 38 0V4"/><rect class="kj-body" x="-33" y="0" width="66" height="52" rx="11"/>
    <path class="kj-hole" d="M0 13a8 8 0 0 1 4.6 14.600l3.200 13.400h-15.600l3.200-13.400A8 8 0 0 1 0 13z"/></g>${code}
    ${word && m.step >= 40 ? `<text class="kj-word" y="${f(low)}">${word}</text>` : ''}</g>`;
}

export function paperSvg(p: Paper): string {
  const m = measure(p);
  const { seats, rungs, w, h } = p;
  const thick = m.step < 40 ? 5 : 8;
  const y = (v: number) => m.top + (m.foot - m.top) * (0.05 + v * 0.9);
  const lines = seats.map((_, c) => `<path d="M${f(m.x(c))} ${f(m.top)}V${f(m.foot)}"/>`).join('');
  const across = (rungs ?? []).map((r) => `<path d="M${f(m.x(r.at))} ${f(y(r.y))}H${f(m.x(r.at + 1))}"/>`).join('');
  const flapTop = m.top + 22;
  const flap = m.foot + 44 - flapTop;
  const label = seats.map((s) => `${s.name}: ${{ none: 'まだ', shut: '南京錠がかかっている', open: '南京錠があいた', wrong: '鍵が合わない' }[s.state]}`).join('、');
  return `<svg class="kj-svg${rungs ? ' is-open' : ''}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="あみだくじ。${esc(label)}">
    <g class="kj-lines" stroke-width="${thick}">${lines}${across}</g>
    ${seats.map((s, c) => nameArt(s, m.x(c), m)).join('')}
    ${seats.map((_, c) => `<g transform="translate(${f(m.x(c))} ${f(h - 23)})"><circle class="kj-num" r="${m.step < 40 ? 13 : 19}"/><text class="kj-no" text-anchor="middle" y="${m.step < 40 ? 5 : 8}" font-size="${m.step < 40 ? 14 : 22}">${c + 1}</text></g>`).join('')}
    <path class="kj-way" data-way stroke-width="${thick + 5}" d=""/><g data-dots></g>
    <g class="kj-flap"><rect x="-4" y="${f(flapTop)}" width="${w + 8}" height="${f(flap + 8)}"/><path class="kj-fold" d="M-4 ${f(flapTop + 9)}H${w + 4}"/>
    ${seats.map((s, c) => lockArt(s, m.x(c), flapTop, flap, m)).join('')}</g>
  </svg>`;
}
