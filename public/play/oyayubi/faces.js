/* となりの人の目と、本をおさえる親指。インクの黒と、その朝の色だけでかく */
export const INK = '#1d1a20';
export const RED = '#df3f2a';
export const PAPER = '#f5ead0';
/** 朝ごとの色: ground=まわり、skin=顔と指 */
export const TINT = {
  mon: { ground: '#4f7f9b', skin: '#b9d2db' },
  tue: { ground: '#e39a2d', skin: '#fbdc9a' },
  wed: { ground: '#6d9a63', skin: '#cfe0b4' },
  thu: { ground: '#4a3c6b', skin: '#2b2340' },
  fri: { ground: '#d8705c', skin: '#f8c9ae' },
};

/** 目1つ。x,y=まんなか、w,h=半分の大きさ */
const eye = (id, x, y, w, h, o) => `<g transform="translate(${x} ${y})"><clipPath id="${id}"><path d="M${-w} 0Q${-w * 0.5} ${-h * 1.25} 0 ${-h}T${w} 0Q${w * 0.5} ${h * 1.05} 0 ${h * 0.9}T${-w} 0Z"/></clipPath>
<g clip-path="url(#${id})"><rect x="${-w}" y="${-h * 1.4}" width="${w * 2}" height="${h * 2.8}" fill="#fffaf0"/><g class="iris"><circle r="${o.r}" fill="${INK}"/><circle cx="${-o.r * 0.32}" cy="${-o.r * 0.36}" r="${o.r * 0.24}" fill="#fffaf0"/></g>
<g class="lid"><path d="M${-w - 8} ${-h * 4}H${w + 8}V0Q0 ${h * 0.5} ${-w - 8} 0Z" fill="${o.skin}"/><path d="M${-w - 8} 0Q0 ${h * 0.5} ${w + 8} 0" fill="none" stroke="${INK}" stroke-width="${o.line}"/>${o.lash ?? ''}</g></g>
<path d="M${-w * 0.8} ${h * 0.55}Q0 ${h * 1.3} ${w * 0.8} ${h * 0.55}" fill="none" stroke="${INK}" stroke-width="${o.under ?? 2.5}" stroke-linecap="round"/></g>`;
const ln = (d, w = 3, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fl = (d, c = INK) => `<path d="${d}" fill="${c}"/>`;

const WHO = {
  mon: (t) => ({
    r: 15, w: 40, h: 21,
    s: `${fl('M-700 -40H1100V26C300 10 250 18 210 34 160 2 60 6 -700 34Z')}${eye('m1', 122, 92, 40, 21, { r: 15, skin: t.skin, line: 7 })}${eye('m2', 278, 92, 40, 21, { r: 15, skin: t.skin, line: 7 })}
<g class="brow">${fl('M68 62L74 42 160 46 170 60 118 57Z')}</g><g class="brow two">${fl('M332 62L326 42 240 46 230 60 282 57Z')}</g>
${ln('M88 126Q120 140 152 126', 3)}${ln('M248 126Q280 140 312 126', 3)}${ln('M186 100Q178 140 166 158', 4)}<circle cx="338" cy="134" r="5" fill="${INK}"/>${ln('M34 70L20 82M34 86L18 92', 3)}`,
  }),
  tue: (t) => ({
    r: 21, w: 37, h: 30,
    s: `${eye('t1', 122, 98, 37, 30, { r: 21, skin: t.skin, line: 5 })}${eye('t2', 278, 98, 37, 30, { r: 21, skin: t.skin, line: 5 })}
${ln('M84 98L70 88M88 86L77 74M96 76L88 63', 4)}${ln('M316 98L330 88M312 86L323 74M304 76L312 63', 4)}
<g class="brow">${ln('M92 58Q120 46 150 56', 5)}</g><g class="brow two">${ln('M308 58Q280 46 250 56', 5)}</g>
${fl('M-700 -40H1100V44H380L366 58 344 42 318 60 296 41 268 58 244 40 214 57 190 40 160 59 138 41 108 58 84 42 56 60 34 44H-700Z')}${fl('M-20 20Q36 70 26 170H-700V20Z')}${fl('M420 20Q364 70 374 170H1100V20Z')}
<rect x="300" y="14" width="70" height="13" rx="6" fill="${RED}" transform="rotate(12 335 20)"/>${[[74, 140], [88, 147], [101, 139], [300, 139], [313, 147], [327, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${INK}"/>`).join('')}${ln('M196 136Q202 142 209 136', 4)}`,
  }),
  wed: (t) => ({
    r: 11, w: 30, h: 16,
    s: `${fl('M-700 -40H1100V8Q400 -2 384 30 362 12 336 26 312 4 284 22 256 0 228 20 200 0 172 20 144 0 116 22 88 4 64 26 38 12 16 30 0 -2 -700 8Z', '#fffaf0')}${ln('M16 30Q38 12 64 26 88 4 116 22 144 0 172 20 200 0 228 20 256 0 284 22 312 4 336 26 362 12 384 30', 4)}
${eye('w1', 126, 78, 30, 16, { r: 11, skin: t.skin, line: 4 })}${eye('w2', 274, 78, 30, 16, { r: 11, skin: t.skin, line: 4 })}
<g class="brow">${ln('M88 52Q120 38 154 48', 4)}</g><g class="brow two">${ln('M312 52Q280 38 246 48', 4)}</g>
${ln('M76 74L58 66M76 82L56 82M78 90L60 98M324 74L342 66M324 82L344 82M322 90L340 98M150 36Q200 30 250 36', 2.5)}
<circle cx="122" cy="122" r="37" fill="#fffaf0" fill-opacity=".45" stroke="${RED}" stroke-width="7"/><circle cx="278" cy="122" r="37" fill="#fffaf0" fill-opacity=".45" stroke="${RED}" stroke-width="7"/>${ln('M159 116Q200 100 241 116', 7, RED)}${ln('M86 112L30 92M314 112L370 92', 6, RED)}`,
  }),
  thu: (t) => ({
    r: 12, w: 38, h: 15,
    s: `${eye('h1', 126, 94, 38, 15, { r: 12, skin: t.skin, line: 0, under: 0 })}${eye('h2', 274, 94, 38, 15, { r: 12, skin: t.skin, line: 0, under: 0 })}
<g class="brow"></g><g class="brow two"></g>${fl('M-140 62Q200 20 540 62Q200 92 -140 62Z')}${fl('M-20 62Q0 -40 40 -60H360Q400 -40 420 62Z')}${fl('M-6 40Q200 14 406 40L408 56Q200 32 -8 56Z', RED)}${fl('M-20 170L110 132 200 158 290 132 420 170Z')}${ln('M110 132L200 158 290 132', 3, '#6b5a94')}`,
  }),
  fri: (t) => ({
    r: 25, w: 36, h: 34,
    s: `${eye('f1', 132, 112, 36, 34, { r: 25, skin: t.skin, line: 5 })}${eye('f2', 268, 112, 36, 34, { r: 25, skin: t.skin, line: 5 })}
<g class="brow">${ln('M104 66Q126 54 152 62', 7)}</g><g class="brow two">${ln('M296 66Q274 54 248 62', 7)}</g>${ln('M192 146Q200 152 208 146', 4)}${fl('M40 170Q14 20 120 -6L132 -40 150 -8 172 -34 180 -12Q386 -30 360 170 356 76 326 48 250 26 196 50 110 26 74 52 44 80 40 170Z')}`,
  }),
};

/** 顔の帯。まわりまで色がつづく */
export function face(id) {
  const t = TINT[id];
  const w = WHO[id](t);
  const head = id === 'fri' ? `<path d="M44 170Q20 24 200 14 380 24 356 170Z" fill="${t.skin}"/>` : `<rect x="-700" y="-60" width="1800" height="260" fill="${t.skin}"/>`;
  return `<svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid" data-who="${id}">${head}${w.s}</svg>`;
}
/** pose: x,y=黒目の向き(-1..1)、o=目のひらき(0..1)、b=まゆの上がり、c=右だけ上がる */
export function pose(el, id, { x, y, o, b = 0, c = 0 }) {
  const w = WHO[id](TINT[id]);
  el.querySelectorAll('.iris').forEach((g) => g.setAttribute('transform', `translate(${(x * (w.w - w.r * 0.75)).toFixed(1)} ${(y * (w.h - w.r * 0.45)).toFixed(1)})`));
  el.querySelectorAll('.lid').forEach((g) => g.setAttribute('transform', `translate(0 ${(w.h * (0.95 - 2.25 * o)).toFixed(1)})`));
  el.querySelectorAll('.brow').forEach((g, i) => g.setAttribute('transform', `translate(0 ${(-10 * b - (i ? 9 * c : 0)).toFixed(1)})`));
}

/** 親指。先が (0,0) で下へのびる。単位は em。太さ 2.6 */
export function thumb(id) {
  const t = TINT[id];
  const skin = id === 'thu' ? '#17141c' : t.skin;
  const line = id === 'thu' ? '#6b5a94' : INK;
  const nail = { mon: '#e4eef0', tue: RED, wed: '#eef4df', thu: null, fri: '#fde3d3' }[id];
  const more = { mon: 'M-.7 3.5Q0 3.8 .7 3.5M-.75 4Q0 4.35 .75 4', tue: 'M-.6 3.6Q0 3.85 .6 3.6', wed: 'M-.7 2.9Q0 3.15 .7 2.9M-.8 3.4Q0 3.7 .8 3.4M-.8 3.9Q0 4.2 .8 3.9M-.7 4.4Q0 4.65 .7 4.4', thu: 'M-.9 1.5V6M.9 1.5V6', fri: 'M-1.27 3.1H1.27M-1.27 5H1.27M-.4 3.1V5M.4 3.1V5M-.2 3.8H.2M-.2 4.3H.2' }[id];
  return `<svg viewBox="-3 -.2 6 18" style="width:6em;height:18em" aria-hidden="true"><path d="M-1.28 1.5C-1.28 -.35 1.28 -.35 1.28 1.5V5.6C1.3 8 2.6 9 2.7 12V18H-2.7V12C-2.6 9 -1.35 8 -1.28 5.6Z" fill="${skin}" stroke="${line}" stroke-width=".13"/>${nail ? `<path d="M-.72 1.45C-.72 .35 .72 .35 .72 1.45V1.95Q0 2.35 -.72 1.95Z" fill="${nail}" stroke="${line}" stroke-width=".08"/>` : ''}<path d="${more}" fill="none" stroke="${line}" stroke-width=".08" stroke-linecap="round"/></svg>`;
}
