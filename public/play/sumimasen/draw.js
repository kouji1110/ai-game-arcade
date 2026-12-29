/**
 * 廊下の絵。トイレの標識の世界: 白い床、青い人たち、赤い自分。人は丸い頭と太い線だけ。
 * こちらへ来る人には目があり、同じほうへ歩く人は後ろ向きなので目がない。
 */
import { step } from './logic.js';

export const CW = 80;
export const CH = 70;
export const BLUE = '#0b4fae';
export const MET = '#8b9db6';
export const RED = '#e2233b';
export const PAPER = '#f5f4ef';
const PALE = '#cfdef2';
const INK = '#10203a';
const FONT = "'Hyoshiki', 'Hiragino Sans', sans-serif";

export const size = (s) => ({ w: s.w * CW, h: (s.h + 1.75) * CH + 16 });
/** 床の列・段から、足もとの場所へ */
export const at = (s, x, y) => [(x + 0.5) * CW, (s.h + 1.35 - y) * CH];

function limb(c, pts, w) {
  c.lineWidth = w;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

/**
 * 人ひとり。(0,0) が足もと、高さ90ほど。
 * pose: walk 0〜1 の歩き、lean かたむき、bow おじぎ 0〜1、cross 足をとじる、arms の形
 */
export function person(c, { color = BLUE, back = false, walk = 0, lean = 0, bow = 0, cross = 0, kind = 'yoke', small = 1, shock = false, eye = PAPER }) {
  c.save();
  c.scale(small * 0.86, small * 0.86);
  c.fillStyle = 'rgba(16,32,58,.13)';
  c.beginPath();
  c.ellipse(0, 1, 23, 6, 0, 0, 7);
  c.fill();
  c.strokeStyle = c.fillStyle = color;
  c.lineCap = c.lineJoin = 'round';
  const sw = Math.sin(walk * Math.PI * 2) * 6;
  const hop = Math.abs(Math.sin(walk * Math.PI * 2)) * 2;
  c.save();
  // 足はその場、上半身だけがかたむく
  if (cross) {
    const j = Math.sin(performance.now() / 60) * cross * 1.5;
    limb(c, [[-6, -32], [5 + j, -17], [-5 + j, -4]], 10);
    limb(c, [[6, -32], [-4 + j, -16], [6 + j, -4]], 10);
  } else {
    limb(c, [[-7, -32], [-7, -5 - Math.max(0, sw)]], 11);
    limb(c, [[7, -32], [7, -5 - Math.max(0, -sw)]], 11);
  }
  c.translate(0, -30 - hop);
  c.rotate(lean);
  c.scale(1, 1 - bow * 0.42);
  // 胴
  c.beginPath();
  c.roundRect(-14, -33, 28, 40, 9);
  c.fill();
  const arm = (side, x, y, x2, y2) => limb(c, [[side * 15, -27], [x, y], [x2, y2]], 8.5);
  if (kind === 'douzo') {
    arm(-1, -21, -14, -18, 0);
    arm(1, 24, -20, 37, -17);
  } else if (kind === 'sumaho') {
    arm(-1, -20, -14, -7, -13);
    arm(1, 20, -14, 7, -13);
  } else if (kind === 'daisha') {
    arm(-1, -20, -16, -16, -4);
    arm(1, 20, -16, 16, -4);
  } else if (kind === 'hanashi') {
    arm(-1, -25, -20, -26, -35);
    arm(1, 25, -20, 26, -35);
  } else if (shock) {
    arm(-1, -26, -32, -28, -46);
    arm(1, 26, -32, 28, -46);
  } else if (cross) {
    arm(-1, -21, -12, -5, 0);
    arm(1, 21, -12, 5, 0);
  } else {
    arm(-1, -20, -14, -19, 1 + sw * 0.5);
    arm(1, 20, -14, 19, 1 - sw * 0.5);
  }
  // 頭
  const hy = -49 + bow * 14;
  c.beginPath();
  c.arc(0, hy, kind === 'mane' ? 17 : 15, 0, 7);
  c.fill();
  if (kind === 'mane') {
    c.fillStyle = back ? color : '#ffc928';
    c.beginPath();
    c.arc(0, hy - 3, 17.5, Math.PI, 0);
    c.fill();
    c.fillRect(-22, hy - 5, 44, 5);
  }
  if (!back && bow < 0.5) {
    c.fillStyle = c.strokeStyle = eye;
    if (kind === 'sumaho') {
      limb(c, [[-7, hy + 5], [-3, hy + 5]], 2.6);
      limb(c, [[3, hy + 5], [7, hy + 5]], 2.6);
    } else
      for (const x of [-5, 5]) {
        c.beginPath();
        c.arc(x, hy + 1, 2.7, 0, 7);
        c.fill();
      }
    if (kind === 'hanashi') {
      c.beginPath();
      c.ellipse(0, hy + 8, 5, 2 + Math.abs(Math.sin(performance.now() / 110)) * 2.6, 0, 0, 7);
      c.fill();
    }
    if (kind === 'yoke') {
      // ネクタイ
      c.beginPath();
      c.moveTo(-3.5, -32);
      c.lineTo(3.5, -32);
      c.lineTo(4.5, -14);
      c.lineTo(0, -9);
      c.lineTo(-4.5, -14);
      c.fill();
    }
  }
  if (kind === 'sumaho') {
    c.fillStyle = back ? color : PAPER;
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.beginPath();
    c.roundRect(-7, -23, 14, 19, 3);
    c.fill();
    c.stroke();
  }
  c.restore();
  c.restore();
}
export function plant(c) {
  c.fillStyle = 'rgba(16,32,58,.13)';
  c.beginPath();
  c.ellipse(0, 1, 26, 7, 0, 0, 7);
  c.fill();
  c.fillStyle = '#2f9e62';
  for (const [x, y, a] of [[-16, -48, -0.7], [16, -48, 0.7], [-9, -62, -0.3], [9, -62, 0.3], [0, -68, 0]]) {
    c.save();
    c.translate(x * 0.55, -28);
    c.rotate(a);
    c.beginPath();
    c.ellipse(0, (y + 28) * 0.9, 9, 24, 0, 0, 7);
    c.fill();
    c.restore();
  }
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(-19, -28);
  c.lineTo(19, -28);
  c.lineTo(14, 2);
  c.lineTo(-14, 2);
  c.fill();
}
/** 便器ののった台車。右の列に人、左の列に荷物…ではなく、2列のまん中を押してくる */
export function cart(c, walk, color = BLUE) {
  c.save();
  c.translate(CW / 2, 0);
  c.save();
  c.translate(0, -14);
  person(c, { kind: 'daisha', walk, color });
  c.restore();
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(-64, -12, 128, 9, 4);
  c.fill();
  for (const x of [-50, 50]) {
    c.beginPath();
    c.arc(x, 0, 6, 0, 7);
    c.fill();
  }
  c.fillStyle = '#d9a866';
  c.fillRect(-60, -46, 56, 34);
  c.fillRect(4, -40, 54, 28);
  c.fillStyle = '#b98544';
  c.fillRect(-36, -46, 8, 34);
  c.fillRect(27, -40, 8, 28);
  c.restore();
}
/** 吹き出し。画面の横からはみ出さない */
function say(c, text, x, y, w, color, under = false) {
  c.font = `900 17px ${FONT}`;
  const tw = c.measureText(text).width + 18;
  const cx = Math.max(tw / 2 + 2, Math.min(w - tw / 2 - 2, x));
  c.fillStyle = '#fff';
  c.strokeStyle = color;
  c.lineWidth = 3;
  c.beginPath();
  c.roundRect(cx - tw / 2, y - 28, tw, 28, 14);
  c.fill();
  c.stroke();
  // しっぽ。自分のことばは足の下に出るので、上へ向く
  const [root, tip] = under ? [y - 26.5, y - 35] : [y - 1.5, y + 7];
  c.beginPath();
  c.moveTo(x - 5, root);
  c.lineTo(x, tip);
  c.lineTo(x + 5, root);
  c.fill();
  c.stroke();
  c.fillStyle = '#fff';
  c.fillRect(x - 5, under ? y - 26.5 : y - 5, 10, 3.5);
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, cx, y - 13);
}
/** トイレの標識 */
export function sign(c, x, y, k = 1) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  for (const [dx, col, skirt] of [[-9, BLUE, 0], [9, RED, 1]]) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(dx, -11, 4, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(dx - (skirt ? 3 : 6), -5);
    c.lineTo(dx + (skirt ? 3 : 6), -5);
    c.lineTo(dx + (skirt ? 7 : 3), 6);
    c.lineTo(dx + 3, 6);
    c.lineTo(dx + 3, 14);
    c.lineTo(dx - 3, 14);
    c.lineTo(dx - 3, 6);
    c.lineTo(dx - (skirt ? 7 : 3), 6);
    c.fill();
  }
  c.restore();
}

/** 場所ごとの色: 壁、ドア、ふち */
const LOOKS = {
  kaisha: ['#cfdef2', '#b7cdec', BLUE],
  chika: ['#b9bfcc', '#9aa3b5', '#2b3350'],
  kouji: ['#ffe28a', '#f3c93e', '#10203a'],
  depato: ['#f9d3d8', '#f2b3bc', '#a3142c'],
  ura: ['#ddd6ca', '#c4b9a6', '#5a4a38'],
  youchien: ['#d3edc4', '#ffd873', '#2f9e62'],
  yakusho: ['#e3ddcd', '#cfc4a8', '#3f5a4a'],
  kagaku: ['#26315f', '#3b4a86', '#10173a'],
  byouin: ['#cdeee6', '#a9dfd3', '#1c8a7b'],
  hoteru: ['#ead2b0', '#a9713d', '#5b2a1c'],
  fune: ['#dbe9f2', '#3b78a8', '#173a5c'],
  densha: ['#d5e4c3', '#94bd7a', '#2c6b3f'],
  mizu: ['#cdeff5', '#a8dfea', '#1c7f9c'],
  // 駅を出たあと。4つめと5つめは床の色（道）
  mise: ['#ffe0c2', '#e59a62', '#b3261e', '#f3ecdf', '#e6dac2'],
  ie: ['#31406e', '#8d99b8', '#1d2746', '#e6e7e4', '#d3d6d6'],
  genkan: ['#31406e', '#a9713d', '#3b2416', '#e6e7e4', '#d3d6d6'],
};
/** 奥の壁: 商店街はひさし、住宅街は屋根とあかりのついた窓 */
function street(c, w, side, wall, look, trim) {
  for (let x = -Math.ceil(side / CW) * CW; x < w + side; x += CW) {
    if (look === 'mise') {
      for (let i = 0; i < 5; i += 1) {
        c.fillStyle = i % 2 ? '#fff' : trim;
        c.fillRect(x + i * 16, wall - 58, 16, 18);
        c.beginPath();
        c.arc(x + i * 16 + 8, wall - 40, 8, 0, Math.PI);
        c.fill();
      }
    } else {
      c.fillStyle = trim;
      c.beginPath();
      c.moveTo(x + 2, wall - 40);
      c.lineTo(x + CW / 2, wall - 68);
      c.lineTo(x + CW - 2, wall - 40);
      c.fill();
      c.fillRect(x + 8, wall - 42, CW - 16, 32);
      c.fillStyle = '#ffd873';
      c.fillRect(x + 30, wall - 36, 20, 16);
    }
  }
}
/** 廊下ぜんぶ。side は左右の壁の幅 */
function hall(c, s, side, open, look = 'kaisha', exit = false) {
  const [paint1, door, trim, floor = PAPER, check = '#e4e7ea'] = LOOKS[look];
  const { w, h } = size(s);
  const wall = 1.05 * CH;
  c.fillStyle = paint1;
  c.fillRect(-side, -400, w + side * 2, h + 800);
  // 両がわの部屋のドア（横に長い画面で見える）
  for (let i = 0; i < 4; i += 1)
    for (const d of [-1, 1])
      for (let j = 0; j < Math.ceil(side / 150); j += 1) {
        const x = (d < 0 ? 0 : w) + d * (72 + j * 150);
        const y = wall + 40 + i * 170 + (d < 0 ? 0 : 60);
        c.fillStyle = door;
        if (look === 'fune') {
          // 船は、まるい窓
          c.beginPath();
          c.arc(x, y + 50, 34, 0, 7);
          c.fill();
          c.fillStyle = '#8fd0ea';
          c.beginPath();
          c.arc(x, y + 50, 24, 0, 7);
          c.fill();
          continue;
        }
        c.fillRect(x - 36, y, 72, 104);
        c.fillStyle = '#fff';
        c.fillRect(x - 17, y + 16, 34, 14);
        c.fillStyle = trim;
        c.beginPath();
        c.arc(x + 25, y + 60, 4, 0, 7);
        c.fill();
      }
  c.fillStyle = floor;
  c.fillRect(0, wall, w, h + 400);
  c.fillStyle = check;
  for (let y = 0; y <= s.h; y += 1)
    for (let x = 0; x < s.w; x += 1)
      if ((x + y) % 2) {
        const [cx, cy] = at(s, x, y);
        c.fillRect(cx - CW / 2, cy - CH + 14, CW, CH);
      }
  // 奥の壁とドア
  c.fillStyle = trim;
  c.fillRect(-side, wall - 12, w + side * 2, 12);
  c.fillRect(-12, wall - 12, 12, h + 400);
  c.fillRect(w, wall - 12, 12, h + 400);
  if (look === 'kouji') {
    c.fillStyle = '#ffc928';
    for (let y = wall; y < h + 60; y += 34)
      for (const x of [-12, w]) {
        c.beginPath();
        c.moveTo(x, y + 12);
        c.lineTo(x + 12, y);
        c.lineTo(x + 12, y + 16);
        c.lineTo(x, y + 28);
        c.fill();
      }
  }
  if (look === 'mise' || look === 'ie' || look === 'genkan') street(c, w, side, wall, look, trim);
  if (s.goal >= 0) {
    const gx = (s.goal + 0.5) * CW;
    c.fillStyle = '#fff';
    c.strokeStyle = trim;
    c.lineWidth = 6;
    c.beginPath();
    c.rect(gx - 29, wall - 66, 58, 66);
    c.fill();
    c.stroke();
    if (open) {
      c.fillStyle = '#ffc928';
      c.fillRect(gx - 26, wall - 63, 52, 63);
    } else if (exit) {
      // 出口の標識。全員に言い終わると、緑になる
      c.fillStyle = s.met && s.met.length + (s.lost?.length ?? 0) >= s.people.filter((p) => p.kind !== 'ueki').length ? '#16854c' : '#9aa7b8';
      c.fillRect(gx - 24, wall - 61, 48, 61);
      c.save();
      c.translate(gx, wall - 9);
      c.rotate(0.12);
      person(c, { color: '#fff', back: true, kind: 'me', walk: 0.25, small: 0.62 });
      c.restore();
    } else sign(c, gx, wall - 34, 1.3);
  } else if (look === 'densha') {
    // 電車の中: 長いいすと、つり革
    c.fillStyle = trim;
    for (const x of [8, w - 24]) c.fillRect(x, wall + 20, 16, h);
    c.strokeStyle = trim;
    c.lineWidth = 5;
    for (let x = 40; x < w; x += CW) {
      c.beginPath();
      c.moveTo(x, wall - 60);
      c.lineTo(x, wall - 34);
      c.stroke();
      c.beginPath();
      c.arc(x, wall - 24, 10, 0, 7);
      c.stroke();
    }
  } else {
    // 鏡のふち
    c.fillStyle = '#9fb9d8';
    const [, my] = at(s, 0, 2.5);
    c.fillRect(0, my - 10, w, 5);
  }
}

/** 汗のしずく */
function sweat(c, x, y, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - 8);
  c.bezierCurveTo(x + 2, y - 3, x + 5, y - 1, x + 5, y + 2);
  c.arc(x, y + 2, 5, 0, Math.PI);
  c.bezierCurveTo(x - 5, y - 1, x - 2, y - 3, x, y - 8);
  c.fill();
}
const mix = (a, b, t) => a + (b - a) * t;
/** was から s へ、t（0〜1）だけ動いたところを描く */
export function paint(c, was, s, t, { side = 0, say: words = [], aim = null, clock = 0, tight = 0, mirror = false, look, arrows = false, exit = false, cells = [], pick = null, cursor = null, trail = [], risk = -1, goes = null } = {}) {
  const { w } = size(s);
  hall(c, s, side, s.end === 'ok', look, exit);
  if (aim) {
    for (const a of aim) {
      const [x, y] = at(s, a.x, a.y);
      if (a.own) continue;
      c.strokeStyle = RED;
      c.lineWidth = 4;
      c.setLineDash([9, 8]);
      c.beginPath();
      c.roundRect(x - CW / 2 + 7, y - CH + 20, CW - 14, CH - 12, 12);
      c.stroke();
      c.setLineDash([]);
    }
  }
  // じゃまする側: 置ける所、選んでいる人、キーボードの場所
  for (const a of cells) {
    const [x, y] = at(s, a.x, a.y);
    c.fillStyle = 'rgba(226,35,59,.13)';
    c.beginPath();
    c.roundRect(x - CW / 2 + 5, y - CH + 19, CW - 10, CH - 10, 10);
    c.fill();
  }
  for (const [a, col] of [[pick, RED], [cursor, INK]]) {
    if (!a) continue;
    const [x, y] = at(s, a.x, a.y);
    c.strokeStyle = col;
    c.lineWidth = 5;
    c.beginPath();
    c.roundRect(x - CW / 2 + 4, y - CH + 18, CW * (a.wide ?? 1) - 8, CH - 8, 11);
    c.stroke();
  }
  // あいさつがすんだ人は、うすい色
  const tone = (p) => (s.met?.includes(p.id) ? MET : BLUE);
  const held = s.end || mirror ? null : step(s, 's');
  const e = t < 1 ? 1 - (1 - t) ** 2 : 1;
  const all = [];
  s.people.forEach((p, i) => {
    const q = was.people[i];
    if (q.gone) return;
    const [x0, y0] = at(s, q.x, q.y);
    const [x1, y1] = at(s, p.x, p.y);
    if (p.gone && t >= 1) return;
    // ぶつかった人は、来たほうに少しもどして、重なってかくれないようにする
    if (s.end === 'bump' && s.by === p.id && t > 0.5) {
      const k = Math.min(1, (t - 0.5) * 2);
      const sx = Math.sign(x1 - x0);
      all.push({ p, x: mix(x0, x1, e) - sx * 40 * k, y: mix(y0, y1, e) - (sx ? 0 : Math.sign(y1 - y0) * 34 * k), moved: true, dx: sx });
      return;
    }
    all.push({ p, x: mix(x0, x1, e), y: mix(y0, y1, e), moved: x0 !== x1 || y0 !== y1, dx: Math.sign(x1 - x0) });
  });
  const [mx0, my0] = at(s, was.me.x, was.me.y);
  const [mx1, my1] = at(s, s.me.x, s.me.y);
  all.push({ me: true, x: mix(mx0, mx1, e), y: mix(my0, my1, e), moved: mx0 !== mx1 || my0 !== my1, dx: Math.sign(mx1 - mx0) });
  all.sort((a, b) => a.y - b.y);
  for (const o of all) {
    c.save();
    c.translate(o.x, o.y);
    const walk = o.moved && t < 1 ? t : 0;
    const lean = t < 1 ? o.dx * Math.sin(t * Math.PI) * 0.28 : 0;
    const hit = s.end && s.end !== 'ok' && t >= 1;
    if (o.me) person(c, { color: RED, back: true, kind: 'me', walk, lean, cross: s.end ? 0 : tight, shock: hit && s.end !== 'late', bow: hit && s.end === 'late' ? 0.8 : 0 });
    else if (o.p.kind === 'ueki') plant(c);
    else if (o.p.kind === 'daisha') cart(c, walk, tone(o.p));
    else {
      const bowing = t >= 1 && (o.p.does === 'same' || o.p.does === 'dance') ? Math.max(0, Math.sin(Math.min(1, clock) * Math.PI)) * 0.45 : 0;
      person(c, { kind: mirror ? 'me' : o.p.kind, color: mirror ? RED : tone(o.p), back: o.p.up, walk, lean, bow: bowing, small: o.p.kind === 'mane' && !mirror ? 0.78 : 1, shock: hit && s.by === o.p.id && s.end === 'bump' });
      // よける人の足もと: いま自分がとまったら、つぎに動くほう（本当に1歩ためして出す。動かないなら出さない）
      const d = o.p.kind !== 'yoke' || t < 1 || goes ? 0 : arrows ? o.p.side : Math.sign((held?.people[o.p.id].x ?? o.p.x) - o.p.x);
      if (d) {
        c.fillStyle = RED;
        c.beginPath();
        c.moveTo(d * 25, -15);
        c.lineTo(d * 39, -5);
        c.lineTo(d * 25, 5);
        c.fill();
      }
    }
    // 気まずくなった人の、ひたいの汗
    if (o.p && (s.awk?.[o.p.id] || (o.p.id === risk && performance.now() % 700 < 430))) sweat(c, 21 + (o.p.kind === 'daisha' ? CW / 2 : 0), -66 - (o.p.kind === 'daisha' ? 14 : 0), BLUE);
    c.restore();
  }
  // みんながつぎに動くほう。ぬってあれば、かならず。中が白ければ、自分の1歩しだい
  for (const g of goes ?? []) {
    const o = all.find((a) => a.p?.id === g.id);
    if (!o) continue;
    const half = o.p.kind === 'daisha' ? CW / 2 : 0;
    c.save();
    c.translate(o.x + half + (g.dx ? g.dx * (30 + half) : g.dy > 0 ? 27 : 0), o.y + (g.dx ? -6 : g.dy > 0 ? -52 : 11));
    c.rotate(g.dx ? (g.dx > 0 ? 0 : Math.PI) : g.dy > 0 ? -Math.PI / 2 : Math.PI / 2);
    c.beginPath();
    c.moveTo(-4, -9);
    c.lineTo(9, 0);
    c.lineTo(-4, 9);
    c.closePath();
    c.lineJoin = 'round';
    c.strokeStyle = '#fff';
    c.lineWidth = 8;
    c.stroke();
    c.strokeStyle = BLUE;
    c.lineWidth = 3;
    c.fillStyle = g.sure ? BLUE : '#fff';
    c.fill();
    c.stroke();
    c.restore();
  }
  // つぎの1歩で起きること: ふきだし＝あいさつできる、汗＝もう一度会う・言いそびれる、×＝ぶつかる。自分の足もとは、とまったとき
  for (const a of aim ?? []) {
    if (!a.mark) continue;
    const [x0, y0] = at(s, a.x, a.y);
    const [x, y] = [x0 + 25, a.own ? y0 - 2 : y0 - CH + 30];
    c.strokeStyle = '#fff';
    c.fillStyle = a.mark === 'bad' ? INK : a.mark === 'awk' ? BLUE : '#16854c';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, 11, 0, 7);
    if (a.mark === 'hello') {
      c.moveTo(x - 9, y + 4);
      c.lineTo(x - 13, y + 14);
      c.lineTo(x, y + 10);
    }
    c.stroke();
    c.fill();
    if (a.mark === 'bad') {
      limb(c, [[x - 4, y - 4], [x + 4, y + 4]], 3);
      limb(c, [[x + 4, y - 4], [x - 4, y + 4]], 3);
    } else if (a.mark === 'awk') sweat(c, x, y, '#fff');
    else for (const d of [-4.5, 0, 4.5]) {
      c.fillStyle = '#fff';
      c.fillRect(x + d - 1.3, y - 1.3, 2.6, 2.6);
    }
  }
  // 急ぐ人が、そのマスでつかう歩数。1歩だけの所は点
  for (const a of trail) {
    const [x, y] = at(s, a.x, a.y);
    c.fillStyle = RED;
    if (a.n < 2) {
      c.beginPath();
      c.arc(x + 29, y - CH + 32, 5, 0, 7);
      c.fill();
      continue;
    }
    c.font = `900 24px ${FONT}`;
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    c.strokeStyle = '#fff';
    c.lineWidth = 6;
    c.lineJoin = 'round';
    c.strokeText(`${a.n}歩`, x + 38, y - CH + 34);
    c.fillText(`${a.n}歩`, x + 38, y - CH + 34);
  }
  for (const b of words) {
    const o = b.me ? all.find((a) => a.me) : all.find((a) => a.p?.id === b.id);
    if (o) say(c, b.text, o.x + (o.p?.kind === 'daisha' ? CW / 2 : 0), o.y + (b.me ? 40 : o.p.kind === 'daisha' ? -100 : -86), w, b.me ? RED : BLUE, b.me);
  }
}
