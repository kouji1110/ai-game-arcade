/*
 * 部屋の絵。480×470 の中に、物を置く場所は決まっている。床は y=400。
 * 絵は1度だけ描き、あとは svg の data-* を変えて、style.css が動かす。
 */
const C = '#fbf0dc'; // 生成り
const K = '#1b1210'; // 黒
const T = '#1f8a84'; // 青緑
const T2 = '#136560';
const W = '#4b2a20'; // 木
const W2 = '#33190f';
const B = '#3f6fae'; // 水彩の青
const B2 = '#9fc0dc';
const p = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const l = (d, w = 3, c = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const hit = (x, y, w, h) => `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>`;

/** 物の置き場所（まん中の x） */
const X = { win: 72, button: 48, cards: 132, cat: 226, pic: 210, vase: 324, fire: 324, ball: 430 };

const button = `
  ${p('M-30 0L-26 -92H26L30 0Z', C)}${p('M4 0V-92H26L30 0Z', '#e6d3b3')}${p('M-34 -100H34V-88H-34Z', K)}
  <g class="dome">${p('M-20 -100C-20 -128 20 -128 20 -100Z', '#f2b52c')}${p('M-12 -110C-10 -117 -4 -119 0 -119', 'none', 'stroke="#fff6d8" stroke-width="4" stroke-linecap="round"')}</g>
  <g class="ring">${l('M-34 -124L-46 -134M0 -136V-152M34 -124L46 -134', 5, '#f2b52c')}</g>${hit(-40, -140, 80, 142)}`;

const catSleep = `${p('M-48 0C-52 -14 -30 -20 0 -20S52 -14 48 0Z', T)}${p('M-40 -12C-44 -44 -10 -56 14 -50 40 -44 46 -20 34 -12 10 -4 -26 -4 -40 -12Z', K)}${p('M-42 -26L-40 -50 -26 -40 -12 -50 -10 -28C-14 -14 -38 -14 -42 -26Z', K)}${l('M-34 -28C-32 -25 -30 -25 -28 -28M-22 -28C-20 -25 -18 -25 -16 -28', 2.4, C)}${l('M34 -14C26 -2 0 -4 -14 -8', 9, K)}<g class="zz" fill="${C}" font-size="17" font-weight="900"><text x="-20" y="-60">z</text><text x="-6" y="-74" font-size="22">z</text></g>`;
/** すわったねこ。足もとが 0 */
const catSit = `${l('M22 -6C44 -8 46 -30 36 -38', 8)}${p('M-22 0C-26 -34 -16 -52 0 -54 18 -52 28 -30 24 0Z', K)}${p('M-24 -58L-22 -88 -8 -78H8L22 -88 24 -58C20 -42 -20 -42 -24 -58Z', K)}<g class="eyes">${p('M-16 -62a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M2 -62a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', '#f2d24b')}${p('M-10.500 -67h3v10h-3ZM7.500 -67h3v10h-3Z', K)}</g>${l('M-32 -56L-46 -60M-32 -51L-46 -49M32 -56L46 -60M32 -51L46 -49', 1.8, C)}<g class="drops">${p('M-30 -80q-7 10 0 13q7 -3 0 -13M34 -88q-7 10 0 13q7 -3 0 -13M30 -20q-6 9 0 12q6 -3 0 -12M-28 -16q-6 9 0 12q6 -3 0 -12', B2)}</g>`;
/** ツボから出ている、目と耳だけ */
const catPeek = `${p('M-21 0L-20 -30 -8 -22H8L20 -30 21 0Z', K)}${p('M-14 -9a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M2 -9a6 6 0 1 0 12 0a6 6 0 1 0 -12 0', '#f2d24b')}${p('M-9.500 -13h3v9h-3ZM6.500 -13h3v9h-3Z', K)}`;

const vaseBody = `${p('M-15 -84H15L12 -70C40 -56 38 -14 20 0H-20C-38 -14 -40 -56 -12 -70Z', C)}${p('M-34 -44C-20 -36 20 -36 34 -44L34 -30C20 -22 -20 -22 -34 -30Z', T)}${p('M-12 -70C-40 -56 -38 -14 -20 0H-8C-24 -18 -24 -54 -4 -70Z', '#e6d3b3', 'opacity=".8"')}${p('M-19 -90H19V-82H-19Z', T2)}`;
const shard = (x, y, r, d, c) => `<g transform="translate(${x} ${y}) rotate(${r})">${p(d, c)}</g>`;
const shards = shard(-44, -4, 10, 'M-14 4L-6 -14 14 -8 10 4Z', C) + shard(-14, -4, -8, 'M-12 4L-2 -18 13 4Z', T) + shard(16, -4, 4, 'M-14 4L-12 -10 8 -16 16 4Z', C) + shard(46, -3, -14, 'M-10 3L0 -12 12 3Z', T2) + shard(34, 8, 24, 'M-9 3L0 -9 9 3Z', C) + shard(-34, 10, -30, 'M-8 3L2 -10 9 3Z', '#e6d3b3');

/** 絵の人: 長い鼻と、大きな白いえり。水彩の青だけでかいてある */
const headOf = (k = 1) => `<g transform="scale(${k})">${p('M-22 -8C-26 -52 26 -56 24 -10L20 18C10 34 -12 32 -18 16Z', B2)}${p('M-26 -14C-34 -60 30 -70 28 -18L18 -36C2 -28 -14 -32 -20 -14Z', B)}${p('M2 -12L16 12 0 12Z', '#6d97c4')}<g class="look">${p('M-12 -8h9v5h-9ZM8 -8h9v5h-9Z', '#17324f')}</g>${l('M-6 20C0 23 6 22 10 18', 2.6, '#17324f')}${p('M-40 34C-30 22 30 22 40 34 46 46 28 52 0 52S-46 46 -40 34Z', '#e9f1f6')}${l('M-28 30L-24 48M-10 27L-9 51M10 27L9 51M28 30L24 48', 2, B2)}</g>`;
const pic = `
  <g class="hang"><g class="wire">${l('M-34 -150L0 -182 34 -150', 2.5, K)}<circle cy="-183" r="5" fill="${K}"/></g>
  ${p('M-62 -152H62V0H-62Z', '#c99227')}${p('M-62 -152H62L50 -140H-50V-12L-62 0Z', '#e6b64e')}${p('M-50 -140H50V-12H-50Z', '#dfe6dc')}
  <g class="inman">${p('M-50 -12C-46 -40 -26 -48 0 -48S46 -40 50 -12Z', B)}<g transform="translate(0 -88)">${headOf(0.86)}</g></g>
  <g class="nobody">${l('M-24 -58C-28 -100 26 -102 24 -60', 2, '#b9c8c0')}</g></g>${hit(-66, -188, 132, 192)}`;
const man = `
  <g class="walk">${p('M-26 0L-20 -58H-2L-4 0ZM26 0L20 -58H2L4 0Z', '#2d5388')}${p('M-34 0h30v-8h-22ZM34 0H4v-8h22Z', '#17324f')}${p('M-34 -52C-38 -96 -24 -112 0 -112S38 -96 34 -52Z', B)}${l('M28 -96C46 -84 48 -70 40 -58', 11, B)}<circle cx="38" cy="-54" r="7" fill="${B2}"/>${l('M-28 -96C-42 -80 -40 -64 -32 -56', 11, B)}<g transform="translate(0 -138)">${headOf(0.92)}</g></g>${hit(-46, -190, 92, 192)}`;
const puddle = `${p('M-60 6C-70 -8 -34 -14 -4 -10 22 -18 70 -8 60 6 54 18 -44 20 -60 6Z', B, 'opacity=".85"')}${p('M-26 0C-22 -8 10 -10 18 -2 18 6 -22 8 -26 0Z', B2)}${p('M-8 -4h7v4h-7ZM6 -4h7v4h-7Z', '#17324f')}`;

const win = `
  ${p('M-52 -62H52V62H-52Z', C)}${p('M-44 -54H44V54H-44Z', '#1c2550')}<circle cx="16" cy="-22" r="13" fill="#f7e6a6"/>${p('M-30 -34h3v3h-3ZM-14 -12h3v3h-3ZM-34 10h3v3h-3ZM28 14h3v3h-3Z', C)}${p('M-44 54V30L-30 18 -16 32 2 14 20 34 44 24V54Z', '#121838')}
  <g class="sash a">${p('M-44 -54H0V54H-44Z', C, 'fill-opacity=".16"')}${l('M-44 -54H0V54H-44ZM-44 0H0', 5, C)}</g><g class="sash b">${p('M44 -54H0V54H44Z', C, 'fill-opacity=".16"')}${l('M44 -54H0V54H44ZM44 0H0', 5, C)}</g>
  ${p('M-60 60H60V72H-60Z', '#e6d3b3')}${hit(-60, -68, 120, 142)}`;
const wind = `<g class="gust">${l('M120 150C190 130 230 170 300 148S420 130 470 152', 4, C)}${l('M130 200C200 184 260 220 330 196S430 190 480 204', 4, C)}${l('M120 262C180 246 250 280 310 258S400 250 450 264', 4, C)}</g>`;

const fire = `
  ${p('M-8 34H8V52H-8Z', K)}${p('M-26 22C-24 38 24 38 26 22Z', K)}${p('M-9 -14H9V24H-9Z', C)}${p('M9 -14V4C14 4 13 -8 9 -14Z', C)}
  <g class="flame"><circle cy="-32" r="46" fill="#ffd66b" opacity=".2"/><circle cy="-32" r="27" fill="#ffd66b" opacity=".28"/>${p('M0 -58C14 -40 12 -18 0 -18S-14 -40 0 -58Z', '#f7a823')}${p('M0 -42C6 -32 6 -20 0 -20S-6 -32 0 -42Z', '#fff1bf')}</g>
  <g class="smoke">${l('M0 -20C-8 -30 8 -38 0 -50S8 -66 2 -76', 3, '#b9a9a0')}</g>${hit(-40, -66, 80, 122)}`;

const card = (d, i) => `${p(d, C, `stroke="${K}" stroke-width="2.200" stroke-linejoin="round"`)}${i ? '' : ''}`;
const tent = (x, y) => card(`M${x - 12} ${y}L${x - 2} ${y - 27}L${x + 2} ${y - 27}L${x - 7} ${y}Z`) + card(`M${x + 12} ${y}L${x + 2} ${y - 27}L${x - 2} ${y - 27}L${x + 7} ${y}Z`);
const cards = `
  ${p('M-38 -44H38V-34H-38Z', W)}${p('M-32 -34H-25L-28 0H-34ZM32 -34H25L28 0H34Z', W2)}
  <g class="tower">${tent(-24, -44)}${tent(0, -44)}${tent(24, -44)}${card('M-28 -76H28V-72H-28Z')}${tent(-12, -76)}${tent(12, -76)}${card('M-15 -108H15V-104H-15Z')}${tent(0, -108)}</g>
  <g class="fallen">${[[-26, -48, 12, 1], [-6, -47, -14, 0], [14, -49, 30, 1], [30, -47, -6, 0], [-40, 4, 24, 0], [-14, 10, -10, 1], [16, 5, 8, 0], [44, 9, -28, 1]].map(([x, y, r, red]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(1 .5)">${card('M-10 -14H10V14H-10Z')}${p('M0 -7L6 0 0 7 -6 0Z', red ? '#c9432e' : K)}</g>`).join('')}</g>${hit(-42, -142, 84, 146)}`;

const ball = `
  <g class="up">${l('M0 -148C6 -110 -6 -70 0 -20', 2, K)}${p('M0 -150C-42 -170 -38 -236 0 -238 38 -236 42 -170 0 -150Z', T)}${p('M-6 -150H6L9 -141H-9Z', T2)}${l('M-20 -204C-18 -216 -12 -222 -4 -224', 5, '#8fd0cb')}</g>
  <g class="weight">${p('M-20 0L-14 -22H14L20 0Z', K)}</g>${hit(-42, -242, 84, 244)}`;
const pipe = `${p('M423 -1400H437V22H423Z', K)}${p('M412 22H448L440 34H420Z', K)}`;
const rain = `<g class="rain">${Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 71) % 560 - 40} ${(i * 113) % 330 + 20}l-5 26" style="--d:${((i * 37) % 60) / 100}s"/>`).join('')}</g>`;

const cloth = `
  ${p('M-58 0L-50 -120H50L58 0Z', C)}<g class="cloth">${p('M-86 4C-80 -60 -74 -110 -54 -138 -30 -156 30 -156 54 -138 74 -110 80 -60 86 4 74 -8 66 8 52 2 38 -8 28 8 12 2 0 -8 -12 8 -28 2 -42 -8 -52 8 -66 2 -74 -4 -82 6 -86 4Z', '#6b4a8c')}${l('M-52 -130C-58 -80 -64 -40 -62 -6M-18 -146C-22 -90 -24 -40 -20 -6M22 -146C26 -90 24 -40 26 -6M54 -128C58 -80 62 -40 60 -6', 4, '#523570')}</g>`;

const place = (k, x, y, body, name) => `<g class="thing" data-k="${k}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${name}">${body}</g>`;
const NAMES = { button: 'ボタン', cat: 'ねこ', vase: 'ツボ', pic: '絵', win: '窓', fire: 'ろうそく', cards: 'トランプの塔', ball: 'ふうせん', man: '絵から出てきた人' };

export function draw(items) {
  const has = (k) => items.includes(k);
  if (has('cloth'))
    return `<g class="thing" data-k="cloth" transform="translate(240 400)" tabindex="0" role="button" aria-label="布をかけた物">${cloth}${hit(-86, -156, 172, 160)}</g><g class="thing under" data-k="button" transform="translate(240 400) scale(1.150)" tabindex="-1" role="button" aria-label="ボタン">${button}</g><g id="prints"></g>`;
  const mx = has('button') ? 112 : has('cat') ? 292 : 300;
  const alone = items.length === 1 ? 240 : 0;
  const one = (k, y, body) => (has(k) ? place(k, alone || X[k], y, body, NAMES[k]) : '');
  return `
    ${has('ball') ? pipe : ''}
    ${one('win', 138, win)}
    ${one('pic', 226, pic)}
    ${one('fire', 176, fire)}
    ${one('cards', 400, cards)}
    ${one('button', 400, alone ? `<g transform="scale(1.500)">${button}</g>` : button)}
    ${has('vase') ? `<g transform="translate(${X.vase} 400)">${p('M-32 0V-72H32V0Z', W)}${p('M8 0V-72H32V0Z', W2)}${p('M-38 -80H38V-70H-38Z', K)}</g>` : ''}
    ${has('pic') ? `<g class="puddle" transform="translate(${mx} 412)">${puddle}</g>` : ''}
    ${has('vase') ? `<g class="peek" transform="translate(${X.vase} 228)">${catPeek}</g>` : ''}
    ${one('vase', 320, `<g class="whole">${vaseBody}</g>${hit(-42, -92, 84, 96)}`)}
    ${has('vase') ? `<g class="peek" transform="translate(${X.vase} 234)">${p('M-20 -6C-20 -12 -8 -12 -8 -6V8C-8 14 -20 14 -20 8ZM8 -6C8 -12 20 -12 20 -6V8C20 14 8 14 8 8Z', K)}${l('M-16 6V11M-12 6V11M12 6V11M16 6V11', 1.6, C)}</g>` : ''}
    ${has('vase') ? `<g class="shards" transform="translate(${X.vase} 414)">${shards}</g>` : ''}
    ${one('ball', 400, ball)}
    ${has('cat') ? `<g class="thing catman" data-k="cat" tabindex="0" role="button" aria-label="${NAMES.cat}" style="--cx:${X.cat}px;--vx:${X.vase}px"><g class="sleep">${catSleep}</g><g class="sit">${catSit}</g>${hit(-46, -84, 92, 90)}</g>` : ''}
    <g class="night">${p('M-1400 -1400H2000V1800H-1400Z', '#120a22', 'opacity=".58"')}</g>
    ${has('pic') ? `<g class="man" data-from="${X.pic}" style="--mx:${mx}px;--px:${X.pic}px"><g class="thing" data-k="man" tabindex="0" role="button" aria-label="${NAMES.man}">${man}</g></g>` : ''}
    ${has('win') ? wind : ''}${has('ball') ? rain : ''}<g id="prints"></g>`;
}
/** さわったあとに残る、黒い手形 */
export const print = (x, y, r) => `<g class="print" transform="translate(${x} ${y}) rotate(${r}) scale(.62)"><path d="M-16 6C-18 -4 -12 -8 0 -8S18 -4 16 8 8 24 0 24 -14 18 -16 6ZM-20 -2C-26 -8 -34 -14 -30 -18S-20 -12 -15 -6ZM-14 -12C-18 -22 -20 -34 -15 -35S-8 -22 -7 -12ZM-4 -12C-6 -26 -5 -40 0 -40S6 -26 5 -12ZM8 -11C9 -24 12 -36 17 -34S17 -20 14 -9ZM17 -5C21 -14 26 -24 30 -21S25 -4 20 1Z"/></g>`;
