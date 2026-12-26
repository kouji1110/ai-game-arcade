/**
 * The pictures of the 落とし物 (otoshimono.ts), both sides of each, on a sheet of 200×200 that lies on something dark.
 * Daylight colours, the light from the upper left: every thing has a lit and a shaded side and one detail that tells.
 */
const FONT = 'font-family="system-ui,sans-serif" font-weight="800"';
const HAND = 'font-family="system-ui,sans-serif" font-weight="600" font-style="italic"';
const t = (x: number, y: number, size: number, fill: string, words: string, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" ${more || FONT}>${words}</text>`;
const p = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, stroke: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const turn = (deg: number, inner: string) => `<g transform="rotate(${deg} 100 100)">${inner}</g>`;
/** The same thing seen from behind. */
const flip = (inner: string) => `<g transform="translate(200 0) scale(-1 1)">${inner}</g>`;

/* くつ下 */
const SOCK = 'M66 18h62l-2 78q0 12 10 22l26 24q16 16 4 32q-13 17-34 8l-52-24q-22-11-20-36z';
const sock =
  p(SOCK, '#d33a32') +
  p('M108 18h20l-2 78q0 12 10 22l26 24q16 16 4 32q-13 17-34 8l-14-6q22 0 24-16q1-10-10-20l-18-18q-9-9-8-22z', '#a92823') +
  [62, 74, 86, 98].map((y) => line(`M68 ${y}q28 7 57 0`, '#e9675c', 2, 'stroke-dasharray="5 5"')).join('') +
  p('M60 14h74q6 0 6 7v20q0 7-6 7h-74q-6 0-6-7v-20q0-7 6-7z', '#fbf4e6') +
  p('M118 14h16q6 0 6 7v20q0 7-6 7h-16z', '#ded3bd') +
  line('M66 22v18M76 21v20M86 22v18M96 21v20M106 22v18', '#e4dac6', 2.500);
const heel = p('M60 130q-4-14 6-24q14 4 18 18q0 18-13 23q-8-5-11-17z', '#fbf4e6') + p('M140 178q20 4 28-10q7-14-6-28l-6-5q-16 10-16 43z', '#fbf4e6');

/* てるてるぼうず */
const teru =
  p('M100 78q-20 2-26 24l-28 74q12 10 22 1q10 11 22 2q12 10 22 0q12 9 21-2q11 7 21-4l-27-71q-7-22-27-24z', '#f4f1ea') +
  p('M112 80q12 6 15 22l27 71q-10 11-21 4q-5 6-11 6q4-50-10-103z', '#cfcbc2') +
  line('M84 104l-14 66M100 106l-1 68M114 104l10 66', '#dcd8cf', 3) +
  `<circle cx="100" cy="50" r="33" fill="#fbf9f4"/>` + p('M112 19a33 33 0 0 1-4 63q26-24 4-63z', '#d8d4cb');
const teruString = line('M76 82q24 12 48 0', '#4f7fb8', 5) + line('M122 84q14 8 10 22', '#4f7fb8', 4) + line('M126 82l12-12', '#4f7fb8', 4);
const drops = p('M58 128q-8 12 0 17q8-5 0-17zM146 118q-7 11 0 16q7-5 0-16z', '#8fc3e8') + p('M88 186q-6 8 0 12q6-4 0-12z', '#8fc3e8');

/* ポイ */
const poiRim = (paper: string) => `<circle cx="100" cy="76" r="60" fill="${paper}"/>` + `<circle cx="100" cy="76" r="60" fill="none" stroke="#e85f86" stroke-width="10"/>` + `<path d="M51 48A57 57 0 0 1 96 18" fill="none" stroke="#f9b1c6" stroke-width="4" stroke-linecap="round"/>` + p('M91 134h18l5 58q-14 6-28 0z', '#e85f86') + p('M101 134h8l5 58q-6 3-11 3z', '#bf3f66');
/** A goldfish, as a hole. */
const FISH = 'M66 78q14-24 42-17q10 3 15 11q8-14 21-15q-5 11-4 21q1 10 7 19q-15-1-24-13q-6 8-16 10q-27 5-41-16z';

/* 木のかたまり */
const catShape = 'M58 186v-64q-16-20-13-46l-3-42l27 19q31-11 62 0l27-19l-3 42q3 26-13 46v64z';
const fishShape = 'M16 104q38-54 96-42q24 5 39 24l34-32q-8 26-5 48q2 26 9 48l-37-29q-22 28-60 28q-48 0-76-45z';
const grain = (d: string) => line(d, '#a9793f', 2, 'opacity=".55"');

/* 看板の1文字 */
const SO = 'M66 42h66q-30 24-74 52q42-4 78-10q-46 14-46 46q0 34 40 34';

/* 針 */
const hand = p('M100 6l13 26l-6 110h-14l-6-110z', '#97a1b6') + p('M100 6l13 26l-6 110h-7z', '#5d667b') + line('M95 36l3 96', '#dfe5f0', 2.500) + `<circle cx="100" cy="152" r="21" fill="#97a1b6"/><path d="M100 131a21 21 0 0 1 0 42z" fill="#5d667b"/><circle cx="100" cy="152" r="8" fill="#3a4152"/>` + p('M94 172h12l5 22h-22z', '#7b859b');
const snowBit = p('M88 30q12-10 24 0q-2 8-12 6q-9 3-12-6z', '#eef4fa') + p('M80 146q8-16 22-15q-3 9-10 10q-5 9-12 5z', '#eef4fa');

/* 毛糸 */
const ball = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#f2b92f"/>` + `<path d="M${x + r * 0.35} ${y - r * 0.94}a${r} ${r} 0 0 1 -${r * 0.35} ${r * 1.94}q${r * 0.9} -${r * 0.8} ${r * 0.35} -${r * 1.94}z" fill="#c98d17"/>` +
  [-0.55, -0.25, 0.05, 0.35].map((k) => line(`M${x - r * 0.8} ${y + r * k}q${r * 0.7} -${r * 0.55} ${r * 1.45} ${r * 0.1}`, '#fbdc80', 3)).join('') +
  [-0.4, -0.1, 0.2].map((k) => line(`M${x + r * k} ${y + r * 0.86}q${r * 0.55} -${r * 0.5} ${r * 0.4} -${r * 1.1}`, '#d99c1f', 3)).join('');

/* 下足のかぎ */
const key = p('M62 14h76q6 0 6 6v128q0 6-6 6h-10v30h-14v-18h-10v26h-14v-20h-10v12h-14v-30h-4q-6 0-6-6v-128q0-6 6-6z', '#c99a5b') + p('M130 14h8q6 0 6 6v128q0 6-6 6h-10v30h-6v-36q8 0 8-8z', '#9c7039') + line('M70 30q2 50-1 108M84 26q-3 60 2 118M118 26q3 50-2 116', '#b48448', 2) + `<circle cx="100" cy="32" r="7" fill="#22252d"/>`;

/* コースター */
const coaster = `<circle cx="103" cy="105" r="82" fill="#b9a27e"/><circle cx="100" cy="100" r="82" fill="#f5ead2"/><circle cx="100" cy="100" r="73" fill="none" stroke="#c9b48c" stroke-width="2.500" stroke-dasharray="1 7" stroke-linecap="round"/>`;

/* 拍子木 */
const stick = (end: string) => turn(28, p('M76 14h34l12 9v156l-12 9h-34q-4 0-4-4v-166q0-4 4-4z', '#d8a765') + p('M110 14l12 9v156l-12 9z', '#93642d') + line('M82 22v158M94 20q4 80-1 162', '#c08c49', 2) + end);

/* レシート */
const receipt = turn(-5, p('M52 10l8 6l8-6l8 6l8-6l8 6l8-6l8 6l8-6l8 6l8-6l8 6l8-6v176l-8 7l-8-7l-8 7l-8-7l-8 7l-8-7l-8 7l-8-7l-8 7l-8-7l-8 7l-8-7z', '#fbfaf6') + p('M124 13l8-3l8 6l8-6v176l-8 7l-8-7z', '#e4e1d8'));

/* ふせん */
const note = turn(4, p('M28 30h144v112q-6 24-30 30h-114z', '#ffe25a') + p('M172 142q-6 24-30 30q8-14 4-28q14 4 26-2z', '#d9b21c') + p('M28 30h144v18h-144z', '#f3d23c'));

/* おはじき */
const glass = (inside: string) => `<ellipse cx="106" cy="118" rx="76" ry="70" fill="#0c0e13" opacity=".5"/><ellipse cx="100" cy="102" rx="78" ry="74" fill="#bfe6ea"/><ellipse cx="100" cy="102" rx="78" ry="74" fill="none" stroke="#7fbfc9" stroke-width="7"/>${inside}` + `<path d="M44 78q14-32 48-36" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/><circle cx="38" cy="98" r="5" fill="#ffffff"/>`;

/* しっぽ */
const tail = p('M74 38l50 6q-12 28 8 52q18 24-6 50q-14 18-6 46l-46-6q-8-30 8-52q14-20-2-40q-20-26-6-56z', '#f8f5ec') + p('M114 43l10 1q-12 28 8 52q18 24-6 50q-14 18-6 46l-12-2q-6-28 10-48q16-22-2-44q-16-24-2-55z', '#d5d0c2') + line('M60 34L144 48', '#b98b4a', 7) + line('M100 40Q92 20 112 6', '#e9e4d6', 2.500);

/* 五百円玉 */
const coin = `<circle cx="104" cy="106" r="80" fill="#7b6528"/><circle cx="100" cy="100" r="80" fill="#dcbf63"/><circle cx="100" cy="100" r="69" fill="#cfae4e"/><path d="M100 31a69 69 0 0 1 0 138a88 88 0 0 0 0-138z" fill="#b8963a"/><path d="M36 78a69 69 0 0 1 44-44" fill="none" stroke="#fbeeb4" stroke-width="7" stroke-linecap="round"/>`;

/* 磁石 */
const brass = `<circle cx="104" cy="112" r="76" fill="#6d4f1b"/><circle cx="100" cy="106" r="76" fill="#d9a441"/><rect x="88" y="10" width="24" height="24" rx="6" fill="#b9842b"/><circle cx="100" cy="12" r="10" fill="none" stroke="#d9a441" stroke-width="5"/>`;

const TICKS = Array.from({ length: 12 }, (_, i) => `<path d="M100 50v${i % 3 ? 6 : 12}" stroke="#5b6170" stroke-width="3" transform="rotate(${i * 30} 100 106)"/>`).join('');

/* くつ */
const shoe = p('M34 150q-8-52 12-74q6-24 30-22l28 4q10 26 36 34q30 8 34 34q2 18-6 26z', '#d33a32') + p('M140 92q30 8 34 34q2 18-6 26h-34q18-28 6-60z', '#a92823') + p('M46 76q6-24 30-22l28 4q-2 14-14 18q-24 10-44 0z', '#4a1512') + p('M28 146h146q6 0 4 10q-4 14-18 14h-116q-14 0-18-14q-2-10 2-10z', '#fbf4e6') + p('M150 146h24q6 0 4 10q-4 14-18 14h-20q12-8 10-24z', '#d8cfbb') + turn(-14, p('M88 78h46q8 0 8 9v8q0 9-8 9h-46z', '#fbf4e6') + p('M126 78h8q8 0 8 9v8q0 9-8 9h-8z', '#ded3bd')) + line('M54 92q-8 18-6 40', '#e9675c', 5);
const sole = p('M74 20q32-14 50 8q16 22 10 60q-4 26 2 50q4 38-28 46q-34 4-42-30q-4-22 2-46q-22-60 6-88z', '#fbf4e6') + p('M112 20q26 18 22 68q-4 26 2 50q4 38-28 46q-12 1-20-3q34-10 26-50q-8-30 0-56q6-34-2-55z', '#ded3bd') + [44, 60, 76, 92, 108, 132, 148, 162].map((y) => line(`M${y > 120 ? 78 : 76} ${y}q8-6 16 0t16 0 14-2`, '#c9bfa8', 4)).join('');

/* 活字 */
const type = p('M58 58l26-22h62l-20 22z', '#dfe5ee') + p('M126 58l20-22v112l-20 28z', '#6f788c') + p('M58 58h68v118h-68z', '#a2abbd') + line('M64 66v102', '#cfd6e2', 4) + line('M58 146h68', '#7d869a', 5);

/* スプーン */
/** A small knitted sock, its toe to the left. */
const SOCKS = p('M82 44h58v66q0 42-40 42H62q-26 0-26-22t24-24q22-2 22-20z', '#8d2227') + p('M80 40h58v66q0 42-40 42H60q-26 0-26-22t24-24q22-2 22-20z', '#c8323a') + p('M76 34h66v18h-66z', '#f6e7cf') + line('M84 66l9 9 9-9 9 9 9-9 9 9 8-8M84 84l9 9 9-9 9 9 9-9 9 9 8-8', '#f6e7cf', 4) + line('M44 122l8 9 8-9 8 9 8-9 8 9', '#f6e7cf', 4);
/** A pencil sharpened at both ends. */
const PENCIL = p('M44 116h114l28-10-28-16H44z', '#0002') + p('M42 90h116v22H42z', '#e0a21a') + p('M42 105h116v7H42z', '#b97f12') + p('M158 90l30 11-30 11z', '#f0c8a0') + p('M178 97l12 4-12 4z', '#1d2028') + p('M42 90l-24 6v10l24 6z', '#f0c8a0') + p('M26 94l-10 3v8l10 3z', '#1d2028');
const REMOTE = p('M70 34q0-10 10-10h48q10 0 10 10v134q0 10-10 10H80q-10 0-10-10z', '#0002') + p('M66 30q0-10 10-10h48q10 0 10 10v134q0 10-10 10H76q-10 0-10-10z', '#3a4152') + line('M72 32v130', '#5b6376', 4);
const spoon = `<ellipse cx="104" cy="54" rx="31" ry="41" fill="#6f788c"/><ellipse cx="100" cy="50" rx="31" ry="41" fill="#cdd4e0"/>` + p('M94 88h12l5 88q-11 12-22 0z', '#cdd4e0') + p('M101 88h5l5 88q-5 6-10 6z', '#8c95a8');

/* サイコロ */
const die = (a: string, b: string, c: string) => p('M36 74l66-30 62 26-62 34z', '#e9c48d') + p('M36 74l66 30v72l-60-30q-6-3-6-10z', '#cf9f61') + p('M164 70l-62 34v72l56-32q6-3 6-10z', '#a87438') + line('M40 76l62 28M102 104v66M102 104l58-32', '#f3d8ae', 3) + a + b + c;
const pip = (x: number, y: number, r = 6, fill = '#3a2410') => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${fill}"/>`;

/* 回数券 */
const ticket = p('M24 62h152v24q-10 2-10 14t10 14v24h-152v-24q10-2 10-14t-10-14z', '#f3e3bd') + p('M166 62h10v24q-10 2-10 14t10 14v24h-10z', '#d6c294') + p('M24 132h152v6h-152z', '#d6c294');

/** Front and back of each thing, by its id. */
const GLOVE =
  p('M58 176v-70l-22-24q-8-12 4-18 10-4 18 8l10 12v-52q0-12 10-12t10 12v40l2-50q0-12 10-12t10 12l1 50 5-42q2-11 11-10t9 13l-4 46 7-20q4-9 11-6t6 13l-10 54v56z', '#f1ede2') +
  p('M126 78l5-42q12 0 5 23l-4 46 7-20q4-9 11-6t6 13l-10 54v30h-28q18-40 8-98z', '#d0c9b8') +
  p('M56 152h92v26q0 6-6 6h-80q-6 0-6-6z', '#e4ddcd') + line('M70 158v20M84 158v20M98 158v20M112 158v20M126 158v20', '#c4bba6', 3);
const SACK = p('M46 52l10-10 10 9 11-9 11 9 12-9 12 9 11-9 11 9 10-9 10 10v116q0 8-8 8h-92q-8 0-8-8z', '#dcb988') + p('M134 42l10 9 10-9 0 10v116q0 8-8 8h-24q18-60 12-134z', '#bf9862') + line('M60 60v100', '#ecd2a8', 4);
const KEY =
  '<circle cx="64" cy="56" r="26" fill="none" stroke="#a87a10" stroke-width="16"/><circle cx="64" cy="56" r="26" fill="none" stroke="#f0c040" stroke-width="9"/>' +
  line('M84 74l66 78', '#a87a10', 15) + line('M83 72l66 78', '#f0c040', 8) + line('M132 132l16-14M148 150l16-14', '#a87a10', 12) + line('M80 80q14 4 26 14', '#e9e2cf', 3);
/* 切手 */
const STAMP = p('M46 42h108v116h-108z', '#f4ead4') + Array.from({ length: 10 }, (_, i) => `<circle cx="${50 + i * 11}" cy="42" r="3.500" fill="#2a2c33"/><circle cx="${50 + i * 11}" cy="158" r="3.500" fill="#2a2c33"/><circle cx="46" cy="${50 + i * 11}" r="3.500" fill="#2a2c33"/><circle cx="154" cy="${50 + i * 11}" r="3.500" fill="#2a2c33"/>`).join('');

const SIDES: Readonly<Record<string, readonly [string, string]>> = {
  kutsushita: [
    sock + heel,
    flip(sock + heel) + `<g transform="rotate(-4 86 88)">${p('M52 66h70v46h-70z', '#fff7dc')}${t(87, 86, 15, '#2f6fb3', 'ここに', HAND)}${t(87, 105, 15, '#2f6fb3', '入れてね', HAND)}</g>`,
  ],
  teruteru: [
    teru + teruString + drops + `<circle cx="88" cy="48" r="4" fill="#2b2f3a"/><circle cx="112" cy="48" r="4" fill="#2b2f3a"/>` + line('M92 62q8 6 16 0', '#2b2f3a', 3),
    flip(teru + teruString) + drops + t(100, 134, 17, '#5a5f6c', 'あした', HAND) + t(100, 160, 24, '#5a5f6c', '70%', HAND),
  ],
  poi: [
    poiRim('#f3f0ea') + p('M66 78l8-16l16-5l14 3l18 0l9 17l-3 17l-14 13l-20 2l-18-8z', '#22252d') + p('M66 78l-7-6l15-10z', '#cfd9e2') + p('M128 94l12 6l-26 7z', '#cfd9e2') + p('M60 104q-8 12 0 17q8-5 0-17z', '#8fc3e8'),
    flip(poiRim('#dbe6ee')) + `<circle cx="100" cy="76" r="44" fill="#c3d5e2"/>` + p(FISH, '#22252d') + `<circle cx="80" cy="74" r="0"/>`,
  ],
  mokuhen: [
    p(catShape, '#d9a566') + p('M131 53l27-19l-3 42q3 26-13 46v64h-24q22-60 13-133z', '#a87438') + line('M76 88q8-9 16 0M108 88q8-9 16 0', '#5e3c16', 5) + p('M94 100h12l-6 8z', '#5e3c16') + line('M58 104h20M59 114l19-3M122 104h20M122 111l19 3', '#8a5c28', 3) + grain('M62 70q30-10 60 2M58 126q36-8 70 4M62 150q30-6 58 2M62 172q30-6 56 0') + line('M46 38l14 10M154 38l-14 10', '#f0c88f', 3),
    p(fishShape, '#d9a566') + p('M22 112q30 38 78 38q38 0 60-28l37 28q-7-22-9-48l-36 14q-24 20-58 20q-42 0-72-24z', '#a87438') + grain('M34 96q50-30 106 2M44 116q52-14 100 0M60 80q34-12 66 0') + line('M66 78q12 26 0 50', '#a87438', 4),
  ],
  hari: [turn(34, hand + snowBit), turn(-34, hand) + p('M22 118h112v40h-112z', '#fbfaf6') + t(78, 136, 14, '#1d2028', '3分すすめて') + t(78, 152, 13, '#1d2028', '付けること')],
  keito: [
    line('M150 128q34 22 22 44q-16 22-60 12q-52-12-104 8', '#f2b92f', 5) + ball(100, 88, 66),
    line('M66 146q-24 14-48-4', '#f2b92f', 5) + ball(38, 158, 24) + p('M74 40l24-12q14 12 28 0l24 12l34 60l-22 14l-14-22v78h-72v-30q-8-6 0-12v-10q-8-4 0-10v-16z', '#f2b92f') + p('M126 28l24 12l34 60l-22 14l-14-22v78h-20q14-70-10-138z', '#c98d17') + line('M66 146l10-14M76 118l8-6', '#f2b92f', 5) + line('M80 128h60M80 142h62M80 156h62M96 56h44M94 70h48', '#fbdc80', 3, 'stroke-dasharray="6 5"') + p('M98 28q14 22 28 0l-6-3q-8 12-16 0z', '#fbdc80'),
  ],
  geta: [key + t(100, 108, 52, '#4a2c10', '七'), flip(key) + line('M52 60q-14-12-2-24t2-24M158 96q14-12 2-24t2-24M34 120q-12-10-2-20', '#cfe0ea', 5, 'opacity=".8"') + `<circle cx="92" cy="96" r="14" fill="#eef7fb" opacity=".9"/><circle cx="110" cy="112" r="9" fill="#eef7fb" opacity=".9"/><circle cx="112" cy="88" r="6" fill="#eef7fb" opacity=".9"/>`],
  coaster: [
    coaster + `<circle cx="112" cy="110" r="46" fill="none" stroke="#7a4a22" stroke-width="6" opacity=".75"/><path d="M66 114a46 46 0 0 0 22 36" fill="none" stroke="#7a4a22" stroke-width="10" stroke-linecap="round" opacity=".6"/><circle cx="52" cy="70" r="5" fill="#7a4a22" opacity=".7"/>` + t(100, 60, 14, '#5b4a2c', '窓側') + t(104, 118, 30, '#5b4a2c', '12A'),
    coaster + turn(0, `<g transform="translate(100 72) rotate(62) scale(.9)">${p('M0-46q8 8 8 26l44 28v11l-44-13l-3 24l14 11v8l-19-5l-19 5v-8l14-11l-3-24l-44 13v-11l44-28q0-18 8-26z', '#40557c')}</g>`) + t(100, 138, 14, '#5b4a2c', 'もう飛びません') + t(100, 156, 9.5, '#8a7650', 'ベルトはお好みで'),
  ],
  hyoshigi: [stick(line('M78 30q-26 10-34 30M80 30q-6 20-24 34', '#c23b32', 5) + `<circle cx="80" cy="30" r="6" fill="#5e3c16"/>`), flip(stick(p('M72 162v18q0 4 4 4h20q-18-4-24-22z', '#22252d') + p('M122 168v7l-12 9h-10q16-4 22-16z', '#22252d') + p('M82 96q14-8 30 0v34q-16 8-30 0z', '#f0cd97') + line('M86 104h20M86 112h22M86 120h20', '#d8a765', 2) + `<circle cx="80" cy="30" r="6" fill="#5e3c16"/>`))],
  nasu: [
    receipt + turn(-5, t(100, 42, 13, '#4a4f5b', 'スーパー') + line('M62 54h76', '#b9b6ad', 2, 'stroke-dasharray="4 4"') + t(80, 92, 22, '#1d2028', 'なす') + t(124, 92, 13, '#4a4f5b', '1袋') + t(100, 130, 32, '#1d2028', '33本') + line('M62 146h76M62 158h50', '#b9b6ad', 3)),
    flip(receipt) + turn(5, `<circle cx="100" cy="92" r="42" fill="none" stroke="#d33a32" stroke-width="4"/>` + t(100, 104, 34, '#d33a32', '41点', HAND) + line('M70 148q30-8 60 0', '#d33a32', 4)),
  ],
  fusen: [note + turn(4, t(100, 82, 15, '#3b3410', '3時に電話', HAND) + t(100, 110, 13, '#3b3410', '相手は知っている人', HAND) + t(100, 138, 13, '#3b3410', 'わたしは忘れている', HAND)), flip(note) + turn(-4, t(100, 86, 17, '#3b3410', '書いたのは', HAND) + t(100, 118, 20, '#3b3410', 'あなたです', HAND))],
  ohajiki: [
    glass('<path d="M34 118q40-60 72-20t60-22q6 14 5 30q-34 38-66 6t-60 40q-9-14-11-34z" fill="#2f78c4"/><path d="M40 132q34-52 64-18t66-10" fill="none" stroke="#8cc4f2" stroke-width="5"/>'),
    glass('<g transform="rotate(180 100 104)"><path d="M58 112q6-40 44-40t44 40z" fill="#5d7a3c"/><path d="M74 108l10-24h20l12 24M94 84l8-11M116 108l12-18" fill="none" stroke="#3e5626" stroke-width="4"/><path d="M144 108q4-18 18-16q12 4 8 14q-4 8-18 8z" fill="#8da862"/><circle cx="162" cy="100" r="2.500" fill="#1d2028"/><path d="M66 112h16v12h-14zM120 112h16l-2 12h-14z" fill="#8da862"/></g>'),
  ],
  shippo: [tail, flip(tail) + t(100, 84, 27, '#1d2028', 'も') + t(92, 122, 27, '#1d2028', 'へ') + t(97, 158, 27, '#1d2028', 'じ') + line('M88 52l18 4', '#1d2028', 6)],
  gohyakuen: [
    coin + t(100, 118, 54, '#6f5720', '500') + line('M62 136h76', '#6f5720', 3),
    coin + turn(-7, p('M34 62h132v80h-132z', '#fffdf4') + p('M34 142h132l-8 7h-124z', '#c9c4b2') + t(100, 88, 15, '#1d2028', 'お礼なんだから', HAND) + t(100, 110, 15, '#1d2028', 'ぜんぶ', HAND) + t(100, 131, 15, '#1d2028', 'わたすこと', HAND)),
  ],
  jishaku: [
    brass + `<circle cx="100" cy="106" r="60" fill="#f7f4ea"/>` + TICKS + `<g transform="rotate(38 100 106)">${p('M100 60l12 46h-24z', '#d33a32')}${p('M100 152l12-46h-24z', '#3a4152')}</g><circle cx="100" cy="106" r="6" fill="#1d2028"/>` + line('M146 74q12 16 10 36M54 138q-12-14-12-34', '#8b93a5', 4) + p('M156 116l-8-10h15zM42 98l-7 11h15z', '#8b93a5') + p('M64 72q8-16 24-20q-4 12-24 20zM126 148q14-4 20-18q2 14-20 18z', '#ffffff', 'opacity=".9"'),
    flip(brass) + `<circle cx="100" cy="106" r="62" fill="#c48f33"/>` + t(100, 90, 15, '#4a3208', '海図にない') + t(100, 112, 15, '#4a3208', '島で使うこと') + line('M66 128q10-9 20 0t20 0t20 0', '#4a3208', 4),
  ],
  kutsu: [shoe, turn(12, sole)],
  katsuji: [
    turn(-6, type + `<g transform="translate(200 0) scale(-1 1)">${line('M112 74q-2 30-24 46M108 92q8 20 22 28', '#22252d', 9)}</g>`),
    turn(8, flip(type) + line('M84 60q-14-20-6-40', '#5d8a3a', 5) + p('M78 22q-34-14-44 14q26 14 44-14z', '#7cb04c') + p('M78 24q8-26 36-18q-6 26-36 18z', '#5d8a3a') + line('M44 34q18 0 32-10M106 12q-14 4-26 12', '#a9d07e', 2.500)),
  ],
  spoon: [
    turn(32, spoon + line('M82 30q6-12 18-12', '#ffffff', 5) + p('M80 62q8-10 20-4t20-2q0 20-20 26q-16-4-20-20z', '#ffc72e') + p('M82 70q10 8 34-2q-4 14-16 18q-12-4-18-16z', '#8f4a20')),
    turn(-32, spoon + line('M82 34q4-14 14-18', '#ffffff', 5)) + turn(6, p('M44 116h120v46h-120z', '#fbfaf6') + p('M44 162h120l-6 7h-108z', '#c9c4b2') + t(104, 135, 14, '#1d2028', 'だれのでも', HAND) + t(104, 153, 14, '#1d2028', 'ありません', HAND)),
  ],
  saikoro: [
    die(`<ellipse cx="100" cy="73" rx="13" ry="8" fill="#c23b32"/>`, pip(56, 102) + pip(82, 146), pip(118, 116) + pip(134, 122) + pip(150, 124)),
    die([[74, 70], [92, 62], [110, 54], [92, 88], [110, 80], [128, 72]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="#3a2410"/>`).join('') + turn(-20, p('M66 48q-8 0-8 11t8 11h62q8 0 8-11t-8-11z', '#f0cd97') + p('M86 48h22v22h-22z', '#e2b67a') + line('M92 55v8M98 55v8M104 55v8', '#c4934f', 2.500)), pip(68, 126), pip(118, 132) + pip(148, 116) + pip(133, 124)),
  ],
  kaisuuken: [
    turn(-7, ticket + t(100, 86, 13, '#8a5a2c', '回数券 11') + t(96, 113, 24, '#3a2410', '1回') + line('M124 122h34', '#8a5a2c', 2.500) + t(140, 118, 10, '#8a7650', '月　日') + line('M24 62h152', '#b98b4a', 3, 'stroke-dasharray="3 6"')),
    turn(6, flip(ticket) + t(100, 88, 12, '#3a2410', 'つぎの便まで') + t(100, 110, 18, '#c23b32', '4時間10分') + t(100, 128, 10.5, '#3a2410', 'おかけになって')),
  ],
  'kame-kutsu': [
    turn(-8, SOCKS + p('M40 150q-4-20 14-24l4 26z', '#8f6a3c') + line('M44 152q6-14 12-24', '#5d4326', 2.500) + `<circle cx="66" cy="152" r="4" fill="#6b4f3a"/><circle cx="78" cy="156" r="3" fill="#6b4f3a"/>`),
    turn(8, flip(SOCKS) + p('M64 62h56v28h-56z', '#f6e7cf') + t(92, 82, 18, '#1d2028', '春まで', HAND) + line('M67 65h50M67 87h50', '#8d2227', 1.6, 'stroke-dasharray="5 4"') + line('M84 104l10 13M94 101l10 13M104 99l10 13', '#7d1f24', 3.500)),
  ],
  enpitsu: [
    turn(-24, PENCIL + line('M40 101h120', '#f6cf5a', 5)),
    turn(-24, PENCIL + [58, 76, 94, 112, 130].map((x, i) => p(`M${x} 95h12v16h-12z`, i === 1 || i === 4 ? '#2b2118' : '#fbeec0')).join('') + p('M130 95h12v5h-12z', '#d33a32')),
  ],
  rimokon: [
    turn(18, REMOTE + [[84, 52, '#d5482f'], [116, 52, '#8a93a5']].map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="8" fill="${f}"/>`).join('') + [80, 100, 120].flatMap((x) => [78, 98, 118].map((y) => p(`M${x - 7} ${y}h14v11h-14z`, '#dfe3ea'))).join('') + p('M88 140h24v10h-24z', '#ffd21e')) + line('M124 170q34 16 40-12t26-26', '#e9e2cf', 4) + line('M108 162q10 12 26 6', '#e9e2cf', 5),
    turn(-14, flip(REMOTE) + p('M76 108h48v56h-48z', '#262b38') + line('M76 108h48M92 116h16', '#5b6376', 3) + line('M80 108q-8-10-16-10M88 108q-2-12-10-18M118 108q8-8 16-6M110 108q2-10 10-14', '#111318', 2.500)),
  ],
  teiki: [
    turn(-6, p('M30 56q0-8 8-8h124q8 0 8 8v78q0 8-8 8h-124q-8 0-8-8z', '#5b6b86') + p('M42 60h116v70h-116z', '#f3d9a4') + p('M42 60h116v15h-116z', '#c8402f') + t(100, 72, 11, '#ffffff', '定　期　券') + t(64, 118, 12, '#1d2028', '氏名') + line('M84 113q14-6 26 1t30-2', '#d9bd86', 9) + line('M54 92h42M54 100h30', '#a98a52', 3) + line('M48 128q30-60 60-66', '#ffffff', 5, 'opacity=".4"')),
    turn(7, p('M30 58q70-22 140 0v78q-70-22-140 0z', '#5b6b86') + p('M42 63q58-17 116 0v64q-58-17-116 0z', '#f3d9a4') + t(100, 82, 15, '#1d2028', 'となり町') + t(100, 97, 11, '#c8402f', '↓') + t(100, 114, 17, '#1d2028', '中央') + line('M34 72q12 24 0 48M166 72q-12 24 0 48', '#3d4a62', 3)),
  ],
  gunte: [
    turn(-10, GLOVE + `<circle cx="78" cy="118" r="5" fill="#ffffff"/><circle cx="116" cy="104" r="4" fill="#ffffff"/><circle cx="96" cy="138" r="3" fill="#ffffff"/>` + line('M62 40q-4-10 2-18M88 24q-4-8 2-16M114 30q-4-8 2-16', '#ffffff', 3.500, 'opacity=".7"')),
    turn(10, flip(GLOVE) + `<circle cx="98" cy="116" r="30" fill="#c98d4e" opacity=".35"/><circle cx="98" cy="116" r="30" fill="none" stroke="#a86c33" stroke-width="4" stroke-dasharray="26 5"/>` + line('M84 104q14-8 28 0M82 118q16-8 32 0M86 131q12-6 24 0', '#a86c33', 2.500)),
  ],
  kamibukuro: [
    turn(-5, SACK + p('M56 96q18-14 34 2t26 24q-10 26-36 18-30-8-24-44z', '#b98a4a', 'opacity=".55"') + `<circle cx="132" cy="84" r="9" fill="#b98a4a" opacity=".5"/>` + `<ellipse cx="112" cy="70" rx="24" ry="15" fill="#c4742a"/><path d="M90 66q8-10 24-10M98 78h22" fill="none" stroke="#e8a45a" stroke-width="3" stroke-linecap="round"/>`),
    turn(5, flip(SACK) + t(100, 78, 21, '#3a2f22', '2こ', HAND) + t(98, 104, 10, '#3a2f22', 'お代はいりません', HAND) + t(98, 122, 9.500, '#3a2f22', 'ぜんぶ、聞こえたので', HAND)),
  ],
  nefuda: [
    turn(-12, KEY + p('M104 92l58 10-7 42-58-10z', '#fffaf0') + `<g transform="rotate(10 128 118)">${t(128, 127, 25, '#1d2028', '40円', HAND)}</g>`),
    turn(8, flip(KEY) + p('M36 84h92v88h-92z', '#fffaf0') + [[104, '300円'], [122, '150円'], [140, '80円']].map(([y, w]) => t(82, y as number, 14, '#1d2028', w as string, HAND) + line(`M58 ${(y as number) - 5}h48`, '#d33a32', 2.500)).join('') + t(82, 155, 8, '#1d2028', 'だれか、開くものを', HAND) + t(82, 166, 8, '#1d2028', '知りませんか', HAND)),
  ],
  kitte: [
    turn(-9, STAMP + p('M56 52h88v84h-88z', '#a3262b') + p('M62 66h76v64h-76z', '#f3d6bd') + p('M84 130q2-26 14-30-12-6-10-22 14-16 28-2l8 14-7 3q2 12-6 14 12 4 15 23z', '#a3262b') + p('M86 74l3-14 8 7 6-10 6 10 8-7 1 14z', '#c9a24a') + t(100, 122, 38, '#1d1a1c', '200') + line('M60 143h80M60 150h80', '#1d1a1c', 4)),
    turn(7, STAMP + p('M52 60q40-14 92 6l-6 64q-46 12-88-6z', '#d9c9a4', 'opacity=".6"') + t(100, 92, 15, '#4a4038', '使えません', HAND) + t(100, 116, 12, '#4a4038', '国がないので', HAND)),
  ],
  shashin: [
    turn(-8, p('M34 40h118l-6 22 8 18-9 20 7 18-6 40h-112z', '#fffdf7') + p('M44 50h100l-4 14 7 16-8 20 6 16-4 14h-97z', '#ffb000') + p('M44 112h99l-2 18h-97z', '#e79a16') + p('M54 130v-24q12-12 26 0v24z', '#5b7f5e') + p('M90 130v-18q11-10 24 0v18z', '#2f9fd0') + `<circle cx="67" cy="86" r="15" fill="#ffd2a8"/><circle cx="102" cy="98" r="13" fill="#ffd2a8"/>` + p('M88 97l3-14 6 5 5-9 5 9 7-5 1 14q-13-8-27 0z', '#2b2330') + line('M55 80q-3 6-1 12M79 80q3 6 1 12', '#e9e4da', 5) + line('M61 86h1M73 86h1M97 100h1M107 100h1', '#1d2028', 4) + line('M62 93q5 4 10 0M98 106q4 3 8 0', '#1d2028', 2.500) + line('M143 104l-14 9 13 9', '#f2452f', 9)),
    turn(7, flip(p('M34 40h118l-6 22 8 18-9 20 7 18-6 40h-112z', '#f1ead9')) + t(106, 78, 17, '#3a3340', '31枚め', HAND) + t(108, 101, 8.500, '#3a3340', 'じいちゃんは起きていた', HAND) + t(106, 122, 11, '#c23b32', 'あと1歩だった', HAND)),
  ],
  shikibou: [
    turn(38, p('M97 22l6 0 3 118h-12z', '#fbf9f4') + p('M101 22h2l3 118h-5z', '#d8d4cb') + p('M95 22l3 7 3-6 3 7 1-9h-10z', '#8a6b46') + p('M90 138q10-7 20 0l3 34q-13 9-26 0z', '#a86c33') + p('M101 135q5 0 9 3l3 34q-6 4-12 5z', '#7d4d22') + `<ellipse cx="94" cy="152" rx="7" ry="5" fill="#7d9c48"/><ellipse cx="105" cy="163" rx="8" ry="5" fill="#8fae5a"/>`),
    turn(-34, flip(p('M97 22l6 0 3 118h-12z', '#fbf9f4') + p('M90 138q10-7 20 0l3 34q-13 9-26 0z', '#a86c33')) + line('M88 146q12 6 24 0M87 151q13 6 26 0M88 156q12 6 25 0', '#e8edf4', 1.800) + line('M100 24q34 40 12 118M100 24q18 50 6 118', '#e8edf4', 1.500) + `<circle cx="121" cy="92" r="5" fill="#8a7a9c"/>` + line('M116 88l-6-4M116 92h-7M116 96l-6 4M126 88l6-4M126 92h7M126 96l6 4', '#8a7a9c', 1.800)),
  ],
  teihen: [
    turn(-6, p('M30 62l138-8 4 78-139 8z', '#fff6e2') + p('M168 54l4 78-22 1-3-78z', '#e8dcc0') + `<g transform="rotate(-3 100 97)">${t(100, 113, 40, '#d3352b', 'ごっこ')}</g>` + line('M44 128l112-7', '#f0a83c', 4, 'stroke-dasharray="9 7"')),
    turn(6, flip(p('M30 62l138-8 4 78-139 8z', '#f1e6cd')) + p('M58 74l82-4 1 18-82 4zM54 96l90-4 1 18-90 4z', '#cfe3ea', 'opacity=".75"') + p('M66 70l70 8-2 17-70-8zM60 112l84-10 2 17-84 10z', '#bcd6df', 'opacity=".55"') + `<g transform="translate(200 0) scale(-1 1)" opacity=".38">${t(100, 118, 50, '#3a3340', 'ん')}</g>` + line('M60 82q14-8 20 4t22 2', '#e4616a', 3) + line('M120 116q10-8 18 0', '#4f7fb8', 3)),
  ],
  hankachi: [
    turn(-10, p('M38 52l92-8 8 92-92 8z', '#0b4fae') + p('M84 48l46-4 8 92-46 4z', '#083f8c') + line('M48 62l74-6M56 134l72-6', '#8fb6ea', 3) + p('M64 74l92 8-8 88-92-8z', '#e2233b') + p('M110 78l46 4-8 88-46-4z', '#b8152b') + [[80, 92], [104, 94], [128, 96], [78, 116], [102, 118], [126, 120], [76, 140], [100, 142], [124, 144]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#ffd9dd"/>`).join('')),
    turn(8, p('M28 46l66 6-6 100-66-6z', '#3b78cc') + line('M60 50l-6 98M26 98l64 5', '#0b4fae', 3, 'stroke-dasharray="7 6"') + p('M112 52l66-6 6 100-66 6z', '#ee5a6c') + line('M146 49l6 100M116 102l64-5', '#b8152b', 3, 'stroke-dasharray="7 6"') + line('M46 172l-14-6M46 172l-12 8M46 172h26M154 172l14-6M154 172l12 8M154 172h-26', '#f4f1ea', 4)),
  ],
  manju: [
    turn(-6, p('M22 128l46-34 70-2 42 40-52 34-66 2z', '#fff8e4') + p('M128 166l52-34-42-40-8 44z', '#e4d8b8') + p('M52 124q-2-62 52-64v70q-30 6-52-6z', '#fbeccb') + p('M52 100q6-40 52-40v22q-34 0-52 18z', '#a85f2c') + p('M104 60q12 2 14 10v56q-6 6-14 4z', '#f7e6c4') + `<ellipse cx="109" cy="102" rx="8" ry="22" fill="#4a2130"/>` + line('M64 84q8-12 22-15', '#d99a5c', 4)),
    turn(5, p('M34 40l132 8-8 116-134-10z', '#fff8e4') + p('M150 47l16 1-8 116-16-1z', '#e8dcc0') + t(66, 86, 34, '#c9382c', '2', HAND) + line('M46 80l40-10M46 88l40-10', '#c9382c', 4) + t(96, 122, 22, '#c9382c', '1と2分の1', HAND) + `<circle cx="132" cy="70" r="15" fill="none" stroke="#d9261c" stroke-width="4"/>` + t(132, 76, 15, '#d9261c', '済') + t(84, 146, 12, '#5a4a40', '5月8日', HAND)),
  ],
  narubako: [
    turn(-7, p('M36 88h110v70h-110z', '#c98f52') + p('M146 88l20-16v70l-20 16z', '#8f5d2c') + p('M36 88l20-16h110l-20 16z', '#3d2614') + p('M22 74l22-18h100l-16 18z', '#e0ad6e') + p('M22 74h106v9h-106z', '#b67b3e') + line('M48 104h84M48 124h70M48 144h86', '#a8733a', 2.500) + line('M120 60q14-22 34-18t10 20-16 4M136 66q26-2 40-14M96 48q8-22 28-24', '#bfe6da', 6)),
    turn(6, p('M30 50h140v104h-140z', '#c98f52') + p('M158 50h12v104h-140v-10h128z', '#8f5d2c') + [[62, 82], [98, 92], [134, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="none" stroke="#7a4d22" stroke-width="4"/><circle cx="${x}" cy="${y}" r="4" fill="none" stroke="#7a4d22" stroke-width="3"/>`).join('') + t(94, 126, 13, '#3d2614', 'お返しは、', HAND) + t(94, 141, 10, '#3d2614', 'ぼうしに気をつけて', HAND)),
  ],
  'so-no-ji': [
    turn(-8, line(SO, '#7d1714', 40, 'transform="translate(5 6)"') + line(SO, '#d9392f', 38) + line(SO, '#ef6a58', 30, 'opacity=".45"') + [[70, 42], [100, 40], [131, 40], [98, 70], [96, 98], [92, 136], [118, 164]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#5f6068"/><circle cx="${x}" cy="${y}" r="6.500" fill="#c9c6bc"/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#fff"/>`).join('')),
    turn(7, flip(line(SO, '#6d7079', 40, 'transform="translate(5 6)"') + line(SO, '#a3a7b0', 38)) + [[70, 44], [92, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#3a3d45"/>`).join('') + p('M56 84h96v52h-96z', '#fffaf0') + t(104, 106, 12, '#1d2028', '昼はつける', HAND) + t(104, 125, 12, '#1d2028', '夜は消えてよし', HAND)),
  ],
  gakufu: [
    turn(-7, p('M40 22h120v158h-120z', '#fffdf4') + p('M160 22v158h-14z', '#e9e1cc') + [46, 82, 118, 152].map((y) => [0, 5, 10, 15, 20].map((d) => line(`M50 ${y + d}h98`, '#8a8478', 1)).join('')).join('') + [[60, 60], [74, 54], [90, 64], [134, 58], [62, 92], [80, 100], [128, 96], [60, 134], [76, 128], [94, 124], [112, 132], [130, 126], [62, 164], [84, 170], [106, 160]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.500" ry="3.400" fill="#1d2028" transform="rotate(-18 ${x} ${y})"/>` + line(`M${x + 4} ${y}v-16`, '#1d2028', 1.600)).join('') + `<ellipse cx="105" cy="92" rx="7" ry="5" fill="#1d2028"/>` + p('M104 90l-14-9q8-6 16 6zM107 90l13-10q-9-5-15 7z', '#9fb0bd', 'opacity=".85"') + line('M100 96l-6 6M106 97v7M111 95l6 6', '#1d2028', 1.500) + t(148, 38, 12, '#1d2028', '3')),
    turn(6, p('M40 22h120v158h-120z', '#f6f1e2') + p('M40 22h14l-14 158z', '#e2dac4') + t(100, 72, 13, '#4a4740', 'めくるのが早い', HAND) + t(104, 100, 13, '#4a4740', 'めくるのが早い', HAND) + line('M58 106h88', '#4a4740', 2) + t(98, 136, 13, '#4a4740', 'こんどはおそい', HAND)),
  ],
  gomuban: [
    turn(-6, p('M34 56h132q8 0 8 8v78q0 8-8 8h-132q-8 0-8-8v-78q0-8 8-8z', '#6b3a34') + p('M34 52h130q8 0 8 8v76q0 8-8 8h-130q-8 0-8-8v-76q0-8 8-8z', '#8f4d45') + p('M54 116q6-48 48-48t46 48z', '#d3352b') + p('M54 114q-14-2-16-14 2-14 16-12 12 4 10 26zM66 114h18v14h-18zM118 114h18v14h-18zM148 112l12 6-14 2z', '#d3352b') + line('M101 70v44M80 76l-6 38M122 76l6 38M60 96h84', '#8f4d45', 3) + `<circle cx="46" cy="98" r="2" fill="#8f4d45"/>`),
    turn(8, p('M40 60h120v84h-120z', '#d9a566') + p('M150 60h10v84h-120v-8h110z', '#a8733a') + p('M62 78h76v48h-76z', '#c18a4b') + line('M44 74q50 6 112-2M44 96q14 4 18 2M140 100q10 4 18 0', '#a8733a', 1.500) + p('M66 84h70v36h-70z', '#fffaf0') + t(101, 99, 11, '#1d2028', '急ぎの', HAND) + t(101, 113, 11, '#1d2028', '返事はこれ', HAND)),
  ],
  heapin: [
    turn(-6, p('M30 46h140v108h-140z', '#f6ead0') + p('M158 46h12v108h-140v-8h128z', '#d8c6a0') + line('M36 84h126', '#d8c6a0', 5) + [46,57,68,79,90,101,112,123,134,145,156].map((x) => line(`M${x} 62v64M${x + 4.5} 62v18q-3 5 0 10t0 10 0 10v12`, '#23242b', 2.6) + `<circle cx="${x}" cy="127" r="2.300" fill="#23242b"/>`).join('') + line('M157 58l9 60', '#23242b', 2.600)),
    turn(6, p('M30 46h140v108h-140z', '#e3d1a8') + p('M30 46h12v108h-12z', '#cdb98c') + t(104, 78, 17, '#4a4037', 'のびるまで', HAND) + [0, 1, 2, 3, 4, 5].map((i) => `<g transform="translate(${58 + (i % 3) * 36} ${94 + Math.floor(i / 3) * 28})">${line('M0 0h20M10 0v18M10 9h8M3 8v10M-1 18h23', '#4a4037', 2.200)}</g>`).join('')),
  ],
  garasufuki: [
    turn(-8, p('M34 50q34-10 66 0t66-2l4 98q-34 12-68 2t-66 4z', '#fbfbf6') + p('M150 48q8 0 16 0l4 98q-34 12-68 2 44-20 48-100z', '#dcdfe0') + [[74, 88], [124, 82], [100, 122]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="16" ry="12" fill="#e8d59a" opacity=".75"/><ellipse cx="${x}" cy="${y}" rx="16" ry="12" fill="none" stroke="#c9b26a" stroke-width="1.500"/>`).join('') + line('M48 60q20-5 40 1M112 140q18 2 36-4', '#c9ced1', 2.500)),
    turn(7, flip(p('M34 50q34-10 66 0t66-2l4 98q-34 12-68 2t-66 4z', '#eef0ec')) + p('M54 118h70v34h-70z', '#2b6fb0') + t(89, 141, 17, '#ffffff', '夜勤用') + [[86, 80], [132, 86]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="12" fill="#e8d59a" opacity=".55"/>` + line(`M${x - 9} ${y - 3}q9-4 18 0M${x - 8} ${y + 3}q8-4 16 0`, '#c9b26a', 1.500)).join('')),
  ],
  'shinbun-megahon': [
    turn(-14, p('M34 92l108-50 22 96-126-22z', '#e6e3d8') + p('M38 104l118 16 8 18-126-22z', '#bdb9ab') + `<ellipse cx="153" cy="90" rx="14" ry="49" fill="#8e8a7e" transform="rotate(-13 153 90)"/><ellipse cx="36" cy="104" rx="6" ry="13" fill="#a6a091"/>` + [0, 1, 2, 3, 4, 5].map((i) => line(`M${64 + i * 12} ${84 - i * 5}l${1 + i} ${24 + i * 5}`, '#8b877b', 2.200)).join('') + p('M84 66l22-10 14 66-20-4z', '#f3efc9', 'opacity=".8"')),
    turn(4, `<circle cx="100" cy="100" r="74" fill="#d5d1c4"/><circle cx="100" cy="100" r="60" fill="#c2bdae"/><circle cx="104" cy="104" r="17" fill="#6d695f"/>` + line('M100 26q50 6 66 48M44 148q-22-32-14-70', '#f1eee4', 5) + [['ん', 58, 74], ['ゃ', 104, 60], ['ち', 148, 86], ['あ', 144, 136], ['ば', 92, 152]].map(([w, x, y]) => t(x as number, y as number, 24, '#1f4e9c', w as string, HAND)).join('')),
  ],
};
export const LOST_DRAWN = Object.keys(SIDES);

export function drawLost(id: string, side: 0 | 1 = 0): string {
  return `<svg viewBox="0 0 200 200" aria-hidden="true">${SIDES[id]?.[side] ?? ''}</svg>`;
}
