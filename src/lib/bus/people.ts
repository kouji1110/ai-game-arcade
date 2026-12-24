import { INK, circ, line, path, rect } from './bodies';

/** The bus itself, as SVG text. Who rides on it is drawn in `bodies.ts`. */
export { DRAWN, bodyOf } from './bodies';

/* ---------- the bus ---------- */

/** Its picture: 344 long, wheels on y 128, the front on the left. */
export const BUS = { w: 344, h: 132, sill: 66, front: 34, back: 178 } as const;
/** Middle of each window seat, from the front. Between 3 and 4 is the door in the middle. */
export const SEAT_X = [82, 122, 224, 256, 288, 318] as const;

const windowAt = (x: number, w: number) => `<rect x="${x}" y="20" width="${w}" height="46" rx="5"/>`;
/** All glass but the front door's. */
export const GLASS = windowAt(64, 78) + windowAt(208, 126);

export function busBody(): string {
  return (
    `<ellipse cx="172" cy="130" rx="176" ry="7" fill="#1c2430" opacity=".22"/>` +
    path('M10 24Q12 6 30 6H330Q342 6 342 18V112Q342 118 336 118H10Q3 118 3 110V72Z', '#ffd21e') +
    path('M3 84H342V112Q342 118 336 118H10Q3 118 3 110Z', '#f4f1e6') + rect(3, 80, 339, 5, INK) +
    rect(40, 1, 60, 8, '#e8b900', 3) + rect(214, 1, 84, 8, '#e8b900', 3) +
    // The glass is painted apart, over the evening: these are only its dark beds.
    `<g fill="${INK}">${windowAt(62, 82)}${windowAt(206, 130)}<rect x="28" y="16" width="30" height="98" rx="4"/><rect x="150" y="16" width="50" height="98" rx="4"/></g>` +
    path('M9 26Q11 16 20 16H25V66H5Z', INK) +
    rect(3, 98, 8, 9, '#fff3b0', 3) + rect(335, 92, 7, 14, '#d9483b', 2) + rect(0, 108, 14, 7, '#8a8f9a', 3) +
    `<path class="yuki" d="M24 7Q28-1 40-1H326Q338-1 340 9q-9 6-18 0t-26 1-30-1-34 2-32-2-38 1-36-1-34 2-38-2-28 2q-8 3-12-4Z" fill="#ffffff"/>`
  );
}
const wheel = (x: number) => circ(x, 114, 16, INK) + circ(x, 114, 7, '#b9bec8') + `<g class="bus-wheel" style="transform-origin:${x}px 114px">${line(`M${x} 109v10M${x - 5} 114h10`, '#6b7080', 2)}</g>`;
export const busWheels = (): string => wheel(108) + wheel(268);

/** What is lit inside: glass, driver, doors, the sign on the side. People go into the slot between. */
export function busInside(): { back: string; front: string } {
  const lamp = (x: number) => rect(x, 23, 18, 3, '#ffffff', 1.5);
  return {
    back:
      `<g class="bus-glass">${GLASS}<rect x="31" y="20" width="24" height="90" rx="2"/><rect x="153" y="20" width="21" height="90" rx="2"/><rect x="176" y="20" width="21" height="90" rx="2"/><path d="M11 27Q13 19 20 19H22V63H8Z"/></g>` +
      lamp(94) + lamp(236) + lamp(290) + line('M66 33H140M210 33H332', '#8a8f9a', 2) +
      [76, 110, 132, 220, 244, 272, 300, 324].map((x) => line(`M${x} 33v6`, '#6b7080', 1.6) + `<circle cx="${x}" cy="42" r="3" fill="none" stroke="#ffffff" stroke-width="2"/>`).join(''),
    front:
      // The driver, at the wheel.
      `<g transform="translate(43 84) scale(.9)">${circ(0, -40, 9, '#e4b48c') + rect(-10, -31, 20, 32, '#2f4d6e', 7) + path('M-9 -44a9.5 8 0 0 1 18 0Z', '#22365a') + rect(-15, -46, 13, 3.4, '#22365a', 1.7) + circ(-5, -40, 1.2, INK) + line('M-9 -20l-9-2M-19 -28v13', INK, 3) + line('M4 -22l-12 0', '#22365a', 5)}</g>` +
      line('M43 18v92M175 18v92', INK, 2.5) + line('M31 66h24', INK, 1.5),
  };
}
/** The tortoise, about as wide as a door. */
export const tortoise = (asleep: boolean): string =>
  (asleep ? '' : path('M-44 -16q-4-15-13-13-7 3-3 11 4 7 14 8Z', '#8d9d48') + circ(-55, -22, 2, INK)) +
  path('M-12 -9h-10v9h10ZM-38 -9h-10v9h10ZM-10 -10l7 5-8 1Z', '#8d9d48') + path('M-8 -8Q-10 -36-29 -36t-21 28Z', '#7a5530') + line('M-19 -10l-5-13h-11l-5 13M-24 -23l6-6M-35 -23l-5-6', '#b98a4a', 2.5);
