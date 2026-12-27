/**
 * The two people of 「年賀状を1回だけ出し忘れると？」, drawn in a 48×48 square: a woman with a bob and a cat, a man in a
 * knitted cap. Both faces are in one picture; the second face is for a card that came when none was sent.
 */
const INK = '#0f1014';
const SKIN = '#fff';
const line = (d: string, w = 2.2) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="1.9" fill="${INK}"/>`;
const wide = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${SKIN}" stroke="${INK}" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="1.3" fill="${INK}"/>`;
const calm = (cx: number) => `${eye(cx - 6, 24)}${eye(cx + 6, 24)}${line(`M${cx} 24l-1.5 7h3`, 1.6)}${line(`M${cx - 4} 35q4 3 8 0`)}`;
const oh = (cx: number) => `${wide(cx - 6.5, 25)}${wide(cx + 6.5, 25)}${line(`M${cx - 10} 19q3-3 7-1M${cx + 10} 19q-3-3-7-1`, 1.8)}<ellipse cx="${cx}" cy="35.5" rx="3" ry="4" fill="${INK}"/>`;
/** `both`: the page wants the two faces, each in its own group, and shows one. A still picture has the calm one only. */
const faces = (cx: number, both: boolean) => (both ? `<g data-f="calm">${calm(cx)}</g><g data-f="oh">${oh(cx)}</g>` : calm(cx));

/** ねこの人 */
export const catPerson = (both = false) =>
  `<path d="M5 37C3 14 10 4 22 4s19 10 17 33q-4 3-9 1V26H14v12q-5 2-9-1z" fill="${INK}"/>` +
  `<path d="M10 22q0-12 12-12t12 12v6q-1 15-12 15T10 28z" fill="${SKIN}" stroke="${INK}" stroke-width="2.2"/>` +
  `<path d="M9 22Q10 9 22 9t13 13q-10-1-15-8q-3 6-11 8z" fill="${INK}"/>` +
  faces(22, both) +
  `<path d="M32 47v-10l1-8 5 5h4l5-5 1 8v10z" fill="#b9bcc6" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${eye(37, 40)}${eye(43, 40)}${line('M39 43.5l1 1 1-1', 1.3)}`;

/** 帽子の人 */
export const capPerson = (both = false) =>
  `<path d="M11 19h26v10q-1 16-13 16T11 29z" fill="${SKIN}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
  `<circle cx="11" cy="27" r="3" fill="${SKIN}" stroke="${INK}" stroke-width="2"/><circle cx="37" cy="27" r="3" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>` +
  `<circle cx="24" cy="5" r="4" fill="${SKIN}" stroke="${INK}" stroke-width="2.2"/>` +
  `<path d="M9 16Q10 8 24 8t15 8z" fill="#7b7e8a" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
  `<rect x="8" y="14" width="32" height="7" rx="3" fill="#7b7e8a" stroke="${INK}" stroke-width="2.2"/>${line('M15 15v5M21 15v5M27 15v5M33 15v5', 1.4)}` +
  faces(24, both);

export const PEOPLE = [
  { name: 'ねこの人', draw: catPerson },
  { name: '帽子の人', draw: capPerson },
] as const;
