// 降水確率: 真上から見た傘。骨は10本で、1まいが10%。ポスターも、目もりも、結果も、送る絵も、ぜんぶこの傘。
export const NIGHT = '#0d1636';
const WET = ['#3a5fc4', '#1c3482'];
const DRY = ['#fdeeb4', '#f3d987'];
const TOP = -Math.PI / 2;
const TAU = Math.PI * 2;
export const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/**
 * 布の1まい。from/to は、真上から右まわりの角度（ラジアン）。R は骨の長さ。
 * wet: true なら、ぬれて水玉がつく。数（0〜1）なら、まん中からその割合だけぬれている。
 */
export function panel(c, X, Y, from, to, R, wet, seed) {
  const [a, b, m] = [TOP + from, TOP + to, TOP + (from + to) / 2];
  const at = (u, q) => [X + Math.cos(u) * q, Y + Math.sin(u) * q];
  const cloth = (r) => {
    c.beginPath();
    c.moveTo(X, Y);
    c.lineTo(...at(a, r));
    c.quadraticCurveTo(...at(m, r * (1 - 0.72 * (1 - Math.cos((to - from) / 2)) - 0.075)), ...at(b, r));
    c.closePath();
  };
  const r = rng(seed * 97 + 3);
  const shade = (seed * 37 % 10) / 10;
  const dye = ([light, dark], line) => {
    c.fillStyle = light;
    c.fill();
    c.save();
    c.clip();
    // 1まいの半分だけ、かげになる
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(X, Y);
    c.lineTo(...at(m, R * 1.4));
    c.lineTo(...at(b, R * 1.4));
    c.fill();
    c.fillStyle = `rgba(${line},${(0.04 + shade * 0.12).toFixed(3)})`;
    c.fillRect(X - R, Y - R, R * 2, R * 2);
    c.restore();
  };
  cloth(R);
  dye(wet === true ? WET : DRY, wet === true ? '6,14,60' : '190,130,20');
  const upto = wet === true ? R : typeof wet === 'number' ? R * wet : 0;
  if (upto && wet !== true) {
    c.save();
    cloth(R);
    c.clip();
    cloth(upto);
    dye(WET, '6,14,60');
    c.restore();
  }
  if (!upto) return;
  c.save();
  cloth(upto);
  c.clip();
  const n = Math.round(((to - from) / TAU) * 10 * 34 * Math.min(2.4, R / 130) * (upto / R));
  for (let j = 0; j < n; j++) {
    const [x, y] = at(a + r() * (b - a), R * 0.12 + Math.sqrt(r()) * (upto - R * 0.13));
    const k = (0.7 + r() ** 4 * 5.4) * Math.max(0.6, Math.min(1.6, R / 190));
    const dot = (dx, dy, q, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x + dx * k, y + dy * k, q * k, 0, TAU);
      c.fill();
    };
    dot(0.25, 0.35, 1, 'rgba(6,14,60,.5)');
    dot(0, 0, 1, '#7f9ff0');
    dot(-0.3, -0.35, 0.36, '#ffffff');
  }
  c.restore();
}
/** 骨と、白い先。 */
export function rib(c, X, Y, angle, R, width, color, tip = true) {
  const [x, y] = [X + Math.cos(TOP + angle) * R, Y + Math.sin(TOP + angle) * R];
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'butt';
  c.beginPath();
  c.moveTo(X, Y);
  c.lineTo(x, y);
  c.stroke();
  if (!tip) return;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(x, y, Math.max(2.4, R * 0.0155), 0, TAU);
  c.fill();
}

/** 目もりの傘。p%ぶんだけ、上から右まわりにぬれている。marks は朝の答え合わせの骨。 */
export function dial(cv, size, p, marks) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  // 何も決めていない canvas は 300×150。幅だけを見ると、ちょうど 300 のとき、傘が上半分だけになる
  if (cv.width !== Math.round(size * dpr) || cv.height !== cv.width) {
    cv.width = cv.height = Math.round(size * dpr);
    cv.style.width = cv.style.height = size + 'px';
    cv.sheets = null;
  }
  const c = cv.getContext('2d');
  const R = size / 2 - Math.max(3, size * 0.012);
  const [X, Y] = [size / 2, size / 2];
  // かわいた傘とぬれた傘を1つずつかいておき、扇の形に重ねる
  if (!cv.sheets)
    cv.sheets = [false, true].map((wet) => {
      const s = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height });
      const g = s.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = 0; i < 10; i++) panel(g, X, Y, (i * TAU) / 10, ((i + 1) * TAU) / 10, R, wet, i + 1);
      for (let i = 0; i < 10; i++) rib(g, X, Y, (i * TAU) / 10, R, Math.max(1.2, size * 0.004), wet ? '#142560' : '#c79f3a');
      return s;
    });
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, size, size);
  c.drawImage(cv.sheets[p >= 100 ? 1 : 0], 0, 0, size, size);
  const w = Math.max(3, size * 0.011);
  if (p > 0 && p < 100) {
    c.save();
    c.beginPath();
    c.moveTo(X, Y);
    c.arc(X, Y, R * 1.1, TOP, TOP + (p / 100) * TAU);
    c.closePath();
    c.clip();
    c.drawImage(cv.sheets[1], 0, 0, size, size);
    c.restore();
    rib(c, X, Y, 0, R, w, NIGHT);
    rib(c, X, Y, (p / 100) * TAU, R, w, NIGHT);
  }
  for (const m of marks || []) {
    rib(c, X, Y, (m.p / 100) * TAU, R, w * 2.6, NIGHT, false);
    c.setLineDash(m.dash ? [w * 2.2, w * 1.5] : []);
    rib(c, X, Y, (m.p / 100) * TAU, R, w * 1.2, m.color);
    c.setLineDash([]);
  }
}

/** その日の点（−300〜100）を、布の長さに。引かれた日は、布がちぎれて骨だけ残る。 */
export const cloth = (points) => ({ R: points < 0 ? 0.74 + points * 0.0005 : 0.74 + points * 0.0026, torn: points < 0 });

/**
 * 1日が布1まいの傘。days: [{ wet, R(0〜1), torn, text }]。R と torn は cloth(点)。
 * wet が数なら、言った%の分だけぬれた絵（本当の天気は言わない）。
 */
export function days(c, X, Y, R, list, font, hub = 0.36) {
  const n = list.length;
  const w = TAU / n;
  // 点の低い日のうしろに、傘のもとの形を残す（ないと、数字が宙に浮いて、こわれた絵に見えた）
  c.fillStyle = '#24346f';
  list.forEach((_, i) => {
    const at = (u, q) => [X + Math.cos(u) * q, Y + Math.sin(u) * q];
    const [a, b] = [TOP + i * w, TOP + (i + 1) * w];
    c.beginPath();
    c.moveTo(X, Y);
    c.lineTo(...at(a, R * 0.98));
    c.quadraticCurveTo(...at((a + b) / 2, R * 0.98 * (1 - 0.72 * (1 - Math.cos(w / 2)) - 0.075)), ...at(b, R * 0.98));
    c.fill();
  });
  list.forEach((d, i) => panel(c, X, Y, i * w, (i + 1) * w, R * d.R, d.wet, i + 1));
  list.forEach((d, i) => {
    const prev = list[(i + n - 1) % n];
    if (d.torn || prev.torn) rib(c, X, Y, i * w, R * 0.98, Math.max(2, R * 0.011), '#c79f3a');
    rib(c, X, Y, i * w, R * Math.max(d.R, prev.R), Math.max(2, R * 0.009), NIGHT, !d.torn && !prev.torn);
  });
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const size = R * (n > 7 ? 0.108 : 0.165);
  list.forEach((d, i) => {
    const m = TOP + (i + 0.5) * w;
    // まん中の円と、布の先のあいだ。ちぎれた布はその外。短い布では、字を小さくして布からはみ出さないようにする
    const end = d.R * (1 - 0.72 * (1 - Math.cos(w / 2)) - 0.075) - 0.02;
    const q = R * (d.torn ? 0.8 : (hub + Math.min(end, d.R * 0.95 - 0.04)) * 0.5);
    c.font = `${size}px ${font}`;
    const long = Math.abs(Math.cos(m)) * c.measureText(d.text).width + Math.abs(Math.sin(m)) * size * 0.8;
    const fit = d.torn ? 1 : Math.max(0.66, Math.min(1, (R * (end - hub)) / long));
    if (fit < 1) c.font = `${size * fit}px ${font}`;
    const [x, y] = [X + Math.cos(m) * q, Y + Math.sin(m) * q];
    const dark = !d.torn && (d.wet === false || (typeof d.wet === 'number' && d.wet < 0.7));
    c.fillStyle = dark ? NIGHT : '#ffffff';
    if (!dark) {
      c.strokeStyle = '#142560';
      c.lineWidth = size * 0.22;
      c.lineJoin = 'round';
      c.strokeText(d.text, x, y);
    }
    c.fillText(d.text, x, y);
  });
}

/* ---- 小さな傘（SVG）。帯の1日、表の見出し ---- */
const P = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
const SHAPE = `M${P(11.4, 0)}${Array.from({ length: 10 }, (_, i) => `Q${P(9.6, ((i + 0.5) * TAU) / 10)} ${P(11.4, ((i + 1) * TAU) / 10)}`).join('')}Z`;
const pie = (p) => (p >= 100 ? 'M-13 -13H13V13H-13Z' : `M0 0L${P(16, 0)}A16 16 0 ${p > 50 ? 1 : 0} 1 ${P(16, (p / 100) * TAU)}Z`);
let id = 0;
/** p% ぬれた小さな傘。 */
export function icon(p) {
  const clip = 'k' + ++id;
  return `<svg class="mini" viewBox="-12 -12 24 24" aria-hidden="true"><clipPath id="${clip}"><path d="${SHAPE}"/></clipPath><path d="${SHAPE}" fill="${DRY[1]}"/>${p > 0 ? `<path d="${pie(p)}" fill="${WET[0]}" clip-path="url(#${clip})"/>` : ''}<path d="${Array.from({ length: 10 }, (_, i) => `M0 0L${P(11.2, (i * TAU) / 10)}`).join('')}" stroke="${NIGHT}" stroke-width=".7" fill="none"/><circle r="1.700" fill="${NIGHT}"/></svg>`;
}
/** 1日の印。色つきの傘の形。 */
export const badge = () => `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${SHAPE}"/></svg>`;
