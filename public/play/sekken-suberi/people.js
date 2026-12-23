/*
 * 銭湯の人たちの絵。立っている姿（足もとが 0,0）と、すべった姿（体のまん中が 0,0、上から見た所）。
 * 大きさは床の単位のまま。線は太めの墨、色は平ら。
 */
export const INK = '#12312f';
const SKIN = ['#f3c9a4', '#e8b48a', '#f7d8bd', '#d99f75'];

/** hair: 髪の形、cloth: 体に巻いた布、extra: 持ちもの */
export const LOOKS = [
  { skin: 1, hair: 'hage', hairc: '#2a2622', cloth: '#ffffff', line: '#e2604a', face: 'hige', top: 'tenugui' },
  { skin: 0, hair: 'mijika', hairc: '#1e2430', cloth: '#2f56a3', line: '#ffffff' },
  { skin: 2, hair: 'jii', hairc: '#f4f4ee', cloth: '#ffffff', line: '#7a93a8', face: 'mayu' },
  { skin: 0, hair: 'mijika', hairc: '#4a2e22', cloth: '#f2b632', line: '#7a4d12', face: 'megane' },
  { skin: 2, hair: 'dango', hairc: '#20202c', cloth: '#e2503f', line: '#ffd9cf' },
  { skin: 1, hair: 'baa', hairc: '#c9c6d6', cloth: '#8b6bb5', line: '#efe2ff' },
  { skin: 0, hair: 'turban', hairc: '#ffffff', cloth: '#f08aa4', line: '#ffffff' },
  { skin: 3, hair: 'mojya', hairc: '#2a2622', cloth: '#ffffff', line: '#2f56a3', face: 'ago' },
  { skin: 0, hair: 'hat', hairc: '#1e2430', cloth: '#ffffff', line: '#f2b632' },
  { skin: 2, hair: 'futatsu', hairc: '#3a2620', cloth: '#ffd35a', line: '#e2503f' },
  { skin: 1, hair: 'mage', hairc: '#17171d', cloth: '#27346b', line: '#ffffff' },
  { skin: 3, hair: 'hachimaki', hairc: '#1e2430', cloth: '#2f56a3', line: '#ffffff' },
  { skin: 0, hair: 'nagai', hairc: '#5a3524', cloth: '#ffffff', line: '#e2503f' },
  { skin: 3, hair: 'punch', hairc: '#20202c', cloth: '#e2503f', line: '#ffffff', face: 'hige' },
];

let c;
const TAU = Math.PI * 2;
function shape(fill, draw, w = 1.5) {
  c.beginPath();
  draw();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (w) {
    c.lineWidth = w;
    c.strokeStyle = INK;
    c.stroke();
  }
}
const disc = (x, y, rx, ry = rx, rot = 0) => c.ellipse(x, y, rx, ry, rot, 0, TAU);
function limbs(list, w, color) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const pass of [0, 1]) {
    c.lineWidth = pass ? w : w + 2.6;
    c.strokeStyle = pass ? color : INK;
    for (const l of list) {
      c.beginPath();
      c.moveTo(l[0], l[1]);
      for (let i = 2; i < l.length; i += 2) c.lineTo(l[i], l[i + 1]);
      c.stroke();
    }
  }
}

/** 頭。向き d は -1〜1（顔の中身が、そちらへ寄る）。mood: '' ふつう / 'wa' すべった / 'me' 目がまわった / 'yu' いい湯 */
function head(k, r, d, mood, t) {
  const skin = SKIN[k.skin];
  const x = d * r * 0.26;
  // 後ろの髪
  if (k.hair === 'nagai') for (const s of [-1, 1]) shape(k.hairc, () => c.roundRect(s * r * 0.86 - r * 0.36, -r * 0.5, r * 0.72, r * 2, r * 0.34));
  if (k.hair === 'futatsu') for (const s of [-1, 1]) shape(k.hairc, () => disc(s * r * 1.22, r * 0.1, r * 0.38, r * 0.62, s * 0.5));
  if (k.hair === 'dango') shape(k.hairc, () => disc(0, -r * 1.22, r * 0.5));
  if (k.hair === 'baa') shape(k.hairc, () => disc(0, -r * 1.12, r * 0.42));
  // 耳と顔
  for (const s of [-1, 1]) shape(skin, () => disc(s * r * 0.98, r * 0.12, r * 0.22, r * 0.28));
  shape(skin, () => disc(0, 0, r, r * 0.98));
  // 髪
  c.save();
  c.beginPath();
  disc(0, 0, r - 0.2, r * 0.98 - 0.2);
  c.clip();
  c.fillStyle = k.hairc;
  c.beginPath();
  if (k.hair === 'mijika' || k.hair === 'hat' || k.hair === 'hachimaki') {
    c.moveTo(-r * 1.2, -r * 0.05);
    c.quadraticCurveTo(-r * 0.7 + x, -r * 0.62, -r * 0.1 + x, -r * 0.4);
    c.quadraticCurveTo(r * 0.6 + x, -r * 0.7, r * 1.2, -r * 0.05);
    c.lineTo(r * 1.2, -r * 1.3);
    c.lineTo(-r * 1.2, -r * 1.3);
  } else if (k.hair === 'dango' || k.hair === 'nagai' || k.hair === 'futatsu' || k.hair === 'baa') {
    c.moveTo(-r * 1.2, r * 0.25);
    c.quadraticCurveTo(-r * 0.8 + x, -r * 0.5, x + r * 0.15, -r * 0.62);
    c.quadraticCurveTo(r * 0.85 + x, -r * 0.4, r * 1.2, r * 0.25);
    c.lineTo(r * 1.2, -r * 1.3);
    c.lineTo(-r * 1.2, -r * 1.3);
  } else if (k.hair === 'hage' || k.hair === 'jii') {
    c.ellipse(-r * 1.02, -r * 0.1, r * 0.36, r * 0.6, 0, 0, TAU);
    c.ellipse(r * 1.02, -r * 0.1, r * 0.36, r * 0.6, 0, 0, TAU);
  } else if (k.hair === 'mage') {
    c.ellipse(0, -r * 0.95, r * 1.25, r * 0.55, 0, 0, TAU);
  }
  c.fill();
  c.restore();
  if (k.hair === 'mojya' || k.hair === 'punch') {
    const n = 7;
    shape(k.hairc, () => {
      for (let i = 0; i <= n; i++) {
        const a = Math.PI + (i / n) * Math.PI;
        c.moveTo(Math.cos(a) * r * 0.9 + r * 0.32, Math.sin(a) * r * 0.86 - r * 0.12);
        disc(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.86 - r * 0.12, r * 0.32);
      }
    }, 1.2);
    c.beginPath();
    c.fillStyle = k.hairc;
    c.ellipse(0, -r * 0.62, r * 0.86, r * 0.34, 0, 0, TAU);
    c.fill();
  }
  if (k.hair === 'mage') shape(k.hairc, () => c.ellipse(x * 0.4, -r * 1.12, r * 0.3, r * 0.42, 0, 0, TAU));
  if (k.hair === 'turban') {
    shape(k.hairc, () => {
      c.moveTo(-r * 1.1, -r * 0.18);
      c.quadraticCurveTo(-r * 1.05, -r * 1.35, r * 0.1, -r * 1.42);
      c.quadraticCurveTo(r * 1.2, -r * 1.3, r * 1.1, -r * 0.18);
      c.quadraticCurveTo(0, -r * 0.72, -r * 1.1, -r * 0.18);
    });
    shape(null, () => {
      c.moveTo(-r * 0.5, -r * 1.2);
      c.quadraticCurveTo(r * 0.2, -r * 0.9, r * 0.2, -r * 0.5);
    }, 1.1);
  }
  if (k.hair === 'hat') shape('#ff8fa8', () => c.ellipse(x * 0.5, -r * 0.42, r * 1.62, r * 0.36, 0, 0, TAU));
  if (k.hair === 'hat') shape(k.hairc, () => c.ellipse(x * 0.5, -r * 0.62, r * 0.8, r * 0.46, 0, Math.PI, TAU), 1.2);
  if (k.hair === 'hachimaki') {
    shape('#ffffff', () => c.roundRect(-r * 1.04, -r * 0.62, r * 2.08, r * 0.36, r * 0.12), 1.2);
    c.fillStyle = '#e2503f';
    c.beginPath();
    disc(x, -r * 0.44, r * 0.14);
    c.fill();
  }
  if (k.top === 'tenugui') {
    shape('#ffffff', () => c.roundRect(-r * 0.62, -r * 1.24, r * 1.24, r * 0.44, r * 0.14), 1.3);
    c.fillStyle = '#e2503f';
    c.fillRect(-r * 0.4, -r * 1.2, r * 0.16, r * 0.36);
  }

  // 顔
  const ey = r * 0.12;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.fillStyle = INK;
  c.lineWidth = r * 0.16;
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.4;
    c.beginPath();
    if (mood === 'wa') {
      c.moveTo(ex - s * -r * 0.17, ey - r * 0.18);
      c.lineTo(ex - s * r * 0.14, ey);
      c.lineTo(ex - s * -r * 0.17, ey + r * 0.18);
      c.stroke();
    } else if (mood === 'me') {
      c.lineWidth = r * 0.12;
      for (let i = 0; i <= 14; i++) {
        const a = i * 0.8 + (t || 0) * 5;
        const q = r * 0.018 * i;
        c.lineTo(ex + Math.cos(a) * q, ey + Math.sin(a) * q);
      }
      c.stroke();
    } else if (mood === 'yu') {
      c.arc(ex, ey + r * 0.08, r * 0.17, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else {
      disc(ex, ey, r * 0.12, r * 0.16);
      c.fill();
    }
  }
  if (k.face === 'mayu') {
    c.strokeStyle = '#ffffff';
    c.lineWidth = r * 0.22;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * r * 0.24, ey - r * 0.34);
      c.lineTo(x + s * r * 0.62, ey - r * 0.22);
      c.stroke();
    }
  }
  if (k.face === 'megane' && mood !== 'wa') {
    // くもっためがね
    for (const s of [-1, 1]) shape('rgba(255,255,255,0.92)', () => disc(x + s * r * 0.42, ey, r * 0.32), 1.3);
    c.beginPath();
    c.moveTo(x - r * 0.1, ey);
    c.lineTo(x + r * 0.1, ey);
    c.stroke();
  }
  c.fillStyle = 'rgba(232,92,80,0.42)';
  for (const s of [-1, 1]) {
    c.beginPath();
    disc(x + s * r * 0.62, r * 0.42, r * 0.2, r * 0.13);
    c.fill();
  }
  if (k.face === 'ago') {
    c.fillStyle = k.hairc;
    c.beginPath();
    c.moveTo(-r * 0.86 + x * 0.4, r * 0.42);
    c.quadraticCurveTo(x, r * 0.72, r * 0.86 + x * 0.4, r * 0.42);
    c.quadraticCurveTo(r * 0.6, r * 1.22, 0, r * 1.18);
    c.quadraticCurveTo(-r * 0.6, r * 1.22, -r * 0.86 + x * 0.4, r * 0.42);
    c.fill();
  }
  c.strokeStyle = INK;
  c.lineWidth = r * 0.14;
  c.beginPath();
  if (mood === 'wa' || mood === 'me') {
    c.ellipse(x, r * 0.58, r * 0.22, mood === 'wa' ? r * 0.28 : r * 0.14, 0, 0, TAU);
    c.fillStyle = '#7c2430';
    c.fill();
    c.stroke();
  } else {
    if (k.face === 'ago') c.strokeStyle = '#f3c9a4';
    c.arc(x, r * 0.42, r * 0.2, 0.2 * Math.PI, 0.8 * Math.PI);
    c.stroke();
  }
  if (k.face === 'hige') {
    c.strokeStyle = k.hairc;
    c.lineWidth = r * 0.2;
    c.beginPath();
    c.moveTo(x - r * 0.3, r * 0.42);
    c.quadraticCurveTo(x, r * 0.3, x + r * 0.3, r * 0.42);
    c.stroke();
  }
}

function cloth(k, top, bottom, w0, w1, belly = 0) {
  shape(k.cloth, () => {
    c.moveTo(-w0, top);
    c.quadraticCurveTo(-w1 - belly, (top + bottom) / 2, -w1, bottom);
    c.quadraticCurveTo(0, bottom + 2.4, w1, bottom);
    c.quadraticCurveTo(w1 + belly, (top + bottom) / 2, w0, top);
    c.quadraticCurveTo(0, top + 2, -w0, top);
  });
  c.save();
  c.clip();
  c.strokeStyle = k.line;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-w1 - belly, bottom - 3.6);
  c.quadraticCurveTo(0, bottom - 1, w1 + belly, bottom - 3.6);
  c.moveTo(-w1 - belly, bottom - 7);
  c.quadraticCurveTo(0, bottom - 4.4, w1 + belly, bottom - 7);
  c.stroke();
  c.restore();
}

export function oke(ctx, x, y, r, tip = 0) {
  c = ctx;
  c.save();
  c.translate(x, y);
  // 上から少し見える、木の桶
  shape('#d99a4a', () => {
    c.moveTo(-r, -r * 0.35);
    c.lineTo(-r * 0.82, r * 0.62);
    c.quadraticCurveTo(0, r * 1.02, r * 0.82, r * 0.62);
    c.lineTo(r, -r * 0.35);
  });
  c.strokeStyle = '#a5692a';
  c.lineWidth = r * 0.2;
  c.beginPath();
  c.moveTo(-r * 0.9, r * 0.2);
  c.quadraticCurveTo(0, r * 0.62, r * 0.9, r * 0.2);
  c.stroke();
  shape('#f3c67c', () => disc(0, -r * 0.35, r, r * 0.5));
  shape('#8a5423', () => disc(0, -r * 0.3, r * 0.74, r * 0.32), 0);
  c.restore();
}

/** ころがっている桶（上から見た輪）。 */
export function okeRoll(ctx, x, y, r, a) {
  c = ctx;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  shape('#f3c67c', () => disc(0, 0, r));
  shape('#b87430', () => disc(0, 0, r * 0.66), 1.2);
  c.strokeStyle = 'rgba(255,240,200,0.8)';
  c.lineWidth = r * 0.16;
  c.beginPath();
  c.arc(0, 0, r * 0.83, -2.4, -1.2);
  c.stroke();
  c.restore();
}

const SIZE = { otona: 1, toshiyori: 0.92, kodomo: 0.76, sumo: 1.5, oke: 1 };

/** 立っている・歩いている・座っている。 */
export function stand(ctx, p, t, mood = '') {
  c = ctx;
  const k = LOOKS[p.look % LOOKS.length];
  const s = SIZE[p.kind];
  const skin = SKIN[k.skin];
  const moving = p.st === 'walk' && p.turn <= 0;
  const beat = moving ? t * (p.speed * 0.11 + 4) : t * 1.6 + p.id * 1.3;
  const step = moving ? Math.sin(beat) : 0;
  const bob = moving ? Math.abs(Math.cos(beat)) * 1.6 : Math.sin(beat) * 0.4;
  const d = p.face || 0;
  c.save();
  c.translate(p.x, p.y);
  c.scale(s, s);
  c.fillStyle = 'rgba(6,50,48,0.28)';
  c.beginPath();
  disc(0, 1, 12, 4.6);
  c.fill();
  const sumo = p.kind === 'sumo';
  if (p.st === 'sit') {
    shape('#e8b565', () => c.roundRect(-8.5, -7, 17, 8, 2.4));
    limbs([[-5, -8, -7, 0], [5, -8, 7, 0]], 4.4, skin);
  } else limbs([[-4.6, -9, -4.6 + step * 1.5, -0.6 - Math.max(0, step) * 3], [4.6, -9, 4.6 + step * 1.5, -0.6 - Math.max(0, -step) * 3]], sumo ? 6 : 4.4, skin);
  c.translate(0, -bob);
  const drop = p.st === 'sit' ? 2 : 0;
  c.translate(0, drop);
  if (p.kind === 'oke') {
    limbs([[-8, -23, -11.5, -17, -8, -13], [8, -23, 11.5, -17, 8, -13]], 4, skin);
  } else if (sumo) {
    shape(skin, () => disc(0, -19, 13.6, 13));
    limbs([[-11, -25, -16, -14], [11, -25, 16, -14]], 5.6, skin);
  } else if (p.st === 'sit') limbs([[-8, -23, -9, -15, -3, -30], [8, -23, 9, -15, 3, -30]], 3.8, skin);
  else limbs([[-8, -23, -11.4, -14 + step * 2], [8, -23, 11.4, -14 - step * 2]], 3.8, skin);
  if (sumo) {
    shape(k.cloth, () => {
      c.moveTo(-13.4, -17);
      c.quadraticCurveTo(0, -11, 13.4, -17);
      c.lineTo(12, -8);
      c.quadraticCurveTo(0, -3, -12, -8);
      c.closePath();
    });
  } else cloth(k, -26, -7, 7, 9.6, p.look === 0 ? 3 : p.kind === 'toshiyori' ? 0 : 1);
  if (p.kind === 'oke') {
    limbs([[-10, -16, -3, -12], [10, -16, 3, -12]], 4, skin);
    for (let i = 0; i < 5; i++) oke(ctx, Math.sin(t * 5 + i * 0.6) * i * 0.5, -14 - i * 5.4, 8);
    c = ctx;
    c.translate(Math.sin(t * 2) * 0.6 + 11, 2);
    c.rotate(0.16);
  }
  c.save();
  c.translate(0, sumo ? -36 : p.kind === 'kodomo' ? -34 : -35.5);
  c.rotate(moving ? Math.sin(beat) * 0.04 : 0);
  head(k, sumo ? 9.4 : p.kind === 'kodomo' ? 10.6 : 9.4, d, mood, t);
  c.restore();
  c.restore();
}

/** すべった姿。a は体の向き、fly は 0〜1（はねあがって落ちるまで）、done で目がまわる。 */
export function lying(ctx, p, a, fly, done, t) {
  c = ctx;
  const k = LOOKS[p.look % LOOKS.length];
  const s = SIZE[p.kind];
  const skin = SKIN[k.skin];
  const sumo = p.kind === 'sumo';
  const up = fly < 1 ? Math.sin(fly * Math.PI) : 0;
  c.save();
  c.translate(p.x, p.y);
  c.save();
  c.scale(s, s);
  c.rotate(a);
  c.fillStyle = 'rgba(6,50,48,0.26)';
  c.beginPath();
  disc(0, 0, sumo ? 14 : 12, 20);
  c.fill();
  c.restore();
  c.translate(0, -up * 20);
  c.scale(s * (1 + up * 0.22), s * (1 + up * 0.22));
  c.rotate(a);
  const f = done ? Math.sin(t * 2 + p.id) * 0.5 : Math.sin(t * 26 + p.id) * 2.4; // 手足をばたばた
  // 足のうら
  limbs([[-4, 7, -8 - f * 0.4, 16 + f * 0.5], [4, 7, 8 - f * 0.4, 16 - f * 0.5]], sumo ? 6.4 : 4.8, skin);
  for (const q of [-1, 1]) {
    c.save();
    c.translate(q * 9 - f * 0.4, 20 + q * f * 0.5);
    c.rotate(-q * 0.42);
    shape(skin, () => disc(0, 0, sumo ? 4.4 : 3.6, sumo ? 5.8 : 5));
    c.fillStyle = 'rgba(232,92,80,0.4)';
    c.beginPath();
    disc(0, -1.6, 1.8, 1.4);
    disc(0, 2.4, 1.5, 1.4);
    c.fill();
    c.restore();
  }
  // ばんざい
  limbs([[-7, -6, -15, -12 + f, -17, -19 + f * 1.4], [7, -6, 15, -12 - f, 17, -19 - f * 1.4]], sumo ? 5.6 : 4, skin);
  if (sumo) {
    shape(skin, () => disc(0, -1, 13.4, 13));
    shape(k.cloth, () => {
      c.moveTo(-12.6, 2);
      c.quadraticCurveTo(0, 8, 12.6, 2);
      c.lineTo(9, 9.6);
      c.quadraticCurveTo(0, 13.6, -9, 9.6);
      c.closePath();
    });
  } else cloth(k, -9, 10, 7, 9.4, p.look === 0 ? 3 : 1);
  c.translate(0, sumo ? -18 : -17);
  head(k, sumo ? 9.4 : p.kind === 'kodomo' ? 10.6 : 9.4, 0, done ? 'me' : 'wa', t);
  c.restore();
}

/** 湯につかった人（頭と肩だけ）。 */
export function soak(ctx, p, t) {
  c = ctx;
  const k = LOOKS[p.look % LOOKS.length];
  const s = SIZE[p.kind] * 0.96;
  c.save();
  c.translate(p.x, p.y);
  c.scale(s, s);
  const bob = Math.sin(t * 2 + p.id * 2) * 1;
  c.save();
  c.beginPath();
  c.rect(-40, -60, 80, 61);
  c.clip();
  c.translate(0, bob);
  shape(SKIN[k.skin], () => c.ellipse(0, 1, 13, 7, 0, 0, TAU));
  c.translate(0, -10);
  head(k, 9.4, 0, 'yu', t);
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.ellipse(0, 2, 17 + bob, 4.6, 0, 0.1, Math.PI - 0.1);
  c.stroke();
  c.restore();
}

/** カメの部長。すべらない。 */
export function bucho(ctx, x, y, t) {
  c = ctx;
  c.save();
  c.translate(x, y);
  c.fillStyle = 'rgba(6,50,48,0.28)';
  c.beginPath();
  disc(0, 4, 15, 6);
  c.fill();
  for (const [lx, ly] of [[-9, 4], [9, 4], [-10, -4], [10, -4]]) shape('#8fae5d', () => disc(lx, ly, 4, 3));
  shape('#8fae5d', () => disc(0, 9, 5.4, 5));
  shape('#4d7a45', () => disc(0, -2, 13, 10.4));
  c.strokeStyle = '#2f5530';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-5, -9);
  c.lineTo(-7, -2);
  c.lineTo(-3, 5);
  c.moveTo(5, -9);
  c.lineTo(7, -2);
  c.lineTo(3, 5);
  c.moveTo(-7, -2);
  c.lineTo(7, -2);
  c.stroke();
  shape('#ffffff', () => c.roundRect(-6, -14, 12, 4.6, 1.4), 1.2);
  c.fillStyle = INK;
  for (const s of [-1, 1]) {
    c.beginPath();
    disc(s * 2.2, 9 + Math.sin(t) * 0.2, 0.8, Math.sin(t * 0.7) > 0.97 ? 0.2 : 1);
    c.fill();
  }
  c.restore();
}
