/**
 * The pictures of くまの夢: the twelve things (each stands with its foot at 0,0 and is about 90 high) and the room, a hollow
 * under the snow, in an upright and a wide shape. Nothing here moves: kuma.css lets the bear breathe and the snow fall.
 */
import type { ThingId } from './days';

const INK = '#241b1a';
const p = (d: string, f: string, more = '') => `<path d="${d}" fill="${f}"${more}/>`;
const l = (d: string, s: string, w: number) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const r = (x: number, y: number, w: number, h: number, f: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
const e = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const t = (x: number, y: number, size: number, f: string, s: string) => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" text-anchor="middle" font-weight="800">${s}</text>`;

export const PICTURES: Readonly<Record<ThingId, string>> = {
  mikan: e(0, -30, 37, 31, '#f28a1c') + p('M-35-38Q-22-60 4-60-20-50-24-20-34-24-35-38Z', '#ffb24a') + p('M1-60Q14-82 36-74 26-56 1-60Z', '#3f8a4f') + l('M0-60v-7', '#5b4a22', 5) + [[14, -24], [22, -36], [6, -14], [-8, -12], [25, -20]].map(([x, y]) => e(x!, y!, 1.8, 1.8, '#d06f0c')).join(''),
  tebukuro: p('M-24-22V-62Q-24-88 2-88T28-62V-22Z', '#d8432f') + p('M-20-34Q-46-36-44-56-40-68-30-62-26-50-20-50Z', '#d8432f') + p('M-24-62Q-24-88 2-88-14-80-14-56V-22h-10Z', '#ee6a50') + r(-28, -24, 60, 24, '#fff4e0', 7) + l('M-16-18v12M-4-18v12M8-18v12M20-18v12', '#dcc9a8', 4) + l('M2-70v20M-7-65l18 10M11-65l-18 10', '#fff4e0', 4),
  tokei: l('M-22-6l-8 6M22-6l8 6', '#3a4250', 8) + e(-22, -76, 15, 11, '#e0a92e') + e(22, -76, 15, 11, '#e0a92e') + l('M0-76v-10M-8-88h16', '#3a4250', 5) + e(0, -40, 38, 38, '#2f7f9a') + e(0, -40, 29, 29, '#fffaf0') + l('M0-40V-60M0-40l14 8', INK, 5) + e(0, -40, 4, 4, '#d8432f') + p('M-33-56Q-22-76 0-78-20-68-27-48Z', '#6fb6c9'),
  nagagutsu: p('M-16-90H20V-38Q22-6 8 0H-40Q-48-20-28-30-16-34-16-48Z', '#f6c71e') + p('M-16-90h11v46Q-6-26-24-20-38-16-40 0-48-18-28-30-16-34-16-48Z', '#ffe36a') + r(-20, -94, 44, 13, '#dca50a', 6) + r(-44, -7, 54, 8, '#b98500', 4),
  futa: p('M-50-18Q-46-62 0-64T50-18Z', '#aeb8c2') + p('M-50-18Q-46-62 0-64-26-52-30-18Z', '#dfe5ea') + r(-56, -20, 112, 12, '#7f8a96', 6) + r(-50, -10, 100, 8, '#c4ccd4', 4) + r(-7, -76, 14, 14, '#5d6470', 2) + r(-20, -90, 40, 16, '#a3512c', 8) + r(-14, -87, 20, 5, '#d08254', 2.5),
  kitte: '<g transform="rotate(-7 0 -40)">' + r(-32, -86, 64, 82, '#fffdf6') + `<path d="M-32-86H32V-4H-32Z" fill="none" stroke="#a08d72" stroke-width="6" stroke-dasharray="0 9" stroke-linecap="round"/>` + r(-25, -79, 50, 68, '#8fcfe0') + p('M-25-34L-6-60 6-44 14-52 25-36V-11H-25Z', '#ffffff') + p('M-25-24q24-10 50 0v13h-50Z', '#3f8a4f') + e(13, -68, 6, 6, '#f28a1c') + t(-13, -64, 13, INK, '84') + '</g>',
  banana: p('M-46-46Q-30-4 14-4 40-6 46-26 20-22 2-36-14-48-18-78L-32-80Q-50-66-46-46Z', '#ffd62e') + p('M-46-46Q-30-4 14-4 40-6 46-26 36-12 10-14-24-18-36-52-44-62-46-46Z', '#e6b410') + p('M-32-80l2-12 12 2 0 12Z', '#7a5a1e') + p('M46-26l6 2-3 8-7-2Z', '#5b4a22') + l('M-20-52q8 22 26 30', '#c79808', 2.5),
  mushimegane: l('M20-26L42-2', '#8a4a2a', 13) + l('M20-26l8 9', '#e0a92e', 13) + e(-6, -54, 35, 35, '#3a4250') + e(-6, -54, 27, 27, '#cfeaf2') + p('M-26-58Q-22-76-4-76-16-68-18-52Z', '#ffffff') + e(-4, -44, 7, 5, INK) + e(6, -46, 5, 4, INK) + e(-14, -46, 5, 4, INK) + l('M-14-42l-5 8M-4-40v8M6-42l5 8M9-49l5-6', INK, 2),
  taiko: l('M-34-2L-24-20M34-2L24-20', '#8a4a2a', 8) + p('M-38-66Q-50-38-38-12H38Q50-38 38-66Z', '#c8402f') + p('M-38-66Q-50-38-38-12h14Q-34-38-24-66Z', '#e8654c') + e(0, -66, 38, 12, '#fff4e0') + e(0, -66, 30, 8, '#f0dfbe') + [-30, -15, 0, 15, 30].map((x) => e(x, -50 + Math.abs(x) * -0.12, 3.2, 3.2, '#f2c14e') + e(x, -20 + Math.abs(x) * -0.1, 3.2, 3.2, '#f2c14e')).join('') + l('M-20-84L10-72M22-88L-2-72', '#e8cf9c', 6),
  hasami: '<g transform="rotate(12 0 -44)">' + p('M-16-90Q-4-92-3-78L0-44-4 0H-14Q-20-30-14-46-26-66-16-90Z', '#4a9fd0') + p('M16-90Q4-92 3-78L0-44 4 0H14Q20-30 14-46 26-66 16-90Z', '#2f7fb0') + e(0, -48, 9, 9, '#c4ccd4') + e(0, -48, 4, 4, '#5d6470') + l('M-10-10h7M10-10H3M-10-18h7M10-18H3', '#1f5f88', 2.5) + '</g>',
  makura: p('M-48-48Q-54-62-38-58 0-66 38-58 54-62 48-48 54-26 48-10 54 4 38-1 0 6-38-1-54 4-48-10-54-26-48-48Z', '#9fc4e6') + p('M-48-48Q-54-62-38-58 0-66 38-58 6-56-24-44-40-34-46-14-52-30-48-48Z', '#cfe3f5') + l('M-24-52v44M0-55v52M24-52v44', '#6f9fca', 4),
  botan: p('M-44-22L-36-40H36L44-22V0H-44Z', '#5d6470') + p('M-44-22H44V0H-44Z', '#3a4250') + e(0, -42, 27, 10, '#8f1f16') + p('M-26-60V-44Q0-32 26-44V-60Z', '#c42a1e') + e(0, -60, 26, 11, '#ee4a38') + e(-8, -63, 9, 3.5, '#ff9a88') + r(-27, -19, 54, 16, '#ffd21e', 2) + t(0, -6, 13, INK, '押すな'),
};

/** Patches of the quilt, in rows over the hump. */
function quilt(): string {
  const cols = ['#b8402f', '#e8d6b0', '#2f5a73', '#d99a2b', '#5f7f57', '#e8d6b0', '#7b4a63', '#c96f4a'];
  let s = '';
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 10; i++) {
      const [x, y] = [150 + i * 66, -190 + j * 66];
      const c = cols[(i * 3 + j * 5 + ((i * j) % 3)) % cols.length];
      s += r(x, y, 67, 67, c);
      if ((i + j) % 4 === 0) s += e(x + 18, y + 20, 5, 5, '#ffffff66') + e(x + 46, y + 44, 5, 5, '#ffffff66') + e(x + 46, y + 16, 5, 5, '#ffffff66') + e(x + 18, y + 48, 5, 5, '#ffffff66');
      if ((i + j) % 4 === 2) s += l(`M${x + 10} ${y + 16}h46M${x + 10} ${y + 33}h46M${x + 10} ${y + 50}h46`, '#00000022', 5);
      s += `<rect x="${x + 4}" y="${y + 4}" width="59" height="59" fill="none" stroke="#ffffff55" stroke-width="2" stroke-dasharray="7 6"/>`;
    }
  return s;
}

/** The bear, its head at 0,0, lying to the right; 1000 wide. `awake`: the morning of the 11th. */
function bear(id: string, awake: boolean): string {
  const FUR = '#8a5a3a';
  const DARK = '#6e442b';
  const PALE = '#d9b48a';
  const hump = 'M150 176C120 60 170-60 300-120 440-176 640-150 720-30 760 40 760 130 744 176Z';
  const eyes = awake
    ? e(-52, -4, 11, 13, INK) + e(40, -4, 11, 13, INK) + e(-48, -9, 4, 4, '#ffffff') + e(44, -9, 4, 4, '#ffffff') + l('M-72-34q16-12 32-4M26-38q18-6 32 6', DARK, 6)
    : l('M-74-2q20 18 42 2M22-2q20 18 42 2', INK, 7);
  return (
    // Leaves it lies on, and the pillow.
    p('M-260 214Q-200 150-80 168 200 130 520 158 760 140 840 214Z', '#4f3a26') +
    [[-196, 190, -20], [-120, 178, 14], [210, 190, 8], [330, 176, -16], [470, 196, 10], [610, 182, -8], [742, 190, 22], [800, 202, -12], [-226, 206, 30]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${p('M-26 0Q0-20 28 0 0 16-26 0Z', '#a8692f') + l('M-22 0H24', '#7d4a1e', 2.5)}</g>`).join('') +
    p('M-206 74Q-214 52-186 58 0 36 150 60 172 58 166 82 178 130 164 158 168 180 144 172-20 188-184 172-210 178-204 152-216 110-206 74Z', '#eef0f2') + p('M-204 152Q-216 110-206 74-196 120-184 140-60 160 160 140L164 158Q168 180 144 172-20 188-184 172-210 178-204 152Z', '#c9d2dc') + l('M-150 66q-8 50 2 100M-96 60q-8 54 2 112M108 60q10 50 0 110', '#d8432f55', 7) +
    // The body under the quilt.
    `<g class="km-breath">${p(hump, FUR)}<clipPath id="q-${id}"><path d="${hump}"/></clipPath><g clip-path="url(#q-${id})"><g transform="rotate(-7 440 20)">${quilt()}</g>${p('M150 176C120 60 170-60 300-120 220-40 214 80 236 176Z', '#ffffff1c')}${p('M744 176C760 130 760 40 720-30 700 60 560 140 330 150L320 180Z', '#1a10143d')}</g>${l('M150 176C120 60 170-60 300-120 440-176 640-150 720-30 760 40 760 130 744 176', '#00000026', 6)}</g>` +
    // One foot is out.
    `<g>${p('M728 176Q712 118 762 104 822 98 830 142 832 172 812 176Z', FUR)}${e(790, 144, 24, 22, PALE)}${e(766, 116, 8, 8, PALE)}${e(786, 109, 8, 8, PALE)}${e(806, 113, 8, 8, PALE)}</g>` +
    // Head on the pillow.
    `<g class="km-head"${awake ? ' transform="translate(6 -46)"' : ''}>${awake ? p('M-70 60Q-90 190-40 216H170Q230 120 120 40Z', FUR) : ''}${e(-98, -62, 38, 38, DARK)}${e(-98, -60, 21, 21, PALE)}${e(92, -76, 38, 38, DARK)}${e(92, -74, 21, 21, PALE)}` +
    p('M-150 24C-156-60-86-108-4-110 86-112 146-60 144 18 142 92 78 122-6 122-92 122-146 96-150 24Z', FUR) + p('M-150 24C-156-60-86-108-4-110-90-84-122-30-116 34-112 78-90 104-66 114-120 104-148 72-150 24Z', '#a87550') +
    e(-8, 52, 62, 46, PALE) + p('M-38 28Q-8 14 22 28 20 48-8 52-36 48-38 28Z', INK) + e(-18, 30, 9, 4, '#7a6a66') + l(awake ? 'M-8 52v14M-34 72q26 16 52 0' : 'M-8 52v12M-30 66q10 12 22 0 12 12 22 0', INK, 6) +
    e(-98, 42, 20, 12, '#d9775a66') + e(86, 42, 20, 12, '#d9775a66') + eyes + '</g>' +
    // A paw beside the cheek.
    `<g>${p('M96 168Q84 112 134 104 196 98 204 148 206 172 188 176H112Q100 176 96 168Z', '#96643f')}${l('M124 172v-16M148 174v-18M172 174v-16', DARK, 5)}</g>`
  );
}

export type RoomShape = 'tall' | 'wide';
export const ROOM = { tall: { w: 700, h: 1000 }, wide: { w: 1440, h: 820 } } as const;
/** Where the things stand: the first ones nearest to the pillow. x, foot, size. */
export const PLACES: Readonly<Record<RoomShape, readonly (readonly [number, number, number])[]>> = {
  tall: [[230, 956, 1.15], [350, 968, 1.15], [110, 964, 1.15], [470, 956, 1.15], [290, 900, 0.95], [410, 896, 0.95], [170, 898, 0.95], [60, 900, 0.95], [520, 892, 0.95], [585, 966, 1.1], [622, 896, 0.95], [664, 962, 1]],
  wide: [[420, 768, 1.25], [270, 776, 1.25], [570, 780, 1.25], [120, 768, 1.25], [720, 776, 1.25], [870, 768, 1.25], [1020, 778, 1.25], [1170, 768, 1.25], [1312, 778, 1.25], [345, 690, 0.95], [195, 688, 0.95], [66, 690, 0.95]],
};

const flake = (x: number, y: number, s: number, d: number) => `<circle class="km-flake" style="--d:${d}s" cx="${x}" cy="${y}" r="${s}" fill="#ffffff"/>`;
/** The hollow and the bear. The sky in the opening is `--km-sky`, set for the hour. */
export function room(shape: RoomShape, awake: boolean): string {
  const { w, h } = ROOM[shape];
  const tall = shape === 'tall';
  const [ox, oy, k] = tall ? [40, 40, 0.8] : [70, 70, 1];
  // The opening, with the hill outside.
  const hole = 'M10 150C0 60 70 0 170 4 280 6 350 70 344 160 340 240 270 290 170 286 70 284 18 236 10 150Z';
  const roots = tall
    ? 'M640-10q-30 90-10 170t-22 120M560-10q10 60-14 110M690 60q-24 60-10 120M420-10q8 40-8 70'
    : 'M1340-10q-40 90-14 190t-26 130M1220-10q14 70-16 130M1420 80q-34 70-14 150M640-10q10 50-10 84M900-10q-12 40 6 74M1060-10q12 60-10 110';
  const floor = tall ? 'M-10 850Q160 820 360 834T710 822V1010H-10Z' : 'M-10 640Q300 596 720 618T1450 600V830H-10Z';
  const front = tall ? 'M-10 900Q200 878 420 890T710 882V1010H-10Z' : 'M-10 716Q360 688 760 700T1450 690V830H-10Z';
  const stones = tall ? [[668, 846, 30]] : [[40, 666, 40], [1398, 660, 46], [1330, 676, 24]];
  return (
    r(0, 0, w, h, '#2b1e1c') + p(tall ? 'M-10 200Q80 60 350 56T710 190V820H-10Z' : 'M-10 210Q240 40 720 44T1450 200V650H-10Z', '#3a2925') + p(tall ? 'M20 330Q120 150 360 150T690 320V800H20Z' : 'M120 320Q320 140 760 140T1360 330V640H120Z', '#48342d') +
    l(roots, '#5d4434', 9) +
    `<g transform="translate(${ox} ${oy}) scale(${k})"><clipPath id="hole-${shape}"><path d="${hole}"/></clipPath><g clip-path="url(#hole-${shape})"><rect width="360" height="300" style="fill:var(--km-sky)"/><circle cx="252" cy="80" r="24" style="fill:var(--km-orb)"/>` +
    p('M0 210L70 130 120 170 190 96 280 190 360 150V300H0Z', '#ffffff30') + p('M0 236Q100 190 200 226T360 214V300H0Z', '#e9eff6') + l('M284 214V150M284 176l-18-18M284 188l20-22', '#4b3a33', 7) + p('M58 216l22-52 22 52ZM64 192l16-44 16 44Z', '#3f5f55') +
    [[40, 40, 4, 0], [96, 70, 3, 1.6], [150, 30, 4, 3], [204, 90, 3, 0.8], [236, 24, 4, 2.4], [300, 60, 3, 4], [326, 20, 4, 1.2], [70, 110, 3, 3.4]].map(([x, y, s, d]) => flake(x!, y!, s!, d!)).join('') +
    `</g><path d="${hole}" fill="none" stroke="#1f1513" stroke-width="16"/>${p('M22 214Q60 180 120 240 170 262 230 236 300 196 336 214 322 276 170 290 50 286 22 214Z', '#f4f7fb')}</g>` +
    // What comes in through it lies on the floor.
    p(floor, '#5a4133') + p(tall ? 'M120 850L330 840 560 900 250 910Z' : 'M250 630L520 612 820 700 420 716Z', 'var(--km-beam)') +
    stones.map(([x, y, s]) => e(x!, y!, s! * 1.3, s!, '#6f5a50') + e(x! - s! * 0.3, y! - s! * 0.35, s! * 0.7, s! * 0.4, '#8a7468')).join('') +
    `<g transform="${tall ? 'translate(184 700) scale(.76)' : 'translate(610 452) scale(.96)'}">${bear(shape, awake)}</g>` +
    p(front, '#6b4d3a') + l(tall ? 'M60 984h36M250 992h26M600 984h44M470 902h30M130 906h22' : 'M60 806h40M400 800h30M690 806h44M1000 730h30M1180 806h36M1330 740h30', '#83614a', 6)
  );
}
