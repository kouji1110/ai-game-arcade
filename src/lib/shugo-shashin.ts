/**
 * 「集合写真の並び方」の計算。長さは cm。カメラは (0, height, 0) で、まっすぐ前（z）を向く。
 * 顔がかくれるかは、ピンホールの投影で、手前の人の頭・髪・肩が顔の丸の4分の1より多くにかぶるかで決める。
 * 画面の絵（src/scripts/shashin-draw.ts）は、ここで出した同じ数から描く。
 */

export type Kind = 'adult' | 'teen' | 'child' | 'small' | 'baby';
export type Pose = 'floor' | 'chair' | 'stand' | 'held';
export type PlaceId = 'r6' | 'r8' | 'out';

export interface Person {
  id: number;
  kind: Kind;
  cm: number;
  /** いすがいい（床にすわれない・長く立てない） */
  chair: boolean;
  name: string;
  /** 絵の見た目の番号 */
  look: number;
  /** 赤ちゃんだけ：だっこする人の id。なければ、おまかせ */
  by?: number;
}

export interface State {
  people: Person[];
  place: PlaceId;
  /** スマホを縦にする */
  tall: boolean;
}

export interface Spot {
  id: number;
  x: number;
  /** カメラからの奥行き */
  z: number;
  /** 顔の中心の高さ */
  y: number;
  /** 頭の半径 */
  r: number;
  /** 肩はば */
  sw: number;
  pose: Pose;
}

export interface Shot {
  spots: Spot[];
  /** スマホを置く高さ */
  height: number;
  /** いちばん前の列までの距離 */
  front: number;
  /** 顔がかくれる人 */
  hidden: number[];
  /** 場所がたりないとき、何がたりないか */
  short: 'wide' | 'deep' | null;
  /** タイマーを押す人（いすの人・赤ちゃんをだく人でない大人） */
  presser: number | null;
}

export const KINDS: Record<Kind, { name: string; cm: number; min: number; max: number; r: number; sw: number }> = {
  adult: { name: '大人', cm: 165, min: 135, max: 200, r: 11.5, sw: 45 },
  teen: { name: '中学生', cm: 158, min: 135, max: 190, r: 11, sw: 41 },
  child: { name: '小学生', cm: 130, min: 100, max: 165, r: 10.5, sw: 35 },
  small: { name: '小さい子', cm: 105, min: 75, max: 125, r: 10, sw: 29 },
  baby: { name: '赤ちゃん', cm: 70, min: 50, max: 90, r: 8, sw: 22 },
};

/** width は横はば、length は人とスマホを置ける奥行き。 */
export const PLACES: Record<PlaceId, { name: string; width: number; length: number }> = {
  r6: { name: '6畳の部屋', width: 270, length: 360 },
  r8: { name: '8畳の部屋', width: 360, length: 360 },
  out: { name: '庭・外', width: 900, length: 800 },
};

/** 横にした26mmほどのレンズ（横69度）と、縦にしたとき（横53度）。tan(画角の半分)。 */
export const lens = (tall: boolean) => (tall ? { h: 0.5, v: 0.6667 } : { h: 0.6875, v: 0.5156 });

/** 横w・縦hの場所に、写真のわく（4:3か3:4）をいちばん大きく置く。 */
export function frameIn(w: number, h: number, tall: boolean): { x: number; y: number; w: number; h: number } {
  const ratio = tall ? 3 / 4 : 4 / 3;
  const fw = Math.min(w, h * ratio);
  return { x: (w - fw) / 2, y: (h - fw / ratio) / 2, w: fw, h: fw / ratio };
}

/** はしの8%には顔を置かない（広いレンズは、はしの顔がのびる）。 */
const SAFE = 0.84;
const SEAT = 42;
/** 床の列・いすの列・立つ列の、前の列からの奥行き。 */
const DEPTH = { floor: 0, chair: 55, stand: 105 } as const;
export const MAX_PEOPLE = 20;
export const MIN_PEOPLE = 2;

export function headY(cm: number, pose: Pose, r: number): number {
  if (pose === 'stand') return cm - r;
  if (pose === 'chair') return SEAT + cm * 0.52 - r;
  return 8 + cm * 0.52 - r;
}

const DEF: readonly [string, Kind, number, boolean, number][] = [
  ['おじいちゃん', 'adult', 164, true, 0],
  ['おばあちゃん', 'adult', 150, true, 1],
  ['お父さん', 'adult', 173, false, 2],
  ['お母さん', 'adult', 160, false, 3],
  ['おじさん', 'adult', 178, false, 4],
  ['中学生', 'teen', 156, false, 5],
  ['小学生', 'child', 128, false, 6],
  ['5歳', 'small', 108, false, 7],
];

export const defaultState = (): State => ({
  people: DEF.map(([name, kind, cm, chair, look], id) => ({ id, kind, cm, chair, name, look })),
  place: 'r8',
  tall: false,
});

/** 足した人の見た目。同じ見た目が続かないように、まだ少ないものから。 */
const LOOKS: Record<Kind, number[]> = { adult: [2, 3, 4, 8, 9, 0, 1], teen: [5, 10], child: [6, 11], small: [7, 12], baby: [13] };

export function addPerson(state: State, kind: Kind): Person | null {
  if (state.people.length >= MAX_PEOPLE) return null;
  const used = (look: number) => state.people.filter((p) => p.look === look).length;
  const look = [...LOOKS[kind]].sort((a, b) => used(a) - used(b))[0]!;
  const id = state.people.reduce((m, p) => Math.max(m, p.id), -1) + 1;
  const person = { id, kind, cm: KINDS[kind].cm, chair: false, name: '', look };
  state.people.push(person);
  return person;
}

export function labelOf(people: readonly Person[], id: number): string {
  const p = people.find((q) => q.id === id);
  if (!p) return '';
  if (p.name) return p.name;
  const same = people.filter((q) => q.kind === p.kind);
  return same.length > 1 ? `${KINDS[p.kind].name}${same.indexOf(p) + 1}` : KINDS[p.kind].name;
}

/** 保存した文字から戻す。こわれていたら見本。 */
export function parseState(text: string): State {
  try {
    const raw = JSON.parse(text) as State;
    const kept = raw.people.slice(0, MAX_PEOPLE);
    const people = kept.map((p, i): Person => {
      const k = KINDS[p.kind];
      if (!k) throw new Error('kind');
      return {
        id: i,
        kind: p.kind,
        cm: Math.min(k.max, Math.max(k.min, Math.round(Number(p.cm)) || k.cm)),
        chair: p.chair === true && p.kind !== 'baby',
        name: String(p.name ?? '').slice(0, 8),
        look: Number.isInteger(p.look) && p.look >= 0 && p.look < 14 ? p.look : 2,
      };
    });
    // 番号はふり直したので、だっこする人も新しい番号で
    kept.forEach((p, i) => {
      const by = p.by === undefined ? -1 : kept.findIndex((o) => o.id === p.by);
      if (people[i]!.kind === 'baby' && canHold(people[by])) people[i]!.by = by;
    });
    if (people.length < MIN_PEOPLE) return defaultState();
    return { people, place: PLACES[raw.place] ? raw.place : 'r8', tall: raw.tall === true };
  } catch {
    return defaultState();
  }
}

const spot = (p: Person, x: number, z: number, pose: Pose): Spot => ({ id: p.id, x, z, y: headY(p.cm, pose, KINDS[p.kind].r), r: KINDS[p.kind].r, sw: KINDS[p.kind].sw, pose });

/** 顔の丸の中にとる点（半径1の丸に、むらなく）。 */
const SAMPLES: readonly (readonly [number, number])[] = Array.from({ length: 40 }, (_, i) => {
  const d = Math.sqrt((i + 0.5) / 40) * 0.92;
  const a = i * 2.39996;
  return [d * Math.cos(a), d * Math.sin(a)] as const;
});

/** 手前の人のために、顔のどれだけがかくれるか（0〜1）。 */
export function coveredShare(face: Spot, spots: readonly Spot[], height: number): number {
  const u = face.x / face.z;
  const v = (face.y - height) / face.z;
  const rr = face.r / face.z;
  const near: { u: number; v: number; head: number; top: number; half: number; corner: number }[] = [];
  for (const o of spots) {
    if (o.id === face.id || o.z > face.z - 5) continue;
    const ou = o.x / o.z;
    const half = o.sw / 2 / o.z;
    if (Math.abs(ou - u) > half + rr * 2) continue;
    const ov = (o.y - height) / o.z;
    const top = (o.y - height - o.r * 1.25) / o.z;
    const head = (o.r * 1.15) / o.z;
    if (v - rr > ov + head) continue;
    near.push({ u: ou, v: ov, head, top, half, corner: half * 0.55 });
  }
  if (!near.length) return 0;
  let n = 0;
  for (const [sx, sy] of SAMPLES) {
    const pu = u + sx * rr;
    const pv = v + sy * rr;
    for (const o of near) {
      const dx = pu - o.u;
      const dy = pv - o.v;
      let hit = dx * dx + dy * dy < o.head * o.head;
      if (!hit && pv < o.top) {
        // 肩から下。肩の角は丸い。
        const ex = Math.abs(dx) - (o.half - o.corner);
        const ey = pv - (o.top - o.corner);
        hit = Math.abs(dx) < o.half && (ex <= 0 || ey <= 0 || ex * ex + ey * ey < o.corner * o.corner);
      }
      if (hit) {
        n++;
        break;
      }
    }
  }
  return n / SAMPLES.length;
}

export const HIDDEN_OVER = 0.25;
const hiddenIn = (spots: readonly Spot[], height: number) => spots.filter((s) => coveredShare(s, spots, height) > HIDDEN_OVER).map((s) => s.id);

/** 全員が画面の中（はしをのぞく）に入る、いちばん近い距離。 */
export function frontNeeded(rel: readonly Spot[], height: number, tall: boolean): number {
  const { h, v } = lens(tall);
  let front = 130;
  for (const s of rel) {
    front = Math.max(
      front,
      (Math.abs(s.x) + s.r) / (h * SAFE) - s.z,
      (Math.abs(s.x) + s.sw / 2) / (h * 0.97) - s.z,
      (s.y + s.r * 1.4 - height) / (v * SAFE) - s.z,
      height / (v * 0.97) - s.z,
    );
  }
  return front;
}

/** 列の中の人を左から順に、まん中をそろえて置く。squeeze は肩を重ねるぶん。 */
function lay(row: readonly Person[], pose: 'floor' | 'chair' | 'stand', z: number, shift: number, squeeze: number): Spot[] {
  const widths = row.map((p) => (KINDS[p.kind].sw + (pose === 'chair' ? 8 : 3)) * squeeze);
  let x = -widths.reduce((a, b) => a + b, 0) / 2 + shift;
  return row.map((p, i) => {
    const s = spot(p, x + widths[i]! / 2, z, pose);
    x += widths[i]!;
    return s;
  });
}

/** だっこをたのめるのは、小学生から上。 */
export const canHold = (p: Person | undefined) => !!p && p.kind !== 'baby' && p.kind !== 'small';

/** 赤ちゃんは胸でだっこ。えらんだ人がいればその人、いなければ大人（いすの人が先）。 */
function hold(babies: readonly Person[], spots: Spot[], people: readonly Person[]): Spot[] {
  const adults = spots.filter((s) => people.find((p) => p.id === s.id)?.kind === 'adult');
  adults.sort((a, b) => Number(b.pose === 'chair') - Number(a.pose === 'chair'));
  const chosen = (p: Person) => spots.find((s) => s.id === p.by);
  const busy = new Set(babies.map((p) => chosen(p)?.id));
  const all = adults.length ? adults : spots;
  const holders = all.some((s) => !busy.has(s.id)) ? all.filter((s) => !busy.has(s.id)) : all;
  let turn = 0;
  return babies.map((p, i) => {
    const h = chosen(p) ?? holders[turn++ % Math.max(1, holders.length)];
    const r = KINDS.baby.r;
    if (!h) return spot(p, (i - (babies.length - 1) / 2) * 30, 0, 'floor');
    return { id: p.id, x: h.x + 9, z: h.z - 14, y: h.y - h.r - r - 3, r, sw: KINDS.baby.sw, pose: 'held' as Pose };
  });
}

const span = (spots: readonly Spot[]) => (spots.length ? Math.max(...spots.map((s) => s.x + s.sw / 2)) - Math.min(...spots.map((s) => s.x - s.sw / 2)) : 0);

function finish(state: State, rel: Spot[], height: number, presser: number | null): Shot {
  const room = PLACES[state.place];
  const front = Math.ceil(frontNeeded(rel, height, state.tall));
  const spots = rel.map((s) => ({ ...s, z: s.z + front }));
  const deepest = Math.max(...spots.map((s) => s.z));
  const short = span(spots) > room.width ? 'wide' : deepest + 20 > room.length ? 'deep' : null;
  return { spots, height, front, short, presser, hidden: hiddenIn(spots, height) };
}

const HEIGHTS = [70, 80, 90, 100, 110, 120, 130, 140, 150] as const;

/** ならべ方をさがす。低い人ほど前。同じ列の中は、入れた順（となりの人がはなれない）。 */
export function arrange(state: State): Shot {
  const room = PLACES[state.place];
  const babies = state.people.filter((p) => p.kind === 'baby');
  const others = state.people.filter((p) => p.kind !== 'baby');
  const order = new Map(state.people.map((p, i) => [p.id, i]));
  const byEntry = (a: Person, b: Person) => order.get(a.id)! - order.get(b.id)!;
  const chairs = others.filter((p) => p.chair);
  const free = others.filter((p) => !p.chair).sort((a, b) => a.cm - b.cm || byEntry(a, b));
  // だっこをたのんだ人は、タイマーを押しに行けない。
  const arms = new Set(babies.map((p) => p.by));
  const grown = free.filter((p) => p.kind === 'adult' && !arms.has(p.id));

  let best: { score: number; rel: Spot[]; height: number; presser: number | null } | null = null;
  // 小さい子が「いすがいい」ときは、いすを前の列に出すやり方もためす。
  const lowChairs = chairs.filter((p) => p.cm < 135);
  for (const early of lowChairs.length ? [false, true] : [false]) {
    const mid = early ? chairs.filter((p) => p.cm >= 135) : chairs;
    for (let k = 0; k <= free.length; k++) {
      const low = [...free.slice(0, k), ...(early ? lowChairs : [])].sort(byEntry);
      const up = free.slice(k).sort(byEntry);
      // 押す人は、立つ列のはし。
      const presser = up.filter((p) => p.kind === 'adult' && !arms.has(p.id)).at(-1) ?? low.filter((p) => !p.chair && p.kind === 'adult' && !arms.has(p.id)).at(-1) ?? grown.at(-1) ?? null;
      if (presser && up.includes(presser)) up.push(...up.splice(up.indexOf(presser), 1));
      const standZ = mid.length ? DEPTH.stand : low.length ? 65 : 0;
      const chairZ = low.length ? DEPTH.chair : 0;
      const need = Math.max(...[low, mid, up].map((row, i) => row.reduce((a, p) => a + KINDS[p.kind].sw + (i === 1 ? 8 : 3), 0)));
      const squeeze = Math.max(0.82, Math.min(1, room.width / need));
      for (const shift of [0, 20, -20, 11, -11]) {
        const lows = lay(low, 'floor', 0, 0, squeeze).map((s) => (early && lowChairs.some((p) => p.id === s.id) ? { ...s, pose: 'chair' as Pose, y: headY(state.people.find((p) => p.id === s.id)!.cm, 'chair', s.r) } : s));
        const rel = [...lows, ...lay(mid, 'chair', chairZ, 0, squeeze), ...lay(up, 'stand', standZ, up.length ? shift : 0, squeeze)];
        rel.push(...hold(babies, rel, state.people));
        const wide = Math.max(0, span(rel) - room.width);
        const floorAdults = low.filter((p) => !p.chair).reduce((a, p) => a + (p.kind === 'adult' ? 1 : p.kind === 'teen' ? 0.7 : 0), 0);
        for (const height of HEIGHTS) {
          const front = frontNeeded(rel, height, state.tall);
          const deep = Math.max(0, front + Math.max(...rel.map((s) => s.z)) + 20 - room.length);
          const base = wide * 20 + deep * 8 + front + Math.abs(height - 110) * 0.6 + floorAdults * 45 + Math.abs(shift) * 0.2 + span(rel) * 0.05;
          if (best && base >= best.score) continue;
          const at = rel.map((s) => ({ ...s, z: s.z + front }));
          let bad = 0;
          for (const s of at) {
            const c = coveredShare(s, at, height);
            if (c > HIDDEN_OVER) bad += 1 + c;
            else bad += c * 0.02;
            if (best && base + bad * 2000 >= best.score) break;
          }
          const score = base + bad * 2000;
          if (!best || score < best.score) best = { score, rel, height, presser: presser?.id ?? null };
        }
      }
    }
  }
  return finish(state, best!.rel, best!.height, best!.presser);
}

/** 何も考えずに並ぶ：入れた順に、前の列、後ろの列。いすの人だけすわる。 */
export function careless(state: State): Shot {
  const others = state.people.filter((p) => p.kind !== 'baby');
  const half = others.length > 3 ? Math.ceil(others.length / 2) : others.length;
  const rel: Spot[] = [];
  [others.slice(0, half), others.slice(half)].forEach((row, i) => {
    let x = -row.reduce((a, p) => a + KINDS[p.kind].sw + 5, 0) / 2;
    for (const p of row) {
      const w = KINDS[p.kind].sw + 5;
      rel.push(spot(p, x + w / 2, i * 60, p.chair ? 'chair' : 'stand'));
      x += w;
    }
  });
  rel.push(...hold(state.people.filter((p) => p.kind === 'baby'), rel, state.people));
  return finish(state, rel, 120, null);
}

/** まばたき1回は0.3秒ほど、写真のときは5秒に1回ほど、という目安。 */
export const BLINK = 0.3 / 5;

/** 全員の目があいた写真が、99%の見こみで1枚はまじるのに要る枚数。 */
export function shotsNeeded(n: number): number {
  const good = (1 - BLINK) ** n;
  return Math.ceil(Math.log(0.01) / Math.log(1 - good));
}

/** 押した人が、スマホの前から列の外がわを回って自分の場所まで行く道。 */
export function walkPath(shot: Shot): { x: number; z: number }[] {
  const s = shot.spots.find((q) => q.id === shot.presser);
  if (!s) return [];
  const side = s.x < 0 ? -1 : 1;
  const out = side * (Math.max(...shot.spots.map((q) => side * q.x + q.sw / 2)) + 22);
  return [
    { x: side * 25, z: 62 },
    { x: out, z: Math.max(62, shot.front - 15) },
    { x: out, z: s.z },
    { x: s.x, z: s.z },
  ];
}
const legsOf = (path: readonly { x: number; z: number }[]) => path.slice(1).map((p, i) => Math.hypot(p.x - path[i]!.x, p.z - path[i]!.z));

/** 道の t（0〜1）まで歩いたときの場所。 */
export function walkOf(shot: Shot, t: number): { x: number; z: number } | null {
  const path = walkPath(shot);
  if (!path.length) return null;
  const legs = legsOf(path);
  let left = Math.min(1, Math.max(0, t)) * legs.reduce((a, b) => a + b, 0);
  for (const [i, leg] of legs.entries()) {
    const a = path[i]!;
    const b = path[i + 1]!;
    if (left <= leg && leg > 0) return { x: a.x + ((b.x - a.x) * left) / leg, z: a.z + ((b.z - a.z) * left) / leg };
    left -= leg;
  }
  return path.at(-1)!;
}

/** 押す人が歩く長さ（列の外がわを回る）と、足りるタイマー。 */
export function timer(shot: Shot): { cm: number; seconds: number; enough: 3 | 10 | null } {
  const s = shot.spots.find((q) => q.id === shot.presser);
  if (!s) return { cm: 0, seconds: 0, enough: null };
  const cm = Math.round(legsOf(walkPath(shot)).reduce((a, b) => a + b, 0) / 10) * 10;
  // 1秒に90cm。向きなおって顔を作るのに1.5秒。
  const seconds = cm / 90 + 1.5 + (s.pose === 'floor' ? 1 : 0);
  return { cm, seconds, enough: seconds <= 3 ? 3 : seconds <= 10 ? 10 : null };
}

/** 1枚ごとに、目をつぶってしまった人。 */
export function blinks(ids: readonly number[], shots: number, rnd: () => number): number[][] {
  return Array.from({ length: shots }, () => ids.filter(() => rnd() < BLINK));
}

/** 高さを、身近なものにたとえる（合うときだけ）。 */
export function heightLike(cm: number): string {
  if (cm <= 45) return 'ローテーブルの上';
  if (cm >= 70 && cm <= 75) return '食卓ぐらい';
  if (cm > 75 && cm < 85) return '食卓に箱を1つのせたぐらい';
  if (cm >= 85 && cm <= 90) return '台所の流しの台ぐらい';
  if (cm >= 100 && cm <= 110) return '大人のおへそから胸の下ぐらい';
  if (cm >= 120 && cm <= 140) return '大人の胸ぐらい';
  return '';
}

/** スマホから後ろの人までと、横の、要る長さ。 */
export function roomNeeded(shot: Shot): { deep: number; wide: number } {
  return { deep: Math.ceil((Math.max(...shot.spots.map((s) => s.z)) + 20) / 10) * 10, wide: Math.ceil(span(shot.spots) / 10) * 10 };
}

/** 見本の名前のままか（人を取りかえたら、消してよい）。 */
export const isSampleName = (name: string) => DEF.some(([n]) => n === name);

/** ブラウザに残す名前（呼び名・身長もここだけ）。 */
export const STORE_KEY = 'tool:shugo-shashin:state';
