/*
 * 「定員9名」の絵の道具。エレベーターを真上から見る。1000×1000。
 * 人は 0 度で下（ドアのほう）を向く。a は体の向き、h は頭の向き（体から見て）、s は大きさ。
 */
const SKIN = ['#f3c9a2', '#eab88c', '#f7d6b6', '#d99b6c'];
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const L = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const C = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const E = (x, y, rx, ry, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${e}/>`;
const G = (x, y, a, s, body, e = '') => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" ${e}>${body}</g>`;

/** 手。0 度で下へのびる。 */
const hand = (x, y, a, skin) => G(x, y, a, 1, P('M-12 -6Q-14 10 -11 16 -9 21 -5 18L-4 21Q-1 25 2 21L4 19Q8 21 9 15L10 8Q16 8 17 2 17 -3 12 -2L11 -8Z', skin) + L('M-4.500 17V9M2.500 19V10', '#00000022', 1.6));
/** うで。肩から、ひじを通って手まで。 */
const arm = (pts, sleeve, skin, dark = '#00000024') => {
  const [[sx, sy], [ex, ey], [hx, hy]] = pts;
  const a = (Math.atan2(hy - ey, hx - ex) * 180) / Math.PI - 90;
  const k = Math.hypot(hx - ex, hy - ey) || 1;
  const wx = hx - ((hx - ex) / k) * 10, wy = hy - ((hy - ey) / k) * 10;
  return hand(hx, hy, a, skin) + L(`M${sx} ${sy}Q${ex} ${ey} ${wx} ${wy}`, sleeve, 35) + L(`M${(ex + wx) / 2 + 2} ${(ey + wy) / 2}L${wx} ${wy}`, dark, 4, 'opacity=".5"');
};
const BODY = 'M-76 0C-80 -36 -42 -47 0 -47 42 -47 80 -36 76 0 74 32 44 44 0 44 -44 44 -74 32 -76 0Z';
const shoes = (c, y = 46) => P(`M-40 ${y - 20}h28v26q0 14 -14 14t-14 -14ZM12 ${y - 20}h28v26q0 14 -14 14t-14 -14Z`, c);
const head = (skin, r = 45) => E(-r + 1, 4, 9, 13, skin) + E(r - 1, 4, 9, 13, skin) + P(`M-9 ${r - 4}Q0 ${r + 18} 9 ${r - 4}Z`, skin) + C(0, 0, r, skin);
const shade = (r = 45) => `<path d="M${-r * 0.86} ${-r * 0.5}A${r} ${r} 0 0 1 ${r * 0.2} ${-r * 0.98}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/>`;

const HAIR = {
  // はげ頭に、耳の上だけ白い毛
  jii: (s) => head(s, 46) + L('M-40 8C-52 -30 -28 -50 0 -50 28 -50 52 -30 40 8', '#f6f3ec', 13) + [[-45, 2, 13], [-47, 16, 11], [-46, -14, 12], [45, 2, 13], [47, 16, 11], [46, -14, 12]].map(([x, y, r]) => C(x, y, r, '#f6f3ec')).join('') + L('M-50 -2q-4 8 2 14M50 -2q4 8 -2 14M-16 -50q16 -5 32 0', '#d4cdbd', 3) + E(-9, -8, 14, 9, '#ffffff', 'opacity=".65"') + L('M-23 34q6 -5 13 -1M23 34q-6 -5 -13 -1', '#f6f3ec', 7),
  // 赤い毛糸のぼうしと、三つあみ
  ko: (s) => L('M-40 -2Q-64 -10 -74 12M40 -2Q64 -10 74 12', '#5a3420', 17) + L('M-56 -12l2 12M-68 -4l-4 11M56 -12l-2 12M68 -4l4 11', '#3c2114', 3) + C(-47, -3, 8, '#ffd23f') + C(47, -3, 8, '#ffd23f') + head(s, 42) + C(0, -5, 45, '#d8352c') + [0, 45, 90, 135, 180, 225, 270, 315].map((t) => `<path d="M0 -12V-46" stroke="#a81f1b" stroke-width="4" stroke-linecap="round" transform="translate(0 -5) rotate(${t})"/>`).join('') + C(0, -5, 15, '#fff6e6') + C(-4, -9, 5, '#fff'),
  // かつら（すこし、ずれている）
  zura: (s, o) => o.hat ? L('M-30 38q8 6 16 4M30 38q-8 6 -16 4', '#3b2f29', 4) + head(s, 45) + P('M-45 0C-50 20 -40 36 -30 40 -34 24 -36 10 -36 -2ZM45 0C50 20 40 36 30 40 34 24 36 10 36 -2Z', '#3b2f29') + G(0, -20, 0, 0.74, HAT()) : head(s, 45) + (o.bald ? E(-10, -8, 16, 10, '#fff', 'opacity=".6"') + L('M-6 -20q-6 -14 4 -20M4 -18q0 -14 10 -16M12 -12q8 -10 16 -8', '#2a211d', 2.4) + P('M-45 0C-50 20 -40 36 -30 40 -34 24 -36 10 -36 -2ZM45 0C50 20 40 36 30 40 34 24 36 10 36 -2Z', '#3b2f29') : P('M-45 0C-50 20 -40 36 -30 40 -34 24 -36 10 -36 -2ZM45 0C50 20 40 36 30 40 34 24 36 10 36 -2Z', '#5c4c43') + ZURA),
  // 大きなつばの帽子に、長い羽根
  boushi: (s, o) => o.curl ? head(s, 44) + P('M-45 6C-52 -30 -30 -52 0 -52 30 -52 52 -30 45 6 36 20 24 22 0 20 -24 22 -36 20 -45 6Z', '#7a4326') + CURLERS : head(s, 44) + HAT(o),
  // くせっ毛
  hana: (s) => head(s, 45) + [[0, -34, 20], [-22, -28, 19], [22, -28, 19], [-36, -8, 17], [36, -8, 17], [-12, -14, 20], [14, -12, 20], [-26, 12, 14], [26, 12, 14], [0, 6, 18]].map(([x, y, r]) => C(x, y, r, '#8a5128')).join('') + [[-10, -22], [14, -26], [-28, -4], [26, 0], [2, 2]].map(([x, y]) => L(`M${x - 8} ${y + 3}q8 -12 14 0`, '#a96a38', 3.5)).join(''),
  // おだんご
  dango: (s) => head(s, 44) + C(0, -5, 45, '#2b2230') + L('M-40 8Q-20 -30 0 -40 20 -30 40 8M-24 22Q-12 -14 0 -34M24 22Q12 -14 0 -34', '#463a4e', 4) + C(0, -34, 24, '#2b2230') + L('M-12 -38q12 -14 24 2M-10 -26q12 10 22 -2', '#54465c', 4) + L('M-28 -20l58 -26', '#e8b73c', 5),
  // 配達の人の帽子
  haitatsu: (s) => head(s, 45) + P('M-40 10Q0 74 40 10Z', '#1f6b46') + C(0, -2, 46, '#2f8f5f') + L('M0 -48V44M-46 -4Q0 -20 46 -4', '#1f6b46', 4) + C(0, -2, 6, '#1f6b46'),
  // 白髪のおばあさん。毛糸玉のようなおだんごに、かんざし
  baa: (s) => head(s, 42) + C(0, -4, 43, '#e9e6ee') + L('M-34 12Q-18 -26 0 -34 18 -26 34 12M-18 24Q-8 -10 0 -26M18 24Q8 -10 0 -26', '#c9c3d3', 4) + C(0, -30, 22, '#f6f4f9') + L('M-12 -34q12 -12 24 2M-8 -22q10 8 18 -2', '#cfc9d8', 3.5) + L('M-34 -46L30 -16', '#c23a4b', 5) + C(-36, -47, 7, '#e85a6b'),
};
const ZURA = P('M-46 6C-52 -30 -24 -52 4 -50 34 -48 52 -24 46 8 40 22 30 26 22 24 24 10 14 2 0 4 -16 6 -22 18 -26 28 -36 26 -44 18 -46 6Z', '#17120f') + L('M12 -46Q16 -20 8 0M-30 -28Q-16 -8 -22 20M34 -28Q36 -10 30 18M-6 -46Q-6 -20 -12 2', '#43372f', 4);
const CURLERS = [[-27, -34, -24], [0, -38, 0], [27, -34, 24], [-31, -12, -10], [0, -14, 0], [31, -12, 10], [-26, 10, -14], [0, 9, 0], [26, 10, 14]].map(([x, y, a]) => G(x, y, a, 1, P('M-12 -8h24q4 0 4 4v8q0 4 -4 4h-24q-4 0 -4 -4v-8q0 -4 4 -4z', '#f48fb0') + L('M-7 -7v14M0 -7v14M7 -7v14', '#c95a80', 2.4))).join('');
const HAT = (o = {}) => E(0, 0, 84, 79, '#6d3f86') + E(0, 2, 84, 79, 'none', 'stroke="#4f2a64" stroke-width="5"') + C(0, -4, 46, '#7f4c9b') + C(0, -4, 46, 'none', 'stroke="#f0b43c" stroke-width="9"') + (o.zura ? G(176, -62, 62, 0.95, ZURA) : '') + FEATHER;
const FEATHER = P('M30 -18C80 -60 150 -86 206 -70 180 -40 110 -8 40 4Z', '#f07f4f') + L('M34 -8Q110 -50 200 -70', '#b34a24', 4) + L('M70 -34l-2 -20M94 -46l0 -22M120 -56l4 -20M148 -64l8 -14M84 -24l14 12M112 -36l16 10M142 -48l16 8', '#b34a24', 2.6);

/** 人の形。pose: 両うでの点（[肩, ひじ, 手]）。left は、その人の左手（0 度で画面の右）。 */
const WHO = {
  jii: { coat: '#8c5a34', skin: 0, shoe: '#3d2516', trim: L('M0 -20V44', '#6d431f', 5) },
  ko: { coat: '#f2b632', skin: 2, shoe: '#b0312a', s: 0.72, trim: L('M0 -10V44', '#c98d14', 5) + C(0, 22, 4, '#fff') + C(0, 36, 4, '#fff') },
  zura: { coat: '#7e8794', skin: 1, shoe: '#1d1d22', trim: P('M-16 8L0 44 16 8Z', '#fff') + P('M-5 12h10l3 32h-16z', '#c8362c') + L('M-26 0L-4 44M26 0L4 44', '#5d6571', 5) },
  boushi: { coat: '#a23a62', skin: 2, shoe: '#5a1b34', trim: '' },
  hana: { coat: '#27407c', skin: 1, shoe: '#5b3a22', trim: L('M0 -14V44', '#182b58', 5) },
  dango: { coat: '#1f8a86', skin: 0, shoe: '#12403f', trim: P('M-46 -34Q0 6 46 -34 30 -48 0 -47 -30 -48 -46 -34Z', '#f1e7d2') },
  haitatsu: { coat: '#2f8f5f', skin: 1, shoe: '#22201e', trim: '' },
  baa: { coat: '#9a86c4', skin: 2, shoe: '#4b3b6b', s: 0.9, trim: L('M-60 -8Q-30 30 0 40 30 30 60 -8M-50 -26Q-24 10 0 20 24 10 50 -26', '#7c67a8', 4, 'stroke-dasharray="2 9"') },
};
/** (x, y) から (u, v) を見る向き。 */
const facing = (x, y, u, v) => (Math.atan2(x - u, v - y) * 180) / Math.PI;
const REST = { r: [[-62, 6], [-74, 30], [-50, 50]], l: [[62, 6], [74, 30], [50, 50]] };
/**
 * o: x, y, a, h, s, r, l（うで）, under（体の下に描く物）, held（うでの上、頭の下）, over（頭の上）, bald, zura, step（歩いている）
 */
function person(id, o) {
  const w = WHO[id], skin = SKIN[w.skin], s = (o.s ?? 1) * (w.s ?? 1);
  const r = o.r ?? REST.r, l = o.l ?? REST.l;
  if (o.to) o = { ...o, a: facing(o.x, o.y, ...o.to) };
  if (o.turn !== undefined) o = { ...o, h: o.turn - (o.a ?? 0) };
  if (o.look) o = { ...o, h: Math.max(-70, Math.min(70, ((facing(o.x, o.y, ...o.look) - (o.a ?? 0) + 540) % 360) - 180)) };
  const back = (p) => p[2][1] < -20;
  const arms = [r, l].map((p) => [p, arm(p, w.coat, skin)]);
  const body = shoes(w.shoe, o.step ? 60 : 46) + arms.filter(([p]) => back(p)).map(([, d]) => d).join('') + (o.behind ?? '') + P(BODY, w.coat) + P('M-76 0C-80 -36 -42 -47 0 -47 -30 -34 -50 -10 -48 30 -66 26 -75 16 -76 0Z', '#000', 'opacity=".1"') + w.trim + (o.under ?? '') + arms.filter(([p]) => !back(p)).map(([, d]) => d).join('') + (o.held ?? '') + G(0, 8, o.h ?? 0, 1, C(5, 8, 47, '#000', 'opacity=".16"') + HAIR[id](skin, o) + (id === 'boushi' || o.hat ? '' : shade(id === 'ko' ? 42 : 44))) + (o.over ?? '');
  return G(o.x + 14, o.y + 20, o.a ?? 0, s, P(BODY, '#0b1a17') + C(0, 8, 48, '#0b1a17'), 'opacity=".28" filter="url(#soft)"') + G(o.x, o.y, o.a ?? 0, s, body);
}

/* ---------- 持ち物 ---------- */
const cakeBox = (o = {}) => {
  const lid = o.open ?? 0;
  return P('M-62 -52h124v104h-124z', '#fffdf7') + P('M-62 -52h124v104h-124z', 'none', 'stroke="#d9cdb4" stroke-width="4"') +
    (lid ? P('M-54 -44h108v88h-108z', '#f7e7cf') + CAKE(o.dips ?? []) + P(`M-62 -52h124v${-26 - lid * 20}h-124z`, '#f3ead6') + P(`M-62 -52h124v${-26 - lid * 20}h-124z`, 'none', 'stroke="#d9cdb4" stroke-width="4"') : L('M0 -52V52M-62 0H62', '#d3302a', 11) + P('M0 0C-12 -26 -40 -24 -34 -6 -30 4 -12 4 0 0 12 4 30 4 34 -6 40 -24 12 -26 0 0Z', '#d3302a') + C(0, 0, 8, '#a81f1b'));
};
const CAKE = (dips = [], r = 40) => C(2, 3, r + 1, '#d8bf98') + C(0, 0, r, '#fffaf0') + [0, 60, 120, 180, 240, 300].map((t) => G(0, 0, t, 1, P(`M0 ${-r * 0.78}c8 0 11 6 10 11 -1 7 -6 11 -10 12 -4 -1 -9 -5 -10 -12 -1 -5 2 -11 10 -11z`, '#e0342c') + P(`M-6 ${-r * 0.8}l6 5 6 -5 -2 -5h-8z`, '#5f9a3a'))).join('') + P('M-17 -9h34v18h-34z', '#5a3018') + dips.map(([x, y, a]) => G(x, y, a, 1, P('M-7 -16q7 -8 14 0l1 22q-8 8 -16 0z', '#e7cfa2') + L('M-3 -10v16M4 -10v16', '#c9a96f', 2))).join('');
const bouquet = P('M-9 0L-20 64h40L9 0Z', '#f4ead4') + L('M-12 22L14 40M12 22L-14 40', '#d7c6a0', 3) + [[-20, -10, '#f28fb1'], [18, -12, '#f7c948'], [0, -26, '#ef6f8f'], [-30, 10, '#fff2f5'], [30, 10, '#ef6f8f'], [0, 4, '#fff2f5']].map(([x, y, f]) => [0, 72, 144, 216, 288].map((t) => `<ellipse cx="0" cy="-9" rx="7.500" ry="10" fill="${f}" transform="translate(${x} ${y}) rotate(${t})"/>`).join('') + C(x, y, 5, '#c98d14')).join('') + L('M-34 -24l-8 -10M34 -26l10 -8M0 -48v-10', '#4f8a3b', 5);
const ringBox = (open) => P('M-17 -17h34v34h-34z', '#8e1f3c', 'stroke="#8e1f3c" stroke-width="7" stroke-linejoin="round"') + (open ? P('M-13 -13h26v26h-26z', '#f7e3c8') + C(0, 1, 7.5, 'none', 'stroke="#d9a520" stroke-width="3.500"') + P('M0 -14l6 6 -6 6 -6 -6z', '#dff3ff') : L('M-20 0h40', '#c14764', 3) + C(0, 13, 3.5, '#e8b73c'));
const TAG = G(82, 52, 0, 1, P('M-38 -26h76v52h-76z', '#fffaf0', 'stroke="#8a5f2c" stroke-width="3"') + E(-2, 2, 17, 13, '#5f8a3a') + C(20, 1, 6.5, '#5f8a3a') + L('M-13 13l-4 6M8 13l4 6M-13 -9l-4 -6M8 -9l4 -6', '#5f8a3a', 5) + L('M-10 2h16M-2 -8v20', '#a9c97b', 2.4));
const parcel = P('M-128 -86h256v172h-256z', '#c89658') + P('M-128 -86h256v172h-256z', 'none', 'stroke="#9d7038" stroke-width="5"') + P('M-128 -17h256v34h-256z', '#e6cfa0') + L('M-108 -62h40M-108 -46h26', '#8a5f2c', 5) + TAG;
const parcelOpen = (n = 6) => P('M-120 -86l-30 -44h300l-30 44zM-120 86l-30 44h300l-30 -44z', '#d9ab6e', 'stroke="#9d7038" stroke-width="5" stroke-linejoin="round"') + P('M-128 -86h256v172h-256z', '#7c5426', 'stroke="#9d7038" stroke-width="7"') + [[-82, -42], [0, -44], [82, -40], [-82, 42], [0, 42], [82, 44]].slice(0, n).map(([x, y], i) => G(x, y, i * 23, 0.78, cabbage())).join('');
const briefcase = P('M-52 -20h104v40h-104z', '#2a2426', 'stroke="#2a2426" stroke-width="8" stroke-linejoin="round"') + L('M-14 -26q14 -14 28 0', '#0f0c0d', 6) + L('M-52 2h104', '#4b4144', 3);

/* ---------- カメ ---------- */
const shell = (o = {}) => E(0, 0, 74, 88, '#5a6b2c') + E(0, -2, 66, 80, '#7f9440') + [[0, -40, 20], [0, 0, 22], [0, 40, 20], [-38, -22, 16], [38, -22, 16], [-40, 20, 16], [40, 20, 16]].map(([x, y, r]) => P(`M${x} ${y - r}l${r * 0.87} ${r / 2}v${r}l${-r * 0.87} ${r / 2}l${-r * 0.87} ${-r / 2}v${-r}z`, '#a5b65c', 'stroke="#5a6b2c" stroke-width="5" stroke-linejoin="round"')).join('') + (o.zura ? G(2, 10, 8, 1.15, ZURA) : '');
const KHEAD = (n) => P(`M-20 60h40v${n + 26}h-40z`, '#8d8a52') + P(`M-27 ${n + 78}q0 -30 27 -30t27 30q0 34 -27 38 -27 -4 -27 -38z`, '#a3a062') + KEYES(n) + C(-5, n + 108, 1.8, '#55532c') + C(5, n + 108, 1.8, '#55532c');
const KEYES = (n) => C(-17, n + 84, 7, '#fff') + C(17, n + 84, 7, '#fff') + C(-17, n + 87, 3.6, '#111') + C(17, n + 87, 3.6, '#111');
const kame = (o = {}) => {
  const n = o.neck ?? 30;
  return [[-58, 52, 34], [58, 52, -34], [-56, -56, 146], [56, -56, -146]].map(([x, y, a]) => G(x, y, a, 1, P('M-17 -20h34l4 40q-6 14 -21 14t-21 -14z', '#8d8a52') + L('M-10 32v-6M0 35v-7M10 32v-6', '#e8e2b8', 4))).join('') + P(`M-8 -84h16l-8 -22z`, '#8d8a52') +
    G(0, 0, o.turn ?? 0, 1, KHEAD(n)) + shell(o);
};
/** おばあさんの大きなかばん。口から、こうらがのぞく。 */
const kaban = (o = {}) => G(0, 0, 0, 1.12, kabanOf(o));
const kabanOf = (o) => E(0, 0, 92, 72, '#8b2f3c') + [-60, -30, 0, 30, 60].map((x) => L(`M${x} ${-Math.sqrt(1 - (x / 92) ** 2) * 70}V${Math.sqrt(1 - (x / 92) ** 2) * 70}`, '#6e1f2c', 5)).join('') + (o.empty ? E(0, 0, 66, 34, '#2c0e14') : E(0, 0, 66, 34, '#2c0e14') + `<clipPath id="k${o.id ?? 0}"><ellipse rx="64" ry="32"/></clipPath><g clip-path="url(#k${o.id ?? 0})">${G(0, 0, 90, 0.95, shell())}</g>` + (o.head ? G(0, 0, -90, 0.95, KHEAD(o.head)) : '')) + E(0, 0, 66, 34, 'none', 'stroke="#e0b04a" stroke-width="6"') + L('M-30 -34Q0 -96 30 -34M-30 34Q0 96 30 34', '#4a141d', 8);
const cabbage = (s = 1) => G(0, 0, 0, s, [0, 60, 120, 180, 240, 300].map((t) => `<g transform="rotate(${t})">${P('M0 -8C-26 -12 -40 -34 -24 -48 -12 -60 12 -60 24 -48 40 -34 26 -12 0 -8Z', t % 120 ? '#7db455' : '#8fc465') + L('M0 -10V-46M0 -28l-12 -10M0 -28l12 -10', '#d7ecb5', 3)}</g>`).join('') + C(0, 0, 27, '#b7dc8b') + L('M-18 6Q-6 -18 14 -14M-10 16Q6 14 16 -2M-6 -4q8 -4 10 6', '#8fc465', 3.5));
const leaf = P('M0 -26C22 -20 24 12 0 28 -24 12 -22 -20 0 -26Z', '#8fc465') + L('M0 -20V26M0 -4l-9 -7M0 -4l9 -7M0 10l-9 -7M0 10l9 -7', '#d7ecb5', 3);
const petal = (c) => P('M0 -10q9 4 0 20 -9 -16 0 -20z', c);
const sweat = (x, y, a = 0) => G(x, y, a, 1, P('M0 -14Q10 2 0 8 -10 2 0 -14Z', '#6fc3ea'));

/* ---------- エレベーター ---------- */
/** o: floor（数字）, dir（1 上, -1 下, 0）, open（0..1）, hall（階の床の色）, lit（押してある階）, red（重すぎるランプ）, dark */
function lift(o, inside, outside = '') {
  const gap = 220 * (o.open ?? 0);
  const tile = Array.from({ length: 7 }, (_, j) => Array.from({ length: 8 }, (_, i) => ((i + j) % 2 ? `<path d="M${110 + i * 97.5} ${70 + j * 102.2}h97.500v102.200h-97.500z"/>` : '')).join('')).join('');
  const nums = { 1: 'M3 9L13 0V44M3 44H23', 2: 'M0 6Q0 0 6 0H18Q24 0 24 6V16Q24 22 18 22H6Q0 22 0 28V44H24', 3: 'M0 0H18Q24 0 24 6V38Q24 44 18 44H0M4 22H24', 4: 'M4 0V22H24M20 0V44', 5: 'M24 0H0V20H18Q24 20 24 26V38Q24 44 18 44H0', 6: 'M22 0H6Q0 0 0 6V38Q0 44 6 44H18Q24 44 24 38V28Q24 22 18 22H0', 7: 'M0 0H24V44', 8: 'M6 0H18Q24 0 24 6V38Q24 44 18 44H6Q0 44 0 38V6Q0 0 6 0ZM0 22H24' };
  const buttons = [8, 7, 6, 5, 4, 3, 2, 1].map((n, k) => { const x = 790 + (k % 2) * 58, y = 886 + (k >> 1) * 30; const on = (o.lit ?? []).includes(n); return C(x, y, 11, on ? '#ffd23f' : '#efe9dc') + C(x, y, 11, 'none', 'stroke="#0e1d1b" stroke-width="3"'); }).join('');
  return `<defs>
    <filter id="soft" x="-.3" y="-.3" width="1.6" height="1.6"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="${7 + (o.seed ?? 0)}"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .05  0 0 0 .75 -.27"/></filter>
    <radialGradient id="lamp" cx=".5" cy=".42" r=".72"><stop offset="0" stop-color="#fff3cf" stop-opacity=".22"/><stop offset=".45" stop-color="#fff3cf" stop-opacity=".05"/><stop offset="1" stop-color="#06201c" stop-opacity=".5"/></radialGradient>
    <clipPath id="door"><rect x="280" y="786" width="440" height="214"/></clipPath>
    <clipPath id="all"><rect width="1000" height="1000"/></clipPath>
  </defs>
  <rect width="1000" height="1000" fill="#12302c"/>
  <path d="M0 0H1000L890 70H110Z" fill="#1d4a43"/><path d="M0 0L110 70V786L0 860Z" fill="#17403a"/><path d="M1000 0L890 70V786L1000 860Z" fill="#17403a"/>
  <path d="M110 70H890V786H110z" fill="#e6d9b8"/><g fill="#cdbb90">${tile}</g>
  <path d="M96 60H904M96 60V790M904 60V790" stroke="#c9a24a" stroke-width="9" fill="none" stroke-linecap="round"/>
  <!-- ドアの外 -->
  <g clip-path="url(#door)"><rect x="280" y="786" width="440" height="214" fill="${o.open ? o.hall ?? '#b9c7cf' : '#0a1513'}"/>
  ${o.open ? `<path d="M280 786h440v26h-440z" fill="#8d9698"/><path d="M280 793h440M280 803h440" stroke="#5e686a" stroke-width="3"/><path d="M280 812h440v30h-440z" fill="#000" opacity=".12"/>` : ''}</g>
  ${inside}
  ${outside ? `<g clip-path="url(#door)">${outside}</g>` : ''}
  <!-- ドア（たおして描く） -->
  <g clip-path="url(#door)">${[[280 - gap, 0], [500 + gap, 1]].map(([x, k]) => `<g transform="translate(${x} 0)"><rect y="786" width="220" height="214" fill="#aab4b4"/><path d="M${k ? 30 : 60} 786l60 214h34l-60 -214z" fill="#c9d1d0"/><path d="M${k ? 2 : 218} 786v214" stroke="#5b6768" stroke-width="4"/><path d="M0 790h220" stroke="#5b6768" stroke-width="8"/></g>`).join('')}</g>
  <!-- 前のかべ（たおして描く）: 左に、重すぎるランプと9つの点。右に、階とボタン -->
  <path d="M0 860L110 786H280V1000H0Z" fill="#1d4a43"/><path d="M1000 860L890 786H720V1000H1000Z" fill="#1d4a43"/>
  <path d="M280 786V1000M720 786V1000" stroke="#0e1d1b" stroke-width="7"/>
  ${o.red ? C(196, 868, 58, '#ff3b2a', 'opacity=".35" filter="url(#soft)"') : ''}${C(196, 868, 27, o.red ? '#ff4a36' : '#5b2320')}${C(196, 868, 27, 'none', 'stroke="#0e1d1b" stroke-width="6"')}${P('M185 879l4 -15h14l4 15z', o.red ? '#7c1208' : '#0e1d1b')}${C(196, 860, 4.6, 'none', `stroke="${o.red ? '#7c1208' : '#0e1d1b'}" stroke-width="3"`)}${o.red ? [44, 58].map((r) => L(`M${196 - r} 868a${r} ${r} 0 0 1 ${r * 0.3} ${-r * 0.71}M${196 + r} 868a${r} ${r} 0 0 0 ${-r * 0.3} ${-r * 0.71}`, '#ff8a6a', 6)).join('') : ''}
  ${Array.from({ length: 9 }, (_, i) => G(172 + (i % 3) * 24, 926 + Math.floor(i / 3) * 22, 0, 1, C(0, -4, 4.2, '#e6d9b8') + P('M-7 8q0 -9 7 -9t7 9z', '#e6d9b8'))).join('')}${o.mark ?? ''}
  <rect x="764" y="812" width="110" height="58" rx="9" fill="#0b1512"/>${o.floor ? L(nums[o.floor], '#ffb52e', 6.5, 'transform="translate(824 819)"') : ''}${o.dir ? P(o.dir > 0 ? 'M784 854l14 -26 14 26z' : 'M784 828l14 26 14 -26z', '#ffb52e') : ''}
  ${buttons}
  <rect width="1000" height="1000" fill="url(#lamp)"/>
  ${o.red ? '<rect width="1000" height="1000" fill="#ff2a16" opacity=".24"/>' : ''}${o.dark ? `<rect width="1000" height="1000" fill="#061512" opacity="${o.dark}"/>${o.glow ?? ''}` : ''}
  <rect width="1000" height="1000" filter="url(#grain)" opacity=".5"/>`;
}
const picture = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">${body}</svg>`;
/** 近づいて見る。(cx, cy) をまんなかに、k 倍。 */
const near = (cx, cy, k, body) => { const f = (c) => Math.min(0, Math.max(1000 - 1000 * k, 500 - c * k)); return `<g transform="translate(${f(cx)} ${f(cy)}) scale(${k})">${body}</g>`; };
