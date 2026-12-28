/**
 * 部長 as SVG for the small pictures of 「のびるもちの上を歩くカメ」: looking left, feet on y 0, from x -68 to 6. The same shapes
 * as on the 3番バス (bus/people.ts), which is not imported: its whole drawing would come along into every page with 「次はこれ」.
 */
const SKIN = '#8d9d48';
const p = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
export const bucho =
  p('M-44 -16q-4-15-13-13-7 3-3 11 4 7 14 8Z', SKIN) + '<circle cx="-55" cy="-22" r="2" fill="#0f1014"/>' +
  p('M-12 -9h-10v9h10ZM-38 -9h-10v9h10ZM-10 -10l7 5-8 1Z', SKIN) + p('M-8 -8Q-10 -36-29 -36t-21 28Z', '#7a5530') +
  '<path d="M-19 -10l-5-13h-11l-5 13M-24 -23l6-6M-35 -23l-5-6" fill="none" stroke="#b98a4a" stroke-width="2.5" stroke-linecap="round"/>';
