/**
 * The pictures of 「お客さんに見える所だけ、大そうじ」: seven rooms cut open, 320 × 240 cm with 14 of floor below, and five guests
 * from the side with the eye where the sum puts it. Paper cut-outs: flat, no outlines but a few strokes of ink.
 * Order in a room: `back` (the far wall, darkened where no eye goes), the dark, `front` (what stands in the way), dust, guest.
 */
import type { GuestId, RoomId, Spot, View } from './mieru-dake';

const INK = '#1a1626';
/** h from the floor to y in the picture. */
export const Y = (h: number) => 240 - h;
const box = (x: number, b: number, w: number, h: number, c: string, r = 0) => `<rect x="${x}" y="${Y(b + h)}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const ln = (d: string, c = INK, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const o = (x: number, y: number, rx: number, ry: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const lamp = (x: number, b: number, w: number, h: number, c: string) => ln(`M${x + w / 2} 0V${Y(b + h)}`, INK, 2.5) + p(`M${x + w * 0.28} ${Y(b + h)}h${w * 0.44}L${x + w} ${Y(b)}H${x}Z`, c) + o(x + w / 2, Y(b) + 1, w * 0.2, 4, '#fff3c4');

interface Art { wall: string; floor: string; back: string; front: string }
export const ART: Readonly<Record<RoomId, Art>> = {
  genkan: {
    wall: '#e8896a', floor: '#6d6a72',
    back: box(0, 0, 14, 214, '#5b2e2a') + box(0, 214, 130, 8, '#5b2e2a') + box(4, 92, 14, 5, '#f4c542', 2)
      + box(158, 118, 56, 62, '#f7ead0') + p(`M164 ${Y(124)}l18-34 12 18 8-10 8 26Z`, '#4f7f78') + o(200, Y(166), 6, 6, '#c33d2c')
      + ln(`M140 ${Y(150)}v-14M140 ${Y(150)}q-14 40-6 86M140 ${Y(150)}q12 40 8 80`, '#5b2e2a', 3),
    front: box(130, 0, 190, 20, '#c9935a') + box(130, 16, 190, 4, '#e2b27a') + box(252, 28, 60, 82, '#7c4a33', 2) + box(248, 106, 68, 5, '#5b2e2a', 1) + ln(`M282 ${Y(102)}V${Y(32)}`, '#5b2e2a', 2) + ln(`M276 ${Y(72)}v10M288 ${Y(72)}v10`, '#f4c542', 3) + box(256, 20, 6, 8, '#5b2e2a') + box(302, 20, 6, 8, '#5b2e2a')
      + p(`M298 ${Y(111)}h12l-2-14h-8Z`, '#fffaf0') + ln(`M304 ${Y(125)}q-2-14 6-22M304 ${Y(125)}q-3-10-9-14`, '#4f7f3a', 3) + o(311, Y(148), 4, 4, '#c33d2c') + o(294, Y(140), 3.5, 3.5, '#c33d2c') + lamp(150, 205, 44, 12, '#fffaf0'),
  },
  ima: {
    wall: '#f0c46a', floor: '#a9793f',
    back: box(200, 88, 62, 100, '#fffaf0') + box(205, 92, 52, 91, '#8fc3d6') + box(229, 92, 4, 91, '#fffaf0') + p(`M205 ${Y(92)}v-26l16-14 12 16 12-20 12 18v26Z`, '#e8f1ee')
      + box(44, 132, 40, 52, '#fffaf0') + ln(`M52 ${Y(172)}h24M52 ${Y(162)}h24M52 ${Y(152)}h24M52 ${Y(142)}h14`, '#c33d2c', 2.5),
    front: box(2, 0, 28, 170, '#7c4a33') + [6, 46, 86, 128].map((b, i) => box(6, b, 20, 34, '#4d2c22') + [0, 1, 2, 3].map((k) => box(7 + k * 4.6, b, 3.8, [28, 24, 30, 22, 26][(i + k) % 5]!, ['#c33d2c', '#4f7f78', '#f7ead0', '#33507a', '#e2a23a'][(i * 2 + k) % 5]!)).join('')).join('')
      + p(`M114 ${Y(32)}h72l14 32h-100Z`, '#b8402f') + ln(`M128 ${Y(28)}l-7 26M150 ${Y(28)}v26M172 ${Y(28)}l7 26`, '#f0c46a', 3) + box(106, 32, 88, 6, '#6b3d28', 2)
      + box(250, 12, 64, 33, '#6b3d28', 2) + box(256, 20, 24, 17, '#4d2c22') + box(284, 20, 24, 17, '#4d2c22') + box(254, 0, 5, 12, '#4d2c22') + box(305, 0, 5, 12, '#4d2c22')
      + box(272, 45, 14, 4, INK) + box(274, 47, 8, 60, INK, 1.5) + ln(`M284 ${Y(66)}q14 4 12 22t8 16`, INK, 2) + ln(`M284 ${Y(60)}q22-2 18 18`, '#c33d2c', 2)
      + box(274, 202, 46, 28, '#fffaf0', 4) + box(274, 204, 30, 4, '#c9c2b4', 2) + lamp(122, 196, 56, 14, '#4f7f78'),
  },
  toire: {
    wall: '#8fbfa8', floor: '#5d7a70',
    back: box(150, 150, 44, 48, '#fffaf0') + p(`M156 ${Y(156)}q16-40 32 0Z`, '#e8896a') + o(172, Y(184), 5, 5, '#f4c542') + box(68, 0, 184, 54, '#b9dccb') + ln(`M68 ${Y(54)}h184`, '#fffaf0', 3),
    front: box(0, 0, 68, 240, '#2c3a3a') + box(252, 0, 68, 240, '#2c3a3a') + box(252, 0, 9, 204, '#7c4a33') + box(244, 90, 9, 4, '#f4c542', 2)
      + box(78, 38, 22, 54, '#fffaf0', 3) + ln(`M88 ${Y(92)}v-14q0-8 10-7`, '#8a949a', 3.5) + p(`M92 ${Y(40)}h54q-2 22-18 26v14H98Z`, '#fffaf0') + box(90, 37, 57, 5, '#e3ddcf', 2)
      + p(`M96 ${Y(42)}l-7-46q8-6 12 0l4 46Z`, '#e3ddcf') + box(190, 62, 24, 9, '#8a949a', 2) + o(202, Y(58), 11, 11, '#fffaf0') + o(202, Y(58), 3.5, 3.5, '#8a949a') + `<path d="M193 ${Y(58)}v24h8v-20Z" fill="#fffaf0"/>`
      + box(144, 234, 34, 6, '#e3ddcf'),
  },
  senmen: {
    wall: '#86b4d8', floor: '#4a6c8c',
    back: box(92, 92, 92, 5, '#fffaf0') + p(`M100 ${Y(97)}h36v52q-18 6-36 0Z`, '#f0c46a') + p(`M144 ${Y(97)}h32v36q-16 5-32 0Z`, '#e8896a') + ln(`M100 ${Y(56)}h36M144 ${Y(70)}h32`, '#fffaf0', 3),
    front: box(12, 0, 60, 100, '#f7f3ea', 4) + o(42, Y(48), 22, 22, '#8a949a') + o(42, Y(48), 16, 16, '#2f4358') + p(`M28 ${Y(46)}q14-12 28 0-2 16-14 16t-14-16Z`, '#e8896a') + box(18, 84, 22, 8, '#c9c2b4', 2)
      + box(244, 0, 76, 66, '#fffaf0', 2) + ln(`M282 ${Y(60)}V${Y(8)}`, '#c9c2b4', 2.5) + ln(`M276 ${Y(40)}v9M288 ${Y(40)}v9`, '#8a949a', 3) + p(`M240 ${Y(74)}h80v14h-60q-16 0-20-14Z`, '#e3ddcf') + ln(`M304 ${Y(74)}v-16q0-6-8-6h-10v6`, '#8a949a', 4.5)
      + box(298, 100, 22, 84, '#fffaf0', 2) + box(296, 104, 4, 76, '#cfe6ee'),
  },
  daidokoro: {
    wall: '#b9c46a', floor: '#7d7f45',
    back: box(100, 140, 84, 5, '#7c4a33') + box(106, 145, 14, 24, '#c33d2c', 2) + box(126, 145, 14, 17, '#fffaf0', 2) + box(146, 145, 12, 28, '#33507a', 2) + box(164, 145, 14, 14, '#f4c542', 2) + ln(`M206 ${Y(150)}h34M212 ${Y(150)}v18M222 ${Y(150)}v24M232 ${Y(150)}v14`, INK, 3) + o(222, Y(120), 7, 8, INK),
    front: box(12, 5, 64, 165, '#dfe9e6', 4) + ln(`M12 ${Y(66)}h64`, '#8fa6a0', 3) + ln(`M69 ${Y(108)}v-26M69 ${Y(56)}v-14`, '#5f716c', 4) + box(16, 0, 7, 5, INK) + box(64, 0, 7, 5, INK) + box(26, 118, 16, 20, '#f4c542') + ln(`M29 ${Y(131)}h10M29 ${Y(125)}h7`, INK, 2)
      + box(204, 0, 116, 76, '#7c4a33') + ln(`M242 ${Y(70)}V${Y(6)}M280 ${Y(70)}V${Y(6)}`, '#5b2e2a', 2.5) + box(200, 76, 120, 8, '#c9cfd2', 1) + p(`M208 ${Y(82)}h40l-5 18h-30Z`, '#8a949a') + ln(`M256 ${Y(84)}v-24q0-7-8-7h-12v6`, '#8a949a', 4.5)
      + box(268, 84, 42, 4, INK) + p(`M262 ${Y(166)}h58V${Y(212)}h-26Z`, '#8a949a') + box(254, 166, 66, 7, '#5f716c'),
  },
  furo: {
    wall: '#dc9bb0', floor: '#8d6272',
    back: box(46, 0, 228, 240, '#f3cfd8') + ln(`M46 ${Y(60)}h228M46 ${Y(120)}h228M46 ${Y(180)}h228M103 0V240M160 0V240M217 0V240`, '#fffaf0', 2) + box(200, 150, 40, 8, '#8a949a', 2) + box(206, 126, 28, 24, '#fffaf0', 3),
    front: box(0, 0, 46, 240, '#3a2a35') + box(274, 0, 46, 240, '#3a2a35')
      + box(46, 92, 6, 78, '#cfe6ee') + box(46, 86, 30, 6, '#fffaf0', 2) + ln(`M52 ${Y(92)}v-10q0-6 8-6h6v5`, '#8a949a', 4) + ln(`M52 ${Y(86)}q-8 36 8 56t14-6`, '#8a949a', 2.5)
      + box(46, 140, 34, 4, '#fffaf0', 1) + box(51, 144, 9, 22, '#4f7f78', 3) + box(62, 144, 9, 17, '#f4c542', 3)
      + p(`M111 ${Y(30)}h24l3 30h-30Z`, '#f4c542') + box(146, 0, 8, 96, '#8fc3d6', 3) + ln(`M146 ${Y(24)}h8M146 ${Y(48)}h8M146 ${Y(72)}h8`, '#5f8fa3', 2)
      + box(186, 8, 88, 34, '#a9dbe6') + box(176, 0, 10, 52, '#fffaf0', 4) + box(186, 0, 88, 8, '#fffaf0') + box(96, 232, 34, 8, '#e3ddcf', 2),
  },
  neru: {
    wall: '#a99ac9', floor: '#8f8a4e',
    back: box(24, 90, 78, 104, '#fffaf0') + box(29, 95, 68, 94, '#26305a') + box(61, 95, 4, 94, '#fffaf0') + o(82, Y(166), 9, 9, '#fff3c4') + p(`M16 ${Y(200)}h30q-4 60-16 112H16Z`, '#e8896a') + ln(`M12 ${Y(200)}h102`, '#5b2e2a', 4),
    front: box(262, 8, 54, 110, '#7c4a33', 1) + [16, 50, 84].map((b) => box(267, b, 44, 29, '#94603f', 1) + ln(`M283 ${Y(b + 15)}h12`, INK, 3)).join('') + box(264, 0, 6, 8, '#5b2e2a') + box(308, 0, 6, 8, '#5b2e2a')
      + box(84, 0, 168, 8, '#fffaf0', 4) + box(216, 8, 34, 8, '#e3ddcf', 4) + lamp(142, 204, 56, 12, '#fffaf0'),
  },
};

/** Dust and the rest of it, each lying where it lies. Seen or not is said by the class on the group. */
const MARK: Readonly<Record<string, string>> = {
  kutsu: p('M-18 6q0-8 8-8l10-6 4 7q10 1 10 7Z', '#33507a') + p('M2 7q2-9 9-8l9-7 5 7q9 2 9 8Z', '#c33d2c'),
  tataki: p('M-22 1l8-5 4 5Z', '#c98a2e') + p('M2 1l5-7 6 6Z', '#a5442c') + [-28, -8, -3, 16, 22].map((x) => o(x, 0, 1.6, 1.6, '#e2d3b5')).join(''),
  'getabako-ue': p('M-22 2h26v-4h-26Z', '#fffaf0') + p('M-18-2h26v-4h-26Z', '#f4c542') + p('M-20-6h22v-4h-22Z', '#fffaf0'),
  'kotatsu-ue': p('M-28 2h20l-3-14h-14Z', '#fffaf0') + o(2, -3, 7, 6, '#f08a24') + p('M14 2h20v-4H14ZM16-2h20v-4H16Z', '#33507a') + p('M9 2l4-9 4 9Z', '#f08a24'),
  hiroi: o(-8, -1, 3.5, 3.5, '#c9cfd2') + o(4, -1, 3, 3, '#f4c542') + o(14, 0, 2.5, 2.5, '#c33d2c'),
  nagashi: p('M-14-2h28l-4 8h-20Z', '#fffaf0') + p('M-10-7h20l-3 5h-14Z', '#e8896a') + ln('M6-6l8-14', '#8a949a', 3),
  'tansu-ue': p('M-20 4h40v-14h-40Z', '#c9935a') + p('M-14-10h30v-12h-30Z', '#e2b27a') + ln('M-20-3h40', '#fffaf0', 2),
  'sentakuki-ue': p('M-20 4v-18h12v18Z', '#c33d2c') + p('M-6 4q2-12 14-9 12-2 14 9Z', '#fffaf0') + o(-14, -16, 4, 3, '#fffaf0'),
};
const hand = ln('M-6 5q-5-6 0-10M0 6V-8M6 5q5-6 0-10', '#6d6a72', 2.5);
const grime = p('M-9 2q-2-6 5-5 2-6 7-2 7-1 6 5 1 4-5 4H-5q-5 1-4-2Z', '#6b5a3a');
const web = ln('M-12-7L8 13M-12-7l17 5M-12-7l3 17M-6 1q5 0 5-5M-4 7q9-2 10-10', '#fffaf0', 1.6);
const flies = o(-7, -1, 3, 2, INK) + o(2, -3, 3, 2, INK) + o(9, 0, 2.5, 1.8, INK);
const fluff = `${p('M-12 2q-3-6 3-7 1-6 7-4 5-4 9 1 7 0 5 6 2 4-4 4H-8q-4 1-4 0Z', '#a7a2ab')}${ln('M-6-1q3-4 6 0t6-1', '#6d6a72', 1.6)}`;
const LIKE: Readonly<Record<string, string>> = { mado: hand, tobira: hand, 'reizoko-tobira': hand, 'tv-mae': hand, kagami: ln('M-3-9v5M3-2v5M-4 3v5M4-12v4', '#8fb8c9', 2.5), 'neru-kasa': flies, 'genkan-kumo': `<g transform="scale(-1 1)">${web}</g>`, 'neru-kumo': web, 'furo-kagami': ln('M-6-6q3-3 5 0t-5 0M3 2q3-3 5 0t-5 0M-4 7q2-2 4 0t-4 0M4-7q2-2 4 0t-4 0', '#7fa8b8', 2.5), 'furo-haisui': ln('M-7 2q3-9 7-2t7-3M-5-2q6 6 11 2', INK, 1.8), 'furo-yuka': grime, 'furo-yubune': grime, 'furo-futa': grime, 'furo-jaguchi': grime, 'furo-tana': grime, 'furo-tenjo': grime, 'furo-counter': grime, 'furo-bin': o(0, 0, 9, 3, '#d9707a'), 'furo-isu': grime, 'furo-naka': grime, konro: grime, 'food-shita': grime, kabi: grime, san: grime, 'eakon-kuchi': grime, 'tank-ue': grime, 'benki-naka': grime, 'benki-soto': grime, jaguchi: grime, haisui: ln('M-7 2q3-9 7-2t7-3M-5-2q6 6 11 2', INK, 1.8) };
export const mark = (s: Spot): string => MARK[s.id] ?? LIKE[s.id] ?? fluff;

interface Look { skin: string; coat: string; legs: string; hair: string; head: string }
/** Heads from the side, looking right, the eye at 0,0. Nobody shares a skull. */
const HEADS: Readonly<Record<GuestId, Look>> = {
  sei: { skin: '#d99a72', coat: '#c33d2c', legs: '#26305a', hair: INK, head: `${p('M-26 6q-3-26 14-27 20-2 20 13l1 7 6 8-6 1 0 10q-2 8-12 8h-10Z', '#d99a72')}${p('M-27 4q-6-32 16-32 20-2 22 14-12-6-22 0-2 10-6 10l-2 12Z', INK)}${p('M-16 12q8 6 22 3l3 5q0 12-14 11-12-2-13-15Z', INK)}` },
  otona: { skin: '#efbd95', coat: '#2f7a78', legs: '#4d2c22', hair: '#4d2c22', head: `${p('M-20 8q-3-24 11-25 14 0 15 14l5 7-5 2q1 12-9 13h-12Z', '#efbd95')}${p('M-26 20q-8-46 16-44 18 0 18 17-10 0-15-7-2 14-6 18l2 17Z', '#4d2c22')}` },
  baa: { skin: '#e3ab84', coat: '#7a5aa0', legs: '#4a4353', hair: '#e8e4dc', head: `${o(-25, -12, 9, 9, '#e8e4dc')}${p('M-18 8q-2-20 9-21 14-1 14 12l6 8-6 2q0 10-9 10h-12Z', '#e3ab84')}${p('M-20 10q-5-28 12-28 15 0 15 13-9-1-13-4-2 10-7 12Z', '#e8e4dc')}<circle cx="0" cy="0" r="6" fill="none" stroke="${INK}" stroke-width="2"/>${ln('M-6-1h-10', INK, 2)}` },
  ko: { skin: '#f2c19a', coat: '#f4c542', legs: '#33507a', hair: INK, head: `${p('M-22 6q-2-20 13-20 15 0 15 12l4 5-4 3q0 10-11 10h-9Z', '#f2c19a')}${p('M-26 2q-1-22 18-22 14 0 15 10h11q1 5-3 5h-22Z', '#c33d2c')}${ln('M-24 3q1 7 6 8', INK, 4)}` },
  aka: { skin: '#f6cdab', coat: '#fffaf0', legs: '#fffaf0', hair: '#7c4a33', head: `${p('M-24 4q-2-20 14-20 15 0 15 13l4 5-4 3q-1 11-13 11-15 0-16-12Z', '#f6cdab')}${ln('M-8-16q0-9 8-7', '#7c4a33', 3)}${o(1, 9, 5, 4, '#f6a58c')}` },
};
const EYE = `<g class="mrd-eye"><circle r="5" fill="#fffaf0"/><circle cx="1.600" r="2.600" fill="${INK}"/></g>`;

/** A guest in the room, feet on the floor, the eye at view.x, view.h. */
export function figure(v: View): string {
  const g = HEADS[v.guest];
  const e = v.h - v.base;
  const s = v.guest === 'ko' ? 0.8 : 1;
  const legs = (d: string, w: number) => ln(d, g.legs, w);
  const shoe = (x: number) => p(`M${x - 6} ${e}v-6h9q9 1 10 6Z`, INK);
  let bodyArt = '';
  if (v.pose === 'stand' || v.pose === 'turn') {
    const hip = Math.round(e * 0.53);
    bodyArt = legs(`M-16 ${hip}L-20 ${e - 5}M-9 ${hip}L-3 ${e - 5}`, 12 * s) + shoe(-20) + shoe(-3)
      + p(`M${-22 * s} 22q12-9 ${24 * s} 1l${6 * s} ${hip - 16}h${-36 * s}Z`, g.coat) + ln(`M-10 34L-4 ${hip - 14}l12 10`, g.coat, 10 * s) + ln(`M-14 34L-8 ${hip - 13}`, '#00000022', 3) + o(10, hip - 3, 4.5 * s, 4.5 * s, g.skin);
  } else if (v.pose === 'floor' || v.pose === 'crouch') {
    bodyArt = v.pose === 'crouch'
      ? p(`M-34 ${e}q-6-26 14-28 18-2 22 12l2 16Z`, g.legs) + p('M-30 18q8-14 20-8l6 14-24 8Z', g.coat) + ln('M-12 18l16 6', g.coat, 7) + o(6, 24, 4, 4, g.skin)
      : legs(`M-14 ${e - 8}H26`, 15 * s) + p(`M${-22 * s} 20q12-8 ${24 * s} 1l6 ${e - 22}h${-38 * s}Z`, g.coat) + ln(`M-8 32l10 ${Math.max(6, e - 58)} 16-6`, g.coat, 9 * s) + o(20, 26 + Math.max(6, e - 58), 4.5 * s, 4.5 * s, g.skin);
  } else if (v.pose === 'seat') {
    const seat = e - 42;
    bodyArt = legs(`M-12 ${seat - 6}H${v.guest === 'ko' ? 14 : 26}V${v.guest === 'ko' ? e - 22 : e - 5}`, 13 * s) + (v.guest === 'ko' ? o(17, e - 17, 9, 5, INK) : shoe(27)) + p(`M${-22 * s} 20q12-8 ${24 * s} 1l6 ${seat - 18}h${-37 * s}Z`, g.coat) + ln(`M-8 32l8 ${Math.max(4, seat - 46)} 14 4`, g.coat, 9 * s) + o(17, 37 + Math.max(4, seat - 46), 4.5 * s, 4.5 * s, g.skin);
  } else if (v.pose === 'stool') {
    // Wrapped in a towel, on the low stool.
    const seat = e - 30;
    bodyArt = legs(`M-12 ${seat - 5}H${v.guest === 'ko' ? 12 : 22}V${e - 5}`, 12 * s) + o(v.guest === 'ko' ? 14 : 24, e - 4, 8, 4, g.skin)
      + p(`M${-20 * s} 20q11-8 ${22 * s} 1l6 ${seat - 16}h${-33 * s}Z`, g.skin) + p(`M${-21 * s} ${Math.min(38, seat - 22)}h${28 * s}L${8 * s} ${seat + 2}h${-30 * s}Z`, '#fffaf0') + ln(`M-8 32l8 ${Math.max(4, seat - 46)} 14 2`, g.skin, 8 * s);
  } else if (v.pose === 'tub') {
    // Only the shoulders stand out of the water.
    const water = e - 40;
    bodyArt = p(`M-18 20q10-7 ${24 * s} 1l5 ${Math.max(2, water - 20)}h${-32 * s}Z`, g.skin) + p(`M-42 ${water}q10-4 20 0t20 0 20 0 14 0V${e - 8}h-74Z`, '#a9dbe6');
  } else if (v.pose === 'crawl') {
    bodyArt = p('M-66 26q-8-20 12-24 22-4 36 6l2 12q-20 10-50 6Z', g.coat) + ln('M-18 14l6 9M-52 20h-14', g.coat, 9) + o(-10, 24, 4, 3.5, g.skin) + o(-68, 22, 4, 4, g.skin);
  } else {
    // Under the bedclothes, face to the ceiling: the head is laid back, the rest goes off to the left.
    return `<g class="mrd-guest"><path d="M${v.x - 12} ${Y(8)}q-4-26-34-24-50-14-100 2-8 8-6 22Z" fill="${g.coat}"/><path d="M${v.x - 22} ${Y(8)}q-2-16-14-20" fill="none" stroke="#fffaf0" stroke-width="7"/><g transform="translate(${v.x} ${Y(v.h)}) rotate(-90) scale(.82)">${g.head}${EYE}</g></g>`;
  }
  const size = { sei: 1, otona: 1, baa: 0.94, ko: 0.86, aka: 0.9 }[v.guest];
  // Nobody keeps a cap on in the bath.
  const head = v.guest === 'ko' && (v.pose === 'stool' || v.pose === 'tub') ? `${p('M-22 6q-2-20 13-20 15 0 15 12l4 5-4 3q0 10-11 10h-9Z', g.skin)}${p('M-24 6q-6-28 16-28 16 0 17 13-10 1-17-5-2 9-9 9l-1 11Z', g.hair)}` : g.head;
  return `<g class="mrd-guest" transform="translate(${v.x} ${Y(v.h)})${v.dir === -1 ? ' scale(-1 1)' : ''}">${bodyArt}<g transform="scale(${size})">${head}${EYE}</g></g>`;
}
/** The face on the button. */
export const face = (id: GuestId): string => `<svg viewBox="-32 -32 56 62" aria-hidden="true">${HEADS[id].head}${EYE}</svg>`;

/** The dark, with a hole where the eye goes. */
export const darkness = (points: readonly (readonly [number, number])[]): string => `M0 0H320V240H0ZM${points.map(([x, h]) => `${x} ${Y(h)}`).join('L')}Z`;
