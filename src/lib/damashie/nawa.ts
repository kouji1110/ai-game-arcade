/**
 * The frames on the wall of /damashie/: ropes of black and white strands on middle grey. Nothing in them is turned;
 * the strands lie aslant, and the eye takes their slant for the slant of the whole frame (James Fraser, 1908).
 */
export const NAWA = { thick: 14, step: 28, turns: 5, drop: 7, long: 19 };
const { thick, step, turns, drop, long } = NAWA;
/** The side of the square picture of one frame, corners included. */
export const NAWA_SIDE = thick * 2 + step * turns;

/** The strands along one side, from left to right, falling (`lean` 1: seems turned clockwise) or rising (-1). */
function strands(lean: 1 | -1): string {
  const y = thick / 2;
  const line = (x: number, color: string) => `<path d='M${x} ${y - (lean * drop) / 2}L${x + long} ${y + (lean * drop) / 2}' stroke='${color}'/>`;
  let out = '';
  for (let i = -1; i <= turns; i++) out += line(i * step + 2, '#fff') + line(i * step + 2 + step / 2, '#0b0b0b');
  return out;
}

/** An SVG for `border-image`, sliced at `NAWA.thick`. Each side is the first one turned by a right angle, so all four seem to turn the same way. */
export function ropeFrame(lean: 1 | -1): string {
  const s = NAWA_SIDE;
  const inner = step * turns;
  const at = [`translate(${thick} 0)`, `translate(${s} ${thick}) rotate(90)`, `translate(${s - thick} ${s}) rotate(180)`, `translate(0 ${s - thick}) rotate(-90)`];
  const sides = at.map((t) => `<g transform='${t}'><svg width='${inner}' height='${thick}' fill='none' stroke-width='5'>${strands(lean)}</svg></g>`).join('');
  const knots = [0, s - thick].flatMap((x) => [0, s - thick].map((y) => `<rect x='${x + 3}' y='${y + 3}' width='${thick - 6}' height='${thick - 6}' rx='4' fill='#0b0b0b'/>`)).join('');
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}' viewBox='0 0 ${s} ${s}'>${sides}${knots}</svg>`;
}
export const ropeUrl = (lean: 1 | -1) => `url("data:image/svg+xml,${encodeURIComponent(ropeFrame(lean))}")`;

/** How many places the heading takes beside the pictures so that the last row is full; at least `least` of them. */
export function titleSpan(count: number, columns: number, least = 2): number {
  const rest = (columns - (count % columns)) % columns;
  return rest >= least ? rest : columns;
}
/** Nails without a picture at the end of the last row when the heading has a row of its own. */
export const nails = (count: number, columns: number) => (columns - (count % columns)) % columns;
