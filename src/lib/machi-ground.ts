/**
 * The land under 町の地図, drawn as one picture for the whole map, so that the town reads as one
 * place and not as a table of tiles: a stream comes down from the pass and winds to the big river,
 * roads run on across districts, and grass turns into paving along curves. Two shapes: `wide` has
 * two columns, `tall` (phones) one. The buildings of machi-art.ts stand on it, tile by tile.
 */
import { DISTRICTS, TILE } from './machi';
import { earth } from './machi-chika';
import { station } from './machi-eki';
import { spring } from './machi-yu';
import { keel, liner } from './machi-fune';
import { shallows } from './machi-kujira';
import { dig } from './machi-mae';
import { core } from './machi-manaka';
import { folds } from './machi-shiwa';
import { icewater } from './machi-ryuhyo';
import { drowned } from './machi-shizunda';
import { underside } from './machi-uragawa';
import { WALL, steep, stoneWall } from './machi-wall';

export type Shape = 'wide' | 'tall';
type Pt = readonly [number, number];

const { w: TW, h: TH } = TILE;
const ROAD = '#f7f3ea';
const DASH = '#d9d1bf';
const WATER = '#8fc0d8';
const FOAM = '#b9dcea';
const BANK = '#a9c594';
const PAVE = '#dcd6c6';
const SAND = '#ecdcb2';
const SEA = '#6fa9c6';

/**
 * 海の底: under 沈んだ商店街 the sea gets deeper in flat bands with wavy edges. `top` is where the picture of that district
 * begins. On a phone its two halves stand one over the other (`part`), so the last band waits for the second half.
 */
export function deeps(x0: number, x1: number, shape: Shape, top: number, end = 560): string {
  const edge = (y: number, f: string) => {
    const waves = Math.ceil((x1 - x0) / 80);
    return fill(`M${x0} ${y}q40-13 80 0${`t80 0`.repeat(waves - 1)}V${top + (shape === 'wide' ? end : TH * 2)}H${x0}Z`, f);
  };
  return edge(top - 4, '#5b98b9') + edge(top + 258, '#4b85a9') + edge(top + (shape === 'wide' ? 524 : TH + 258), '#3d7299');
}

/** Where the left half of each district's picture stands, in the units of the whole map. */
export function origins(shape: Shape): { at: Record<string, Pt>; w: number; h: number } {
  const at: Record<string, Pt> = {};
  let n = 0;
  for (const d of DISTRICTS) {
    at[d.id] = shape === 'tall' ? [0, n * TH] : [(n % 2) * TW, Math.floor(n / 2) * TH];
    n += d.wide ? 2 : 1;
  }
  return { at, w: shape === 'tall' ? TW : TW * 2, h: (shape === 'tall' ? n : n / 2) * TH };
}

/** A smooth line through the points, as many short steps. */
function smooth(pts: readonly Pt[], steps = 10): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const at = (k: 0 | 1) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  }
  return [...out, pts.at(-1)!];
}
/** Half a unit is a quarter of a pixel on a phone: finer than that is only longer. */
const to = (pts: readonly Pt[]) => pts.map(([x, y]) => `${Math.round(x * 2) / 2} ${Math.round(y * 2) / 2}`).join('L');
const line = (d: string, s: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const fill = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
const area = (pts: readonly Pt[], f: string) => fill(`M${to(smooth([...pts, pts[0]]))}Z`, f);

/** The stream, from the pass to the big river. It bends in the free strips between two rows of houses. */
const STREAM: Record<Shape, readonly Pt[]> = {
  wide: [
    [712, 40], [728, 130], [718, 260], [712, 330], [730, 430], [716, 500],
    [770, 580], [730, 670], [722, 800], [716, 890], [694, 990], [700, 1050],
    [664, 1130], [716, 1216], [722, 1350], [738, 1430], [728, 1540],
    // Over the stone wall of 坂の下, and past its pond.
    [742, 1610], [738, 1690], [716, 1790], [718, 1914], [738, 2030], [734, 2110],
    [772, 2208], [728, 2288], [718, 2428], [722, 2538], [730, 2638],
    // Between the two halves of 朝市の通り.
    [712, 2740], [720, 2860], [716, 2990], [730, 3110], [722, 3210],
    [680, 3296], [720, 3386], [720, 3536], [736, 3636], [722, 3736],
    [772, 3848], [728, 3926], [728, 4106], [742, 4186], [742, 4286], [800, 4362], [930, 4382], [1080, 4376],
  ],
  // On a phone it runs along one edge, and crosses to the other between two districts.
  tall: [
    [712, 16], [708, 300], [716, 560], [714, 960], [690, 1050], [560, 1090], [360, 1104], [150, 1116], [30, 1150], [4, 1260],
    [6, 1500], [2, 1800], [8, 2060], [40, 2130], [180, 2178], [380, 2196], [580, 2212], [690, 2250], [714, 2350],
    [712, 2700], [716, 3150], [690, 3230], [560, 3274], [360, 3290], [150, 3304], [30, 3340], [4, 3440],
    [6, 3800], [4, 4240], [8, 4700], [4, 5336], [40, 5422], [180, 5466], [380, 5484], [580, 5498], [690, 5536], [714, 5636],
    [712, 6100], [716, 6600],
    [714, 7192], [712, 7792], [716, 8192], [700, 8302],
  ],
};
const WIDTH: Record<Shape, Pt> = { wide: [26, 48], tall: [34, 52] };
const spine = { wide: smooth(STREAM.wide), tall: smooth(STREAM.tall) };
/** The middle of the stream, for whoever looks at the town from elsewhere (観覧車). */
export const streamLine = (shape: Shape): readonly Pt[] => spine[shape];
const widthAt = (shape: Shape, i: number) => WIDTH[shape][0] + ((WIDTH[shape][1] - WIDTH[shape][0]) * i) / spine[shape].length;

function band(shape: Shape, more: number): string {
  const pts = spine[shape];
  const side = (sign: 1 | -1): Pt[] =>
    pts.map(([x, y], i) => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const half = (widthAt(shape, i) + more) / 2 + Math.sin(i / 4 + sign) * 2;
      return [x - (sign * (b[1] - a[1]) * half) / len, y + (sign * (b[0] - a[0]) * half) / len];
    });
  return `M${to(side(1))}L${to(side(-1).toReversed())}Z`;
}

/** The big river under the green and blue bridge. On the wide map it leaves at the lower right through 横丁. */
const RIVER: Record<Shape, string> = {
  wide: 'M720 20V214Q628 214 604 268 580 352 596 410 600 500 566 550 640 578 720 572V630Q540 640 420 622 310 604 290 560 318 470 372 432 430 392 440 316 452 210 520 110 584 30 720 20Z',
  tall: 'M720 20V214Q628 214 604 268 580 352 606 398 640 440 720 446V540Q560 560 420 544 330 520 372 432 430 392 440 316 452 210 520 110 584 30 720 20Z',
};
const RIVER_LIGHT = 'M690 70Q600 84 560 158M700 150Q640 154 598 212M486 300q-8 62-46 104M540 330q-2 70 6 110';

/** Does a tree standing here (in a district's own picture) stand in water or on its bank? */
export function wet(shape: Shape, district: string, x: number, y: number): boolean {
  const [ox, oy] = origins(shape).at[district];
  const right = shape === 'tall' && x >= TW;
  const px = ox + x - (right ? TW : 0);
  const py = oy + y + (right ? TH : 0);
  if (shape === 'tall' && district === 'kawa' && x > 330 && y > 440) return true;
  return spine[shape].some(([sx, sy], i) => Math.hypot(sx - px, sy - py) < widthAt(shape, i) / 2 + 13);
}

/** How far the road through a row of houses swings from the straight, by district. Straight where things stand on it. */
const SWING: Readonly<Record<string, number>> = { yama: 13, jinja: -12, gakkou: 12, ie: -13, saka: -8, danchi: 12, akichi: -12, asaichi: -7 };
/** Districts whose lower houses have a lane of their own in front. */
const LANES: Record<Shape, readonly string[]> = { wide: ['yama', 'jinja', 'gakkou', 'ie', 'saka', 'danchi', 'akichi', 'asaichi', 'shotengai', 'sento', 'eki'], tall: ['yama', 'gakkou', 'saka', 'danchi', 'asaichi', 'shotengai', 'sento', 'eki'] };

/** Where the last district on land ends. */
const landEnd = (shape: Shape): number => origins(shape).at.kojima[1];

/** The road from the top of the map to the bottom, near `x`: a little to one side past the lower houses. */
function roadDown(shape: Shape, x: number): Pt[] {
  // As far as the coast; there is no road at sea.
  const h = landEnd(shape);
  return smooth(Array.from({ length: Math.round((h * 4) / TH) + 1 }, (_, i): Pt => {
    const tile = Math.floor(i / 4);
    const still = i % 4 !== 3 || tile === 0 || i > (h * 4) / TH - 6;
    return [x + (still ? 0 : tile % 2 ? 13 : -13), (i * TH) / 4];
  }));
}
const roads = new Map<string, Pt[]>();
/** The middle of that road at a height, for what drives on it. */
export function roadX(shape: Shape, x: number, y: number): number {
  const key = `${shape}${x}`;
  const road = roads.get(key) ?? roadDown(shape, x);
  roads.set(key, road);
  const i = Math.max(1, road.findIndex((p) => p[1] >= y));
  const [a, b] = [road[i - 1], road[i]];
  return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1);
}

export function drawGround(shape: Shape): { svg: string; w: number; h: number } {
  const { at, w, h } = origins(shape);
  const out: string[] = [];
  const row = (id: string) => at[id][1];
  const halves = DISTRICTS.flatMap((d) => (d.wide ? [0, 1] : [0]).map((i) => ({
    id: d.id, x: shape === 'wide' ? at[d.id][0] + i * TW : 0, y: at[d.id][1] + (shape === 'tall' ? i * TH : 0),
  })));

  // Grass: darker towards the mountains, lighter by the fields and the gardens.
  out.push(`<rect width="${w}" height="${h}" fill="#cbdcae"/>`);
  const wood = row('gakkou') - 40;
  out.push(area([[-80, -80], [w + 80, -80], [w + 80, wood - 420], [w * 0.8, wood - 300], [w * 0.55, wood - 360], [w * 0.36, wood - 120], [w * 0.14, wood - 40], [-80, wood - 90]], '#b9d2a1'));
  for (const id of ['ie', 'akichi', 'jinja']) {
    const [x, y] = at[id];
    out.push(area([[x + 60, y + 50], [x + 380, y + 10], [x + 690, y + 80], [x + 740, y + 300], [x + 660, y + 500], [x + 330, y + 545], [x + 50, y + 480], [x + 20, y + 260]], '#d8e5c1'));
  }
  // Paving: one town centre, not one box a district. It begins at the foot of the hill.
  if (shape === 'wide') {
    const [n, a, b, c] = [row('saka'), row('danchi'), row('asaichi'), row('eki')];
    out.push(area([[-60, n + 72], [200, n + 54], [470, n + 70], [690, n + 58], [712, n + 260], [724, a - 60], [730, a + 40], [716, a + 260], [760, b + 10], [1040, b - 26], [1330, b + 14], [1520, b + 40], [1520, b + 480], [1300, c - 14], [1010, c + 4], [800, c + 30], [724, c + 250], [720, c + 470], [520, c + 530], [230, c + 500], [-60, c + 530]], PAVE));
  } else
    for (const [from, till] of [['saka', 'saka'], ['danchi', 'danchi'], ['asaichi', 'eki']] as const) {
      const [a, b] = [row(from) + 30, row(till) + 520];
      out.push(area([[-60, a + 20], [200, a - 20], [480, a + 22], [780, a - 6], [790, (a + b) / 2], [780, b], [500, b + 24], [240, b - 16], [-60, b + 14], [-70, (a + b) / 2]], PAVE));
    }
  // The gravel of the old marshalling yard.
  for (const [i, x] of (shape === 'wide' ? [0, TW] : [0, 0]).entries()) {
    const y = at.sousha[1] + (shape === 'tall' ? i * TH : 0);
    for (const [a, b] of [[128, 232], [392, 500]]) out.push(area([[x - 60, y + a + 14], [x + 160, y + a - 6], [x + 380, y + a + 10], [x + 600, y + a - 8], [x + TW + 60, y + a + 8], [x + TW + 60, y + b], [x + 540, y + b + 10], [x + 300, y + b - 6], [x + 120, y + b + 8], [x - 60, y + b - 4]], '#cdc8b8'));
  }
  // The beach, under the snow like everything else.
  const [ux, uy] = at.umi;
  const shores = shape === 'wide' ? [[ux, uy, TW * 2]] as const : [[0, uy, 0], [0, uy + TH, TW]] as const;
  for (const [x, y, wide] of shores) out.push(wide ? area([[x - 80, y + 352], [x + wide * 0.25, y + 330], [x + wide * 0.55, y + 352], [x + wide * 0.8, y + 326], [x + wide + 80, y + 350], [x + wide + 80, y + 700], [x - 80, y + 700]], SAND) : area([[x + 268, y + 350], [x + 460, y + 330], [x + 780, y + 346], [x + 780, y + 530], [x + 520, y + 542], [x + 300, y + 520]], SAND));
  out.push(`<rect class="yuki" width="${w}" height="${h}" fill="#ffffff" opacity=".42"/>`);
  // Beyond the shore there is only water.
  const coast = landEnd(shape);
  out.push(`<rect y="${coast}" width="${w}" height="${h - coast}" fill="${SEA}"/>`);
  out.push(icewater(-80, w + 80, shape, at.ryuhyo[1], TH));
  out.push(liner(shape, at.fune[1], TH));
  out.push(shallows(-80, w + 80, shape, at.kujira[1], TH), keel(shape, at.kujira[1]));
  out.push(drowned(-80, w + 80, shape, at.shizunda[1], TH));
  out.push(deeps(-80, w + 80, shape, at.kaitei[1], TH));
  // And under the bottom of the sea the earth, and the other side of it.
  out.push(earth(shape, w, at.chika[1], TH));
  out.push(folds(shape, w, at.shiwa[1], TH));
  out.push(dig(shape, w, at.mae[1], TH));
  out.push(station(shape, w, at.fukaeki[1], TH));
  out.push(spring(shape, w, at.yu[1], TH));
  out.push(core(shape, w, at.manaka[1], TH));
  out.push(underside(shape, w, at.uragawa[1], TH));

  // The hill ends at 坂の下: a stone wall, over which the stream comes down. On a phone it runs along the top instead.
  const foot = row('saka');
  out.push(shape === 'wide' ? stoneWall(-20, w + 20, foot + WALL, [242, 242 + TW]) : stoneWall(264, w + 20, foot + WALL, []));

  // Water, with a bank.
  const [kx, ky] = at.kawa;
  out.push(fill(band(shape, 18), BANK) + `<g transform="translate(${kx} ${ky})">${line(RIVER[shape], BANK, 18)}</g>`);
  out.push(fill(band(shape, 0), WATER) + `<g transform="translate(${kx} ${ky})">${fill(RIVER[shape], WATER)}${line(RIVER_LIGHT, FOAM, 4)}</g>`);
  const mid = spine[shape];
  for (let i = 6; i < mid.length - 8; i += 9) out.push(line(`M${to(mid.slice(i, i + 4).map(([x, y], k) => [x + (i % 2 ? 6 : -6), y + k] as const))}`, FOAM, 3));

  if (shape === 'wide') {
    const over = foot + WALL + 8;
    const k = mid.reduce((best, [, y], i) => (Math.abs(y - over) < Math.abs(mid[best][1] - over) ? i : best), 0);
    const [x, half] = [mid[k][0], widthAt(shape, k) / 2 - 3];
    const strands = Array.from({ length: 6 }, (_, i) => `M${(x + half * (i / 2.5 - 1)).toFixed(1)} ${over - 8}v17`).join('');
    out.push(line(strands, '#d8ecf4', 4) + line(`M${(x - half).toFixed(1)} ${over + 13}q${(half / 3).toFixed(1)}-7 ${((half * 2) / 3).toFixed(1)} 0${`t${((half * 2) / 3).toFixed(1)} 0`.repeat(2)}`, '#ffffff', 5));
  }

  // The sea. On a phone the left half of the coast is a small bay.
  for (const [x, y, wide] of shores) {
    const shore: Pt[] = wide ? smooth([[x - 90, y + 432], [x + wide * 0.16, y + 414], [x + wide * 0.36, y + 440], [x + wide * 0.58, y + 412], [x + wide * 0.8, y + 440], [x + wide + 90, y + 420]]) : smooth([[x + 330, y + 470], [x + 400, y + 424], [x + 560, y + 410], [x + 790, y + 424]]);
    const rim = wide ? `L${x + wide + 90} ${y + 700}L${x - 90} ${y + 700}Z` : `L${x + 790} ${y + 508}Q${x + 560} ${y + 524} ${x + 400} ${y + 512}Q${x + 336} ${y + 500} ${x + 330} ${y + 470}Z`;
    out.push(fill(`M${to(shore)}${rim}`, SEA) + line(`M${to(shore)}`, '#ffffff', 5) + line(`M${to(shore.map(([a, b]) => [a, b + 15] as const))}`, FOAM, 3));
    if (wide) for (const [a, b] of [[70, 486], [220, 512], [330, 498]]) out.push(line(`M${x + a!} ${y + b!}q9-8 18 0t18 0`, FOAM, 3));
  }

  // Roads. First all lines, then the crossings, then the bridges.
  const across: Pt[][] = [];
  const columns = shape === 'wide' ? [242, 242 + TW] : [242];
  const onLand = halves.filter((p) => p.y < coast);
  for (const y of new Set(onLand.map((p) => p.y))) {
    const cells = onLand.filter((p) => p.y === y).toSorted((a, b) => a.x - b.x);
    across.push(smooth(cells.flatMap((p): Pt[] => {
      const s = SWING[p.id] ?? 0;
      return [[p.x + (p.x ? 0 : -40), y + 270], [p.x + 130, y + 270 + s * 0.8], [p.x + 242, y + 270 + s], [p.x + 420, y + 270 + s * 0.4], [p.x + 600, y + 270 - s * 0.3]];
    }).concat([[w + 40, y + 270]])));
  }
  // The way down ends at the last road before the sea.
  const last = onLand.at(-1)!.y + 270;
  const down = columns.map((x) => roadDown(shape, x).filter(([, y]) => y <= last));
  const lanes = LANES[shape].map((id): Pt[] => {
    const [x, y] = at[id];
    const bend = id.length % 2 ? 7 : -7;
    return smooth([[x - (x ? 0 : 30), y + 528], [x + 130, y + 528 + bend], [x + 300, y + 530], [x + 470, y + 528 - bend], [x + TW, y + 528]]);
  });
  for (const l of lanes) out.push(line(`M${to(l)}`, ROAD, 15));
  for (const l of down) out.push(line(`M${to(l)}`, ROAD, 32));
  for (const l of across) out.push(line(`M${to(l)}`, ROAD, 36));
  for (const l of across) out.push(line(`M${to(l)}`, DASH, 2, ' stroke-dasharray="14 16"'));
  for (const x of columns) out.push(steep(roadX(shape, x, foot + 30), foot + 4, 6));

  // A wooden bridge wherever a road meets the stream.
  const rails = (road: readonly Pt[], half: number) => {
    const hit = road.map((p) => {
      const i = mid.findIndex(([x, y], k) => Math.hypot(x - p[0], y - p[1]) < widthAt(shape, k) / 2 + 5);
      return i >= 0;
    });
    for (let i = 0; i < road.length; i++) {
      if (!hit[i] || hit[i - 1]) continue;
      let j = i;
      while (hit[j + 1]) j++;
      const part = road.slice(Math.max(0, i - 1), j + 2);
      if (part.length < 2) continue;
      const [a, b] = [part[0], part.at(-1)!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [(-(b[1] - a[1]) * half) / len, ((b[0] - a[0]) * half) / len];
      out.push(line(`M${to(part)}`, '#e3cfa8', half * 2 - 2, ' style="stroke-linecap:butt"'));
      for (const s of [1, -1]) out.push(line(`M${to(part.map(([x, y]) => [x + nx * s, y + ny * s]))}`, '#8a5a3c', 6));
    }
  };
  const fine = (road: Pt[]) => road.slice(0, -1).flatMap((p, i): Pt[] => [0, 1, 2, 3, 4, 5].map((k) => [p[0] + ((road[i + 1][0] - p[0]) * k) / 6, p[1] + ((road[i + 1][1] - p[1]) * k) / 6]));
  for (const l of lanes) rails(fine(l), 8);
  for (const l of down) rails(fine(l), 17);
  for (const l of across) rails(fine(l), 19);
  return { svg: out.join(''), w, h };
}
