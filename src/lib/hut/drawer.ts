/** The drawer of 運営の小屋 that no longer shuts: one sheet a mistake. */
import { C, fill, luck, poly, sheet, turn } from './cut';

export const DRAWER = { w: 300, h: 250 } as const;
export interface Scrap { x: number; y: number; r: number }
/** The mound in the drawer for sheets of this size: its rows get shorter upwards, and it ends in a round top. */
function mound(count: number, r: number): Scrap[] | undefined {
  const [high, half] = [104, 116];
  const out: Scrap[] = [];
  for (let row = 0; out.length < count; row++) {
    const up = row * r * 0.98;
    if (up > high) return undefined;
    const wide = half * Math.sqrt(1 - (up / (high * 1.08)) ** 2);
    const fit = Math.max(1, Math.round((wide * 2) / (r * 1.35)));
    for (let i = 0; i < fit && out.length < count; i++) {
      const rnd = luck(out.length + 301);
      out.push({ x: 150 - wide + ((i + 0.5) / fit) * wide * 2 + (rnd() - 0.5) * r * 0.7, y: 120 - up + (rnd() - 0.5) * r * 0.5, r: r * (0.88 + rnd() * 0.3) });
    }
  }
  return out;
}
/** Every twenty-fourth has rolled out on the floor. */
const rolled = (count: number) => Math.floor(count / 24);
/** One marked sheet a mistake, as large as the drawer lets them be, from the back to the front. */
export function heap(count: number): Scrap[] {
  const floor = rolled(count);
  let r = 17;
  let pile = mound(count - floor, r);
  while (!pile) pile = mound(count - floor, (r *= 0.97));
  const out = pile.toReversed();
  for (let i = 0; i < floor; i++) {
    const rnd = luck(i + 951);
    out.push({ x: i % 3 ? 2 + rnd() * 26 : 276 + rnd() * 20, y: 242 - rnd() * 12, r });
  }
  return out;
}

export function drawDrawer(count: number): string {
  const tones = [C.cream, '#ffffff', C.sand];
  // One sheet in three papers, used again and again: the page stays small however many mistakes there are.
  const sheets = tones.map((t, i) => `<g id="slip-x${i}"><path d="M-8.6-6.8 8.6-6.1 8.3 6.8-8.6 6.8z" fill="${t}" stroke="#bda57a"/><path d="M-2.6-2.6 2.6 2.6M2.6-2.6-2.6 2.6" stroke="${C.red}" stroke-width="2"/></g>`).join('');
  const scraps = heap(count).map((s, i) => {
    const rnd = luck(i + 501);
    const deg = Math.round((rnd() - 0.5) * 110);
    return `<use href="#slip-x${Math.floor(rnd() * 3)}" transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})rotate(${deg})scale(${(s.r / 10).toFixed(2)})"/>`;
  });
  const rnd = luck(5);
  const split = count - rolled(count);
  const some = (list: string[]) => list.join('');
  return `<defs>${sheets}</defs>` + fill(sheet(34, 100, 232, 146, 2, rnd), '#22604a') + some(scraps.slice(0, split))
    + fill(sheet(18, 124, 264, 58, 3, rnd), C.green)
    // 直す前、直した後: two photographs look out of the drawer below.
    + fill(poly(turn([[84, 176], [132, 176], [132, 232], [84, 232]], 108, 204, -9)), C.cream) + fill(poly(turn([[90, 182], [126, 182], [126, 214], [90, 214]], 108, 204, -9)), C.clay)
    + fill(poly(turn([[166, 174], [214, 174], [214, 230], [166, 230]], 190, 202, 6)), C.cream) + fill(poly(turn([[172, 180], [208, 180], [208, 212], [172, 212]], 190, 202, 6)), C.yellow)
    + fill(sheet(28, 196, 244, 52, 2, rnd), C.green) + some(scraps.slice(split));
}
