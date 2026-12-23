/**
 * 「その部屋に、何人ねられる？」の計算。長さはすべて cm。
 *
 * 置き方は、部屋を帯（バンド）に切って考える。帯は「縦に寝る布団を横に並べる」(V) か
 * 「横向きの布団を一列に置く」(H) のどちらか。部屋を90度まわした場合も試す。
 * できた置き方は、部屋から出ないか・重なりすぎないかを必ず確かめる（`valid`）。
 * またぐ人数は、5cm のます目で入口から数える。幅30cmより細いすき間は歩けない。
 */

export type Kind = 'a' | 'k' | 'b';
export type Side = 'top' | 'right' | 'bottom' | 'left';
export type Spot = 0 | 1 | 2;
export type MatType = 'edo' | 'kyo' | 'danchi';
export type HeadMode = 0 | 1 | 2 | 3;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Furniture {
  side: Side;
  /** 壁ぞいの位置（左か上・まん中・右か下） */
  spot: Spot;
  /** 壁ぞいの幅 */
  w: number;
  /** 壁からの出っぱり */
  d: number;
}
export interface Room {
  w: number;
  h: number;
  door: { side: Side; spot: Spot };
  furniture: Furniture[];
}
export type Counts = Record<Kind, number>;

export interface Person {
  id: string;
  kind: Kind;
  name: string;
}
export interface Slot extends Rect {
  kind: Kind;
  /** 長いほうが x 方向（横向き）か y 方向か */
  axis: 'x' | 'y';
  /** 帯の中で、まくらを置く向き（-1 は左か上、1 は右か下） */
  meet: -1 | 1;
}
export interface Layout {
  slots: Slot[];
  /** slots と同じ並びで、入口までにまたぐ人数 */
  cross: number[];
  total: number;
  /** 布団を重ねた長さ（いちばん大きいところ） */
  overlap: number;
  /** 縦向きと横向きがまじっている */
  mixed: boolean;
  /** すき間をあけて敷いている度合い（0 はつめて敷いた形） */
  loose: number;
  /** 布団のまん中から入口までの距離の平均 */
  far: number;
}

export const FUTON: Record<Kind, { w: number; l: number; name: string }> = {
  a: { w: 100, l: 200, name: 'おとな' },
  k: { w: 75, l: 165, name: '子ども' },
  b: { w: 70, l: 120, name: '赤ちゃん' },
};
export const LIMIT: Counts = { a: 8, k: 6, b: 3 };
/** ぜんぶで何人まで */
export const MOST = 12;
/** 赤ちゃんの布団は、ほかの布団からこれだけはなす */
export const BABY_GAP = 20;
/** 少し重ねるときの上限 */
export const MAX_OVERLAP = 10;
/** これより広いすき間は歩ける */
export const AISLE = 30;
export const DOOR_WIDTH = 85;

export const MAT: Record<MatType, { name: string; long: number; short: number }> = {
  edo: { name: '江戸間', long: 176, short: 88 },
  kyo: { name: '京間', long: 191, short: 95.5 },
  danchi: { name: '団地間', long: 170, short: 85 },
};
export const JO = [4.5, 6, 8, 10] as const;
export type Jo = (typeof JO)[number];
/** 畳の短い辺を1とした部屋の大きさ（横、たて） */
export const GRID: Record<Jo, [number, number]> = { 4.5: [3, 3], 6: [3, 4], 8: [4, 4], 10: [4, 5] };

export function roomSize(jo: Jo, type: MatType): { w: number; h: number } {
  const [cols, rows] = GRID[jo];
  // 江戸間の3枚幅は、ふつう 261cm とされる（柱のぶん 88×3 より少しせまい）。
  const unit = MAT[type].short;
  const size = (n: number) => (type === 'edo' && n === 3 ? 261 : Math.floor(n * unit));
  return { w: size(cols), h: size(rows) };
}

/* ---------- 部屋 ---------- */

const horizontal = (side: Side) => side === 'top' || side === 'bottom';

export function furnitureRect(room: { w: number; h: number }, f: Furniture): Rect {
  const length = horizontal(f.side) ? room.w : room.h;
  const depth = horizontal(f.side) ? room.h : room.w;
  const w = Math.min(f.w, length);
  const d = Math.min(f.d, depth);
  const at = ((length - w) * f.spot) / 2;
  if (f.side === 'top') return { x: at, y: 0, w, h: d };
  if (f.side === 'bottom') return { x: at, y: room.h - d, w, h: d };
  if (f.side === 'left') return { x: 0, y: at, w: d, h: w };
  return { x: room.w - d, y: at, w: d, h: w };
}

/** ふすまの開くところ。壁の上の線分（a から b）。 */
export function doorSpan(room: Room): { side: Side; a: number; b: number } {
  const length = horizontal(room.door.side) ? room.w : room.h;
  const w = Math.min(DOOR_WIDTH, length);
  const a = ((length - w) * room.door.spot) / 2;
  return { side: room.door.side, a, b: a + w };
}

export function doorBlocked(room: Room): boolean {
  const door = doorSpan(room);
  return room.furniture.some((f) => {
    const r = furnitureRect(room, f);
    const touches =
      door.side === 'top' ? r.y <= 0 : door.side === 'bottom' ? r.y + r.h >= room.h : door.side === 'left' ? r.x <= 0 : r.x + r.w >= room.w;
    const [from, to] = horizontal(door.side) ? [r.x, r.x + r.w] : [r.y, r.y + r.h];
    return touches && Math.min(to, door.b) - Math.max(from, door.a) > door.b - door.a - AISLE;
  });
}

/* ---------- 人 ---------- */

export function people(counts: Counts): Person[] {
  return (['a', 'k', 'b'] as const).flatMap((kind) =>
    Array.from({ length: counts[kind] }, (_, i) => ({
      id: `${kind}${i + 1}`,
      kind,
      name: kind === 'b' && counts.b === 1 ? FUTON.b.name : `${FUTON[kind].name}${i + 1}`,
    })),
  );
}

export const total = (c: Counts) => c.a + c.k + c.b;

/* ---------- 一列に並べる ---------- */

/** 1本の線の上の、ある区間に、長さのならびを置く。0=手前につめる 1=奥につめる 2=通り道をあける */
function spread(lengths: number[], baby: boolean[], start: number, end: number, overlap: number, variant: number): number[] | null {
  const n = lengths.length;
  const gaps: number[] = Array.from({ length: Math.max(0, n - 1) }, (_, i) => (baby[i] || baby[i + 1] ? BABY_GAP : 0));
  let slack = end - start - lengths.reduce((s, v) => s + v, 0) - gaps.reduce((s, v) => s + v, 0);
  if (slack < 0) {
    const soft = gaps.flatMap((g, i) => (g === 0 ? [i] : []));
    const each = soft.length ? Math.ceil(-slack / soft.length) : Infinity;
    if (each > overlap) return null;
    for (const i of soft) gaps[i] = -each;
    slack = 0;
  }
  let lead = 0;
  if (variant === 1) lead = slack;
  if (variant === 2 && slack > 0) {
    if (gaps.length === 0) lead = slack / 2;
    else {
      const open = gaps.map((g) => Math.max(0, AISLE - g));
      const need = open.reduce((s, v) => s + v, 0);
      if (slack >= need) {
        const extra = (slack - need) / gaps.length;
        for (let i = 0; i < gaps.length; i++) gaps[i]! += open[i]! + extra;
      } else {
        for (let i = 0; i < gaps.length && slack >= open[i]!; i++) {
          gaps[i]! += open[i]!;
          slack -= open[i]!;
        }
        lead = slack / 2;
      }
    }
  }
  const out: number[] = [];
  let at = start + lead;
  for (let i = 0; i < n; i++) {
    out.push(at);
    at += lengths[i]! + (gaps[i] ?? 0);
  }
  return out;
}

/** 帯の中の区間（家具をよけた残り） */
function freeSpans(width: number, blocks: Rect[], y: number, h: number): [number, number][] {
  const cut = blocks
    .filter((r) => r.y < y + h - 0.001 && r.y + r.h > y + 0.001)
    .map((r) => [r.x, r.x + r.w] as const)
    .sort((a, b) => a[0] - b[0]);
  const spans: [number, number][] = [];
  let from = 0;
  for (const [a, b] of cut) {
    if (a > from) spans.push([from, a]);
    from = Math.max(from, b);
  }
  if (from < width) spans.push([from, width]);
  return spans;
}

type Axis = 'V' | 'H';
/** 帯の中の1枚の「帯に沿った長さ」と「帯をまたぐ長さ」 */
const along = (kind: Kind, axis: Axis) => (axis === 'V' ? FUTON[kind].w : FUTON[kind].l);
const across = (kind: Kind, axis: Axis) => (axis === 'V' ? FUTON[kind].l : FUTON[kind].w);

/** 帯の布団を、区間に順に入れる。入らなければ null。 */
function assign(items: Kind[], axis: Axis, spans: [number, number][], overlap: number): Kind[][] | null {
  const groups: Kind[][] = spans.map(() => []);
  let s = 0;
  let used = 0;
  for (const kind of items) {
    for (;;) {
      const span = spans[s];
      if (!span) return null;
      const group = groups[s]!;
      const prev = group[group.length - 1];
      const gap = prev === undefined ? 0 : prev === 'b' || kind === 'b' ? BABY_GAP : -overlap;
      if (used + gap + along(kind, axis) <= span[1] - span[0]) {
        group.push(kind);
        used += gap + along(kind, axis);
        break;
      }
      s++;
      used = 0;
    }
  }
  return groups;
}

interface Band {
  axis: Axis;
  items: Kind[];
}
interface Plan {
  turned: boolean;
  flipped: boolean;
  bands: Band[];
}

const SEQUENCES: Axis[][] = (() => {
  const out: Axis[][] = [];
  let last: Axis[][] = [[]];
  for (let len = 1; len <= 3; len++) {
    last = last.flatMap((s) => [
      [...s, 'V' as const],
      [...s, 'H' as const],
    ]);
    out.push(...last);
  }
  return [...out, ['H', 'H', 'H', 'H'], ['V', 'H', 'H', 'H'], ['H', 'H', 'H', 'H', 'H']];
})();

interface Frame {
  w: number;
  h: number;
  blocks: Rect[];
}

function frameOf(room: Room, turned: boolean, flipped: boolean): Frame {
  const blocks = room.furniture.map((f) => furnitureRect(room, f));
  const w = turned ? room.h : room.w;
  const h = turned ? room.w : room.h;
  return {
    w,
    h,
    blocks: blocks.map((r) => {
      const t = turned ? { x: r.y, y: r.x, w: r.h, h: r.w } : r;
      return flipped ? { ...t, y: h - t.y - t.h } : t;
    }),
  };
}

/** 帯のならび方を順にためし、全員が入るものを `found` に渡す。true が返ったらやめる。 */
function search(room: Room, counts: Counts, overlap: number, found: (plan: Plan) => boolean): void {
  if (total(counts) === 0) return;
  // 布団の面積だけで、部屋より広ければ、さがすまでもない。
  const area = (['a', 'k', 'b'] as const).reduce((sum, k) => sum + counts[k] * (FUTON[k].w - (k === 'b' ? 0 : overlap)) * (FUTON[k].l - (k === 'b' ? 0 : overlap)), 0);
  const used = room.furniture.map((f) => furnitureRect(room, f)).reduce((sum, r) => sum + r.w * r.h, 0);
  if (area > room.w * room.h - used / room.furniture.length || area > room.w * room.h) return;
  for (const flipped of room.furniture.length ? [false, true] : [false]) {
    for (const turned of [false, true]) {
      const frame = frameOf(room, turned, flipped);
      for (const seq of SEQUENCES) {
        if (seq.length > total(counts)) continue;
        const bands: Band[] = [];
        const rest = { ...counts };
        // ここから先はだめ、と分かった状態は、もう一度ためさない。
        const dead = new Set<string>();
        let hits = 0;
        const step = (i: number, y: number, babyBefore: boolean): boolean => {
          const state = `${i},${y},${babyBefore},${rest.a},${rest.k},${rest.b}`;
          if (dead.has(state)) return false;
          const before = hits;
          const axis = seq[i]!;
          const lastBand = i === seq.length - 1;
          for (let a = rest.a; a >= (lastBand ? rest.a : 0); a--) {
            for (let k = rest.k; k >= (lastBand ? rest.k : 0); k--) {
              for (let b = rest.b; b >= (lastBand ? rest.b : 0); b--) {
                if (a + k + b === 0) continue;
                if (!lastBand && a + k + b > total(rest) - (seq.length - 1 - i)) continue;
                const items: Kind[] = [...Array<Kind>(a).fill('a'), ...Array<Kind>(k).fill('k'), ...Array<Kind>(b).fill('b')];
                const h = Math.max(...items.map((x) => across(x, axis)));
                const gap = i === 0 ? 0 : babyBefore || b > 0 ? BABY_GAP : -overlap;
                const top = y + gap;
                if (top + h > frame.h) continue;
                if (!assign(items, axis, freeSpans(frame.w, frame.blocks, top, h), overlap)) continue;
                bands.push({ axis, items });
                rest.a -= a;
                rest.k -= k;
                rest.b -= b;
                if (lastBand) hits++;
                const stop = lastBand ? found({ turned, flipped, bands: bands.slice() }) : step(i + 1, top + h, b > 0);
                bands.pop();
                rest.a += a;
                rest.k += k;
                rest.b += b;
                if (stop) return true;
              }
            }
          }
          if (hits === before) dead.add(state);
          return false;
        };
        if (step(0, 0, false)) return;
      }
    }
  }
}

export function fits(room: Room, counts: Counts, overlap = false): boolean {
  let yes = total(counts) === 0;
  search(room, counts, overlap ? MAX_OVERLAP : 0, () => (yes = true));
  return yes;
}

/* ---------- 置き方を作る ---------- */

/** 部屋から出ない・家具に乗らない・重ねすぎない */
export function valid(room: Room, slots: readonly Slot[], overlap: number): boolean {
  const blocks = room.furniture.map((f) => furnitureRect(room, f));
  const e = 0.01;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]!;
    if (s.x < -e || s.y < -e || s.x + s.w > room.w + e || s.y + s.h > room.h + e) return false;
    if (blocks.some((r) => depth(s, r) > e)) return false;
    for (let j = i + 1; j < slots.length; j++) {
      const t = slots[j]!;
      if (s.kind === 'b' || t.kind === 'b') {
        const dx = Math.max(t.x - (s.x + s.w), s.x - (t.x + t.w));
        const dy = Math.max(t.y - (s.y + s.h), s.y - (t.y + t.h));
        if (Math.max(dx, dy) < BABY_GAP - e) return false;
      } else if (depth(s, t) > overlap + e) return false;
    }
  }
  return true;
}

/** 重なりの深さ（重なっていなければ 0 以下） */
export function depth(a: Rect, b: Rect): number {
  return Math.min(Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
}

function build(room: Room, plan: Plan, overlap: number, vx: number, vy: number, sandwich: boolean): Slot[] | null {
  const frame = frameOf(room, plan.turned, plan.flipped);
  const bands = plan.bands;
  const heights = bands.map((b) => Math.max(...b.items.map((x) => across(x, b.axis))));
  const babies = bands.map((b) => b.items.includes('b'));
  const tops = spread(heights, babies, 0, frame.h, overlap, vy);
  if (!tops) return null;
  const door = doorSpan(room);
  // 部屋の座標での入口のまん中
  const mid = (door.a + door.b) / 2;
  const dx = door.side === 'left' ? 0 : door.side === 'right' ? room.w : mid;
  const dy = door.side === 'top' ? 0 : door.side === 'bottom' ? room.h : mid;
  const slots: Slot[] = [];
  for (let i = 0; i < bands.length; i++) {
    const band = bands[i]!;
    let items = band.items;
    const adults = items.filter((x) => x === 'a');
    const kids = items.filter((x) => x === 'k');
    if (sandwich && adults.length >= 2 && kids.length) {
      items = ['a', ...kids, ...adults.slice(1), ...items.filter((x) => x === 'b')];
    }
    const h = heights[i]!;
    const top = tops[i]!;
    const spans = freeSpans(frame.w, frame.blocks, top, h);
    const groups = assign(items, band.axis, spans, overlap);
    if (!groups) return null;
    // まくらの向き。縦の列どうしがとなり合えば頭合わせ、そうでなければ入口から遠いほう。
    const roomAxis: 'x' | 'y' = (band.axis === 'V') !== plan.turned ? 'y' : 'x';
    let meet: -1 | 1;
    const doorAt = roomAxis === 'x' ? dx : dy;
    meet = doorAt <= (roomAxis === 'x' ? room.w : room.h) / 2 ? 1 : -1;
    const next = bands[i + 1]?.axis === 'V';
    if (band.axis === 'V' && (next || bands[i - 1]?.axis === 'V')) {
      const down = next ? 1 : -1;
      meet = plan.flipped ? (-down as -1 | 1) : down;
    }
    const headLow = band.axis === 'V' ? (plan.flipped ? meet === 1 : meet === -1) : false;
    for (let g = 0; g < spans.length; g++) {
      const group = groups[g]!;
      if (!group.length) continue;
      const xs = spread(
        group.map((x) => along(x, band.axis)),
        group.map((x) => x === 'b'),
        spans[g]![0],
        spans[g]![1],
        overlap,
        vx,
      );
      if (!xs) return null;
      group.forEach((kind, n) => {
        const size = across(kind, band.axis);
        // 短い布団は、まくら側をそろえる。
        const y = band.axis === 'V' && !headLow ? top + h - size : top;
        let r: Rect = { x: xs[n]!, y, w: along(kind, band.axis), h: size };
        if (plan.flipped) r = { ...r, y: frame.h - r.y - r.h };
        if (plan.turned) r = { x: r.y, y: r.x, w: r.h, h: r.w };
        slots.push({ ...r, kind, axis: roomAxis, meet });
      });
    }
  }
  return valid(room, slots, overlap) ? slots : null;
}

/** まくらの向き（-1 は左か上）。mode 0=おまかせ 1=ぎゃく 2・3=みんな同じ向き */
export function headSign(slot: Slot, mode: HeadMode): -1 | 1 {
  if (mode === 0) return slot.meet;
  if (mode === 1) return slot.meet === 1 ? -1 : 1;
  return mode === 2 ? -1 : 1;
}

/* ---------- 夜中にまたぐ人 ---------- */

export const CELL = 5;
const NONE = -1;
const WALL = -2;

export interface Floor {
  cols: number;
  rows: number;
  /** ます目ごとの持ち主。-1 は歩ける床、-2 は家具、0 以上は布団の番号 */
  own: Int16Array;
  door: number[];
}

export function floorOf(room: Room, slots: readonly Slot[]): Floor {
  const cols = Math.ceil(room.w / CELL);
  const rows = Math.ceil(room.h / CELL);
  const own = new Int16Array(cols * rows).fill(NONE);
  const paint = (r: Rect, v: number) => {
    const x0 = Math.max(0, Math.round(r.x / CELL));
    const x1 = Math.min(cols, Math.round((r.x + r.w) / CELL));
    const y0 = Math.max(0, Math.round(r.y / CELL));
    const y1 = Math.min(rows, Math.round((r.y + r.h) / CELL));
    for (let y = y0; y < y1; y++) own.fill(v, y * cols + x0, y * cols + x1);
  };
  slots.forEach((s, i) => paint(s, i));
  for (const f of room.furniture) paint(furnitureRect(room, f), WALL);

  // 30cm 四方が空いているところだけを「歩ける床」にする。
  const size = AISLE / CELL;
  const open = new Uint8Array(own.length);
  const run = new Int16Array(cols);
  for (let y = 0; y < rows; y++) {
    let wide = 0;
    for (let x = 0; x < cols; x++) {
      run[x] = own[y * cols + x] === NONE ? run[x]! + 1 : 0;
      wide = run[x]! >= size ? wide + 1 : 0;
      if (wide >= size) {
        for (let j = y - size + 1; j <= y; j++) open.fill(1, j * cols + x - size + 1, j * cols + x + 1);
      }
    }
  }
  // 細いすき間は、となりの布団の一部として数える（通るとまたぐことになる）。
  let edge: number[] = [];
  for (let c = 0; c < own.length; c++) if (own[c]! >= 0) edge.push(c);
  while (edge.length) {
    const next: number[] = [];
    for (const c of edge) {
      for (const n of around(c, cols, rows)) {
        if (own[n] === NONE && !open[n]) {
          own[n] = own[c]!;
          next.push(n);
        }
      }
    }
    edge = next;
  }

  const { side, a, b } = doorSpan(room);
  const door: number[] = [];
  const from = Math.round(a / CELL);
  const to = Math.round(b / CELL);
  for (let i = from; i < to; i++) {
    const c = side === 'top' ? i : side === 'bottom' ? (rows - 1) * cols + i : side === 'left' ? i * cols : i * cols + cols - 1;
    if (c >= 0 && c < own.length && own[c] !== WALL) door.push(c);
  }
  return { cols, rows, own, door };
}

function around(c: number, cols: number, rows: number): number[] {
  const x = c % cols;
  const y = (c - x) / cols;
  const out: number[] = [];
  if (x > 0) out.push(c - 1);
  if (x < cols - 1) out.push(c + 1);
  if (y > 0) out.push(c - cols);
  if (y < rows - 1) out.push(c + cols);
  return out;
}

/** 赤ちゃんは、ほかの道があるかぎりまたがない。 */
const weigh = (slots: readonly Slot[], i: number) => (slots[i]!.kind === 'b' ? 12 : 1);

/** それぞれの布団から入口まで、何人またぐか。道がないときは 99。 */
export function crossings(room: Room, slots: readonly Slot[]): number[] {
  const { cols, rows, own, door } = floorOf(room, slots);
  const cost = new Int16Array(own.length).fill(32000);
  const count = new Uint8Array(own.length);
  const queue: number[][] = [];
  const push = (c: number, v: number, n: number) => {
    if (v >= cost[c]!) return;
    cost[c] = v;
    count[c] = n;
    (queue[v] ??= []).push(c);
  };
  for (const c of door) {
    const o = own[c]!;
    push(c, o >= 0 ? weigh(slots, o) : 0, o >= 0 ? 1 : 0);
  }
  const best = slots.map(() => 32000);
  const out = slots.map(() => 99);
  for (let v = 0; v < queue.length; v++) {
    const list = queue[v];
    if (!list) continue;
    for (let i = 0; i < list.length; i++) {
      const c = list[i]!;
      if (cost[c] !== v) continue;
      const o = own[c]!;
      if (o >= 0 && v - weigh(slots, o) < best[o]!) {
        best[o] = v - weigh(slots, o);
        out[o] = count[c]! - 1;
      }
      for (const n of around(c, cols, rows)) {
        const t = own[n]!;
        if (t === WALL) continue;
        const enter = t >= 0 && t !== o;
        push(n, v + (enter ? weigh(slots, t) : 0), count[c]! + (enter ? 1 : 0));
      }
    }
  }
  return out;
}

export interface Walk {
  /** 布団のまん中から入口までの折れ線（cm） */
  points: [number, number][];
  /** またぐ相手の布団の番号（順に） */
  over: number[];
  /** 相手の布団に足を入れる場所 */
  at: [number, number][];
}

export function walk(room: Room, slots: readonly Slot[], me: number): Walk | null {
  const { cols, rows, own, door } = floorOf(room, slots);
  const s = slots[me]!;
  const cell = (x: number, y: number) =>
    Math.min(rows - 1, Math.floor(y / CELL)) * cols + Math.min(cols - 1, Math.floor(x / CELL));
  const start = cell(s.x + s.w / 2, s.y + s.h / 2);
  const goal = new Set(door);
  const cost = new Float64Array(own.length).fill(Infinity);
  const prev = new Int32Array(own.length).fill(-1);
  const heap: [number, number][] = [];
  const push = (v: number, c: number) => {
    heap.push([v, c]);
    for (let i = heap.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (heap[p]![0] <= heap[i]![0]) break;
      [heap[p], heap[i]] = [heap[i]!, heap[p]!];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        let m = i;
        for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k]![0] < heap[m]![0]) m = k;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i]!, heap[m]!];
        i = m;
      }
    }
    return top;
  };
  cost[start] = 0;
  push(0, start);
  let end = -1;
  while (heap.length) {
    const [v, c] = pop();
    if (v > cost[c]!) continue;
    if (goal.has(c)) {
      end = c;
      break;
    }
    const x = c % cols;
    const y = (c - x) / cols;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x + dx < 0 || x + dx >= cols || y + dy < 0 || y + dy >= rows) continue;
        const n = (y + dy) * cols + x + dx;
        const t = own[n]!;
        if (t === WALL) continue;
        // ななめに進むときは、角の家具をすりぬけない。
        if (dx && dy && (own[c + dx] === WALL || own[c + dy * cols] === WALL)) continue;
        const enter = t >= 0 && t !== own[c] && t !== me;
        const next = v + (enter ? 100000 * weigh(slots, t) : 0) + (dx && dy ? 14 : 10);
        if (next < cost[n]!) {
          cost[n] = next;
          prev[n] = c;
          push(next, n);
        }
      }
    }
  }
  if (end < 0) return null;
  const cells: number[] = [];
  for (let c = end; c >= 0; c = prev[c]!) cells.push(c);
  cells.reverse();
  const point = (c: number): [number, number] => [((c % cols) + 0.5) * CELL, (Math.floor(c / cols) + 0.5) * CELL];
  const over: number[] = [];
  const at: [number, number][] = [];
  for (const c of cells) {
    const o = own[c]!;
    if (o >= 0 && o !== me && !over.includes(o)) {
      over.push(o);
      at.push(point(c));
    }
  }
  const points = simplify(cells.map(point), 6);
  const d = doorSpan(room);
  const last = points[points.length - 1]!;
  points.push(
    d.side === 'top' ? [last[0], -14] : d.side === 'bottom' ? [last[0], room.h + 14] : d.side === 'left' ? [-14, last[1]] : [room.w + 14, last[1]],
  );
  return { points, over, at };
}

function simplify(points: [number, number][], limit: number): [number, number][] {
  if (points.length < 3) return points;
  const [ax, ay] = points[0]!;
  const [bx, by] = points[points.length - 1]!;
  const length = Math.hypot(bx - ax, by - ay) || 1;
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!;
    const d = Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length;
    if (d > far) {
      far = d;
      index = i;
    }
  }
  if (far <= limit) return [points[0]!, points[points.length - 1]!];
  return [...simplify(points.slice(0, index + 1), limit).slice(0, -1), ...simplify(points.slice(index), limit)];
}

/* ---------- まとめ ---------- */

export interface Ask {
  room: Room;
  counts: Counts;
  overlap: boolean;
  /** よく起きる人の id（'a1' など） */
  restless?: string | null;
  /** またぐ人をへらすことを、いちばんに考える */
  fewer?: boolean;
}

export interface Solved {
  /** 布団が入る人数。counts より少ないことがある。 */
  counts: Counts;
  people: Person[];
  /** よい順の置き方。slots と cross は people と同じ並び。 */
  layouts: Layout[];
  /** どの置き方でも、これより少ないまたぎ方はない（計算した中で） */
  least: number;
}

/** ためす置き方をしぼる。そろった形を先に。 */
function plansFor(room: Room, counts: Counts, overlap: number): Plan[] {
  const found: { plan: Plan; score: number }[] = [];
  const seen = new Set<string>();
  let looked = 0;
  search(room, counts, overlap, (plan) => {
    const key = `${plan.turned}${plan.flipped}${plan.bands.map((b) => `${b.axis}${b.items.join('')}`).join('|')}`;
    if (!seen.has(key)) {
      seen.add(key);
      const dirs = new Set(plan.bands.map((b) => b.axis));
      const sizes = plan.bands.map((b) => b.items.length);
      const score = (dirs.size - 1) * 100 + plan.bands.length * 10 + Math.max(...sizes) - Math.min(...sizes);
      found.push({ plan, score });
    }
    return ++looked >= 6000;
  });
  found.sort((a, b) => a.score - b.score);
  // そろった置き方と、まじった置き方の両方を残す。
  const tidy = found.filter((f) => f.score < 100).slice(0, 18);
  const mixed = found.filter((f) => f.score >= 100).slice(0, 18);
  return [...tidy, ...mixed].map((f) => f.plan);
}

/** 置き方をならべる。全員入らないときは、入る人数までへらす。 */
export function solve(ask: Ask): Solved {
  const { room, overlap } = ask;
  const ov = overlap ? MAX_OVERLAP : 0;
  const counts = fits(room, ask.counts, overlap) ? ask.counts : largest(room, ask.counts, overlap);
  const who = people(counts);
  if (!who.length) return { counts, people: who, layouts: [], least: 0 };

  const seen = new Set<string>();
  const all: Layout[] = [];
  for (const plan of plansFor(room, counts, ov)) {
    const sandwiches = plan.bands.some((b) => b.items.filter((x) => x === 'a').length >= 2 && b.items.includes('k')) ? [true, false] : [false];
    for (const sandwich of sandwiches) {
      for (const vy of [0, 1, 2]) {
        for (const vx of [0, 1, 2]) {
          const slots = build(room, plan, ov, vx, vy, sandwich);
          if (!slots) continue;
          const key = slots
            .map((s) => `${s.kind}${Math.round(s.x / 10)},${Math.round(s.y / 10)},${s.axis}`)
            .sort()
            .join(' ');
          // 同じ形は一度だけ。つめて敷いた形（vx, vy が 0 か 1）を先に見るので、そちらが残る。
          if (seen.has(key)) continue;
          seen.add(key);
          const cross = crossings(room, slots);
          let overlapUsed = 0;
          for (let i = 0; i < slots.length; i++) {
            for (let j = i + 1; j < slots.length; j++) overlapUsed = Math.max(overlapUsed, depth(slots[i]!, slots[j]!));
          }
          const door = doorSpan(room);
          const at = (door.a + door.b) / 2;
          const dx = door.side === 'left' ? 0 : door.side === 'right' ? room.w : at;
          const dy = door.side === 'top' ? 0 : door.side === 'bottom' ? room.h : at;
          all.push({
            loose: Number(vx === 2) + Number(vy === 2),
            far: slots.reduce((sum, s) => sum + Math.hypot(s.x + s.w / 2 - dx, s.y + s.h / 2 - dy), 0) / slots.length,
            slots,
            cross,
            total: cross.reduce((s, v, i) => s + (slots[i]!.kind === 'b' ? 0 : v), 0),
            overlap: overlapUsed,
            mixed: new Set(slots.map((s) => s.axis)).size > 1,
          });
        }
      }
    }
  }

  const restless = who.findIndex((p) => p.id === ask.restless && p.kind !== 'b');
  const arranged = all.map((l) => arrange(l, who, restless));
  const stepsOnBaby = (l: Layout) => l.cross.some((v, i) => v > 11 && who[i]!.kind !== 'b');
  const upright: 'x' | 'y' = room.door.side === 'left' || room.door.side === 'right' ? 'x' : 'y';
  const score = (l: Layout): number[] => {
    const own = restless >= 0 ? l.cross[restless]! : 0;
    const tidy = [l.overlap > 0.5 ? 1 : 0, l.mixed ? 1 : 0];
    // ふつうは、足を入口の壁へ向けた「川の字」を、入口から遠いほうへ つめて敷く。
    // 「へらす」ときは、またぐ数がいちばん少ないもの。
    const sideways = l.slots.filter((s) => s.axis !== upright).length;
    return ask.fewer
      ? [Number(stepsOnBaby(l)), own, l.total, ...tidy, l.loose, -l.far]
      : [Number(stepsOnBaby(l)), own, tidy[0]!, sideways, l.loose, -Math.round(l.far / 10), l.total];
  };
  const ranked = arranged
    .map((l) => ({ l, s: score(l) }))
    .sort((a, b) => {
      for (let i = 0; i < a.s.length; i++) if (a.s[i] !== b.s[i]) return a.s[i]! - b.s[i]!;
      return 0;
    })
    .map((x) => x.l);
  // 「別の置き方」が見て分かるように、向きや場所が大きくちがうものだけ残す。
  const shapes = new Set<string>();
  const layouts = ranked.filter((l) => {
    const key = l.slots
      .map((s) => `${s.axis}${Math.round((s.x + s.w / 2) / 45)},${Math.round((s.y + s.h / 2) / 45)}`)
      .sort()
      .join(' ');
    if (shapes.has(key)) return false;
    shapes.add(key);
    return true;
  });
  return { counts, people: who, layouts: layouts.slice(0, 8), least: Math.min(...all.map((l) => l.total)) };
}

/** 布団の並びを人の並びに合わせる。よく起きる人は、またぐ数がいちばん少ない布団へ。 */
function arrange(layout: Layout, who: Person[], restless: number): Layout {
  const order: number[] = [];
  for (const kind of ['a', 'k', 'b'] as const) {
    const mine = layout.slots.flatMap((s, i) => (s.kind === kind ? [i] : []));
    mine.sort((a, b) => layout.slots[a]!.y - layout.slots[b]!.y || layout.slots[a]!.x - layout.slots[b]!.x);
    if (restless >= 0 && who[restless]!.kind === kind) {
      let best = 0;
      mine.forEach((s, i) => {
        if (layout.cross[s]! < layout.cross[mine[best]!]!) best = i;
      });
      const [chosen] = mine.splice(best, 1);
      mine.splice(Number(who[restless]!.id.slice(1)) - 1, 0, chosen!);
    }
    order.push(...mine);
  }
  return { ...layout, slots: order.map((i) => layout.slots[i]!), cross: order.map((i) => layout.cross[i]!) };
}

/** 入らないときに、寝られる組み合わせ。おとな、子ども、赤ちゃんの順に、できるだけ残す。 */
export function largest(room: Room, counts: Counts, overlap = false): Counts {
  for (let a = counts.a; a >= 0; a--) {
    for (let k = counts.k; k >= 0; k--) {
      for (let b = counts.b; b >= 0; b--) {
        const next = { a, k, b };
        if (total(next) && fits(room, next, overlap)) return next;
      }
    }
  }
  return { a: 0, k: 0, b: 0 };
}

/** 横かたてが、あと何cm広ければ全員入るか（300cmまで）。 */
export function shortfall(room: Room, counts: Counts, overlap: boolean, side: 'w' | 'h'): number | null {
  const bigger = (cm: number): Room => ({ ...room, [side]: room[side] + cm });
  if (!fits(bigger(300), counts, overlap)) return null;
  let lo = 0;
  let hi = 300;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(bigger(mid), counts, overlap)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** 全員は入らないときの、「こうすれば入る」。 */
export function tips(ask: Ask): string[] {
  const { room, counts, overlap } = ask;
  if (fits(room, counts, overlap)) return [];
  const out: string[] = [];
  if (!overlap && fits(room, counts, true)) out.push('布団を少し重ねれば、全員入ります。');
  if (counts.k >= 2) {
    for (let pairs = 1; pairs <= Math.floor(counts.k / 2); pairs++) {
      const next = { ...counts, a: counts.a + pairs, k: counts.k - pairs * 2 };
      if (fits(room, next, overlap)) {
        out.push(`子ども${pairs * 2}人が、大人の布団${pairs}枚に2人ずつ寝れば入ります。`);
        break;
      }
    }
  }
  if (room.furniture.length && fits({ ...room, furniture: [] }, counts, overlap)) out.push('家具をほかの部屋へ出せば入ります。');
  const more = (['w', 'h'] as const)
    .map((side) => ({ side, cm: shortfall(room, counts, overlap, side) }))
    .filter((x): x is { side: 'w' | 'h'; cm: number } => x.cm !== null)
    .sort((a, b) => a.cm - b.cm)[0];
  if (more) out.push(`部屋の${more.side === 'w' ? '横' : 'たて'}が、あと${more.cm}cm広ければ入ります。`);
  if (!out.length) out.push('この部屋だけでは足りません。ほかの部屋にも分けて敷いてください。');
  return out;
}

/* ---------- 入力の保存とリンク ---------- */

export interface State {
  /** 0 は「長さで入れる」 */
  jo: Jo | 0;
  mat: MatType;
  w: number;
  h: number;
  door: { side: Side; spot: Spot };
  furniture: Furniture[];
  counts: Counts;
  overlap: boolean;
  restless: string | null;
  head: HeadMode;
}

export const STORE_KEY = 'tool:futon:state';
export const SIZE = { min: 150, max: 800 };
export const FURN_W = { min: 20, max: 400 };
export const FURN_D = { min: 20, max: 200 };
export const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
export const SIDE_NAME: Record<Side, string> = { top: '上', right: '右', bottom: '下', left: '左' };

export function defaultState(): State {
  return {
    jo: 6,
    mat: 'edo',
    ...roomSize(6, 'edo'),
    door: { side: 'bottom', spot: 0 },
    furniture: [],
    counts: { a: 2, k: 2, b: 0 },
    overlap: false,
    restless: null,
    head: 0,
  };
}

export function roomOf(state: State): Room {
  const size = state.jo ? roomSize(state.jo, state.mat) : { w: state.w, h: state.h };
  return { ...size, door: state.door, furniture: state.furniture };
}

export function toQuery(s: State): string {
  const q = new URLSearchParams();
  if (s.jo) {
    q.set('jo', String(s.jo));
    q.set('mat', s.mat);
  } else q.set('size', `${s.w}x${s.h}`);
  q.set('door', `${s.door.side}.${s.door.spot}`);
  q.set('p', `${s.counts.a}.${s.counts.k}.${s.counts.b}`);
  for (const f of s.furniture) q.append('f', `${f.side}.${f.spot}.${f.w}.${f.d}`);
  if (s.overlap) q.set('ov', '1');
  if (s.restless) q.set('night', s.restless);
  if (s.head) q.set('head', String(s.head));
  return q.toString();
}

export function fromQuery(search: string): State {
  const q = new URLSearchParams(search);
  const state = defaultState();
  const int = (v: string | undefined, min: number, max: number, or: number) => {
    const n = Math.round(Number(v));
    return v !== undefined && v !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : or;
  };
  const mat = q.get('mat');
  if (mat === 'edo' || mat === 'kyo' || mat === 'danchi') state.mat = mat;
  const jo = JO.find((v) => String(v) === q.get('jo'));
  if (jo) state.jo = jo;
  Object.assign(state, roomSize(state.jo || 6, state.mat));
  const size = q.get('size')?.split('x');
  if (size) {
    state.jo = 0;
    state.w = int(size[0], SIZE.min, SIZE.max, state.w);
    state.h = int(size[1], SIZE.min, SIZE.max, state.h);
  }
  const side = (v: string | undefined) => SIDES.find((x) => x === v);
  const door = q.get('door')?.split('.');
  if (door && side(door[0])) state.door = { side: side(door[0])!, spot: int(door[1], 0, 2, 1) as Spot };
  const p = q.get('p')?.split('.');
  if (p) state.counts = { a: int(p[0], 0, LIMIT.a, 0), k: int(p[1], 0, LIMIT.k, 0), b: int(p[2], 0, LIMIT.b, 0) };
  state.furniture = q
    .getAll('f')
    .slice(0, 2)
    .flatMap((text) => {
      const [s, spot, w, d] = text.split('.');
      if (!side(s)) return [];
      return [{ side: side(s)!, spot: int(spot, 0, 2, 0) as Spot, w: int(w, FURN_W.min, FURN_W.max, 100), d: int(d, FURN_D.min, FURN_D.max, 45) }];
    });
  state.overlap = q.get('ov') === '1';
  const night = q.get('night');
  if (night && /^[ak][1-8]$/.test(night)) state.restless = night;
  state.head = int(q.get('head') ?? undefined, 0, 3, 0) as HeadMode;
  return state;
}
