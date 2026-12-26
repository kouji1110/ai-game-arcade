/**
 * A story in the app of a robot vacuum cleaner (「足が動かないので、まわりを掃除しました」): `## <day>　<time>　<minutes>` a run,
 * `よけた: ` what it went round, `知らせ: ` what the machine says, `操作: ` what somebody pressed (both may carry a time).
 * The map beside each run is worked out here from one flat and its mirror image; so is the number of square metres.
 * The words never say what the maps show: change both together.
 */
export interface Line { who: '知らせ' | '操作'; at: string; text: string }
export interface Run { day: string; time: string; took: string; round: string; lines: Line[] }

export function parseRobo(body: string): Run[] {
  const runs: Run[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^## (\S+?)　(\S+?)　(\S+)$/.exec(block);
    if (head) {
      runs.push({ day: head[1]!, time: head[2]!, took: head[3]!, round: '', lines: [] });
      continue;
    }
    const line = /^(よけた|知らせ|操作)(?: (\d+:\d\d))?: (.+)$/.exec(block);
    const run = runs.at(-1);
    if (!line || !run) throw new Error(`Not from the vacuum cleaner: ${block.slice(0, 20)}`);
    if (line[1] === 'よけた') run.round = line[3]!;
    else run.lines.push({ who: line[1] as Line['who'], at: line[2] ?? '', text: line[3]! });
  }
  return runs;
}
/** The words alone, for counting and for the search page. */
export const roboText = (body: string): string => body.replace(/^## /gm, '').replace(/^(よけた|知らせ|操作)(?: \d+:\d\d)?: /gm, '');

// ---- the flat, in centimetres. The other one is its mirror image: x → 2 * WALL - x.
type Rect = readonly [x: number, y: number, w: number, h: number];
const WALL = 530;
const HIGH = 550;
const ROOMS: Readonly<Record<'you' | 'dai' | 'rou', Rect>> = { you: [160, 10, 360, 320], dai: [10, 10, 140, 320], rou: [10, 340, 110, 200] };
const DOORS: readonly Rect[] = [[150, 215, 10, 80], [30, 330, 80, 10]];
/** The hole in the wall between the two, and the step in front of the bath. */
const HOLE: Rect = [520, 40, 20, 80];
const BED: Rect = [172, 14, 200, 96];
const FIXED: readonly Rect[] = [BED, [10, 10, 50, 240], [92, 12, 56, 58]];
const BOXES: readonly Rect[] = [0, 1, 2].flatMap((r) => [0, 1].map((c): Rect => [424 + c * 48, 18 + r * 44, 46, 42]));
const TANSU: Rect = [470, 200, 48, 100];
const TANSU_IN_HOLE: Rect = [470, 30, 48, 100];
const TABLE = [330, 230] as const;
const flip = ([x, y, w, h]: Rect): Rect => [2 * WALL - x - w, y, w, h];

/** Where a pair of feet stands and which way it points (degrees, 0 = down). */
type Feet = readonly [x: number, y: number, turn: number];
interface Side { clean?: boolean; boxes?: boolean; feet?: readonly Feet[]; shoes: number; chairs: number; tansu: Rect; names?: readonly [string, string, string]; plants?: boolean }
interface Day { a?: Side; b?: Side; bit?: boolean; ban?: boolean; known?: 'one'; robot: readonly [number, number]; other?: readonly [number, number]; gone?: boolean }

const NAMES = ['洋室', '台所', 'ろうか'] as const;
const SIT: Feet = [262, 142, 0];
const m = (f: Feet): Feet => [2 * WALL - f[0], f[1], -f[2]];
const home = (more: Partial<Side> = {}): Side => ({ clean: true, shoes: 2, chairs: 1, tansu: TANSU, names: NAMES, ...more });
const DOCK = [214, 306] as const;
const DOCK_B = [2 * WALL - 214, 306] as const;

/** One a run, in the order of the story. */
export const DAYS: readonly Day[] = [
  { a: home({ boxes: true }), robot: DOCK },
  { a: home({ boxes: true, feet: [SIT] }), robot: DOCK },
  { a: home({ feet: [SIT] }), bit: true, robot: DOCK },
  { a: home({ feet: [[452, 84, 230]] }), b: home({ names: ['？', '', ''] }), known: 'one', robot: DOCK },
  { a: home({ feet: [[478, 82, 270]] }), b: home({ clean: false, names: ['？', '', ''] }), known: 'one', ban: true, robot: DOCK },
  { a: home({ feet: [[478, 82, 270]] }), b: home({ names: ['？', '', ''], feet: [m([452, 100, 270])] }), robot: DOCK },
  { a: home({ feet: [SIT] }), b: home({ names: ['となり', '', ''] }), robot: [506, 66], other: [554, 66] },
  { a: home({ feet: [SIT] }), b: home({ names: ['となり', '', ''] }), robot: [506, 96], other: [554, 96] },
  { a: home({ chairs: 0 }), b: home({ names: ['となり', '', ''], chairs: 2, feet: [m([330, 262, 180]), m([330, 198, 0])] }), robot: [2 * WALL - 440, 236] },
  { a: home({ feet: [[88, 268, 90]] }), b: home({ names: ['あの人の部屋', '', ''], feet: [m(SIT)] }), robot: DOCK },
  { a: home({ feet: [[420, 272, 40]], plants: true, shoes: 4, chairs: 2 }), b: home({ names: ['あの人の部屋', '', ''], feet: [m(SIT)], shoes: 1, chairs: 0 }), robot: DOCK },
  { a: home({ clean: false, names: ['わたしの部屋', '', ''], tansu: TANSU_IN_HOLE, shoes: 0, chairs: 0 }), b: home({ names: ['あの人の部屋', '', ''], feet: [m([452, 82, 270])], shoes: 1, chairs: 0 }), gone: true, robot: [562, 44] },
  { a: home({ clean: false, names: ['わたしの部屋', '', ''], tansu: TANSU_IN_HOLE, shoes: 0, chairs: 0 }), b: home({ clean: false, names: ['あの人の部屋', '', ''], feet: [m([452, 82, 270])], shoes: 1, chairs: 0 }), gone: true, robot: DOCK_B },
  { b: home({ boxes: true }), robot: DOCK_B },
  { b: home({ boxes: true, feet: [m(SIT)] }), robot: DOCK_B },
];

const inside = (x: number, y: number, [a, b, w, h]: Rect, by = 0) => x > a - by && x < a + w + by && y > b - by && y < b + h + by;
/** The robot is this wide, and keeps this far from feet. */
const LANE = 26;
const FOOT = 36;

function sides(d: Day): { s: Side; to: (r: Rect) => Rect; right: boolean }[] {
  return [...(d.a ? [{ s: d.a, to: (r: Rect) => r, right: false }] : []), ...(d.b ? [{ s: d.b, to: flip, right: true }] : [])];
}
const roomsOf = (d: Day, right: boolean) => (right && d.known === 'one' ? (['you'] as const) : (['you', 'dai', 'rou'] as const));

/** Is this point swept on that day? */
function swept(d: Day): (x: number, y: number) => boolean {
  const floor: Rect[] = [];
  const things: Rect[] = [];
  const feet: Feet[] = [];
  for (const { s, to, right } of sides(d)) {
    if (!s.clean) continue;
    floor.push(...roomsOf(d, right).map((r) => to(ROOMS[r])), ...DOORS.slice(0, right && d.known === 'one' ? 0 : 2).map(to));
    things.push(...FIXED.map(to), to(s.tansu), ...(s.boxes ? BOXES.map(to) : []));
    feet.push(...(s.feet ?? []));
  }
  if (d.bit) floor.push([540, 30, 96, 100]);
  if (d.bit || (d.a?.clean && d.b?.clean)) floor.push(HOLE);
  return (x, y) => floor.some((r) => inside(x, y, r)) && !things.some((r) => inside(x, y, r)) && !feet.some(([a, b]) => Math.hypot(x - a, y - b) < FOOT);
}

const STEP = 5;
/** Square metres, to one decimal. */
export function areaOf(i: number): string {
  const on = swept(DAYS[i]!);
  let n = 0;
  for (let x = STEP / 2; x < 2 * WALL; x += STEP) for (let y = STEP / 2; y < HIGH; y += STEP) if (on(x, y)) n++;
  return ((n * STEP * STEP) / 10000).toFixed(1);
}

/** The lanes it drove: to and fro, one below the other. */
function lanes(d: Day): string {
  const on = swept(d);
  let out = '';
  for (let y = 24; y < HIGH - 8; y += LANE) {
    let from = -1;
    for (let x = 0; x <= 2 * WALL; x += 4) {
      const free = on(x - 9, y) && on(x + 9, y) && on(x, y - 8) && on(x, y + 8);
      if (free && from < 0) from = x;
      if (!free && from >= 0) {
        if (x - from > 8) out += `M${from} ${y}H${x - 4}`;
        from = -1;
      }
    }
  }
  return out;
}

const rect = ([x, y, w, h]: Rect, c: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ''} class="${c}"/>`;
const middle = ([x, y, w, h]: Rect) => [x + w / 2, y + h / 2] as const;
/** Two flats beside each other are drawn half as large on a phone: feet and shoes grow a little there. */
const pair = ([x, y, turn]: Feet, k: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"><circle r="${FOOT - 5}" class="rb-ring"/><path class="rb-foot" d="M-4-15C-4-22-17-22-17-14C-17-7-14-5-15 3C-16 14-5 14-5 4C-5-4-4-8-4-15ZM4-15C4-22 17-22 17-14C17-7 14-5 15 3C16 14 5 14 5 4C5-4 4-8 4-15Z"/></g>`;
const cleaner = ([x, y]: readonly [number, number], c: string) => `<g transform="translate(${x} ${y})" class="${c}"><circle r="17"/><path d="M-11-6A13 13 0 0 1 11-6"/><circle r="4.500" cy="4" class="rb-dot"/></g>`;

function flat({ s, to, right }: ReturnType<typeof sides>[number], d: Day): string {
  const rooms = roomsOf(d, right);
  const lone = !d.a;
  const paint = (r: (typeof rooms)[number]) => (!s.clean ? 'grey' : right && !lone ? (s.names?.[0] === '？' ? 'new' : 'next') : r);
  let o = rooms.map((r) => rect(to(ROOMS[r]), `rb-floor rb-${paint(r)}`)).join('');
  if (rooms.length > 1) o += DOORS.map((r, i) => rect(to(r), `rb-floor rb-${paint(i ? 'rou' : 'dai')}`)).join('');
  o += `<g class="${s.clean ? '' : 'rb-dim'}">`;
  const known = rooms.length > 1 ? FIXED : [BED];
  o += known.map((r) => rect(to(r), 'rb-thing', 6)).join('');
  const pillow = to([180, 24, 40, 76]);
  o += rect(pillow, 'rb-soft', 8);
  o += rect(to(s.tansu), 'rb-thing', 3);
  const [tx, ty] = middle(to([TABLE[0] - 1, TABLE[1] - 1, 2, 2]));
  o += `<rect x="${tx - 48}" y="${ty - 26}" width="96" height="52" rx="8" class="rb-table"/>`;
  for (const [i, y] of [ty + 50, ty - 50].entries()) if (i < s.chairs) o += `<rect x="${tx - 17}" y="${y - 15}" width="34" height="30" rx="7" class="rb-table"/>`;
  if (s.boxes) o += BOXES.map((r) => { const [x, y, w, h] = to(r); return `${rect([x, y, w, h], 'rb-box', 2)}<path class="rb-tape" d="M${x} ${y + h / 2}h${w}"/>`; }).join('');
  if (s.plants) o += [[494, 20], [494, 302], [446, 20]].map(([x, y]) => { const [a, b] = middle(to([x! - 1, y! + 12, 2, 2])); return `<circle cx="${a}" cy="${b}" r="14" class="rb-pot"/><path class="rb-leaf" d="M${a} ${b}l-15-9M${a} ${b}l14-11M${a} ${b}l3 17M${a} ${b}l-13 9M${a} ${b}l15 6"/>`; }).join('') + rect(to([200, 168, 80, 52]), 'rb-rug', 10);
  return `${o}</g>`;
}
/** Shoes and names lie over the lanes. */
function over({ s, to, right }: ReturnType<typeof sides>[number], d: Day): string {
  let o = '';
  if (roomsOf(d, right).length > 1) for (let i = 0; i < s.shoes; i++) { const [x, y] = middle(to([24 + i * 19, 512, 2, 2])); o += `<ellipse cx="${x}" cy="${y}" rx="${d.a && d.b ? 8.5 : 6.5}" ry="${d.a && d.b ? 18 : 13}" class="rb-shoe"/>`; }
  // The name of the large room stands beside the hole, clear of the feet at the bed and at the table.
  const edge = right ? 552 : 508;
  const at = [[edge, 198], [middle(to(ROOMS.dai))[0] + (right ? -22 : 22), 206], [middle(to(ROOMS.rou))[0], 440]] as const;
  o += at.map(([x, y], i) => (s.names?.[i] ? `<text x="${x}" y="${y}"${i ? '' : ` text-anchor="${right ? 'start' : 'end'}"`}>${s.names[i]}</text>` : '')).join('');
  return o;
}

/** The map of the i-th run: what is inside the <svg>. */
export function mapAt(i: number): string {
  const d = DAYS[i]!;
  const all = sides(d);
  const lone = all.length === 1;
  let o = '';
  if (d.bit) o += rect([540, 30, 96, 100], 'rb-floor rb-new', 14);
  o += all.map((x) => flat(x, d)).join('');
  if (!lone || d.bit) o += rect(HOLE, `rb-floor rb-${d.gone || d.ban ? 'grey' : 'you'}`);
  o += `<path class="rb-lanes" d="${lanes(d)}"/>`;
  o += all.map((x) => over(x, d)).join('');
  if (d.ban) { const [x, y, w, h] = flip(ROOMS.you); o += `<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="10" class="rb-ban"/>`; }
  if (d.a) o += `<rect x="196" y="324" width="36" height="12" rx="4" class="rb-dock"/>`;
  if (d.b && d.known !== 'one' && (i > 11 || !d.a)) o += `<rect x="${2 * WALL - 232}" y="324" width="36" height="12" rx="4" class="rb-dock"/>`;
  for (const { s } of all) o += (s.feet ?? []).map((f) => pair(f, lone ? 1 : 1.35)).join('');
  if (d.other) o += cleaner(d.other, 'rb-robot rb-is-other');
  return o + cleaner(d.robot, 'rb-robot');
}
export function boxAt(i: number): string {
  const d = DAYS[i]!;
  if (d.a && d.b) return `0 0 ${2 * WALL} ${HIGH}`;
  if (d.a) return d.bit ? `0 0 650 ${HIGH}` : `0 0 ${WALL} ${HIGH}`;
  return `${WALL} 0 ${WALL} ${HIGH}`;
}
