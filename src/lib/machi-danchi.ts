/**
 * 雲の上のマンション: what 町の地図 does now that its thirty districts are full (第535回). It stands on a cloud under
 * 地球のうらがわ, upside down like everything there, so its top floor is the foot of the page: it can grow for ever.
 * Every work without a house of its own (machi.ts) moves in by itself, in the order of its day, behind boxes nobody has opened;
 * a drawing in ROOMS unpacks them. A page (a question of 実験室, a tool) is no work of machi-works.ts and needs its line in ROOMS.
 */
import { INK, circ, line, path, rect } from './machi-pen';
import type { PlaceKind, PlaceRef } from './machi';

export interface Room {
  /** The room as the town calls it. */
  spot: string;
  /** Needed for `page:`. */
  label?: string;
  kind?: PlaceKind;
  /** The day it moved in; needed for `page:`. */
  day?: string;
  wall: string;
  /** Inside 240 × 150, its feet on y = 150, drawn the right way up. */
  art: string;
}
export const ROOM = { w: 240, h: 150 } as const;

const SKIN = '#e4b48c';
const oval = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const turn = (deg: number, x: number, y: number, s: string) => `<g transform="rotate(${deg} ${x} ${y})">${s}</g>`;
/** Somebody standing, about 88 high. `hair` alone: seen from behind. */
function body(x: number, y: number, coat: string, hair: string, { back = false, arms = '', legs = '#3a3c47', skin = SKIN }: { back?: boolean; arms?: string; legs?: string; skin?: string } = {}) {
  return line(`M${x - 7} ${y - 3}v-26M${x + 7} ${y - 3}v-26`, legs, 10) + path(`M${x - 18} ${y - 24}q-1-34 6-38 12-5 24 0 7 4 6 38Z`, coat)
    + (arms ? line(arms, coat, 9) : '') + circ(x, y - 74, 13, back ? hair : skin)
    + (back ? '' : path(`M${x - 13} ${y - 74}q0-15 13-15t13 15q-6-8-13-7t-13 7Z`, hair) + circ(x - 5, y - 71, 1.7, INK) + circ(x + 5, y - 71, 1.7, INK));
}
const boxes = rect(26, 96, 66, 54, '#c99a63', 3) + rect(26, 96, 66, 9, '#dcb27d', 3) + rect(54, 96, 10, 54, '#efe2c4') + rect(34, 58, 48, 38, '#d8ab74', 3) + rect(53, 58, 9, 38, '#efe2c4')
  + rect(150, 84, 72, 66, '#c99a63', 3) + rect(150, 84, 72, 9, '#dcb27d', 3) + rect(181, 84, 10, 66, '#efe2c4');

/** Somebody has just moved in: boxes, a bare bulb, and the end of a tail. */
export const UNOPENED: Omit<Room, 'spot'> = {
  wall: '#e9dfc8',
  art: line('M120 0v30', '#6b6f78', 3) + circ(120, 38, 9, '#ffd45c') + boxes + line('M222 100q14-2 10-16t6-16', '#3a3c47', 6),
};

const domino = (x: number, lean: number, f: string) => turn(lean, x + 9, 150, rect(x, 104, 10, 46, f, 2) + circ(x + 5, 116, 1.8, '#ffffff') + circ(x + 5, 138, 1.8, '#ffffff'));

export const ROOMS: Readonly<Record<PlaceRef, Room>> = {
  'game:moto-wa': {
    spot: '散らかったままの部屋', wall: '#8fb9a8',
    // The shelf hangs by one screw, and everything that stood on it is on its way down.
    art: line('M24 0v18', '#5d7f73', 3) + turn(17, 34, 44, rect(26, 40, 120, 8, '#7a5230', 2)) + path('M150 88a17 17 0 1 0 1 0Z', '#d8432f') + oval(151, 104, 10, 8, '#fff3df') + line('M146 103h1M155 103h1', INK, 3)
      + turn(-68, 190, 138, rect(180, 112, 20, 32, '#cfe7ee', 4) + rect(180, 126, 20, 18, '#a8672c', 4)) + path('M120 150q8-9 30-7 20-7 34 0 10-2 14 7Z', '#a8672c')
      + path('M44 28q-3-14 6-16l6 6h10l6-6q8 4 5 17-4 9-16 9t-17-10Z', '#2f3038') + circ(56, 27, 2, '#ffd45c') + circ(67, 27, 2, '#ffd45c') + rect(20, 128, 60, 22, '#f0e3c0', 2) + turn(-14, 60, 126, rect(38, 116, 50, 12, '#4f79a8', 2)),
  },
  'art:domino': {
    spot: 'となりの部屋へたおれていくドミノの部屋', wall: '#24305c',
    art: circ(196, 36, 17, '#fff0bd') + circ(203, 31, 15, '#24305c') + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => domino(8 + i * 26, Math.max(0, 64 - i * 13), ['#e8553d', '#f2c14e', '#6fb7a4'][i % 3]!)).join(''),
  },
  'story:tokuni-nashi': {
    spot: '血圧計が1つの部屋', wall: '#efe6d0',
    art: rect(156, 14, 58, 40, '#ffffff', 3) + line('M164 26h42M164 34h42M164 42h24', '#b9b2a0', 2.5)
      + body(56, 150, '#5d7391', '#d9d9d9') + body(196, 150, '#b7655f', '#ececec') + rect(84, 104, 88, 8, '#8a6242', 3) + line('M94 112v38M162 112v38', '#8a6242', 6)
      + line('M70 104q12-10 24-8', '#5d7391', 9) + rect(82, 88, 18, 14, '#6fb7a4', 4) + line('M100 96q10-8 18 0', INK, 2.5) + rect(116, 82, 32, 22, '#ffffff', 4) + `<text x="132" y="97" font-size="11" font-weight="800" text-anchor="middle" fill="${INK}">138</text>`,
  },
  'story:watashimashita-yo': {
    spot: '封筒の落ちている部屋', wall: '#8a9c55',
    art: rect(150, 26, 60, 124, '#5f6e38', 3) + circ(160, 92, 4, '#ffd45c') + body(66, 150, '#2f4a78', '#33303a', { arms: 'M78 94l18 12M54 94l-10 26' }) + path('M52 77q0-17 14-17t14 17l12 2q-2 4-14 2Z', '#d8432f')
      + turn(-9, 184, 146, rect(110, 130, 52, 17, '#c9a06a', 2) + line('M110 131l26 9 26-9', '#8f6b3d', 2.5)) + path('M96 150q0-10 14-12h34q14 2 14 12Z', '#77884699'),
  },
  'game:tape-no-hashi': {
    spot: '大きなテープの部屋', wall: '#f0c9b8',
    art: circ(140, 88, 60, '#d9b45a') + circ(140, 88, 53, '#ecd083') + circ(140, 88, 45, '#d9b45a') + circ(140, 88, 38, '#ecd083') + circ(140, 88, 27, '#a87a3a') + circ(140, 88, 20, '#f0c9b8') + line('M98 62q8-16 24-25', '#fff6d8', 5)
      + body(46, 150, '#3f7f6b', '#4a3428', { back: true, arms: 'M58 90l28-8M36 90l-8 24' }) + turn(8, 210, 140, rect(196, 112, 30, 38, '#c99a63', 2)),
  },
  'game:aiaigasa': {
    spot: '部屋の中でも、かさを1本さしている2人の部屋', wall: '#5d86a6',
    art: [20, 48, 176, 200, 224].map((x, i) => line(`M${x} ${8 + (i % 3) * 14}l-5 18M${x - 6} ${62 + (i % 2) * 18}l-5 18`, '#c5dfec', 3)).join('') + body(96, 150, '#3c4f6e', '#33303a', { back: true }) + body(136, 150, '#e0a24e', '#6b4a34', { back: true })
      + path('M80 92q4-6 10-4l-2 26q-8-2-10-8Z', '#22324c') + line('M118 104V34', '#3a3c47', 4) + path('M82 50q8-34 46-34t48 34q-8-7-16 0-8-7-16 0-8-7-16 0-8-7-16 0-8-7-15 0-7-7-15 0Z', '#d8432f') + path('M70 150q16-9 40 0Z', '#c5dfec'),
  },
  'uso:kanransha': {
    spot: '観覧車がやっと入った部屋', wall: '#2b2f45',
    art: line('M120 74L92 150M120 74l28 76', '#c5cad8', 6) + `<circle cx="120" cy="74" r="50" fill="none" stroke="#c5cad8" stroke-width="4"/>` + [0, 1, 2, 3].map((i) => turn(i * 45, 120, 74, line('M70 74h100', '#7f87a0', 2.5))).join('')
      + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4; const [x, y] = [120 + Math.cos(a) * 50, 74 + Math.sin(a) * 50].map(Math.round) as [number, number]; return rect(x - 9, y - 4, 18, 16, ['#e8553d', '#f2c14e', '#6fb7a4', '#8a9ed8'][i % 4]!, 5); }).join('') + circ(120, 74, 7, '#ffd45c') + rect(196, 104, 26, 46, '#454b68', 3) + circ(209, 118, 5, '#d8432f'),
  },
  'page:lab/gyakuten/': {
    spot: '勝った日と負けた日を、壁に線でかいた部屋', label: '毎日じゃんけん、逆転は何回？', kind: '見る', day: '2026-12-28', wall: '#f4ecd8',
    art: line('M14 46h212', '#cbbf9f', 2.5) + line('M16 46l12-10 12 8 12-16 14 8 12-14 14 10 12-6 14 18 12 12 14-6 12 12 14-8 12 14 14-10 12 6 14-12', '#d8432f', 4)
      + body(76, 150, '#3f6fa3', '#33303a', { arms: 'M90 92l20 2M62 92l-6 22' }) + body(166, 150, '#e0a24e', '#4a3428', { arms: 'M152 92l-20 2M180 92l6 22' }) + circ(113, 94, 7, SKIN) + line('M129 93l-10-7M129 95l-10 6', SKIN, 5),
  },
  'page:tools/mieru-dake/': {
    spot: '見える所だけきれいな部屋', label: 'お客さんに見える所だけ、大そうじ', kind: '使う', day: '2026-12-28', wall: '#2c2545',
    art: path('M58 76L240 6V140H58Z', '#f0c46a') + rect(168, 62, 52, 88, '#7c4a33', 3) + line('M194 70v72M186 106v8M202 106v8', '#4d2c22', 3) + rect(172, 44, 20, 18, '#fffaf0', 2) + line('M182 44q-2-14 8-20M182 44q-4-12-12-14', '#4f7f3a', 3.5)
      + [[226, 136], [232, 118], [228, 98]].map(([x, y]) => oval(x!, y!, 9, 7, '#8f8a99')).join('') + rect(220, 62, 20, 78, '#2c2545aa') + body(44, 150, '#2f7a78', '#4d2c22', { arms: 'M58 96l12 14' }) + circ(53, 75, 3, INK) + rect(74, 132, 40, 18, '#c9935a', 2) + [14, 26].map((x) => oval(x, 146, 10, 6, '#8f8a99')).join(''),
  },
  'story:haha-chigau-hito': {
    spot: '夜中の2時半に電話が光る部屋', wall: '#2b1b52',
    art: rect(26, 18, 62, 56, '#150b2c', 3) + path('M62 26a20 20 0 1 0 14 34a24 24 0 0 1-14-34Z', '#ffb98a') + path('M130 122L150 40h50l22 82Z', '#4a3a80') + rect(24, 122, 192, 28, '#8d78c4', 4) + rect(24, 122, 192, 9, '#b7a6e2', 4)
      + rect(38, 108, 44, 16, '#f7ecd0', 6) + circ(66, 102, 12, SKIN) + path('M52 104q-2-17 14-17 12 0 13 9-8-3-15 1-3 6-12 7Z', '#33303a') + path('M80 122q4-22 40-20 34 2 40 20Z', '#d9688a') + rect(164, 92, 22, 32, '#fff6d8', 3) + rect(167, 96, 16, 23, '#7a3f5c', 1),
  },
  'art:osaki-ni': {
    spot: '1人だけ、まだ帰れない部屋', wall: '#26324a',
    art: [0, 1, 2, 3].map((i) => rect(18 + i * 54, 14, 42, 36, i === 2 ? '#f6d68a' : '#3a4a68', 2)).join('') + circ(147, 32, 7, SKIN) + path('M136 50q0-10 11-11t11 11Z', '#6b3d4a')
      + path('M96 58h48l26 92H66Z', '#f6d68a55') + body(112, 150, '#2f4a78', '#33303a', { arms: 'M126 94l18 12M100 94l-12 14' }) + rect(60, 122, 150, 28, '#7a4a33', 3) + rect(60, 122, 150, 6, '#95603f', 3) + rect(150, 88, 42, 30, '#141b2c', 3) + rect(167, 116, 8, 8, '#141b2c') + rect(68, 104, 26, 18, '#8a5230', 3) + line('M75 104q6-10 12 0', '#4a2f22', 3),
  },
  'story:shimarimasen': {
    spot: '手がそろうまで、だれも帰れない座敷', wall: '#d8b26a',
    art: rect(14, 12, 96, 138, '#f7efdc', 2) + rect(130, 12, 96, 138, '#f7efdc', 2) + line('M46 12v138M78 12v138M162 12v138M194 12v138M14 58h96M14 104h96M130 58h96M130 104h96', '#8f5f38', 2.5) + rect(110, 12, 20, 138, '#5b2f2c')
      + body(52, 150, '#2f7fc4', '#33303a', { arms: 'M66 92l10-16M38 92l-10-16' }) + body(120, 150, '#d8432f', '#4a3428', { arms: 'M134 94l-12 6M106 94l12 6' }) + body(188, 150, '#3f7f6b', '#8f8a99', { arms: 'M202 92l14-12M174 92l-14-12' }),
  },
  'story:tokuni-nashi-2': {
    spot: '鏡餅のある部屋', wall: '#8db3a4',
    art: rect(24, 20, 74, 52, '#ffffff', 3) + line('M34 34h54M34 46h54M34 58h30', '#c9c4b4', 2.5) + rect(96, 116, 88, 34, '#a8693c', 3) + rect(88, 108, 104, 10, '#c98a55', 3)
      + path('M100 108q-4-24 40-24t40 24Z', '#ffffff') + path('M114 86q-2-20 26-20t26 20Z', '#ffffff') + circ(140, 58, 10, '#e58a2b') + line('M100 108h80M114 86h52', '#d9d5c8', 2)
      + body(52, 150, '#5d7391', '#d9d9d9') + body(218, 150, '#b7655f', '#ececec'),
  },
  'page:machi/saigo-no-1pun/': {
    spot: '23時59分のまま待っている部屋', label: 'さいごの1分', kind: '遊ぶ', day: '2026-12-28', wall: '#ff6a3d',
    art: circ(92, 62, 48, '#fffaf0') + Array.from({ length: 12 }, (_, i) => turn(i * 30, 92, 62, line('M92 20v6', INK, i % 3 ? 2 : 4))).join('') + line('M92 62l-2-24', INK, 6) + line('M92 62l-5-36', INK, 4) + line('M92 70l-9-46', '#d8392b', 2.5) + circ(92, 62, 5, INK)
      + body(166, 150, '#2f4a78', '#33303a', { arms: 'M152 92l-26-22M180 92l8 22' }) + rect(196, 128, 32, 22, '#7a4a33', 3) + circ(212, 122, 8, '#f08a2c'),
  },
  'page:tools/nazori/': {
    spot: '机の上のスマホだけが明るい部屋', label: '紙をのせると字が光る', kind: '使う', day: '2026-12-28', wall: '#2f2a4d',
    art: path('M150 112L96 6h112Z', '#f6d68a40') + body(70, 150, '#cf3f2b', '#33303a', { arms: 'M84 94l34 8M56 94l-6 20' }) + rect(98, 116, 118, 34, '#7a4a33', 3) + rect(98, 116, 118, 7, '#95603f', 3) + rect(128, 108, 50, 8, '#141116', 3) + rect(132, 105, 42, 5, '#fff3c4', 1)
      + line('M121 101l22-44', '#141116', 5) + line('M121 101l-4 7', '#fff3dc', 4) + rect(22, 18, 42, 60, '#fff3dc', 2) + line('M43 26v14M34 34h18M43 48v20', '#141116', 5),
  },
  'page:zukan/ana/': {
    spot: 'まん中に穴がある部屋', label: '穴の図鑑', kind: '見る', day: '2026-12-28', wall: '#d9b98a',
    art: path('M60 150V96h120v54Z', '#a8693c') + rect(40, 88, 160, 12, '#c98a55', 3) + circ(120, 62, 46, '#dcab45') + circ(120, 62, 38, '#f4d488') + circ(120, 62, 13, '#000') + body(30, 150, '#2f7fc4', '#33303a', { arms: 'M44 94l28-22M16 94l-6 22' }) + rect(74, 68, 5, 9, '#ffffff', 2)
      + body(214, 150, '#d8432f', '#4a3428', { arms: 'M200 94l-34-26M228 94l6 20' }),
  },
  'game:kabe-don': {
    spot: 'うすい壁1枚の、2つの部屋', wall: '#7d8a4a',
    art: rect(124, 0, 116, 150, '#f3b03a') + rect(116, 0, 9, 150, '#4a2f1d') + body(52, 150, '#a43a2a', '#33303a', { arms: 'M66 92l42-10M40 94l-8 24' }) + circ(110, 81, 7, SKIN)
      + body(196, 150, '#2f4a7a', '#4a3428', { arms: 'M182 92l-14 8M208 94l8 24' }) + path('M128 98q10-12 34-10l8 2v16l-8 2q-26 0-34-10Z', '#fffaf0') + line('M170 94l12-8M170 100h14', '#2f6b34', 4) + line('M108 66l-6-8M100 70l-9-4M134 82l5-9M143 80l8-7', '#fff3d3', 3),
  },
  'page:tools/tatsu/': {
    spot: '机の上に小さいコップがある部屋', label: '机に置くと、立つ', kind: '使う', day: '2026-12-28', wall: '#a9c7b4',
    art: body(48, 150, '#d8432f', '#33303a', { arms: 'M62 94l32 6M34 94l-6 22' }) + rect(84, 104, 140, 46, '#7a4a33', 3) + rect(84, 104, 140, 8, '#95603f', 3) + path('M112 104l8-8h64l8 8Z', '#141116') + path('M120 102l5-5h54l5 5Z', '#ffffff')
      + path('M134 100l-5-44h46l-5 44Z', '#e6f4fa') + path('M134 100l-3-28h42l-3 28Z', '#6fb3d6') + line('M129 56h46', '#ffffff', 3),
  },
  'page:damashie/genkan/': {
    spot: '玄関からだけ見る部屋', label: 'この部屋は片づいている？', kind: '見る', day: '2026-12-28', wall: '#e4d9c0',
    art: rect(0, 128, 240, 22, '#c9c48a') + rect(18, 24, 70, 62, '#fff6dc', 2) + line('M18 24h70v62h-70ZM53 24v62M18 55h70', '#7a5534', 4) + rect(108, 18, 32, 62, '#3e5a4c', 2) + rect(113, 28, 22, 40, '#f3ead3') + circ(126, 40, 6, '#c8372b')
      + rect(52, 112, 76, 8, '#8a5730', 2) + line('M62 120v24M118 120v24', '#8a5730', 5) + oval(90, 106, 16, 7, '#ffffff') + oval(90, 95, 11, 6, '#ffffff') + circ(90, 86, 5, '#f07d12') + body(190, 150, '#8e2f3a', '#33303a', { arms: 'M174 92l-26-10M206 92l26-10' }),
  },
  'story:tonari-no-shinseki': {
    spot: 'カニをむいてくれる部屋', wall: '#f0d9b5',
    art: body(48, 150, '#b7655f', '#8d8d8d') + body(190, 150, '#35506e', '#33303a') + rect(74, 112, 92, 9, '#8a5730', 3) + line('M84 118v32M156 118v32', '#8a5730', 6)
      + line('M96 104l-14-8M100 108l-18 2M144 104l14-8M140 108l18 2', '#b92a1c', 5) + oval(120, 101, 25, 13, '#d8402a') + line('M112 90v-8M128 90v-8', '#7a2016', 3) + circ(112, 80, 3.5, INK) + circ(128, 80, 3.5, INK) + rect(96, 16, 48, 34, '#33303a', 4) + rect(100, 20, 40, 26, '#9ac8d8', 2) + path('M100 46l18-18 22 18Z', '#6b7f8c'),
  },
  'game:tsukkomi': {
    spot: '舞台のある部屋', wall: '#a9c7b3',
    art: rect(0, 128, 240, 22, '#b9793d') + body(70, 130, '#e0a92e', '#33303a', { arms: 'M84 76l22-12M56 76l-8 22' }) + body(168, 130, '#38507a', '#4a3428', { arms: 'M154 76l-22-22M180 76l8 22' }) + line('M120 130V84', '#1d1a18', 4) + rect(113, 72, 14, 18, '#8d8d88', 5)
      + path('M134 56l-34-22 6-10 8-2 6-6 10 0 8-2Z', '#fffdf4') + line('M134 56l5 5', '#1d1a18', 6),
  },
  'page:tools/kao-hanbun/': {
    spot: '左右の色がちがう大きな顔がある部屋', label: '半分ずつの顔', kind: '使う', day: '2026-12-28', wall: '#bcd7e6',
    art: path('M117 14a56 56 0 0 0 0 112Z', '#d8402c') + path('M123 14a56 56 0 0 1 0 112Z', '#22408c') + line('M84 66q9 9 18 0M117 94q-14 0-20-10', '#ffffff', 5) + path('M136 62h26a13 11 0 0 1-26 0Z', '#ffffff') + path('M123 82q10 1 10 12t-10 12Z', '#ffffff')
      + body(34, 150, '#2f7a5f', '#8a8d95', { arms: 'M48 100l22-10' }) + body(208, 150, '#c98a2c', '#33303a', { arms: 'M194 100l-20-10' }),
  },
  'story:kamisama-wa-ue-kara': {
    spot: '絵馬を1枚めくりたくなる部屋', wall: '#7fb8b0',
    art: rect(0, 0, 240, 14, '#b8382a') + rect(0, 14, 240, 4, '#8c261b')
      + [[34, '#d9bd8b'], [206, '#e3c18a']].map(([x, c]) => line(`M${x} 14v22`, '#c8301f', 3) + path(`M${x} 30l30 22v52h-60V52Z`, String(c))).join('')
      + line('M120 14v24', '#c8301f', 4) + path('M120 32l46 32v66H74V64Z', '#eecb92') + path('M98 60q22-18 44 0q-22 18-44 0Z', '#fffdf6') + circ(120, 60, 8, '#1d1a16') + line('M90 84h60M90 98h60M90 112h38', '#8a6235', 4)
      + body(200, 150, '#33456a', '#33303a', { arms: 'M186 94l-22 6' }),
  },
  'uso:toda': {
    spot: '釣具店の、自慢の魚拓の部屋', wall: '#28545c',
    art: rect(62, 18, 84, 116, '#f1e7cf', 2) + path('M104 22q34 24 34 58 0 26-24 40l12 12H82l12-12q-24-14-24-40 0-34 34-58z', '#16232b') + circ(94, 46, 4, '#f1e7cf') + circ(114, 46, 4, '#f1e7cf') + line('M82 60q22 12 44 0', '#f1e7cf', 2.5) + rect(134, 108, 9, 18, '#c5331f') + line('M190 150L206 14M204 150L214 30', '#143138', 4) + line('M206 14q16 40 10 78', '#dfe6e2', 1.2) + oval(216, 96, 5, 8, '#d9533a') + rect(18, 122, 34, 28, '#3d727a', 2) + rect(18, 122, 34, 7, '#6b9aa0', 2),
  },
};

export interface Resident { ref: PlaceRef; title: string; kind: PlaceKind; href: string; day: string }
/** Who lives there, in the order they came: works without a house, and the pages that have a room here. */
export function residents(works: ReadonlyMap<string, Omit<Resident, 'ref'>>, housed: ReadonlySet<string>, hrefOf: (path: string) => string): Resident[] {
  const order = Object.keys(ROOMS);
  const rank = (ref: string) => (order.indexOf(ref) + 1 || order.length + 1);
  return [
    ...[...works].filter(([ref]) => !housed.has(ref)).map(([ref, w]) => ({ ref, title: w.title, kind: w.kind, href: w.href, day: w.day })),
    ...Object.entries(ROOMS).filter(([ref]) => ref.startsWith('page:') && !housed.has(ref)).map(([ref, r]) => ({ ref, title: r.label!, kind: r.kind!, href: hrefOf(ref.slice('page:'.length)), day: r.day! })),
  ].sort((a, b) => a.day.localeCompare(b.day) || rank(a.ref) - rank(b.ref) || a.ref.localeCompare(b.ref));
}
/** The picture of one room, on its head. */
export function drawRoom(ref: PlaceRef): string {
  const r = ROOMS[ref] ?? UNOPENED;
  return `<g transform="rotate(180 ${ROOM.w / 2} ${ROOM.h / 2})">${rect(0, 0, ROOM.w, ROOM.h, r.wall)}${rect(0, 140, ROOM.w, 10, '#00000018')}${r.art}</g>`;
}
/** Floors that are still beams and air: a floor is four rooms on wide screens, two on a phone. */
export const gaps = (n: number, across: number) => (across - (n % across)) % across;

/** The crane on the roof, and the man who will go on building: seen on his head, so the foot of the page is up. */
export const CRANE = `<g transform="rotate(180 280 95)">${
  rect(40, 176, 480, 14, '#8d99a8') + [70, 190, 310, 430].map((x) => rect(x, 130, 9, 46, '#b9c2cc')).join('') + rect(66, 126, 380, 8, '#b9c2cc')
  + line('M330 176V20M352 176V20M330 176l22-26-22-26 22-26-22-26 22-26-22-26', '#e0912b', 5) + line('M190 22h270M200 22l141-20 110 20', '#e0912b', 5) + rect(432, 20, 30, 30, '#6b6f78', 3) + rect(322, 24, 36, 28, '#f7f4ea', 4) + rect(328, 29, 16, 14, '#7f9db0', 2)
  + line('M214 22v46', INK, 2.5) + rect(176, 68, 76, 40, '#e9dfc8', 2) + rect(188, 78, 18, 18, '#7f9db0', 2) + rect(218, 78, 18, 18, '#7f9db0', 2)
  + `<g transform="translate(60 53) scale(.85)">${body(76, 86, '#ffd21e', '#33303a', { arms: 'M90 28l22-18M62 28l-8 22', legs: '#3f5f7a' })}${path('M61 10q0-16 15-16t15 16h6v4H55v-4Z', '#ffffff')}</g>`
}</g>`;

/** The cloud all of it stands on. */
export const CLOUD = `<g fill="#ffffff">${rect(60, 22, 1080, 56, '#ffffff', 28)}${[[90, 50, 70, 30], [210, 30, 110, 26], [360, 26, 120, 24], [520, 22, 130, 21], [690, 26, 130, 24], [850, 24, 120, 22], [1000, 32, 110, 26], [1110, 50, 72, 30], [250, 76, 130, 20], [470, 80, 130, 18], [700, 78, 140, 20], [930, 76, 130, 20]].map(([x, y, rx, ry]) => oval(x!, y!, rx!, ry!, '#ffffff')).join('')}</g>`;
