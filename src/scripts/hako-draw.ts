/** The box of /tools/hako/, seen from above at a corner. All numbers in cm until `at`. */
import type { Box } from '../lib/hako';

const [CX, SY] = [0.87, 0.42];
const THINGS = ['#f58a1f', '#fffdf4', '#d8472e', '#f58a1f', '#7fb36a', '#f6d9a8', '#f58a1f'];

/** `now` = how high its walls stand at this moment, `mark` = where it will be cut (undefined: nowhere). */
export function boxPicture({ l, w, h, inside }: Box, now: number, mark: number | undefined, wide: number, high: number): string {
  const [rx, ry] = [(l + w) * CX, (l + w) * SY + h * 1.02];
  const k = Math.min((wide - 110) / rx, (high - 46) / (ry + 9));
  const x0 = (wide - (l - w) * CX * k) / 2;
  const floor = high - 22;
  const at = (a: number, b: number, z: number) => [x0 + (a - b) * CX * k, floor - (a + b) * SY * k - z * k] as const;
  // The corner in front is (0,0): a runs back to the right, b back to the left.
  const poly = (pts: (readonly [number, number])[], fill: string, more = '') => `<path d="M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z" fill="${fill}" ${more}/>`;
  const line = (pts: (readonly [number, number])[], c: string, n: number, more = '') => `<path d="M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}" fill="none" stroke="${c}" stroke-width="${n}" stroke-linecap="round" ${more}/>`;
  const wall = (z0: number, z1: number, right: string, left: string, more = '') => poly([at(0, 0, z0), at(l, 0, z0), at(l, 0, z1), at(0, 0, z1)], right, more) + poly([at(0, 0, z0), at(0, w, z0), at(0, w, z1), at(0, 0, z1)], left, more);
  const out: string[] = [];
  out.push(poly([at(-2, -2, 0), at(l + 5, -2, 0), at(l + 5, w + 2, 0), at(-2, w + 2, 0)], '#00000022'));
  // Inside: floor and the two walls behind.
  out.push(poly([at(0, w, 0), at(l, w, 0), at(l, w, now), at(0, w, now)], '#a87643') + poly([at(l, 0, 0), at(l, w, 0), at(l, w, now), at(l, 0, now)], '#8f6236'));
  // The flaps behind stand open; they are as long as half the box is wide.
  const flap = Math.min(l, w) * 0.3;
  out.push(poly([at(0, w, now), at(l, w, now), at(l - 1, w + flap, now + flap * 0.35), at(1, w + flap, now + flap * 0.35)], '#d9a869') + poly([at(l, 0, now), at(l, w, now), at(l + flap, w - 1, now + flap * 0.35), at(l + flap, 1, now + flap * 0.35)], '#c4925a'));
  // What is in it: parcels, packed in two layers up to the line.
  const top = Math.max(0.6, inside);
  const block = (a0: number, a1: number, b0: number, b1: number, z0: number, z1: number, c: string) => poly([at(a0, b0, z1), at(a1, b0, z1), at(a1, b1, z1), at(a0, b1, z1)], c) + poly([at(a0, b0, z0), at(a1, b0, z0), at(a1, b0, z1), at(a0, b0, z1)], c, 'style="filter:brightness(.84)"') + poly([at(a0, b0, z0), at(a0, b1, z0), at(a0, b1, z1), at(a0, b0, z1)], c, 'style="filter:brightness(.93)"');
  const [m, n] = [l * 0.55, w * 0.5];
  const low = top * 0.55;
  const parts: [number, number, number, number, number, number][] = [[m, l - 1, n, w - 1, 0, top * 0.9], [1, m, n, w - 1, 0, top], [m, l - 1, 1, n, 0, low], [m, l - 1, 1, n, low, top * 0.94], [1, m, 1, n, 0, low], [1, m, 1, n, low, top * 0.8]];
  parts.forEach(([a0, a1, b0, b1, z0, z1], i) => out.push(block(a0, a1, b0, b1, z0, z1, THINGS[i]!)));
  // The two walls in front are thin enough to see through.
  out.push(wall(0, now, '#d2a062', '#e0b478', 'fill-opacity=".55"'));
  out.push(line([at(0, w, now), at(0, 0, now), at(l, 0, now)], '#7a5128', 3) + line([at(0, 0, 0), at(0, 0, now)], '#7a5128', 3) + line([at(0, w, now), at(0, w, 0), at(0, 0, 0), at(l, 0, 0), at(l, 0, now)], '#7a5128', 3, 'stroke-linejoin="round"'));
  if (mark !== undefined && now > mark + 0.3) {
    out.push(wall(mark, now, '#ffffff', '#ffffff', 'fill-opacity=".34"'));
    out.push(line([at(0, w, mark), at(0, 0, mark), at(l, 0, mark)], '#1d1c2a', 3, 'stroke-dasharray="2 9"'));
    for (const [a, b] of [[0, 0], [l, 0], [0, w]] as const) out.push(line([at(a, b, now), at(a, b, mark)], '#d8321c', 6));
    const [sx, sy] = at(0, 0, now);
    out.push(`<g transform="translate(${sx} ${sy - 4}) rotate(90)" fill="none" stroke="#1d1c2a" stroke-width="4" stroke-linecap="round"><circle cx="-24" cy="-9" r="7"/><circle cx="-24" cy="9" r="7"/><path d="M-18-5L8 7M-18 5L8-7"/></g>`);
    const [tx, ty] = at(l, 0, (now + mark) / 2);
    out.push(`<text x="${Math.min(tx + 12, wide - 54)}" y="${ty + 8}" class="hk-off">${cmOf(now - mark)}cm</text>`);
  }
  return out.join('');
}
const cmOf = (n: number) => String(Math.round(n * 2) / 2);
