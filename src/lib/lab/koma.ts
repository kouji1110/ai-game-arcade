/**
 * What a question of 実験室 is about, in two to four small pictures (240×160 each; Koma.astro). A visitor
 * wrote that the questions were hard to understand: they were one long paragraph each. The words under the
 * pictures are `ask.steps` in list.ts. A picture shows the situation and never how it ends.
 */
import { capPerson, catPerson } from './nengajo-people';
import { SHAPES } from './janken';
import { bucho } from './mochi-kame';

const INK = '#0f1014';
const HI = '#ffe500';
const GREY = '#8a8d99';
const PALE = '#dcdee5';
const WHITE = '#fff';
const EDGE = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
type P = readonly [number, number];

/** Somebody standing with their feet at (x, y). `hand` = where the right hand is, from the shoulder. */
const man = (x: number, y: number, f: string = INK, k = 1, hand?: P) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${hand ? `<path d="M8 -36L${8 + hand[0]} ${-36 + hand[1]}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M8 -36L${8 + hand[0]} ${-36 + hand[1]}" stroke="${f}" stroke-width="6" stroke-linecap="round"/>` : ''}<rect x="-14" y="-44" width="28" height="44" rx="12" fill="${f}" ${EDGE}/><circle cy="-60" r="12" fill="${f}" ${EDGE}/></g>`;
const arrow = (d: string, tip: P, turn: number, w = 6, c = INK) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M-13 -10L2 0L-13 10" transform="translate(${tip[0]} ${tip[1]}) rotate(${turn})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const word = (x: number, y: number, s: number, t: string, f = INK) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="${f}">${t}</text>`;
const box = (x: number, y: number, w: number, h: number, f: string, r = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${EDGE}/>`;
/** A daikon hanging by its leaves from (x, y), about a hundred long; `fat` less than 1 when it has dried. */
const radish = (x: number, y: number, turn = 0, k = 1, line = INK, fat = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"><path d="M0 0Q-15 -14 -17 -24M0 0V-26M0 0Q15 -14 17 -24" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${-16 * fat} 6Q0 -6 ${16 * fat} 6C${24 * fat} 30 ${22 * fat} 62 ${15 * fat} 84Q${8 * fat} 98 0 108Q${-8 * fat} 98 ${-15 * fat} 84C${-22 * fat} 62 ${-24 * fat} 30 ${-16 * fat} 6Z" fill="${WHITE}" stroke="${line === GREY ? INK : line}" stroke-width="5" stroke-linejoin="round"/>${fat < 1 ? `<path d="M-5 30l9 6M-5 52l8 5" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/>` : ''}</g>`;
const aim = (x: number, y: number, r: number) => `<path d="M${x} ${y}V140" stroke="${INK}" stroke-width="6"/><circle cx="${x}" cy="${y}" r="${r}" fill="${WHITE}" ${EDGE}/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="${HI}" ${EDGE}/>`;
/** Somebody with a snowball in the hand, and how many of ten hit. */
const thrower = (x: number, name: string, n: string) => `<path d="M${x - 15} 140v-24q0-16 15-16t15 16v24z" fill="${name === '妹' ? HI : GREY}" ${EDGE}/><circle cx="${x}" cy="86" r="14" fill="${WHITE}" ${EDGE}/><circle cx="${x + 22}" cy="100" r="7" fill="${WHITE}" stroke="${INK}" stroke-width="3.500"/>${word(x, 28, 20, name)}${word(x, 60, 30, n)}`;
/** An あみだくじ seen whole: eight uprights from y0 to y1, and the rungs given as [gap, height]. */
const amida = (y0: number, y1: number, rungs: readonly P[]) =>
  `<path d="${Array.from({ length: 8 }, (_, i) => `M${22 + i * 28} ${y0}V${y1}`).join('')}${rungs.map(([g, y]) => `M${22 + g * 28} ${y}h28`).join('')}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
const RUNGS_10: readonly P[] = [[3, 34], [0, 43], [5, 52], [2, 61], [6, 70], [1, 79], [4, 88], [0, 97], [3, 106], [5, 115]];
/** The eight places to start from, one of them chosen. */
const knobs = (mine: number) => Array.from({ length: 8 }, (_, i) => `<circle cx="${22 + i * 28}" cy="30" r="10" fill="${i === mine ? INK : WHITE}" stroke="${INK}" stroke-width="4"/>`).join('');
const prize = (y: number) => `<circle cx="22" cy="${y}" r="15" fill="${HI}" ${EDGE}/>${word(22, y + 6, 18, '当')}`;
/** The earth, and a cord laid along `d`. */
const globe = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) scale(${r / 50})"><circle r="50" fill="#bfe3f0"/><path d="M-34-28q14-16 26-8t-4 18-4 20-12 6-16-18zM4 6q10-8 20 0t2 22-14 12-6-16-2-18zM12-34q14 0 20 12t-10 6-10-18z" fill="#6fae54"/></g>`;
const ropeAt = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${HI}" stroke-width="6" stroke-linecap="round"/>`;
const floor = (y = 140) => `<path d="M0 ${y}H240" stroke="${INK}" stroke-width="5"/>`;
const grid = (n: number, m: number, draw: (col: number, row: number, i: number) => string) => Array.from({ length: n * m }, (_, i) => draw(i % n, Math.floor(i / n), i)).join('');
const cross = (x: number, y: number, r: number, w = 10) => `<path d="M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`;
const coin = (x: number, y: number, face: string, r = 22, f = WHITE) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${EDGE}/>${word(x, y + r * 0.42, r * 1.15, face)}`;
const rain = (x0: number, x1: number, y0: number, y1: number) => {
  let d = '';
  for (let y = y0, r = 0; y < y1; y += 24, r++) for (let x = x0 + (r % 2) * 13; x < x1; x += 26) d += `M${x} ${y}l-4 12`;
  return `<path d="${d}" stroke="${GREY}" stroke-width="4" stroke-linecap="round"/>`;
};
const umbrella = (x: number, y: number, k = 1, f = HI) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0V44q0 9-9 9" fill="none" ${EDGE}/><path d="M-36 6a36 32 0 0 1 72 0q-9-8-18 0q-9-8-18 0q-9-8-18 0q-9-8-18 0z" fill="${f}" ${EDGE}/></g>`;
const shut = (x: number, y: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-52V6q0 7 7 7" fill="none" ${EDGE}/><path d="M-8-40h16L0 0z" fill="${HI}" ${EDGE}/></g>`;
const house = (x: number, y: number) => `<path d="M${x} ${y}v-42l30-28 30 28v42z" fill="${WHITE}" ${EDGE}/><rect x="${x + 21}" y="${y - 30}" width="18" height="30" fill="${INK}"/>`;
const office = (x: number, y: number) => box(x, y - 88, 54, 88, GREY, 2) + grid(2, 3, (c, r) => `<rect x="${x + 11 + c * 19}" y="${y - 76 + r * 21}" width="13" height="12" fill="${WHITE}"/>`) + `<rect x="${x + 19}" y="${y - 16}" width="16" height="16" fill="${INK}"/>`;
const busOf = (x: number, y: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${box(0, -46, 74, 40, HI, 9)}<path d="M10-36h14v13H10zM30-36h14v13H30zM50-36h14v13H50z" fill="${INK}"/><circle cx="18" cy="-6" r="8" fill="${INK}"/><circle cx="56" cy="-6" r="8" fill="${INK}"/></g>`;
const gift = (x: number, y: number, f: string, tie: string, s = 38) => `${box(x - s / 2, y - s, s, s, f, 5)}<path d="M${x} ${y - s}v${s}M${x - s / 2} ${y - s / 2}h${s}" stroke="${tie}" stroke-width="6"/><path d="M${x} ${y - s}q-16-16-17-3q1 6 17 3q16-16 17-3q-1 6-17 3" fill="none" ${EDGE}/>`;
const card = (x: number, y: number, t: string, f = WHITE, turn = 0, w = 36, h = 50) => `<g transform="translate(${x} ${y}) rotate(${turn})">${box(-w / 2, -h / 2, w, h, f, 6)}${word(0, 9, 26, t)}</g>`;
const mikan = (x: number, y: number, r: number) => `<ellipse cx="${x}" cy="${y - r * 0.88}" rx="${r}" ry="${r * 0.88}" fill="#ff9412" ${EDGE}/><path d="M${x} ${y - r * 1.76}q${r * 0.3} ${-r * 0.45} ${r * 0.75} ${-r * 0.12}q${-r * 0.3} ${r * 0.3} ${-r * 0.75} ${r * 0.12}z" fill="#2f7d32"/>`;
/** An おみくじ slip with its foot at (x, y); the lucky one is yellow and says so. */
const slip = (x: number, y: number, lucky = false, k = 1, turn = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${box(-13, -58, 26, 58, lucky ? HI : WHITE, 3)}${lucky ? word(0, -34, 19, '大') + word(0, -12, 19, '吉') : `<path d="M0-46v34" stroke="${GREY}" stroke-width="4" stroke-linecap="round"/>`}</g>`;
const belt = `<rect x="-20" y="112" width="280" height="26" rx="13" fill="${INK}"/>${[10, 45, 80, 115, 150, 185, 220].map((x) => `<circle cx="${x}" cy="125" r="6" fill="${GREY}"/>`).join('')}`;

const door = (x: number, f: string, t = '') => `${box(x, 30, 56, 110, f, 3)}<circle cx="${x + 45}" cy="90" r="4.500" fill="${INK}"/>${t ? word(x + 27, 82, 34, t) : ''}`;
const open = (x: number) => `<rect x="${x}" y="30" width="56" height="110" fill="${INK}" ${EDGE}/><path d="M${x} 30l-20 8v112l20-10z" fill="${PALE}" ${EDGE}/>${['は', 'ず', 'れ'].map((t, i) => word(x + 30, 68 + i * 27, 24, t, WHITE)).join('')}`;

/** A small world of squares: which are alive is worked out nowhere, it only has to look like one. */
const ALIVE = '0010011000011000100100011010010001100110001000110010';
const cells = (x0: number, y0: number, n: number, m: number, s: number, change = -1) =>
  grid(n, m, (c, r, i) => `<rect x="${x0 + c * s}" y="${y0 + r * s}" width="${s - 2}" height="${s - 2}" fill="${i === change ? HI : ALIVE[(i * 7 + r) % ALIVE.length] === '1' ? INK : '#e9ebf0'}"${i === change ? ` ${EDGE.replace('"5"', '"4"')}` : ''}/>`);
const coins = (x: number, n: number, f: string) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${128 - i * 11}" rx="25" ry="9" fill="${f}" stroke="${INK}" stroke-width="4"/>`).join('');
/** A pile of coins that gets lower from left to right. */
const loses = (t: string, f: string) => `${floor()}${box(14, 14, 50, 50, f, 12)}${word(39, 51, 34, t)}${coins(100, 7, HI)}${coins(155, 5, HI)}${coins(210, 3, HI)}`;
const paper = (x: number, y: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${box(-24, -34, 48, 68, WHITE, 4)}${[1, 2, 3].map((n) => `${word(-11, -11 + (n - 1) * 20, 16, String(n))}<path d="M1 ${-17 + (n - 1) * 20}h13" stroke="${n === 1 ? INK : GREY}" stroke-width="6"/>`).join('')}</g>`;
const link = (a: P, b: P, c = INK) => `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${c}" stroke-width="5"/>`;
const dot = (p: P, f: string, r = 13) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${f}" ${EDGE}/>`;
const roads = (cut: boolean) => `<path d="M34 80L120 24L206 80L120 136Z" fill="none" stroke="${INK}" stroke-width="24" stroke-linejoin="round"/><path d="M34 80L120 24L206 80L120 136Z" fill="none" stroke="${PALE}" stroke-width="14" stroke-linejoin="round"/>${cut ? `<path d="M120 30V130" stroke="${INK}" stroke-width="24"/><path d="M120 24V136" stroke="${HI}" stroke-width="14"/>` : ''}`;
const town = `<path d="M6 100V72l22-20 22 20v28z" fill="${WHITE}" ${EDGE}/><rect x="192" y="48" width="40" height="54" fill="${GREY}" ${EDGE}/><path d="M202 60h7v9h-7zM215 60h7v9h-7zM202 77h7v9h-7zM215 77h7v9h-7z" fill="${WHITE}"/>`;
const car = (x: number, y: number, turn: number) => `<rect x="-9" y="-5" width="18" height="10" rx="4" fill="${INK}" transform="translate(${x} ${y}) rotate(${turn})"/>`;
/** The ant from above, its head towards `turn`. */
const ant = (x: number, y: number, turn: number, k = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"><path d="M-15-9L0-1L15-9M-17 2H17M-15 14L0 3L15 14M-3-17L-8-25M3-17L8-25" fill="none" stroke="${GREY}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><ellipse cy="15" rx="7" ry="10" fill="${GREY}"/><circle r="4.500" fill="${GREY}"/><circle cy="-12" r="6" fill="${GREY}"/></g>`;
const bend = (from: string, to: string, right: boolean) => `${[0, 1, 2].map((i) => box(21 + i * 66, 47, 66, 66, i === 1 ? from : WHITE, 0)).join('')}${ant(120, 82, 0, 1.25)}${right ? arrow('M120 34Q122 14 160 14H186V30', [186, 36], 90) : arrow('M120 34Q118 14 80 14H54V30', [54, 36], 90)}<g>${box(right ? 24 : 176, 122, 32, 32, from, 0)}${arrow(right ? 'M68 138H98' : 'M170 138H142', right ? [100, 138] : [140, 138], right ? 0 : 180, 5)}${box(right ? 112 : 96, 122, 32, 32, to, 0)}</g>`;
const ball = (x: number, y: number, f: string, r = 17) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${WHITE}"/><path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0z" fill="${f}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" ${EDGE}/><path d="M${x - r} ${y}h${2 * r}" stroke="${INK}" stroke-width="4"/>`;
const seat = (x: number, y: number, f: string) => box(x, y, 30, 24, f, 6);
const net = (x: number, faces: string, f: string, ink: string) => grid(2, 3, (c, r, i) => `${box(x + c * 31, 14 + r * 38, 31, 38, f, 3)}${word(x + 15.5 + c * 31, 42 + r * 38, 25, faces[i]!, ink)}`);
const die = (x: number, y: number, t: string, f: string, turn = 0, s = 50, ink = INK) => `<g transform="translate(${x} ${y}) rotate(${turn})">${box(-s / 2, -s / 2, s, s, f, 10)}${word(0, s * 0.27, s * 0.72, t, ink)}</g>`;
const noodle = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#b5a68f" stroke-width="6" stroke-linecap="round"/>`;
/** Boards seen from above, three lines the same distance apart. */
const boards = `<rect width="240" height="160" fill="#ecd3ad"/><path d="M0 40H240M0 88H240M0 136H240" stroke="#8a6239" stroke-width="4"/>`;
const bowl = `<path d="M20 74h200q-6 70-64 76H84Q26 144 20 74z" fill="${HI}" ${EDGE}/>`;
const lift = (floorNo: number, extra = '') => `${box(70, 8, 100, 144, WHITE, 2)}${Array.from({ length: 9 }, (_, i) => `<path d="M70 ${22.4 + i * 14.4}h100" stroke="${GREY}" stroke-width="2"/>`).join('')}<rect x="106" y="10" width="28" height="140" fill="${GREY}"/><rect x="108" y="${152 - floorNo * 14.4 + 1}" width="24" height="13" rx="3" fill="${HI}" stroke="${INK}" stroke-width="3"/>${extra}`;
const crowd = (hit: (i: number) => boolean) => grid(11, 5, (c, r, i) => `<g transform="translate(${20 + c * 20} ${20 + r * 30})"><circle r="5.500" cy="-5" fill="${hit(i) ? HI : GREY}"${hit(i) ? ` stroke="${INK}" stroke-width="3"` : ''}/><rect x="-7" y="1" width="14" height="14" rx="5" fill="${hit(i) ? HI : GREY}"${hit(i) ? ` stroke="${INK}" stroke-width="3"` : ''}/></g>`);
const strip = (sign: string, f: string) => `${box(-26, -44, 52, 88, WHITE, 10)}<rect x="-13" y="-30" width="26" height="34" rx="5" fill="${f}" stroke="${INK}" stroke-width="4"/>${word(0, -4, 27, sign)}`;

/** A peg with the rings that went on it. */
const peg = (x: number, y: number, n: number) => `<path d="M${x} ${y}v-58" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>${Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y - 5 - i * 7}" rx="19" ry="5" fill="none" stroke="${INK}" stroke-width="7"/><ellipse cx="${x}" cy="${y - 5 - i * 7}" rx="19" ry="5" fill="none" stroke="${HI}" stroke-width="3"/>`).join('')}`;
const bubble = (x: number, t: string, f: string, ink = INK) => `${box(x - 36, 10, 72, 36, f, 16)}<path d="M${x - 6} 46l6 11 8-11" fill="${f}" ${EDGE}/>${word(x, 36, 20, t, ink)}`;

/** A hand of じゃんけん, its middle at (x, y). */
const fist = (x: number, y: number, h: number, f: string, k = 1) => `<g transform="translate(${x} ${y}) scale(${k * 1.15})"><g fill="${INK}" stroke="${INK}" stroke-width="8">${SHAPES[h]!.body}</g><g fill="${f}">${SHAPES[h]!.body}</g><g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${SHAPES[h]!.lines}</g></g>`;
/** The two of 「年賀状」 standing over the floor, and a card between them: whole, or only its place. */
const nengaPeople = `<g transform="translate(6 80) scale(1.4)">${catPerson()}</g><g transform="translate(167 80) scale(1.4)">${capPerson()}</g>`;
const hagaki = (x: number, y: number, gone = false) =>
  gone ? `<rect x="${x}" y="${y}" width="34" height="48" rx="4" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="8 7"/>` : `${box(x, y, 34, 48, WHITE, 4)}<rect x="${x + 6}" y="${y + 6}" width="8" height="10" fill="${INK}"/><path d="M${x + 23} ${y + 10}v28" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
/** 部長 walking to the right, feet at (x, y). */
const kame = (x: number, y: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${-k} ${k}) translate(31 0)">${bucho}</g>`;
/** A mochi from x to x + w with its top on y. */
const mochiAt = (x: number, y: number, w: number) => `<path d="M${x + 14} ${y}Q${x + w / 2} ${y + 6} ${x + w - 14} ${y}a14 14 0 0 1 0 28Q${x + w / 2} ${y + 22} ${x + 14} ${y + 28}a14 14 0 0 1 0-28Z" fill="${WHITE}" ${EDGE}/>`;

const KOMA: Record<string, readonly string[]> = {
  nengajo: [
    `${nengaPeople}${hagaki(58, 14)}${hagaki(148, 14)}${arrow('M98 30H136', [139, 30], 0, 5)}${arrow('M142 54H104', [101, 54], 180, 5)}${word(120, 154, 22, '毎年')}`,
    `${hagaki(34, 42)}${arrow('M84 66H150', [154, 66], 0)}${hagaki(172, 42)}${word(52, 124, 22, 'もらった')}${word(188, 124, 22, '次の年')}${word(188, 150, 22, '出す')}`,
    `${nengaPeople}${hagaki(58, 14)}${hagaki(148, 14, true)}${arrow('M98 38H136', [139, 38], 0, 5)}${word(120, 154, 22, '1回だけ')}`,
  ],
  'monty-hall': [
    `${floor()}${[22, 92, 162].map((x) => door(x, WHITE, '？')).join('')}`,
    `${floor()}${door(22, HI)}${door(92, WHITE)}${door(162, WHITE)}${man(66, 154, WHITE, 0.95, [-22, -20])}`,
    `${floor()}${door(12, HI)}${open(112)}${door(178, WHITE)}${man(88, 154, INK, 0.95, [18, -22])}`,
  ],
  life: [
    cells(12, 8, 9, 6, 24),
    `${cells(8, 40, 5, 5, 21)}${cells(130, 40, 5, 5, 21, 7)}${arrow('M92 24Q120 8 146 22', [150, 26], 40, 5)}`,
    `${[8, 130].map((x) => `${box(x, 40, 102, 102, PALE, 4)}${word(x + 51, 112, 60, '？')}${word(x + 51, 26, 18, '300回あと')}`).join('')}`,
  ],
  'make-make': [
    loses('A', WHITE),
    loses('B', PALE),
    `${floor()}${['A', 'B', 'B', 'A', 'B'].map((t, i) => `${box(12 + i * 44, 20, 36, 36, t === 'A' ? WHITE : PALE, 9)}${word(30 + i * 44, 47, 25, t)}`).join('')}${coins(62, 5, HI)}${arrow('M104 108H138', [142, 108], 0)}${word(186, 130, 58, '？')}`,
  ],
  tanjobi: [
    `${floor()}<path d="M170 140V26h50v114" fill="${INK}" ${EDGE}/>${man(38, 140, PALE)}${man(80, 140, WHITE)}${man(122, 140, GREY)}${arrow('M196 58H160', [156, 58], 180, 6, HI)}`,
    `${floor()}${man(56, 140, HI)}${man(120, 140, PALE)}${man(184, 140, HI)}${[56, 184].map((x) => `${box(x - 33, 8, 66, 36, WHITE, 8)}${word(x, 32, 15, '5月12日')}`).join('')}`,
  ],
  bus: [
    `${floor(112)}${[4, 84, 164].map((x) => busOf(x, 108, 0.92)).join('')}${word(120, 40, 24, '平均10分おき')}<path d="M44 140h80M124 140h80" stroke="${INK}" stroke-width="4"/><path d="M44 130v20M124 130v20M204 130v20" stroke="${INK}" stroke-width="4"/>`,
    `${floor(112)}${busOf(2, 108, 0.72)}${busOf(58, 108, 0.72)}${busOf(182, 108, 0.72)}${word(122, 40, 24, 'ばらばら')}<path d="M29 140H209" stroke="${INK}" stroke-width="4"/><path d="M29 130v20M85 130v20M209 130v20" stroke="${INK}" stroke-width="4"/>`,
    `${floor()}<path d="M62 140V40" ${EDGE}/><circle cx="62" cy="36" r="24" fill="${HI}" ${EDGE}/>${word(62, 43, 17, 'バス')}${man(124, 140, WHITE)}<circle cx="190" cy="66" r="30" fill="${WHITE}" ${EDGE}/><path d="M190 48v18l13 9" fill="none" ${EDGE}/>`,
  ],
  // The real votes of lib/lab/vote.ts (the first example): how many people wrote which order.
  senkyo: [
    ([['4人', 'カレー', 'すし', 'ラーメン'], ['3人', 'ラーメン', 'すし', 'カレー'], ['2人', 'すし', 'ラーメン', 'カレー']] as const).map(([n, ...foods], k) => {
      const x = 42 + k * 78;
      return `${word(x, 24, 21, n)}${box(x - 36, 34, 72, 110, WHITE, 5)}<rect x="${x - 33.5}" y="36.5" width="67" height="33" rx="3" fill="${k ? PALE : HI}"/>${foods.map((f, i) => word(x, 60 + i * 35, 15, f)).join('')}<path d="M${x - 34} 71h68M${x - 34} 107h68" stroke="${INK}" stroke-width="2"/>`;
    }).join(''),
    `${box(52, 12, 136, 132, WHITE, 6)}${(['1位', '2位', '3位'] as const).map((n, i) => `${word(88, 46 + i * 42, 24, n)}${i ? '' : `<rect x="122" y="20" width="58" height="34" rx="6" fill="${HI}"/>`}${word(151, 46 + i * 42, 24, `${2 - i}点`)}`).join('')}<path d="M54 58h132M54 100h132" stroke="${INK}" stroke-width="2"/>`,
    `${box(8, 30, 92, 46, HI, 8)}${word(54, 60, 21, 'カレー')}${word(120, 60, 20, '対')}${box(140, 30, 92, 46, WHITE, 8)}${word(186, 60, 19, 'ラーメン')}${box(84, 98, 72, 42, PALE, 8)}${word(120, 126, 21, 'すし')}${cross(120, 119, 22, 7)}`,
  ],
  tomodachi: [
    `${([[178, 30], [204, 82], [172, 132]] as const).map(([x, y]) => `${link([58, 80], [x, y])}${dot([x, y], WHITE, 22)}`).join('')}${dot([58, 80], HI, 28)}${word(58, 88, 21, '3人')}`,
    `${([[178, 30, 4], [204, 82, 1], [172, 132, 7]] as const).map(([x, y, n]) => `${link([58, 80], [x, y])}${dot([x, y], WHITE, 22)}${word(x, y + 7, 18, `${n}人`)}`).join('')}${dot([58, 80], HI, 28)}${word(58, 88, 21, '3人')}${word(54, 148, 18, '平均4人')}`,
  ],
  michi: [
    `${roads(false)}${town}${word(120, 78, 18, 'どちらも')}${word(120, 102, 24, '65分')}`,
    `${roads(false)}<path d="M34 80L120 24M120 136L206 80" stroke="${HI}" stroke-width="14"/>${town}${[[60, 63, -33], [78, 51, -33], [96, 39, -33], [146, 119, -33], [164, 107, -33], [182, 95, -33]].map(([x, y, t]) => car(x!, y!, t!)).join('')}${word(48, 34, 20, '渋滞')}${word(194, 142, 20, '渋滞')}`,
    `${roads(true)}${town}${box(84, 62, 72, 36, WHITE, 8)}${word(120, 88, 24, '0分')}`,
  ],
  hako: [
    `${grid(7, 4, (c, r, i) => `${box(9 + c * 32.500, 10 + r * 37, 27, 29, i === 9 ? HI : WHITE, 4)}`)}${card(120, 66, '37', HI, -6, 46, 56)}`,
    `${floor()}${grid(4, 3, (c, r, i) => box(104 + c * 33, 26 + r * 36, 28, 28, [0, 5, 6].includes(i) ? INK : WHITE, 4))}${man(54, 140, HI, 1.1, [34, -14])}`,
    `${[24, 62, 100, 138, 176, 214].map((x, i) => man(x, 122, i === 3 ? INK : WHITE, 0.9)).join('')}${cross(138, 30, 14)}${word(120, 150, 20, '全員の負け')}`,
  ],
  ari: [
    bend(WHITE, INK, true),
    bend(INK, WHITE, false),
    `${grid(9, 6, (c, r) => `<rect x="${5 + c * 26}" y="${2 + r * 26}" width="24" height="24" fill="${['14', '23', '24', '33', '35'].includes(`${r}${c}`) ? INK : '#e9ebf0'}"/>`)}${ant(147, 66, 90, 1)}${word(120, 146, 34, '1万歩').replace('<text', `<text stroke="${HI}" stroke-width="12" paint-order="stroke"`)}`,
  ],
  detarame: [
    `${box(18, 22, 96, 78, WHITE, 16)}${word(66, 78, 46, '左')}${box(126, 22, 96, 78, HI, 16)}${word(174, 78, 46, '右')}${'右左左右左右右右左左'.split('').map((t, i) => `<rect x="${18 + i * 20.700}" y="120" width="17" height="22" rx="4" fill="${t === '右' ? HI : WHITE}" stroke="${INK}" stroke-width="3"/>`).join('')}`,
    `${floor()}${box(20, 62, 84, 78, PALE, 12)}<circle cx="46" cy="92" r="8" fill="${INK}"/><circle cx="78" cy="92" r="8" fill="${INK}"/><path d="M46 116h32" ${EDGE}/><path d="M62 62V46" ${EDGE}/><path d="M112 78l18-16V16h98v66H132z" fill="${WHITE}" ${EDGE}/>${word(180, 44, 19, 'つぎは')}${word(180, 72, 25, '「右」')}`,
  ],
  gacha: [
    grid(5, 2, (c, r, i) => ball(30 + c * 45, 46 + r * 62, [INK, HI, GREY, '#ff9412', PALE][(i * 2 + r) % 5]!)) + grid(5, 2, (c, r, i) => word(30 + c * 45, 59 + r * 62, 13, String(i + 1))),
    `${floor()}${box(18, 14, 84, 74, WHITE, 26)}${ball(44, 66, HI, 13)}${ball(76, 66, GREY, 13)}${ball(60, 42, INK, 13)}${box(14, 84, 92, 56, INK, 10)}<circle cx="44" cy="112" r="14" fill="${PALE}"/><path d="M34 112h20" ${EDGE}/><rect x="68" y="108" width="28" height="22" rx="4" fill="${GREY}"/>${ball(146, 121, HI)}${ball(192, 121, HI)}${word(170, 84, 22, 'ダブり')}`,
  ],
  koukan: [
    `${floor()}${gift(44, 140, HI, INK, 40)}${gift(120, 140, WHITE, INK, 40)}${gift(196, 140, INK, HI, 40)}${arrow('M52 78Q120 6 184 62', [190, 68], 48)}${arrow('M186 84Q150 62 130 76', [126, 80], 140, 5)}`,
    `${floor()}${man(76, 140, WHITE, 1.15, [30, 8])}${gift(140, 140, HI, INK, 42)}${box(120, 14, 104, 46, WHITE, 12)}${word(172, 45, 21, 'わたしの')}`,
    `${grid(5, 2, (c, r) => man(20 + c * 18, 66 + r * 42, WHITE, 0.52))}${word(56, 148, 22, '10人')}<path d="M118 12V148" stroke="${INK}" stroke-width="4"/>${grid(10, 10, (c, r) => `<circle cx="${132 + c * 10.500}" cy="${20 + r * 10.500}" r="3.700" fill="${INK}"/>`)}${word(180, 148, 22, '100人')}`,
  ],
  seki: [
    `${grid(5, 3, (c, r, i) => seat(24 + c * 42, 14 + r * 30, i === 7 ? HI : WHITE))}${man(56, 156, HI, 0.8)}${word(96, 134, 27, '？')}${arrow('M86 114Q122 118 124 100', [124, 96], -90, 5)}`,
    `${grid(5, 3, (c, r, i) => seat(24 + c * 42, 14 + r * 30, i === 7 ? HI : i < 5 ? GREY : WHITE))}${man(122, 160, WHITE, 0.8)}${cross(123, 86, 9, 7)}${arrow('M146 124Q184 124 184 102', [184, 96], -90, 5)}`,
    `${grid(5, 3, (c, r, i) => seat(24 + c * 42, 14 + r * 30, i === 12 ? WHITE : GREY))}${man(120, 162, INK, 0.85)}${word(178, 140, 23, '100人め')}`,
  ],
  saikoro: [
    `${net(9, '333336', INK, WHITE).replaceAll(`stroke="${INK}"`, `stroke="${GREY}"`)}${net(89, '222555', WHITE, INK)}${net(169, '144444', HI, INK)}${[['黒', 40], ['白', 120], ['黄色', 200]].map(([t, x]) => word(+x!, 157, 17, String(t))).join('')}`,
    `${floor()}${man(52, 140, WHITE, 1, [22, -14])}${man(188, 140, GREY, 1)}${die(96, 74, '？', PALE, 0, 40)}${word(52, 40, 22, '先')}${word(188, 40, 22, 'あと')}`,
    `${die(70, 66, '5', WHITE, -10, 62)}${die(172, 66, '4', HI, 9, 62)}${word(121, 80, 36, '＞')}${word(70, 140, 24, '勝ち')}`,
  ],
  mikan: [
    `${belt}${mikan(40, 112, 19)}${mikan(102, 112, 31)}${mikan(160, 112, 15)}${mikan(208, 112, 24)}${arrow('M176 34H70', [66, 34], 180)}`,
    `${belt}${mikan(46, 112, 16)}${mikan(190, 112, 22)}${mikan(118, 80, 30)}<path d="M118-6V14" stroke="${INK}" stroke-width="24"/><path d="M92 42Q88 12 118 12Q148 12 144 42" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`,
    `${belt}${mikan(176, 112, 18)}${mikan(38, 112, 30)}${arrow('M84 40H28', [24, 40], 180)}${cross(124, 60, 16)}<path d="M150 30Q124 6 98 30" fill="none" ${EDGE}/>`,
  ],
  kasa: [
    `${floor()}${house(12, 140)}${office(174, 140)}${arrow('M84 74H158', [162, 74], 0, 5)}${word(122, 60, 20, '朝')}${arrow('M160 112H86', [82, 112], 180, 5)}${word(122, 132, 20, '夕方')}`,
    `${rain(10, 236, 4, 130)}${floor()}${umbrella(142, 44, 1.25)}${man(120, 140, WHITE, 0.95, [14, -2])}`,
    `${floor()}<circle cx="202" cy="38" r="20" fill="${HI}" ${EDGE}/>${house(12, 140)}${shut(92, 126)}${shut(112, 126)}${man(168, 140, WHITE)}${arrow('M194 104H220', [224, 104], 0, 5)}`,
  ],
  soba: [
    `${bowl}${noodle('M50 70q20-40 44-12t40-8')}${noodle('M84 72q30-60 60-26t44 20')}${noodle('M130 70q18-30 44-14')}${word(120, 122, 28, '100本')}`,
    `${noodle('M12 132Q30 60 104 66')}${noodle('M228 132Q212 60 138 66')}<circle cx="121" cy="66" r="19" fill="${HI}" ${EDGE}/><path d="M112 58q18 0 18 16M130 58q-18 0-18 16" fill="none" stroke="${INK}" stroke-width="4"/>`,
    `${noodle('M30 60q22-40 46-6t-8 46')}${noodle('M96 126q30 20 50-14t48-8')}${noodle('M130 40q34-26 66 6')}${[[30, 60], [68, 100], [96, 126], [194, 104], [130, 40], [196, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${HI}" stroke="${INK}" stroke-width="4"/>`).join('')}`,
  ],
  osaki: [
    `${['表', '裏', '裏', '表', '裏'].map((t, i) => coin(30 + i * 45, 90 - (i % 2) * 14, t, 21, t === '表' ? HI : WHITE)).join('')}<path d="M20 134H190" stroke="${INK}" stroke-width="5"/>${arrow('M180 134H214', [218, 134], 0, 5)}`,
    `${man(34, 78, WHITE, 0.85)}${man(34, 156, GREY, 0.85)}${['表', '裏', '裏'].map((t, i) => coin(92 + i * 50, 46, t, 21, t === '表' ? HI : WHITE)).join('')}${['裏', '裏', '裏'].map((_, i) => coin(92 + i * 50, 122, '？', 21, PALE)).join('')}`,
    `${['裏', '表', '表', '裏', '裏'].map((t, i) => coin(30 + i * 45, 76, t, 20, t === '表' ? HI : WHITE)).join('')}${box(92, 44, 142, 64, 'none', 14)}${word(163, 142, 26, 'そろった！')}`,
  ],
  kiru: [
    ['1', '2', '3', '4', '5'].map((t, i) => card(52 + i * 34, 82 + Math.abs(i - 2) * 5, t, i === 2 ? HI : WHITE, (i - 2) * 9, 44, 66)).join(''),
    `${[0, 1, 2, 3, 4, 5].map((i) => box(28, 124 - i * 9, 74, 11, i > 3 ? HI : WHITE, 3)).join('')}${[0, 1].map((i) => box(142, 124 - i * 9, 74, 11, WHITE, 3)).join('')}${arrow('M66 60Q120 4 172 78', [176, 86], 65)}${word(196, 40, 24, '10回')}`,
    `${['8', '3', '4', '29', '6'].map((t, i) => card(30 + i * 45, 58, t, i === 1 || i === 2 ? HI : WHITE, 0, 42, 62)).join('')}<path d="M75 102v14h45v-14" fill="none" ${EDGE}/>${word(98, 142, 20, 'となり')}`,
  ],
  erebeta: [
    `${lift(5)}${man(154, 34, HI, 0.17)}<circle cx="154" cy="28" r="9" fill="${HI}" stroke="${INK}" stroke-width="4"/>${arrow('M218 28H180', [176, 28], 180, 5)}${word(206, 58, 20, '9階')}${word(40, 148, 18, '1階')}${word(40, 26, 18, '10階')}`,
    `${lift(5)}${arrow('M46 118V44', [46, 38], -90)}${arrow('M196 42V116', [196, 122], 90)}`,
    `${floor()}${box(26, 22, 88, 118, GREY, 2)}<path d="M70 22V140" ${EDGE}/>${box(136, 62, 34, 50, WHITE, 8)}<path d="M145 80l8-10 8 10z" fill="${GREY}"/><path d="M144 92l9 12 9-12z" fill="${HI}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${man(204, 140, WHITE, 1, [-38, 4])}`,
  ],
  hakushu: [
    `${grid(5, 2, (c, r) => { const [x, y] = [34 + c * 43, 40 + r * 66]; const far = [10, 3, 7, 1, 9, 2, 8, 5, 10, 4][c + r * 5]!; return `<path d="M${x - far - 7} ${y + 26}l-3-22M${x + far + 7} ${y + 26}l3-22" ${EDGE} fill="none"/><circle cx="${x}" cy="${y - 4}" r="12" fill="${far < 3 ? HI : WHITE}" ${EDGE}/>`; })}`,
    `${floor()}${man(48, 140, WHITE, 1.05, [18, -8])}${man(192, 140, WHITE, 1.05, [18, -8])}${man(120, 140, HI, 1.25, [18, -8])}${arrow('M66 40Q84 28 96 44', [97, 45], 60, 5)}${arrow('M174 40Q156 28 144 44', [143, 45], 120, 5)}`,
    `${floor()}${[0, 1, 2, 3, 4, 5].map((i) => box(16 + i * 36, 128 - i * 18, 26, 12 + i * 18, i ? HI : WHITE, 3)).join('')}${arrow('M20 88L150 22', [152, 21], -27)}`,
  ],
  watasu: [
    `${floor()}${[36, 92, 148, 204].map((x, i) => `${man(x, 140, i === 1 ? HI : i % 2 ? GREY : WHITE, 0.9)}${word(x, 40, 24, '10枚')}`).join('')}`,
    `${floor()}${man(40, 140, WHITE)}${man(120, 140, HI)}${man(200, 140, GREY)}${arrow('M46 72Q78 36 108 66', [110, 69], 55)}${arrow('M194 72Q162 36 132 66', [130, 69], 125)}${coin(78, 32, '10', 17, HI)}${coin(162, 32, '10', 17, HI)}`,
    `${floor()}${[30, 75, 120, 165, 210].map((x, i) => `${man(x, 140, i % 2 ? GREY : WHITE, 0.85)}${word(x, 62, 34, '？')}`).join('')}${word(120, 28, 22, '1000回')}`,
  ],
  kiroku: [
    `<path d="M66 62Q52 146 74 146H166Q188 146 174 62Z" fill="${PALE}" ${EDGE}/><path d="M66 62q54 16 108 0" fill="none" ${EDGE}/>${card(120, 40, '318', WHITE, -8, 62, 48)}${word(120, 122, 21, '1〜1000')}`,
    `${floor()}${[['318', 34], ['95', 100], ['640', 166]].map(([t, x]) => card(x as number, 104, t as string, t === '95' ? WHITE : HI, 0, 58, 58)).join('')}${[34, 166].map((x) => `<path d="M${x - 14} 48q0-28 14-28t14 28l5 7h-38z" fill="${WHITE}" ${EDGE}/><circle cx="${x}" cy="62" r="4.500" fill="${INK}"/>`).join('')}${word(219, 116, 30, '…')}`,
    `${grid(10, 5, (c, r) => `<rect x="${22 + c * 20}" y="${20 + r * 18}" width="15" height="13" rx="2" fill="${WHITE}" stroke="${INK}" stroke-width="3"/>`)}${word(120, 146, 26, '100枚')}`,
  ],
  gyakuten: [
    `${floor()}${man(48, 140, WHITE, 1.1, [34, -6])}${man(192, 140, GREY, 1.1)}<path d="M178 100L146 92" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M178 100L146 92" stroke="${GREY}" stroke-width="6" stroke-linecap="round"/>${dot([100, 92], WHITE)}${dot([138, 92], WHITE)}${word(48, 40, 22, '兄')}${word(192, 40, 22, '妹')}${word(120, 40, 20, '毎晩')}`,
    `${[0, 1, 2].map((i) => `<ellipse cx="72" cy="${126 - i * 14}" rx="44" ry="10" fill="${WHITE}" ${EDGE}/>`).join('')}${floor()}${word(72, 52, 24, '皿洗い')}${word(178, 74, 38, '365')}${word(178, 106, 22, '日')}`,
    `${box(34, 10, 172, 140, PALE, 10)}${box(58, 28, 124, 100, WHITE, 3)}<path d="M120 36V120M66 60H174" stroke="${INK}" stroke-width="3.500"/>${word(90, 53, 20, '兄')}${word(150, 53, 20, '妹')}<path d="M72 74v24M81 74v24M90 74v24M99 74v24M68 92l36-12M136 74v24M145 74v24M154 74v24" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/><circle cx="120" cy="28" r="8" fill="${INK}"/>`,
  ],
  omikuji: [
    `${[0, 1, 2, 3, 4].map((i) => slip(52 + i * 34, 104, i === 2, 1.1)).join('')}${word(120, 142, 24, '5回に1回')}`,
    `${floor()}${man(40, 140, WHITE, 1.05, [24, -8])}${slip(92, 100, false)}${slip(124, 100, false)}${slip(156, 100, false)}${slip(196, 108, true, 1.2)}${arrow('M84 118H146', [150, 118], 0, 5)}`,
    `${ropeAt('M0 36Q120 56 240 36')}${[34, 77, 120, 163, 206].map((x, i) => slip(x, [101, 108, 111, 108, 101][i]!, i === 3, 1, i % 2 ? 5 : -5)).join('')}${word(120, 146, 28, '？')}`,
  ],
  'nobiru-mochi': [
    `${mochiAt(46, 92, 148)}${kame(80, 92, 0.95)}<path d="M46 134v16M194 134v16M46 142H194" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${word(120, 40, 34, '10cm')}`,
    `${mochiAt(30, 74, 156)}<path d="M20 52V130" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>${arrow('M192 88H222', [226, 88], 0, 8)}${word(122, 48, 25, '1秒に5cm')}`,
    `${mochiAt(8, 102, 224)}${kame(62, 102, 1)}${arrow('M100 82H134', [138, 82], 0, 6)}<path d="M216 102V58" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M214 58l-30 12 30 12z" fill="${HI}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${word(100, 46, 25, '1秒に1cm')}`,
  ],
  himo: [
    `${globe(66, 82, 48)}${ropeAt('M18 82a48 48 0 1 1 96 0a48 48 0 1 1-96 0')}${word(180, 78, 29, '4万km')}${word(180, 106, 19, 'ひと回り')}`,
    `${ropeAt('M0 92H86M154 92H240')}<path d="M86 92H154" stroke="${INK}" stroke-width="17"/><path d="M89 92H151" stroke="${WHITE}" stroke-width="9"/><path d="M86 76v32M154 76v32" stroke="${INK}" stroke-width="5"/>${word(120, 58, 34, '＋1m')}`,
    `<path d="M0 126Q120 108 240 126V160H0Z" fill="#8fd0c4" ${EDGE}/>${ropeAt('M0 78Q120 60 240 78')}${[34, 206].map((x) => arrow(`M${x} 112V92`, [x, 88], -90, 5)).join('')}${word(120, 105, 34, '？')}`,
  ],
  daikon: [
    `${floor()}${[108, 158, 208].map((x, i) => radish(x, 30, i % 2 ? -3 : 3, 1.02)).join('')}${word(34, 74, 25, '水')}${word(34, 100, 21, '99%')}`,
    `<path d="M0 0H240V16L228 28H0Z" fill="${INK}"/><path d="M14 44H226" stroke="${INK}" stroke-width="5"/>${[40, 88, 136, 184].map((x, i) => radish(x, 58, 0, 0.8, i % 2 ? GREY : INK)).join('')}${[64, 112, 160, 208].map((x, i) => `<path d="M${x} ${112 + (i % 2) * 12}q-8 13 0 16t0-16z" fill="${WHITE}" stroke="${INK}" stroke-width="3.500"/>`).join('')}`,
    `${floor()}${[92, 130, 168].map((x, i) => radish(x, 30, i % 2 ? -7 : 6, 1.02, INK, 0.5)).join('')}${word(34, 74, 25, '水')}${word(34, 100, 21, '98%')}${word(216, 100, 40, '？')}`,
  ],
  yukidama: [
    `${floor()}${aim(188, 78, 42)}${thrower(34, '妹', '9')}${thrower(92, '兄', '8')}`,
    `${floor()}${aim(206, 100, 20)}${thrower(34, '妹', '3')}${thrower(92, '兄', '2')}`,
    `${floor()}${[0, 1].map((k) => `${Array.from({ length: 15 }, (_, i) => { const row = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : i < 14 ? 3 : 4; const col = i - [0, 5, 9, 12, 14][row]!; return `<circle cx="${26 + k * 122 + row * 8.500 + col * 17}" cy="${130 - row * 15}" r="8.500" fill="${WHITE}" stroke="${INK}" stroke-width="3.500"/>`; }).join('')}${word(60 + k * 122, 40, 25, k ? '兄' : '妹')}`).join('')}`,
  ],
  harigane: [
    `<path d="M30 24H210" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>${noodle('M38 100q14-40 34-16t4 30q-6 8 8 8 30-2 28-30t24-18q16 8 6 28t22 22q28-6 38-30')}${word(120, 54, 22, '30cm')}${word(120, 150, 22, '30cm')}`,
    `${boards}<path d="M32 66l58 36" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>${noodle('M148 52q34-12 30 16t-30 22q-10 22 20 22t36-18')}<path d="M44 30v20M62 24v26M156 14v20M176 12v24" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${word(120, 156, 24, '1000回')}`,
    `${boards}${noodle('M30 104Q60 8 96 58T146 112Q170 122 174 60')}${[[36.3, 88], [115, 88], [173, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${HI}" stroke="${INK}" stroke-width="4"/>`).join('')}${word(214, 72, 40, '3')}`,
  ],
  amidakuji: [
    `${amida(46, 122, [])}${knobs(-1)}${prize(138)}`,
    `${amida(16, 130, RUNGS_10)}`,
    `${amida(46, 146, RUNGS_10.map(([g, y]): P => [g, y + 24]))}${knobs(3)}${prize(142)}`,
  ],
  'kazoe-aruki': [
    `${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => card(36 + c * 42, 30 + r * 50, ['7', 'A', 'K', '3', '9', 'Q', '2', '5', 'J', '8', '4', '10', '6', 'A', '3'][r * 5 + c]!, WHITE, 0, 34, 44)).join('')).join('')}`,
    `${['4', '9', '2', '6'].map((t, i) => card(36 + i * 56, 112, t, i === 0 || i === 2 ? PALE : WHITE, 0, 46, 62)).join('')}${man(36, 74, INK, 0.62)}${man(148, 74, WHITE, 0.62)}`,
    `${['3', 'Q', 'A', '8', '5'].map((t, i) => card(28 + i * 46, 118, t, WHITE, 0, 38, 52)).join('')}${arrow('M28 82Q97 20 166 80', [166, 82], 68)}${word(97, 40, 30, '3')}`,
  ],
  ichimoji: [
    `${[['絵', 30, 26, 44, 56], ['文', 92, 44, 34, 38], ['音', 146, 14, 62, 68]].map(([t, x, y, w, h]) => `${box(x as number, y as number, w as number, h as number, WHITE, 4)}${word((x as number) + (w as number) / 2, (y as number) + (h as number) / 2 + 8, 22, t as string)}`).join('')}${floor(86)}${word(120, 132, 34, '48,213')}`,
    `<rect x="22" y="52" width="38" height="60" rx="8" fill="${HI}" ${EDGE}/>${word(41, 98, 46, '4')}${word(134, 98, 46, '8,213', GREY)}`,
    `${floor()}${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, i) => `${box(12 + i * 24.5, 104, 20, 34, WHITE, 3)}${word(22 + i * 24.5, 128, 19, String(n))}`).join('')}${word(120, 70, 44, '？')}`,
  ],
  kensa: [
    crowd((i) => i === 27),
    `<g transform="translate(64 66)">${strip('＋', HI)}</g><g transform="translate(176 66)">${strip('−', PALE)}</g>${word(64, 146, 24, '陽性')}${word(176, 146, 24, '陰性')}`,
    `${[36, 78, 120, 162, 204].map((x) => `${man(x, 152, WHITE, 0.95)}<circle cx="${x}" cy="38" r="17" fill="${HI}" ${EDGE}/>${word(x, 48, 27, '＋')}`).join('')}`,
  ],
  janken: [
    `${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; const [x, y] = [120 + Math.cos(a) * 82, 80 + Math.sin(a) * 58]; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="${i === 3 ? HI : WHITE}" ${EDGE}/>`; }).join('')}${word(120, 90, 26, '10人')}`,
    `${fist(68, 80, 0, HI)}${fist(172, 80, 1, WHITE)}${word(68, 150, 20, '勝ち')}${word(172, 150, 20, '負け')}`,
    `${fist(42, 58, 0, WHITE, 0.72)}${fist(120, 58, 1, WHITE, 0.72)}${fist(198, 58, 2, WHITE, 0.72)}${word(120, 140, 36, 'あいこ')}`,
  ],
  shikaru: [
    `${floor()}${man(36, 140, WHITE, 1, [24, -10])}<ellipse cx="112" cy="54" rx="21" ry="8" fill="none" stroke="${INK}" stroke-width="9"/><ellipse cx="112" cy="54" rx="21" ry="8" fill="none" stroke="${HI}" stroke-width="4"/>${peg(190, 137, 0)}${word(120, 30, 22, '10本')}`,
    `${floor(134)}${man(120, 134, GREY, 1.05)}${man(48, 134, WHITE, 0.9)}${man(192, 134, WHITE, 0.9)}${bubble(48, '叱る', INK, WHITE)}${bubble(192, 'ほめる', HI)}${word(48, 154, 16, '3本以下')}${word(192, 154, 16, '7本以上')}`,
    `${floor()}${man(52, 140, WHITE)}${man(188, 140, WHITE)}${word(52, 56, 40, '？')}${word(188, 56, 40, '？')}${peg(120, 137, 0)}${word(120, 30, 22, 'もう10本')}`,
  ],
};
export const komaOf = (slug: string): readonly string[] => KOMA[slug] ?? [];
