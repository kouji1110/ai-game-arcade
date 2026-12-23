/**
 * 「この紙で、包める？」の絵（SVG の文字列）。紙の上の置き場所と、折る順の小さな絵。
 * 色は `var(--tz-…)`（src/styles/tools-tsutsumi.css）。長さの単位は cm。
 * 紙は表（がら）を下にして置くので、はじめは裏（白いほう）が見え、折った所は表が出る。
 */
import { margins, round1, smallestDiagonal, smallestStraight, type Box, type Diagonal, type Paper, type Patch, type Plan, type Straight } from '../lib/tsutsumi';

type Pt = [number, number];

const n = (v: number) => Math.round(v * 100) / 100;
const fill = (name: string) => `style="fill:var(--tz-${name})"`;
const poly = (pts: Pt[], attrs: string) => (pts.length ? `<polygon points="${pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" ${attrs}/>` : '');
const rect = (x: number, y: number, w: number, h: number, attrs: string) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" ${attrs}/>`;
const line = (x1: number, y1: number, x2: number, y2: number, attrs: string) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" ${attrs}/>`;

/** 1px が何 cm かを使って、線と字の太さをそろえる。 */
const pen = (u: number) => ({
  edge: `stroke="var(--tz-edge)" stroke-width="${n(1.5 * u)}" stroke-linejoin="round"`,
  fold: `stroke="var(--tz-ink)" stroke-width="${n(1.5 * u)}" stroke-dasharray="${n(5 * u)} ${n(4 * u)}" fill="none"`,
  dim: `stroke="var(--tz-ink)" stroke-width="${n(1.5 * u)}" fill="none"`,
});

/** 折ったところ。紙の表で、小さな水玉がら。 */
function outer(pts: Pt[], u: number, id: string, cell: number): string {
  if (!pts.length) return '';
  const dots = `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${n(cell)}" height="${n(cell)}"><rect width="${n(cell)}" height="${n(cell)}" style="fill:var(--tz-out)"/><circle cx="${n(cell / 4)}" cy="${n(cell / 4)}" r="${n(cell / 9)}" style="fill:var(--tz-dot)"/><circle cx="${n((cell * 3) / 4)}" cy="${n((cell * 3) / 4)}" r="${n(cell / 9)}" style="fill:var(--tz-dot)"/></pattern>`;
  return `<defs>${dots}</defs>${poly(pts, `fill="url(#${id})" stroke="var(--tz-dot)" stroke-width="${n(2 * u)}" stroke-linejoin="round"`)}`;
}

function label(x: number, y: number, text: string, u: number, px = 13, extra = ''): string {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${n(px * u)}" font-weight="800" text-anchor="middle" dominant-baseline="central" style="fill:var(--tz-ink);paint-order:stroke;stroke:var(--tz-halo);stroke-width:${n(4 * u)};stroke-linejoin:round" ${extra}>${text}</text>`;
}

/** 紙の外に書くものは、まわりの面の色に合わせる（暗い表示でも読めるように）。 */
const outside = (svg: string) => `<g style="--tz-ink:var(--text);--tz-halo:var(--surface)">${svg}</g>`;

/** 2点の間の寸法線。 */
function dim(a: Pt, b: Pt, text: string, u: number): string {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy) || 1;
  const [tx, ty] = [(-dy / len) * 4 * u, (dx / len) * 4 * u];
  const tick = (p: Pt) => line(p[0] - tx, p[1] - ty, p[0] + tx, p[1] + ty, pen(u).dim);
  return line(a[0], a[1], b[0], b[1], pen(u).dim) + tick(a) + tick(b) + label((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, text, u);
}

const cm = (v: number) => `${round1(v)}cm`;

/** 紙（W×H）が view の中にちょうど入るときの、1px の長さと viewBox。 */
function frame(W: number, H: number, view: { w: number; h: number }) {
  const pad = { x: 30, y: 30 };
  const u = Math.max(W / Math.max(60, view.w - pad.x * 2), H / Math.max(60, view.h - pad.y * 2));
  return { u, box: `${n(-pad.x * u)} ${n(-pad.y * u)} ${n(W + pad.x * 2 * u)} ${n(H + pad.y * 2 * u)}` };
}

function sheetDims(W: number, H: number, u: number): string {
  return outside(
    dim([0, -16 * u], [W, -16 * u], cm(W), u) + dim([-16 * u, 0], [-16 * u, H], '', u) +
      label(-16 * u, H / 2, cm(H), u, 13, `transform="rotate(-90 ${n(-16 * u)} ${n(H / 2)})"`),
  );
}

/** 箱を45度回した4つの角。 */
const turned = (cx: number, cy: number, a: number, b: number, grow = 0): Pt[] => {
  const s = Math.SQRT1_2;
  const [x, y] = [a / 2 + grow, b / 2 + grow];
  return ([[-x, -y], [x, -y], [x, y], [-x, y]] as Pt[]).map(([px, py]) => [cx + (px - py) * s, cy + (px + py) * s]);
};

/** 多角形を、nx*x + ny*y <= limit の側だけ残す。 */
export function clip(pts: Pt[], nx: number, ny: number, limit: number): Pt[] {
  const out: Pt[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    const [dp, dq] = [nx * p[0] + ny * p[1] - limit, nx * q[0] + ny * q[1] - limit];
    if (dp <= 0) out.push(p);
    if (dp * dq < 0) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}

export interface Picture {
  viewBox: string;
  body: string;
}

/** いちばん上の絵: 持っている紙に、箱の置き場所と折り目。 */
export function drawSheet(plan: Plan, view: { w: number; h: number }): Picture {
  const { W, H, a, b, h } = plan;
  const { u, box } = frame(W, H, view);
  const p = pen(u);
  let out = rect(0, 0, W, H, `${fill(plan.cut !== null ? 'in' : 'waste')} ${p.edge}`);
  const m = margins(plan);
  if (plan.method === 'diagonal') {
    const S = plan.S;
    out += rect(0, 0, S, S, `${fill('in')} ${p.edge}`);
    if (plan.cut !== null) {
      if (H - S > 0.05) out += rect(0, S, W, H - S, `${fill('waste')} ${p.edge}`);
      if (W - S > 0.05) out += rect(S, 0, W - S, S, `${fill('waste')} ${p.edge}`);
    }
    const c = S / 2;
    // 高さのぶん外側の折り目（紙の中だけ）
    const tall = turned(c, c, a, b, h);
    const inner = turned(c, c, a, b);
    const clipped = [[-1, 0, 0], [1, 0, S], [0, -1, 0], [0, 1, S]].reduce((pts, [nx, ny, lim]) => clip(pts, nx!, ny!, lim!), tall);
    out += poly(clipped, p.fold);
    out += poly(inner, `${fill('box')} ${p.edge}`);
    out += label(c, c, `箱 ${round1(a)}×${round1(b)}`, u);
    const s = Math.SQRT1_2;
    const left = c - ((a + b) / 2) * s;
    const corner = inner.reduce((q, r) => (r[0] < q[0] ? r : q));
    if (m.side / u >= 24) out += dim([0, corner[1]], [left, corner[1]], round1(m.side).toString(), u);
    const top = inner.reduce((q, r) => (r[1] < q[1] ? r : q));
    if (m.end / u >= 24) out += dim([top[0], 0], [top[0], top[1]], round1(m.end).toString(), u);
  } else {
    const { L, U } = plan;
    out += rect(0, 0, L, U, `${fill('in')} ${p.edge}`);
    const [cx, cy] = [L / 2, U / 2];
    for (const x of [cx - b / 2 - h, cx + b / 2 + h]) if (x > 0.01 && x < L - 0.01) out += line(x, 0, x, U, p.fold);
    for (const x of [cx - b / 2, cx + b / 2]) out += line(x, 0, x, U, p.fold);
    for (const y of [cy - a / 2, cy + a / 2]) out += line(0, y, L, y, p.fold);
    out += rect(cx - b / 2, cy - a / 2, b, a, `${fill('box')} ${p.edge}`);
    const small = b / u < 74 || a / u < 40;
    out += small ? label(cx, cy, '箱', u) : label(cx, cy - 9 * u, '箱', u) + label(cx, cy + 9 * u, `${round1(b)}×${round1(a)}`, u);
    if (m.side / u >= 30) out += dim([0, cy], [cx - b / 2, cy], round1(m.side).toString(), u);
    if (m.end / u >= 24) out += dim([cx, 0], [cx, cy - a / 2], round1(m.end).toString(), u);
  }
  // 切り落とすところの名前
  const [usedW, usedH] = plan.method === 'diagonal' ? [plan.S, plan.S] : [plan.L, plan.U];
  const rest = plan.cut !== null ? '残り' : '切る';
  if ((W - usedW) / u > 34) out += label((W + usedW) / 2, H / 2, rest, u);
  else if ((H - usedH) / u > 20) out += label(usedW / 2, (H + usedH) / 2, rest, u);
  out += sheetDims(W, H, u);
  return { viewBox: box, body: out };
}

/** どうしても包めないとき: いま持っている紙と、必要な大きさ（点線）。 */
export function drawShort(box: Box, paper: Paper, view: { w: number; h: number }): Picture {
  const s = smallestDiagonal(box);
  const st = smallestStraight(box);
  const straightWins = st.L * st.U < s * s;
  const [needW, needH] = straightWins ? [st.L, st.U] : [s, s];
  let [W, H] = paper.kind === 'roll' ? [Math.max(needW, 20), paper.w] : [Math.max(paper.p, paper.q), Math.min(paper.p, paper.q)];
  if (paper.kind === 'roll') W = Math.max(needW, needH);
  const { u, box: viewBox } = frame(Math.max(W, needW), Math.max(H, needH), view);
  const p = pen(u);
  let out = rect(0, 0, W, H, `${fill('in')} ${p.edge}`);
  out += rect(0, 0, needW, needH, `stroke="var(--muted)" stroke-width="${n(2 * u)}" stroke-dasharray="${n(6 * u)} ${n(4 * u)}" fill="none"`);
  out += label(W / 2, Math.min(H, needH) / 2, 'いまの紙', u);
  const need = label(needW / 2, needH - 12 * u, `点線 ${round1(needW)}×${round1(needH)}`, u);
  out += needH - 12 * u > H || needW / 2 > W ? outside(need) : need;
  out += sheetDims(W, H, u);
  return { viewBox, body: out };
}

/* ---------- 折る順 ---------- */

export interface Step extends Picture {
  text: string;
}

function arrow(from: Pt, to: Pt, u: number): string {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const len = Math.hypot(dx, dy) || 1;
  const [ex, ey] = [dx / len, dy / len];
  const head: Pt[] = [to, [to[0] - ex * 9 * u - ey * 6 * u, to[1] - ey * 9 * u + ex * 6 * u], [to[0] - ex * 9 * u + ey * 6 * u, to[1] - ey * 9 * u - ex * 6 * u]];
  const shaft = (color: string, w: number) => line(from[0], from[1], to[0] - ex * 6 * u, to[1] - ey * 6 * u, `stroke="var(--tz-${color})" stroke-width="${n(w * u)}" stroke-linecap="round"`);
  // 暗い面の上でも見えるように、白いふちを下に敷く
  return shaft('halo', 6) + poly(head, `style="fill:var(--tz-ink)" stroke="var(--tz-halo)" stroke-width="${n(1.5 * u)}"`) + shaft('ink', 3);
}

const tape = (x: number, y: number, u: number, turn = 0) =>
  `<rect x="${n(x - 11 * u)}" y="${n(y - 6 * u)}" width="${n(22 * u)}" height="${n(12 * u)}" transform="rotate(${turn} ${n(x)} ${n(y)})" style="fill:var(--tz-tape)" stroke="var(--tz-ink)" stroke-width="${n(u)}"/>`;

/** 小さい絵の viewBox。中心 (0,0) から横 w、縦 h。 */
function small(x: number, y: number, w: number, h: number) {
  const u = Math.max(w / 232, h / 142);
  const pad = 12 * u;
  return { u, viewBox: `${n(x - pad)} ${n(y - pad)} ${n(w + pad * 2)} ${n(h + pad * 2)}` };
}

function straightSteps(plan: Straight | Patch, id: string): Step[] {
  const { a, b, h, L, U } = plan;
  const { u, viewBox } = small(-L / 2, -U / 2, L, U);
  const p = pen(u);
  const cell = 14 * u;
  const flap = (L - b) / 2;
  const over = flap - h;
  const sheet = (x0: number, x1: number) => rect(x0, -U / 2, x1 - x0, U, `${fill('in')} ${p.edge}`);
  const boxed = rect(-b / 2, -a / 2, b, a, `${fill('box')} ${p.edge}`);
  const strip = (x0: number, x1: number, key: string) => outer([[x0, -U / 2], [x1, -U / 2], [x1, U / 2], [x0, U / 2]], u, `${id}-${key}`, cell);
  const folds = [-b / 2, b / 2].map((x) => line(x, -U / 2, x, U / 2, p.fold)).join('');
  const m = margins(plan);
  const gap = plan.method === 'patch' ? plan.gap : 0;
  const steps: Step[] = [
    {
      viewBox,
      body: sheet(-L / 2, L / 2) + boxed + folds,
      text: `紙は表（がら）を下に。箱は表を下にして、左右の端から${m.side}cm、上下の端から${m.end}cmのまん中に置く。`,
    },
    {
      viewBox,
      body: sheet(-b / 2, L / 2) + boxed + strip(-b / 2, -b / 2 + over, 'l') + arrow([-L / 2 + 4 * u, 0], [-b / 2 + over, 0], u),
      text: '左の紙を、箱にかぶせる。角をぴったり合わせて。',
    },
    {
      viewBox,
      body:
        sheet(-b / 2, b / 2) + boxed + strip(-b / 2, -b / 2 + over, 'l2') + strip(b / 2 - over, b / 2, 'r') +
        (gap ? '' : tape(b / 2 - over, -a / 4, u) + tape(b / 2 - over, a / 4, u)) +
        arrow([L / 2 - 4 * u, 0], [b / 2 - over, 0], u),
      text: gap ? `右の紙もかぶせて、左右の端をそれぞれテープで留める。まん中に${gap}cmのすきまが残る（あとで帯でかくす）。` : '右の紙を重ねて、テープで留める。筒の形になった。',
    },
  ];

  // ここからは、片方の端を正面から見た絵。
  const f = (U - a) / 2;
  const k = Math.min(f, b / 2);
  // とても平たい箱は、高さの向きをのばして描く。
  const sy = Math.max(1, (b + 2 * f) / (3.2 * (h + f)));
  const [H, F] = [h * sy, f * sy];
  const K = Math.min(k, b / 2);
  const end = small(-b / 2 - f, 0, b + 2 * f, H + F);
  const e = pen(end.u);
  const face = rect(-b / 2, 0, b, H, `${fill('box')} ${e.edge}`);
  const top = Math.min(F, H);
  const note = sy > 1.05 ? '（高さは大きめに描いています）' : '';
  const part = (pts: Pt[], key: string) => outer(pts, end.u, `${id}-${key}`, 14 * end.u);
  const down: Pt[] = [[-b / 2, 0], [b / 2, 0], [b / 2, top], [-b / 2, top]];
  const loose: Pt[] = [[-b / 2, 0], [-b / 2 - f, top], [-b / 2 - f, H], [-b / 2, H + F], [b / 2, H + F], [b / 2 + f, H], [b / 2 + f, top], [b / 2, 0]];
  const sideIn = (s: 1 | -1): Pt[] => [[(s * b) / 2, 0], [s * (b / 2 - K), top], [s * (b / 2 - K), H], [(s * b) / 2, H]];
  const lower: Pt[] = [[-b / 2, H], [b / 2, H], [b / 2 - K, H + F], [-b / 2 + K, H + F]];
  const up: Pt[] = [[-b / 2, H], [b / 2, H], [b / 2 - K, H - top], [-b / 2 + K, H - top]];
  steps.push(
    {
      viewBox: end.viewBox,
      body: poly(loose, `${fill('in')} ${e.edge}`) + face + part(down, 'd1') + line(-b / 2, 0, -b / 2, H, e.fold) + line(b / 2, 0, b / 2, H, e.fold) + arrow([0, -6 * end.u], [0, top], end.u),
      text: `ここからは端を正面から見た絵${note}。上の紙を、下へ倒す。`,
    },
    {
      viewBox: end.viewBox,
      body:
        poly(lower, `${fill('in')} ${e.edge}`) + face + part(down, 'd2') + part(sideIn(-1), 'sl') + part(sideIn(1), 'sr') + line(-b / 2, H, b / 2, H, e.fold) +
        arrow([-b / 2 - f, H / 2], [-b / 2 + K, H / 2], end.u) + arrow([b / 2 + f, H / 2], [b / 2 - K, H / 2], end.u),
      text: '横に出た三角を、内側へ折る。下の紙がななめの形になる。',
    },
    {
      viewBox: end.viewBox,
      body: face + part(down, 'd3') + part(sideIn(-1), 'sl2') + part(sideIn(1), 'sr2') + part(up, 'u') + tape(0, H - top, end.u) + arrow([0, H + F], [0, H - top + 8 * end.u], end.u),
      text: '下の紙を上げて、テープで留める。反対の端も同じように。',
    },
  );

  if (plan.method === 'patch') {
    // 裏から見た絵。帯は裏を通って、両端に回る。
    const { across, along } = plan.strip;
    const v = small(-b / 2, -along / 2, b, along);
    const back = rect(-b / 2, -a / 2, b, a, `${fill('out')} ${pen(v.u).edge}`) + rect(-gap / 2, -a / 2, Math.max(gap, 0.3), a, `${fill('box')}`);
    steps.push({
      viewBox: v.viewBox,
      body: back + rect(-across / 2, -along / 2, across, along, `style="fill:var(--tz-tape)" ${pen(v.u).edge}`) + line(-across / 2, -a / 2, across / 2, -a / 2, pen(v.u).fold) + line(-across / 2, a / 2, across / 2, a / 2, pen(v.u).fold),
      text: `別の紙を${across}×${along}cmに切る。裏のすきまに重ねて、両端へ折り返して留める。`,
    });
  }
  return steps;
}

function diagonalSteps(plan: Diagonal, id: string): Step[] {
  const { a, b, h, S } = plan;
  const D = S / Math.SQRT2;
  const { u, viewBox } = small(-D, -D, 2 * D, 2 * D);
  const p = pen(u);
  const cell = 14 * u;
  const diamond: Pt[] = [[0, -D], [D, 0], [0, D], [-D, 0]];
  const rectBox: Pt[] = [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]];
  // 手前、左、右、向こう。[外向き x, y]
  const sides: [number, number][] = [[0, 1], [-1, 0], [1, 0], [0, -1]];
  let cutOff = false;
  const tips: Pt[] = [];
  const flaps = sides.map(([nx, ny]) => {
    const e = ny ? b / 2 : a / 2;
    const t = ny ? a / 2 : b / 2;
    const reach = D - e - h; // 箱の上にかかる長さの分の、はば
    const at = (s: number, v: number): Pt => [nx * v - ny * s, ny * v + nx * s];
    const tri: Pt[] = [at(-reach, e), at(reach, e), at(0, 2 * e + h - D)];
    tips.push(at(0, Math.max(-e, 2 * e + h - D)));
    if (2 * e + h - D < -e - 0.05) cutOff = true;
    // はみ出た所は、箱の形に切りとって描く（内側に折る）
    let shape = clip(tri, -nx, -ny, e);
    shape = clip(shape, -ny, nx, t);
    shape = clip(shape, ny, -nx, t);
    return shape;
  });
  const names = ['手前の角を、箱の上へ折る。', '左の角を折る。横に余った紙は、内側へたたむと角がきれい。', '右の角も同じように折る。', '向こうの角を折って、まん中をテープで留める。できあがり。'];
  const from: Pt[] = [[0, D], [-D, 0], [D, 0], [0, -D]];
  const m = margins(plan);
  const folds = poly(rectBox, p.fold);
  const steps: Step[] = [
    {
      viewBox,
      body: poly(diamond, `${fill('in')} ${p.edge}`) + poly(rectBox, `${fill('box')} ${p.edge}`),
      text: `紙は表（がら）を下に、角が手前にくるように置く。箱は表を下にしてまん中へ、まっすぐ（辺から角まで${m.side}cm）。`,
    },
  ];
  flaps.forEach((_, i) => {
    let rest = diamond;
    for (let j = 0; j <= i; j++) rest = clip(rest, sides[j]![0], sides[j]![1], sides[j]![1] ? b / 2 : a / 2);
    let body = poly(rest, `${fill('in')} ${p.edge}`) + poly(rectBox, `${fill('box')} ${p.edge}`) + folds;
    for (let j = 0; j <= i; j++) body += outer(flaps[j]!, u, `${id}-${i}-${j}`, cell);
    if (i === 3) body += tape(0, 0, u, -30);
    else body += arrow(from[i]!, tips[i]!, u);
    steps.push({ viewBox, body, text: names[i]! + (i === 0 && cutOff ? '箱からはみ出る先は、内側に折りこむ。' : '') });
  });
  return steps;
}

export function drawSteps(plan: Plan, id = 'tz'): Step[] {
  return plan.method === 'diagonal' ? diagonalSteps(plan, id) : straightSteps(plan, id);
}
