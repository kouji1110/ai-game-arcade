/**
 * 「この行列、あと何分？」の絵の部品: 冬の服の人（うしろ姿）、かめ、灯ろう、木、鳥居、拝殿。
 * どれも足もとの位置と大きさをもらって描く。`lit` は灯ろうの光（0〜1）、`side` は光の来る向き。
 */

export type Ctx = CanvasRenderingContext2D;

/** 番号から、いつも同じになる 0〜1 の値。 */
export function noise(n: number, k = 0): number {
  let t = (Math.imul(n | 0, 374761393) + Math.imul(k + 1, 668265263)) | 0;
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

const WARM = [255, 176, 92] as const;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
/** 色を、灯りの色に `t` だけ寄せる。 */
export function warm(color: string, t: number): string {
  const c = hex(color).map((v, i) => Math.round(v + (WARM[i]! - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

const COATS = ['#3b4772', '#6e3540', '#2f5a4e', '#8a6844', '#565a68', '#2b2c3a', '#b9ad96', '#4d4468', '#35607a', '#7a4a35'];
const SCARVES = ['#c9c2b4', '#a5423a', '#5d86a8', '#7b9a6a', '#b0737f', '#e4ddcc'];
const HAIR = ['#17131a', '#2a1d18', '#3d2a1e', '#8d8a88', '#1d1a24'];
const CAPS = ['#a5423a', '#d8d0bf', '#3d6b8e', '#54704a', '#2b2c3a', '#8b5a86'];

export interface Look {
  coat: string;
  scarf: string | null;
  cap: string;
  hair: string;
  head: number;
  build: number;
  tall: number;
}

export function lookOf(id: number): Look {
  const pick = <T>(list: readonly T[], k: number) => list[Math.floor(noise(id, k) * list.length)]!;
  return {
    coat: pick(COATS, 1),
    scarf: noise(id, 2) < 0.55 ? pick(SCARVES, 3) : null,
    cap: pick(CAPS, 4),
    hair: pick(HAIR, 5),
    head: Math.floor(noise(id, 6) * 7),
    build: 0.86 + noise(id, 7) * 0.3,
    tall: noise(id, 8) < 0.08 ? 0.7 : 0.9 + noise(id, 9) * 0.2,
  };
}

const oval = (g: Ctx, x: number, y: number, rx: number, ry: number, color: string) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};

/** うしろ姿の人。`h` は背の高さ、`bow` はおじぎ（0〜1）。 */
export function person(g: Ctx, x: number, y: number, h: number, look: Look, lit: number, side: number, bow = 0, shadow = true): void {
  h *= look.tall;
  const w = h * 0.44 * look.build;
  const coat = warm(look.coat, lit * 0.3);
  if (shadow) oval(g, x - side * w * 0.2, y, w * 0.62, h * 0.07, 'rgba(8,10,26,0.38)');
  g.fillStyle = '#14131f';
  g.fillRect(x - w * 0.27, y - h * 0.17, w * 0.2, h * 0.17);
  g.fillRect(x + w * 0.07, y - h * 0.17, w * 0.2, h * 0.17);
  const hem = y - h * (look.head === 5 ? 0.1 : 0.15);
  const top = y - h * (0.68 - bow * 0.1);
  const body = () => {
    g.beginPath();
    g.moveTo(x - w * 0.52, hem);
    g.quadraticCurveTo(x - w * 0.56, top + h * 0.06, x - w * 0.3, top);
    g.quadraticCurveTo(x, top - h * 0.06, x + w * 0.3, top);
    g.quadraticCurveTo(x + w * 0.56, top + h * 0.06, x + w * 0.52, hem);
    g.quadraticCurveTo(x, hem + h * 0.045, x - w * 0.52, hem);
    g.closePath();
  };
  body();
  g.fillStyle = coat;
  g.fill();
  g.save();
  body();
  g.clip();
  // 灯りの当たる側と、かげの側
  g.fillStyle = `rgba(255,190,110,${0.12 + lit * 0.42})`;
  g.fillRect(side > 0 ? x + w * 0.24 : x - w * 0.6, top - h * 0.1, w * 0.36, h);
  g.fillStyle = 'rgba(8,10,30,0.28)';
  g.fillRect(side > 0 ? x - w * 0.6 : x + w * 0.22, top - h * 0.1, w * 0.38, h);
  g.strokeStyle = 'rgba(8,10,30,0.3)';
  g.lineWidth = Math.max(0.6, h * 0.018);
  if (look.head === 2 || look.head === 4) {
    // ダウンの段
    for (const k of [0.56, 0.44, 0.32]) {
      g.beginPath();
      g.moveTo(x - w * 0.6, y - h * k);
      g.quadraticCurveTo(x, y - h * (k - 0.035), x + w * 0.6, y - h * k);
      g.stroke();
    }
  } else {
    g.beginPath();
    g.moveTo(x, hem);
    g.lineTo(x, y - h * 0.3);
    g.stroke();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(x + s * w * 0.3, top + h * 0.05);
      g.quadraticCurveTo(x + s * w * 0.42, y - h * 0.45, x + s * w * 0.36, y - h * 0.27);
      g.stroke();
    }
  }
  g.restore();

  const r = h * 0.165;
  const hy = y - h * (0.8 - bow * 0.2);
  if (look.scarf) {
    g.fillStyle = warm(look.scarf, lit * 0.25);
    g.beginPath();
    g.ellipse(x, hy + r * 0.95, r * 1.08, r * 0.45, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x + r * 0.25, hy + r, r * 0.55, r * 1.25);
  }
  const hair = warm(look.hair, lit * 0.18);
  const cap = warm(look.cap, lit * 0.25);
  const skin = warm('#c99a80', lit * 0.2);
  const ears = () => {
    oval(g, x - r * 0.93, hy + r * 0.15, r * 0.2, r * 0.26, skin);
    oval(g, x + r * 0.93, hy + r * 0.15, r * 0.2, r * 0.26, skin);
  };
  if (look.head === 2) {
    // フード
    oval(g, x, hy + r * 0.12, r * 1.16, r * 1.2, coat);
    oval(g, x, hy + r * 0.25, r * 0.62, r * 0.75, 'rgba(8,10,30,0.18)');
  } else {
    ears();
    oval(g, x, hy, r * 0.95, r, hair);
    if (look.head === 0 || look.head === 4) {
      // 毛糸のぼうし
      g.fillStyle = cap;
      g.beginPath();
      g.arc(x, hy - r * 0.08, r * 1.03, Math.PI * 0.95, Math.PI * 2.05);
      g.fill();
      g.fillRect(x - r * 1.03, hy - r * 0.2, r * 2.06, r * 0.36);
      oval(g, x, hy - r * 1.14, r * 0.36, r * 0.36, warm('#e9e4d8', lit * 0.3));
    } else if (look.head === 1) {
      // 耳あて
      g.strokeStyle = cap;
      g.lineWidth = r * 0.2;
      g.beginPath();
      g.arc(x, hy, r, Math.PI, Math.PI * 2);
      g.stroke();
      oval(g, x - r * 0.95, hy + r * 0.12, r * 0.36, r * 0.44, cap);
      oval(g, x + r * 0.95, hy + r * 0.12, r * 0.36, r * 0.44, cap);
    } else if (look.head === 3) {
      // まとめ髪
      oval(g, x, hy - r * 0.92, r * 0.48, r * 0.42, hair);
      g.strokeStyle = cap;
      g.lineWidth = r * 0.16;
      g.beginPath();
      g.moveTo(x - r * 0.35, hy - r * 0.72);
      g.lineTo(x + r * 0.35, hy - r * 0.72);
      g.stroke();
    } else if (look.head === 5) {
      // 長い髪
      g.fillStyle = hair;
      g.beginPath();
      g.moveTo(x - r * 0.95, hy);
      g.quadraticCurveTo(x - r * 1.15, hy + r * 1.9, x - r * 0.3, hy + r * 1.75);
      g.lineTo(x + r * 0.7, hy + r * 1.8);
      g.quadraticCurveTo(x + r * 1.15, hy + r, x + r * 0.95, hy);
      g.fill();
    }
  }
  g.strokeStyle = `rgba(255,204,135,${0.18 + lit * 0.6})`;
  g.lineWidth = Math.max(0.8, h * 0.022);
  g.beginPath();
  g.arc(x, hy - r * 0.05, r * 0.98, side > 0 ? -Math.PI * 0.42 : Math.PI * 1.08, side > 0 ? -Math.PI * 0.02 : Math.PI * 1.42);
  g.stroke();
}

/** 肩車の子ども。 */
export function rider(g: Ctx, x: number, y: number, h: number, look: Look, lit: number, side: number): void {
  const base = y - h * look.tall * 0.62;
  g.strokeStyle = '#1b1a2b';
  g.lineWidth = h * 0.07;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + s * h * 0.07, base - h * 0.2);
    g.lineTo(x + s * h * 0.17, base - h * 0.02);
    g.stroke();
  }
  g.lineCap = 'butt';
  person(g, x, base - h * 0.14, h * 0.58, { ...look, coat: '#b5483d', cap: '#e9e4d8', head: 0, build: 1.1, tall: 1, scarf: null }, lit, side, 0, false);
}

export function tortoise(g: Ctx, x: number, y: number, h: number, lit: number): void {
  const r = h * 0.27;
  oval(g, x, y, r * 1.15, r * 0.3, 'rgba(8,10,26,0.38)');
  const skin = warm('#6f9466', lit * 0.3);
  for (const [dx, dy] of [[-0.85, -0.2], [0.85, -0.2], [-0.7, -1.05], [0.7, -1.05]] as const) oval(g, x + dx * r, y + dy * r, r * 0.27, r * 0.23, skin);
  oval(g, x, y - r * 1.62, r * 0.36, r * 0.42, skin);
  g.fillStyle = warm('#a5423a', lit * 0.3);
  g.fillRect(x - r * 0.36, y - r * 1.38, r * 0.72, r * 0.2);
  oval(g, x, y - r * 0.68, r, r * 0.72, warm('#4d6b46', lit * 0.35));
  g.strokeStyle = 'rgba(12,20,16,0.55)';
  g.lineWidth = Math.max(0.7, r * 0.09);
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const [cx, cy] = [x + Math.cos(a) * r * 0.42, y - r * 0.72 + Math.sin(a) * r * 0.3];
    if (i) g.lineTo(cx, cy);
    else g.moveTo(cx, cy);
  }
  g.closePath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.moveTo(x + Math.cos(a) * r * 0.42, y - r * 0.72 + Math.sin(a) * r * 0.3);
    g.lineTo(x + Math.cos(a) * r * 0.95, y - r * 0.68 + Math.sin(a) * r * 0.68);
  }
  g.stroke();
}

/** 灯ろう（石の台にのった、紙の灯り）。 */
export function lantern(g: Ctx, x: number, y: number, h: number): void {
  oval(g, x, y, h * 0.2, h * 0.06, 'rgba(8,10,26,0.4)');
  g.fillStyle = '#20202f';
  g.fillRect(x - h * 0.035, y - h * 0.5, h * 0.07, h * 0.5);
  const top = y - h * 0.86;
  const halo = g.createRadialGradient(x, top + h * 0.18, 0, x, top + h * 0.18, h * 0.7);
  halo.addColorStop(0, 'rgba(255,170,80,0.34)');
  halo.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = halo;
  g.fillRect(x - h * 0.7, top + h * 0.18 - h * 0.7, h * 1.4, h * 1.4);
  g.fillStyle = '#ffc875';
  g.beginPath();
  g.roundRect(x - h * 0.14, top, h * 0.28, h * 0.36, h * 0.08);
  g.fill();
  g.fillStyle = '#ffe7b8';
  g.fillRect(x - h * 0.06, top + h * 0.05, h * 0.12, h * 0.26);
  g.strokeStyle = 'rgba(120,56,30,0.55)';
  g.lineWidth = Math.max(0.6, h * 0.016);
  for (const k of [0.12, 0.24]) {
    g.beginPath();
    g.moveTo(x - h * 0.14, top + h * k);
    g.lineTo(x + h * 0.14, top + h * k);
    g.stroke();
  }
  g.fillStyle = '#262434';
  g.beginPath();
  g.moveTo(x - h * 0.2, top + h * 0.02);
  g.lineTo(x, top - h * 0.09);
  g.lineTo(x + h * 0.2, top + h * 0.02);
  g.fill();
  g.fillRect(x - h * 0.13, top + h * 0.35, h * 0.26, h * 0.04);
  oval(g, x, top - h * 0.055, h * 0.12, h * 0.035, '#dfe5f5');
}

/** 雪ののった杉の木。 */
export function tree(g: Ctx, x: number, y: number, h: number, id: number): void {
  const w = h * (0.44 + noise(id, 11) * 0.14);
  const green = ['#14293a', '#172f3d', '#112234'][Math.floor(noise(id, 12) * 3)]!;
  g.fillStyle = '#191622';
  g.fillRect(x - h * 0.035, y - h * 0.14, h * 0.07, h * 0.14);
  for (let i = 0; i < 4; i++) {
    const base = y - h * (0.1 + i * 0.19);
    const half = (w / 2) * (1 - i * 0.2);
    const tip = base - h * 0.34;
    g.fillStyle = green;
    g.beginPath();
    g.moveTo(x - half, base);
    g.quadraticCurveTo(x, base - h * 0.06, x + half, base);
    g.lineTo(x, tip);
    g.fill();
    // 左の肩に雪
    g.fillStyle = 'rgba(203,214,242,0.68)';
    g.beginPath();
    g.moveTo(x, tip);
    g.lineTo(x - half * 0.82, base - h * 0.05);
    g.quadraticCurveTo(x - half * 0.45, base - h * 0.1, x - half * 0.3, base - h * 0.12);
    g.quadraticCurveTo(x - half * 0.12, base - h * 0.16, x + half * 0.1, tip + h * 0.1);
    g.fill();
  }
}

/** 鳥居。`half` は柱の内側の半分の幅、`h` は高さ。 */
export function torii(g: Ctx, x: number, y: number, half: number, h: number): void {
  const t = h * 0.085;
  const red = '#b4452f';
  for (const s of [-1, 1]) {
    oval(g, x + s * (half + t / 2), y, t * 1.3, t * 0.42, 'rgba(8,10,26,0.45)');
    g.fillStyle = red;
    g.fillRect(x + s * half - (s < 0 ? t : 0), y - h * 0.93, t, h * 0.93);
    g.fillStyle = s < 0 ? '#d9684a' : '#8d3325';
    g.fillRect(x + s * half - (s < 0 ? t * 0.35 : 0), y - h * 0.93, t * 0.35, h * 0.93);
    g.fillStyle = '#22202e';
    g.fillRect(x + s * half - (s < 0 ? t * 1.2 : t * 0.2), y - h * 0.09, t * 1.4, h * 0.09);
  }
  g.fillStyle = red;
  g.fillRect(x - half - t * 1.7, y - h * 0.8, (half + t * 1.7) * 2, t * 0.75);
  g.fillRect(x - t * 0.45, y - h * 0.92, t * 0.9, h * 0.13);
  const w = half + t * 3;
  const beam = (top: number, thick: number, color: string, lift: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - w, top - lift);
    g.quadraticCurveTo(x, top + lift * 0.7, x + w, top - lift);
    g.lineTo(x + w - t * 0.3, top - lift + thick);
    g.quadraticCurveTo(x, top + lift * 0.7 + thick, x - w + t * 0.3, top - lift + thick);
    g.fill();
  };
  beam(y - h * 1.02, t * 1.15, red, t * 0.8);
  beam(y - h * 1.09, t * 0.6, '#22202e', t * 0.9);
  beam(y - h * 1.14, t * 0.55, '#e3e9f8', t * 0.9);
}

/** 拝殿。`y` は石段の下、`w` は屋根の幅。 */
export function hall(g: Ctx, x: number, y: number, w: number): void {
  const h = w * 0.62;
  const glow = g.createRadialGradient(x, y - h * 0.22, 0, x, y - h * 0.22, w * 0.85);
  glow.addColorStop(0, 'rgba(255,172,80,0.42)');
  glow.addColorStop(1, 'rgba(255,172,80,0)');
  g.fillStyle = glow;
  g.fillRect(x - w, y - h * 0.22 - w * 0.85, w * 2, w * 1.7);
  const box = (l: number, t: number, bw: number, bh: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x + l * w, y - t * h, bw * w, bh * h);
  };
  // 石段
  box(-0.34, 0.07, 0.68, 0.07, '#6a7090');
  box(-0.3, 0.13, 0.6, 0.06, '#7d84a4');
  // 中の灯り
  box(-0.36, 0.5, 0.72, 0.37, '#4a2c24');
  box(-0.21, 0.48, 0.42, 0.35, '#ffb65c');
  box(-0.11, 0.45, 0.22, 0.29, '#ffd694');
  g.strokeStyle = 'rgba(90,44,26,0.6)';
  g.lineWidth = Math.max(0.6, w * 0.005);
  g.beginPath();
  for (let i = -4; i <= 4; i++) {
    g.moveTo(x + i * 0.047 * w, y - h * 0.48);
    g.lineTo(x + i * 0.047 * w, y - h * 0.13);
  }
  g.stroke();
  // 柱
  for (const l of [-0.37, -0.23, 0.2, 0.34]) box(l, 0.52, 0.03, 0.39, '#8f4330');
  // 紫の幕は使わず、白い幕と紙垂
  box(-0.36, 0.52, 0.72, 0.07, '#e9e3d4');
  g.fillStyle = '#f4efe2';
  for (const k of [-0.14, -0.05, 0.05, 0.14]) {
    g.beginPath();
    const [px, py] = [x + k * w, y - h * 0.45];
    g.moveTo(px, py);
    g.lineTo(px + w * 0.02, py + h * 0.04);
    g.lineTo(px, py + h * 0.045);
    g.lineTo(px + w * 0.018, py + h * 0.1);
    g.lineTo(px - w * 0.012, py + h * 0.055);
    g.lineTo(px + w * 0.004, py + h * 0.05);
    g.fill();
  }
  g.strokeStyle = '#d8b06a';
  g.lineWidth = Math.max(1.5, w * 0.016);
  g.beginPath();
  g.moveTo(x - w * 0.19, y - h * 0.47);
  g.quadraticCurveTo(x, y - h * 0.39, x + w * 0.19, y - h * 0.47);
  g.stroke();
  // さいせん箱
  box(-0.11, 0.19, 0.22, 0.13, '#5b3526');
  box(-0.12, 0.2, 0.24, 0.025, '#94603c');
  // 屋根（雪）
  const roof = (top: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - w * 0.56, y - h * (0.5 + top));
    g.quadraticCurveTo(x - w * 0.3, y - h * (0.58 + top), x - w * 0.22, y - h * (0.93 + top));
    g.lineTo(x + w * 0.22, y - h * (0.93 + top));
    g.quadraticCurveTo(x + w * 0.3, y - h * (0.58 + top), x + w * 0.56, y - h * (0.5 + top));
    g.quadraticCurveTo(x, y - h * (0.57 + top), x - w * 0.56, y - h * (0.5 + top));
    g.fill();
  };
  roof(0, '#1d2036');
  roof(0.045, '#c5cfee');
  box(-0.24, 1.03, 0.48, 0.055, '#232237');
  box(-0.24, 1.055, 0.48, 0.028, '#e3e9f8');
  g.strokeStyle = '#232237';
  g.lineWidth = Math.max(2, w * 0.022);
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(x + s * w * 0.14, y - h * 1.0);
    g.lineTo(x + s * w * 0.27, y - h * 1.17);
  }
  g.stroke();
}
