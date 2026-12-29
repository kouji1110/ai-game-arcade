/** The people of 観覧車を回す, drawn in a box of 60 by 60: a head, a body and the one thing each is known by. */
const skin = '#f0c29a';
const eyes = '<path d="M25 25h.1M35 25h.1" stroke="#15161a" stroke-width="3.5" stroke-linecap="round"/>';
const person = (coat: string, hair: string, more = '') =>
  `<path d="M8 60q0-24 22-24t22 24z" fill="${coat}"/><circle cx="30" cy="22" r="14" fill="${skin}"/><path d="M16 22a14 14 0 0 1 28 0q-14-8-28 0z" fill="${hair}"/>${eyes}${more}`;
const stripes = '<path d="M13 46h34M9 54h42" stroke="#3f7fb5" stroke-width="4"/>';

export const FACES = {
  pan: person('#fffdf6', '#5b3e2b', '<path d="M17 13q-5-9 5-10 3-4 8-1 6-3 9 1 9 1 4 10z" fill="#fffdf6" stroke="#c3cad4" stroke-width="1.5"/>'),
  yubin: person('#c8352a', '#2b1a1c', '<path d="M15 14q15-16 30 0l4 3H11z" fill="#8f1f18"/><path d="M14 42l22 18" stroke="#6b4f3a" stroke-width="5"/>'),
  tokei: person('#5b4636', '#c9ccd2', '<circle cx="36" cy="23" r="6" fill="#ffe2a0" stroke="#15161a" stroke-width="2.5"/><path d="M42 23h3" stroke="#15161a" stroke-width="2"/><circle cx="30" cy="49" r="8" fill="#fffdf6" stroke="#d9a441" stroke-width="3"/><path d="M30 44v5h4" stroke="#15161a" stroke-width="1.8" fill="none"/>'),
  haha: person('#8a56c2', '#3a2a22', '<ellipse cx="34" cy="49" rx="17" ry="11" fill="#fffdf6"/><circle cx="23" cy="46" r="8" fill="#f7cfae"/><path d="M19 46h5M25 46h3" stroke="#15161a" stroke-width="1.6"/>'),
  boy: person('#ffd21e', '#2b1a1c', '<path d="M15 17q15-15 30 0z" fill="#3f7fb5"/><path d="M40 17h12" stroke="#3f7fb5" stroke-width="4" stroke-linecap="round"/>'),
  baasan: person('#3f9a6d', '#e9edf2', '<circle cx="30" cy="6" r="6" fill="#e9edf2"/><circle cx="25" cy="25" r="5" fill="none" stroke="#5d6470" stroke-width="1.6"/><circle cx="35" cy="25" r="5" fill="none" stroke="#5d6470" stroke-width="1.6"/>'),
  girl: person('#f2a7b5', '#3a2a22', '<circle cx="13" cy="24" r="6" fill="#3a2a22"/><circle cx="47" cy="24" r="6" fill="#3a2a22"/>'),
  otousan: person('#fffdf6', '#2b1a1c', stripes),
  yaoya: person('#2f5540', '#2b1a1c', '<path d="M15 15h30v5H15z" fill="#fffdf6"/><path d="M20 42h20v18H20z" fill="#fffdf6"/>'),
  buchou: '<path d="M6 60q0-32 25-32t25 32z" fill="#4f7a5d"/><path d="M14 50l17-16 17 16M31 34v26" stroke="#2f5540" stroke-width="2.5" fill="none"/><ellipse cx="30" cy="22" rx="13" ry="14" fill="#9fc089"/><path d="M24 20h5M33 20h5" stroke="#15161a" stroke-width="2.5"/><path d="M25 29q5 2 11 0" stroke="#15161a" stroke-width="2" fill="none"/><path d="M26 40h10l-2 4 3 16h-12l3-16z" fill="#c8352a"/>',
} as const;
export type FaceId = keyof typeof FACES;
/** Whoever looks for something, in the order of the searches. */
export const SEEKERS = ['boy', 'baasan', 'girl', 'pan'] as const satisfies readonly FaceId[];

/* ---------- what パン屋 takes the town for, in a box of 60 by 60 (the real thing is in MawasuTown.astro) ---------- */
const melon = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3d27a" stroke="#b98534" stroke-width="2"/><path d="M${x - r * 0.8} ${y - r * 0.5}L${x + r * 0.5} ${y + r * 0.8}M${x - r * 0.5} ${y - r * 0.8}L${x + r * 0.8} ${y + r * 0.5}M${x + r * 0.8} ${y - r * 0.5}L${x - r * 0.5} ${y + r * 0.8}M${x + r * 0.5} ${y - r * 0.8}L${x - r * 0.8} ${y + r * 0.5}" stroke="#b98534" stroke-width="1.6"/>`;
const melons = melon(12, 44, 9) + melon(49, 45, 9) + melon(30, 30, 18);
const cornet = '<path d="M20 12q20-6 24 8L30 57q-3 2-5-2z" fill="#e2a452" stroke="#94602a" stroke-width="2"/><ellipse cx="32" cy="14" rx="13" ry="7" transform="rotate(12 32 14)" fill="#5b3220"/><path d="M21 27q12 6 21 0M23 38q9 5 15 1M26 48q5 3 8 1" fill="none" stroke="#94602a" stroke-width="2.4"/><path d="M8 24q-4 12 4 22M8 24l-5 5M8 24l5 5" fill="none" stroke="#8a8f98" stroke-width="2.4" stroke-linecap="round"/>';
const berries = `${cornet}<ellipse cx="32" cy="14" rx="13" ry="7" transform="rotate(12 32 14)" fill="#e5352b"/>`;
const sweet = `${melons}<circle cx="30" cy="11" r="7" fill="#e5352b"/><path d="M27 9q1-3 4-3" stroke="#fbd0ca" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const loaf = '<rect x="22" y="22" width="16" height="38" rx="7" fill="#e2a452" stroke="#94602a" stroke-width="2"/><path d="M25 34l10-4M25 43l10-4M25 52l10-4" stroke="#fbe3b4" stroke-width="3" stroke-linecap="round"/>';
const plate = '<ellipse cx="30" cy="42" rx="27" ry="11" fill="#fffdf6" stroke="#aeb7c2" stroke-width="2.4"/><ellipse cx="30" cy="41" rx="16" ry="5.500" fill="none" stroke="#c3cad4" stroke-width="2"/>';
const candy = `${loaf}<path d="M18 22q-9-3-5-11 4-8 12-6 7-6 13 1 9 0 8 8 0 7-9 8z" fill="#fff" stroke="#c3cad4" stroke-width="2"/>`;
/** By search, from 右の下 round to 左の下. */
export const BREADS: readonly (readonly string[])[] = [
  [
    '<path d="M4 8h52M30 8v12" stroke="#8a8f98" stroke-width="2.6"/><circle cx="30" cy="38" r="18" fill="#b5341f" stroke="#6b1d12" stroke-width="2"/><path d="M19 32q5-7 12-6" stroke="#ee9a80" stroke-width="3.500" stroke-linecap="round" fill="none"/><path d="M24 44h.1M33 47h.1M38 38h.1M29 37h.1" stroke="#fbe3b4" stroke-width="3" stroke-linecap="round"/>',
    berries, sweet,
    `${loaf}<path d="M30 14q1-8 8-11" fill="none" stroke="#3f9a6d" stroke-width="2.6"/><circle cx="29" cy="16" r="7" fill="#e5352b"/>`,
    plate,
  ],
  [
    '<path d="M4 9h52" stroke="#8a8f98" stroke-width="3"/><path d="M11 9v40M24 9v45M37 9v37M50 9v43" stroke="#c3a675" stroke-width="10" stroke-linecap="round"/><path d="M11 9v40M24 9v45M37 9v37M50 9v43" stroke="#fff6e0" stroke-width="7" stroke-linecap="round"/>',
    '<g fill="#fff6e0" stroke="#c3a675" stroke-width="2"><ellipse cx="20" cy="34" rx="10" ry="7"/><ellipse cx="40" cy="34" rx="10" ry="7"/><ellipse cx="30" cy="26" rx="10" ry="7"/></g><path d="M8 38h44l-6 18H14z" fill="#a9794a"/><path d="M20 14q-4-5 0-10M31 13q4-5 0-10M42 14q-4-5 0-10" fill="none" stroke="#8a8f98" stroke-width="2.4" stroke-linecap="round"/>',
    `${melons}<path d="M22 14q2-4 5-4 1-5 4-8 1 5 3 8 4 1 5 4z" fill="#fff" stroke="#c3cad4" stroke-width="1.8"/>`,
    candy,
    `${plate}<path d="M14 40q0-20 16-20t16 20q-8 4-16 4t-16-4z" fill="#fff" stroke="#c3cad4" stroke-width="2"/>`,
  ],
  [
    '<path d="M0 44q8-6 15 0t15 0 15 0 15 0v16H0z" fill="#7fb0d8"/><path d="M12 6l24 42" stroke="#94602a" stroke-width="7" stroke-linecap="round"/><path d="M12 6l24 42" stroke="#e2a452" stroke-width="4" stroke-linecap="round"/>',
    cornet, melons, candy,
    '<path d="M16 54Q12 28 26 8" stroke="#c3a675" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M16 54Q12 28 26 8" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M40 18q12 12 0 26" fill="none" stroke="#15161a" stroke-width="5" stroke-linecap="round"/><path d="M38 18h6M38 44h6" stroke="#15161a" stroke-width="9" stroke-linecap="round"/>',
  ],
];
/** The next day the balloon and the cat are somewhere else: `<search>-<place>`. */
export const BREADS_NEXT: Readonly<Record<string, string>> = {
  '0-3': `${melons}<circle cx="24" cy="10" r="7" fill="#e5352b"/><circle cx="39" cy="8" r="7" fill="#e5352b"/>`,
  '0-4': loaf,
  '1-2': '<g fill="#fff6e0" stroke="#c3a675" stroke-width="2"><ellipse cx="17" cy="35" rx="9" ry="6"/><ellipse cx="44" cy="35" rx="9" ry="6"/><ellipse cx="31" cy="26" rx="19" ry="13"/></g><path d="M8 38h44l-6 18H14z" fill="#a9794a"/>',
  '1-5': plate,
};
export const BAGUETTE = '<path d="M12 50L48 12" stroke="#94602a" stroke-width="15" stroke-linecap="round"/><path d="M12 50L48 12" stroke="#e2a452" stroke-width="11" stroke-linecap="round"/><path d="M17 38l9 6M25 30l9 6M33 21l9 6" stroke="#fbe3b4" stroke-width="3.500" stroke-linecap="round"/>';

/* ---------- what somebody takes home who looked in the wrong place, in a box of 60 by 60 (`Thing` in kanransha-mawasu.ts) ---------- */
const barberPole = '<path d="M30 48v10M20 58h20" stroke="#5d6470" stroke-width="5"/><rect x="19" y="10" width="22" height="40" fill="#fffdf6"/><path d="M19 22l22-12v7L19 29zM19 48l22-12v7L25 50h-6z" fill="#c8352a"/><path d="M19 35l22-12v7L19 42z" fill="#3f7fb5"/><rect x="16" y="4" width="28" height="8" rx="4" fill="#aeb7c2"/><rect x="16" y="46" width="28" height="7" rx="3" fill="#aeb7c2"/>';
/** A round thing with the net of a melon bread on it: the shell, the curls, the melon and the bread itself have it. */
export const net = (x: number, y: number, r: number, fill: string, line: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${line}" stroke-width="${(r * 0.1).toFixed(1)}"/><path d="${[-0.45, 0.05, 0.55].map((k) => {
    const h = Math.sqrt(1 - k * k) * r * 0.9;
    return `M${(x + k * r - h * 0.3).toFixed(1)} ${(y - h).toFixed(1)}q${(h * 0.6).toFixed(1)} ${h.toFixed(1)} 0 ${(h * 2).toFixed(1)}M${(x - h).toFixed(1)} ${(y + k * r).toFixed(1)}q${h.toFixed(1)} ${(h * 0.5).toFixed(1)} ${(h * 2).toFixed(1)} 0`;
  }).join('')}" fill="none" stroke="${line}" stroke-width="${(r * 0.09).toFixed(1)}"/>`;
const bucket = (x: number, y: number) => `<path d="M${x - 8} ${y + 1}q8-5 16 0l2 13q-10 5-20 0z" fill="#dba66c" stroke="#8a5a36" stroke-width="1.6"/><path d="M${x - 9} ${y + 7}q9 4 18 0" fill="none" stroke="#6b4f3a" stroke-width="2.6"/>`;
export const THINGS = {
  tako: '<path d="M14 34q-4 14-11 16M21 36q0 14-6 20M28 38q1 12-2 20M35 38q1 12 5 19M41 36q3 13 10 17M46 32q5 9 12 9" fill="none" stroke="#c8352a" stroke-width="6" stroke-linecap="round"/><path d="M8 28Q6 4 30 4t22 24q-6 12-22 12T8 28z" fill="#e5352b"/><circle cx="22" cy="24" r="4.500" fill="#fffdf6"/><circle cx="38" cy="24" r="4.500" fill="#fffdf6"/><path d="M20 24h4M36 24h4" stroke="#15161a" stroke-width="2.200"/><ellipse cx="30" cy="33" rx="4" ry="3" fill="#8f1f18"/>',
  bou: barberPole,
  tank: '<path d="M14 40v18M46 40v18M30 46v12" stroke="#5d6470" stroke-width="4"/><circle cx="30" cy="28" r="23" fill="#e6c47c"/><path d="M8 32q22 12 44 0q-4 19-22 19T8 32z" fill="#c79a52"/><path d="M10 18q20 9 40 0" fill="none" stroke="#a87b36" stroke-width="2.500"/><circle cx="30" cy="5" r="4" fill="#e5352b"/>',
  antenna: '<path d="M30 38v20M18 58h24" stroke="#5d6470" stroke-width="5"/><ellipse cx="28" cy="28" rx="25" ry="19" transform="rotate(-14 28 28)" fill="#f4f6f8" stroke="#aeb7c2" stroke-width="3"/><path d="M34 24L52 8" stroke="#5d6470" stroke-width="3"/><rect x="48" y="3" width="9" height="8" rx="2" fill="#5d6470"/>',
  kutsushita: '<path d="M2 9h56" stroke="#8a8f98" stroke-width="2.500"/><g fill="#fffdf6" stroke="#aeb7c2" stroke-width="2"><path d="M6 9h11v25l9 7q3 9-6 8L6 40z"/><path d="M23 9h11v25l9 7q3 9-6 8l-14-9z"/><path d="M40 9h11v25l7 7q2 9-5 8l-13-9z"/></g>',
  oshibori: '<g fill="#fffdf6" stroke="#aeb7c2" stroke-width="2"><rect x="6" y="38" width="24" height="13" rx="6"/><rect x="30" y="38" width="24" height="13" rx="6"/><rect x="18" y="26" width="24" height="13" rx="6"/></g><path d="M4 53h52" stroke="#a9794a" stroke-width="6" stroke-linecap="round"/><path d="M20 20q-5-6 0-13M31 18q5-6 0-13M42 20q-5-6 0-13" fill="none" stroke="#aeb7c2" stroke-width="2.600" stroke-linecap="round"/>',
  kamome: '<path d="M14 26q6-2 14 2t28 4l-8 6q-6 14-20 12T14 36z" fill="#fffdf6" stroke="#aeb7c2" stroke-width="2"/><path d="M26 32q18-3 26 6-12 9-24 3z" fill="#aeb7c2"/><circle cx="20" cy="20" r="11" fill="#fffdf6" stroke="#aeb7c2" stroke-width="2"/><path d="M10 18L1 23l11 3z" fill="#f08a2c"/><path d="M17 18h.1" stroke="#15161a" stroke-width="4" stroke-linecap="round"/><path d="M26 50v8M34 50v8" stroke="#f08a2c" stroke-width="3"/>',
  kemuri: '<path d="M14 26q-9-3-5-12 4-9 14-6 8-7 15 1 11 0 10 9 0 8-10 9z" fill="#fffdf6" stroke="#aeb7c2" stroke-width="2"/><path d="M8 56q-3-22 14-28l-6-6 14 4 14-4-6 6q17 6 14 28z" fill="#2f5540"/><path d="M18 40h.1M30 46h.1M42 40h.1M24 52h.1M37 53h.1" stroke="#fffdf6" stroke-width="4" stroke-linecap="round"/>',
  tsuri: `${person('#3f7fb5', '#c9ccd2', '<path d="M12 16h36l-6-10H18z" fill="#8a7a4a"/>').replace(eyes, '<path d="M22 25h6M32 25h6" stroke="#15161a" stroke-width="2.500"/>')}<path d="M50 58V4" stroke="#5b3e2b" stroke-width="3.500" stroke-linecap="round"/>`,
  tokoya: `${person('#fffdf6', '#2b1a1c', stripes).replace(eyes, '<path d="M22 22l5 5M27 22l-5 5M33 22l5 5M38 22l-5 5" stroke="#15161a" stroke-width="2"/>')}<path d="M4 30q-4 12 6 18M56 30q4 12-6 18" fill="none" stroke="#5d6470" stroke-width="2.500" stroke-linecap="round"/>`,
  fune: '<path d="M2 38h56l-9 16H10z" fill="#15161a"/><path d="M14 26h32v12H14z" fill="#e9e2d2"/><path d="M24 4h13v22H24z" fill="#fffdf6"/><path d="M24 4h13v5H24zM24 14h13v5H24z" fill="#3f7fb5"/><path d="M19 32h5M28 32h5M37 32h5" stroke="#46528f" stroke-width="4"/>',
  yoso: person('#9fc8e6', '#6b4f3a', '<path d="M13 12q17-9 34 0l-3 6q-14-6-28 0z" fill="#fffdf6" stroke="#aeb7c2" stroke-width="1.600"/><path d="M8 40q-3-4 0-8M52 40q3-4 0-8" fill="none" stroke="#aeb7c2" stroke-width="2.400" stroke-linecap="round"/><circle cx="21" cy="28" r="3" fill="#f2a7b5"/><circle cx="39" cy="28" r="3" fill="#f2a7b5"/>'),
  yaoya: person('#2f5540', '#2b1a1c', '<path d="M15 15h30v5H15z" fill="#fffdf6"/><path d="M48 60Q56 40 50 22" stroke="#fffdf6" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M50 21l-5-10M50 21l2-12M50 21l7-8" stroke="#3f9a6d" stroke-width="3.500" stroke-linecap="round"/>'),
  fuusen: '<path d="M30 40q8 9-2 18" fill="none" stroke="#5d6470" stroke-width="2"/><ellipse cx="30" cy="21" rx="16" ry="18" fill="#e5352b"/><path d="M30 38l-5 6h10z" fill="#e5352b"/><path d="M20 16q2-7 8-8" stroke="#f7a59c" stroke-width="3.500" fill="none" stroke-linecap="round"/>',
  neko: '<ellipse cx="33" cy="40" rx="25" ry="17" fill="#fffdf6" stroke="#aeb7c2" stroke-width="2"/><path d="M6 32l-1-15 10 6q5-2 10 0l9-6-1 16z" fill="#fffdf6" stroke="#aeb7c2" stroke-width="2" stroke-linejoin="round"/><ellipse cx="19" cy="35" rx="14" ry="11" fill="#fffdf6"/><path d="M10 34q3 4 6 0M22 34q3 4 6 0" fill="none" stroke="#15161a" stroke-width="2" stroke-linecap="round"/><path d="M17 39h4l-2 2z" fill="#f2a7b5"/>',
  otousan: person('#fffdf6', '#2b1a1c', `${stripes}<path d="M44 56L56 8" stroke="#94602a" stroke-width="9" stroke-linecap="round"/><path d="M44 56L56 8" stroke="#e2a452" stroke-width="6" stroke-linecap="round"/>`),
  noren: '<path d="M2 10h56" stroke="#5b3e2b" stroke-width="4" stroke-linecap="round"/><path d="M6 10h48v36H6z" fill="#3f7fb5"/><path d="M22 10v36M38 10v36" stroke="#2b5a85" stroke-width="2"/><path d="M20 38q-3-18 8-18 11 0 9 9-3 8-10 2M31 15q3 16-5 26" fill="none" stroke="#fffdf6" stroke-width="4" stroke-linecap="round"/>',
  sao: '<path d="M18 58L38 6" stroke="#5d6470" stroke-width="5" stroke-linecap="round"/><path d="M38 6q14 8 6 20t6 16" fill="none" stroke="#e5352b" stroke-width="2.6" stroke-linecap="round"/><circle cx="50" cy="45" r="6" fill="#e5352b"/>',
  kame: `<path d="M12 46l-5 10M24 50v8M38 50v8M50 46l5 10" stroke="#9fc089" stroke-width="8" stroke-linecap="round"/><ellipse cx="54" cy="30" rx="7" ry="6" fill="#9fc089"/><path d="M56 28h.1" stroke="#15161a" stroke-width="3.5" stroke-linecap="round"/>${net(29, 32, 20, '#4f7a5d', '#2f5540')}`,
  perm: `<path d="M8 60q0-20 22-20t22 20z" fill="#8a56c2"/>${net(30, 20, 19, '#6b3f2a', '#a86a44')}<circle cx="30" cy="30" r="11" fill="${skin}"/><path d="M26 31h.1M34 31h.1" stroke="#15161a" stroke-width="3" stroke-linecap="round"/>`,
  oke: `${[11, 30, 49].map((x) => bucket(x, 41)).join('')}${[20, 40].map((x) => bucket(x, 25)).join('')}${bucket(30, 9)}`,
  melon: `<path d="M30 14V5M20 5h20" stroke="#3f9a6d" stroke-width="4" stroke-linecap="round"/>${net(30, 34, 21, '#a9cf86', '#eef6df')}<path d="M8 56h44" stroke="#c8352a" stroke-width="7" stroke-linecap="round"/>`,
  honpan: `${net(30, 32, 23, '#f3d27a', '#b98534')}<path d="M40 7a7 7 0 0 0 3 10 7 7 0 0 0 9 5q6-1 8-6L48 2z" fill="#fffdf6"/><path d="M12 56h.1M20 59h.1M49 57h.1" stroke="#b98534" stroke-width="3" stroke-linecap="round"/>`,
} as const;
export type ThingId = keyof typeof THINGS;
