/**
 * 「ケーキを、5人で同じに切る」の絵（SVG の文字列）。上から見たケーキと、切る線と番号。
 * 切る順に動く（印をつける→真ん中へ切る→番号）。動きは CSS（src/styles/tools-cake.css）で、
 * 「--d」が始まる秒。動かさないときも、できあがりの形がそのまま見える。色は `var(--ck-…)`。
 */
import {
  CORNERS,
  GOING,
  MARK_NAMES,
  chord,
  clockMinutes,
  cutTurns,
  minuteLabel,
  pieceTurns,
  rectMarks,
  rectPieces,
  round1,
  slipPercent,
  straightAcross,
  type Pt,
  type State,
} from '../lib/cake';

const n2 = (v: number) => Math.round(v * 100) / 100;
const at = (sec: number) => `style="--d:${n2(sec)}s"`;
const circle = (x: number, y: number, r: number, attrs: string) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" ${attrs}/>`;
const line = (p: Pt, q: Pt, attrs: string) => `<line x1="${n2(p[0])}" y1="${n2(p[1])}" x2="${n2(q[0])}" y2="${n2(q[1])}" ${attrs}/>`;
const text = (x: number, y: number, body: string, px: number, attrs = '') =>
  `<text x="${n2(x)}" y="${n2(y)}" font-size="${px}" text-anchor="middle" dominant-baseline="central" ${attrs}>${body}</text>`;

/** 切るのにかける秒数。印をつける時間と、切る時間。 */
const MARK_TIME = 2.6;
const CUT_TIME = 1.6;

const cut = (p: Pt, q: Pt, sec: number) => line(p, q, `class="ck-cut" pathLength="1" ${at(sec)}`);
const dot = (p: Pt, sec: number) => circle(p[0], p[1], 6.5, `class="ck-mark" ${at(sec)}`);

function badge([x, y]: Pt, i: number, big: boolean, sec: number): string {
  const r = big ? 17 : 13.5;
  return `<g class="ck-num" ${at(sec)}>${circle(x, y, r, 'class="ck-badge"')}${text(x, y + 0.5, String(i + 1), big ? 20 : 16, 'class="ck-figure"')}</g>`;
}

function berry([x, y]: Pt, r: number): string {
  const k = r / 10;
  const body = `M0 11C-7 7-11 0-9-5C-7-10 7-10 9-5C11 0 7 7 0 11Z`;
  const seeds = [
    [-4, -2],
    [3, -3],
    [0, 3],
    [-3, 5],
    [5, 2],
  ]
    .map(([u, v]) => `<circle cx="${u}" cy="${v}" r="0.9" class="ck-seed"/>`)
    .join('');
  return `<g class="ck-berry" transform="translate(${n2(x)} ${n2(y)}) scale(${n2(k)})"><path d="${body}"/>${seeds}<path class="ck-leaf" d="M-7-8L-2-7 0-11 2-7 7-8 3-4 0-6-3-4Z"/></g>`;
}

/** 大きい1人のところに立てるろうそく。 */
const candle = ([x, y]: Pt) =>
  `<g class="ck-candle" transform="translate(${n2(x)} ${n2(y)})"><rect x="-3.5" y="-8" width="7" height="22" rx="2"/><path d="M-3.5-2l7-4M-3.5 6l7-4"/><path class="ck-flame" d="M0-22C5-15 5-10 0-9C-5-10-5-15 0-22Z"/></g>`;

export interface Picture {
  viewBox: string;
  body: string;
}

function roundCake(s: State, clock: boolean): Picture {
  const C = 180;
  const R = clock ? 116 : 156;
  const polar = (turn: number, r: number): Pt => [C + r * Math.sin(2 * Math.PI * turn), C - r * Math.cos(2 * Math.PI * turn)];
  const turns = cutTurns(s.n, s.big);
  const sizes = pieceTurns(s.n, s.big);
  const markStep = MARK_TIME / s.n;
  const across = straightAcross(s.n, s.big);
  const cuts = across ? s.n / 2 : s.n;
  const cutStep = CUT_TIME / cuts;
  const afterCuts = MARK_TIME + CUT_TIME + 0.15;

  let body = circle(C, C, R + 12, 'class="ck-plate"') + circle(C, C, R, 'class="ck-cream"');
  // ふちの、しぼったクリーム。
  const dollops = Math.round((2 * Math.PI * R) / 24);
  for (let i = 0; i < dollops; i++) {
    const [x, y] = polar(i / dollops, R - 10);
    body += circle(x, y, 7.5, 'class="ck-dollop"');
  }
  sizes.forEach((f, i) => {
    const mid = turns[i]! + f / 2;
    const big = s.big && i === 0;
    body += berry(polar(mid, R * (big ? 0.76 : 0.73)), Math.min(R * 0.085, 13));
    if (big) body += candle(polar(mid, R * 0.29));
  });
  for (let i = 0; i < cuts; i++) {
    const from = across ? polar(turns[i + s.n / 2]!, R) : ([C, C] as Pt);
    body += cut(from, polar(turns[i]!, R), MARK_TIME + i * cutStep);
  }
  // わりばしを、印から次の印へ回していく（2人なら直径）。
  turns.forEach((t, i) => {
    body += line(polar(t, R), polar(turns[(i + 1) % s.n]!, R), `class="ck-stick" style="--d:${n2(i * markStep)}s;--t:${n2(markStep)}s"`);
  });
  turns.forEach((t, i) => (body += dot(polar(t, R), i * markStep)));
  sizes.forEach((f, i) => {
    const big = s.big && i === 0;
    body += badge(polar(turns[i]! + f / 2, R * 0.51), i, big, afterCuts + i * 0.05);
  });

  if (clock) {
    let ring = '';
    for (let m = 0; m < 60; m++) {
      const five = m % 5 === 0;
      ring += line(polar(m / 60, R + 3), polar(m / 60, R + (five ? 12 : 8)), `class="ck-tick${five ? ' ck-five' : ''}"`);
    }
    clockMinutes(s.n, s.big).forEach((m, i) => {
      const [x, y] = polar(turns[i]!, R + 34);
      const label = minuteLabel(m);
      const w = 14 + label.length * 8.5;
      const cx = Math.min(360 - w / 2 - 1, Math.max(w / 2 + 1, x));
      ring += `<rect x="${n2(cx - w / 2)}" y="${n2(y - 11)}" width="${n2(w)}" height="22" rx="11" class="ck-badge"/>${text(cx, y + 0.5, label, 14, 'class="ck-figure"')}`;
    });
    body += `<g class="ck-clock">${ring}</g>`;
  }
  return { viewBox: '0 0 360 360', body };
}

/** 点から線分までの距離。 */
function toEdge([x, y]: Pt, [ax, ay]: Pt, [bx, by]: Pt): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

const insidePolygon = ([x, y]: Pt, pts: Pt[]) =>
  pts.reduce((odd, [ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length]!;
    return ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !odd : odd;
  }, false);

/** 切れはしの中で、線・番号・ふちから離れていて、want にいちばん近い場所。なければ null。 */
function freeSpot(piece: Pt[], number: Pt, want: Pt, r: number, fromRim: number, [x0, y0, w, h]: number[]): Pt | null {
  let best: Pt | null = null;
  let near = Infinity;
  for (let y = y0! + fromRim; y <= y0! + h! - fromRim; y += 3) {
    for (let x = x0! + fromRim; x <= x0! + w! - fromRim; x += 3) {
      const d = Math.hypot(x - want[0], y - want[1]);
      if (d >= near || Math.hypot(x - number[0], y - number[1]) < r + 18 || !insidePolygon([x, y], piece)) continue;
      if (piece.some((p, i) => toEdge([x, y], p, piece[(i + 1) % piece.length]!) < r + 1)) continue;
      [best, near] = [[x, y], d];
    }
  }
  return best;
}

function squareCake(s: State): Picture {
  const scale = 290 / Math.max(s.a, s.b);
  const [w, h] = [s.a * scale, s.b * scale];
  const pad = 35;
  const x0 = (360 - w) / 2;
  const to = ([x, y]: Pt): Pt => [x0 + x * scale, pad + y * scale];
  const marks = rectMarks(s.a, s.b, s.n, s.big);
  const pieces = rectPieces(s.a, s.b, s.n, s.big);
  const markStep = MARK_TIME / s.n;
  const cutStep = CUT_TIME / s.n;
  const centre = to([s.a / 2, s.b / 2]);
  const afterCuts = MARK_TIME + CUT_TIME + 0.15;

  let body = `<rect x="${n2(x0 - 10)}" y="${pad - 10}" width="${n2(w + 20)}" height="${n2(h + 20)}" rx="20" class="ck-plate"/><rect x="${n2(x0)}" y="${pad}" width="${n2(w)}" height="${n2(h)}" rx="6" class="ck-cream"/>`;
  const step = 22;
  for (const [len, horizontal] of [[w, true], [h, false]] as const) {
    const count = Math.max(2, Math.floor((len - 20) / step));
    for (let i = 0; i <= count; i++) {
      const p = 10 + ((len - 20) * i) / count;
      for (const edge of horizontal ? [10, h - 10] : [10, w - 10]) {
        if (!horizontal && (i === 0 || i === count)) continue;
        body += circle(horizontal ? x0 + p : x0 + edge, horizontal ? pad + edge : pad + p, 7, 'class="ck-dollop"');
      }
    }
  }
  const middles = pieces.map((p): Pt => {
    // 三角形に分けて、重心を面積で平均する（番号が切れはしの中に入る）。
    let [sx, sy, sum] = [0, 0, 0];
    const [o, ...rim] = p.points;
    for (let i = 1; i < rim.length; i++) {
      const tri: Pt[] = [o!, rim[i - 1]!, rim[i]!];
      const area = Math.abs((tri[1]![0] - tri[0]![0]) * (tri[2]![1] - tri[0]![1]) - (tri[2]![0] - tri[0]![0]) * (tri[1]![1] - tri[0]![1])) / 2;
      sx += ((tri[0]![0] + tri[1]![0] + tri[2]![0]) / 3) * area;
      sy += ((tri[0]![1] + tri[1]![1] + tri[2]![1]) / 3) * area;
      sum += area;
    }
    return to([sx / sum, sy / sum]);
  });
  // いちごは、切る線と番号に重ならない場所があるときだけ置く（1切れでも無理なら、全部置かない）。
  const spots = pieces.map((p, i) => {
    const big = s.big && i === 0;
    const [x, y] = middles[i]!;
    const want: Pt = [x + (x - centre[0]) * 0.52, y + (y - centre[1]) * 0.52];
    return freeSpot(p.points.map(to), middles[i]!, want, big ? 15 : 11, big ? 18 : 14, [x0, pad, w, h]);
  });
  const berries = spots.every((p, i) => p || (s.big && i === 0));
  spots.forEach((p, i) => {
    if (!p) return;
    if (s.big && i === 0) body += candle(p);
    else if (berries) body += berry(p, 10);
  });
  marks.forEach((m, i) => (body += cut(centre, to([m.x, m.y]), MARK_TIME + i * cutStep)));
  marks.forEach((m, i) => {
    const p = to([m.x, m.y]);
    body += dot(p, i * markStep);
    // 印の名前は、ケーキの外に。
    const dx = m.x < 1e-6 ? -1 : m.x > s.a - 1e-6 ? 1 : 0;
    const dy = m.y < 1e-6 ? -1 : m.y > s.b - 1e-6 ? 1 : 0;
    const d = dx && dy ? 16 : 22;
    body += `<g class="ck-mark" ${at(i * markStep)}>${text(p[0] + dx * d, p[1] + dy * d, MARK_NAMES[i]!, 16, 'class="ck-name"')}</g>`;
  });
  middles.forEach((p, i) => (body += badge(p, i, s.big && i === 0, afterCuts + i * 0.05)));
  return { viewBox: `0 0 360 ${n2(h + pad * 2)}`, body };
}

export const drawCake = (s: State, clock = false): Picture => (s.shape === 'round' ? roundCake(s, clock) : squareCake(s));

/* ---------- 絵の下の言葉 ---------- */

const cm = (v: number) => `${round1(v)}cm`;
/** 言葉の途中で折れないように、かたまりにする。 */
const nw = (...parts: string[]) => parts.map((p) => `<span class="nw">${p}</span>`).join('');
const steps = (list: string[]) => `<ol class="ck-steps">${list.map((t, i) => `<li><b>${i + 1}</b><p>${t}</p></li>`).join('')}</ol>`;
const answer = (label: string, figures: [string, string][]) =>
  `<div class="ck-answer"><p class="ck-label">${label}</p><p class="ck-big">${figures
    .map(([who, v]) => `<span>${who ? `<small>${who}</small>` : ''}<strong>${v}</strong></span>`)
    .join('')}</p></div>`;

export interface Words {
  /** 切り方（黄色い答えと手順） */
  how: string;
  /** どれだけ同じか */
  even: string;
}

function roundHow(s: State): string {
  const sizes = pieceTurns(s.n, s.big);
  const small = chord(s.d, sizes[s.n - 1]!);
  const first = chord(s.d, sizes[0]!);
  const longest = Math.max(small, first);
  const tool = longest > 20 ? '紙の帯' : 'わりばし';
  const times = clockMinutes(s.n, s.big);
  const rough = times.some((m) => Math.abs(m * 10 - Math.round(m * 10)) > 1e-6);
  const clockLine = `<p class="ck-sub"><b>時計でいうと</b>　真上を0分として、${times.map((m) => `<span class="nw">${minuteLabel(m)}</span>`).join('・')}のところが印です。${rough ? '半端な分は、だいたいで書いています。' : ''}</p>`;
  const centre = `<p class="ck-sub"><b>真ん中の見つけ方</b>　わりばし2本を、いちばん幅の広いところに十字に渡します。重なるところが真ん中です。ケーキと同じ大きさの丸い紙を、4つに折っても分かります。</p>`;
  const paper = tool === '紙の帯' ? '紙の帯は、ぴんと張ってまっすぐ当てます。' : '';

  if (s.n === 2 && !s.big) {
    return (
      answer('真ん中を通って、まっすぐ1回', [['いちばん広いところの長さ', cm(s.d)]]) +
      steps(['わりばし2本を十字に渡して、真ん中を見つけます。', '真ん中を通るように、まっすぐ切ります。']) +
      clockLine
    );
  }
  if (s.n === 2) {
    return (
      answer(`${tool}に、この長さの印`, [['印は2つ', cm(small)]]) +
      steps([
        `${tool}の先から${cm(small)}のところに印をつけます。`,
        `ふちに先と印を当てて、2か所に包丁で小さく印をつけます。${paper}`,
        '真ん中から2つの印へ切ります。<b>広いほうが、誕生日の人</b>です。',
      ]) +
      centre +
      clockLine
    );
  }
  const figures: [string, string][] = s.big
    ? [
        ['誕生日の人', cm(first)],
        [`ほかの${s.n - 1}人`, cm(small)],
      ]
    : [['', cm(small)]];
  const walk = s.big
    ? [
        `${tool}に、先から${cm(first)}と${cm(small)}の2か所、印をつけます。`,
        `ふちのどこかに包丁で印をつけて始めます。まず<b>長いほう（${cm(first)}）を1回</b>。そこから<b>短いほう（${cm(small)}）を${s.n - 1}回</b>、順に印をつけます。${paper}`,
        `${s.n}回目で、はじめの印にぴったり戻れば合っています。ずれたら、少し直してもう一周します。`,
      ]
    : [
        `${tool}の先から${cm(small)}のところに印をつけます。輪ゴムを巻くと簡単です。`,
        `ふちのどこかに先を当てて、${cm(small)}先に包丁で小さく印。そこからまた次、と順に回ります。${paper}`,
        `<b>${s.n}回で、はじめの印にぴったり戻れば</b>合っています。ずれたら、少し直してもう一周します。`,
      ];
  const end = straightAcross(s.n, s.big)
    ? '向かい合う印どうしを結んで、まっすぐ切ります。'
    : '真ん中から、印の1つ1つへ切ります。';
  return answer(`${tool}に、この長さの印`, figures) + steps([...walk, end]) + centre + clockLine;
}

function squareHow(s: State): string {
  const marks = rectMarks(s.a, s.b, s.n, s.big);
  const pieces = rectPieces(s.a, s.b, s.n, s.big);
  const rim = 2 * (s.a + s.b);
  const square = s.a === s.b;
  const list = marks
    .map((m, i) => {
      const where = m.dist < 0.05 ? `${CORNERS[m.side]}の角` : `${CORNERS[m.side]}の角から${GOING[m.side]}へ<strong>${cm(m.dist)}</strong>`;
      return `<li><b>${MARK_NAMES[i]}</b><span>${where}</span></li>`;
    })
    .join('');
  const set = square ? 'どの角を左上にしてもかまいません。' : `<b>${cm(s.a)}の辺を上</b>にして置きます。`;
  const names = `<ul class="ck-marks">${list}</ul>`;
  // 長方形は、角からの長さの一覧そのものが答え。
  const top = !square
    ? `<div class="ck-answer"><p class="ck-label">${s.n}つの印を、角からはかってつける</p>${names}</div>`
    : s.big
      ? answer(`まわり${cm(rim)}を、こう分ける`, [
          ['誕生日の人', cm(pieces[0]!.rim)],
          [`ほかの${s.n - 1}人`, `${cm(pieces[1]!.rim)}ずつ`],
        ])
      : answer(`まわり${cm(rim)}を、${s.n}つに分ける`, [['ふちの長さで', `${cm(rim / s.n)}ずつ`]]);
  return (
    top +
    `<p class="ck-sub">${set}ア・イ・ウは、絵の印と同じです。</p>${square ? names : ''}` +
    steps([
      'ものさしで長さをはかって、ふちに包丁で小さく印をつけます。',
      'わりばし2本を、角から角へ斜めに渡します。重なるところが真ん中です。',
      '真ん中から、印の1つ1つへ切ります。角をまたぐ切れはしは、そのまま1人ぶんです。',
    ])
  );
}

function evenWords(s: State): string {
  const slip = Math.max(1, Math.round(slipPercent(s)));
  const careful = `<p class="ck-slip">印が5mmずれても、ちがいは<strong>約${slip}%</strong>です。<small>ふつうの1人ぶんとくらべて。</small></p>`;
  const weight = s.big ? '誕生日の人は、ほかの人の1.5倍です。' : '';
  if (s.shape === 'round') {
    const same = s.big ? `ほかの${s.n - 1}人は、形も大きさも横のクリームも同じです。${weight}` : `${s.n}切れとも、形も大きさも横のクリームも同じです。`;
    return `<h2>${s.big ? '1人だけ大きく' : 'どれも同じ'}</h2><p>${same}</p>${careful}`;
  }
  const pieces = rectPieces(s.a, s.b, s.n, s.big);
  const rest = pieces.slice(s.big ? 1 : 0).map((p) => p.rim);
  const [lo, hi] = [Math.min(...rest), Math.max(...rest)];
  const area = `上の面は、${s.big ? `ほかの${s.n - 1}人は` : `${s.n}切れとも`}<b>約${Math.round(pieces[s.n - 1]!.area)}cm²</b>。${weight}`;
  if (s.a === s.b) {
    return (
      `<h2>${nw('形はちがっても、', '同じ量')}</h2><p>角の切れはしは形がちがって見えます。でも${area}横のクリームの長さも、同じです${s.big ? '（誕生日の人は1.5倍）' : ''}。</p>` +
      `<p class="ck-why">真ん中から辺までの高さが、どの辺でも同じだからです。</p>${careful}`
    );
  }
  const side =
    hi - lo < 0.05
      ? `横のクリームの長さも同じ（${cm(lo)}）です。`
      : `横のクリームは同じになりません。多い人で<b>${cm(hi)}</b>、少ない人で<b>${cm(lo)}</b>です。`;
  const most = Math.max(...pieces.map((p) => p.rim));
  const bars = pieces
    .map((p, i) => `<li><b>${i + 1}</b><i style="--w:${n2(p.rim / most)}"></i><span>${cm(p.rim)}</span></li>`)
    .join('');
  return `<h2>${nw('大きさは同じ、', '横は少しちがう')}</h2><p>${area}${side}</p><p class="ck-why">番号ごとの、横のクリームの長さ</p><ul class="ck-bars">${bars}</ul>${careful}`;
}

export const explain = (s: State): Words => ({ how: s.shape === 'round' ? roundHow(s) : squareHow(s), even: evenWords(s) });

/** 包丁を持つ人に送る一文。 */
export function sendText(s: State): string {
  const size = s.shape === 'round' ? `直径${cm(s.d)}の丸いケーキ` : `${s.a}×${s.b}cmの四角いケーキ`;
  return `${size}を${s.n}人で切る方法です${s.big ? '（1人だけ1.5人ぶん）' : ''}。`;
}
