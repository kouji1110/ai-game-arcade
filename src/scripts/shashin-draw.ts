/**
 * 「集合写真の並び方」の写真。src/lib/shugo-shashin.ts の投影の数だけで置くので、かくれ方は計算のとおり。
 * 人は切り紙。頭の半径を1とした寸法で描く（y は下がプラス）。写真の中の色は、ここだけのもの。
 */
import { lens, type Pose, type Spot } from '../lib/shugo-shashin';

export interface Actor extends Spot {
  look: number;
  /** 歩いているときの上下（cm） */
  bob: number;
  marked: boolean;
  /** まばたきしている */
  blink?: boolean;
  /** 向こうを向いている（スマホを押して、列へ歩くとき） */
  back?: boolean;
}
/** 写真のわくの外に、部屋がつづいて見える幅（px）。 */
export interface Bleed {
  l: number;
  r: number;
  t: number;
  b: number;
}
const NONE: Bleed = { l: 0, r: 0, t: 0, b: 0 };
export interface Scene {
  actors: Actor[];
  height: number;
  front: number;
  tall: boolean;
  outdoor: boolean;
}

type Ctx = CanvasRenderingContext2D;
type Hair = 'bald' | 'bun' | 'side' | 'bob' | 'curly' | 'fringe' | 'pigtails' | 'bowl' | 'long' | 'spiky' | 'pony' | 'buzz' | 'tuft';
type Wear = 'cardigan' | 'kimono' | 'zigzag' | 'dots' | 'stripes' | 'gakuran' | 'sailor' | 'hoodie' | 'plain';
interface Look {
  skin: string;
  hair: string;
  style: Hair;
  wear: Wear;
  cloth: string;
  trim: string;
  legs: string;
  glasses?: 'round' | 'square';
  eyes?: 'smile';
  nose: 0 | 1 | 2;
  old?: boolean;
  beard?: boolean;
}

const INK = '#2a211e';
export const LOOK: readonly Look[] = [
  { skin: '#e9b994', hair: '#d9d6cf', style: 'bald', wear: 'cardigan', cloth: '#8a5a37', trim: '#e8dcc0', legs: '#57534b', glasses: 'round', eyes: 'smile', nose: 2, old: true },
  { skin: '#f2c7a3', hair: '#b9b6b4', style: 'bun', wear: 'kimono', cloth: '#6d3b62', trim: '#d9a441', legs: '#6d3b62', eyes: 'smile', nose: 0, old: true },
  { skin: '#e8b48c', hair: '#2b2422', style: 'side', wear: 'zigzag', cloth: '#27406b', trim: '#f0e3c4', legs: '#3d3a40', glasses: 'square', nose: 1 },
  { skin: '#f6cdac', hair: '#6a3f2a', style: 'bob', wear: 'dots', cloth: '#c8432f', trim: '#fbe9d0', legs: '#2f3a52', nose: 0 },
  { skin: '#d9a07a', hair: '#3a2a22', style: 'curly', wear: 'stripes', cloth: '#2f7a5f', trim: '#ecd7ab', legs: '#6b5a48', nose: 2, beard: true },
  { skin: '#efbf9a', hair: '#1f1b1d', style: 'fringe', wear: 'gakuran', cloth: '#23252e', trim: '#e0b84a', legs: '#23252e', nose: 1 },
  { skin: '#f7cdaa', hair: '#40291f', style: 'pigtails', wear: 'stripes', cloth: '#e9a823', trim: '#fff6df', legs: '#4f7fa6', nose: 0 },
  { skin: '#fad3b4', hair: '#2a201d', style: 'bowl', wear: 'kimono', cloth: '#d6453f', trim: '#ffd9a0', legs: '#d6453f', nose: 0 },
  { skin: '#f4c9a6', hair: '#231c1f', style: 'long', wear: 'cardigan', cloth: '#5d93ad', trim: '#fdf4e4', legs: '#44405a', eyes: 'smile', nose: 1 },
  { skin: '#e3ab82', hair: '#54371f', style: 'spiky', wear: 'hoodie', cloth: '#b9852b', trim: '#f3ead6', legs: '#39465a', nose: 1 },
  { skin: '#f5caa8', hair: '#33231f', style: 'pony', wear: 'sailor', cloth: '#2c3552', trim: '#f7f4ec', legs: '#2c3552', nose: 0 },
  { skin: '#e6b08a', hair: '#2d2523', style: 'buzz', wear: 'zigzag', cloth: '#3f78a8', trim: '#f6e7c3', legs: '#4b4a44', glasses: 'round', nose: 1 },
  { skin: '#f8cfaf', hair: '#4a3022', style: 'tuft', wear: 'dots', cloth: '#e07a35', trim: '#fff1d6', legs: '#5a6b4a', nose: 0 },
  { skin: '#fbd8bd', hair: '#6b4a36', style: 'tuft', wear: 'plain', cloth: '#f3e3a1', trim: '#fffaf0', legs: '#f3e3a1', eyes: 'smile', nose: 0 },
];

/** 切った紙を1枚はる。少し下にずらした影で、重なりがわかる。 */
function piece(c: Ctx, fill: string, draw: () => void) {
  c.save();
  c.translate(0.05, 0.08);
  c.fillStyle = 'rgba(40,20,10,.22)';
  c.beginPath();
  draw();
  c.fill();
  c.restore();
  c.fillStyle = fill;
  c.beginPath();
  draw();
  c.fill();
}
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number) => {
  c.moveTo(x + rx, y);
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
};
const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number) => c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
const poly = (c: Ctx, pts: readonly number[]) => {
  c.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!);
  c.closePath();
};
const stroke = (c: Ctx, color: string, w: number, draw: () => void) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  draw();
  c.stroke();
};

function backHair(c: Ctx, l: Look) {
  const f = l.hair;
  if (l.style === 'bob') piece(c, f, () => box(c, -1.15, -1.1, 2.3, 2.05, 0.95));
  if (l.style === 'long') piece(c, f, () => box(c, -1.16, -1.1, 2.32, 2.9, 0.9));
  if (l.style === 'bun') piece(c, f, () => oval(c, 0, -0.98, 0.55, 0.45));
  if (l.style === 'pigtails')
    piece(c, f, () => {
      oval(c, -1.12, 0.2, 0.42, 0.62);
      oval(c, 1.12, 0.2, 0.42, 0.62);
    });
  if (l.style === 'pony') piece(c, f, () => c.ellipse(1.02, -0.2, 0.42, 0.95, -0.45, 0, Math.PI * 2));
}

function frontHair(c: Ctx, l: Look) {
  const f = l.hair;
  const cap = (brow: () => void) =>
    piece(c, f, () => {
      c.moveTo(-1, 0);
      c.bezierCurveTo(-1.12, -1.45, 1.12, -1.45, 1, 0);
      brow();
      c.closePath();
    });
  switch (l.style) {
    case 'bald':
      piece(c, f, () => {
        oval(c, -0.9, -0.08, 0.22, 0.45);
        oval(c, 0.9, -0.08, 0.22, 0.45);
      });
      stroke(c, f, 0.07, () => {
        c.moveTo(-0.28, -0.93);
        c.quadraticCurveTo(0, -1.22, 0.24, -0.98);
      });
      break;
    case 'bun':
      cap(() => {
        c.quadraticCurveTo(0.75, -0.72, 0, -0.66);
        c.quadraticCurveTo(-0.75, -0.72, -1, 0);
      });
      stroke(c, '#d9a441', 0.1, () => {
        c.moveTo(0.2, -1.3);
        c.lineTo(0.8, -1.12);
      });
      break;
    case 'side':
      cap(() => {
        c.lineTo(0.86, -0.35);
        c.quadraticCurveTo(0.3, -0.85, -0.45, -0.72);
        c.lineTo(-0.9, -0.28);
      });
      break;
    case 'bob':
    case 'long':
      cap(() => {
        c.quadraticCurveTo(0.8, -0.55, 0.3, -0.7);
        c.quadraticCurveTo(-0.5, -0.25, -1, 0);
      });
      break;
    case 'curly':
      piece(c, f, () => {
        for (let i = 0; i <= 8; i++) {
          const a = Math.PI * (1.02 + (i / 8) * 0.96);
          oval(c, Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.34, 0.34);
        }
      });
      break;
    case 'fringe':
    case 'bowl': {
      const y = l.style === 'bowl' ? -0.3 : -0.45;
      cap(() => {
        if (l.style === 'bowl') c.quadraticCurveTo(0, y * 2.2, -1, 0);
        else for (const [x, dy] of [[0.7, y], [0.45, -0.72], [0.15, y], [-0.15, -0.74], [-0.45, y], [-0.75, -0.68]] as const) c.lineTo(x, dy);
      });
      break;
    }
    case 'spiky':
      piece(c, f, () => poly(c, [-1, -0.2, -1.1, -0.85, -0.75, -0.82, -0.7, -1.3, -0.3, -1.05, 0, -1.42, 0.3, -1.08, 0.75, -1.3, 0.75, -0.85, 1.12, -0.8, 1, -0.2, 0.55, -0.66, -0.5, -0.66]));
      break;
    case 'buzz':
    case 'pigtails':
    case 'pony':
      cap(() => {
        c.quadraticCurveTo(0, l.style === 'buzz' ? -1.15 : -1.05, -1, 0);
      });
      if (l.style !== 'buzz')
        piece(c, '#d6453f', () => {
          if (l.style === 'pony') oval(c, 0.82, -0.82, 0.16, 0.16);
          else {
            oval(c, -0.98, -0.3, 0.17, 0.14);
            oval(c, 0.98, -0.3, 0.17, 0.14);
          }
        });
      break;
    case 'tuft':
      stroke(c, f, 0.16, () => {
        c.moveTo(0.02, -0.92);
        c.quadraticCurveTo(-0.1, -1.4, 0.3, -1.3);
      });
      cap(() => c.quadraticCurveTo(0, -1.3, -1, 0));
      break;
  }
}

function face(c: Ctx, l: Look, blink = false) {
  piece(c, l.skin, () => {
    oval(c, -0.95, 0.08, 0.17, 0.23);
    oval(c, 0.95, 0.08, 0.17, 0.23);
  });
  piece(c, l.skin, () => oval(c, 0, 0, 0.94, 1));
  c.fillStyle = 'rgba(214,84,60,.3)';
  c.beginPath();
  oval(c, -0.55, 0.32, 0.19, 0.12);
  oval(c, 0.55, 0.32, 0.19, 0.12);
  c.fill();
  if (l.beard) {
    c.fillStyle = 'rgba(58,42,34,.28)';
    c.beginPath();
    c.ellipse(0, 0.3, 0.75, 0.66, 0, 0.1, Math.PI - 0.1);
    c.fill();
    piece(c, l.hair, () => {
      c.ellipse(-0.17, 0.42, 0.22, 0.09, -0.25, 0, Math.PI * 2);
      c.moveTo(0.39, 0.42);
      c.ellipse(0.17, 0.42, 0.22, 0.09, 0.25, 0, Math.PI * 2);
    });
  }
  const brow = l.old ? '#c9c4ba' : l.hair;
  stroke(c, brow, l.old ? 0.11 : 0.075, () => {
    c.moveTo(-0.55, -0.32);
    c.quadraticCurveTo(-0.37, -0.42, -0.17, -0.34);
    c.moveTo(0.17, -0.34);
    c.quadraticCurveTo(0.37, -0.42, 0.55, -0.32);
  });
  if (blink)
    stroke(c, INK, 0.1, () => {
      // 半分とじた目は、笑った目と反対に、下へたれる
      for (const x of [-0.36, 0.36]) {
        c.moveTo(x - 0.19, -0.1);
        c.quadraticCurveTo(x, 0.08, x + 0.19, -0.1);
        c.moveTo(x - 0.08, 0);
        c.lineTo(x - 0.11, 0.1);
        c.moveTo(x + 0.08, 0);
        c.lineTo(x + 0.11, 0.1);
      }
    });
  else if (l.eyes === 'smile')
    stroke(c, INK, 0.09, () => {
      for (const x of [-0.36, 0.36]) {
        c.moveTo(x - 0.15, -0.04);
        c.quadraticCurveTo(x, -0.2, x + 0.15, -0.04);
      }
    });
  else {
    c.fillStyle = INK;
    c.beginPath();
    oval(c, -0.36, -0.08, 0.095, 0.125);
    oval(c, 0.36, -0.08, 0.095, 0.125);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    oval(c, -0.33, -0.12, 0.032, 0.032);
    oval(c, 0.39, -0.12, 0.032, 0.032);
    c.fill();
  }
  stroke(c, 'rgba(120,60,35,.7)', 0.07, () => {
    if (l.nose === 0) {
      c.moveTo(-0.05, 0.2);
      c.quadraticCurveTo(0, 0.25, 0.06, 0.2);
    } else if (l.nose === 1) {
      c.moveTo(0.02, -0.05);
      c.lineTo(0.1, 0.23);
      c.lineTo(-0.03, 0.25);
    } else {
      c.moveTo(-0.13, 0.17);
      c.quadraticCurveTo(0, 0.34, 0.13, 0.17);
    }
  });
  if (l.eyes === 'smile' || l.nose === 0) {
    piece(c, '#8e2f2a', () => {
      c.moveTo(-0.29, 0.49);
      c.quadraticCurveTo(0, 0.55, 0.29, 0.49);
      c.quadraticCurveTo(0, 0.93, -0.29, 0.49);
    });
  } else
    stroke(c, '#8e2f2a', 0.085, () => {
      c.moveTo(-0.24, 0.55);
      c.quadraticCurveTo(0, 0.72, 0.24, 0.55);
    });
  if (l.old)
    stroke(c, 'rgba(120,60,35,.35)', 0.045, () => {
      c.moveTo(-0.5, 0.42);
      c.quadraticCurveTo(-0.4, 0.55, -0.43, 0.68);
      c.moveTo(0.5, 0.42);
      c.quadraticCurveTo(0.4, 0.55, 0.43, 0.68);
      c.moveTo(-0.25, -0.62);
      c.quadraticCurveTo(0, -0.68, 0.25, -0.62);
    });
  if (l.glasses)
    stroke(c, l.glasses === 'round' ? '#6b4a2a' : '#1d1c2a', 0.075, () => {
      for (const x of [-0.37, 0.37]) {
        if (l.glasses === 'round') oval(c, x, -0.07, 0.27, 0.27);
        else box(c, x - 0.29, -0.27, 0.58, 0.37, 0.1);
      }
      c.moveTo(-0.09, -0.11);
      c.quadraticCurveTo(0, -0.16, 0.09, -0.11);
    });
}

/** 肩（top）から下の胴。h は半分の肩はば。 */
function torso(c: Ctx, l: Look, top: number, bottom: number, h: number) {
  const shape = () => {
    c.moveTo(-h * 0.92, bottom);
    c.lineTo(-h, top + 0.9);
    c.quadraticCurveTo(-h, top, -h * 0.45, top);
    c.lineTo(h * 0.45, top);
    c.quadraticCurveTo(h, top, h, top + 0.9);
    c.lineTo(h * 0.92, bottom);
    c.closePath();
  };
  piece(c, l.cloth, shape);
  c.save();
  c.beginPath();
  shape();
  c.clip();
  const mid = top + 1.35;
  if (l.wear === 'zigzag') {
    for (const [dy, w, col] of [[0, 0.22, l.trim], [0.55, 0.12, '#d6553f']] as const)
      stroke(c, col, w, () => {
        c.moveTo(-h - 0.2, mid + dy);
        for (let i = 0, x = -h - 0.2; x < h + 0.4; i++, x += 0.36) c.lineTo(x, mid + dy + (i % 2 ? -0.28 : 0));
      });
  } else if (l.wear === 'stripes') {
    c.fillStyle = l.trim;
    for (let y = top + 0.8; y < bottom; y += 0.75) c.fillRect(-h - 1, y, 2 * h + 2, 0.26);
  } else if (l.wear === 'dots') {
    c.fillStyle = l.trim;
    c.beginPath();
    for (let row = 0, y = top + 0.5; y < bottom; row++, y += 0.62) for (let x = -h + (row % 2) * 0.33; x < h; x += 0.66) oval(c, x, y, 0.11, 0.11);
    c.fill();
  } else if (l.wear === 'kimono') {
    c.fillStyle = l.trim;
    c.beginPath();
    for (let row = 0, y = top + 0.7; y < bottom; row++, y += 1.05) {
      for (let x = -h + (row % 2) * 0.6 + 0.2; x < h; x += 1.2) for (let k = 0; k < 5; k++) oval(c, x + Math.cos(k * 1.256) * 0.16, y + Math.sin(k * 1.256) * 0.16, 0.11, 0.11);
    }
    c.fill();
    piece(c, '#f7f1e3', () => poly(c, [-0.75, top - 0.1, -0.35, top - 0.1, 0.45, top + 1.6, 0.05, top + 1.75]));
    piece(c, l.cloth, () => poly(c, [0.75, top - 0.1, 0.45, top - 0.1, -0.2, top + 1.15, 0.1, top + 1.5]));
    piece(c, '#f7f1e3', () => poly(c, [0.62, top - 0.1, 0.38, top - 0.1, -0.05, top + 0.85, 0.12, top + 1.05]));
    piece(c, l.cloth === '#d6453f' ? '#2f7a5f' : '#d9a441', () => box(c, -h - 0.2, top + 2.05, 2 * h + 0.4, 0.85, 0.05));
    stroke(c, l.cloth === '#d6453f' ? '#ffd9a0' : '#c8432f', 0.13, () => {
      c.moveTo(-h, top + 2.48);
      c.lineTo(h, top + 2.48);
    });
  } else if (l.wear === 'cardigan') {
    piece(c, l.trim, () => poly(c, [-0.7, top - 0.1, 0.7, top - 0.1, 0, top + 1.9]));
    stroke(c, l.trim, 0.11, () => {
      c.moveTo(0, top + 1.9);
      c.lineTo(0, bottom);
    });
    c.fillStyle = '#3a2a1e';
    c.beginPath();
    for (let y = top + 2.3; y < bottom - 0.2; y += 0.7) oval(c, 0.2, y, 0.1, 0.1);
    c.fill();
  } else if (l.wear === 'gakuran') {
    stroke(c, '#4a4d5c', 0.07, () => {
      c.moveTo(0.08, top);
      c.lineTo(0.08, bottom);
    });
    c.fillStyle = l.trim;
    c.beginPath();
    for (let y = top + 0.65; y < bottom - 0.2; y += 0.72) oval(c, -0.13, y, 0.12, 0.12);
    c.fill();
    piece(c, '#f7f4ec', () => poly(c, [-0.4, top, 0.4, top, 0, top + 0.28]));
  } else if (l.wear === 'sailor') {
    piece(c, l.trim, () => poly(c, [-h * 0.78, top, h * 0.78, top, 0.1, top + 1.7, -0.1, top + 1.7]));
    piece(c, l.cloth, () => poly(c, [-h * 0.55, top, h * 0.55, top, 0, top + 1.3]));
    piece(c, '#c8432f', () => poly(c, [0, top + 1.2, -0.5, top + 2.3, 0, top + 1.95, 0.5, top + 2.3]));
  } else if (l.wear === 'hoodie') {
    stroke(c, l.trim, 0.1, () => {
      c.moveTo(-0.3, top + 0.4);
      c.lineTo(-0.36, top + 1.8);
      c.moveTo(0.3, top + 0.4);
      c.lineTo(0.36, top + 1.6);
    });
    stroke(c, 'rgba(60,30,0,.3)', 0.09, () => box(c, -h * 0.6, top + 2.4, h * 1.2, 1.3, 0.5));
  } else {
    stroke(c, l.trim, 0.2, () => {
      c.moveTo(-0.5, top + 0.1);
      c.quadraticCurveTo(0, top + 0.8, 0.5, top + 0.1);
    });
  }
  // 腕の切れ目
  stroke(c, 'rgba(30,15,5,.28)', 0.08, () => {
    for (const s of [-1, 1]) {
      c.moveTo(s * h * 0.66, top + 1.1);
      c.quadraticCurveTo(s * h * 0.62, top + 2.6, s * h * 0.68, bottom);
    }
  });
  c.restore();
  if (l.wear !== 'kimono') piece(c, l.skin, () => box(c, -0.3, top - 0.35, 0.6, 0.55, 0.2));
}

const hands = (c: Ctx, l: Look, y: number, dx: number) =>
  piece(c, l.skin, () => {
    oval(c, -dx, y, 0.28, 0.24);
    oval(c, dx, y, 0.28, 0.24);
  });

/** ground は顔の中心から床まで、seat は顔の中心からいすの座面まで（どちらも頭の半径が1）。 */
function body(c: Ctx, l: Look, pose: Pose, ground: number, h: number, r: number) {
  const top = 1.2;
  if (pose === 'held') {
    piece(c, l.cloth, () => box(c, -h, 0.85, h * 2, 2.6, 1.1));
    hands(c, l, 1.9, h * 0.85);
    return;
  }
  if (pose === 'stand') {
    const hip = top + (ground - top) * 0.44;
    piece(c, l.legs, () => {
      if (l.wear === 'kimono') box(c, -h * 0.85, hip - 0.3, h * 1.7, ground - hip - 0.1, 0.2);
      else if (l.wear === 'sailor') poly(c, [-h * 0.8, hip - 0.2, h * 0.8, hip - 0.2, h, hip + (ground - hip) * 0.5, -h, hip + (ground - hip) * 0.5]);
      else {
        box(c, -h * 0.72, hip - 0.3, h * 0.66, ground - hip + 0.2, 0.25);
        box(c, h * 0.06, hip - 0.3, h * 0.66, ground - hip + 0.2, 0.25);
      }
    });
    if (l.wear === 'sailor')
      piece(c, l.skin, () => {
        box(c, -h * 0.55, hip + (ground - hip) * 0.5, h * 0.4, (ground - hip) * 0.47, 0.2);
        box(c, h * 0.15, hip + (ground - hip) * 0.5, h * 0.4, (ground - hip) * 0.47, 0.2);
      });
    piece(c, '#f4eee0', () => {
      oval(c, -h * 0.4, ground - 0.14, h * 0.36, 0.24);
      oval(c, h * 0.4, ground - 0.14, h * 0.36, 0.24);
    });
    torso(c, l, top, hip, h);
    hands(c, l, hip + 0.25, h * 0.86);
    return;
  }
  if (pose === 'chair') {
    const seat = ground - 42 / r;
    piece(c, '#8a5a33', () => {
      box(c, -h * 1.12, 2.2, 0.3, ground - 2.2, 0.1);
      box(c, h * 1.12 - 0.3, 2.2, 0.3, ground - 2.2, 0.1);
      box(c, -h * 1.12, 2.3, h * 2.24, 0.5, 0.2);
    });
    torso(c, l, top, seat, h);
    piece(c, l.legs, () => {
      box(c, -h * 0.82, seat - 0.2, h * 0.76, ground - seat + 0.1, 0.35);
      box(c, h * 0.06, seat - 0.2, h * 0.76, ground - seat + 0.1, 0.35);
    });
    piece(c, l.legs, () => box(c, -h * 0.92, seat - 0.65, h * 1.84, 1.05, 0.5));
    stroke(c, 'rgba(20,10,0,.3)', 0.08, () => {
      c.moveTo(0, seat - 0.4);
      c.lineTo(0, ground - 0.5);
    });
    piece(c, '#f4eee0', () => {
      oval(c, -h * 0.44, ground - 0.14, h * 0.38, 0.25);
      oval(c, h * 0.44, ground - 0.14, h * 0.38, 0.25);
    });
    hands(c, l, seat - 0.55, h * 0.42);
    return;
  }
  torso(c, l, top, ground - 0.5, h);
  piece(c, l.legs, () => box(c, -h * 1.12, ground - 1.25, h * 2.24, 1.3, 0.65));
  stroke(c, 'rgba(20,10,0,.32)', 0.09, () => {
    c.moveTo(0, ground - 1.15);
    c.lineTo(0, ground - 0.05);
  });
  hands(c, l, ground - 1.25, h * 0.36);
}

function background(c: Ctx, W: number, H: number, s: Scene, o: Bleed) {
  const { h, v } = lens(s.tall);
  const X = (x: number, z: number) => W / 2 + ((x / z) / h) * (W / 2);
  const Y = (y: number, z: number) => H / 2 - (((y - s.height) / z) / v) * (H / 2);
  const wall = s.front + 190;
  const unit = W / 2 / (h * wall);
  const rect = (x: number, y: number, w: number, hh: number, fill: string) => {
    c.fillStyle = fill;
    c.fillRect(X(x, wall), Y(y + hh, wall), w * unit + 0.5, hh * unit + 0.5);
  };
  const base = Y(0, wall);
  const edge = h * wall + 60 + Math.max(o.l, o.r) / unit;
  const all = (y: number, bottom: number) => c.fillRect(-o.l, y, W + o.l + o.r, bottom - y);
  if (s.outdoor) {
    c.fillStyle = '#a9cfe4';
    all(-o.t, H + o.b);
    c.fillStyle = '#fdfaf0';
    c.beginPath();
    for (const [x, y, rr] of [[-0.3, 270, 30], [-0.2, 278, 42], [-0.1, 268, 28], [0.25, 300, 24], [0.33, 305, 34]] as const) oval(c, X(x * edge, wall), Y(y, wall), rr * unit, rr * unit * 0.6);
    c.fill();
    c.fillStyle = '#7d8a96';
    for (let x = -edge; x < edge; x += 170) {
      c.beginPath();
      poly(c, [X(x, wall), Y(150, wall), X(x + 80, wall), Y(215, wall), X(x + 160, wall), Y(150, wall)]);
      c.fill();
    }
    for (let x = -edge; x < edge; x += 26) rect(x, 0, 24, 150, Math.round(x / 26) % 2 ? '#a57b52' : '#b58a5e');
    rect(-edge, 138, edge * 2, 9, '#7c5736');
    c.fillStyle = '#d8c9a8';
    all(base, H + o.b);
    c.fillStyle = '#c2b18d';
    c.beginPath();
    for (let i = 0; i < 160; i++) {
      const z = s.front - 60 + ((i * 73) % 250);
      oval(c, X((((i * 191) % 160) / 160 - 0.5) * 3.6 * h * z, z), Y(0, z), 1.8 * unit, 0.8 * unit);
    }
    c.fill();
    // 門松
    for (const side of [-1, 1]) {
      const x = side * (h * wall - 34);
      rect(x - 22, 0, 44, 36, '#c9a25f');
      rect(x - 22, 12, 44, 5, '#8a6a37');
      rect(x - 13, 36, 9, 62, '#4f8a4a');
      rect(x - 3, 36, 9, 86, '#5f9c55');
      rect(x + 7, 36, 9, 48, '#4f8a4a');
      c.fillStyle = '#2f5d43';
      c.beginPath();
      for (const [dx, dy] of [[-22, 46], [22, 46], [-16, 60], [18, 58]] as const) oval(c, X(x + dx, wall), Y(dy, wall), 15 * unit, 9 * unit);
      c.fill();
    }
    return;
  }
  c.fillStyle = '#d9c29a';
  all(-o.t, H + o.b);
  // 障子
  for (let i = -14; i < 14; i++) {
    const x = i * 90;
    rect(x, 0, 90, 182, '#8b6440');
    rect(x + 4, 4, 82, 174, '#f6f0df');
    rect(x + 4, 4, 82, 40, '#a98059');
    for (let k = 1; k < 3; k++) rect(x + 4 + k * 27, 44, 1.6, 134, '#b69670');
    for (let y = 44; y < 178; y += 27) rect(x + 4, y, 82, 1.6, '#b69670');
  }
  rect(-edge, 182, edge * 2, 12, '#6e4a2d');
  rect(-edge, 252, edge * 2, 6, '#8b6440');
  // 欄間の上の書き初めと、まゆ玉
  rect(-52, 202, 104, 42, '#6e4a2d');
  rect(-48, 206, 96, 34, '#f4ecd8');
  c.fillStyle = INK;
  c.font = `800 ${24 * unit}px serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('福 寿', X(0, wall), Y(223, wall));
  c.fillStyle = '#b79a68';
  all(base, H + o.b);
  // 畳
  const z0 = s.front - 90;
  for (let row = 0; row < 4; row++) {
    const near = Math.max(60, wall - (row + 1) * 90);
    const far = wall - row * 90;
    for (let x = -1530 + (row % 2) * 90; x < 1530; x += 180) {
      c.beginPath();
      poly(c, [X(x, far), Y(0, far), X(x + 180, far), Y(0, far), X(x + 180, near), Y(0, near), X(x, near), Y(0, near)]);
      c.fillStyle = (row + Math.round(x / 180)) % 2 ? '#c4c283' : '#bbb878';
      c.fill();
      c.strokeStyle = '#4c5a3c';
      c.lineWidth = Math.max(1, (4 * W) / 2 / (h * Math.max(z0, far)));
      c.stroke();
    }
  }
}

/** 後ろ頭。 */
function nape(c: Ctx, l: Look) {
  if (l.style === 'bald') {
    piece(c, l.skin, () => oval(c, 0, 0, 0.96, 1));
    piece(c, l.hair, () => box(c, -0.98, 0, 1.96, 0.62, 0.3));
  } else {
    piece(c, l.hair, () => oval(c, 0, -0.08, 1.04, 1.06));
    backHair(c, l);
  }
}
/** 顔だけ（えらぶボタンに使う）。 */
export function head(cv: HTMLCanvasElement, look: number) {
  const c = cv.getContext('2d')!;
  const l = LOOK[look] ?? LOOK[2]!;
  c.clearRect(0, 0, cv.width, cv.height);
  c.save();
  c.translate(cv.width / 2, cv.height * 0.54);
  c.scale(cv.width / 3.1, cv.width / 3.1);
  backHair(c, l);
  face(c, l);
  frontHair(c, l);
  c.restore();
}

export function paint(c: Ctx, W: number, H: number, s: Scene, o: Bleed = NONE) {
  const { h, v } = lens(s.tall);
  c.save();
  c.translate(o.l, o.t);
  background(c, W, H, s, o);
  const at = (a: Actor) => {
    const k = W / 2 / (h * a.z);
    return { x: W / 2 + a.x * k, y: H / 2 - (((a.y + a.bob - s.height) / a.z) / v) * (H / 2), k };
  };
  const order = [...s.actors].sort((a, b) => b.z - a.z);
  for (const a of order) {
    const p = at(a);
    const l = LOOK[a.look] ?? LOOK[2]!;
    const unit = p.k * a.r;
    c.save();
    c.translate(p.x, p.y);
    c.scale(unit, unit);
    if (a.pose !== 'held') {
      c.fillStyle = 'rgba(50,35,10,.18)';
      c.beginPath();
      oval(c, 0, (a.y + a.bob) / a.r, a.sw / 1.6 / a.r, 0.4);
      c.fill();
    }
    backHair(c, l);
    body(c, l, a.pose, (a.y + a.bob) / a.r, a.sw / 2 / a.r, a.r);
    if (a.back) nape(c, l);
    else {
      face(c, l, a.blink);
      frontHair(c, l);
    }
    c.restore();
  }
  for (const a of order) {
    if (!a.marked) continue;
    const p = at(a);
    const unit = p.k * a.r;
    const rr = unit * 1.4;
    // かくれた顔は、手前の人の上にうすく出して、どこにいるかを見せる。
    const l = LOOK[a.look] ?? LOOK[2]!;
    c.save();
    c.beginPath();
    c.arc(p.x, p.y, rr, 0, Math.PI * 2);
    c.clip();
    c.globalAlpha = 0.62;
    c.translate(p.x, p.y);
    c.scale(unit, unit);
    backHair(c, l);
    face(c, l);
    frontHair(c, l);
    c.restore();
    for (const [col, w] of [['#14181a', 0.34], ['#ffd21f', 0.2]] as const) {
      c.strokeStyle = col;
      c.lineWidth = p.k * a.r * w;
      c.setLineDash([]);
      c.beginPath();
      c.arc(p.x, p.y, rr, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.restore();
}
