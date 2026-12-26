/** The desk of /tools/riseki/ as pieces of SVG: the tortoise (the same as on his stamps, stamps/sheet.js) and what lies in his way. */
import type { ThingId } from '../lib/riseki';

const INK = '#2a2118';
const SKIN = '#a9b665';
const SHELL = '#8a5a34';
const PLATE = '#b8813f';
const L = `stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;
const T = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

const leg = (x: number, name: string) =>
  `<g data-leg="${name}" style="transform-origin:${x}px 226px"><path d="M${x - 17} 228L${x - 20} 258Q${x - 20} 265 ${x - 12} 265H${x + 14}Q${x + 21} 265 ${x + 20} 257L${x + 17} 228Z" fill="${SKIN}" ${L}/><path d="M${x - 7} 259v5M${x + 5} 259v5" ${L} style="stroke-width:4"/></g>`;
/** He stands with his feet at (0, 0), 300 wide, looking to the right. The far legs are behind the near ones. */
export const TORTOISE = `<g transform="translate(-160 -265)">
<path d="M78 232L44 248 80 250Z" fill="${SKIN}" ${L}/>
<g opacity=".999">${leg(122, 'b')}${leg(190, 'a')}</g>${leg(92, 'a')}${leg(220, 'b')}
<g data-head><path d="M236 226C269 226 264 230 276 198" fill="none" stroke="${INK}" stroke-width="45" stroke-linecap="round"/><path d="M236 226C269 226 264 230 276 198" fill="none" stroke="${SKIN}" stroke-width="31" stroke-linecap="round"/><path d="M258 194C256 164 288 158 308 170C330 182 330 204 312 212C294 218 262 218 258 194Z" fill="${SKIN}" ${L}/><path d="M296 203q14-1 26-6" fill="none" ${L} style="stroke-width:5"/><g data-eye="open"><circle cx="296" cy="185" r="9" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="298.4" cy="186" r="5.2" fill="${INK}"/><path d="M286 179h20" ${L} style="stroke-width:5"/></g><path data-eye="shut" d="M287 185q9 7 18 0" fill="none" ${L} style="stroke-width:5.5;display:none"/><circle cx="318" cy="187" r="2" fill="${INK}"/></g>
<path d="M64 240C62 168 104 128 158 128S254 168 252 240C250 252 66 252 64 240Z" fill="${SHELL}" ${L}/><path d="M132 150H184L200 190 158 214 116 190Z" fill="${PLATE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M116 190L76 204M200 190L240 204M158 214V240M132 150L118 138M184 150L198 138" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M58 240Q158 262 258 240" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="M58 240Q158 262 258 240" fill="none" stroke="${PLATE}" stroke-width="9" stroke-linecap="round"/>
<g data-note style="display:none" transform="rotate(-9 110 180)"><path d="M84 152h52v50h-52z" fill="#ffd21f" ${L} style="stroke-width:5"/><path d="M94 168h32M94 182h22" ${L} style="stroke-width:4"/></g></g>`;

/** Feet of every thing at (0, 0), about 60 to 110 wide. */
export const THING: Readonly<Record<ThingId, string>> = {
  keshigomu: `<path d="M-34 0V-24H34V0Z" fill="#fffaf0" ${T}/><path d="M-14-26H36V1H-14Z" fill="#2f63b0" ${T}/><path d="M-14-17H36" stroke="#fff" stroke-width="5"/><path d="M-34-24q-4 12 0 24" fill="none" ${T}/>`,
  yunomi: `<path d="M-20-46H20L17-4Q16 0 11 0H-11Q-16 0-17-4Z" fill="#c4d3cb" ${T}/><path d="M-19-32H19" stroke="#2f7a5f" stroke-width="5"/><path data-steam d="M-7-56q-6-8 0-15M7-56q6-8 0-15" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  fusen: `<path d="M-32 0V-5H30L36-1V0Z" fill="#ffd21f" ${T}/><path d="M-30-5Q-34-13-26-16L-20-5Z" fill="#ffe77a" ${T}/>`,
  clip: [-34, -10, 14, 36].map((x, i) => `<path d="M${x - 8} ${-3 - (i % 2)}h14a3 3 0 0 0 0-6h-16a4 4 0 0 0 0 8" fill="none" stroke="${INK}" stroke-width="2.6"/>`).join(''),
  koyomi: `<path d="M-40 0L-30-74H34L44 0Z" fill="#cf3f2b" ${T}/><path d="M-31-4L-24-60H28L35-4Z" fill="#fffaf0" ${T}/><path d="M-16-30h9M-2-30h9M12-30h9M-18-18h9M-3-18h9M13-18h9" stroke="${INK}" stroke-width="5"/><path d="M-22-48H26" stroke="#cf3f2b" stroke-width="6"/><path d="M-20-80v12M0-80v12M20-80v12" ${T}/>`,
  denwa: `<path d="M-44 0L-36-34H36L44 0Z" fill="#33414f" ${T}/><path d="M-20-30H26L32-6H-24Z" fill="#8fa3b0" ${T}/><path d="M-10-22h7M4-22h7M18-22h7M-12-13h7M4-13h7M20-13h7" stroke="${INK}" stroke-width="5"/><path d="M-50-38q0-16 18-14h64q18-2 18 14-10 6-18 0l-2-3h-60l-2 3q-8 6-18 0Z" fill="#33414f" ${T}/>`,
  saboten: `<path d="M-13-24C-19-70-14-84 0-84S19-70 13-24Z" fill="#3f8f5a" ${T}/><path d="M13-44c16 2 18-8 17-20M-13-36c-16 0-17-8-16-18" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M13-44c16 2 18-8 17-20M-13-36c-16 0-17-8-16-18" fill="none" stroke="#3f8f5a" stroke-width="8" stroke-linecap="round"/><path d="M-5-72v6M5-64v6M-4-52v6M6-42v6M-6-36v6" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round"/><path d="M-20-24H20L15 0H-15Z" fill="#d98f78" ${T}/><circle cx="2" cy="-87" r="6" fill="#ff7fa5" ${T}/>`,
  mikan: `<path d="M0-40C24-40 32-28 30-16 28-4 16 0 0 0S-28-4-30-16C-32-28-24-40 0-40Z" fill="#f08a24" ${T}/><path d="M-20-24q3-8 12-10" stroke="#ffd9a8" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M0-39q6-12 18-10-4 11-18 10Z" fill="#3f8f5a" ${T}/>`,
  hon: `<path d="M-50 0V-15H50V0Z" fill="#2f7a5f" ${T}/><path d="M-46-15V-30H38V-15Z" fill="#cf3f2b" ${T}/><path d="M-38-30V-43H44V-30Z" fill="#20325c" ${T}/><path d="M34-13H50V-3H34ZM-46-28H-36V-18H-46Z" fill="#fffaf0"/><path d="M-20-37h34" stroke="#ffd21f" stroke-width="4"/>`,
  megane: `<path d="M-46-18Q-40-34-10-30M46-18Q50-36 24-32" fill="none" ${T}/><path d="M-46-20H-6V-10Q-8 0-26 0T-46-10ZM6-20H46V-10Q44 0 26 0T6-10Z" fill="#dff0f4" fill-opacity=".8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-6-15Q0-20 6-15" fill="none" stroke="${INK}" stroke-width="5"/><path d="M-37-7l8-8M15-7l8-8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  keyboard: `<path d="M-58 0L-54-12H54L58 0Z" fill="#e9e4d8" ${T}/>${[-44, -29, -14, 1, 16, 31].map((x, i) => `<path d="M${x}-10v-4h12v4Z" fill="${i === 3 ? '#cf3f2b' : '#fffaf0'}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`).join('')}`,
  kagami: `<path d="M-30-92H30Q36-92 36-86V-6H-36V-86Q-36-92-30-92Z" fill="#8a5a34" ${T}/><path d="M-27-83H27V-14H-27Z" fill="#cfe6ea" stroke="${INK}" stroke-width="2.6"/><g transform="translate(6 -15)"><path d="M12-8C10-34-24-34-25-8Z" fill="${SHELL}" stroke="${INK}" stroke-width="3"/><path d="M-20-9Q-28-8-26-20" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M-20-9Q-28-8-26-20" fill="none" stroke="${SKIN}" stroke-width="7" stroke-linecap="round"/><circle cx="-27" cy="-21" r="1.7" fill="${INK}"/><path d="M-16-4v3M6-4v3" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g><path d="M8-80L-22-50M18-78L-4-56" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/><path d="M-44 0V-7H44V0Z" fill="#8a5a34" ${T}/>`,
  wagomu: `<path d="M-32-2C-40-12 6-16 26-10S36 1 8 0-26 2-32-2Z" fill="none" stroke="${INK}" stroke-width="9"/><path d="M-32-2C-40-12 6-16 26-10S36 1 8 0-26 2-32-2Z" fill="none" stroke="#e39a4c" stroke-width="4.6"/>`,
};
/** The cushion, its middle at (0, 0). */
export const CUSHION = `<path d="M-74 0C-82-8-80-22-70-24-30-18 30-18 70-24 80-22 82-8 74 0Z" fill="#ffd21f" ${T}/><path d="M-78-14q-10-2-13 4M78-14q10-2 13 4" fill="none" ${T}/><circle cx="0" cy="-12" r="4" fill="${INK}"/>`;
/** One sheet he has dealt with, and the stamp in his care. */
export const sheet = (i: number) => `<path d="M${-30 + ((i * 7) % 9)} ${-i * 5}h58l6 5h-68Z" fill="#fffaf0" stroke="${INK}" stroke-width="2"/>`;
export const STAMP = `<g data-stamp><path d="M-15 0V-9H15V0Z" fill="#cf3f2b" ${T}/><path d="M-6-9L-4-22Q-10-34 0-35T4-22L6-9Z" fill="#8a5a34" ${T}/></g>`;
