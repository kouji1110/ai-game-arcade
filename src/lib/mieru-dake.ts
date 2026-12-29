/**
 * お客さんに見える所だけ、大そうじ (/tools/mieru-dake/). A house cut open, in centimetres: x from the left wall, h from the
 * floor. A guest's eye is a point; whatever a straight line reaches from it without meeting furniture is seen. What nobody
 * sees from anywhere is not cleaned. Heights are common sizes, minutes our own estimate. Pure; tests/mieru-dake.test.ts.
 */
export const ROOM_W = 320;
export const ROOM_H = 240;

export const GUESTS = [
  { id: 'sei', name: '背の高い人', short: '背の高い人', tall: 190 },
  { id: 'otona', name: 'おとな', short: 'おとな', tall: 165 },
  { id: 'baa', name: 'おばあちゃん', short: 'ばあちゃん', tall: 148 },
  { id: 'ko', name: '5歳の子', short: '5歳の子', tall: 108 },
  { id: 'aka', name: 'はいはいの子', short: 'はいはい', tall: 72 },
] as const;
export type GuestId = (typeof GUESTS)[number]['id'];

export const HOUSE = [
  { id: 'neru', name: '泊まる部屋' },
  { id: 'daidokoro', name: '台所' },
  { id: 'ima', name: '居間' },
  { id: 'senmen', name: '洗面所' },
  { id: 'toire', name: 'トイレ' },
  { id: 'genkan', name: '玄関' },
  // Added later: an address written with six rooms still reads.
  { id: 'furo', name: '風呂' },
] as const;
export type RoomId = (typeof HOUSE)[number]['id'];
/** The order of the work, from the inner rooms to the front door. */
export const ORDER: readonly RoomId[] = ['neru', 'furo', 'daidokoro', 'ima', 'senmen', 'toire', 'genkan'];

export const TIMES = [
  { min: 30, name: '30分' },
  { min: 60, name: '1時間' },
  { min: 120, name: '2時間' },
  { min: 240, name: '半日' },
] as const;

/** Furniture that stands in the way of the eye: x, bottom, width, height. */
export interface Block { id: string; x: number; b: number; w: number; h: number }
export type Pose = 'stand' | 'turn' | 'floor' | 'seat' | 'crouch' | 'crawl' | 'lie' | 'stool' | 'tub';
/** One eye: where, how high, which way it looks (0 = turns round), how long one is there (weight), and the words for it. */
export interface View { guest: GuestId; pose: Pose; x: number; h: number; dir: -1 | 0 | 1; base: number; long: number; say: string }
export interface Spot {
  id: string; room: RoomId; name: string; x: number; h: number;
  /** Minutes. */
  min: number;
  /** How much it catches the eye, 1 to 3. */
  loud: 1 | 2 | 3;
  /** Lies on top of something, or hangs under it: seen only from that side. */
  side?: 'top' | 'under';
  /** Only with this guest in the house. */
  only?: GuestId;
}

export const BLOCKS: Readonly<Record<RoomId, readonly Block[]>> = {
  genkan: [
    { id: 'yuka', x: 130, b: 0, w: 190, h: 20 }, { id: 'getabako', x: 252, b: 28, w: 60, h: 82 }, { id: 'akari', x: 150, b: 205, w: 44, h: 12 },
  ],
  ima: [
    { id: 'hondana', x: 2, b: 0, w: 28, h: 170 }, { id: 'kotatsu', x: 110, b: 0, w: 80, h: 38 }, { id: 'dai', x: 250, b: 12, w: 64, h: 33 },
    { id: 'tv', x: 274, b: 47, w: 8, h: 60 }, { id: 'eakon', x: 274, b: 202, w: 46, h: 28 }, { id: 'kasa', x: 122, b: 196, w: 56, h: 14 },
  ],
  toire: [
    { id: 'tank', x: 78, b: 38, w: 22, h: 54 }, { id: 'benki', x: 92, b: 0, w: 54, h: 40 }, { id: 'kami', x: 190, b: 62, w: 24, h: 9 },
    { id: 'kabeL', x: 0, b: 0, w: 68, h: 240 }, { id: 'kabeR', x: 252, b: 0, w: 68, h: 240 },
  ],
  senmen: [
    { id: 'sentakuki', x: 12, b: 0, w: 60, h: 100 }, { id: 'senmendai', x: 244, b: 0, w: 76, h: 74 }, { id: 'kagami', x: 298, b: 100, w: 22, h: 84 },
  ],
  daidokoro: [
    { id: 'reizoko', x: 12, b: 5, w: 64, h: 165 }, { id: 'nagashi', x: 204, b: 0, w: 116, h: 84 }, { id: 'food', x: 254, b: 166, w: 66, h: 46 },
  ],
  furo: [
    { id: 'kabeL', x: 0, b: 0, w: 46, h: 240 }, { id: 'kabeR', x: 274, b: 0, w: 46, h: 240 }, { id: 'counter', x: 46, b: 86, w: 30, h: 6 },
    { id: 'tana', x: 46, b: 140, w: 34, h: 4 }, { id: 'bin', x: 50, b: 144, w: 22, h: 24 }, { id: 'isu', x: 108, b: 0, w: 30, h: 30 },
    { id: 'futa', x: 146, b: 0, w: 8, h: 96 }, { id: 'fune', x: 176, b: 0, w: 10, h: 52 }, { id: 'soko', x: 186, b: 0, w: 88, h: 8 },
  ],
  neru: [
    { id: 'tansu', x: 262, b: 8, w: 54, h: 110 }, { id: 'kasa', x: 142, b: 204, w: 56, h: 12 },
  ],
};

export const SPOTS: readonly Spot[] = [
  { id: 'kutsu', room: 'genkan', name: '出しっぱなしの靴', x: 108, h: 8, min: 3, loud: 3 },
  { id: 'tataki', room: 'genkan', name: 'たたきの砂と葉っぱ', x: 72, h: 2, min: 4, loud: 3 },
  { id: 'getabako-ue', room: 'genkan', name: 'げた箱の上の郵便物', x: 280, h: 113, min: 5, loud: 3, side: 'top' },
  { id: 'getabako-shita', room: 'genkan', name: 'げた箱の下のほこり', x: 268, h: 21, min: 4, loud: 2 },
  { id: 'getabako-naka', room: 'genkan', name: 'げた箱の中', x: 282, h: 66, min: 25, loud: 2 },
  { id: 'genkan-kumo', room: 'genkan', name: 'すみのクモの巣', x: 312, h: 233, min: 2, loud: 1 },
  { id: 'genkan-akari', room: 'genkan', name: '玄関の明かりの上', x: 172, h: 220, min: 6, loud: 1, side: 'top' },

  { id: 'hiroi', room: 'ima', name: '床に落ちた小さい物', x: 226, h: 2, min: 5, loud: 3, only: 'aka' },
  { id: 'kotatsu-ue', room: 'ima', name: 'こたつの上に出ている物', x: 150, h: 42, min: 5, loud: 3 },
  { id: 'tv-mae', room: 'ima', name: 'テレビ画面のほこりと指のあと', x: 271, h: 78, min: 2, loud: 3 },
  { id: 'ima-yuka', room: 'ima', name: '床の髪の毛とほこり', x: 82, h: 1, min: 8, loud: 3 },
  { id: 'dai-shita', room: 'ima', name: 'テレビ台の下', x: 268, h: 2, min: 4, loud: 2 },
  { id: 'mado', room: 'ima', name: '窓ガラスの手のあと', x: 216, h: 134, min: 8, loud: 2 },
  { id: 'san', room: 'ima', name: '窓のレールの黒いよごれ', x: 236, h: 88, min: 10, loud: 1, side: 'top' },
  { id: 'eakon-kuchi', room: 'ima', name: 'エアコンの吹き出し口', x: 270, h: 200, min: 5, loud: 1, side: 'under' },
  { id: 'hondana-ue', room: 'ima', name: '本棚の上のほこり', x: 18, h: 173, min: 6, loud: 1, side: 'top' },
  { id: 'eakon-ue', room: 'ima', name: 'エアコンの上のほこり', x: 298, h: 234, min: 10, loud: 1, side: 'top' },
  { id: 'kasa-ue', room: 'ima', name: '居間の明かりのかさの上', x: 150, h: 214, min: 8, loud: 1, side: 'top' },
  { id: 'tv-ura', room: 'ima', name: 'テレビのうらのコード', x: 299, h: 50, min: 15, loud: 2 },

  { id: 'benki-naka', room: 'toire', name: '便器の中と、便座のうら', x: 126, h: 43, min: 5, loud: 3, side: 'top' },
  { id: 'tobira', room: 'toire', name: 'ドアの内がわの手のあと', x: 248, h: 102, min: 2, loud: 2 },
  { id: 'toire-yuka', room: 'toire', name: '床のすみのほこり', x: 238, h: 1, min: 3, loud: 3 },
  { id: 'benki-soto', room: 'toire', name: '便器の外がわと床のさかい', x: 152, h: 4, min: 4, loud: 3 },
  { id: 'kami-ue', room: 'toire', name: '紙のホルダーの上', x: 202, h: 74, min: 1, loud: 2, side: 'top' },
  { id: 'tank-ue', room: 'toire', name: 'タンクの手洗いの水あか', x: 89, h: 95, min: 4, loud: 2, side: 'top' },
  { id: 'kankisen', room: 'toire', name: '天井の換気扇のほこり', x: 160, h: 237, min: 4, loud: 1 },
  { id: 'tank-ushiro', room: 'toire', name: 'タンクのうしろ', x: 73, h: 40, min: 10, loud: 1 },

  { id: 'kagami', room: 'senmen', name: '鏡にとんだ水のあと', x: 294, h: 142, min: 2, loud: 3 },
  { id: 'haisui', room: 'senmen', name: '排水口の髪の毛', x: 272, h: 77, min: 3, loud: 3, side: 'top' },
  { id: 'jaguchi', room: 'senmen', name: '蛇口の水あか', x: 288, h: 86, min: 3, loud: 2, side: 'top' },
  { id: 'senmen-yuka', room: 'senmen', name: '床の髪の毛', x: 130, h: 1, min: 3, loud: 3 },
  { id: 'sentakuki-ue', room: 'senmen', name: '洗濯機の上の洗剤と服', x: 42, h: 104, min: 4, loud: 2, side: 'top' },
  { id: 'kagami-ue', room: 'senmen', name: '鏡の上のほこり', x: 309, h: 188, min: 3, loud: 1, side: 'top' },
  { id: 'senmen-naka', room: 'senmen', name: '洗面台の戸だなの中', x: 284, h: 38, min: 20, loud: 1 },
  { id: 'sentakuki-ushiro', room: 'senmen', name: '洗濯機のうしろ', x: 5, h: 34, min: 25, loud: 1 },

  { id: 'nagashi', room: 'daidokoro', name: '流しの中と、洗い物', x: 226, h: 87, min: 10, loud: 3, side: 'top' },
  { id: 'konro', room: 'daidokoro', name: 'コンロの油よごれ', x: 286, h: 87, min: 15, loud: 3, side: 'top' },
  { id: 'reizoko-tobira', room: 'daidokoro', name: '冷蔵庫のとびらの手のあと', x: 79, h: 104, min: 2, loud: 2 },
  { id: 'daidokoro-yuka', room: 'daidokoro', name: '床の油とパンくず', x: 176, h: 1, min: 8, loud: 2 },
  { id: 'reizoko-shita', room: 'daidokoro', name: '冷蔵庫の下', x: 71, h: 1, min: 6, loud: 1 },
  { id: 'reizoko-ue', room: 'daidokoro', name: '冷蔵庫の上のほこり', x: 44, h: 173, min: 6, loud: 2, side: 'top' },
  { id: 'food-shita', room: 'daidokoro', name: '換気扇の下がわの油', x: 276, h: 163, min: 30, loud: 2, side: 'under' },
  { id: 'food-ue', room: 'daidokoro', name: '換気扇の上のほこり', x: 290, h: 215, min: 10, loud: 1, side: 'top' },
  { id: 'reizoko-naka', room: 'daidokoro', name: '冷蔵庫の中', x: 44, h: 96, min: 30, loud: 1 },
  { id: 'reizoko-ushiro', room: 'daidokoro', name: '冷蔵庫のうしろ', x: 5, h: 60, min: 30, loud: 1 },

  { id: 'furo-kagami', room: 'furo', name: '鏡の白いうろこ', x: 52, h: 115, min: 15, loud: 3 },
  { id: 'furo-haisui', room: 'furo', name: '洗い場の排水口の髪の毛', x: 62, h: 1, min: 5, loud: 3, side: 'top' },
  { id: 'furo-yuka', room: 'furo', name: '洗い場の床の黒ずみ', x: 96, h: 1, min: 10, loud: 3, side: 'top' },
  { id: 'furo-yubune', room: 'furo', name: '湯ぶねの内がわの湯あか', x: 189, h: 34, min: 10, loud: 3 },
  { id: 'furo-futa', room: 'furo', name: '風呂ふたの裏のぬめり', x: 157, h: 72, min: 8, loud: 3 },
  { id: 'furo-jaguchi', room: 'furo', name: 'シャワーと蛇口の水あか', x: 77, h: 94, min: 5, loud: 2, side: 'top' },
  { id: 'furo-tana', room: 'furo', name: '棚の裏のぬめり', x: 76, h: 139, min: 3, loud: 2, side: 'under' },
  { id: 'furo-tenjo', room: 'furo', name: '天井のカビ', x: 196, h: 238, min: 10, loud: 2, side: 'under' },
  { id: 'furo-counter', room: 'furo', name: 'カウンターの裏のカビ', x: 55, h: 81, min: 4, loud: 1, side: 'under' },
  { id: 'furo-kankisen', room: 'furo', name: '風呂の換気扇のほこり', x: 112, h: 237, min: 10, loud: 1, side: 'under' },
  { id: 'furo-bin', room: 'furo', name: 'ボトルの下の赤いぬめり', x: 56, h: 150, min: 3, loud: 1 },
  { id: 'furo-isu', room: 'furo', name: '洗い場のいすの裏', x: 123, h: 20, min: 3, loud: 1 },
  { id: 'furo-naka', room: 'furo', name: '湯ぶねの側面カバーの中', x: 181, h: 14, min: 40, loud: 1 },

  { id: 'neru-yuka', room: 'neru', name: '床とたたみのほこり', x: 42, h: 1, min: 8, loud: 3 },
  { id: 'neru-kasa', room: 'neru', name: '明かりのかさの中の虫', x: 170, h: 201, min: 5, loud: 3, side: 'under' },
  { id: 'neru-kumo', room: 'neru', name: '天井のすみのクモの巣', x: 8, h: 233, min: 2, loud: 2 },
  { id: 'tansu-shita', room: 'neru', name: 'たんすの下のほこり', x: 270, h: 2, min: 4, loud: 2 },
  { id: 'tansu-ue', room: 'neru', name: 'たんすの上に積んだ物', x: 288, h: 122, min: 6, loud: 2, side: 'top' },
  { id: 'kabi', room: 'neru', name: '窓の下のすみのカビ', x: 92, h: 92, min: 6, loud: 2 },
  { id: 'neru-kasa-ue', room: 'neru', name: '寝る所の明かりのかさの上', x: 170, h: 219, min: 6, loud: 1, side: 'top' },
  { id: 'tansu-naka', room: 'neru', name: 'たんすと押し入れの中', x: 290, h: 60, min: 40, loud: 1 },
  { id: 'tansu-ushiro', room: 'neru', name: 'たんすのうしろ', x: 318, h: 40, min: 25, loud: 1 },
];

const tallOf = (id: GuestId) => GUESTS.find((g) => g.id === id)!.tall;
/** The eye is 12 cm under the top of a grown-up head, less on small ones. */
const drop = (t: number) => Math.round(t * 0.072);
const standing = (t: number) => t - drop(t);
const sitting = (t: number) => Math.round(t * 0.53) - drop(t);

const stand = (guest: GuestId, x: number, dir: -1 | 0 | 1, base: number, long: number, say: string): View => ({ guest, pose: dir === 0 ? 'turn' : 'stand', x, h: base + standing(tallOf(guest)), dir, base, long, say });

/** Where in a room a guest's eyes come to be. A child who crawls is carried through the bathroom doors, so not there. */
export function viewsIn(room: RoomId, guest: GuestId): View[] {
  const t = tallOf(guest);
  const kid = guest === 'ko';
  if (guest === 'aka') {
    const at: Partial<Record<RoomId, readonly [number, -1 | 1, number]>> = { genkan: [204, 1, 20], ima: [212, 1, 0], daidokoro: [112, -1, 0], neru: [214, 1, 0] };
    const spot = at[room];
    if (!spot) return [];
    const base = spot[2];
    const one = (dir: -1 | 1): View => ({ guest, pose: 'crawl', x: spot[0], h: base + 26, dir, base, long: 1.5, say: '' });
    return [one(spot[1]), one(spot[1] === 1 ? -1 : 1)];
  }
  switch (room) {
    case 'genkan': return [stand(guest, 44, 1, 0, 1, '玄関に入ると')];
    case 'ima': return [
      { guest, pose: 'floor', x: 84, h: sitting(t), dir: 1, base: 0, long: 3, say: 'こたつにすわると' },
      stand(guest, 58, 0, 0, 1, '立つと'),
      ...(kid ? [{ guest, pose: 'crouch', x: 214, h: 30, dir: 1, base: 0, long: 2, say: 'しゃがんで遊ぶと' } as View] : []),
    ];
    case 'toire': return [
      { guest, pose: 'seat', x: 122, h: 41 + sitting(t), dir: 1, base: 0, long: 2.5, say: 'すわると' },
      stand(guest, 220, -1, 0, 1, '入ってすぐ'),
    ];
    case 'senmen': return [stand(guest, 200, 1, 0, 1.5, '手を洗うとき'), stand(guest, 176, -1, 0, 0.7, 'ふりむくと')];
    case 'daidokoro': return [stand(guest, 150, 1, 0, 2, '台所に立つと'), stand(guest, 150, -1, 0, 0.8, '冷蔵庫のほうを向くと')];
    case 'furo': return [
      { guest, pose: 'stool', x: 122, h: 30 + sitting(t), dir: -1, base: 0, long: 2, say: '体を洗うとき' },
      // Leaning back in the water one looks at the ceiling too.
      { guest, pose: 'tub', x: 250, h: 8 + sitting(t), dir: -1, base: 0, long: 3, say: '湯ぶねにつかると' },
    ];
    case 'neru': return [
      { guest, pose: 'lie', x: 230, h: 22, dir: 0, base: 0, long: 3, say: 'ふとんに寝ると' },
      stand(guest, 58, 0, 0, 1, '部屋に入ると'),
    ];
  }
}

const EPS = 0.01;
/** How far along the line from a (0) to b (1) the first piece of furniture stands; 1 when the way is free. */
function reach(ax: number, ah: number, bx: number, bh: number, blocks: readonly Block[]): number {
  let first = 1;
  for (const k of blocks) {
    let [from, to] = [0, 1];
    for (const [p, d, lo, hi] of [[ax, bx - ax, k.x, k.x + k.w], [ah, bh - ah, k.b, k.b + k.h]] as const) {
      if (Math.abs(d) < 1e-9) { if (p <= lo + EPS || p >= hi - EPS) { from = 2; } continue; }
      const [s, e] = [(lo - p) / d, (hi - p) / d];
      from = Math.max(from, Math.min(s, e));
      to = Math.min(to, Math.max(s, e));
    }
    if (to - from > 1e-6 && from < first && from >= 0) first = from;
  }
  return first;
}

export function sees(view: View, spot: Spot): boolean {
  if (view.dir !== 0 && (spot.x - view.x) * view.dir <= 0) return false;
  if (spot.side === 'top' && view.h < spot.h + 2) return false;
  if (spot.side === 'under' && view.h > spot.h - 2) return false;
  return reach(view.x, view.h, spot.x, spot.h, BLOCKS[spot.room]) >= 0.999;
}

/** Straight up over one's head nobody looks, unless lying down; and who crawls has eyes for the floor. */
export function notice(view: View, spot: Spot): number {
  const up = Math.atan2(spot.h - view.h, Math.abs(spot.x - view.x)) * (180 / Math.PI);
  if (view.pose === 'crawl') return up > 12 ? 0.1 : 1;
  return view.pose !== 'lie' && view.pose !== 'tub' && up > 38 ? 0.35 : 1;
}

/** The outline of all that one eye sees, as points [x, h], the eye first when it looks one way only. */
export function light(view: View, room: RoomId): [number, number][] {
  const blocks = BLOCKS[room];
  const corners: [number, number][] = [[0, 0], [ROOM_W, 0], [0, ROOM_H], [ROOM_W, ROOM_H], [view.x, 0], [view.x, ROOM_H]];
  for (const k of blocks) corners.push([k.x, k.b], [k.x + k.w, k.b], [k.x, k.b + k.h], [k.x + k.w, k.b + k.h]);
  const angles = new Set<number>();
  for (const [x, h] of corners) {
    const a = Math.atan2(h - view.h, x - view.x);
    for (const d of [-0.0004, 0, 0.0004]) angles.add(a + d);
  }
  // Seen towards the left, the angles run on past π.
  const turned = (a: number) => (view.dir === -1 && a < 0 ? a + 2 * Math.PI : a);
  const [lo, hi] = view.dir === 1 ? [-Math.PI / 2, Math.PI / 2] : view.dir === -1 ? [Math.PI / 2, 1.5 * Math.PI] : [-Math.PI, Math.PI];
  const points = [...angles].map(turned).filter((a) => a >= lo - 1e-9 && a <= hi + 1e-9).sort((a, b) => a - b).map((a): [number, number] => {
    const [dx, dh] = [Math.cos(a), Math.sin(a)];
    const wall = Math.min(dx > 1e-9 ? (ROOM_W - view.x) / dx : dx < -1e-9 ? -view.x / dx : Infinity, dh > 1e-9 ? (ROOM_H - view.h) / dh : dh < -1e-9 ? -view.h / dh : Infinity);
    const far = wall * reach(view.x, view.h, view.x + dx * wall, view.h + dh * wall, blocks);
    return [Math.round((view.x + dx * far) * 10) / 10, Math.round((view.h + dh * far) * 10) / 10];
  });
  const out = points.filter((p, i) => i === 0 || p[0] !== points[i - 1]![0] || p[1] !== points[i - 1]![1]);
  return view.dir === 0 ? out : [[view.x, view.h], ...out];
}

export interface Ask { guests: readonly GuestId[]; rooms: readonly RoomId[]; min: number }
export interface Seen { spot: Spot; worth: number; by: View[] }
export interface Plan {
  /** To do, in the order to do it. */
  todo: Seen[];
  /** Seen, but the time is over. */
  later: Seen[];
  /** Nobody sees it, or nobody comes into the room. */
  never: Spot[];
  /** Rooms behind a closed door, and the minutes each would cost if it stood open. */
  shut: { room: RoomId; min: number }[];
  minutes: number;
  saved: number;
}

export function seenIn(room: RoomId, guests: readonly GuestId[]): Seen[] {
  return SPOTS.filter((s) => s.room === room && (!s.only || guests.includes(s.only))).map((spot) => {
    const by = guests.flatMap((g) => viewsIn(room, g).filter((v) => sees(v, spot)));
    const best = guests.map((g) => Math.max(0, ...by.filter((v) => v.guest === g).map((v) => v.long * notice(v, spot))));
    // What a crawling child could put into its mouth, and the dust it can reach, come before all that is only looked at.
    const reached = by.some((v) => v.guest === 'aka' && spot.h - v.base <= 3);
    return { spot, by, worth: spot.loud ** 2 * best.reduce((a, b) => a + b, 0) + (reached ? 1000 : 0) };
  });
}

const sum = (list: readonly Spot[]) => list.reduce((a, s) => a + s.min, 0);

/** Most looked at for its minutes first, as long as the time lasts; done room by room to the front door, dust falling downwards. */
export function plan(ask: Ask): Plan {
  const open = ORDER.filter((r) => ask.rooms.includes(r));
  const all = open.flatMap((r) => seenIn(r, ask.guests));
  const seen = all.filter((s) => s.by.length > 0).sort((a, b) => b.worth / b.spot.min - a.worth / a.spot.min || a.spot.min - b.spot.min);
  const todo: Seen[] = [];
  const later: Seen[] = [];
  let left = ask.min;
  for (const s of seen) {
    if (s.spot.min <= left) { todo.push(s); left -= s.spot.min; } else later.push(s);
  }
  todo.sort((a, b) => ORDER.indexOf(a.spot.room) - ORDER.indexOf(b.spot.room) || b.spot.h - a.spot.h);
  const never = all.filter((s) => s.by.length === 0).map((s) => s.spot);
  const shut = ORDER.filter((r) => !open.includes(r)).map((room) => ({ room, min: sum(seenIn(room, ask.guests).filter((s) => s.by.length > 0).map((s) => s.spot)) }));
  return { todo, later, never, shut, minutes: ask.min - left, saved: sum(never) + SPOTS.filter((s) => !open.includes(s.room) && (!s.only || ask.guests.includes(s.only))).reduce((a, s) => a + s.min, 0) };
}

export const nameOf = (id: GuestId) => GUESTS.find((g) => g.id === id)!.name;
export const roomName = (id: RoomId) => HOUSE.find((r) => r.id === id)!.name;
/** 「5歳の子がしゃがんで遊ぶと見えます」, for the one who looks at it longest; the name goes when all of `guests` do so. */
export function whoSees(seen: Seen, guests: readonly GuestId[] = []): string {
  const v = [...seen.by].sort((a, b) => b.long * notice(b, seen.spot) - a.long * notice(a, seen.spot))[0];
  if (!v) return 'だれにも見えません';
  if (v.guest === 'aka' && !seen.spot.only) return 'はいはいの子に見えます';
  return seen.spot.only === 'aka' ? 'はいはいの子が拾って、口に入れます' : `${guests.length > 1 && guests.every((g) => seen.by.some((b) => b.guest === g && b.say === v.say)) ? '' : `${nameOf(v.guest)}が`}${v.say}見えます`;
}
export function minutesText(min: number): string {
  const [h, m] = [Math.floor(min / 60), min % 60];
  return h === 0 ? `${m}分` : m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

/** The choices in an address: guests by their first letters of the list, rooms likewise, minutes. Six rooms: written before there was a bath. */
export const hashOf = (a: Ask) => `#mieru=${GUESTS.map((g) => (a.guests.includes(g.id) ? 1 : 0)).join('')}-${HOUSE.map((r) => (a.rooms.includes(r.id) ? 1 : 0)).join('')}-${a.min}`;
export function askOf(text: string): Ask | null {
  const m = /mieru=([01]{5})-([01]{6,7})-(\d{2,3})/.exec(text);
  if (!m) return null;
  const guests = GUESTS.filter((_, i) => m[1]![i] === '1').map((g) => g.id);
  const rooms = HOUSE.filter((_, i) => m[2]![i] === '1').map((r) => r.id);
  const min = Number(m[3]);
  return guests.length > 0 && rooms.length > 0 && TIMES.some((t) => t.min === min) ? { guests, rooms, min } : null;
}
export const FIRST: Ask = { guests: ['otona', 'ko'], rooms: ['daidokoro', 'ima', 'senmen', 'toire', 'genkan'], min: 60 };

/** What goes to the family. */
export function letter(a: Ask, p: Plan, url: string, done: ReadonlySet<string> = new Set()): string {
  const left = p.todo.filter((s) => !done.has(s.spot.id));
  if (left.length === 0) return `お客さんに見える所の大そうじ、終わりました。\n${url}`;
  const rooms = ORDER.filter((r) => left.some((s) => s.spot.room === r));
  return [
    `大そうじは、お客さん（${a.guests.map(nameOf).join('、')}）に見える所だけにします。のこりは${left.length}か所、${minutesText(sum(left.map((s) => s.spot)))}です。`,
    ...rooms.map((r) => `・${roomName(r)}: ${left.filter((s) => s.spot.room === r).map((s) => `${s.spot.name}（${s.spot.min}分）`).join('、')}`),
    'どれか1つ、お願いできますか？',
    url,
  ].join('\n');
}
