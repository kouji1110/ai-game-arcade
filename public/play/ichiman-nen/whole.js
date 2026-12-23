/*
 * 島ぜんぶを、1枚に。6つの場所を切りはなして、上から（谷・岩山・洞くつ・林・草原・海）つみかさねる。
 * 見ていないあいだの時間を、早送りで見せるときに使う。生きているみんなが、どこにいるかが、いちどに見える。
 */
import { INK } from './draw.js';
import { behind, front, gusts, land, skyOf } from './scene.js';
import { LAND } from './world.js';

const PAPER = '#fffaf3';
const FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
/** 場所ごとの、左はし・右はし・下のはしと、ほしい高さ（島の長さで）。 */
const PARTS = [
  ['tani', 8500, 10260, 205, 690], ['iwa', 6640, 8460, 46, 610], ['ana', 5060, 6760, 62, 260],
  ['mori', 3390, 5110, 76, 420], ['hara', 1720, 3410, 76, 310], ['umi', 0, 1740, 392, 420],
];
const TALL = PARTS.reduce((sum, q) => sum + q[4], 0);
const WIDEST = 1820;

/** 6つの場所を、どこに置くか。横長の画面では2列。 */
export function cells(w, h) {
  const cols = w > h * 1.1 ? 2 : 1;
  const wide = w / cols;
  // 高さが足りない画面では、少し小さく描いて、となりの場所のはしまで写す（高い所の子が、切れないように）
  const full = wide / WIDEST;
  const k = Math.max(full * 0.76, Math.min(full, cols === 2 ? h / 3 / 640 : h / TALL));
  let y = 0;
  return PARTS.map(([home, x0, x1, y1, tall], i) => {
    const left = home === 'umi' ? 0 : (x0 + x1) / 2 - wide / k / 2;
    const cell = { home, x: (i % cols) * wide, y: cols === 2 ? (Math.floor(i / 2) * h) / 3 : y, w: wide, h: cols === 2 ? h / 3 : (h * tall) / TALL, k, x0: left, y1 };
    y += cell.h;
    return cell;
  });
}

export function createWhole() {
  let made = null;
  /** 動かない景色は、いちど描いて、とっておく。 */
  function sets(w, h, r, isle) {
    const key = [w, h, r, JSON.stringify(isle)].join();
    if (made?.key === key) return made.list;
    const list = cells(w, h).map((q) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(q.w * r), height: Math.ceil(q.h * r) });
      const c = canvas.getContext('2d');
      c.scale(r, r);
      const view = { x0: q.x0, x1: q.x0 + q.w / q.k, y1: q.y1, isle };
      c.fillStyle = skyOf(isle);
      c.fillRect(0, 0, q.w, q.h);
      c.fillStyle = isle.cold > 0 ? '#b3c4dd' : isle.cold < 0 ? '#efd092' : '#b4dfd3';
      const line = q.h - q.y1 * q.k;
      for (const [at, wide, high] of [[0.12, 0.3, 0.42], [0.55, 0.36, 0.3], [0.96, 0.28, 0.46]]) {
        c.beginPath();
        c.ellipse(q.w * at, line + 6, q.w * wide, Math.min(q.h, q.w * 0.42) * high, 0, 0, 7);
        c.fill();
      }
      place(c, q);
      behind(c, view, 3);
      land(c, view, 3);
      return { ...q, canvas, view };
    });
    made = { key, list };
    return list;
  }
  const place = (c, q) => {
    c.translate(-q.x0 * q.k, q.h - q.y1 * q.k);
    c.scale(q.k, q.k);
  };
  /** folk(home) は、その場所にいる子の数、draw(home) は、その場所の子を描く。 */
  return (c, w, h, r, isle, time, { count, draw }) => {
    for (const q of sets(w, h, r, isle)) {
      c.save();
      c.beginPath();
      c.rect(q.x, q.y, q.w, q.h);
      c.clip();
      c.translate(q.x, q.y);
      c.drawImage(q.canvas, 0, 0, q.w, q.h);
      c.save();
      place(c, q);
      if (q.home === 'tani') gusts(c, q.view, time);
      draw(q.home);
      if (q.home === 'umi') front(c, q.view, time);
      c.restore();
      const [name, n] = [LAND[q.home].name, String(count(q.home))];
      c.font = `800 13px ${FONT}`;
      const wide = c.measureText(name).width;
      c.fillStyle = PAPER;
      c.beginPath();
      c.roundRect(8, 7, wide + 47, 24, 12);
      c.fill();
      c.fillStyle = INK;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillText(name, 18, 20);
      c.font = `900 16px ${FONT}`;
      c.fillText(n, 18 + wide + 6, 20);
      c.restore();
    }
  };
}
