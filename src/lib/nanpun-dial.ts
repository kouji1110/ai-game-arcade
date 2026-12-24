/** The clock face of 「いま、何分ありますか」: the minutes one has are a slice of it, starting at the minute hand. */

/** Radii on a sheet of 660×660 with the middle at 0,0. */
export const DIAL = { half: 330, face: 250, picture: 184, label: 268 } as const;

const round = (n: number) => Math.round(n * 100) / 100;
/** Where `minute` stands (0 is twelve o'clock) at distance `r`. */
export function onDial(minute: number, r: number): [number, number] {
  const a = (minute / 30) * Math.PI;
  return [round(Math.sin(a) * r), round(-Math.cos(a) * r)];
}

/** A slice from `from` for `min` minutes, out to `r`. A whole hour is the whole face. */
export function slicePath(from: number, min: number, r: number): string {
  if (min <= 0) return '';
  if (min >= 60) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
  const [x1, y1] = onDial(from, r);
  const [x2, y2] = onDial(from + min, r);
  return `M0 0L${x1} ${y1}A${r} ${r} 0 ${min > 30 ? 1 : 0} 1 ${x2} ${y2}Z`;
}

/** The smallest box round a slice, for a picture that fills it: [x, y, width, height]. */
export function sliceBox(from: number, min: number, r: number): [number, number, number, number] {
  if (min >= 60) return [-r, -r, r * 2, r * 2];
  const points: [number, number][] = [[0, 0], onDial(from, r), onDial(from + min, r)];
  // The four outermost points of the circle, where the slice reaches them
  for (let q = Math.ceil(from / 15) * 15; q <= from + min; q += 15) points.push(onDial(q, r));
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return [x, y, round(Math.max(...xs) - x), round(Math.max(...ys) - y)];
}
