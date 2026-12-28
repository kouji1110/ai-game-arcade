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
export const SEEKERS = ['boy', 'baasan', 'girl'] as const satisfies readonly FaceId[];

/* ---------- what パン屋 takes the town for, in a box of 60 by 60 (the real thing is in MawasuTown.astro) ---------- */
const melon = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3d27a" stroke="#b98534" stroke-width="2"/><path d="M${x - r * 0.8} ${y - r * 0.5}L${x + r * 0.5} ${y + r * 0.8}M${x - r * 0.5} ${y - r * 0.8}L${x + r * 0.8} ${y + r * 0.5}M${x + r * 0.8} ${y - r * 0.5}L${x - r * 0.5} ${y + r * 0.8}M${x + r * 0.5} ${y - r * 0.8}L${x - r * 0.8} ${y + r * 0.5}" stroke="#b98534" stroke-width="1.6"/>`;
const melons = melon(12, 44, 9) + melon(49, 45, 9) + melon(30, 30, 18);
const cornet = '<path d="M20 12q20-6 24 8L30 57q-3 2-5-2z" fill="#e2a452" stroke="#94602a" stroke-width="2"/><ellipse cx="32" cy="14" rx="13" ry="7" transform="rotate(12 32 14)" fill="#5b3220"/><path d="M21 27q12 6 21 0M23 38q9 5 15 1M26 48q5 3 8 1" fill="none" stroke="#94602a" stroke-width="2.4"/><path d="M8 24q-4 12 4 22M8 24l-5 5M8 24l5 5" fill="none" stroke="#8a8f98" stroke-width="2.4" stroke-linecap="round"/>';
const loaf = '<rect x="22" y="22" width="16" height="38" rx="7" fill="#e2a452" stroke="#94602a" stroke-width="2"/><path d="M25 34l10-4M25 43l10-4M25 52l10-4" stroke="#fbe3b4" stroke-width="3" stroke-linecap="round"/>';
const plate = '<ellipse cx="30" cy="42" rx="27" ry="11" fill="#fffdf6" stroke="#aeb7c2" stroke-width="2.4"/><ellipse cx="30" cy="41" rx="16" ry="5.500" fill="none" stroke="#c3cad4" stroke-width="2"/>';
const candy = `${loaf}<path d="M18 22q-9-3-5-11 4-8 12-6 7-6 13 1 9 0 8 8 0 7-9 8z" fill="#fff" stroke="#c3cad4" stroke-width="2"/>`;
/** By search, from 右の下 round to 左の下. */
export const BREADS: readonly (readonly string[])[] = [
  [
    '<path d="M4 8h52M30 8v12" stroke="#8a8f98" stroke-width="2.6"/><circle cx="30" cy="38" r="18" fill="#b5341f" stroke="#6b1d12" stroke-width="2"/><path d="M19 32q5-7 12-6" stroke="#ee9a80" stroke-width="3.500" stroke-linecap="round" fill="none"/><path d="M24 44h.1M33 47h.1M38 38h.1M29 37h.1" stroke="#fbe3b4" stroke-width="3" stroke-linecap="round"/>',
    cornet, melons,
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
export const BAGUETTE = '<path d="M12 50L48 12" stroke="#94602a" stroke-width="15" stroke-linecap="round"/><path d="M12 50L48 12" stroke="#e2a452" stroke-width="11" stroke-linecap="round"/><path d="M17 38l9 6M25 30l9 6M33 21l9 6" stroke="#fbe3b4" stroke-width="3.500" stroke-linecap="round"/>';
