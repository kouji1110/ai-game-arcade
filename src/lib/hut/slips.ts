/** The promises of 運営の小屋: one slip each, on the wall and beside the lines of 約束帳. */
import { C, fill, luck, poly, roomFor, sheet, turn, type Point } from './cut';
import { RESULTS, type PromiseResult } from '../promises';

export const WALL = { w: 420, h: 250 } as const;
/** The place of every settled promise on the wall, oldest first. */
export function pinSlips(count: number) {
  const [w, h] = [WALL.w, WALL.h - 62];
  const cap = roomFor(count, [320, 480, 720, 1080, 1600], 0);
  const cols = Math.ceil(Math.sqrt((cap * w * 1.2) / h));
  const [cw, ch] = [w / cols, h / Math.ceil(cap / cols)];
  return { cw, ch, at: (i: number): Point => [(i % cols) * cw, Math.floor(i / cols) * ch] };
}

/** Kept: straight on the wall, with a seal. Late: it has slipped and hangs by a corner. Broken: torn off, only the top is left. */
export function drawSlips(results: readonly PromiseResult[], open: number): string {
  const { cw, ch, at } = pinSlips(results.length);
  const [w, h] = [cw * 0.74, ch * 0.78];
  const d = { kept: '', seal: '', late: '', torn: '' };
  results.forEach((r, i) => {
    const [x, y] = at(i);
    const rnd = luck(i + 11);
    if (r === '守った') {
      d.kept += sheet(x + cw * 0.13, y + ch * 0.1, w, h, cw * 0.035, rnd);
      d.seal += `M${(x + cw * 0.5).toFixed(1)} ${(y + ch * 0.6).toFixed(1)}h.01`;
    } else if (r === 'ずれた') {
      const box: Point[] = [[x + cw * 0.13, y + ch * 0.1], [x + cw * 0.13 + w, y + ch * 0.1], [x + cw * 0.13 + w, y + ch * 0.1 + h], [x + cw * 0.13, y + ch * 0.1 + h]];
      d.late += poly(turn(box, x + cw * 0.2, y + ch * 0.12, 24 + rnd() * 14));
    } else {
      const [l, t] = [x + cw * 0.13, y + ch * 0.1];
      d.torn += poly([[l, t], [l + w, t], [l + w, t + h * (0.3 + rnd() * 0.2)], [l + w * 0.7, t + h * 0.62], [l + w * 0.5, t + h * 0.36], [l + w * 0.26, t + h * 0.66], [l, t + h * 0.42]]);
    }
  });
  // Still open: on a string along the bottom, moving in the draught.
  const step = Math.min(WALL.w / Math.max(open, 1), 46);
  const hang = Array.from({ length: open }, (_, i) => {
    const x = (i + 0.5) * step;
    const y = 205 + Math.sin((x / WALL.w) * Math.PI) * 9;
    const rnd = luck(i + 90);
    const wide = Math.min(step * 0.7, 26);
    return `<g class="hut-loose" style="--d:${(rnd() * -4).toFixed(1)}s">${fill(sheet(x - wide / 2, y - 2, wide, 34, 1, rnd), C.cream)}${fill(sheet(x - 2, y - 6, 4, 10), C.red)}</g>`;
  }).join('');
  return fill(d.kept, C.cream) + `<path d="${d.seal}" stroke="${C.red}" stroke-width="${(cw * 0.26).toFixed(1)}" stroke-linecap="round"/>`
    + fill(d.late, C.clay) + fill(d.torn, C.blue)
    + `<path d="M0 203Q${WALL.w / 2} 221 ${WALL.w} 203" fill="none" stroke="${C.sand}" stroke-width="2"/>${hang}`;
}

/** One slip as it hangs on the wall, 24×32, for the lines of 約束帳. Without a result it is an open one. */
const SLIP_IDS = { 守った: 'slip-kept', ずれた: 'slip-late', 破った: 'slip-torn' } as const;
export const slipId = (result: PromiseResult | null) => (result ? SLIP_IDS[result] : 'slip-open');
/** The four of them, once a page (PledgeCard and PledgeRow only point at them). */
export const slipDefs = () => ([...RESULTS, null] as const).map((r) => `<g id="${slipId(r)}">${drawSlip(r)}</g>`).join('');
function drawSlip(result: PromiseResult | null): string {
  if (result === '守った') return `<path d="M3 3 21 2 22 29 3 30z" fill="${C.cream}" stroke="#c9b48a"/><circle cx="12.5" cy="19" r="4.4" fill="${C.red}"/>`;
  if (result === 'ずれた') return `<path d="${poly(turn([[3, 3], [21, 3], [21, 29], [3, 29]], 5, 4, 20))}" fill="${C.clay}"/><circle cx="5" cy="4" r="2" fill="${C.ink}"/>`;
  if (result === '破った') return `<path d="M3 2 22 3 21 13 17 21 13 13 9 22 3 15z" fill="${C.blue}"/>`;
  return `<path d="M3 5 21 4 22 29 4 30z" fill="${C.cream}" stroke="#c9b48a"/><path d="M10 1h5v8h-5z" fill="${C.red}"/>`;
}
