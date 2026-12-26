/*
 * すわっている人と、立っている人。1つの席の幅が100、席の高さ（ひざ）が y = 0、くつが y = 128。
 * 人は、髪と、着ているものと、持ちものの形で見分ける。
 */
const TAU = Math.PI * 2;
export const INK = '#1d1b22';
/** 名前は、だれも知らない。よぶときは見た目で */
export const LOOKS = {
  ichiba: { say: '長ぐつの人', skin: '#e2a57c', hair: '#3a2b26', cut: 'towel', coat: '#2f6f8f', in: '#e9e4d6', legs: '#2f6f8f', shoe: '#f2efe4', boots: true, wide: 1.08, bag: 'kago' },
  gaku: { say: 'マフラーの学生', skin: '#f0bd97', hair: '#231d22', cut: 'bob', coat: '#27304f', in: '#27304f', legs: '#f0bd97', shoe: '#23222a', scarf: '#d43c2e', wide: 0.9, bag: 'school' },
  kouba: { say: '作業着の人', skin: '#d79870', hair: '#26211f', cut: 'short', coat: '#6f8f7a', in: '#f4f0e4', legs: '#5d7967', shoe: '#4a3b30', beard: true, wide: 1.1, bag: 'lunch' },
  kango: { say: '白いくつの人', skin: '#eebd9b', hair: '#5a3a2c', cut: 'bun', coat: '#8c7fae', in: '#ffffff', legs: '#ffffff', shoe: '#ffffff', wide: 0.94, bag: 'tote' },
  kencho: { say: 'めがねの人', skin: '#ebb68f', hair: '#2b2528', cut: 'side', coat: '#5b5f6b', in: '#ffffff', tie: '#a3263a', legs: '#4b4f5b', shoe: '#26242a', glasses: true, wide: 1, bag: 'brief', hold: 'phone' },
  tsuri: { say: '耳あてぼうしの人', skin: '#dca27d', hair: '#d9d6cf', cut: 'flap', coat: '#8a6a3f', in: '#c9b48a', legs: '#5a5346', shoe: '#3b342c', brow: '#d9d6cf', old: true, wide: 1.04, bag: 'none' },
  obaa: { say: 'むらさきのぼうしの人', skin: '#e9b896', hair: '#efece6', cut: 'cloche', hat: '#7a4a86', coat: '#b48bb5', in: '#f5efe2', legs: '#6b5a66', shoe: '#5b3a4b', old: true, wide: 0.96, bag: 'paper' },
  hon: { say: '本を読む人', skin: '#f1c5a3', hair: '#1f1b20', cut: 'long', coat: '#2e6b55', in: '#f3e6c9', legs: '#2b2a33', shoe: '#7c3a2a', wide: 0.92, bag: 'none', hold: 'book' },
  cello: { say: '大きなケースの人', skin: '#e6b08a', hair: '#8a5a33', cut: 'curl', coat: '#c98a2b', in: '#2a2a33', legs: '#3a3f58', shoe: '#e9e4d6', wide: 0.96, bag: 'cello' },
  kid: { say: '黄色いぼうしの子', skin: '#f2c3a0', hair: '#2b2220', cut: 'cap', hat: '#f3c51d', coat: '#4d83b8', in: '#ffffff', legs: '#f2c3a0', shoe: '#d43c2e', small: true, wide: 0.78, bag: 'none' },
  sara: { say: '太いまゆの人', skin: '#dea47c', hair: '#1f1c20', cut: 'square', coat: '#9a5b34', in: '#dfe7ea', legs: '#3b3a44', shoe: '#2a2320', brow: '#1f1c20', wide: 1.12, bag: 'brief' },
  aka: { say: '赤いコートの人', skin: '#f0c09d', hair: '#6b3a22', cut: 'pony', coat: '#c8322c', in: '#f6efe0', legs: '#2c2933', shoe: '#c8322c', wide: 0.92, bag: 'tote' },
  megane: { say: '丸めがねの人', skin: '#eab48e', hair: '#b9b4ab', cut: 'bald', coat: '#3f4a5c', in: '#d8c9a3', legs: '#6a6256', shoe: '#4b3629', glasses: true, old: true, wide: 1, bag: 'none', hold: 'paper' },
  // 乗ってきた人と、立っていた人。中央より先まで乗る
  me: { say: 'あなた', skin: '#f0bd97', hair: '#4a3128', cut: 'short', coat: '#f2c318', in: '#fff8e6', legs: '#4b4a58', shoe: '#2f2d34', wide: 1, bag: 'none' },
  new0: { say: '', skin: '#e8b592', hair: '#4a3a33', cut: 'short', coat: '#a9a294', in: '#efe9da', legs: '#7f7a72', shoe: '#55504a', wide: 1, bag: 'none' },
  new1: { say: '', skin: '#efc3a2', hair: '#6b4a38', cut: 'bob', coat: '#c9a9a0', in: '#ffffff', legs: '#6d6470', shoe: '#55504a', wide: 0.92, bag: 'tote' },
  new2: { say: '', skin: '#d79f79', hair: '#b9b4ab', cut: 'side', coat: '#7f8f9c', in: '#efe9da', legs: '#59606a', shoe: '#35333a', old: true, wide: 1.04, bag: 'brief' },
  new3: { say: '', skin: '#e6b08a', hair: '#2f2826', cut: 'pony', coat: '#9aa884', in: '#f6efe0', legs: '#5b6350', shoe: '#6b4a3a', wide: 0.94, bag: 'none' },
  r1: { say: '', skin: '#e3ad88', hair: '#3a3431', cut: 'square', coat: '#6d6a75', in: '#f2eee2', legs: '#55525c', shoe: '#2f2d34', wide: 1.08, bag: 'none', brow: '#3a3431' },
  r2: { say: '', skin: '#ecb891', hair: '#5a3a28', cut: 'curl', coat: '#87603f', in: '#efe3c8', legs: '#4c4a55', shoe: '#3b2a20', wide: 0.98, bag: 'none' },
  r3: { say: '', skin: '#dca27d', hair: '#22201f', cut: 'bun', coat: '#4c6b78', in: '#ffffff', legs: '#3f4650', shoe: '#26242a', wide: 0.94, bag: 'tote' },
  r4: { say: '', skin: '#f0c3a0', hair: '#c9c4ba', cut: 'bob', coat: '#7a5268', in: '#f3e6d6', legs: '#5d4a56', shoe: '#3d2c36', old: true, wide: 0.98, bag: 'none' },
};
/** 立っている人の袖 */
export const SLEEVES = { r1: '#6d6a75', r2: '#87603f', r3: '#4c6b78', r4: '#7a5268' };

const path = (g, list, fill) => {
  g.beginPath();
  list.forEach((p, i) => (i === 0 ? g.moveTo(p[0], p[1]) : p.length === 2 ? g.lineTo(p[0], p[1]) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p)));
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
};
const oval = (g, x, y, rx, ry, fill, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, TAU);
  g.fillStyle = fill;
  g.fill();
};
const box = (g, x, y, w, h, r, fill) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
};
const line = (g, pts, color, w) => {
  g.beginPath();
  pts.forEach((p, i) => (i ? (p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p)));
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
};
const cache = new Map();
/** 色を暗く、明るく */
export function tone(hex, k) {
  const key = hex + k;
  if (!cache.has(key)) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)));
    cache.set(key, `rgb(${c.join()})`);
  }
  return cache.get(key);
}

/** pose: { up 顔を上げる 0..1, shut 目をつぶる, tilt 首, side 目の向き -1..1, pack かばんを持つ 0..1, rise 立つ 0..1, t 秒 } */
export function person(g, id, has, pose) {
  const L = LOOKS[id] ?? LOOKS.new0;
  const { up = 0, shut = false, tilt = 0, side = 0, pack = 0, rise = 0, t = 0, peek = false, tuck = 0 } = pose;
  const w = 41 * L.wide;
  const small = L.small ? 34 : 0;
  g.save();
  // 立つとき: 体が上がって、ひざが伸びる
  const lift = rise * 74;
  const lean = Math.sin(Math.PI * rise) * 10 + pack * 4;
  legs(g, L, w, small, lift, rise, tuck);
  g.translate(0, -lift + lean * 0.4 + Math.sin(t * 1.5 + L.wide * 40) * 0.8);
  const top = -158 + small;
  const suit = has === 'fuutou';
  const coat = suit && L.beard ? '#34384a' : L.coat;
  // 髪の、うしろ
  g.save();
  g.translate(0, top - 8);
  g.rotate(tilt);
  back(g, L);
  g.restore();
  // 胴
  path(g, [[-w * 0.5, top + 8], [-w * 1.02, top + 12, -w * 1.06, top + 40], [-w * 1.12, 2], [-w * 0.9, 14, 0, 14], [w * 0.9, 14, w * 1.12, 2], [w * 1.06, top + 40], [w * 1.02, top + 12, w * 0.5, top + 8]], coat);
  // 日の当たらない側
  path(g, [[w * 0.3, top + 9], [w * 1.02, top + 12, w * 1.06, top + 40], [w * 1.12, 2], [w * 0.8, 14, w * 0.42, 14], [w * 0.55, -70, w * 0.3, top + 9]], tone(coat, 0.86));
  // えり
  path(g, [[-15, top + 4], [0, top + (suit || L.tie ? 62 : 44)], [15, top + 4]], suit ? '#ffffff' : L.in);
  if (L.tie || suit) path(g, [[-5, top + 16], [5, top + 16], [3.4, top + 23], [6.5, top + 52], [0, top + 60], [-6.5, top + 52], [-3.4, top + 23]], L.tie ?? '#3a62a0');
  line(g, [[-16, top + 5], [0, top + (suit || L.tie ? 64 : 46)], [16, top + 5]], tone(coat, 0.7), 2.4);
  if (!suit) line(g, [[0, top + 48], [0, 10]], tone(coat, 0.72), 2);
  if (id === 'ichiba') path(g, [[-w * 0.62, top + 46], [w * 0.62, top + 46], [w * 0.86, 13], [-w * 0.86, 13]], '#2a2f3a');
  if (id === 'gaku' || L.small) for (const y of [70, 96]) oval(g, 6, top + y, 2.6, 2.6, '#f0c64a');
  if (id === 'cello') for (let k = 0; k < 4; k++) line(g, [[-w * 0.95, top + 58 + k * 20], [w * 0.95, top + 58 + k * 20]], tone(coat, 0.82), 3.4);
  // 首
  box(g, -9, top - 12, 18, 24, 8, tone(L.skin, 0.88));
  hands(g, L, coat, has, pose, w, top);
  if (L.scarf) {
    path(g, [[-23, top - 2], [0, top + 10, 23, top - 2], [26, top + 16], [0, top + 30, -26, top + 16]], L.scarf);
    path(g, [[6, top + 14], [22, top + 12], [25, top + 62], [9, top + 64]], tone(L.scarf, 0.88));
    for (const y of [50, 56]) line(g, [[9, top + y], [24, top + y - 1]], '#f6efe0', 2);
  }
  // 頭
  g.translate(0, top - 6);
  g.rotate(tilt);
  head(g, L, up, shut, side, peek);
  g.restore();
}

function legs(g, L, w, small, lift, rise, tuck) {
  // すわると、ももはこちらを向いて短く見え、すねは席のかげに入る
  const sit = 1 - rise;
  const y = 128 - sit * 22;
  const c = L.legs;
  const bare = L.skin === c;
  const lap = bare ? L.coat : c;
  for (const k of [-1, 1]) {
    let x = k * w * 0.5;
    const knee = 26 - lift * 0.7;
    // 足をよける: ひざから下を、横へ引きあげる
    const sx = tuck * 24;
    const sy = tuck * 46;
    path(g, [[x - 13, knee], [x + 13, knee], [x + 10.5 + sx, y - 12 - small * 0.5 - sy], [x - 10.5 + sx, y - 12 - small * 0.5 - sy]], tone(c, 0.8 + 0.2 * rise));
    g.save();
    g.translate(sx, -sy);
    if (L.boots) {
      path(g, [[x - 15, y - 56], [x + 15, y - 56], [x + 14, y - 14], [x + 19, y, x, y], [x - 19, y, x - 14, y - 14]], L.shoe);
      line(g, [[x - 14, y - 49], [x + 14, y - 49]], '#d43c2e', 4);
    } else {
      const f = y - small * 0.5;
      path(g, [[x - 12, f - 16], [x + 12, f - 16], [x + 18, f - 2, x + 14, f], [x - 14, f], [x - 18, f - 2, x - 12, f - 16]], L.shoe);
      line(g, [[x - 9, f - 10], [x + 9, f - 10]], L.shoe === '#ffffff' ? '#c9cdd4' : tone(L.shoe, 1.3), 2);
    }
    g.restore();
    // もも
    const low = knee + 16 * sit;
    path(g, [[k, -8 - lift], [k * w * 1.04, -10 - lift], [k * w * 1.06, low - 8, k * w * 0.86, low], [k * w * 0.5, low + 5 * sit, k * w * 0.13, low], [k * 1.5, low - 8, k, -8 - lift]], tone(lap, 0.94));
    if (sit > 0.5) line(g, [[x - w * 0.27, low - 9], [x, low - 3, x + w * 0.27, low - 9]], tone(lap, 1.12), 3);
  }
}

/** 腕と、持っているもの */
function hands(g, L, coat, has, pose, w, top) {
  const { pack = 0, up = 0, t = 0, rise = 0 } = pose;
  const down = Math.max(pack, rise);
  const hold = has === 'hon' ? 'book' : L.hold;
  // かばんは、ひざの横から、持ちあがる
  const bag = has && has !== 'hon' ? has : L.bag;
  const bx = w * 0.2;
  const by = -4 - pack * 26;
  // よみものは、したくをすると、ひざに下りて消える
  const put = Math.max(up, down);
  const hy = -62 + put * 44;
  g.save();
  if (bag !== 'none') thing(g, bag, bx, by, 'back');
  g.restore();
  const hand = (k, x, y) => {
    const sx = k * w * 0.94;
    line(g, [[sx, top + 34], [k * w * 1.08, top + 88, k * w * 0.98, -34], [x, y]], tone(coat, k > 0 ? 0.76 : 0.92), 21);
    oval(g, x, y, 9.5, 8.5, L.skin);
  };
  if (hold && put < 0.97) {
    const flip = hold === 'book' ? Math.max(0, Math.sin(t * 0.9) * 6 - 5) : 0;
    hand(-1, -19, hy + 18);
    hand(1, 19, hy + 18);
    if (hold === 'book') {
      path(g, [[-27, hy - 14], [0, hy - 8], [27, hy - 14], [27, hy + 20], [0, hy + 26], [-27, hy + 20]], '#b5522f');
      path(g, [[-24, hy - 18], [0, hy - 11], [24, hy - 18], [24, hy - 13], [0, hy - 6], [-24, hy - 13]], '#fff8e6');
      line(g, [[0, hy - 7], [0, hy + 25]], '#84381f', 2);
      if (flip > 0) path(g, [[0, hy - 10], [18 - flip * 34, hy - 30], [20 - flip * 36, hy - 14], [0, hy - 5]], '#fffdf4');
    } else if (hold === 'paper') {
      path(g, [[-38, hy - 24], [0, hy - 18], [38, hy - 24], [38, hy + 26], [0, hy + 32], [-38, hy + 26]], '#e9e5d8');
      for (let k = 0; k < 5; k++) for (const m of [-1, 1]) line(g, [[m * 6, hy - 9 + k * 8], [m * 31, hy - 14 + k * 8]], '#8d897d', k ? 1.6 : 4);
      line(g, [[0, hy - 18], [0, hy + 32]], '#bcb7a6', 2);
    } else {
      box(g, -10, hy - 12, 20, 36, 4, '#17161b');
      box(g, -3, hy - 7, 6, 4, 2, '#4a4853');
    }
    for (const k of [-1, 1]) oval(g, k * (hold === 'phone' ? 11 : hold === 'book' ? 25 : 35), hy + 16, 6, 8, L.skin);
  } else if (bag !== 'none') {
    hand(-1, bx - 20, by - 18);
    hand(1, bx + 18, by - 18);
  } else {
    hand(-1, -13, -16);
    hand(1, 13, -14);
  }
  if (bag !== 'none') thing(g, bag, bx, by, 'front');
}

/** 持ちもの。(x, y) は、ひざの上のまん中の下 */
export function thing(g, name, x, y, layer) {
  g.save();
  g.translate(x, y);
  const front = layer === 'front';
  if (name === 'sao') {
    if (!front) {
      line(g, [[30, 128], [34, -230]], '#5a3a22', 6);
      line(g, [[34, -60], [36, -262]], '#c7a35a', 3.4);
    } else {
      for (const k of [20, -40, -110]) line(g, [[28, k], [37, k]], '#d43c2e', 4);
      box(g, -26, -22, 46, 34, 6, '#d9e4e2');
      box(g, -28, -27, 50, 11, 5, '#3f7f9c');
    }
  } else if (name === 'cello' && !front) {
    path(g, [[14, 124], [2, 80, 12, 40], [2, 0, 18, -40], [22, -118], [38, -118], [42, -40], [58, 0, 48, 40], [58, 80, 46, 124]], '#3a2f36');
    line(g, [[30, -112], [30, 120]], '#5c4d57', 3);
  } else if (front) {
    if (name === 'kago') {
      path(g, [[-34, -30], [32, -30], [26, 8], [-28, 8]], '#c79a52');
      for (const k of [-22, -8, 6, 20]) line(g, [[k, -28], [k * 0.86, 6]], '#94692c', 2.6);
      line(g, [[-32, -18], [30, -18]], '#94692c', 2.6);
      path(g, [[-24, -30], [-30, -56, -14, -60], [-4, -52, -6, -30]], '#4f8a4a');
      path(g, [[4, -30], [2, -48, 14, -50], [26, -48, 24, -30]], '#f4efe2');
      path(g, [[14, -48], [8, -66], [15, -56], [22, -66], [17, -48]], '#4f8a4a');
    } else if (name === 'pan') {
      path(g, [[-36, -26], [34, -26], [34, 8], [-36, 8]], '#d8b27a');
      for (const k of [-24, -1, 22]) {
        oval(g, k, -28, 13, 10, '#b9702f');
        line(g, [[k - 6, -31], [k + 2, -35]], '#e9b36c', 3);
      }
      path(g, [[-37, -24], [35, -24], [35, 9], [-37, 9]], '#e7c793');
      g.fillStyle = '#7a4a22';
      g.font = '900 20px sans-serif';
      g.textAlign = 'center';
      g.fillText('パン', -1, 1);
    } else if (name === 'randoseru') {
      box(g, -28, -44, 54, 52, 12, '#a62c26');
      path(g, [[-28, -30], [-28, -46, -14, -46], [12, -46], [26, -46, 26, -30], [26, -10], [-28, -10]], '#c93a30');
      box(g, -6, -14, 10, 10, 2, '#f0d27a');
    } else if (name === 'helmet') {
      path(g, [[-32, 0], [-32, -40, 0, -42], [32, -40, 32, 0]], '#f0b51f');
      box(g, -38, -4, 76, 9, 4, '#d69a12');
      box(g, -5, -44, 10, 40, 4, '#f7cf5b');
    } else if (name === 'hana') {
      path(g, [[-20, -30], [22, -30], [8, 12], [-6, 12]], '#ffffff');
      line(g, [[-9, -2], [11, -2]], '#e88aa0', 5);
      for (const [a, b, c] of [[-16, -38, '#f2a7b5'], [3, -44, '#ffffff'], [20, -36, '#f0c64a'], [-6, -54, '#f0c64a'], [14, -56, '#f2a7b5'], [-22, -52, '#ffffff']]) {
        for (let k = 0; k < 5; k++) oval(g, a + Math.cos(k * 1.257) * 6, b + Math.sin(k * 1.257) * 6, 5.6, 5.6, c);
        oval(g, a, b, 4, 4, '#b5702a');
      }
    } else if (name === 'omutsu') {
      box(g, -38, -52, 74, 60, 9, '#8fd0dc');
      box(g, -38, -52, 74, 15, 7, '#ffffff');
      oval(g, -1, -14, 17, 16, '#f6d2b3');
      for (const k of [-7, 5]) oval(g, k, -15, 1.9, 2.4, INK);
      line(g, [[-6, -7], [-1, -4, 4, -7]], INK, 2);
      line(g, [[-1, -31], [3, -37, 6, -32]], '#5a3a2c', 2.6);
    } else if (name === 'fuutou') {
      box(g, -22, -52, 44, 60, 2, '#e3b566');
      path(g, [[-22, -52], [22, -52], [16, -42], [-16, -42]], '#c89647');
      line(g, [[0, -34], [0, -6]], '#6b4a1c', 5);
    } else if (name === 'trunk') {
      box(g, -36, -48, 70, 56, 8, '#8c5a38');
      for (const k of [-22, 18]) box(g, k, -48, 7, 56, 1, '#5e3a22');
      line(g, [[-10, -50], [-8, -62, 6, -62], [9, -50]], '#5e3a22', 5);
    } else if (name === 'school') {
      box(g, -30, -30, 58, 36, 4, '#3b2b2b');
      line(g, [[-10, -31], [-8, -42, 6, -42], [9, -31]], '#3b2b2b', 4);
      oval(g, 22, -8, 5, 7, '#f0c64a');
    } else if (name === 'lunch') {
      box(g, -24, -22, 46, 28, 6, '#d9773a');
      path(g, [[-24, -16], [22, -16], [0, -38]], '#e88f52');
      line(g, [[-7, -36], [7, -36]], '#b65a24', 6);
    } else if (name === 'tote') {
      box(g, -26, -34, 50, 42, 3, '#e9dcc0');
      line(g, [[-14, -33], [-12, -52, -1, -52], [10, -52, 12, -33]], '#cbb98f', 4);
      box(g, -12, -20, 22, 13, 2, '#b9c9c4');
    } else if (name === 'brief') {
      box(g, -34, -32, 66, 40, 5, '#4a3227');
      line(g, [[-11, -33], [-9, -44, 7, -44], [9, -33]], '#4a3227', 5);
      box(g, -6, -22, 11, 8, 2, '#d8b45a');
    } else if (name === 'paper') {
      box(g, -24, -42, 46, 50, 2, '#f0e6cf');
      line(g, [[-12, -42], [-10, -58, 8, -58], [10, -42]], '#a98f5c', 3.4);
      oval(g, -1, -16, 10, 10, '#d43c2e');
    }
  }
  g.restore();
}

function back(g, L) {
  const h = L.hair;
  if (L.cut === 'long') path(g, [[-33, -44], [-42, 20, -34, 54], [34, 54], [42, 20, 33, -44]], h);
  else if (L.cut === 'bob') path(g, [[-31, -40], [-38, 4, -31, 18], [31, 18], [38, 4, 31, -40]], h);
  else if (L.cut === 'pony') path(g, [[14, -58], [52, -50, 40, 26], [30, 0, 18, -26]], h);
  else if (L.cut === 'bun') oval(g, 0, -80, 15, 14, h);
  else if (L.cut === 'curl') for (const [x, y] of [[-30, -46], [30, -46], [-34, -24], [34, -24], [-30, -4], [30, -4]]) oval(g, x, y, 13, 13, h);
}
function head(g, L, up, shut, side, peek) {
  const s = L.skin;
  // 顔は、うつむくと下へ、見上げると上へ
  const d = (1 - up) * 7 - up * 5;
  for (const k of [-1, 1]) oval(g, k * 28, -28 + d * 0.3, 5.5, 8, tone(s, 0.9));
  path(g, [[-27, -46], [-29, -14, -17, -2], [0, 9, 17, -2], [29, -14, 27, -46], [22, -72, 0, -72], [-22, -72, -27, -46]], s);
  path(g, [[12, -70], [24, -66, 27, -46], [29, -14, 17, -2], [8, 5, 2, 5], [20, -14, 12, -70]], tone(s, 0.93));
  const ey = -30 + d;
  const ex = side * 5;
  const brow = L.brow ?? L.hair;
  for (const k of [-1, 1]) {
    const x = k * 11.5 + ex;
    if (shut && !(peek && k > 0)) line(g, [[x - 5, ey], [x, ey + 3.4, x + 5, ey]], INK, 2.6);
    else if (shut) {
      // うす目: 片方だけ、細くあいている
      oval(g, x, ey + 1, 3.6, 2.8, INK);
      line(g, [[x - 6, ey - 2], [x + 6, ey - 2]], INK, 2.4);
    }
    else if (up < 0.45) line(g, [[x - 5, ey - 1], [x, ey + 1.6, x + 5, ey - 1]], INK, 3);
    else {
      oval(g, x, ey, 3.3, 4.3, INK);
      oval(g, x + 1, ey - 1.6, 1.1, 1.1, '#ffffff');
    }
    line(g, [[x - 6, ey - 10 - up * 3], [x, ey - 12.5 - up * 4, x + 6, ey - 10 - up * 3]], tone(brow, 0.9), L.id === 'sara' || L.cut === 'square' ? 5.4 : 2.8);
    if (L.glasses) {
      g.beginPath();
      if (L.cut === 'bald') g.arc(x, ey, 9.4, 0, TAU);
      else g.roundRect(x - 9.5, ey - 6.5, 19, 13.5, 3);
      g.strokeStyle = INK;
      g.lineWidth = 2.2;
      g.stroke();
    }
    if (!L.old && !L.beard && L.cut !== 'square') oval(g, k * 17 + ex * 0.5, ey + 11, 5, 3.2, 'rgb(224 96 74 / 0.22)');
    if (L.old) line(g, [[k * 15 + ex * 0.5, ey + 9], [k * 19 + ex * 0.5, ey + 16]], tone(s, 0.76), 1.8);
  }
  if (L.glasses) line(g, [[ex - 2, ey - 1], [ex + 2, ey - 1]], INK, 2.2);
  line(g, [[ex * 1.2 + 1, ey + 3], [ex * 1.2 + 4.5, ey + 10, ex * 1.2 - 1, ey + 11]], tone(s, 0.74), 2.2);
  if (L.beard) path(g, [[-25, -22], [-20, 2, 0, 9], [20, 2, 25, -22], [14, -9, 0, -10], [-14, -9, -25, -22]], 'rgb(38 33 31 / 0.4)');
  if (shut && !peek) oval(g, ex, ey + 19, 3.2, 3.8, tone(s, 0.5));
  else line(g, [[ex - 4.5, ey + 19], [ex, ey + 20.6, ex + 4.5, ey + 19]], '#8f3f35', 2.4);
  hair(g, L, d * 0.4);
}
function hair(g, L, d) {
  const h = L.hair;
  g.save();
  g.translate(0, d * 0.6);
  const cap = (low) => path(g, [[-30, low], [-34, -62, -16, -76], [0, -84, 16, -76], [34, -62, 30, low], [24, -52, 14, -54], [0, -50, -14, -54], [-24, -52, -30, low]], h);
  switch (L.cut) {
    case 'towel':
      cap(-30);
      path(g, [[-31, -50], [-28, -84, 0, -84], [28, -84, 31, -50], [0, -60, -31, -50]], '#f3f0e6');
      line(g, [[-29, -54], [0, -63, 29, -54]], '#3f7fb0', 4);
      path(g, [[26, -56], [44, -60], [40, -44]], '#f3f0e6');
      break;
    case 'bob':
      path(g, [[-33, -8], [-38, -66, -16, -77], [0, -84, 16, -77], [38, -66, 33, -8], [27, -8], [27, -46], [-27, -46], [-27, -8]], h);
      line(g, [[-18, -68], [-4, -74, 10, -71]], tone(h, 1.22), 4);
      break;
    case 'long':
      path(g, [[-32, 6], [-40, -64, -14, -77], [4, -84, 18, -76], [39, -62, 33, 6], [26, -10], [25, -42, 4, -62], [-20, -56, -26, -10]], h);
      line(g, [[-22, -60], [-10, -72, 2, -73]], tone(h, 1.25), 3.4);
      break;
    case 'bun':
      path(g, [[-30, -28], [-34, -64, -14, -74], [0, -80, 14, -74], [34, -64, 30, -28], [22, -58, 0, -58], [-22, -58, -30, -28]], h);
      break;
    case 'side':
      path(g, [[-30, -28], [-35, -66, -14, -76], [10, -86, 26, -70], [36, -56, 30, -28], [26, -50], [4, -56, -14, -60], [-22, -50, -26, -44]], h);
      break;
    case 'pony':
      path(g, [[-30, -26], [-35, -64, -14, -76], [6, -84, 20, -74], [35, -60, 30, -26], [24, -54, -8, -62], [-22, -54, -30, -26]], h);
      break;
    case 'curl':
      for (const [x, y, r] of [[-24, -58, 14], [-10, -70, 15], [8, -72, 15], [23, -60, 14], [0, -58, 11], [-16, -54, 9], [16, -54, 9]]) oval(g, x, y, r, r, h);
      break;
    case 'square':
      path(g, [[-30, -28], [-32, -80], [32, -80], [30, -28], [25, -54], [-25, -54]], h);
      break;
    case 'flap':
      path(g, [[-33, 0], [-38, -40, -30, -60], [-24, -88, 0, -88], [24, -88, 30, -60], [38, -40, 33, 0], [22, 2], [24, -46], [-24, -46], [-22, 2]], '#4c5a3c');
      box(g, -30, -64, 60, 19, 9, '#d8c9a3');
      for (const k of [-1, 1]) box(g, k * 28 - 7, -36, 14, 36, 7, '#d8c9a3');
      break;
    case 'cloche':
      path(g, [[-30, -20], [-34, -40, -28, -52], [28, -52], [34, -40, 30, -20], [22, -44], [-22, -44]], h);
      path(g, [[-36, -46], [-30, -88, 0, -88], [30, -88, 36, -46], [0, -58, -36, -46]], L.hat);
      line(g, [[-32, -56], [0, -67, 32, -56]], tone(L.hat, 0.7), 6);
      oval(g, 22, -62, 7, 7, '#e9b7c9');
      break;
    case 'cap':
      cap(-32);
      path(g, [[-32, -52], [-32, -88, 0, -88], [32, -88, 32, -52]], L.hat);
      path(g, [[-38, -50], [0, -62, 38, -50], [0, -46, -38, -50]], tone(L.hat, 0.84));
      break;
    case 'bald':
      for (const k of [-1, 1]) path(g, [[k * 27, -56], [k * 38, -46, k * 31, -18], [k * 25, -26]], h);
      line(g, [[-10, -66], [-2, -69, 6, -67]], 'rgb(255 255 255 / 0.5)', 4);
      break;
    default:
      cap(-34);
  }
  g.restore();
}

/** つり革をにぎる手と、袖 */
export function strapHand(g, sleeve, ring) {
  path(g, [[-15, ring + 16], [13, ring + 18], [6, ring + 78], [-32, ring + 72]], sleeve);
  path(g, [[-17, ring + 12], [15, ring + 14], [14, ring + 24], [-18, ring + 22]], tone(sleeve, 0.74));
  box(g, -15, ring - 12, 29, 26, 11, '#ecb891');
  for (const k of [-8, -1, 6]) line(g, [[k, ring - 8], [k, ring + 4]], '#c78a63', 2);
}

/**
 * 立っている人を、うしろから。(0, 0) は頭のまん中。low まで、コートがつづく。
 * すわっている人の顔と持ちものがかくれないように、手前の低いところに描く。
 */
export function behind(g, id, low, dim = 0.78) {
  const L = LOOKS[id] ?? LOOKS.new0;
  const coat = tone(L.coat, dim);
  const h = L.cut === 'bald' ? tone(L.skin, 0.92) : L.hair;
  const body = [[-14, 33], [-50, 36, -53, 72], [-49, low], [49, low], [53, 72], [50, 36, 14, 33]];
  box(g, -11, 18, 22, 26, 8, tone(L.skin, 0.84));
  path(g, body, coat);
  // ふちどりで、うしろの人と分ける
  g.strokeStyle = 'rgb(29 27 34 / 0.55)';
  g.lineWidth = 3;
  g.stroke();
  // 両わきの腕
  for (const k of [-1, 1]) line(g, [[k * 33, 66], [k * 36, 90, k * 34, low]], tone(L.coat, dim * 0.8), 3);
  path(g, [[-18, 34], [0, 48, 18, 34], [12, 30], [-12, 30]], tone(L.coat, dim * 0.72));
  for (const k of [-1, 1]) oval(g, k * 30, 4, 6, 9, tone(L.skin, 0.9));
  if (L.cut === 'bun') oval(g, 0, -34, 15, 13, h);
  if (L.cut === 'curl') for (const [x, y] of [[-24, -16], [-8, -28], [12, -28], [26, -12], [-28, 8], [28, 8], [-16, 22], [16, 22]]) oval(g, x, y, 14, 14, h);
  oval(g, 0, -1, 33, L.cut === 'square' ? 33 : 35, h);
  if (L.cut === 'square') box(g, -30, -38, 60, 30, 3, h);
  if (L.cut === 'bob') path(g, [[-31, -6], [-36, 22, -28, 30], [28, 30], [36, 22, 31, -6]], h);
  line(g, [[-17, -22], [-4, -30, 11, -27]], 'rgb(255 255 255 / 0.2)', 4);
}
