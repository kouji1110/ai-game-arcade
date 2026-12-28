/*
 * 顔は、鼻から下だけ。目は描かない。画面いっぱいが、その人の肌の色。口は毎コマ描きなおす（speak）。
 * 口 = 同じ1本の線を、ふち・くちびる・中の3回重ねたもの。歯と舌は、その線で切りぬく。
 */
export const INK = '#1d1a24';
const CREAM = '#fff6e2';
let clip = 0;

/** 肌・くちびる・ボタンの色 */
export const SKIN = {
  shizuka: '#2a3a6b', baa: '#f3a9b5', kouchou: '#e2703a', neko: '#a9a3c9', uso: '#93ab4d', machi: '#1c1b4a',
  minna: '#1d1a24', tokei: '#8d4a2c', kuku: '#ffcb3d', shitsumon: '#6fc0e6', densha: '#c9d2d6', kame: '#3f9468',
  kushami: '#d793cf', jihou: '#e6dcc3',
};
const DARK = new Set(['shizuka', 'machi', 'tokei', 'minna']);
export const onSkin = (id) => (DARK.has(id) ? CREAM : INK);

const P = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const L = (d, w = 6, c = INK, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const E = (x, y, rx, ry, c, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${more}/>`;
const R = (x, y, w, h, c, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${more}/>`;

/** 口の形。o = 0（とじている）〜1 */
function lipLine({ x, y, w, h, smile = 0, bow = 0, skew = 0 }, o) {
  const s = w * (1 - 0.16 * o);
  const [l, r] = [x - s, x + s];
  const up = y - 5 - h * 0.62 * o + smile;
  const down = y + 7 + h * 1.55 * o + smile;
  const top = bow ? `C${x - s * 0.6} ${up - 6} ${x - 16} ${up - bow} ${x} ${up} C${x + 16} ${up - bow} ${x + s * 0.6} ${up - 6} ${r} ${y - skew}` : `C${x - s * 0.6} ${up} ${x + s * 0.6} ${up} ${r} ${y - skew}`;
  return `M${l} ${y + skew}${top}C${x + s * 0.72} ${down} ${x - s * 0.72} ${down} ${l} ${y + skew}Z`;
}
function mouth(m) {
  const id = `c${(clip += 1)}`;
  const d = lipLine(m, m.rest ?? 0);
  const thick = m.thick ?? 20;
  return `<g class="mouth" data-m='${JSON.stringify(m)}'>
<clipPath id="${id}"><path class="lip" d="${d}"/></clipPath>
<path class="lip" d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${thick + 12}" stroke-linejoin="round"/>
<path class="lip" d="${d}" fill="${m.deep ?? '#5b1026'}" stroke="${m.lip}" stroke-width="${thick}" stroke-linejoin="round"/>
<g clip-path="url(#${id})">${m.tongue === false ? '' : `<g class="tongue">${E(m.x, m.y + m.h * 1.05, m.w * 0.62, m.h * 0.5, '#ef6a72')}${L(`M${m.x} ${m.y + m.h * 0.7}V${m.y + m.h * 1.3}`, 5, '#c9414f')}</g>`}<g class="teeth">${m.teeth ?? ''}</g></g></g>`;
}
/** 上の歯。n本。gap = ぬけている歯、gold = 金歯 */
function teeth(x, y, w, h, n, { gap = -1, gold = -1, low = false } = {}) {
  const s = (w * 2) / n;
  return Array.from({ length: n }, (_, i) => (i === gap ? '' : `<rect x="${x - w + i * s + 1.5}" y="${low ? y : y - 40}" width="${s - 3}" height="${low ? h + 40 : h + 40}" rx="7" fill="${i === gold ? '#f0b429' : '#fffdf4'}" stroke="${INK}" stroke-width="3"/>`)).join('');
}
const nose = (x, y, w, h, c) => P(`M${x - w * 0.42} ${y - h - 700}C${x - w * 0.5} ${y - h * 0.4} ${x - w} ${y - h * 0.5} ${x - w} ${y}C${x - w} ${y + h * 0.34} ${x + w} ${y + h * 0.34} ${x + w} ${y}C${x + w} ${y - h * 0.5} ${x + w * 0.5} ${y - h * 0.4} ${x + w * 0.42} ${y - h - 700}Z`, c);
const holes = (x, y, d, rx = 11, ry = 7) => E(x - d, y, rx, ry, INK, `transform="rotate(-14 ${x - d} ${y})"`) + E(x + d, y, rx, ry, INK, `transform="rotate(14 ${x + d} ${y})"`);

const FACES = {
  /* だまっている口に、指が1本。ポスターと同じ「10」 */
  shizuka: () => `${nose(200, 84, 48, 60, '#33477f')}${holes(200, 92, 20)}
${mouth({ x: 200, y: 196, w: 96, h: 12, lip: '#e4573d', bow: 10, thick: 30, tongue: false })}
<g>${P('M166 1000V146Q168 108 200 108Q232 108 234 146V300Q252 286 276 294Q296 302 294 322Q316 322 318 344Q320 358 314 366Q330 374 328 396Q324 424 296 436L300 1000Z', CREAM, `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`)}${P('M180 142Q183 122 200 122Q217 122 220 142L218 168Q200 180 182 168Z', '#e4573d', `stroke="${INK}" stroke-width="5"`)}${L('M234 300V326M294 322Q262 318 246 330M314 366Q280 358 254 368M296 436Q268 420 246 406M180 226Q200 234 220 226M180 240Q200 248 220 240', 6)}${P('M170 392Q190 352 236 356Q266 360 264 380Q260 398 226 400Q206 410 196 440', CREAM, `stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`)}</g>`,

  baa: () => `${P('M-700 1000V330Q-40 420 60 372Q200 470 340 372Q440 420 1100 330V1000Z', '#e88fa0')}
${nose(200, 118, 58, 74, '#ea93a3')}${holes(200, 128, 25)}
${E(48, 196, 58, 46, '#ee7f92')}${E(352, 196, 58, 46, '#ee7f92')}
${L('M118 132Q74 176 78 240M282 132Q326 176 322 240', 6)}${L('M96 262Q86 290 100 316M304 262Q314 290 300 316', 5)}
${L('M158 164L162 182M180 160L182 180M200 158V180M220 160L218 180M242 164L238 182', 4, '#c96a7d')}
${mouth({ x: 200, y: 236, w: 78, h: 62, lip: '#d3213f', bow: 16, thick: 24, teeth: teeth(200, 212, 66, 12, 7) })}
${E(276, 178, 7, 7, '#7a3040')}${L('M160 372Q200 396 240 372', 6)}`,

  kouchou: () => `${R(-700, 356, 1800, 700, '#2f3b52')}${P('M120 356L200 430L280 356L320 1000H80Z', CREAM)}${P('M176 420L200 404L224 420L214 456L240 1000H160L186 456Z', '#c9292e', `stroke="${INK}" stroke-width="5"`)}
${P('M-20 -400H420V230Q420 392 200 392Q-20 392 -20 230Z', '#e2703a', `stroke="${INK}" stroke-width="8"`)}
${nose(200, 88, 66, 60, '#c9562a')}${holes(200, 98, 28, 13, 9)}
${mouth({ x: 200, y: 226, w: 104, h: 74, lip: '#a63a24', thick: 14, teeth: teeth(200, 202, 104, 20, 6) + teeth(200, 326, 80, 40, 5, { low: true }) })}
<g class="hige">${P('M200 128Q120 118 92 160Q70 192 28 178Q52 226 112 214Q170 206 200 178Q230 206 288 214Q348 226 372 178Q330 192 308 160Q280 118 200 128Z', INK)}${L('M124 150Q104 170 82 190M156 142Q144 168 124 196M276 150Q296 170 318 190M244 142Q256 168 276 196', 4, '#6a6677')}</g>`,

  neko: () => `${P('M-700 1000V300Q100 380 200 380Q300 380 1100 300V1000Z', '#fff6ee')}
${P('M30 210Q30 90 200 84Q370 90 370 210Q370 330 200 330Q30 330 30 210Z', '#fff6ee')}
${L('M-60 -400V60M60 -400V30M150 -400V20M250 -400V20M340 -400V30M460 -400V60', 26, '#8a83b0')}
${mouth({ x: 200, y: 232, w: 44, h: 46, lip: '#fff6ee', thick: 8, teeth: P('M172 200L182 246L194 200ZM206 200L218 246L228 200Z', '#fffdf4', `stroke="${INK}" stroke-width="3"`) })}
${P('M156 118Q200 98 244 118Q236 158 200 170Q164 158 156 118Z', '#e8778b', `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`)}
${L('M200 170V206M200 206Q180 244 128 226M200 206Q220 244 272 226', 9)}
${L('M104 176L-120 130M102 204L-130 212M108 232L-110 300M296 176L520 130M298 204L530 212M292 232L510 300', 6)}
${[[76, 176], [92, 200], [82, 226], [324, 176], [308, 200], [318, 226]].map(([x, y]) => E(x, y, 5, 5, INK)).join('')}`,

  uso: () => `${P('M-700 1000V350Q90 340 120 390Q200 420 280 390Q310 340 1100 350V1000Z', '#7a9139')}
${nose(214, 100, 44, 80, '#7f9640')}${P('M170 96Q160 130 214 126Q276 130 262 92Q250 76 240 92Q216 104 190 90Z', '#7f9640')}${holes(216, 110, 22, 9, 7)}
${Array.from({ length: 70 }, (_, i) => { const a = i * 2.39996; const r = 60 + ((i * 37) % 100); const [x, y] = [200 + Math.cos(a) * r * 1.35, 262 + Math.sin(a) * r * 0.75]; return y < 166 && Math.abs(x - 206) < 80 ? '' : L(`M${x.toFixed(0)} ${y.toFixed(0)}l3 9`, 4, '#4c5c22'); }).join('')}
${mouth({ x: 206, y: 240, w: 92, h: 50, lip: '#b5533a', skew: 24, thick: 16, teeth: teeth(206, 216, 92, 14, 7, { gold: 4, gap: 1 }) })}
${L('M96 170Q66 214 84 286M318 140Q352 186 340 250', 6)}${L('M326 196Q344 200 356 190', 5)}`,

  /* 町じゅうの口。1つずつ、少しずれて開く */
  machi: () => {
    const c = ['#f3a9b5', '#ffcb3d', '#e2703a', '#6fc0e6', '#f7dcc0', '#93ab4d', '#c98a5a', '#ef7f8f', '#fff0d8', '#d99bd6', '#f2b26b', '#7fd0b4'];
    const at = [[52, 92], [152, 70], [252, 92], [352, 66], [-44, 178], [92, 190], [200, 180], [306, 192], [440, 176], [46, 300], [154, 292], [262, 304], [362, 292], [-50, 300], [456, 296], [-150, 110], [548, 110], [-150, 236], [548, 236], [-250, 180], [650, 180], [-250, 306], [650, 306]];
    return `<g class="hanabi">${[[-60, -30, '#ffcb3d'], [200, -70, '#ff7d6b'], [470, -30, '#6fc0e6']].map(([x, y, col]) => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283; return L(`M${x + Math.cos(a) * 26} ${y + Math.sin(a) * 26}L${x + Math.cos(a) * 70} ${y + Math.sin(a) * 70}`, 6, col); }).join('')).join('')}</g>${at.map(([x, y], i) => {
      const f = c[i % c.length];
      return `<g>${P(`M${x - 48} ${y + 900}V${y - 14}Q${x - 46} ${y - 62} ${x} ${y - 62}Q${x + 46} ${y - 62} ${x + 48} ${y - 14}V${y + 900}Z`, f, `stroke="${INK}" stroke-width="6"`)}${P(`M${x - 66} ${y + 900}V${y + 92}Q${x - 60} ${y + 58} ${x - 30} ${y + 54}H${x + 30}Q${x + 60} ${y + 58} ${x + 66} ${y + 92}V${y + 900}Z`, ['#c9292e', '#2f59c9', '#2f7a53', '#7a4a8a', '#4a4458'][i % 5], `stroke="${INK}" stroke-width="6"`)}${[
        P(`M${x - 50} ${y - 30}Q${x - 50} ${y - 72} ${x} ${y - 74}Q${x + 50} ${y - 72} ${x + 50} ${y - 30}Z`, '#c9292e', `stroke="${INK}" stroke-width="6"`) + E(x, y - 78, 13, 13, CREAM, `stroke="${INK}" stroke-width="5"`),
        P(`M${x - 50} ${y - 6}Q${x - 58} ${y - 74} ${x} ${y - 74}Q${x + 58} ${y - 74} ${x + 50} ${y - 6}L${x + 38} ${y - 38}Q${x} ${y - 52} ${x - 38} ${y - 38}Z`, INK),
        '',
        P(`M${x - 50} ${y - 34}Q${x - 44} ${y - 76} ${x} ${y - 76}Q${x + 44} ${y - 76} ${x + 50} ${y - 34}Q${x} ${y - 54} ${x - 50} ${y - 34}Z`, '#8a8798', `stroke="${INK}" stroke-width="6"`),
      ][i % 4]}${E(x, y - 24, i % 3 ? 9 : 13, i % 2 ? 7 : 11, INK, 'opacity="0.28"')}${mouth({ x, y: y + 6, w: 24 + (i % 3) * 4, h: 22, lip: ['#d3213f', '#a63a24', '#b5533a'][i % 3], thick: 8, late: (i * 0.137) % 0.4 })}</g>`;
    }).join('')}`;
  },

  /* 文字盤の下半分と、振り子の口 */
  tokei: () => `${R(-700, -400, 1800, 1500, '#8d4a2c')}${[-420, -250, -110, 510, 660, 830].map((x) => L(`M${x} -400Q${x + 14} 200 ${x} 1100`, 5, '#6f3620')).join('')}
${P('M-10 -400V120Q-10 150 14 160V1000H386V160Q410 150 410 120V-400Z', '#b0653a', `stroke="${INK}" stroke-width="8"`)}
${E(200, -34, 168, 168, CREAM, `stroke="${INK}" stroke-width="12"`)}
${[[200, 118, 'Ⅵ', 0], [124, 98, 'Ⅶ', 28], [276, 98, 'Ⅴ', -28]].map(([x, y, s, r]) => `<text x="${x}" y="${y}" font-size="34" text-anchor="middle" fill="${INK}" font-family="serif" font-weight="700" transform="rotate(${r} ${x} ${y - 10})">${s}</text>`).join('')}
${R(92, 168, 216, 700, '#3b1a12', `stroke="${INK}" stroke-width="8" rx="22"`)}${L('M92 190Q200 160 308 190', 12, '#f0b429')}
<g class="furiko">${L('M200 -40V318', 10, '#f0b429')}${E(200, 322, 46, 46, '#f0b429', `stroke="${INK}" stroke-width="7"`)}${E(188, 308, 12, 9, '#ffe39a')}</g>`,

  kuku: () => `${P('M-700 1000V380Q120 350 130 400Q200 430 270 400Q280 350 1100 380V1000Z', '#efb21c')}
${E(200, 96, 44, 32, '#f5ad2b')}${holes(200, 104, 17, 10, 9)}${P('M206 110Q202 140 212 158Q224 160 224 144Q222 124 226 110Z', '#bfe6c8', `stroke="${INK}" stroke-width="4"`)}
${E(52, 182, 54, 48, '#ff9f45')}${E(348, 182, 54, 48, '#ff9f45')}
${mouth({ x: 200, y: 216, w: 96, h: 78, lip: '#f0703c', thick: 12, smile: 10, teeth: teeth(200, 200, 78, 26, 5, { gap: 3 }) })}
${R(70, 140, 64, 26, '#fff', `rx="8" stroke="${INK}" stroke-width="5" transform="rotate(-24 102 153)"`)}${R(90, 144, 24, 18, '#f5cfa8', 'transform="rotate(-24 102 153)"')}`,

  shitsumon: () => `${P('M-700 1000V392Q140 372 150 410Q200 432 250 410Q260 372 1100 392V1000Z', '#4ea6d3')}
${P('M180 -400V60Q150 84 176 108Q200 122 224 108Q250 84 220 60V-400Z', '#5fb2dc')}${holes(200, 104, 14, 7, 6)}
${[[70, 150], [96, 172], [58, 184], [118, 142], [330, 150], [304, 172], [342, 184], [282, 142]].map(([x, y]) => E(x, y, 6, 6, '#2f7fae')).join('')}
${mouth({ x: 200, y: 220, w: 54, h: 66, lip: '#e8476a', bow: 8, thick: 18, teeth: teeth(200, 196, 26, 22, 2) })}
${P('M262 236Q300 214 316 244Q306 274 276 268Q258 262 262 236Z', '#7a2b57')}${E(322, 282, 11, 8, '#7a2b57')}${E(134, 280, 9, 7, '#7a2b57')}`,

  /* 走る電車。ドアが口 */
  densha: () => `${R(-700, 330, 1800, 700, '#7f8b91')}${R(-700, 352, 1800, 12, INK)}<g class="ressha"></g>${R(-700, 372, 1800, 30, '#f2c230')}${Array.from({ length: 60 }, (_, i) => E(-690 + i * 30, 387, 6, 6, '#c9971a')).join('')}`,

  kame: () => `${P('M-700 1000V360Q60 330 96 404Q200 470 304 404Q340 330 1100 360V1000Z', '#2f7a53')}${L('M96 404Q200 456 304 404M84 452Q200 510 316 452', 8, '#205b3d')}
${P('M-60 -400H460V170Q440 330 200 372Q-40 330 -60 170Z', '#57ab7d')}
${E(176, 74, 8, 13, INK, 'transform="rotate(18 176 74)"')}${E(224, 74, 8, 13, INK, 'transform="rotate(-18 224 74)"')}
${L('M36 96Q20 132 34 172M364 96Q380 132 366 172M66 60Q56 80 62 104M334 60Q344 80 338 104', 6, '#2f7a53')}
${mouth({ x: 200, y: 196, w: 150, h: 60, lip: '#dfc27a', thick: 22, smile: -46, tongue: true })}
${P('M176 150Q200 206 224 150Z', '#dfc27a')}`,
};

/* 鼻の穴が主役。くしゃみの前は、鼻が上を向く */
FACES.kushami = () => `${P('M-700 1000V372Q110 352 122 410Q200 446 278 410Q290 352 1100 372V1000Z', '#b96fb4')}
${nose(200, 112, 82, 96, '#ef8fae')}${E(168, 112, 21, 27, INK, 'transform="rotate(-16 168 112)"')}${E(232, 112, 21, 27, INK, 'transform="rotate(16 232 112)"')}
${L('M112 74Q100 100 110 124M288 74Q300 100 290 124', 6, '#a85aa2')}${L('M80 176Q64 214 78 262M320 176Q336 214 322 262', 6)}
${mouth({ x: 200, y: 232, w: 72, h: 84, lip: '#a3265f', bow: 12, thick: 20, teeth: teeth(200, 206, 60, 16, 6) })}
<g>${P('M70 312L40 214L84 236L104 180L130 238L176 206L160 282L170 330L108 350Z', '#fffdf4', `stroke="${INK}" stroke-width="7" stroke-linejoin="round"`)}${L('M104 224L110 296M72 254L94 306M150 246L128 302', 4, '#b9b3c4')}
${P('M-30 1000L34 420Q24 392 34 366Q30 336 52 318Q66 300 92 308Q118 296 136 310Q164 306 172 330Q188 346 180 372Q184 410 150 430L130 1000Z', '#f0b8dc', `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`)}${L('M92 308Q82 330 88 362M136 310Q130 332 134 364M172 330Q166 346 168 368', 6)}${P('M40 372Q36 344 66 346L132 356Q154 362 150 382Q144 400 120 396L62 398Q42 394 40 372Z', '#f0b8dc', `stroke="${INK}" stroke-width="7" stroke-linejoin="round"`)}${L('M128 366Q138 374 132 386', 5)}</g>`;
/* 古いラジオ。スピーカーが口 */
FACES.jihou = () => `${R(-700, -400, 1800, 1500, '#e6dcc3')}${R(-30, -400, 460, 800, '#f3ecd8', `stroke="${INK}" stroke-width="9" rx="44"`)}
${R(24, 16, 352, 70, '#2f5a52', `stroke="${INK}" stroke-width="7" rx="12"`)}${Array.from({ length: 15 }, (_, i) => L(`M${46 + i * 22} 74V${i % 5 === 2 ? 42 : 56}`, 4, '#f3ecd8')).join('')}${L('M222 20V82', 7, '#ff6a45')}
${mouth({ x: 200, y: 214, w: 138, h: 78, lip: '#b9762f', thick: 24, deep: '#2a1d18', tongue: false, teeth: Array.from({ length: 13 }, (_, i) => L(`M${62 + i * 23} 60V460`, 7, '#8d7a5c')).join('') })}
${E(20, 352, 30, 30, '#c94a33', `stroke="${INK}" stroke-width="7"`)}${L('M20 352L34 332', 6)}${E(380, 352, 30, 30, '#c94a33', `stroke="${INK}" stroke-width="7"`)}${L('M380 352L362 338', 6)}
${R(-700, 402, 1800, 700, '#a8693a')}${L('M-700 402H1100', 9)}`;
/* 10人いっぺんに: 顔を12まいのタイルに。縦の画面は3列、横の画面は6列 */
FACES.minna = () => {
  const who = ['baa', 'kouchou', 'neko', 'uso', 'shizuka', 'machi', 'tokei', 'kuku', 'shitsumon', 'densha', 'kame', 'shizuka'];
  const tall = innerHeight > innerWidth;
  const [cols, x0, y0, w, h] = tall ? [3, 0, -130, 400 / 3, 165] : [6, -190, 0, 130, 200];
  return who.map((id, i) => `<svg x="${x0 + (i % cols) * w}" y="${y0 + Math.floor(i / cols) * h}" width="${w}" height="${h}" viewBox="50 50 300 300" preserveAspectRatio="xMidYMid slice"><rect x="-300" y="-300" width="1000" height="1000" fill="${SKIN[id]}"/>${FACES[id]()}</svg><rect x="${x0 + (i % cols) * w}" y="${y0 + Math.floor(i / cols) * h}" width="${w}" height="${h}" fill="none" stroke="${INK}" stroke-width="5"/>`).join('');
};
const box = { g: null, id: '', mouths: [], swing: null, cars: null, fire: null };
export function build(g, id, train = []) {
  clip = 0;
  g.innerHTML = FACES[id]();
  Object.assign(box, {
    g, id,
    mouths: [...g.querySelectorAll('.mouth')].map((el) => ({ m: JSON.parse(el.dataset.m), lips: [...el.querySelectorAll('.lip')], tongue: el.querySelector('.tongue') })),
    swing: g.querySelector('.furiko'),
    cars: g.querySelector('.ressha'),
    fire: g.querySelector('.hanabi'),
  });
  if (box.cars) {
    const color = (n) => (n >= 6 && n <= 8 ? ['#d8342c', '#fff'] : n === 9 || n === 5 ? ['#2f7a53', '#fff'] : ['#2f59c9', '#fff']);
    box.cars.innerHTML = train.map((n, i) => {
      const [c, w] = color(n);
      const x = i * 520;
      return `<g transform="translate(${x} 0)">${R(4, -300, 512, 640, c, `stroke="${INK}" stroke-width="8" rx="16"`)}${R(4, 236, 512, 26, w)}${R(28, 40, 120, 130, '#d9f0f7', `stroke="${INK}" stroke-width="7" rx="12"`)}${R(372, 40, 120, 130, '#d9f0f7', `stroke="${INK}" stroke-width="7" rx="12"`)}${R(176, 20, 168, 318, CREAM, `stroke="${INK}" stroke-width="7"`)}<text x="260" y="222" font-size="168" font-family="Koe, serif" font-weight="800" text-anchor="middle" fill="${INK}">${n}</text>${E(88, 130, 26, 30, INK)}${E(432, 128, 26, 32, INK)}</g>`;
    }).join('');
  }
  paint(0, 0);
}
/** o = 口の開き 0〜1、t = はじめてからの秒 */
export function paint(o, t) {
  for (const [k, { m, lips, tongue }] of box.mouths.entries()) {
    const mine = box.id === 'minna' ? (t ? Math.abs(Math.sin(t * (7 + (k % 4)) + k * 1.7)) : 0) : m.late ? Math.max(0, Math.min(1, o * (0.7 + 0.6 * Math.abs(Math.sin(t * 9 + m.late * 20))))) : o;
    const d = lipLine(m, mine);
    for (const p of lips) p.setAttribute('d', d);
    if (tongue) tongue.setAttribute('transform', `translate(0 ${(1 - mine) * -20 + mine * m.h * 0.12})`);
  }
  if (box.swing) box.swing.setAttribute('transform', `rotate(${(Math.sin((t / 1.18) * Math.PI) * 13).toFixed(2)} 200 -40)`);
  // 車両のまんなかが、番号を言う時刻に、画面のまんなかへ来る
  if (box.cars) box.cars.setAttribute('transform', `translate(${(200 - 260 - ((t - 0.75) / 0.85) * 520).toFixed(1)} 0)`);
  if (box.fire) box.fire.style.opacity = t > 8.4 ? '1' : '0';
}
/** 送る絵のための、止まった1枚 */
export function still(id, o, train = []) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const before = { ...box };
  build(g, id, train);
  paint(o, id === 'densha' ? 5 : 8.6);
  const s = g.innerHTML;
  Object.assign(box, before);
  return s;
}
