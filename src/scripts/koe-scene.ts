/**
 * 「声に出すと何秒？」の絵: 話す人の側から見た、聞く人たち。ブラウザにさわらず、SVG の中身を文字列で返す。
 * だれが何をしているかは src/lib/koe-hall.ts。ここは、見えるとおりに描くだけ。
 */
import { CAST, fillerPose, foamLeft, posesAt, type Place, type Pose } from '../lib/koe-hall';

export interface View {
  w: number;
  h: number;
  /** 人が立つところ（上は、いちばんうしろの人の頭の上）。 */
  fit: { x: number; y: number; w: number; h: number };
  place: Place;
  t: number;
  /** 読み終わって、みんながこたえている。 */
  cheer?: boolean;
  /** 原稿に「乾杯」がある。なければ、宴会場でも、終わりは拍手。 */
  toast?: boolean;
  /** 係の人が出す紙。 */
  board?: { text: string; over: boolean };
}

const n = (v: number) => String(Math.round(v * 10) / 10);
const path = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const line = (d: string, color: string, width: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"/>`;
const box = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${r ? ` rx="${r}"` : ''}/>`;

const mix = (a: string, b: string, k: number) => {
  const [p, q] = [a, b].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  return `#${p!.map((v, i) => Math.round(v + (q![i]! - v) * k).toString(16).padStart(2, '0')).join('')}`;
};

type Hair = 'short' | 'side' | 'bob' | 'long' | 'bun' | 'bald' | 'curly' | 'kid' | 'cap';
interface Look {
  skin: string;
  hair: Hair;
  tone: string;
  wear: string;
  /** 中に着ているもの。 */
  shirt: string;
  glasses?: boolean;
  beard?: boolean;
  old?: boolean;
  kid?: boolean;
  kimono?: boolean;
}
const SKIN = ['#f2c9a4', '#e9b88f', '#dba47a', '#f6d5b5', '#c98f63'];
const WHO: Record<string, Look> = {
  f1: { skin: SKIN[1]!, hair: 'side', tone: '#6d6660', wear: '#2b3345', shirt: '#f4f1ea', beard: true, old: true },
  f2: { skin: SKIN[3]!, hair: 'kid', tone: '#2a211f', wear: '#31548a', shirt: '#f4f1ea', kid: true },
  f3: { skin: SKIN[0]!, hair: 'bun', tone: '#8b8480', wear: '#5e4378', shirt: '#f1e6d6', old: true, kimono: true },
  m1: { skin: SKIN[2]!, hair: 'short', tone: '#221c1c', wear: '#3b3f49', shirt: '#dfe7ef', glasses: true },
  m2: { skin: SKIN[3]!, hair: 'long', tone: '#4a2f22', wear: '#a5454a', shirt: '#f7ece2' },
  m3: { skin: SKIN[0]!, hair: 'bald', tone: '#7a716a', wear: '#30454a', shirt: '#f4f1ea', old: true },
  m4: { skin: SKIN[4]!, hair: 'curly', tone: '#211a18', wear: '#c08a3a', shirt: '#fbf4e6' },
  b1: { skin: SKIN[0]!, hair: 'bob', tone: '#231c1f', wear: '#3d6b5c', shirt: '#f7ece2' },
  b2: { skin: SKIN[1]!, hair: 'short', tone: '#3a2a22', wear: '#363a46', shirt: '#f4f1ea' },
  b3: { skin: SKIN[3]!, hair: 'long', tone: '#1f1a1c', wear: '#7a8cab', shirt: '#f7ece2', glasses: true },
  b4: { skin: SKIN[2]!, hair: 'side', tone: '#2a2321', wear: '#4c3b36', shirt: '#dfe7ef' },
  b5: { skin: SKIN[0]!, hair: 'bun', tone: '#55382a', wear: '#8a4b66', shirt: '#f7ece2' },
};
/** 店の前と職場では、着ているものだけかわる。 */
const COATS = ['#8a5a3c', '#c9493f', '#6b7f8f', '#39506b', '#d9a441', '#566b52', '#7b5568', '#b8b0a2', '#2f3b4c', '#a5673f', '#4f7a80', '#c77a6a'];
const SHIRTS = ['#e8edf2', '#7f9dbd', '#d7c3a5', '#5d7186', '#f0ede5', '#93ab94', '#c8838a', '#40526b', '#e2d9c7', '#6d8f9a', '#b9a7c4', '#cfd8df'];
const IDS = Object.keys(WHO);
const fillers = (i: number): Look => {
  const like = WHO[IDS[3 + ((i * 5) % 9)]!]!;
  return { ...like, skin: SKIN[(i * 3) % 5]!, wear: COATS[(i * 7 + 2) % 12]!, tone: ['#2a2321', '#4a2f22', '#7a716a', '#1f1a1c'][(i * 3) % 4]!, glasses: i % 4 === 1 };
};

const wideOf = (look: Look) => (look.kid ? 58 : 82);

/** 1人。(0,0) があごの下、頭の高さが約100。肩から下は 230 まで。 */
function person(look: Look, pose: Pose, place: Place, t: number, cheer: boolean, haze: (c: string) => string, seed: number, toast: boolean, only?: 'arm'): string {
  const c = haze;
  const skin = c(look.skin);
  const dark = c(mix(look.skin, '#8a4630', 0.32));
  const ink = c('#2a1f1f');
  const hair = c(look.tone);
  const hairLit = c(mix(look.tone, '#ffffff', 0.16));
  const wear = c(look.wear);
  const deep = c(mix(look.wear, '#101018', 0.35));
  const down = !cheer && ['down', 'phone', 'watch', 'bread'].includes(pose);
  const asleep = !cheer && pose === 'sleep';
  const tilt = asleep ? 13 : pose === 'aside' && !cheer ? 5 : 0;
  let body = '';
  if (only) {
    const s = seed % 2 ? 1 : -1;
    const [x, y] = [s * (wideOf(look) - 4), -128];
    return line(`M${s * (wideOf(look) - 14)} 80Q${s * (wideOf(look) + 8)} 0 ${x} ${y + 10}`, deep, 26) + oval(x, y, 12, 11, skin) + glass(x, y, look.kid ? 'juice' : 'beer', look.kid && t >= 24 ? 0 : 1, t, c);
  }

  // 肩と服
  const wide = wideOf(look);
  body += path(`M${-wide} 520V62Q${-wide} 24 ${-wide * 0.55} 16L-18 4H18L${wide * 0.55} 16Q${wide} 24 ${wide} 62V520z`, wear);
  body += path(`M${wide} 520V62Q${wide} 24 ${wide * 0.55} 16L${wide * 0.3} 10Q${wide * 0.62} 60 ${wide * 0.5} 520z`, deep, ' opacity=".55"');
  body += path('M-17 -14H17V8Q0 24 -17 8z', dark);
  if (place === 'mise') {
    const scarf = c(COATS[(seed * 5 + 1) % 12]!);
    body += path('M-32 2Q0 26 32 2L37 24Q0 48 -37 24z', scarf) + path('M10 30L30 26 34 92 12 94z', scarf) + line('M0 60V520', deep, 3);
  } else if (look.kimono && place === 'enkai') {
    body += path('M-20 2L6 78 22 2 34 10 8 116 -34 12z', c(look.shirt)) + path('M-34 12L8 116 -82 200V80z', wear) + line('M-34 12L8 116', c('#c9a94e'), 4) + box(-60, 128, 120, 60, c('#c9a94e'));
  } else if (place === 'enkai' && look.hair !== 'long' && look.hair !== 'bob' && look.hair !== 'bun' && look.hair !== 'curly') {
    body += path('M-22 4L0 96 22 4 12 0 0 14 -12 0z', c(look.shirt));
    body += look.kid ? path('M-14 16L0 24 14 16V34L0 26 -14 34z', c('#c0392f')) : path('M-6 16H6L10 82 0 96 -10 82z', c(look.old ? '#efeae0' : '#9b3c3c')) + (look.old ? line('M-7 40H7M-8 56H8', c('#c9c2b4'), 2) : '');
    body += path('M-26 6L-44 34 -30 44 -34 56 0 110 -20 60z', deep) + path('M26 6L44 34 30 44 34 56 0 110 20 60z', deep);
  } else if (place === 'enkai') {
    body += path('M-28 8Q0 52 28 8L17 2Q0 20 -17 2z', skin);
    for (let i = -3; i <= 3; i++) body += oval(i * 8, 34 - Math.abs(i) * 6.2, 4, 4, c('#fbf4e6'));
  } else {
    body += path('M-19 4L0 26 19 4 26 12 6 38 0 28 -6 38 -26 12z', c('#fbfaf6'));
    body += line('M-22 14L0 96 22 14', c('#2f6fb0'), 4) + box(-15, 94, 30, 40, c('#ffffff'), 4) + box(-9, 101, 12, 14, c('#c5ccd4')) + line('M-9 123H9', c('#9aa3ad'), 3);
  }

  // 頭
  let head = '';
  const back = { long: 'M-46 -58Q-52 30 -40 46H40Q52 30 46 -58z', bob: 'M-47 -60Q-54 -6 -44 6H44Q54 -6 47 -60z', bun: '' }[look.hair as 'long'] ?? '';
  if (look.hair === 'bun') head += oval(0, -112, 20, 16, hair);
  if (look.hair === 'curly') head += [[-40, -66], [-46, -42], [40, -66], [46, -42], [-24, -92], [0, -99], [24, -92]].map(([x, y]) => oval(x!, y!, 19, 19, hair)).join('');
  if (back) head += path(back, hair);
  head += oval(-38, -44, 7, 11, dark) + oval(38, -44, 7, 11, dark);
  const chin = look.kid ? 34 : 30;
  head += path(`M-37 -62Q-37 -98 0 -98Q37 -98 37 -62Q38 -24 ${chin - 8} -8Q0 8 ${8 - chin} -8Q-38 -24 -37 -62z`, skin);
  head += path(`M37 -62Q38 -24 ${chin - 8} -8Q0 8 -8 0Q26 -14 24 -60Q24 -86 6 -98Q37 -96 37 -62z`, dark, ' opacity=".38"');

  // 顔。下を見ているときは、顔の中みぜんぶが下がる。
  const dy = down ? 9 : pose === 'yawn' && !cheer ? -5 : 0;
  const dx = pose === 'aside' && !cheer ? (seed % 2 ? 7 : -7) : 0;
  let face = '';
  const brow = c(mix(look.tone, '#2a1f1f', 0.3));
  const high = pose === 'yawn' && !cheer ? -4 : cheer ? -3 : 0;
  face += line(`M-23 ${-59 + high}Q-15 ${-63 + high} -8 ${-59 + high}M8 ${-59 + high}Q15 ${-63 + high} 23 ${-59 + high}`, brow, look.kid ? 2.6 : 3.8);
  const shut = asleep || (pose === 'yawn' && !cheer);
  if (cheer || pose === 'smile') face += line('M-22 -44Q-15 -52 -9 -44M9 -44Q15 -52 22 -44', ink, 3.6);
  else if (shut || pose === 'sip') face += line('M-22 -47Q-15 -41 -9 -47M9 -47Q15 -41 22 -47', ink, 3.4);
  else if (down) face += line('M-23 -46Q-15 -41 -8 -46M8 -46Q15 -41 23 -46', ink, 3.8) + line('M-17 -41V-39M17 -41V-39', ink, 2.6);
  else {
    const r = look.kid ? 5.4 : 4.6;
    face += oval(-15, -47, 7.5, 5.6, c('#fffdf8')) + oval(15, -47, 7.5, 5.6, c('#fffdf8'));
    face += oval(-15 + dx * 0.5, -47, r, r + 0.5, ink) + oval(15 + dx * 0.5, -47, r, r + 0.5, ink) + line('M-23 -50Q-15 -55 -7 -50M7 -50Q15 -55 23 -50', ink, 2.6);
  }
  if (look.glasses) face += `<g fill="none" stroke="${ink}" stroke-width="3"><rect x="-27" y="-57" width="23" height="19" rx="7"/><rect x="4" y="-57" width="23" height="19" rx="7"/><path d="M-4 -49H4"/></g>`;
  face += line('M-1 -42Q5 -31 -3 -30', dark, 3);
  if (look.old) face += line('M-22 -33Q-25 -25 -21 -19M22 -33Q25 -25 21 -19', dark, 2.4);
  if (look.beard) face += path('M-19 -21Q0 -33 19 -21Q10 -16 0 -19Q-10 -16 -19 -21z', c(mix(look.tone, '#ffffff', 0.2)));
  if (look.kid || cheer) face += `<g opacity=".5">${oval(-24, -31, 7, 4.5, c('#e98a70')) + oval(24, -31, 7, 4.5, c('#e98a70'))}</g>`;
  if (cheer) face += path('M-13 -20Q0 -16 13 -20Q9 -3 0 -3Q-9 -3 -13 -20z', c('#7a2a26')) + path('M-11 -18Q0 -14 11 -18L9 -14Q0 -11 -9 -14z', c('#fffdf8'));
  else if (pose === 'yawn') face += oval(0, -13, 8, 11, c('#6e2622'));
  else if (pose === 'cold') face += oval(0, -15, 5, 4.5, c('#7a2a26'));
  else if (pose === 'smile' || pose === 'empty') face += line('M-11 -19Q0 -9 11 -19', ink, 3.2);
  else if (pose === 'look' || pose === 'bread') face += line('M-8 -17Q0 -13 8 -17', ink, 3);
  else face += line('M-7 -15H7', ink, 3);
  head += `<g transform="translate(${n(dx)} ${dy})">${face}</g>`;

  // 髪
  const top = down ? 7 : 0;
  const cut: Record<Hair, string> = {
    short: `M-41 -50Q-46 -106 0 -108Q46 -106 41 -50L36 -66Q30 ${-80 + top} 8 ${-78 + top}Q-22 ${-74 + top} -35 -66z`,
    side: `M-41 -46Q-48 -106 0 -107Q46 -106 41 -46L36 -66Q26 ${-86 + top} -14 ${-88 + top}Q-28 -76 -36 -64z`,
    bob: `M-46 -30Q-52 -108 0 -109Q52 -108 46 -30L37 -34Q38 -66 30 ${-72 + top}Q0 ${-62 + top} -30 ${-72 + top}Q-38 -66 -37 -34z`,
    long: `M-45 -10Q-52 -108 0 -109Q52 -108 45 -10L36 -30Q38 -72 6 ${-92 + top}Q-32 -80 -36 -30z`,
    bun: `M-41 -50Q-46 -106 0 -106Q46 -106 41 -50Q36 ${-84 + top} 0 ${-88 + top}Q-36 ${-84 + top} -41 -50z`,
    bald: 'M-41 -42Q-46 -70 -36 -76L-35 -54zM41 -42Q46 -70 36 -76L35 -54z',
    curly: `M-40 -56Q-40 -104 0 -104Q40 -104 40 -56Q34 ${-78 + top} 14 ${-76 + top}Q0 ${-86 + top} -14 ${-76 + top}Q-32 ${-80 + top} -40 -56z`,
    kid: `M-42 -46Q-48 -108 0 -110Q48 -108 42 -46L34 -62 22 ${-70 + top} 12 ${-62 + top} 0 ${-70 + top} -12 ${-62 + top} -24 ${-70 + top} -34 -60z`,
    cap: '',
  };
  head += path(cut[look.hair], hair);
  if (look.hair === 'bald') head += line('M-16 -90Q-6 -95 6 -92', c('#fff3e2'), 4);
  else head += line('M-24 -93Q-12 -102 2 -102', hairLit, 5);
  body += `<g transform="rotate(${tilt} 0 0)">${head}</g>`;

  // 手と、持っているもの
  const sleeve = place === 'mise' ? 30 : 26;
  const hand = (x: number, y: number) => oval(x, y, 12, 11, skin) + line(`M${x - 5} ${y - 3}H${x + 7}M${x - 5} ${y + 3}H${x + 6}`, dark, 1.6);
  const s = seed % 2 ? 1 : -1;
  const arm = (x: number, y: number, bend = 0) => line(`M${s * (wide - 12)} 92Q${s * (wide + 12 + bend)} ${(92 + y) / 2 + 26} ${x} ${y + 10}`, deep, sleeve) + hand(x, y);
  if (place === 'enkai' && !(cheer && !only && !toast)) {
    const up = pose === 'low' || pose === 'sleep' ? 118 : pose === 'sip' ? 6 : pose === 'empty' ? 44 : pose === 'two' ? 48 : pose === 'watch' ? 100 : 30 + (seed % 3) * 7;
    const gx = pose === 'sip' ? s * 22 : s * (wide - 10);
    if (pose === 'two' && !cheer) body += line(`M${-s * (wide - 14)} 96Q${-s * 20} 150 ${s * (wide - 26)} 116`, deep, sleeve) + hand(s * (wide - 26), 114);
    if (!cheer) body += arm(gx, up) + glass(gx, up, look.kid ? 'juice' : 'beer', pose === 'empty' ? 0 : pose === 'sip' ? 0.6 : 1, t, c);
    if (pose === 'watch' && !cheer) body += line(`M${-s * (wide - 12)} 100Q${-s * 70} 150 0 74`, deep, sleeve) + hand(-s * 2, 70) + box(-10, 78, 20, 14, c('#d9b64a'), 5);
  } else if (cheer) body += line(`M${-wide + 12} 100Q-72 140 -14 64M${wide - 12} 100Q72 140 14 64`, deep, sleeve) + oval(-8, 56, 11, 17, skin) + oval(8, 56, 11, 17, dark) + line('M-30 34L-40 24M30 34L40 24M0 26V12', c('#ffffff'), 4);
  else if (pose === 'watch') body += line(`M${-s * (wide - 12)} 100Q${-s * 70} 150 0 84`, deep, sleeve) + hand(-s * 2, 78) + box(-11, 88, 22, 15, c('#22262e'), 5);
  else if (pose === 'phone') body += arm(0, 104, -10) + box(-15, 62, 30, 46, c('#1d2129'), 6) + box(-11, 67, 22, 35, c('#cfe6f5'), 3) + hand(4, 108);
  else if (pose === 'mug') body += arm(4, 6, -8) + box(-16, -18, 34, 30, c('#e9e2d2'), 6) + line('M18 -10Q30 -4 18 6', c('#e9e2d2'), 5) + hand(6, 8);
  else if (pose === 'yawn') body += arm(4, 6, -6);
  else if (pose === 'cold') body += line(`M${-wide + 12} 100Q-60 120 -14 36M${wide - 12} 100Q60 120 14 36`, deep, sleeve) + oval(-9, 28, 12, 15, c('#8a5a3c')) + oval(9, 28, 12, 15, c('#75492f'));
  if (place === 'mise' && (pose === 'cold' || Math.floor(t / 3 + seed) % 4 === 0) && !cheer) body += `<g opacity=".55">${oval(20, 2, 14, 8, '#ffffff') + oval(36, -8, 18, 11, '#ffffff')}</g>`;
  if (asleep) body += `<g fill="${c('#ffffff')}" font-family="var(--display)" font-weight="800"><text x="50" y="-88" font-size="28">Z</text><text x="70" y="-112" font-size="20">Z</text></g>`;
  return body;
}

/** グラス。泡の高さは、本当に t 秒ぶん減らす。 */
function glass(x: number, y: number, kind: 'beer' | 'juice', full: number, t: number, c: (v: string) => string): string {
  const [hh, ww] = [74, 21];
  const bottom = y + 24;
  const top = bottom - hh;
  const drink = kind === 'beer' ? 41 * full : 50 * full;
  const foam = kind === 'beer' && full > 0 ? Math.max(1.5, 25 * full * foamLeft(t)) : 0;
  let g = box(x - ww, top, ww * 2, hh, 'rgb(255 255 255 / 0.32)', 5);
  if (drink) g += box(x - ww + 3, bottom - 4 - drink, ww * 2 - 6, drink, c(kind === 'beer' ? '#eda41b' : '#f0762a'), 3) + box(x - ww + 6, bottom - 4 - drink, 6, drink - 4, 'rgb(255 240 180 / 0.6)', 3);
  if (foam) g += box(x - ww + 2, bottom - 4 - drink - foam, ww * 2 - 4, foam + 1, c('#fffaf0'), Math.min(7, foam / 2));
  g += line(`M${n(x - ww)} ${n(top)}V${n(bottom - 5)}M${n(x + ww)} ${n(top)}V${n(bottom - 5)}`, 'rgb(255 255 255 / 0.8)', 2);
  return g + line(`M${n(x - ww + 1)} ${n(bottom - 14)}H${n(x + ww - 4)}M${n(x - ww + 1)} ${n(bottom - 24)}H${n(x + ww - 5)}`, c('#e6b189'), 9);
}

const AIR: Record<Place, { wall: string; low: string; floor: string }> = {
  enkai: { wall: '#7d2430', low: '#5c1722', floor: '#3b1220' },
  shokuba: { wall: '#c3d0d3', low: '#9fb0b6', floor: '#7c8b92' },
  mise: { wall: '#bfd9e6', low: '#e3e9ea', floor: '#d5dde2' },
};

function room(v: View): string {
  const { w, h, fit, place } = v;
  const a = AIR[place];
  const ground = fit.y + fit.h * 0.5;
  let g = box(0, 0, w, h, a.wall);
  if (place === 'enkai') {
    // ひだのあるカーテンと、天井の明かり
    const step = Math.max(26, w / 34);
    for (let x = -step / 2; x < w; x += step) g += path(`M${n(x)} 0H${n(x + step * 0.45)}Q${n(x + step * 0.6)} ${n(ground / 2)} ${n(x + step * 0.4)} ${n(ground)}H${n(x)}z`, a.low, ' opacity=".5"');
    g += box(0, 0, w, h, 'url(#koe-lamp)');
    g += box(0, ground - 6, w, h, a.floor);
  } else if (place === 'shokuba') {
    const pane = Math.max(110, w / 9);
    for (let x = 12; x < w; x += pane) g += box(x, -20, pane - 14, ground * 0.92, '#dfeaf0') + line(`M${n(x + 14)} ${n(ground * 0.72)}L${n(x + pane * 0.6)} ${n(ground * 0.2)}`, '#f3f9fc', 10) + box(x + pane * 0.12, ground * 0.62, pane * 0.24, ground * 0.3, '#b6c8d3') + box(x + pane * 0.4, ground * 0.5, pane * 0.2, ground * 0.42, '#c3d3dc');
    g += box(0, ground - 10, w, h, a.floor) + box(0, ground - 26, w, 18, '#8d9ca3');
  } else {
    // 朝の通りの、向かいの家なみ
    const wide = Math.max(96, w / 10);
    for (let x = -30, i = 0; x < w; x += wide, i++) {
      const top = ground * (0.52 + ((i * 7) % 5) * 0.05);
      const tone = ['#d8c4a6', '#b9c2c0', '#cdb0a0', '#c5cbb8'][i % 4]!;
      g += path(`M${n(x - 8)} ${n(top)}L${n(x + wide / 2)} ${n(top - 34)}L${n(x + wide + 8)} ${n(top)}z`, '#f4f7f8') + box(x, top, wide - 3, ground - top + 8, tone) + box(x + wide * 0.16, top + 16, wide * 0.24, 24, '#f6e3a6') + box(x + wide * 0.56, top + 16, wide * 0.24, 24, '#8ea6b5');
    }
    g += box(0, ground, w, h, a.floor) + line(`M0 ${n(ground + 8)}H${n(w)}`, '#f7fafb', 12);
  }
  return g;
}

/** 係の人が、うしろで紙を上げている。紙は、本物のテレビの「カンペ」の大きさ。 */
function board(v: View, x: number, y: number, k: number): string {
  if (!v.board) return '';
  const size = Math.max(17, 30 * k * 1.4);
  const wide = v.board.text.length * size * 1.02 + 24;
  const left = Math.min(Math.max(x - wide / 2, 8), v.w - wide - 8);
  const high = size * 2;
  const cx = left + wide / 2;
  return (
    line(`M${n(cx - wide * 0.3)} ${n(y + high + 50 * k)}V${n(y + high - 4)}M${n(cx + wide * 0.3)} ${n(y + high + 50 * k)}V${n(y + high - 4)}`, '#20242c', 22 * k) +
    box(left, y, wide, high, v.board.over ? '#c4271c' : '#ffffff', 5) +
    `<text x="${n(cx)}" y="${n(y + high / 2)}" text-anchor="middle" dominant-baseline="central" fill="${v.board.over ? '#ffffff' : '#14181f'}" font-family="var(--display)" font-weight="800" font-size="${n(size)}">${v.board.text}</text>` +
    oval(cx - wide * 0.3, y + high, 11 * k + 2, 9 * k + 2, SKIN[1]!) + oval(cx + wide * 0.3, y + high, 11 * k + 2, 9 * k + 2, SKIN[1]!)
  );
}

export function drawHall(v: View): string {
  const { fit, place, t } = v;
  const cheer = !!v.cheer;
  const poses = posesAt(place, t);
  const air = AIR[place];
  let g = `<defs><radialGradient id="koe-lamp" cx=".5" cy=".18" r=".75"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient></defs>${room(v)}`;
  // うしろの列から。y はあごの高さ、k は1人の大きさ。
  const rows = [
    { ids: CAST.b, y: 0.3, k: 0.2, fade: 0.3 },
    { ids: CAST.m, y: 0.52, k: 0.27, fade: 0.13 },
    { ids: CAST.f, y: 0.83, k: 0.37, fade: 0 },
  ];
  const unit = Math.min(fit.h, Math.max(420, fit.w * 0.85)) / 100;
  rows.forEach((row, r) => {
    const k = row.k * unit;
    const y = fit.y + fit.h * row.y;
    const gap = Math.min(fit.w / row.ids.length, 235 * k);
    const mid = fit.x + fit.w / 2 + (r === 1 ? gap * 0.06 : 0);
    const spots: { x: number; id?: string }[] = row.ids.map((id, i) => ({ x: mid + (i - (row.ids.length - 1) / 2) * gap, id }));
    // 広い画面では、同じ間かくで両はしに足す。
    for (let i = 1; i < 20; i++) {
      const off = ((row.ids.length - 1) / 2 + i) * gap;
      if (mid + off - 60 * k > v.w) break;
      spots.push({ x: mid - off }, { x: mid + off });
    }
    // うしろの列のすぐ前。大きな秒数には重ねない
    if (r === 1) g += board(v, fit.x + fit.w * 0.8, fit.y + 4, k);
    const haze = (c: string) => mix(c, air.low, row.fade);
    // 乾杯のときは、上げた腕を先に描く。となりの人の顔をかくさないように。
    for (const only of cheer && v.toast && place === 'enkai' ? (['arm', undefined] as const) : [undefined]) for (const [at, spot] of spots.entries()) {
      const i = spot.id ? IDS.indexOf(spot.id) : 12 + r * 40 + at;
      const base = spot.id ? WHO[spot.id]! : fillers(i);
      const look = place === 'enkai' ? base : { ...base, wear: (place === 'mise' ? COATS : SHIRTS)[(i * 5 + 1) % 12]! };
      const pose = spot.id ? (poses.get(spot.id) ?? 'look') : fillerPose(place, i, t);
      if (pose === 'gone') continue;
      // 子どもは低い。1人ずつ、少しだけ背がちがう。
      const lift = look.kid ? 26 * k : ((i * 37) % 15) * k - 7 * k;
      g += `<g transform="translate(${n(spot.x)} ${n(y + lift)}) scale(${n(k * 100) + 'e-2'})">${person(look, pose, place, t, cheer, haze, i, !!v.toast, only)}</g>`;
    }
  });
  return g;
}

/** 絵が変わる所だけ描きなおすための、しるし。 */
export const hallKey = (v: View): string => `${v.place}|${Math.floor(v.t)}|${v.cheer ? (v.toast ? 2 : 1) : 0}|${v.board?.text ?? ''}|${Math.round(v.w)}|${Math.round(v.h)}|${Math.round(v.fit.y)}|${Math.round(v.fit.h)}`;
