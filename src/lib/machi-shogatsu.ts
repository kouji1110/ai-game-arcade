/**
 * 町の正月: what となり町 puts up and takes down between 26 December and 15 January, over the pictures of machi-art.ts.
 * Everything is in the page from the start; the day in Japan (`data-sg` on the map) decides what is seen, so no build has
 * to come at midnight. A day is counted on from December: 31 = 大みそか, 32 = 元日, 46 = 15 January.
 */
import { DISTRICTS, TILE, type Place } from './machi';
import { person } from './bus/bodies';
import { GLOW, INK, circ, line, path, rect, words } from './machi-pen';
import { wet } from './machi-ground';
import { DAWN_AT, FUKU_AT, FUKU_DAYS, LION_AT, LION_DAYS, LION_ROUND, MOCHI_AT, MOCHI_DAYS, PILE_AT, SG_FIRST, SG_LAST } from './machi-shogatsu-days';

export * from './machi-shogatsu-days';

/** Pine at the gate is put up on these days only: not on the 29th (nine is "suffering"), not on the 31st ("one night's decoration"). */
const UP_ON = [[26, 14], [27, 34], [28, 76], [30, 100]] as const;
/** Taken down on 7 January, by some a day early. One house forgets. */
const DOWN = 37;
export const FORGETFUL = 'story:goban-wo-tobashite';
/** No gate to stand at: open water, pine there already, or somebody (the snowmen of a うそさがし are counted) whom it would hide. */
const WITHOUT = new Set(['game:ore-nara-mahjong', 'page:lives/sevim-arslan/movie/', 'page:lives/wagih-nassar/movie/', 'page:lives/edna-piercey/movie/', 'story:kido-san-no-seki', 'story:jimaku-wa-jidou', 'art:mumeito-sokuryozu', 'game:ichiman-nen', 'game:ki-no-tonari', 'uso:bucho', 'story:yomu-tabi-ni-ichigyou', 'art:oki-no-asa', 'art:kirikabu', 'game:tanuki-ga-tooru', 'uso:funa', 'game:takoage', 'art:koori-no-shita', 'page:zukan/umi/', 'uso:yukidaruma', 'game:ugoitenaimon', 'page:lab/janken/', 'game:sonna-koto', 'story:koko-wa-watashi', 'story:mikan-ga-hitotsu', 'story:negiri-jizo', 'story:hoshi-hitotsu', 'page:tools/nenga/', 'game:yuki-no-ashiato',
  'game:hinata-neko', 'art:ekimae-machiawase', 'game:maigo-kakari', 'game:ganjitsu-ichimai', 'game:self-timer', 'page:lab/tomodachi/', 'page:lab/koukan/', 'page:lab/kensa/', 'page:tools/gyouretsu/', 'page:tools/atete/', 'page:lab/kasa/', 'page:lives/ravi-menon/movie/', 'page:zukan/jikan/', 'page:lives/gilson-amaral/movie/', 'page:lives/park-minjun/movie/', 'story:ii-soubetsukai']);

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)!) >>> 0, 7);
export interface Gate { from: number; to: number; kind: 'matsu' | 'konbu' | 'negi' | 'kutsu' }
/** The pine of one house: from when to when, and what it is made of. */
export function gateOf(place: Pick<Place, 'ref'>, district: string): Gate | undefined {
  if (district === 'uragawa' || WITHOUT.has(place.ref)) return undefined;
  const h = hash(place.ref);
  const from = UP_ON.find(([, upTo]) => h % 100 < upTo)![0];
  const kind = ['shizunda', 'kaitei'].includes(district) ? 'konbu' : h % 23 === 0 ? 'negi' : h % 29 === 0 ? 'kutsu' : 'matsu';
  return { from, to: place.ref === FORGETFUL ? SG_LAST : DOWN + ((h >> 5) % 3 ? 1 : 0), kind };
}

const spans = new Set<string>();
/** Seen from one day to another. */
const during = (from: number, to: number, s: string, more = '') => {
  spans.add(`${from}-${to}`);
  return `<g class="sg s${from}-${to}${more}">${s}</g>`;
};
const at = (x: number, y: number, s: string, scale = 1) => `<g transform="translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}">${s}</g>`;

const POT = path('M-9-13H9L8 0H-8Z', '#c79a5b') + line('M-9-9H9M-8.500-5H8.500', '#fffdf6', 2) + line('M-9-7H9', '#d9483b', 1.500);
const cane = (x: number, top: number, f = '#7fae58', cut = '#e9f0c9') => rect(x - 3, top, 6, -13 - top, f) + path(`M${x - 3} ${top}L${x + 3} ${top - 8}V${top + 1}Z`, cut) + rect(x - 3, (top - 13) / 2, 6, 1.500, '#5f8a45');
const LEAVES = path('M-13-12q-2-12 6-17 5 9 1 17ZM13-12q2-12-6-17-5 9-1 17Z', '#2f6b4a') + circ(-5, -15, 2.400, '#d9483b') + circ(5, -17, 2.400, '#d9483b');
/** One of each kind is drawn once in the page; the houses use it. */
export const SG_DEFS =
  `<g id="sg-matsu">${cane(-5, -29) + cane(5, -25) + cane(0, -38) + LEAVES + POT}</g>` +
  `<g id="sg-konbu">${line('M-6-10q-6-8 0-14t0-12M1-10q6-9 0-17t1-15M7-10q5-7 0-12t2-9', '#3f7f62', 5) + path('M-11-14Q0-24 11-14L8 0H-8Z', '#f3c9b5') + line('M-6-12 -4-1M0-16V-1M6-12 4-1', '#d99a82', 1.500)}</g>` +
  `<g id="sg-negi">${[[-5, -27], [5, -24], [0, -33]].map(([x, t]) => rect(x! - 2.500, t!, 5, -t! - 11, '#fbfbf2') + line(`M${x} ${t! + 5}l-5-13M${x} ${t! + 5}V${t! - 12}M${x} ${t! + 5}l5-12`, '#5f9a4a', 3.500)).join('') + POT}</g>` +
  `<g id="sg-kutsu">${cane(-4, -36) + cane(3, -42) + path('M-12-14q-4-10 4-14 5 8 2 14Z', '#2f6b4a') + path('M-9-24H7V-10Q8-7 1-6L-14-5Q-19 0-17 0H8V-24Z', '#4a5568') + path('M-9-24H8v5H-9Z', '#d9483b')}</g>`;

/** How far from the middle of a house its gate stands: some houses are wide. */
const SIDE: Readonly<Record<string, number>> = { 'game:sekigae': 86, 'game:mannaka-no-ji': 80, 'game:kotei-yukigassen': 104, 'story:otsuresama': 88, 'story:tantou-fujiwara': 88, 'game:engawa-ohajiki': 84, 'art:furitsumoru': 84 };
/** A thing on the land stays out of the stream on each shape of the map. */
function dry(district: string, x: number, y: number, s: string): string {
  const off = (['wide', 'tall'] as const).filter((shape) => wet(shape, district, x, y) || wet(shape, district, x, y - 24));
  return off.length === 2 ? '' : off.length ? `<g class="off-${off[0]}">${s}</g>` : s;
}

/* ---------- people, small ---------- */
const COATS = ['#3f7fb5', '#c26a4a', '#5b7f4a', '#7a5a9a', '#d9a02e', '#4a5568', '#b5476a', '#2f7f7a'];
const HAIR = ['short', 'bob', 'hood', 'bun', 'cap', 'grey', 'curly', 'hat'] as const;
const TOPS = ['#2c2a2e', '#6b3f28', '#d9483b', '#8d8a88', '#23405f', '#2c2a2e', '#4a3428', '#5d5040'];
const someone = (i: number, h = 1) => person({ coat: COATS[i % 8]!, hair: HAIR[(i * 3) % 8]!, top: TOPS[(i * 3) % 8]!, h });

/* ---------- もちつき, 28 and 30 December ---------- */
const USU = path('M-20-26H20L14-8 18 0H-18L-14-8Z', '#a87a4e') + `<ellipse cx="0" cy="-26" rx="20" ry="6" fill="#8a6236"/>`;
const mochi =
  `<g class="sg-turner">${at(-34, 0, `<g transform="scale(-1 1)">${person({ coat: '#fffdf6', hair: 'bun', top: '#8d8a88', legs: '#5b6b8a' })}</g>`, 0.8)}<g class="sg-hand">${line('M-28-26-10-31', '#fffdf6', 6) + circ(-8, -31, 4, '#eec7a2')}</g></g>` +
  USU + `<ellipse class="sg-dough" cx="0" cy="-28" rx="14" ry="6" fill="#ffffff"/>` +
  at(38, 0, person({ coat: '#3f7fb5', hair: 'cap', top: '#fffdf6' }), 0.86) +
  `<g class="sg-kine">${line('M36-30 6-44', '#c79a5b', 4) + rect(-6, -50, 13, 20, '#a87a4e', 3)}</g>` +
  at(74, 0, rect(-15, -8, 30, 5, '#a87a3e', 1) + rect(-12, -4, 3, 4, '#8a5a3c') + rect(9, -4, 3, 4, '#8a5a3c') + Array.from({ length: 9 }, (_, i) => `<ellipse class="sg-one" cx="${[-9, -3, 3, 9, -6, 0, 6, -3, 3][i]}" cy="${[-10, -10, -10, -10, -14, -14, -14, -18, -18][i]}" rx="4" ry="2.800" fill="#fff" stroke="#d8d2c4" stroke-width=".7"/>`).join('')) +
  `<g class="sg-oops">${path('M-58-72h34l6 0v18h-18l-6 8v-8h-16Z', '#ffe500') + words(-38, -58, 'まだ！', 11, INK)}</g>`;
/** On the 29th nobody pounds. A cat has the mortar. */
const closed = USU + path('M-13-27q-1-12 9-12 14 0 17 12Z', '#e8a45a') + circ(-10, -33, 6.500, '#e8a45a') + path('M-15.500-36l0-7 5 3ZM-9-39l5-4 0 7Z', '#e8a45a') + line('M-13-32.500h2M-8.500-32.500h2', INK, 1.200) + at(34, 0, line('M0 0V-30', '#8a5a3c', 4) + rect(-22, -44, 44, 18, '#fffdf6', 3) + words(0, -31, 'あす', 12, INK));

/* ---------- 獅子舞, 2–4 January, every hour somewhere else ---------- */
const lion =
  at(30, 0, line('M-8 0V-14M4 0V-14', '#3a4053', 6)) + line('M-4 0V-14', '#3a4053', 6) +
  path('M-14-36Q14-52 44-32 50-18 46-8 22 0-10-9Z', '#2f7f5a') + [[4, -30], [20, -36], [34, -26], [14, -18], [30, -14]].map(([x, y]) => line(`M${x! - 4} ${y}q4-5 8 0t-4 4`, '#fffdf6', 1.800)).join('') + line('M45-28q14-6 10-18', '#fffdf6', 5) +
  `<g class="sg-jaw">${path('M-38-24h24v9q-14 6-24-1Z', '#b5302a') + line('M-36-23h20', '#ffe500', 3)}</g>` +
  `<g class="sg-head">${path('M-40-26q0-22 20-22 14 1 13 22Z', '#d9483b') + line('M-37-26h22', '#ffe500', 3) + circ(-29, -36, 4, '#fff') + circ(-30, -36, 1.800, INK) + circ(-18, -37, 4, '#fff') + circ(-19, -37, 1.800, INK) + circ(-38, -31, 3, '#8a1f1a') + path('M-26-48q-4-9 3-10 4 5 3 10ZM-13-46q2-9 8-7 1 6-3 10Z', '#d9483b') + line('M-34-43l8-1M-22-44l8 1', INK, 2.500)}</g>` +
  at(-54, 0, person({ coat: '#d9a02e', hair: 'bob', top: '#6b3f28', h: 0.7 }), 0.85) +
  `<g class="sg-oops is-lion">${path('M-88-60h28q4 0 4 4v12q0 4-4 4h-4l3 8-9-8h-18q-4 0-4-4v-12q0-4 4-4Z', '#fffdf6') + words(-74, -46, 'がぶ', 12, INK)}</g>`;

/* ---------- 初詣 at the torii of 神社と田んぼ: the line runs down the road ---------- */
const queue = (from: number, n: number, step = 24) =>
  Array.from({ length: n }, (_, i) => at((i % 2 ? 250 : 233) + ((i * 5) % 7) - 3, from + i * step, someone(i, 0.8 + ((i * 7) % 5) * 0.05), 0.56)).join('');
/** Half of it has gone by the 3rd. */
const visitors = during(32, 34, queue(320, 5)) + during(32, 33, queue(440, 5));
const LANTERNS = [60, 105, 150].flatMap((y) => [214, 272].map((x) => [x, y] as const));
const lantern = LANTERNS.map(([x, y]) => line(`M${x} ${y}V${y - 34}`, '#6b4f3a', 3) + `<ellipse cx="${x}" cy="${y - 36}" rx="7" ry="9" fill="#f7efdc"/>` + rect(x - 4, y - 46, 8, 3, INK, 1) + rect(x - 4, y - 29, 8, 3, INK, 1)).join('');
const lanternLight = LANTERNS.map(([x, y]) => `<circle cx="${x}" cy="${y - 36}" r="17" fill="#ffb3473d"/><ellipse cx="${x}" cy="${y - 36}" rx="7" ry="9" fill="${GLOW}"/>`).join('');

/* ---------- 書き初め on a rope by the school, 2–6 January ---------- */
const SHEETS: readonly (readonly [string, number])[] = [['ひ', 0], ['つ', 0], ['じ', 180], ['左', 0], ['足', 0], ['休', 0], ['ね', 0]];
const kakizome =
  line('M284 330V296M566 330V296', '#8a5a3c', 4) + line('M284 298Q425 308 566 298', '#6b4f3a', 1.800) +
  SHEETS.map(([t, turn], i) => at(312 + i * 38, 302, rect(-13, 0, 26, 36, '#fffdf6') + `<g${turn ? ` transform="rotate(${turn} 0 19)"` : ''}>${words(0, 26, t, 20, '#1b1b1f')}</g>` + rect(-3, -2, 6, 5, '#d9483b', 1))).join('');

/* ---------- kites over the beach, 1–4 January ---------- */
const kite = (x: number, y: number, s: string, to: string, cls = '') => `<g class="sg-kite${cls}">${line(`M${x} ${y + 14}${to}`, '#5d6470', 1.200) + at(x, y, s)}</g>`;
const kites =
  at(560, 448, someone(1, 0.75), 0.6) + at(700, 452, someone(4, 0.7), 0.6) +
  kite(520, 360, path('M-13-22H13V22H-13Z', '#fffdf6') + path('M-13-22H13V-8H-13Z', '#3f7fb5') + words(0, 14, '部', 18, INK) + line('M-8 22q-6 10 0 20M8 22q6 10 0 20', '#d9483b', 2), 'Q540 410 552 424') +
  kite(670, 350, path('M-9-26H9V-6L10 6Q10 12 2 12L-16 14Q-22 21-19 21H10V-26Z', '#4a5568') + path('M-9-26H10v6H-9Z', '#d9483b'), 'Q690 400 692 428', ' is-slow');

/* ---------- sheep who walked all night, 1 January ---------- */
const sheep = (x: number, y: number) =>
  at(x, y, line('M-7-7v7M6-7v7', '#3b3532', 3) + circ(-7, -13, 7, '#fffdf6') + circ(1, -16, 8, '#fffdf6') + circ(8, -12, 7, '#fffdf6') + circ(0, -10, 7, '#fffdf6') + `<ellipse cx="-14" cy="-15" rx="5" ry="6" fill="#4a3f3a"/>` + rect(-25, -14, 9, 6.500, '#fff', 0.5) + rect(-19, -13, 2.500, 2.500, '#d9483b'));

/* ---------- 福引, 4–7 January: a drum on a table, a man with a bell ---------- */
const drum = Array.from({ length: 8 }, (_, i) => { const a = ((i * 45 + 22.5) * Math.PI) / 180; return `${(Math.cos(a) * 19).toFixed(1)} ${(Math.sin(a) * 19).toFixed(1)}`; }).join('L');
const fuku =
  line('M-62 0V-78M62 0V-78', '#8a5a3c', 4) + rect(-68, -94, 136, 24, '#d9483b', 2) + words(0, -77, '福引', 17, '#fffdf6') +
  at(42, 0, person({ coat: '#d9483b', hair: 'cap', top: '#fffdf6' }), 0.86) + `<g class="sg-bell">${path('M18-52l9 0 4 12h-17Z', '#e0a63a') + circ(22.500, -39, 2.500, '#8a5a1f') + line('M22.500-52v-7', '#8a5a3c', 3)}</g>` +
  rect(-50, -22, 76, 22, '#fffdf6') + rect(-50, -22, 76, 5, '#d9483b') +
  line('M-34-22-22-44M10-22-2-44', '#8a5a3c', 4) + at(-12, -46, `<g class="sg-gara">${path(`M${drum}Z`, '#c79a5b') + line('M-13-13 13 13M13-13-13 13', '#a87a3e', 2) + circ(0, 0, 4, '#8a5a3c') + rect(16, -4, 7, 8, '#6b4f3a', 1)}</g>`) +
  `<circle class="sg-ball" cx="13" cy="-27" r="5" fill="#fff" stroke="${INK}" stroke-width="1.200"/>`;
/** The line for it stands to the left, on the pavement. */
const fukuLine = [-92, -112, -132].map((x, i) => at(x, 0, `<g transform="scale(-1 1)">${someone(i + 5, 0.82 + i * 0.06)}</g>`, 0.72)).join('');

/* ---------- 羽根つき between the blocks of flats, 1–4 January, by day ---------- */
const bat = (x: number, y: number, turn: number) => at(x, y, `<g transform="rotate(${turn})">${path('M-5-24H5L2.500-6H-2.500Z', '#e8c48a') + rect(-1.800, -7, 3.600, 9, '#8a5a3c', 1) + circ(0, -17, 2.500, '#d9483b')}</g>`);
/** Whoever misses gets ink on the face: the one on the right has missed four times. */
const hanetsuki =
  at(-46, 0, `<g transform="scale(-1 1)">${person({ coat: '#3f7fb5', hair: 'short', h: 0.8 })}</g>`, 0.9) + bat(-32, -24, 32) +
  at(46, 0, person({ coat: '#b5476a', hair: 'bun', h: 0.8 }), 0.9) + bat(32, -24, -32) +
  line('M39-40l4 4M43-40l-4 4M46-34a2.500 2.500 0 1 0 .1 0M36-32l5-1', INK, 1.500) +
  `<g class="sg-hane">${path('M0 0-5-9 0-7 5-9Z', '#f7d13c') + circ(0, 1.500, 2.600, INK)}</g>`;

/* ---------- before the first sun of the year, on the beach ---------- */
const dawn = Array.from({ length: 9 }, (_, i) => at(DAWN_AT.x + i * 34, DAWN_AT.y + ((i * 5) % 9) - 4, i === 6 ? `<g transform="scale(-1 1)">${someone(i, 0.9)}</g>` : someone(i, 0.78 + ((i * 7) % 5) * 0.06), 0.62)).join('');

/* ---------- what is left goes to 空き地のあたり, and burns on the 15th ---------- */
const stick = (x: number, y: number, r: number) => `<use href="#sg-matsu" transform="translate(${x} ${y}) rotate(${r})"/>`;
const pile = during(38, 45, stick(-16, 0, -70) + stick(8, 2, -86) + stick(20, 0, 64)) + during(39, 45, stick(-6, -12, -78) + stick(12, -10, 74)) + during(42, 45, stick(0, -22, -82) + stick(-2, -24, 20));
const burning =
  stick(-14, 0, -62) + stick(14, 0, 62) + `<g class="sg-fire">${path('M-20-4Q-26-30-8-44-8-32 0-30-2-52 12-62 10-44 20-32 26-14 18-4Z', '#e8743c') + path('M-11-4Q-14-20-3-28-2-20 3-18 3-30 9-34 9-24 13-16 14-8 10-4Z', '#ffd45c')}</g>` +
  [-48, -33, 34, 49].map((x, i) => at(x, 2, someone(i + 2, 0.8) + (i % 2 ? line('M-6-28-26-34', '#a87a3e', 2) + circ(-28, -35, 4.500, '#fff') : ''), 0.6)).join('');

/** What a district wears at New Year, for the drawing and for the lights after dark. */
export function drawShogatsu(district: string): { base: string; lights: string } {
  const d = DISTRICTS.find((o) => o.id === district);
  if (!d) throw new Error(`町の正月: 知らない区画 ${district}`);
  const base: string[] = [];
  const lights: string[] = [];
  /** Houses that put up and take down on the same days share one group. */
  const days = new Map<string, { from: number; to: number; s: string }>();
  for (const p of d.places) {
    const gate = gateOf(p, d.id);
    if (!gate) continue;
    const side = SIDE[p.ref] ?? 70;
    const row = days.get(`${gate.from}-${gate.to}`) ?? { ...gate, s: '' };
    for (const x of [p.x - side, p.x + side]) row.s += dry(d.id, x, p.y, `<use href="#sg-${gate.kind}" x="${x}" y="${p.y + 1}"/>`);
    days.set(`${gate.from}-${gate.to}`, row);
    // The post of 1 January: one house in four on land, by the side of its name.
    if (!d.sea && hash(p.ref) % 4 === 1 && p.y < 300) base.push(during(32, 32, dry(d.id, p.x + 84, p.y + 46, sheep(p.x + 84, p.y + 46))));
  }
  for (const { from, to, s } of days.values()) base.push(during(from, to, s));
  if (district === MOCHI_AT.district) {
    base.push(during(30, 34, lantern), visitors, during(31, 31, queue(320, 7), ' sg-late'));
    for (const day of MOCHI_DAYS) base.push(during(day, day, at(MOCHI_AT.x, MOCHI_AT.y, `<g class="sg-mochi">${mochi}</g>`, 1.3), ' sg-day'));
    base.push(during(29, 29, at(MOCHI_AT.x, MOCHI_AT.y, closed, 1.2)));
    lights.push(during(30, 34, lanternLight));
  }
  if (district === 'gakkou') base.push(during(33, 37, kakizome));
  if (district === 'umi') base.push(during(32, 35, kites, ' sg-day'));
  if (district === FUKU_AT.district) base.push(during(FUKU_DAYS.from, FUKU_DAYS.to, at(FUKU_AT.x, FUKU_AT.y, `<g class="sg-fuku">${fukuLine + fuku}</g>`), ' sg-shop'));
  if (district === 'danchi') base.push(during(32, 35, at(482, 344, hanetsuki), ' sg-day'));
  if (district === DAWN_AT.district) base.push(during(32, 32, dawn, ' sg-dawn'));
  if (district === PILE_AT.district) {
    base.push(at(PILE_AT.x, PILE_AT.y, pile + during(46, 46, burning)));
    lights.push(during(46, 46, at(PILE_AT.x, PILE_AT.y, circ(0, -26, 62, '#ff9a3c33') + burning)));
  }
  const hour = Object.entries(LION_ROUND).find(([, to]) => to === district)?.[0];
  if (hour) base.push(during(LION_DAYS.from, LION_DAYS.to, at(LION_AT.x, LION_AT.y, lion), ` sg-lion h${hour}`));
  return { base: base.join(''), lights: lights.join('') };
}

/** One line of style for each day: what was put up and is not yet taken down. Call after every district is drawn. */
export function sgStyle(): string {
  const all = [...spans].map((s) => s.split('-').map(Number) as [number, number]);
  let css = '';
  for (let day = SG_FIRST; day <= SG_LAST; day++) {
    const on = all.filter(([from, to]) => day >= from && day <= to).map(([from, to]) => `.s${from}-${to}`);
    css += `.machi[data-sg='${day}'] .sg:is(${on.join()}){display:inline}`;
  }
  return css;
}
