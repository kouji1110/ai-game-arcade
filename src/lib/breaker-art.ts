/**
 * The pictures of 「いま押したらブレーカーは落ちる？」: fifteen things on a floor (viewBox 0 0 80 84, feet at 84) and four people,
 * one a room. In the dark only the eyes are left (`.bk-eyes`), and they look at whoever pressed. Parts with a class move
 * while the thing runs (tools-breaker.css).
 */
import type { Room } from './breaker';

const INK = '#1f1a17';
const box = (x: number, y: number, w: number, h: number, c: string, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const ln = (d: string, c = INK, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const steam = (x: number, y: number) => `<g class="bk-steam">${ln(`M${x} ${y}q-6-8 0-15t0-13M${x + 13} ${y - 3}q-6-8 0-15t0-13`, '#fffaf0', 4)}</g>`;

const THINGS: Readonly<Record<string, string>> = {
  moufu: box(4, 56, 72, 24, '#7d5fa6', 10) + ln('M18 57v22M34 57v22M50 57v22M66 57v22', '#a78bd0', 4) + box(2, 48, 24, 14, '#fffaf0', 7) + `<path class="bk-glow" d="M12 68h56" stroke="#ff9d5c" stroke-width="5" stroke-linecap="round" stroke-dasharray="5 9"/>`,
  stove: box(17, 22, 46, 56, '#d9d5cc', 8) + box(23, 28, 34, 40, '#4a4340', 4) + `<g class="bk-hot">${ln('M29 38h22M29 48h22M29 58h22', '#8d7f78', 5)}</g>` + box(12, 77, 56, 7, INK, 3),
  iron: `<g class="bk-slide">${steam(20, 36)}<path d="M8 72q4-26 36-26h18l8 26Z" fill="#3b7f9c"/><path d="M26 47q4-20 24-19h8q9 1 9 11v8" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M4 72h68v7H4Z" fill="#c9ced0"/></g>` + box(0, 79, 80, 5, '#fffaf0', 2),
  eakon: box(2, 4, 76, 27, '#fffaf0', 7) + ln('M10 25h60', '#b9b2a6', 4) + `<circle class="bk-lamp" cx="67" cy="13" r="3.500" fill="#b9b2a6"/>` + `<g class="bk-steam">${ln('M20 38q-6 8 0 15M40 38q-6 8 0 15M60 38q-6 8 0 15', '#e8793f', 4)}</g>`,
  kotatsu: `<path d="M8 44h64l8 38H0Z" fill="#b8402f"/>` + ln('M22 46l-6 34M40 46v34M58 46l6 34', '#e9a13b', 4) + box(2, 36, 76, 9, '#8a5a34', 4) + `<circle cx="31" cy="30" r="7" fill="#f08a24"/><circle cx="46" cy="30" r="7" fill="#f08a24"/>` + `<path class="bk-glow" d="M6 82h68" stroke="#ff9d5c" stroke-width="5" stroke-linecap="round"/>`,
  tv: box(3, 20, 74, 48, INK, 5) + `<g class="bk-tv">${box(8, 25, 64, 38, '#4a5a66', 2)}<path d="M8 63L30 34 46 52 54 44 72 63Z" fill="#fffaf0"/><circle cx="60" cy="35" r="5" fill="#e4573d"/></g>` + box(30, 68, 20, 9, INK, 1) + box(16, 77, 48, 7, INK, 3),
  plate: steam(34, 44) + box(2, 58, 76, 12, '#34302e', 6) + `<ellipse cx="22" cy="56" rx="11" ry="5" fill="#a24a34"/><ellipse cx="46" cy="55" rx="10" ry="5" fill="#a24a34"/><circle cx="63" cy="55" r="5" fill="#f2c94c"/>` + box(10, 70, 60, 10, '#b8402f', 3) + box(14, 80, 9, 4, INK, 1) + box(57, 80, 9, 4, INK, 1),
  soji: `<g class="bk-shake"><path d="M22 74L56 14" stroke="#8a949a" stroke-width="7" stroke-linecap="round"/><path d="M42 46q-6-3-4-10l9-15 17 9-10 18q-5 5-12-2Z" fill="#2f7a68"/><path d="M52 20q4-14 15-9" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M4 74h36l4 10H2Z" fill="#2f7a68"/></g>`,
  reizoko: box(15, 0, 50, 82, '#dfe7e4', 6) + ln('M15 32h50', '#93a5a0', 3) + ln('M23 14v10M23 42v14', '#5f716c', 5) + box(42, 40, 15, 18, '#fffaf0', 1) + ln('M45 46h9M45 51h6', '#b8402f', 2) + box(19, 81, 9, 3, INK, 0) + box(52, 81, 9, 3, INK, 0),
  range: box(2, 36, 76, 46, '#f2ede2', 6) + `<rect class="bk-window" x="9" y="43" width="46" height="32" rx="4" fill="#3d3a38"/>` + `<path d="M22 66h20l-3 6H25Z" fill="#7fb0c0"/><path class="bk-turn" d="M22 66q10-14 20 0Z" fill="#fffaf0"/>` + `<circle cx="67" cy="51" r="5" fill="#8a8278"/><circle cx="67" cy="66" r="5" fill="#8a8278"/>` + box(9, 81, 10, 3, INK, 0) + box(61, 81, 10, 3, INK, 0),
  kettle: `<g class="bk-shake">${steam(16, 32)}<path d="M22 78l5-38h30l6 38Z" fill="#c9503a"/><path d="M27 48l-14-9 2 12 9 9Z" fill="#c9503a"/><path d="M57 44q17 0 15 15t-10 12" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>${box(29, 34, 26, 7, INK, 3)}</g>` + box(16, 77, 52, 7, INK, 3),
  suihan: steam(44, 32) + `<path d="M8 56q0-22 32-22t32 22v18q0 8-8 8H16q-8 0-8-8Z" fill="#fffaf0"/><path d="M8 56h64" stroke="#8a8278" stroke-width="4"/>` + box(28, 62, 24, 13, '#3d3a38', 3) + `<circle class="bk-lamp" cx="40" cy="68.500" r="3.500" fill="#8a8278"/>`,
  toaster: `<g class="bk-pop">${box(23, 26, 34, 34, '#c98b4b', 8)}${box(28, 31, 24, 30, '#efc98a', 5)}</g>` + box(8, 46, 64, 34, '#7fa9a0', 9) + ln('M20 52h40', '#4d766d', 4) + `<path class="bk-hot" d="M20 52h40" stroke="#4d766d" stroke-width="4" stroke-linecap="round"/>` + box(68, 56, 8, 9, INK, 2) + box(16, 80, 9, 4, INK, 0) + box(55, 80, 9, 4, INK, 0),
  dryer: `<g class="bk-shake"><path d="M22 20h36q15 0 15 14t-15 14H22Z" fill="#d86f8c"/><path d="M12 24h12v20H12Z" fill="${INK}"/><path d="M44 46h16l-3 32q-1 6-7 6t-6-6Z" fill="#d86f8c"/></g><g class="bk-steam">${ln('M8 26q-5-3-8 1M8 34H-3M8 42q-5 3-8-1', '#fffaf0', 4)}</g>`,
  kansou: box(8, 6, 64, 76, '#f2ede2', 7) + box(14, 12, 24, 9, '#c4bcae', 3) + `<circle class="bk-lamp" cx="62" cy="16.500" r="4" fill="#8a8278"/><circle cx="40" cy="50" r="24" fill="#8a949a"/><circle cx="40" cy="50" r="18" fill="#3b4a55"/><g class="bk-turn"><path d="M28 54q4-14 14-8t10 6q-4 12-14 11t-10-9Z" fill="#d86f8c"/><path d="M36 42q8-8 15 2l-8 7Z" fill="#f2c94c"/></g>`,
};
export const thing = (id: string): string => {
  const art = THINGS[id];
  if (!art) throw new Error(`no picture of ${id}`);
  return `<svg viewBox="0 0 80 84" aria-hidden="true">${art}</svg>`;
};

/** White eyes in the dark. The pupils go where the noise was (--lx, --ly). */
const eyes = (x: number, y: number, gap: number, r: number) =>
  `<g class="bk-eyes">${[x, x + gap].map((cx) => `<circle cx="${cx}" cy="${y}" r="${r}" fill="#fffaf0"/><circle class="bk-pupil" cx="${cx}" cy="${y}" r="${r * 0.45}" fill="#0c0f16"/>`).join('')}</g>`;

/** Everybody differs in head, nose and hair. Drawn from the waist up; the things of the room stand before them. */
export const PEOPLE: Readonly<Record<Room, string>> = {
  // A girl flat on her front with a telephone, hair all over the bedding.
  ue: `<svg viewBox="0 0 150 90" aria-hidden="true"><g class="bk-lit"><path d="M0 90q8-34 62-32 60-10 88 32Z" fill="#c9b3dd"/><path d="M42 74q-8-42 26-46 34-2 32 34l4 20-20-6-24 4Z" fill="#3a2418"/><path d="M54 48q2-13 18-13t18 13q0 22-18 22T54 48Z" fill="#e8b48c"/><path d="M52 47q10-3 14-13 8 11 26 12-3-19-22-19T52 47Z" fill="#3a2418"/><path d="M62 50h7M77 50h7" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M73 52l-3 7h4M69 64h7" stroke="${INK}" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M96 82l10-18" stroke="#e8b48c" stroke-width="9" stroke-linecap="round"/><rect x="100" y="40" width="17" height="28" rx="3" transform="rotate(14 108 54)" fill="${INK}"/></g>${eyes(65, 51, 16, 6)}</svg>`,
  // Grandmother with a bun, long jaw and glasses; a cat beside her that has seen worse.
  ima: `<svg viewBox="0 0 150 90" aria-hidden="true"><g class="bk-lit"><path d="M22 90q0-28 30-30t32 30Z" fill="#4d7a5a"/><circle cx="52" cy="9" r="9" fill="#d9d5cc"/><path d="M34 34q0-20 18-20t18 20l-3 20q-5 13-15 13T37 54Z" fill="#dba27a"/><path d="M32 36q0-24 20-24t20 24q-8-12-20-12T32 36Z" fill="#d9d5cc"/><g fill="none" stroke="${INK}" stroke-width="2.500"><circle cx="44" cy="39" r="6.500"/><circle cx="60" cy="39" r="6.500"/><path d="M50.500 39h3M52 43q5 7-1 8M46 58q6-4 12 0" stroke-linecap="round"/></g><path d="M42 39h4M58 39h4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M102 90q-4-30 2-36l2-14 10 8h8l10-8 2 14q6 8 2 36Z" fill="#e0a052"/><path d="M112 57l5 2M128 57l-5 2M119 63h3" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>${eyes(44, 39, 16, 6)}${eyes(114, 57, 12, 5)}</svg>`,
  // Father, square head and a beard, an apron with one pocket.
  daidokoro: `<svg viewBox="0 0 150 90" aria-hidden="true"><g class="bk-lit"><path d="M44 90q0-22 31-22t31 22Z" fill="#33577a"/><path d="M60 68h30v22H60Z" fill="#fffaf0"/><path d="M53 18h44v32q0 22-22 22T53 50Z" fill="#c98a62"/><path d="M53 44q6 6 14 2 8-4 16 0 8 4 14-2v8q0 24-22 24T53 52Z" fill="#2a211c"/><path d="M50 26q-2-20 14-20 12-6 22 0 14 0 14 20-9-8-25-8t-25 8Z" fill="#2a211c"/><path d="M61 30h9M80 30h9" stroke="#2a211c" stroke-width="4" stroke-linecap="round"/><circle cx="66" cy="36" r="2.500" fill="${INK}"/><circle cx="84" cy="36" r="2.500" fill="${INK}"/><path d="M72 36q-5 9 3 9t3-9" fill="#b37449"/><path d="M69 55h12" stroke="#f0d9c0" stroke-width="3" stroke-linecap="round"/></g>${eyes(66, 36, 18, 7)}</svg>`,
  // Grandfather in the bath, a head like an egg, a towel on top.
  senmen: `<svg viewBox="0 0 150 90" aria-hidden="true"><g class="bk-lit"><path d="M30 60q-4-52 26-52t26 52Z" fill="#e6ab86"/><path d="M34 14q22-14 44 0l-2 8H36Z" fill="#fffaf0"/><path d="M36 18h40" stroke="#4a8fb0" stroke-width="3"/><path d="M43 34q4-4 8 0M61 34q4-4 8 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M56 36q-7 10 1 10M44 52q12 7 24 0" stroke="${INK}" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M40 47q8-4 14 1 8-5 16-1" stroke="#d9d5cc" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M6 58h110v32H12Z" fill="#f7f3ea"/><path d="M2 54h118v9H2Z" fill="#8fc4cf"/><path d="M96 54q0-8 8-8t9 5q8-1 7 3Z" fill="#fffaf0"/></g>${eyes(47, 34, 18, 6.5)}</svg>`,
};

/** What hangs on the wall where a room is high enough (not on phones). Next door the lights stay on. */
const neighbour = (h: number) => `<svg viewBox="0 0 110 ${h}" aria-hidden="true"><rect width="110" height="${h}" fill="#fffaf0"/><rect x="7" y="7" width="96" height="${h - 14}" fill="#223056"/><path d="M34 ${h - 7}V46l26-20 26 20v${h - 53}Z" fill="#121a30"/><rect x="48" y="52" width="11" height="12" fill="#f2c94c"/><rect x="64" y="52" width="11" height="12" fill="#f2c94c"/><path d="M55 7v${h - 14}" stroke="#fffaf0" stroke-width="5"/></svg>`;
export const WALLS: Readonly<Record<Room, string>> = {
  ue: neighbour(90),
  ima: `<svg viewBox="0 0 110 90" aria-hidden="true"><circle cx="72" cy="44" r="32" fill="#8a5a34"/><circle cx="72" cy="44" r="25" fill="#fffaf0"/><path d="M72 28v16l11 7" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  daidokoro: `<svg viewBox="0 0 110 90" aria-hidden="true"><path d="M4 66h102v7H4Z" fill="#8a5a34"/><path d="M12 42h30v24H12Z" fill="#b8402f"/><path d="M8 38h38v6H8ZM23 31h8v7h-8Z" fill="${INK}"/><path d="M54 48h12v18H54ZM71 40h12v26H71ZM88 50h12v16H88Z" fill="#fffaf0"/><path d="M53 43h14v6H53ZM70 35h14v6H70ZM87 45h14v6H87Z" fill="#2f7a68"/></svg>`,
  senmen: neighbour(76),
};
