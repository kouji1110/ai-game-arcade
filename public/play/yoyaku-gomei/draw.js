// 7人と旅館の絵。人は 240×240 の胸から上で、頭の中心は (120, 96)。
export const INK = '#22161f';
export const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
export const L = (d, s, w, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
export const E = (x, y, rx, ry, f, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${more}/>`;
export const R = (x, y, w, h, f, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
export const G = (t, s, cls = '') => `<g transform="${t}" class="${cls}">${s}</g>`;
export const T = (x, y, s, size, f = INK, more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" text-anchor="middle" fill="${f}" ${more}>${s}</text>`;
export const leaf = (x, y, s = 1, a = 0, f = '#5f9c3a') => G(`translate(${x} ${y}) rotate(${a}) scale(${s})`, P('M0-18C16-12 18 6 0 20C-18 6-16-12 0-18Z', f) + L('M0-12V26M0 0l7-5M0 6l-7-5', '#2f5a26', 2));

export const COAT = ['#ffd400', '#2f5d8c', '#d2557a', '#3f8a5c', '#3d9aa5', '#ee7b30', '#8f7a35'];
const SKIN = ['#f4c9a2', '#dca27a', '#f7d3b4', '#e8b388', '#f1c7a3', '#f9d6b6', '#f2bd97'];
const SHADE = ['#dfa67c', '#bf8258', '#e6ab88', '#cb9066', '#d9a37d', '#e8b08c', '#d99b73'];

/** 目と口。mood: calm / talk / worry / glad / sleep / shock */
export function eyes(mood, { dx = 17, y = 98, r = 4.2, tall = 1.2, look = 0 }) {
  if (mood === 'sleep' || mood === 'bliss') return L(`M${120 - dx - 7} ${y}q7 6 14 0M${120 + dx - 7} ${y}q7 6 14 0`, INK, 3.4);
  if (mood === 'glad') return L(`M${120 - dx - 7} ${y + 2}q7-8 14 0M${120 + dx - 7} ${y + 2}q7-8 14 0`, INK, 3.4);
  if (mood === 'shock') return E(120 - dx, y, r + 4, r + 5, '#fff') + E(120 + dx, y, r + 4, r + 5, '#fff') + E(120 - dx, y, 2.6, 2.8, INK) + E(120 + dx, y, 2.6, 2.8, INK);
  return E(120 - dx + look, y, r, r * tall, INK) + E(120 + dx + look, y, r, r * tall, INK);
}
export function mouth(mood, y, w = 10) {
  if (mood === 'talk') return P(`M${120 - w} ${y - 3}q${w} 4 ${2 * w} 0q-2 15-${w} 15t-${w}-15Z`, '#7c2630') + P(`M${120 - w * 0.55} ${y + 8}q${w * 0.55}-6 ${w * 1.1} 0q-${w * 0.5} 6-${w * 1.1} 0Z`, '#e58a86');
  if (mood === 'worry') return L(`M${120 - w} ${y + 3}q${w * 0.5}-6 ${w} -1t${w}-2`, INK, 3.2);
  if (mood === 'shock') return E(120, y + 3, 5.5, 7.5, '#7c2630');
  if (mood === 'glad' || mood === 'bliss') return L(`M${120 - w} ${y - 2}q${w} 11 ${2 * w} 0`, INK, 3.2);
  return L(`M${120 - w * 0.7} ${y}q${w * 0.7} 4 ${w * 1.4} 0`, INK, 3.2);
}
const ears = (i, w, y = 100) => E(120 - w, y, 8, 11, SKIN[i]) + E(120 + w, y, 8, 11, SKIN[i]) + E(120 - w - 1, y, 3.4, 6, SHADE[i]) + E(120 + w + 1, y, 3.4, 6, SHADE[i]);
const blush = (c = '#ef9a86') => E(92, 113, 8, 5, c, 'opacity=".55"') + E(148, 113, 8, 5, c, 'opacity=".55"');

const HEADS = {
  // 幹事: 丸めの頭、片がわに流した髪
  0: (m) => ears(0, 44) + P('M77 92C77 58 95 48 120 48S163 58 163 92C163 124 146 142 120 142S77 124 77 92Z', SKIN[0]) + P('M73 94C68 56 92 36 122 37C154 38 172 62 166 94C160 88 157 80 155 72C140 78 112 76 98 64C96 78 86 84 73 94Z', '#3a2b2e') + L('M96 84q7-4 14-1M130 83q7-3 14 1', '#3a2b2e', 4) + eyes(m, {}) + L('M120 101q-4 9 2 10', SHADE[0], 3) + blush() + mouth(m, 123),
  // ゲン: 角ばった頭、手ぬぐい、白いまゆ
  1: (m) => ears(1, 46, 98) + P('M76 78Q76 50 120 50T164 78L161 122Q156 146 120 147T79 122Z', SKIN[1]) + P('M70 100C66 84 70 76 77 72L80 96ZM170 100C174 84 170 76 163 72L160 96Z', '#f3f0ea') + P('M73 76Q120 58 167 76L166 60Q120 40 74 60Z', '#fff') + L('M80 66l12 9M100 58l13 12M122 56l13 12M144 59l12 11', '#3569a8', 4) + P('M164 62l18-10-4 13 14 1-17 11-11-2Z', '#fff') + L('M88 90q11-9 21-1M131 89q10-8 21 1', '#fffdf6', 8) + eyes(m, { y: 101, r: 3.6, tall: 1 }) + L('M83 112q5 5 3 10M157 112q-5 5-3 10', SHADE[1], 3) + P('M111 100Q108 118 113 119Q120 123 127 119Q132 118 129 100Z', SHADE[1]) + L('M97 124q8-3 10 5M143 124q-8-3-10 5', SHADE[1], 3) + mouth(m, 133, 11),
  // マチ: 大きなパーマ、口べに、耳かざり
  2: (m) => [[78, 66, 24], [98, 44, 26], [128, 38, 28], [156, 54, 25], [170, 82, 23], [70, 94, 22], [72, 120, 18], [170, 112, 20]].map(([x, y, r]) => E(x, y, r, r, '#7b3f63')).join('') + P('M79 92C79 64 96 56 120 56S161 64 161 92C161 126 144 143 120 143S79 126 79 92Z', SKIN[2]) + [[92, 60, 16], [114, 54, 17], [138, 58, 17], [154, 72, 12], [83, 76, 11]].map(([x, y, r]) => E(x, y, r, r, '#8e4d74')).join('') + L('M95 84q8-6 15-1M131 83q8-5 15 1', '#5e2d4a', 3.4) + eyes(m, { r: 4.4 }) + L('M96 94l-6-4M144 94l6-4', INK, 3) + L('M118 104q-4 7 3 7', SHADE[2], 3) + blush('#f08a90') + (m === 'talk' || m === 'shock' ? mouth(m, 122, 11) : P('M107 123q6-6 13-2q7-4 13 2q-6 9-13 9t-13-9Z', '#c8324a')) + E(75, 126, 5.5, 5.5, '#ffd400') + E(165, 126, 5.5, 5.5, '#ffd400'),
  // ヒロ: 長い顔、ねぐせ、ねむい目
  3: (m) => ears(3, 40, 98) + P('M81 84C81 58 98 46 120 46S159 58 159 84C159 104 158 122 150 134C142 148 98 148 90 134C82 122 81 104 81 84Z', SKIN[3]) + P('M77 92C70 66 78 46 92 40L88 24 106 34 116 18 126 33 146 24 145 40C164 46 170 68 163 92C158 84 156 76 154 70L141 74 134 63 122 74 109 64 100 75 88 70C84 78 82 84 77 92Z', '#b5793a') + L('M93 86h15M132 86h15', '#8a5826', 4) + eyes(m, { y: 99, r: 4, tall: 1 }) + (['calm', 'talk', 'worry'].includes(m) ? P('M94 90h18v6q-9-3-18 1ZM128 90h18v7q-9-4-18-1Z', SKIN[3]) + L('M95 96q9-3 17 0M128 96q8-3 17 0', INK, 3) : '') + L('M121 101q5 11-3 12', SHADE[3], 3) + `<g fill="#a87850" opacity=".8">${[[104, 132], [111, 136], [120, 137], [129, 136], [136, 132], [99, 126], [141, 126]].map(([x, y]) => E(x, y, 1.6, 1.6, '#96653f')).join('')}</g>` + mouth(m, 124),
  // フミ: まっすぐなおかっぱ、めがね、細いあご
  4: (m) => P('M70 74C70 42 96 32 120 32S170 42 170 74V136H70Z', '#24324a') + P('M80 88C80 62 98 54 120 54S160 62 160 88C160 116 142 136 120 148C98 136 80 116 80 88Z', SKIN[4]) + P('M76 90V68C80 46 100 42 120 42S160 46 164 68V90L158 78H82Z', '#24324a') + L('M97 85h13M130 85h13', '#24324a', 3.4) + eyes(m, { y: 101, r: 3.8 }) + `<g fill="#ffffff44" stroke="${INK}" stroke-width="3.4"><circle cx="102" cy="101" r="14"/><circle cx="138" cy="101" r="14"/></g>` + L('M116 100q4-3 8 0', INK, 3.4) + L('M121 108q-4 6 1 7', SHADE[4], 3) + mouth(m, 127, 8),
  // ナオ: 小さな顔、高い位置のポニーテール、ヘアピン
  5: (m) => P('M146 52C176 22 206 48 196 88C192 108 184 118 178 124C182 100 172 82 150 72Z', '#4a2f2a') + ears(5, 38, 102) + P('M82 98C82 70 98 58 120 58S158 70 158 98C158 124 142 140 120 142S82 124 82 98Z', SKIN[5]) + P('M77 104C70 66 88 42 120 42S170 66 163 104C158 96 156 90 154 84C146 86 136 82 130 74C122 84 100 90 88 86C84 92 82 98 77 104Z', '#5b3a33') + E(150, 58, 9, 9, '#ee7b30') + R(82, 76, 20, 5, '#ffd400', 2.5, 'transform="rotate(-18 92 78)"') + L('M95 92q7-3 12 0M133 92q6-3 12 0', '#4a2f2a', 3) + eyes(m, { y: 105, r: 5, tall: 1.25, dx: 18 }) + (m === 'sleep' || m === 'glad' || m === 'bliss' ? '' : E(104, 102, 1.7, 1.7, '#fff') + E(140, 102, 1.7, 1.7, '#fff')) + L('M120 113l1 3', SHADE[5], 3) + blush() + mouth(m, 126, 8),
  // ゴロ: 大きな丸い顔、うすい髪、小さなひげ、汗
  6: (m) => ears(6, 55, 102) + E(120, 100, 54, 50, SKIN[6]) + P('M69 88C68 58 90 42 120 42S172 58 171 88C164 78 160 70 146 66Q120 56 94 66C80 70 76 78 69 88Z', '#5d5348') + P('M94 66Q120 52 146 66Q120 60 94 66Z', SKIN[6]) + L('M90 87q8-6 15-2M135 85q8-4 15 2', '#5d5348', 4) + eyes(m, { y: 100, r: 3.2, tall: 1, dx: 20 }) + E(120, 110, 9, 7, SHADE[6]) + P('M106 121q7-6 14-2q7-4 14 2q-7 4-14 1q-7 3-14-1Z', '#5d5348') + mouth(m, 131, 9) + P('M160 66q8 11 0 15q-8-4 0-15Z', '#9fd6ea') + P('M172 82q6 9 0 12q-6-3 0-12Z', '#9fd6ea') + blush('#ec8f78'),
};
const W = [44, 60, 56, 52, 46, 44, 66];
/** 着ているもの: 旅館のゆかたと、色ちがいのはおり */
function body(i) {
  const w = W[i];
  const l = 120 - w - 22;
  const r = 120 + w + 22;
  return P('M103 132H137V164H103Z', SHADE[i]) + P(`M${l} 246C${l - 2} 190 ${l + 10} 172 100 158L120 176 140 158C${r - 10} 172 ${r + 2} 190 ${r} 246Z`, '#f4efe2') + `<g stroke="#8fa9bd" stroke-width="3">${[-28, -14, 0, 14, 28].map((d) => `<path d="M${120 + d} ${182 + Math.abs(d) * -0.4}V246"/>`).join('')}</g>` + P('M98 156L122 184 116 246H104L92 162ZM142 156L112 200 118 246H138L150 162Z', '#e2dac6') + P(`M${l} 246C${l - 2} 190 ${l + 10} 172 98 157C96 190 94 220 96 246ZM${r} 246C${r + 2} 190 ${r - 10} 172 142 157C144 190 146 220 144 246Z`, COAT[i]) + (i === 0 ? P('M80 168L98 158 166 240H142Z', '#fff') + `<g transform="translate(126 206) rotate(50)">${T(0, 7, '幹事', 20)}</g>` : '');
}
const hand = (i, x, y, a = 0) => G(`translate(${x} ${y}) rotate(${a})`, E(0, 0, 13, 11, SKIN[i]) + L('M-4 6v-5M3 6v-5', SHADE[i], 2.4));
const arm = (i, d) => L(d, COAT[i], 27) + L(d, '#0000001c', 27);
/** 上げた手: そで、うで、手 */
const raise = (i, sx, sy, hx, hy, a = 0) => L(`M${(sx + hx) / 2} ${(sy + hy) / 2}L${hx} ${hy}`, SKIN[i], 15) + arm(i, `M${sx} 238L${sx + (hx - sx) * 0.35} ${sy}`) + hand(i, hx, hy, a);
export const mikan = (x, y) => E(x, y, 13, 11, '#f39322') + E(x, y - 8, 3, 2, '#4d7f35');
/** しぐさ。TICS と同じ順 */
const TIC = {
  1: [() => arm(1, 'M52 224Q90 200 150 212') + arm(1, 'M188 224Q150 196 92 214') + hand(1, 160, 210), () => arm(1, 'M60 232L106 186') + hand(1, 112, 172) + R(98, 148, 30, 30, '#5a7d63', 6) + L('M102 156h22', '#7ea287', 3), () => raise(1, 194, 168, 171, 114, -20)],
  2: [() => raise(2, 196, 152, 178, 84, -30), () => arm(2, 'M52 234L98 214') + arm(2, 'M188 234L142 214') + mikan(120, 204) + P('M104 210q-12 4-10 16q8-2 14-10Z', '#f7b45c') + hand(2, 104, 210) + hand(2, 137, 210), () => arm(2, 'M52 234L104 190') + arm(2, 'M188 234L136 190') + hand(2, 111, 180) + hand(2, 130, 184)],
  3: [() => raise(3, 190, 182, 134, 134, -20), () => raise(3, 192, 176, 164, 134, -40), () => mikan(158, 226) + mikan(156, 206) + mikan(159, 187) + arm(3, 'M192 240L184 196') + hand(3, 170, 172)],
  4: [() => raise(4, 186, 166, 158, 108, -30), () => R(72, 196, 48, 36, '#fff', 3, 'transform="rotate(-8 96 214)"') + L('M82 208l28-4M83 216l28-4', '#9aa6b2', 3) + arm(4, 'M188 238L142 212') + hand(4, 132, 206) + L('M126 208l-14 6', INK, 4) + hand(4, 78, 222), () => arm(4, 'M54 236L98 212') + arm(4, 'M186 236L142 212') + P('M102 200l18-10 18 10-18 12Z', '#fff') + L('M120 190v22', '#c93a26', 3) + hand(4, 100, 208) + hand(4, 140, 208)],
  5: [() => arm(5, 'M58 238L100 206') + R(98, 172, 26, 44, '#22161f', 5) + R(101, 177, 20, 32, '#8ad0f0', 2) + hand(5, 104, 208), () => raise(5, 58, 158, 88, 88, 30), () => arm(5, 'M186 238L144 204') + hand(5, 134, 190, -20) + L('M126 182v-7M132 180v-8M138 181v-7', SKIN[5], 5) + L('M126 174v-1M132 171v-1M138 173v-1', '#ee7b30', 4)],
  6: [() => P('M150 62l30-8 8 20-32 8Z', '#fff') + L('M156 66l24-6', '#8fb9d4', 3) + raise(6, 204, 150, 180, 78, -20), () => arm(6, 'M46 236L104 218') + arm(6, 'M194 236L136 218') + hand(6, 112, 216) + hand(6, 130, 216), () => arm(6, 'M46 236L104 206') + arm(6, 'M194 236L136 206') + G('rotate(-24 120 200)', hand(6, 116, 198) + hand(6, 126, 206))],
};
/** 胸から上。頭をさげる・うでを組むは、頭も少し動く */
export function person(i, { mood = 'calm', tic = -1 } = {}) {
  const bow = i === 6 && tic === 1 ? 'translate(0 14) rotate(5 120 120)' : i === 3 && tic === 0 ? 'rotate(-4 120 150)' : '';
  const m = i === 3 && tic === 0 ? 'shock' : mood;
  const head = HEADS[i](m === 'shock' && mood !== 'shock' ? 'sleep' : m);
  return body(i) + G(bow, head) + (tic >= 0 && TIC[i] ? TIC[i][tic]() : '');
}
export const headOnly = (i, mood = 'calm') => HEADS[i](mood);
/** 名札に使う、小さな顔 */
export const chip = (i, { mood = 'calm', out = '' } = {}) => `<svg viewBox="52 20 144 144" aria-hidden="true">${G('', body(i) + HEADS[i](out ? 'sleep' : mood))}${out === 'night' ? leaf(122, 62, 1.15, -12) : ''}</svg>`;

/** くつ箱のくつ、1足。山の旅館はポスターの赤いスリッパ、雪の駅は長ぐつ。いなくなった人のは、ない */
const PAIR = {
  ryokan: (f) => `<g transform="translate(${f > 0 ? 37 : 35} 0) scale(${f} 1)"><path d="M0 22C0 5 8 0 18 0S35 6 35 24 32 54 32 68 28 92 18 92 4 82 4 68 0 42 0 22z" fill="#6d1219"/><path d="M5 40C16 32 24 32 31 40 31 52 28 58 28 69S25 87 18 87 8 79 8 69 5 52 5 40z" fill="#a3262b"/><path d="M0 22C0 5 8 0 18 0S35 6 35 24Q35 40 33 52 17 36 2 52 0 36 0 22z" fill="#c22b2e"/><path d="M6 18Q8 6 17 5" fill="none" stroke="#e8706a" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="26" r="5" fill="#dfae48"/></g>`,
  eki: (f) => `<g transform="translate(${f > 0 ? 37 : 35} 0) scale(${f} 1)"><path d="M6 0H28V52Q36 58 36 74 36 92 20 92H6Z" fill="#8f1f1a"/><path d="M6 0H28V46Q35 56 35 70 34 84 20 84H6Z" fill="#d5402b"/><path d="M6 0H28V12H6Z" fill="#f3e2b4"/><path d="M6 84H35V92H6Z" fill="#22161f"/></g>`,
};
const GONE = { ryokan: `<g transform="translate(36 50)">${leaf(0, 0, 2.3, 62, '#8fbf4d')}</g>`, eki: '<path d="M4 78Q14 66 36 68T70 76Q74 90 38 90T4 78Z" fill="#bfe0f2"/><path d="M26 60l24 6-24 7Z" fill="#ee7b30"/><circle cx="16" cy="60" r="5" fill="#22161f"/><circle cx="60" cy="58" r="5" fill="#22161f"/>' };
export const shoes = (place, state) => (state === 'foe' ? GONE[place] : state === 'none' ? '' : PAIR[place](-1) + PAIR[place](1));

/** たぬきのしっぽ。根もとが (0,0)、上へのびる */
export const tail = (s = 1, a = 0) => G(`scale(${s}) rotate(${a})`, P('M-9 4C-24-14-34-42-20-68C-12-84 12-88 22-70C36-44 24-12 10 4Z', '#8d6039') + P('M-24-58C-20-84 12-90 23-68C26-60 27-52 26-46C16-56 10-44 0-52C-8-44-16-56-26-46C-27-50-26-54-24-58Z', '#3b2a24') + L('M-14-26q4 6 2 12M8-32q6 6 3 14', '#6f4828', 3));

/* ---------- 場面。390×300 ---------- */
export const svg = (inner, label = '', box = '0 0 390 300', fit = 'xMidYMax meet') => `<svg viewBox="${box}" preserveAspectRatio="${fit}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;
/** 宴会場。どんな形の画面でも足りるように、左右と上を広く描く */
function hall() {
  // 金箔の屏風。箔は、ます目に貼ってある
  const fold = (x, up) => P(`M${x} ${up ? 60 : 70}L${x + 62} ${up ? 70 : 60}V214L${x} ${up ? 214 : 222}Z`, up ? '#dfae48' : '#d19f3b') + [0, 1, 2, 3, 4].map((k) => R(x + (k * 31) % 62, 72 + k * 29, 31, 29, k % 2 ? '#ffe28c' : '#96601a', 0, 'opacity=".2"')).join('') + L(`M${x + 31} 64V218M${x} ${up ? 101 : 100}h62M${x} 130h62M${x} 159h62M${x} 188h62`, '#f3d684', 1.1);
  // 屏風の上の欄間: 格子と、まるい窓が1つ
  const ranma = R(-500, -700, 1400, 700, '#0b4648') + R(-500, -34, 1400, 34, '#072f31') + R(-500, -190, 1400, 14, '#072f31') + Array.from({ length: 44 }, (_, k) => R(-490 + k * 32, -176, 5, 142, '#072f31')).join('') + `<g class="mado">${E(195, -105, 56, 56, '#072f31') + E(195, -105, 48, 48, '#f3e2b4') + leaf(192, -108, 1.7, 28, '#8fbf4d')}</g>`;
  return ranma + R(-500, 0, 1400, 300, '#125a5b') + R(-500, 0, 1400, 26, '#072f31') + `<g>${[-420, -210, 410, 620].map((x) => R(x, 0, 12, 220, '#072f31')).join('')}</g>` +
    [-390, -180, 440, 650].map((x) => R(x, 44, 160, 150, '#fdf0cf', 3) + L(`M${x + 53} 44v150M${x + 107} 44v150M${x} 94h160M${x} 144h160`, '#0b4648', 3)).join('') +
    [0, 1, 2, 3, 4, 5].map((k) => fold(10 + k * 62, k % 2 === 0)).join('') + L('M24 150q40-40 90-18t92-14 80 6 84-20', '#8a5a14', 5, 'opacity=".5"') + E(306, 104, 22, 22, '#fff3cf') + P('M40 206q20-46 34-10q16-40 34 8Z', '#5f7a3c', 'opacity=".8"') +
    R(-500, 214, 1400, 90, '#b8a35c') + L('M-500 214H900', '#8d7a40', 4);
}
/** 手前の長いおぜん */
const desk = () => R(-500, 266, 1400, 40, '#8c1c22') + R(-500, 262, 1400, 9, '#c22b2e') +
  [-300, -110, 62, 330, 520, 700].map((x) => E(x, 262, 26, 6, '#f7f2e6') + E(x, 259, 18, 4.5, '#e9b36a') + R(x + 34, 244, 12, 19, '#5a7d63', 3)).join('') + G('translate(292 256)', mikan(-10, 0) + mikan(12, 0) + mikan(1, -13));
export const hallScene = (i, o) => svg(hall() + G('translate(75 24)', person(i, o)) + desk());
export const roomScene = () => svg(hall() + desk());

/** 頭の上の印。hit はっとした／knew もうそう思っていた／calm まだ決めかねている */
const MARK = {
  hit: P(Array.from({ length: 20 }, (_, k) => { const r = k % 2 ? 15 : 21; const a = (k / 20) * 2 * Math.PI; return `${k ? 'L' : 'M'}${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`; }).join('') + 'Z', '#ffe500') + T(0, 9, '！', 25),
  knew: R(-21, -13, 42, 26, '#fff', 13) + P('M-5 11h10l-5 9Z', '#fff') + T(0, 6, 'うん', 15),
  calm: R(-17, -13, 34, 24, '#fff', 12) + P('M-5 9h10l-5 9Z', '#fff') + [-7, 0, 7].map((x) => E(x, 0, 2.2, 2.2, INK)).join(''),
};
const drop = (x, y, s = 1) => G(`translate(${x} ${y}) scale(${s})`, P('M0-10Q9 3 0 9Q-9 3 0-10Z', '#8fd4f2'));
/** 座がざわつく: 言われた人が手前。ほかの人は両わきで、頭の上に印が出る。list: [{ i, state }] */
export const stirWith = (room, who, front) => (x, list) => {
  const half = Math.ceil(list.length / 2);
  const seat = (k) => { const left = k < half; const n = left ? half : list.length - half; const j = left ? k : k - half; const gap = n > 2 ? 40 : 56; return left ? 30 + j * gap + (n === 1 ? 26 : 0) : 360 - (n - 1 - j) * gap - (n === 1 ? 26 : 0); };
  const put = (i, cx, s, mood) => G(`translate(${(cx - 120 * s).toFixed(1)} ${(270 - 246 * s).toFixed(1)}) scale(${s})`, who(i, { mood }));
  const rays = `<g class="flash" fill="#fff">${Array.from({ length: 30 }, (_, k) => { const a = (k / 30) * 2 * Math.PI; const w = 0.018 + (k % 3) * 0.01; const r = 118 + (k % 4) * 14; const at = (d, q) => `${(195 + d * Math.cos(q)).toFixed(0)} ${(150 + d * Math.sin(q)).toFixed(0)}`; return `<path d="M${at(r, a)}L${at(1100, a - w)}L${at(1100, a + w)}Z"/>`; }).join('')}</g>`;
  return svg(room() + rays + list.map(({ i, state }, k) => put(i, seat(k), 0.5, { hit: 'shock', knew: 'talk', calm: 'calm' }[state])).join('') +
    `<g class="shake">${put(x, 195, 0.82, 'worry')}${drop(142, 128)}${drop(252, 118, 1.2)}${drop(258, 150, 0.8)}</g>` + front() +
    list.map(({ state }, k) => G(`translate(${seat(k)} ${k % 2 ? 142 : 152})`, `<g class="mark" style="animation-delay:${(0.25 + k * 0.13).toFixed(2)}s">${MARK[state]}</g>`)).join(''));
};
/** 7人がならんだところ。だれが何かは描かない（今日の宴会の絵） */
export const lineWith = (room, who) => (mood) => svg(room() + Array.from({ length: 7 }, (_, k) => G(`translate(${-18 + k * 52} ${k % 2 ? 122 : 114}) scale(.48)`, who(k, { mood }))).join(''), '', '0 60 390 137', 'xMidYMid slice');

/** 高い空の雪 */
const sky = (n) => Array.from({ length: n * 5 }, (_, k) => E(((k * 131) % 1390) - 500, -10 - ((k * 61) % 440), 2, 2, '#fff')).join('');

/** おかみ */
function okami(mood) {
  return P('M103 132H137V164H103Z', '#e3ad8a') + P('M58 246C54 190 72 172 100 158L120 176 140 158C168 172 186 190 182 246Z', '#4b3a63') + P('M98 156L122 186 118 200 92 166ZM142 156L112 200 122 214 150 166Z', '#fff') + R(74, 212, 92, 40, '#d9a441') + L('M74 226h92', '#a87420', 4) +
    E(120, 34, 26, 20, '#2b2028') + P('M70 92C66 50 92 38 120 38S174 50 170 92C168 104 164 112 160 116L80 116C76 112 72 104 70 92Z', '#2b2028') + P('M80 94C80 70 98 62 120 62S160 70 160 94C160 124 142 142 120 144S80 124 80 94Z', '#fbdcc2') + P('M77 96C80 70 100 56 120 66C140 56 160 70 163 96C156 82 140 76 120 72C100 76 84 82 77 96Z', '#2b2028') + L('M148 30l20-14', '#ffd400', 5) + E(170, 15, 6, 6, '#c93a26') +
    L('M95 87q8-4 14-1M131 86q8-3 14 1', '#2b2028', 3) + eyes(mood, { r: 3.8 }) + L('M120 104l-1 7', '#e0a886', 3) + blush() + (mood === 'talk' ? mouth('talk', 123, 8) : P('M111 124q4-5 9-2q5-3 9 2q-4 6-9 6t-9-6Z', '#c93a26'));
}
export const okamiChip = () => `<svg viewBox="44 -6 152 152" aria-hidden="true">${okami('talk')}</svg>`;
/** 朝。ふとんがならび、化かされた人が1人、葉っぱをのせて寝ている */
export function morning(taken) {
  const futon = (x, s) => G(`translate(${x} 226) scale(${s})`, P('M-62 60L-50-24H50L62 60Z', '#fff') + R(-30, -34, 60, 20, '#f4efe2', 8));
  const bed = taken === null ? '' : `${G('translate(112 196)', R(-74, -6, 148, 40, '#fff', 14) + G('translate(-72 -94) scale(.6)', HEADS[taken]('sleep')) + leaf(-1, -70, 0.8, -12) + P('M-90 22Q0-26 90 22L104 104H-104Z', COAT[taken]) + P('M-90 22Q0-26 90 22L92 34Q0-10-92 34Z', '#ffffffb0'))}${G('translate(170 118)', T(0, 0, 'ぐう', 22, '#8a5a3c'))}`;
  return svg(R(-500, -700, 1400, 1000, '#8a5a3c') + R(-500, -120, 1400, 100, '#fff4d8') + Array.from({ length: 30 }, (_, k) => R(-480 + k * 47, -120, 4, 100, '#b8845a')).join('') + [-460, -270, -80, 110, 300, 490, 680].map((x) => R(x, 20, 180, 150, '#fff4d8', 3) + L(`M${x + 60} 20v150M${x + 120} 20v150M${x} 70h180M${x} 120h180`, '#b8845a', 3)).join('') + R(-500, 176, 1400, 130, '#c2ad66') + L('M-500 176H900', '#8d7a40', 4) + [-330, -190, 560, 700].map((x) => futon(x, 0.9)).join('') + (bed || futon(60, 0.9) + futon(180, 0.9)) + G('translate(196 66)', okami('talk')));
}
/** 夜の旅館。明かりのついた窓が、いる人の数だけ */
export function night(alive) {
  const n = alive.filter(Boolean).length;
  const win = (x, y, on) => R(x, y, 34, 40, on ? '#ffd76a' : '#2a2140', 2) + L(`M${x + 17} ${y}v40M${x} ${y + 20}h34`, on ? '#b9782a' : '#1d1730', 2.4);
  const snow = Array.from({ length: 46 }, (_, k) => E(((k * 97) % 1390) - 500, (k * 53) % 210, 1.6 + (k % 3) * 0.7, 1.6 + (k % 3) * 0.7, '#fff')).join('');
  return svg(R(-500, -700, 1400, 1000, '#1f1a3d') + sky(16) + E(318, 52, 24, 24, '#fbeec2') + P('M-500 210Q-300 120-120 190T230 150T560 180T900 150V300H-500Z', '#2c2553') + snow +
    P('M46 122L195 58 344 122Z', '#4a2b3a') + P('M46 122L195 58 344 122 330 122 195 68 60 122Z', '#fff') + R(70, 122, 250, 128, '#6b3f34') + [0, 1, 2, 3].map((k) => win(86 + k * 60, 134, k < n)).join('') + P('M30 196H360L340 180H50Z', '#4a2b3a') + P('M30 196H360L352 189H38Z', '#fff') + [0, 1, 3].map((k, j) => win(86 + k * 60, 204, j + 4 < n)).join('') + R(200, 200, 48, 50, '#ffe9a8', 2) + L('M224 200v50', '#b9782a', 3) + P('M196 200h56v16q-28 8-56 0Z', '#33508f') + T(224, 213, 'ゆ', 12, '#fff') + P('M-500 250Q-200 236 70 250H340Q620 236 900 250V300H-500Z', '#e9eefc') + G('translate(352 248)', G('scale(.36)', tail(1, 12))));
}
/** お湯からうくしっぽ: 根もとが細く、先がくるんと曲がり、ふちが毛なみ（前のものは、かたまりにしか見えなかった。第584回） */
const bigTail = () => {
  const at = (u) => [58 * Math.sin(u * 2.5) ** 1.1 * 0.95 - 26 * u ** 4, -118 * u ** 0.85]; // まん中の線
  const wide = (u) => 7 + 25 * Math.sin(Math.PI * Math.min(1, u ** 0.8 * 1.02)) ** 0.9 * (1 - u * 0.28);
  const side = (k, from, to) => Array.from({ length: 23 }, (_, j) => {
    const u = from + ((to - from) * j) / 22;
    const [x, y] = at(u);
    const [x2, y2] = at(Math.min(1, u + 0.01));
    const a = Math.atan2(y2 - y, x2 - x) + (k * Math.PI) / 2;
    const w = Math.max(0, wide(u) * (u > 0.97 ? 0.2 : 1) + (j % 2 ? 5 : 0));
    // 毛の先は、しっぽの先のほうへ流れる
    const lift = j % 2 ? 5 : 0;
    return `${(x + Math.cos(a) * w).toFixed(1)} ${(y + Math.sin(a) * w - lift).toFixed(1)}`;
  });
  const shape = (from, to) => `M${[...side(-1, from, to), ...side(1, from, to).reverse()].join('L')}Z`;
  return P(shape(0, 1), '#a8713f') + P(shape(0.62, 1), '#35241f') + L('M14-26q9 7 7 18M34-44q9 6 9 17M28-62q10 3 13 13', '#7d4f28', 3);
};

/** 露天風呂。t: たぬきだったか。しっぽは、少しあとでうく */
export function bath(i, t) {
  const rock = (x, y, r, c) => P(`M${x - r} ${y}q${r * 0.1}-${r * 0.8} ${r * 0.9}-${r * 0.8}t${r * 1.1} ${r * 0.8}Z`, c);
  const steam = (x, d) => L(`M${x} 214q-14-18 0-34t0-34 0-30`, '#ffffff', 11, `class="steam" style="animation-delay:${d}s"`);
  return svg(R(-500, -700, 1400, 1000, '#26224a') + sky(9) + E(66, 46, 20, 20, '#fbeec2') + P('M-500 150Q-240 70-60 130T300 100T640 130T900 110V230H-500Z', '#3a3566') + Array.from({ length: 40 }, (_, k) => E(((k * 89) % 1390) - 500, (k * 47) % 170, 2, 2, '#fff')).join('') +
    G('translate(330 160)', R(-5, -60, 10, 70, '#5b4030') + P('M-26-60h52l-10-16h-32Z', '#fff') + R(-15, -60, 30, 28, '#ffd76a', 2)) +
    [-430, -300, -170, 470, 600, 740].map((x, k) => rock(x, 214, 70, k % 2 ? '#6e6a86' : '#5b5775')).join('') + rock(-30, 212, 66, '#6e6a86') + rock(80, 206, 50, '#5b5775') + rock(320, 208, 62, '#6e6a86') + rock(410, 214, 60, '#5b5775') +
    R(-500, 204, 1400, 100, '#57a9b5') + (t ? G('translate(268 236)', `<g class="tail">${bigTail()}</g>`) : '') + G('translate(75 60) ', P('M52 200C52 150 80 146 120 146S188 150 188 200Z', SKIN[i]) + (t ? `<g class="before">${HEADS[i]('bliss')}</g><g class="after">${HEADS[i]('shock')}</g>` : HEADS[i]('bliss')) + P('M92 40h56l6 16H86Z', '#fff') + L('M96 48h48', '#8fb9d4', 3)) +
    P('M-500 226Q-440 218-380 226T-260 226T-140 226T-20 226T100 226T220 226T340 226T460 226T580 226T700 226T820 226T900 226V300H-500Z', '#7cc6cd') + `<g class="ring">${E(195, 236, 86, 9, 'none', 'stroke="#c9ecec" stroke-width="4"')}</g>` + (t ? `<g class="ring late">${E(286, 240, 34, 6, 'none', 'stroke="#c9ecec" stroke-width="4"')}</g>` : '') + G('translate(70 246)', E(0, 14, 34, 9, '#a8733f') + P('M-34-6H34L28 16H-28Z', '#d6a15f') + E(0, -6, 34, 8, '#8a5a2f')) + steam(120, 0) + steam(268, 1.1) + steam(20, 1.8));
}
/** 会計。人が勝てば本物のお金、たぬきが勝てば葉っぱ */
export function bill(win, faces) {
  const row = faces.map((f, k) => G(`translate(${-6 + k * 54} ${f.t ? 28 : 36}) scale(.42)`, (f.t ? G('translate(196 214)', tail(1.5, 30)) : '') + person(f.i, { mood: f.t === (win === 'people') ? 'worry' : 'glad' }))).join('');
  const money = win === 'people'
    ? G('translate(286 252)', [0, 1, 2, 3, 4].map((k) => R(-46 + k * 7, -14 + k * 3, 66, 30, k % 2 ? '#cfe3c4' : '#bcd6b2', 2, 'stroke="#6f9468" stroke-width="2"')).join('') + E(-6, 12, 9, 9, '#8fb584'))
    : G('translate(286 252)', leaf(-30, 0, 0.95, 70) + leaf(-4, 6, 0.95, 105, '#c9772c') + leaf(20, -4, 0.95, 60, '#d2a02d') + leaf(38, 6, 0.9, 120) + leaf(4, -12, 0.9, 80, '#b5512b'));
  return svg(hall() + G('translate(-11 88)', row) + R(-500, 226, 1400, 90, '#8c5a34') + R(-500, 222, 1400, 9, '#b27c4c') + G('translate(96 254) rotate(-4)', R(-66, -20, 132, 44, '#fff', 3) + T(0, -3, 'お会計', 13) + T(0, 17, '5名様', 17, '#c93a26')) + money);
}
/** はじめの画面: 5名様の札と、7人と、だれかのしっぽ */
export function poster() {
  const back = [[3, 176, 16, 0.62], [1, 60, 26, 0.62], [4, 290, 22, 0.62]];
  const front = [[2, 8, 104, 0.74], [6, 122, 100, 0.74], [5, 246, 106, 0.72]];
  const put = ([i, x, y, s]) => G(`translate(${x} ${y}) scale(${s})`, person(i, { mood: { 1: 'calm', 2: 'glad', 3: 'calm', 4: 'calm', 5: 'worry', 6: 'glad' }[i] }));
  return `<svg viewBox="0 0 390 330" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${G('translate(386 214)', tail(0.9, 34))}${back.map(put).join('')}${G('translate(40 262)', tail(0.95, -30))}${front.map(put).join('')}${G('translate(0 268)', R(-40, 0, 520, 80, '#a53227') + R(-40, -6, 520, 10, '#c94a38'))}${G('translate(196 296) rotate(-3)', R(-104, -28, 208, 62, INK, 5) + R(-99, -23, 198, 52, '#fff8e4', 3) + T(-46, 11, '歓迎', 20) + T(36, 14, '5名様', 32, '#c93a26'))}</svg>`;
}
export const RYOKAN_ART = { COAT, chip, stir: stirWith(hall, person, desk), line: lineWith(hall, person), hallScene, roomScene, morning, night, bath, bill, poster };
