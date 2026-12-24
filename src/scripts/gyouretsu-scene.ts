/**
 * 「この行列、あと何分？」の絵。夜の参道を少し上から見たところ。
 *
 * 道は手前の「あなた」から奥の拝殿へのびる。列の位置は道にそった長さで決め、拝殿は先頭のすぐ先に置く。
 * 列が少なければ拝殿が近くに大きく見え、多ければ奥まで道がのびて人がつまり、それでも入らないぶんは
 * 木のかげにして、何列あるかを立て札に書く。灯ろう・鳥居・石だたみは拝殿から数えた場所にあるので、
 * 列が進むと手前へ流れて、歩いたように見える。
 */
import { hall, lantern, lookOf, noise, person, rider, torii, tortoise, tree, type Ctx } from './gyouretsu-figures';

export interface Frame {
  width: number;
  height: number;
  /** 上の文字の下の端と、下の操作の上の端（絵の中の px） */
  top: number;
  bottom: number;
  /** 道の通る横のまん中と、ふれる幅 */
  center: number;
  span: number;
}

export interface Moment {
  /** 前の列の数。動いているあいだは、小数になる */
  rows: number;
  /** これまでに進んだ列の数（人の顔ぶれを決める） */
  passed: number;
  /** おじぎをしている先頭の列（0〜1）。いなければ null */
  leaving: number | null;
  /** 歩くゆれ（0〜1 の位相） */
  walk: number;
}

interface Item {
  y: number;
  draw: () => void;
}

const PER_ROW = 3;

export function drawScene(g: Ctx, f: Frame, m: Moment): void {
  const { width: W, height: H, center: cx } = f;
  const rows = m.rows;
  // 先頭が近いほど、寄って大きく見る
  const near = 1 + 0.5 * Math.max(0, (12 - rows) / 12);
  const unit = near * Math.min(76, Math.max(34, Math.min(W * 0.125, (f.bottom - f.top) * 0.17)));
  const youY = f.bottom - unit * 0.12;
  // 拝殿の屋根が、上の文字に大きくかからない高さ
  const hallW = Math.min(W * 0.72, near * Math.min(340, Math.max(128, Math.min(W * 0.46, (f.bottom - f.top) * 0.6))));
  const farY = f.top + hallW * 0.64;
  const depth = (y: number) => Math.max(0.56, Math.min(1, 0.6 + (0.4 * (y - farY)) / Math.max(1, youY - farY)));
  const winds = rows <= 6 ? 0.45 : rows <= 16 ? 1 : rows <= 34 ? 1.5 : 2;
  const swing = f.span * (rows <= 6 ? 0.3 : 0.86);
  const pathX = (y: number) => {
    const t = (youY - y) / Math.max(1, youY - farY);
    return cx + swing * Math.sin(t * Math.PI * 2 * winds) * Math.min(1, Math.max(0, t * 4)) * (t > 1 ? 0.3 : 1);
  };

  // 道にそった長さ（遠いほど同じ px が長い）
  const table: { y: number; s: number }[] = [{ y: youY, s: 0 }];
  let px = pathX(youY);
  for (let y = youY - 2, s = 0; y >= farY - 1; y -= 2) {
    const x = pathX(y);
    s += Math.hypot(x - px, 2) / depth(y);
    px = x;
    table.push({ y, s });
  }
  const full = table.at(-1)!.s;
  const point = (s: number) => {
    let y: number;
    if (s <= 0) y = youY - s * 0.9;
    else if (s >= full) y = farY - (s - full) * 0.5;
    else {
      let lo = 0;
      let hi = table.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (table[mid]!.s < s) lo = mid;
        else hi = mid;
      }
      const a = table[lo]!;
      const b = table[hi]!;
      y = a.y + ((b.y - a.y) * (s - a.s)) / Math.max(0.001, b.s - a.s);
    }
    return { x: pathX(y), y, k: depth(y) };
  };

  // 列の間かくと、人の大きさ
  const wide = unit * 0.56;
  const tight = unit * 0.26;
  let gap = Math.min(wide, full / (rows + 0.7));
  let size = Math.min(1, Math.max(0.62, gap / (unit * 0.4)));
  let shown = rows;
  let grove: [number, number] | null = null;
  if (gap < tight) {
    gap = tight;
    size = 0.62;
    grove = [full * 0.42, full * 0.62];
    shown = Math.floor((full - (grove[1] - grove[0])) / gap - 0.7);
  }
  const frontS = grove ? full - gap * 0.7 : (rows + 0.7) * gap;
  const front = point(frontS);

  // ---- 空と地面 ----
  const horizon = front.y - hallW * 0.3;
  g.fillStyle = '#0f1432';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(235,240,255,${0.25 + noise(i, 3) * 0.6})`;
    const r = noise(i, 4) < 0.1 ? 1.6 : 0.9;
    g.fillRect(noise(i, 1) * W, noise(i, 2) * Math.max(40, horizon - 30), r, r);
  }
  // 細い月
  const moonY = Math.max(f.top + 26, horizon - Math.max(120, H * 0.2));
  if (moonY < horizon - 80) {
    g.fillStyle = '#f1ead2';
    g.beginPath();
    g.arc(W * 0.82, moonY, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0f1432';
    g.beginPath();
    g.arc(W * 0.82 - 7, moonY - 4, 14, 0, Math.PI * 2);
    g.fill();
  }
  const hill = (base: number, amp: number, color: string, k: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W + 24; x += 24) g.lineTo(x, base - amp * noise(Math.floor(x / 24), k) - amp * Math.sin((x / W) * 3 + k));
    g.lineTo(W, H);
    g.fill();
  };
  hill(horizon - 8, 22, '#171e42', 5);
  hill(horizon + 12, 13, '#222c54', 9);
  g.fillStyle = '#38446c';
  g.fillRect(0, horizon + 22, W, H);

  // 雪の上の、道と石だたみ
  const roadHalf = unit * 0.82;
  const ribbon = (half: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    const ss: number[] = [];
    for (let s = -unit * 3; s < frontS; s += 6) ss.push(s);
    ss.push(frontS);
    const at = ss.map(point);
    at.forEach((p, i) => (i ? g.lineTo(p.x - half * p.k, p.y) : g.moveTo(p.x - half * p.k, p.y)));
    for (let i = at.length - 1; i >= 0; i--) g.lineTo(at[i]!.x + half * at[i]!.k, at[i]!.y);
    g.fill();
  };
  ribbon(roadHalf * 1.16, '#2e385c');
  ribbon(roadHalf, '#4a5175');
  const stone = unit * 0.34;
  for (let n = 0; n < 400; n++) {
    const s = frontS - (n + 0.5) * stone;
    if (s < -unit * 2) break;
    const p = point(s);
    for (let c = -2; c <= 2; c++) {
      const id = n * 5 + c;
      g.fillStyle = noise(id, 21) < 0.5 ? '#565e84' : '#414768';
      g.beginPath();
      g.roundRect(p.x + (c + (noise(id, 22) - 0.5) * 0.25 + (n % 2) * 0.25) * roadHalf * 0.37 * p.k - roadHalf * 0.15 * p.k, p.y - stone * 0.28 * p.k, roadHalf * 0.31 * p.k, stone * 0.56 * p.k, 3 * p.k);
      g.fill();
    }
  }

  // ---- 灯ろうの場所 ----
  const lamps: { x: number; y: number; h: number }[] = [];
  for (let i = 0; i < 40; i++) {
    const s = frontS - unit * 0.5 - i * unit * 1.9;
    if (s < -unit) break;
    const p = point(s);
    const side = i % 2 ? 1 : -1;
    lamps.push({ x: p.x + side * roadHalf * 1.34 * p.k, y: p.y, h: unit * 1.25 * p.k });
  }
  for (const l of lamps) {
    const pool = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.h * 1.5);
    pool.addColorStop(0, 'rgba(255,170,84,0.3)');
    pool.addColorStop(1, 'rgba(255,170,84,0)');
    g.save();
    g.translate(l.x, l.y);
    g.scale(1, 0.55);
    g.translate(-l.x, -l.y);
    g.fillStyle = pool;
    g.fillRect(l.x - l.h * 1.5, l.y - l.h * 1.5, l.h * 3, l.h * 3);
    g.restore();
  }
  const light = (x: number, y: number, k: number) => {
    let sum = 0;
    let pull = 0;
    for (const l of lamps) {
      const d = Math.hypot(l.x - x, (l.y - y) * 1.3) / (unit * 2.1 * k);
      if (d >= 1) continue;
      const v = (1 - d) ** 1.4;
      sum += v;
      pull += l.x > x ? v : -v;
    }
    const near = Math.max(0, 1 - Math.hypot(front.x - x, front.y - y) / (hallW * 0.9));
    return { lit: Math.min(1, sum + near * 0.6), side: pull >= 0 ? 1 : -1 };
  };

  const items: Item[] = [];
  const add = (y: number, draw: () => void) => items.push({ y, draw });
  for (const l of lamps) add(l.y, () => lantern(g, l.x, l.y, l.h));

  // ---- 木 ----
  const stepY = unit * 0.62;
  for (let j = 0, y = horizon + 26; y < H + unit; j++, y += stepY) {
    const k = depth(y);
    for (let i = 0, x = -unit * 0.4; x < W + unit; i++, x += unit * 0.95) {
      const id = j * 97 + i;
      const tx = x + (noise(id, 31) - 0.5) * unit * 0.8;
      const ty = y + (noise(id, 32) - 0.5) * stepY;
      const h = unit * (1.3 + noise(id, 33) * 1.1) * k;
      // 木は上にのびるので、うしろにかくれる道も見て、はなす
      let off = W * 2;
      for (let up = 0; up <= 1; up += 0.25) off = Math.min(off, Math.abs(tx - pathX(Math.min(youY + unit, Math.max(front.y, ty - h * up * 0.85)))));
      const clear = roadHalf * 1.5 * k + h * 0.26;
      if (off < clear || (ty > front.y - hallW * 0.1 && ty < front.y + h && Math.abs(tx - front.x) < hallW * 0.66) || noise(id, 34) < (off < clear + unit * 1.3 ? 0.5 : 0.22)) continue;
      add(ty, () => tree(g, tx, ty, h, id));
    }
  }
  // 拝殿のうしろの森
  for (let i = 0; i < 22; i++) {
    const tx = front.x + (i - 10.5) * hallW * 0.11;
    const ty = front.y - hallW * (0.16 + noise(i, 41) * 0.12);
    add(front.y - 2, () => tree(g, tx, ty, hallW * (0.34 + noise(i, 42) * 0.26), i + 900));
  }
  add(front.y - 1, () => hall(g, front.x, front.y, hallW));

  // 鳥居は、拝殿から9列ぶん手前
  const gateS = frontS - unit * 4.6;
  if (gateS > -unit) {
    const p = point(gateS);
    add(p.y, () => torii(g, p.x, p.y, roadHalf * 1.05 * p.k, unit * 2.5 * p.k));
  }

  // ---- ならんでいる人 ----
  const tall = unit * size;
  const place = (s: number, i: number, rowId: number, bow: number) => {
    const along = point(s);
    const ahead = point(s + 8);
    const tx = ahead.x - along.x;
    const ty = ahead.y - along.y;
    const len = Math.hypot(tx, ty) || 1;
    // 道に直角に3人ならぶ
    const nx = -ty / len;
    const ny = tx / len;
    for (let c = 0; c < PER_ROW; c++) {
      const id = rowId * PER_ROW + c;
      const off = (c - 1) * unit * 0.45 * (0.55 + size * 0.45) * along.k + (noise(id, 51) - 0.5) * unit * 0.1 * along.k;
      const x = along.x + nx * off;
      const y = along.y + ny * off * 0.7 + (noise(id, 52) - 0.5) * gap * 0.3 * along.k;
      const h = tall * along.k;
      const { lit, side } = light(x, y, along.k);
      const bob = m.walk ? Math.abs(Math.sin(m.walk * Math.PI * 2 + noise(id, 53) * 3)) * h * 0.05 : 0;
      if (rowId === 3 && c === 1) add(y, () => tortoise(g, x, y - bob, h, lit));
      else
        add(y, () => {
          person(g, x, y - bob, h, lookOf(id), lit, side, bow);
          if (i > 0 && c !== 1 && noise(id, 54) < 0.04) rider(g, x, y - bob, h, lookOf(id), lit, side);
          else if (rowId === 1 && c === 2) rider(g, x, y - bob, h, lookOf(id), lit, side);
        });
    }
  };

  // i は先頭から数えた番号。あなたの列は i = rows
  const count = Math.ceil(shown - 0.001);
  if (!grove) {
    for (let i = 0; i < count; i++) place((rows - i) * gap, i, m.passed + i, 0);
  } else {
    const nearCount = Math.floor(grove[0] / gap);
    for (let k = 1; k <= nearCount; k++) place(k * gap, 1, m.passed + Math.round(rows) - k, 0);
    for (let i = 0, s = frontS - gap * 0.7; s > grove[1]; i++, s -= gap) place(s, i, m.passed + i, 0);
  }
  if (m.leaving !== null) {
    // おじぎをして、拝殿へ上がっていく
    const t = m.leaving;
    const s = frontS - gap * 0.3 + Math.max(0, t - 0.45) * unit * 1.6;
    items.push({
      y: point(s).y,
      draw: () => {
        g.globalAlpha = Math.min(1, (1 - t) * 2.4);
        const p = point(s);
        for (let c = 0; c < PER_ROW; c++) {
          const id = (m.passed - 1) * PER_ROW + c;
          person(g, p.x + (c - 1) * unit * 0.45 * p.k, p.y, tall * p.k, lookOf(id), 1, c < 1 ? 1 : -1, Math.sin(Math.min(1, t / 0.55) * Math.PI));
        }
        g.globalAlpha = 1;
      },
    });
  }
  // うしろの列
  for (const [k, c] of [[1, 0], [1, 2], [2, 1]] as const) {
    const p = point(-k * wide);
    const id = 100003 + k * 7 + c;
    const x = p.x + (c - 1) * unit * 0.5;
    add(p.y, () => person(g, x, p.y, unit, lookOf(id), 0.25, 1));
  }

  // あなた（黄色いマフラー）
  const you = point(0);
  const youH = unit * Math.max(0.92, size) * 1.1;
  const youBob = m.walk ? Math.abs(Math.sin(m.walk * Math.PI * 2)) * youH * 0.05 : 0;
  for (const [c, id] of [[-1, 200011], [1, 200027]] as const) {
    add(you.y - 1, () => person(g, you.x + c * unit * 0.52, you.y - 2, unit * Math.max(0.85, size), lookOf(id), light(you.x, you.y, 1).lit, -c));
  }
  add(you.y + 1, () => person(g, you.x, you.y - youBob, youH, { coat: '#3b4772', scarf: '#ffe500', cap: '#e4ddcc', hair: '#17131a', head: 0, build: 1.05, tall: 1 }, 0.55, 1));

  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();

  // 雪
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(240,244,255,${0.3 + noise(i, 63) * 0.5})`;
    g.beginPath();
    g.arc(noise(i, 61) * W, (noise(i, 62) * H + (m.walk + m.passed) * 6) % H, 0.8 + noise(i, 64) * 1.4, 0, Math.PI * 2);
    g.fill();
  }

  const tag = (x: number, y: number, text: string, bg: string, fg: string) => {
    g.font = '800 13px sans-serif';
    const w = g.measureText(text).width + 18;
    const left = Math.min(W - w - 4, Math.max(4, x - w / 2));
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(left, y - 12, w, 24, 12);
    g.fill();
    g.fillStyle = fg;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(text, left + w / 2, y + 0.5);
  };
  tag(you.x + unit * 1.25, you.y - youH * 0.86, 'あなた', '#ffe500', '#0f1014');

  if (grove) {
    const mid = point((grove[0] + grove[1]) / 2);
    for (let i = 0; i < 11; i++) {
      const x = mid.x + (i - 5) * unit * 0.36;
      const y = mid.y + (noise(i, 71) - 0.3) * unit * 0.8;
      tree(g, x, y + unit * 0.3, unit * (1.1 + noise(i, 72) * 0.7) * mid.k, 700 + i);
    }
    const hidden = Math.max(1, Math.round(rows - shown));
    tag(mid.x, mid.y - unit * 0.2, `木のかげに あと${hidden}列`, '#f4efe2', '#2b1d16');
  }
}
