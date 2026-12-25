import { PAPER, cellOf, drawSheet, type SheetLook } from './sheet';

/**
 * 「予定がもう書いてあるカレンダー」の台所の壁。長さは mm で、紙の左上のかどが 0,0。
 * 離れると壁ぜんぶ、近づくと書きこみ1つ。動いているとき以外は、描かない。
 */
interface Camera {
  x: number;
  y: number;
  /** 1mm が、画面の何px か。 */
  k: number;
}
export interface Wall {
  /** その月の紙を見せる。turn は、めくる向き（1 次の月へ、-1 前の月へ、0 そのまま）。 */
  show(look: SheetLook, turn?: -1 | 0 | 1): void;
  far(): void;
  near(day: number, wide: boolean): void;
  /** 画面の点は、紙の上のどこか（mm）。 */
  at(clientX: number, clientY: number): [number, number];
}
const MOVE = 750;
const FLIP = 620;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

export function kitchen(canvas: HTMLCanvasElement, foot: () => number, signal: AbortSignal): Wall {
  const c = canvas.getContext('2d')!;
  let look: SheetLook | null = null;
  let aim: { day: number; wide: boolean } | null = null;
  let cam: Camera = { x: 105, y: 148, k: 2 };
  let from = cam;
  let began = -1;
  let flip: { old: HTMLCanvasElement; next: SheetLook; dir: 1 | -1; began: number } | null = null;
  let frame = 0;
  let dpr = 1;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  /** 見る所。上は題、下は操作の帯がかくすので、そのあいだのまんなかに置く。 */
  const goal = (): Camera => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const [top, bottom] = [56, foot() + 14];
    const free = Math.max(120, h - top - bottom);
    const lift = (top - bottom) / 2;
    if (!aim || !look) {
      const k = Math.min((w - 24) / PAPER.w, free / (PAPER.h + 8));
      return { x: PAPER.w / 2, y: PAPER.h / 2 - 2 - lift / k, k };
    }
    const cell = cellOf(look.month, look.first, aim.day);
    const cw = cell.w * (aim.wide ? 2 : 1);
    const k = Math.min(w / (cw + 13), free / (cell.h * 1.7), 13);
    return { x: cell.x + cw / 2, y: cell.y + cell.h / 2 - lift / k, k };
  };

  function draw(now: number) {
    frame = 0;
    const to = goal();
    const t = began < 0 ? 1 : Math.min(1, (now - began) / MOVE);
    const e = ease(t);
    const k = from.k * (to.k / from.k) ** e;
    // 倍率といっしょに動かすと、行き先がまっすぐ近づいてくる
    const p = Math.abs(to.k - from.k) < 0.01 ? e : (1 / k - 1 / from.k) / (1 / to.k - 1 / from.k);
    cam = { k, x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p };
    if (t === 1) [from, began] = [to, -1];
    const f = flip ? Math.min(1, (now - flip.began) / FLIP) : 1;
    scene(flip ? ease(f) : 1, aim ? e : began < 0 ? 0 : 1 - e);
    if (f === 1) flip = null;
    if (t < 1 || flip) ask();
  }
  const ask = () => {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(draw);
  };

  function scene(turned: number, close: number) {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const [ox, oy] = [w / 2 - cam.x * cam.k, h / 2 - cam.y * cam.k];
    const mm = () => c.setTransform(cam.k * dpr, 0, 0, cam.k * dpr, ox * dpr, oy * dpr);
    mm();
    const box = { l: -ox / cam.k, t: -oy / cam.k, r: (w - ox) / cam.k, b: (h - oy) / cam.k };
    const hour = (new Date().getTime() / 3600e3 + 9) % 24;
    const night = hour < 6 || hour >= 17.5;
    room(c, box, hour, night, look?.month ?? 1);
    const paper = (l: SheetLook | null, squash = 1, dark = 0, pic?: HTMLCanvasElement) => {
      c.save();
      c.beginPath();
      c.rect(0, 0, PAPER.w, PAPER.h * squash);
      c.clip();
      if (pic) c.drawImage(pic, 0, 0, PAPER.w, PAPER.h * squash);
      else if (l) drawSheet(c, PAPER.w * cam.k * dpr, l, [ox * dpr, oy * dpr]);
      else {
        c.fillStyle = '#fff';
        c.fillRect(0, 0, PAPER.w, PAPER.h);
      }
      mm();
      if (dark) {
        c.fillStyle = `rgb(20 24 26 / ${dark})`;
        c.fillRect(0, 0, PAPER.w, PAPER.h * squash);
      }
      c.restore();
    };
    if (flip) {
      const open = flip.dir > 0 ? turned : 1 - turned;
      const squash = Math.max(0.001, Math.cos((open * Math.PI) / 2));
      if (flip.dir > 0) {
        paper(flip.next);
        paper(null, squash, open * 0.4, flip.old);
      } else {
        paper(null, 1, 0, flip.old);
        paper(flip.next, 1, 0);
        // もどるときは、上から紙がおりてくる
        c.save();
        c.beginPath();
        c.rect(0, PAPER.h * squash, PAPER.w, PAPER.h);
        c.clip();
        paper(null, 1, 0, flip.old);
        c.restore();
      }
    } else paper(look);
    // 近づいたら、読んでいる所のほかを、うすくする
    if (aim && look && close > 0) {
      const cell = cellOf(look.month, look.first, aim.day);
      c.save();
      c.beginPath();
      c.rect(0, 0, PAPER.w, PAPER.h);
      c.rect(cell.x - 0.6, cell.y + 0.2, cell.w * (aim.wide ? 2 : 1) + 1.2, cell.h - 0.4);
      c.clip('evenodd');
      c.fillStyle = `rgb(255 255 255 / ${0.72 * close})`;
      c.fillRect(0, 0, PAPER.w, PAPER.h);
      c.restore();
    }
    pin(c);
    // 夜は台所の電気の色。近づいて読むあいだは、紙を白くもどす
    if (night) {
      c.globalCompositeOperation = 'multiply';
      const lamp = c.createRadialGradient(105, -60, 40, 105, 90, 420);
      const a = 1 - close * 0.8;
      lamp.addColorStop(0, `rgb(255 240 208 / ${a})`);
      lamp.addColorStop(1, `rgb(186 146 112 / ${a})`);
      c.fillStyle = lamp;
      c.fillRect(box.l, box.t, box.r - box.l, box.b - box.t);
      c.globalCompositeOperation = 'source-over';
    }
  }

  const fit = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    dpr = Math.min(devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (began < 0) from = goal();
    cancelAnimationFrame(frame);
    draw(performance.now());
  };
  const watch = new ResizeObserver(fit);
  watch.observe(canvas);
  signal.addEventListener('abort', () => {
    watch.disconnect();
    cancelAnimationFrame(frame);
  });

  const go = (next: typeof aim) => {
    from = cam;
    aim = next;
    if (still.matches) from = goal();
    began = still.matches ? -1 : performance.now();
    ask();
  };
  return {
    show(next, turn = 0) {
      if (turn && look && !still.matches) {
        const old = document.createElement('canvas');
        old.width = Math.min(1100, Math.round(PAPER.w * cam.k * dpr));
        old.height = Math.round((old.width * PAPER.h) / PAPER.w);
        drawSheet(old.getContext('2d')!, old.width, look);
        flip = { old, next, dir: turn, began: performance.now() };
      } else if (flip) flip.next = next;
      look = next;
      ask();
    },
    far: () => aim && go(null),
    near: (day, wide) => go({ day, wide }),
    at(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      return [cam.x + (clientX - r.left - r.width / 2) / cam.k, cam.y + (clientY - r.top - r.height / 2) / cam.k];
    },
  };
}

type Box = { l: number; t: number; r: number; b: number };
const TILE_TOP = 262;

/** 壁と、台所にあるもの。3つのマグは、書いている3人の色。 */
function room(c: CanvasRenderingContext2D, b: Box, hour: number, night: boolean, month: number) {
  const fill = (color: string, x: number, y: number, w: number, h: number, r = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const line = (color: string, w: number, ...p: number[]) => {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(p[0]!, p[1]!);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!);
    c.stroke();
  };
  c.lineCap = c.lineJoin = 'round';
  fill('#8fb5a8', b.l, b.t, b.r - b.l, b.b - b.t);
  // 下は、白いタイル
  fill('#7d9f94', b.l, TILE_TOP - 5, b.r - b.l, 5);
  fill('#c9d6d0', b.l, TILE_TOP, b.r - b.l, Math.max(0, b.b - TILE_TOP));
  for (let row = 0, y = TILE_TOP; y < b.b; row++, y += 50) {
    for (let x = Math.floor(b.l / 100) * 100 - (row % 2) * 50; x < b.r; x += 100) fill('#eef2ec', x + 1.2, y + 1.2, 97.6, 47.6, 2.5);
  }

  // 左: 窓。外は、いまの時刻の明るさ
  const [wx, wy, ww, wh] = [-262, -24, 190, 210];
  fill('#6f9287', wx - 6, wy - 2, ww + 20, wh + 16, 3);
  fill('#f4f1e6', wx - 10, wy - 10, ww + 20, wh + 20, 3);
  fill(night ? '#1b2740' : hour < 8 || hour >= 16 ? '#f2b98a' : '#a8d3e8', wx, wy, ww, wh);
  c.save();
  c.beginPath();
  c.rect(wx, wy, ww, wh);
  c.clip();
  // となりの屋根と、電線
  const far = night ? '#101828' : '#5f7f8c';
  c.fillStyle = far;
  c.beginPath();
  c.moveTo(wx, wy + 150);
  c.lineTo(wx + 62, wy + 112);
  c.lineTo(wx + 124, wy + 150);
  c.lineTo(wx + 124, wy + wh);
  c.lineTo(wx, wy + wh);
  c.fill();
  c.fillRect(wx + 120, wy + 172, 80, 60);
  line(far, 1.6, wx, wy + 52, wx + 60, wy + 62, wx + ww, wy + 44);
  line(far, 1.6, wx, wy + 68, wx + 60, wy + 78, wx + ww, wy + 60);
  if (night) fill('#ffd67a', wx + 48, wy + 158, 24, 26, 1);
  c.restore();
  fill('#f4f1e6', wx + ww / 2 - 4, wy, 8, wh);
  fill('#f4f1e6', wx - 18, wy + wh + 6, ww + 36, 9, 2);
  // 窓の台に、マグが3つ
  for (const [i, color] of ['#77767e', '#c0281c', '#1d4fae'].entries()) {
    const x = wx + 16 + i * 46;
    const [mw, mh] = i ? [27, 33] : [23, 25];
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(x + mw + 1, wy + wh + 6 - mh / 2, 6, mh * 0.27, 0, 0, 7);
    c.stroke();
    fill(color, x, wy + wh + 6 - mh, mw, mh, 3);
    fill('#ffffff40', x + 4, wy + wh + 10 - mh, 3, mh - 12, 1.5);
  }

  // 右: いまの時刻の時計
  const [hx, hy, hr] = [330, 44, 56];
  const disc = (color: string, x: number, y: number, r: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  disc('#6f9287', hx + 5, hy + 8, hr);
  disc('#2b3b38', hx, hy, hr);
  disc('#fbfaf4', hx, hy, hr - 6);
  c.fillStyle = '#17171a';
  c.font = '800 13px "Bricolage Grotesque Variable", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) c.fillText(String(n), hx + 38 * Math.sin((n * Math.PI) / 6), hy + 1 - 38 * Math.cos((n * Math.PI) / 6));
  const hand = (turn: number, len: number, w: number) => line('#17171a', w, hx, hy, hx + len * Math.sin(turn * Math.PI * 2), hy - len * Math.cos(turn * Math.PI * 2));
  hand(hour / 12, 24, 5);
  hand(hour % 1, 36, 3.4);
  disc('#c0281c', hx, hy, 3.6);

  // 右下: 道具をかける棒。いちばん右のフックは、4月まで空いている
  line('#6f9287', 5, 254, 152, 470, 152);
  line('#2b3b38', 5, 250, 147, 470, 147);
  for (const x of [272, 318, 372, 424]) line('#2b3b38', 3, x, 147, x, 156, x + 4, 160, x + 8, 156);
  line('#d7dcd8', 5, 276, 160, 276, 226);
  c.fillStyle = '#d7dcd8';
  c.beginPath();
  c.arc(276, 230, 15, 0, Math.PI);
  c.fill();
  line('#8a5a34', 7, 322, 160, 322, 196);
  fill('#a26a3e', 313, 194, 18, 48, 8);
  fill('#e9e3d2', 353, 160, 46, 74, 3);
  fill('#d9503c', 353, 214, 46, 5);
  fill('#d9503c', 353, 223, 46, 3);
  if (month >= 5) {
    c.strokeStyle = '#c0281c';
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(428, 188, 12, 28, 0, 0, 7);
    c.stroke();
    line('#c0281c', 4, 431, 214, 426, 246);
  }

  // カレンダーの影と、ひもでぶら下がったえんぴつと2本のペン
  c.fillStyle = '#6f9287';
  c.beginPath();
  c.moveTo(4, 2);
  c.lineTo(PAPER.w + 4, 2);
  c.lineTo(PAPER.w + 7, PAPER.h + 7);
  c.lineTo(7, PAPER.h + 7);
  c.fill();
  for (const [i, color] of ['#e0a42c', '#c0281c', '#1d4fae'].entries()) {
    const x = 217 + i * 9;
    const y = 74 + ((i * 13) % 22);
    line('#f4f1e6', 0.9, 224, -4, x, y);
    fill(color, x - 2.6, y, 5.2, 62, 2);
    fill(i ? '#fbfaf4' : '#f0d6ae', x - 2.6, y + 56, 5.2, 9, 1);
    fill('#17171a', x - 1, y + 64, 2, 5, 1);
  }
  disc('#2b3b38', 224, -4, 2.6);
}
/** 紙をとめている、2つの画びょう。 */
function pin(c: CanvasRenderingContext2D) {
  for (const x of [12, PAPER.w - 12]) {
    c.fillStyle = '#17171a44';
    c.beginPath();
    c.arc(x + 1, 4.4, 2.7, 0, 7);
    c.fill();
    c.fillStyle = '#c0281c';
    c.beginPath();
    c.arc(x, 3.4, 2.7, 0, 7);
    c.fill();
  }
}
