/*
 * 「ポイ一枚」の計算。画面のことは何も知らない。
 * 紙は、金魚がのった形にぬれる。ぬれた所は弱く、水は繊維にそってにじんでいく。
 * 弱い所に大きくかかってのった金魚は、自分の形に紙をやぶって逃げる。
 * だから、1枚の紙に何匹のせられるかは、のせる場所と、向きと、急ぎ方で決まる。
 */
export const R = 100; // 紙の半径。長さはぜんぶ、これが基準
export const RIM = 9; // 枠の太さ
export const N = 128; // 紙のます目（1辺）
export const CELL = (2 * R) / N;
export const LIMIT = 0.84; // これより支えが弱いと、やぶれる
const HOLD_IN = 0.45; // 体のこれだけが枠の中にないと、すべり落ちる（尾は枠にかけられる）
const STAY = 0.26; // 紙が吸ったまま、もう動かない水
const FLOW = 0.7; // 水が動く速さ
const SPLASH = 8; // やぶって逃げる金魚のしぶきが、穴のまわり何ますまでぬらすか
const SAG = 1; // 穴のぶんだけ、残りの紙もたるんで弱くなる
export const KIDS_GOAL = 10; // こども向け: これだけすくったら、おしまい

/**
 * 紙の種類。どれも、1か所だけふつうとちがう。
 * uncle: 店のおじさんが、1枚ですくう数（うまい人のまねをさせたプログラムの、まんなかの数）
 * run: 水の進みやすさ [よこ, たて]、stay: 吸ったまま動かない水、rush: 何倍の速さでにじむか、soften: 1秒ごとのふやけ、holes: はじめからある穴の数、plies: 2枚がさね（1度やぶれても、下からかわいた1枚が出る）
 */
export const KAMI = {
  washi: { name: 'ふつう', run: [1.5, 0.75], uncle: 12 },
  shinbun: { name: '新聞紙', run: [0.22, 5], stay: 0.13, rush: 3, uncle: 9 },
  monaka: { name: 'もなか', run: [0, 0], soften: 0.0042, uncle: 13 },
  mushi: { name: '虫食い', run: [1.5, 0.75], holes: 9, uncle: 10 },
  tissue: { name: 'ティッシュ', run: [1.5, 0.75], plies: 2, uncle: 14 },
};
const THIN = 0.91; // 下の1枚だけになった所は、すこし弱い
const PEEL = 9;
const SOFT = 0.34; // もなかは、これより先はふやけない

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/* ---- 金魚 ---- */
/** len: 口から尾の先まで、fat: 胴の半分の幅、tail: 尾の長さ（len のうち）、fan: 尾のひろがり、speed: 泳ぐ速さ */
export const KINDS = {
  koaka: { name: '小赤', len: 78, fat: 11.5, tail: 0.36, fan: 17, lobes: 2, speed: 30 },
  sarasa: { name: '更紗', len: 88, fat: 13.5, tail: 0.38, fan: 21, lobes: 2, speed: 27 },
  ryukin: { name: '琉金', len: 104, fat: 19, tail: 0.46, fan: 32, lobes: 4, speed: 20 },
  demekin: { name: '出目金', len: 96, fat: 20, tail: 0.42, fan: 29, lobes: 4, speed: 17, eyes: true },
  kin: { name: '山吹', len: 80, fat: 11.5, tail: 0.4, fan: 19, lobes: 2, speed: 46 },
};
export const isBig = (kind) => KINDS[kind].len > 90;
const PROFILE = [0.3, 0.72, 0.94, 1, 0.97, 0.86, 0.68, 0.47, 0.3, 0.2]; // 口から尾のつけ根まで胴の幅
const FORK = [[0, -0.16], [0.3, -0.42], [0.68, -0.86], [1, -1], [0.84, -0.5], [0.62, 0], [0.84, 0.5], [1, 1], [0.68, 0.86], [0.3, 0.42], [0, 0.16]];
const VEIL = [[0, -0.16], [0.18, -0.55], [0.5, -0.98], [0.86, -1], [0.72, -0.66], [0.98, -0.56], [0.96, -0.3], [0.68, 0], [0.96, 0.3], [0.98, 0.56], [0.72, 0.66], [0.86, 1], [0.5, 0.98], [0.18, 0.55], [0, 0.16]];

/** 角をけずって、なめらかにする。 */
function round(pts, times = 2) {
  let p = pts;
  for (let k = 0; k < times; k++) {
    const q = [];
    for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i];
      const [bx, by] = p[(i + 1) % p.length];
      q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    p = q;
  }
  return p;
}
/**
 * いまの姿。胴は背骨にそって曲がり、尾は遅れてついてくる。
 * かくときも、紙につく跡も、この同じ形を使う。
 */
export function skin(f) {
  const k = KINDS[f.kind];
  const L = k.len * f.size;
  const bodyL = L * (1 - k.tail);
  const tailL = L * k.tail;
  const cos = Math.cos(f.a);
  const sin = Math.sin(f.a);
  const nose = bodyL * 0.56;
  const wag = f.wag * L;
  /** 背骨の上の点。d: 口からの長さ */
  const spine = (d) => {
    const u = d / L;
    return -(wag * u * u * Math.sin(f.phase - u * 4.2) + f.bend * L * u * u);
  };
  const put = (d, side) => {
    const e = 0.5;
    const slope = (spine(d + e) - spine(d - e)) / (2 * e);
    const n = 1 / Math.sqrt(1 + slope * slope);
    const x = nose - d + side * slope * n;
    const y = spine(d) + side * n;
    return [f.x + x * cos - y * sin, f.y + x * sin + y * cos];
  };
  const fat = k.fat * f.size;
  const left = [];
  const right = [];
  PROFILE.forEach((w, i) => {
    const d = (i / (PROFILE.length - 1)) * bodyL;
    left.push(put(d, -w * fat));
    right.push(put(d, w * fat));
  });
  const tail = (k.lobes > 2 ? VEIL : FORK).map(([u, v]) => put(bodyL * 0.94 + u * (tailL + bodyL * 0.06), v * k.fan * f.size * (1 + 0.06 * Math.sin(f.phase * 0.5 + v))));
  const flap = 0.16 * Math.sin(f.phase * 0.8);
  const fin = (s, d, reach) => [put(bodyL * d, s * fat * 0.7), put(bodyL * (d + 0.06), s * (fat + reach * (0.72 + flap))), put(bodyL * (d + 0.2), s * (fat + reach * (0.98 + flap))), put(bodyL * (d + 0.24), s * (fat + reach * 0.5)), put(bodyL * (d + 0.17), s * fat * 0.7)];
  const reach = fat * 0.95;
  const eye = (s) => {
    const [x, y] = put(bodyL * (k.eyes ? 0.17 : 0.14), s * fat * (k.eyes ? 1.02 : 0.68));
    return { x, y, r: fat * (k.eyes ? 0.34 : 0.17) };
  };
  return {
    body: round([...left, ...right.reverse()]),
    tail: round(tail),
    fins: [round(fin(-1, 0.26, reach)), round(fin(1, 0.26, reach))],
    eyes: [eye(-1), eye(1)],
    put: (u, v) => put(u * bodyL, v * fat), // 模様をつける所（口から尾へ0〜1、横は胴の幅で−1〜1）
    ray: (u, v) => put(bodyL * 0.94 + u * tailL, v * k.fan * f.size),
    fat,
  };
}
const circle = (e) => Array.from({ length: 8 }, (_, i) => [e.x + Math.cos(i * 0.785) * e.r, e.y + Math.sin(i * 0.785) * e.r]);

const seen = new Int32Array(N * N * 9); // 紙のまわり3枚ぶんのます目。枠にかかった尾も数える
let pass = 0;
/** 金魚が、紙のどのます目にのっているか。cells: 紙の上、rest: 枠にのっているか、外へ出ている数 */
export function lay(f, poi) {
  const s = skin(f);
  const polys = [s.body, s.tail, ...s.fins];
  if (KINDS[f.kind].eyes) polys.push(circle(s.eyes[0]), circle(s.eyes[1]));
  pass++;
  const cells = [];
  let rest = 0;
  const W = N * 3;
  for (const p of polys) {
    let y0 = Infinity;
    let y1 = -Infinity;
    const q = p.map(([x, y]) => {
      const a = (x - poi.x + R * 3) / CELL - 0.5;
      const b = (y - poi.y + R * 3) / CELL - 0.5;
      if (b < y0) y0 = b;
      if (b > y1) y1 = b;
      return [a, b];
    });
    for (let y = Math.max(0, Math.ceil(y0)); y <= Math.min(W - 1, y1); y++) {
      const xs = [];
      for (let i = 0; i < q.length; i++) {
        const [ax, ay] = q[i];
        const [bx, by] = q[(i + 1) % q.length];
        if (ay <= y !== by <= y) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.max(0, Math.ceil(xs[i])); x <= Math.min(W - 1, xs[i + 1]); x++) {
          const at = y * W + x;
          if (seen[at] === pass) continue;
          seen[at] = pass;
          const cx = x - N;
          const cy = y - N;
          if (cx >= 0 && cy >= 0 && cx < N && cy < N && INSIDE[cy * N + cx]) cells.push(cy * N + cx);
          else rest++;
        }
    }
  }
  return { cells, rest, skin: s };
}

/* ---- 紙 ---- */
export const INSIDE = new Uint8Array(N * N);
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const dx = (x + 0.5) * CELL - R;
    const dy = (y + 0.5) * CELL - R;
    INSIDE[y * N + x] = dx * dx + dy * dy < R * R ? 1 : 0;
  }
const AREA = INSIDE.reduce((a, b) => a + b, 0);

export function newPaper(seed, kind = 'washi') {
  const r = rng(seed + 5);
  // 繊維: 横に長く、すじごとに水の通りやすさがちがう（新聞紙は、たてに長い）
  const way = new Float32Array(N * N);
  const down = kind === 'shinbun';
  for (let y = 0; y < N; y++) {
    let v = r();
    for (let x = 0; x < N; x++) {
      if (r() < 0.07) v = r();
      way[down ? x * N + y : y * N + x] = 0.35 + v * 1.15;
    }
  }
  const hole = new Uint8Array(N * N);
  if (KAMI[kind].holes) bite(hole, rng(seed + 77), KAMI[kind].holes);
  // born: はじめからある穴。紙は、このぶんではたるまない
  // bare: 上の1枚がはがれて、下の1枚だけになった所
  const bare = KAMI[kind].plies === 2 ? new Uint8Array(N * N) : null;
  return { kind, bare, wet: new Float32Array(N * N), hole, way, flow: new Float32Array(N * N), moving: false, slack: 0, born: hole.reduce((a, b) => a + b, 0), soft: 0 };
}
/** 虫が食った丸い穴。はなれて、大小まぜて。 */
function bite(hole, r, n) {
  const list = [];
  for (let k = 0; k < 400 && list.length < n; k++) {
    const a = r() * 6.283;
    const d = Math.sqrt(r()) * (R - 14);
    const b = { x: R + Math.cos(a) * d, y: R + Math.sin(a) * d, r: list.length < 3 ? 11 + r() * 3 : 5 + r() * 4 };
    if (list.every((o) => Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r + 16)) list.push(b);
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [u, v] = [(x + 0.5) * CELL, (y + 0.5) * CELL];
      if (list.some((o) => Math.hypot(o.x - u, o.y - v) < o.r)) hole[y * N + x] = 1;
    }
}
/** 紙の強さ。かわいていれば1、しめると3割、ずぶぬれだと1割。穴は0。 */
export const strength = (w) => (w < 0.05 ? 1 : 0.1 + Math.max(0, 1 - w) * 0.33);
/** 穴があくと、紙ぜんたいの張りがなくなる。枠は、たるまない */
const taut = (paper) => 1 - SAG * paper.slack - paper.soft;

/** ます目1つの強さ */
const holdAt = (paper, i) => strength(paper.wet[i]) * (paper.bare?.[i] ? THIN : 1);

/** ここに、こうのせると、どれだけ支えられるか。 */
export function hold(paper, laid) {
  const { cells, rest } = laid;
  const total = cells.length + rest;
  let sum = 0;
  let gap = 0;
  for (const i of cells) {
    if (paper.hole[i]) gap++;
    else sum += holdAt(paper, i);
  }
  // 体のほとんどが穴の上なら、紙は素通りする
  return { on: cells.length / total >= HOLD_IN && gap < cells.length * 0.55, hold: (sum * taut(paper) + rest) / total, share: cells.length / total };
}
/** やぶれたわけ。いちばん多くかかっていたもの: 跡の上、にじんだ所、穴のふち */
export function reason(paper, cells) {
  const n = { ato: 0, mizu: 0, ana: 0 };
  if (paper.soft > 0.1) n.fuyake = cells.length * 0.4;
  for (const i of cells) {
    if (paper.hole[i]) n.ana++;
    else if (paper.wet[i] >= 0.55) n.ato++;
    else if (paper.wet[i] >= 0.05) n.mizu++;
  }
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
}
/** 金魚の形に、ぬらす。 */
export function soak(paper, cells) {
  for (const i of cells) if (!paper.hole[i]) paper.wet[i] = 1;
  paper.moving = true;
}
/** にじむ。水はふえもへりもしない。繊維にそった横のほうが、よく進む。 */
export function seep(paper, dt) {
  if (!paper.moving) return;
  const { wet, hole, way, flow } = paper;
  const { run, stay = STAY } = KAMI[paper.kind];
  if (!run[0] && !run[1]) return void (paper.moving = false);
  flow.fill(0);
  let moved = 0;
  const give = (i, j, k) => {
    if (!INSIDE[j] || hole[j] || hole[i]) return;
    const d = wet[i] - wet[j];
    const from = d > 0 ? i : j;
    const to = d > 0 ? j : i;
    const free = wet[from] - stay;
    if (free <= 0.004) return;
    const q = Math.min(Math.abs(d) * 0.24, free * 0.24, k * dt * free * way[from] * (0.4 + way[to]));
    flow[from] -= q;
    flow[to] += q;
    moved += q;
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (!INSIDE[i]) continue;
      if (x + 1 < N) give(i, i + 1, FLOW * run[0]);
      if (y + 1 < N) give(i, i + N, FLOW * run[1]);
    }
  for (let i = 0; i < wet.length; i++) wet[i] += flow[i];
  paper.moving = moved > 0.02;
}
/** 金魚の形に、やぶる。まわりのずぶぬれの所も、いっしょに裂ける。枠から切りはなされた紙は落ちる。 */
export function tear(paper, cells) {
  const { wet, hole, bare } = paper;
  const torn = [];
  const rip = (i) => {
    if (hole[i] || !INSIDE[i]) return;
    if (bare && !bare[i]) bare[i] = 1; // 上の1枚だけ、はがれる
    else hole[i] = 1;
    wet[i] = 0;
    torn.push(i);
  };
  for (const i of cells) rip(i);
  let edge = torn.slice();
  for (let k = 0; k < 4; k++) {
    const next = [];
    for (const i of edge)
      for (const j of [i - 1, i + 1, i - N, i + N])
        if (INSIDE[j] && !hole[j] && wet[j] > 0.72) {
          rip(j);
          next.push(j);
        }
    edge = next;
  }
  // ティッシュは、上の1枚が金魚より一まわり大きくはがれる。水は、はがれた紙といっしょになくなる
  if (bare && torn.length) {
    let ring = torn.filter((i) => !hole[i]);
    for (let k = 0; k < PEEL; k++) {
      const next = [];
      for (const i of ring)
        for (const j of k % 2 ? [i - 1, i + 1, i - N, i + N, i - N - 1, i - N + 1, i + N - 1, i + N + 1] : [i - 1, i + 1, i - N, i + N])
          if (INSIDE[j] && !hole[j] && !bare[j]) {
            rip(j);
            next.push(j);
          }
      ring = next;
    }
  }
  // 裂け目は水を吸っている。金魚があばれて、まわりにもしぶきがかかる（だから、やぶると高くつく）
  const near = new Uint8Array(N * N);
  for (const i of torn) near[i] = 1;
  let ring = torn;
  for (let k = 0; k <= (bare ? 0 : SPLASH) && torn.length; k++) {
    const next = [];
    for (const i of ring)
      for (const j of k % 2 ? [i - 1, i + 1, i - N, i + N, i - N - 1, i - N + 1, i + N - 1, i + N + 1] : [i - 1, i + 1, i - N, i + N]) {
        if (near[j] || !INSIDE[j] || hole[j]) continue;
        near[j] = 1;
        wet[j] = Math.max(wet[j], k ? 0.62 - k * 0.025 : 0.85);
        next.push(j);
      }
    ring = next;
  }
  // 枠につながっているか
  const joined = new Uint8Array(N * N);
  const stack = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (!INSIDE[i] || hole[i]) continue;
      if (x === 0 || y === 0 || x === N - 1 || y === N - 1 || !INSIDE[i - 1] || !INSIDE[i + 1] || !INSIDE[i - N] || !INSIDE[i + N]) {
        joined[i] = 1;
        stack.push(i);
      }
    }
  while (stack.length) {
    const i = stack.pop();
    for (const j of [i - 1, i + 1, i - N, i + N])
      if (INSIDE[j] && !hole[j] && !joined[j]) {
        joined[j] = 1;
        stack.push(j);
      }
  }
  const fell = [];
  for (let i = 0; i < hole.length; i++) if (INSIDE[i] && !hole[i] && !joined[i]) fell.push(i);
  for (const i of fell) {
    hole[i] = 1;
    wet[i] = 0;
  }
  paper.slack = (hole.reduce((a, b) => a + b, 0) - paper.born) / AREA;
  paper.moving = true;
  return { torn, fell };
}
/** かわいている紙の割合。 */
export function dry(paper) {
  let n = 0;
  for (let i = 0; i < N * N; i++) if (INSIDE[i] && !paper.hole[i] && paper.wet[i] < 0.05) n++;
  return n / AREA;
}

/* いちばん小さい金魚を、16の向きに寝かせた型。のる所が残っているかを調べるのに使う */
const MOLDS = Array.from({ length: 12 }, (_, i) => {
  const f = { kind: 'koaka', size: 0.96, x: 0, y: 0, a: (i * Math.PI) / 6, wag: 0, bend: 0, phase: 0 };
  const { cells } = lay(f, { x: 0, y: 0 });
  return cells.filter((_, k) => k % 7 === 0).map((c) => [(c % N) - N / 2, Math.floor(c / N) - N / 2]);
});
/** まだ、小さい金魚がのる所があるか（見つけた場所を返す）。 */
export function room(paper, need = LIMIT + 0.02) {
  const pull = taut(paper);
  const step = 6;
  for (let cy = step / 2; cy < N; cy += step)
    for (let cx = step / 2; cx < N; cx += step) {
      if (!INSIDE[Math.floor(cy) * N + Math.floor(cx)]) continue;
      for (let m = 0; m < MOLDS.length; m++) {
        let sum = 0;
        let inn = 0;
        for (const [dx, dy] of MOLDS[m]) {
          const x = Math.floor(cx + dx);
          const y = Math.floor(cy + dy);
          const i = y * N + x;
          if (x < 0 || y < 0 || x >= N || y >= N || !INSIDE[i]) sum++;
          else {
            inn++;
            if (!paper.hole[i]) sum += holdAt(paper, i) * pull;
          }
        }
        const n = MOLDS[m].length;
        if (inn / n >= HOLD_IN + 0.06 && sum / n >= need) return { x: (cx - N / 2) * CELL, y: (cy - N / 2) * CELL, a: (m * Math.PI) / 6 };
      }
    }
  return null;
}

/* ---- 1枚ぶんの遊び ---- */
const LIFT = 1.05; // すくってから、また水に入るまで
const CREAK = 0.62; // みしっ、からびりっ、まで
const AFTER = 1.15; // やぶれたあと、穴を見る間
const LEAP = 0.62; // おわんへ跳ぶまで

/** 何匹すくったかで、舟に入ってくる金魚が変わる。 */
export function nextKind(got, r) {
  const p = r();
  if (p < 0.05 && got >= 2) return 'kin';
  if (got < 2) return p < 0.75 ? 'koaka' : 'sarasa';
  if (got < 5) return p < 0.5 ? 'koaka' : p < 0.78 ? 'sarasa' : 'ryukin';
  return p < 0.44 ? 'koaka' : p < 0.68 ? 'sarasa' : p < 0.85 ? 'ryukin' : 'demekin';
}
function hatch(g, kind, x, y, a) {
  const r = g.rand;
  return { id: g.ids++, kind, x, y, a, ta: a, bend: 0, phase: r() * 6, size: 0.95 + r() * 0.1, wag: 0.12, speed: KINDS[kind].speed, dart: 0, wait: 1 + r() * 2, look: Math.floor(r() * 1e6), state: 'swim', t: 0 };
}
/** 広さ w×h の舟。画面の形で変わる。 */
export function open(seed, { w = 330, h = 620, kids = false, top = 8, kami = 'washi' } = {}) {
  const g = {
    seed, kids, w, h, top, t: 0, ids: 1, // top: 画面の上のおわんと数の下
    rand: rng(seed),
    paper: newPaper(seed, kami),
    poi: { x: w / 2, y: h * 0.55, tx: w / 2, ty: h * 0.55, lift: 0, busy: 0 },
    fish: [],
    got: [], // すくった金魚
    lost: 0, // やぶって逃げた数
    scoops: [], // { t, n, torn }
    check: 0,
    damp: 0,
    spot: null, // 小さい金魚なら、まだここにのる
    last: 0, // 前にすくった時
    over: false,
    events: [],
  };
  const n = stock(g);
  const r = g.rand;
  for (let i = 0; i < n; i++) {
    // はじめは、紙のまわりを泳いでいる
    const a = (i / n) * Math.PI * 2 + r();
    const d = 120 + r() * Math.max(w, h) * 0.28;
    g.fish.push(hatch(g, nextKind(0, r), clamp(w / 2 + Math.cos(a) * d, 20, w - 20), clamp(h * 0.55 + Math.sin(a) * d, 40, h - 20), r() * 6.28));
  }
  return g;
}
export const stock = (g) => clamp(Math.round((g.w * g.h) / (g.kids ? 26000 : 23000)), 6, 14);

function swim(g, f, dt) {
  const r = g.rand;
  f.phase += dt * (4.4 + f.speed * 0.07 + f.dart * 9);
  f.wait -= dt;
  if (f.wait <= 0) {
    f.wait = 1.2 + r() * 2.6;
    f.ta = f.a + (r() - 0.5) * 2.2;
    // 止まっているポイの上は、休むのにちょうどいい
    const dx = g.poi.x - f.x;
    const dy = g.poi.y - f.y;
    const crowd = g.fish.filter((o) => o.state === 'swim' && far(o, g.poi) < 120 * 120).length;
    if (r() < (g.kids ? 0.6 : 0.4) && crowd < 2 && dx * dx + dy * dy > 90 * 90) f.ta = Math.atan2(dy, dx) + (r() - 0.5) * 0.9;
  }
  const m = 34;
  const wx = f.x < m ? 1 : f.x > g.w - m ? -1 : 0;
  const wy = f.y < g.top + m ? 1 : f.y > g.h - m ? -1 : 0;
  if (wx || wy) f.ta = Math.atan2(wy || Math.sin(f.a) * 0.4, wx || Math.cos(f.a) * 0.4);
  for (const o of g.fish) {
    if (o === f || o.state !== 'swim') continue;
    const dx = f.x - o.x;
    const dy = f.y - o.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const min = (KINDS[f.kind].len + KINDS[o.kind].len) * 0.36;
    if (d < min && d > 0.1) {
      f.x += (dx / d) * (min - d) * dt * 1.6;
      f.y += (dy / d) * (min - d) * dt * 1.6;
    }
  }
  const dt2 = turn(f.a, f.ta);
  const rate = 1.25 + f.dart * 3;
  const da = clamp(dt2, -rate * dt, rate * dt);
  f.a += da;
  f.bend += (clamp((da / Math.max(dt, 1e-4)) * 0.16, -0.3, 0.3) - f.bend) * Math.min(1, dt * 5);
  f.dart = Math.max(0, f.dart - dt * 1.3);
  f.wag += (0.1 + f.dart * 0.12 - f.wag) * Math.min(1, dt * 6);
  const v = f.speed * (0.72 + 0.4 * Math.sin(f.phase * 0.23)) + f.dart * 210;
  f.x = clamp(f.x + Math.cos(f.a) * v * dt, -30, g.w + 30);
  f.y = clamp(f.y + Math.sin(f.a) * v * dt, -30, g.h + 30);
}
function scare(f, x, y, power) {
  f.ta = Math.atan2(f.y - y, f.x - x);
  f.a += turn(f.a, f.ta) * 0.5;
  f.dart = Math.max(f.dart, power);
  f.wait = 1.6;
}
/** 紙の上にいる金魚。ok: のせても、もつ */
export function above(g) {
  const out = [];
  for (const f of g.fish) {
    if (f.state !== 'swim') continue;
    const dx = f.x - g.poi.x;
    const dy = f.y - g.poi.y;
    if (dx * dx + dy * dy > 165 * 165) continue;
    const laid = lay(f, g.poi);
    const q = hold(g.paper, laid);
    if (q.on) out.push({ f, laid, ...q, ok: g.kids || q.hold >= LIMIT });
  }
  return out;
}
/** この紙で、もう弱い所か（ぬれているか、穴） */
export const weak = (paper, i) => paper.hole[i] > 0 || paper.wet[i] >= 0.05 || paper.soft > 1 - LIMIT;
/** この金魚が、紙のどこに来れば、のるか。いまの所にいちばん近い場所（紙のまん中から） */
export function fits(g, f) {
  const ox = f.x - g.poi.x;
  const oy = f.y - g.poi.y;
  for (let r = 10; r <= 140; r += 18)
    for (let k = 0; k < 12; k++) {
      const x = ox + Math.cos((k * Math.PI) / 6) * r;
      const y = oy + Math.sin((k * Math.PI) / 6) * r;
      if (x * x + y * y > 92 * 92) continue;
      const q = hold(g.paper, lay({ ...f, x, y }, { x: 0, y: 0 }));
      if (q.on && q.hold >= LIMIT + 0.05) return { x, y };
    }
  return null;
}
/** 指をはなすまでの遅れ（秒）と、そのあいだに金魚がずれてよい長さ。 */
const LAG = 0.22;
const SLIP = 26;
/** 画面に「もつ」と出ていた金魚の、紙の上での場所を覚えておく。毎コマ呼ぶ。 */
export function note(g, on) {
  for (const q of on) if (q.ok) q.f.sure = { t: g.t, x: q.f.x - g.poi.x, y: q.f.y - g.poi.y, a: q.f.a };
}
/** 「○匹」と出ているのを見てはなしたのに、はなすまでに泳いで弱い所へ入った金魚は、見えていた場所でのる。 */
function lenient(g, q) {
  const s = q.f.sure;
  if (q.ok || !s || g.t - s.t > LAG) return q;
  const [x, y] = [g.poi.x + s.x, g.poi.y + s.y];
  if (Math.hypot(x - q.f.x, y - q.f.y) > SLIP) return q;
  const laid = lay({ ...q.f, x, y, a: s.a }, g.poi);
  const seen = hold(g.paper, laid);
  if (!seen.on || seen.hold < LIMIT) return q;
  Object.assign(q.f, { x, y, a: s.a });
  return { f: q.f, laid, ...seen, ok: true };
}
/** すくう。いま紙の上にいる金魚が、ぜんぶのってくる。 */
export function scoop(g) {
  if (g.over || g.poi.busy > 0) return null;
  let on = above(g).map((q) => lenient(g, q));
  if (g.kids && !on.length) {
    // こども向け: いちばん近い金魚が、とびのってくる
    const near = g.fish.filter((f) => f.state === 'swim').sort((a, b) => far(a, g.poi) - far(b, g.poi))[0];
    if (near) {
      near.x = clamp(near.x, g.poi.x - 46, g.poi.x + 46);
      near.y = clamp(near.y, g.poi.y - 46, g.poi.y + 46);
      on = [{ f: near, laid: lay(near, g.poi), hold: 1, share: 1, ok: true }];
    }
  }
  if (g.kids) on = on.slice(0, KIDS_GOAL - g.got.length);
  g.poi.busy = LIFT;
  g.spot = null;
  const mark = { t: g.t, n: 0, torn: 0 };
  g.scoops.push(mark);
  let n = 0;
  for (const q of on) {
    const { f } = q;
    f.state = q.ok ? 'on' : 'creak';
    f.t = q.ok ? LEAP + n * 0.09 : CREAK;
    f.ox = f.x - g.poi.x;
    f.oy = f.y - g.poi.y;
    f.laid = q.laid;
    f.cells = q.laid.cells;
    if (!q.ok) {
      f.why = reason(g.paper, f.cells);
      mark.torn++;
      g.events.push({ k: 'creak', f });
      continue;
    }
    n++;
    g.last = g.t;
    mark.n++;
    if (!g.kids) soak(g.paper, q.laid.cells);
    g.got.push({ kind: f.kind, t: g.t, x: f.ox, y: f.oy, a: f.a, hold: q.hold, share: q.share, cells: q.laid.cells.length, look: f.look });
    g.events.push({ k: 'on', f, skin: q.laid.skin, n, tight: q.hold < LIMIT + 0.07, rim: q.share < 0.86 });
  }
  for (const f of g.fish) if (f.state === 'swim' && far(f, g.poi) < 175 * 175) scare(f, g.poi.x, g.poi.y, g.kids ? 0.3 : 0.75);
  g.events.push({ k: 'scoop', n: mark.n, torn: mark.torn });
  return mark;
}
const far = (f, p) => (f.x - p.x) * (f.x - p.x) + (f.y - p.y) * (f.y - p.y);

export function step(g, dt) {
  const { poi } = g;
  g.t += dt;
  const k = Math.min(1, dt * 15);
  poi.x += (clamp(poi.tx, 0, g.w) - poi.x) * k;
  poi.y += (clamp(poi.ty, 0, g.h) - poi.y) * k;
  poi.busy = Math.max(0, poi.busy - dt);
  poi.lift += ((poi.busy > 0.16 ? 1 : 0) - poi.lift) * Math.min(1, dt * 14);
  for (const f of g.fish) {
    if (f.state === 'swim') swim(g, f, dt);
    else {
      // 紙の上で、はねている
      f.t -= dt;
      f.phase += dt * 15;
      f.wag = 0.2;
      f.x = poi.x + f.ox;
      f.y = poi.y + f.oy;
      if (f.t > 0) continue;
      if (f.state === 'on') {
        f.state = 'gone';
        g.events.push({ k: 'leap', f });
      } else {
        const { fell } = tear(g.paper, f.cells);
        g.lost++;
        poi.busy = Math.max(poi.busy, AFTER);
        f.state = 'swim';
        f.dart = 1;
        f.wait = 1.4;
        g.events.push({ k: 'tear', f, cells: f.cells, fell });
      }
    }
  }
  if (g.fish.some((f) => f.state === 'gone')) g.fish = g.fish.filter((f) => f.state !== 'gone');
  if (g.fish.length < stock(g) && !g.over) arrive(g);
  g.damp += dt;
  if (g.damp >= 0.1) {
    if (!g.kids) for (let k = KAMI[g.paper.kind].rush ?? 1; k > 0; k--) seep(g.paper, g.damp);
    // もなかは、1匹めをのせてから、水につかっているぶんだけふやける
    const { soften } = KAMI[g.paper.kind];
    if (soften && g.scoops.length && !g.over) g.paper.soft = Math.min(SOFT, g.paper.soft + soften * g.damp);
    g.damp = 0;
  }
  if (g.over || poi.busy > 0) return;
  if (g.kids) {
    if (g.got.length >= KIDS_GOAL) finish(g);
    return;
  }
  g.check -= dt;
  if (g.check > 0 || !g.scoops.length) return;
  g.check = 0.6;
  g.spot = room(g.paper);
  if (g.spot) g.stuck = false;
  else if (peel(g.paper) < 0.3) finish(g);
  else if (!g.stuck) {
    // ティッシュ: のる所はないけれど、わざとやぶれば下の紙が出る
    g.stuck = true;
    g.events.push({ k: 'peel' });
  }
}
/** まだはがれていない、上の1枚の割合（1枚だけの紙では 0） */
export function peel(paper) {
  if (!paper.bare) return 0;
  let n = 0;
  for (let i = 0; i < N * N; i++) if (INSIDE[i] && !paper.hole[i] && !paper.bare[i]) n++;
  return n / AREA;
}
/** 残りの紙が少なくて、しばらくすくえていないときの助け。まだのる場所 */
export const hint = (g) => (!g.kids && !g.over && g.spot && g.t - g.last > 8 && dry(g.paper) < 0.24 ? g.spot : null);
/** まだのるけれど、自分でおしまいにする。 */
export function stop(g) {
  if (!g.over && g.poi.busy <= 0) finish(g, 'self');
}
function finish(g, by = 'paper') {
  g.over = true;
  g.events.push({ k: 'over', by });
}
function arrive(g) {
  const r = g.rand;
  const got = g.got.length;
  let kind = nextKind(got, r);
  // 小さいのが、いつも2匹はいる
  if (g.fish.filter((f) => KINDS[f.kind].len < 82).length < 2) kind = 'koaka';
  if (g.fish.filter((f) => isBig(f.kind)).length >= g.fish.length * 0.4 && isBig(kind)) kind = 'sarasa';
  const side = Math.floor(r() * 4);
  const x = side === 0 ? -28 : side === 1 ? g.w + 28 : 30 + r() * (g.w - 60);
  const y = side === 2 ? -28 : side === 3 ? g.h + 28 : 60 + r() * (g.h - 100);
  g.fish.push(hatch(g, kind, x, y, Math.atan2(g.h / 2 - y, g.w / 2 - x)));
}

/* ---- 終わりのことば ---- */
export function fishShare(g) {
  return Math.round((g.got.reduce((s, q) => s + q.cells, 0) / AREA) * 100);
}
/** 店のおじさんは、見ている。いちばん目立ったことを1つだけ言う。なければ null */
export function seenBy(g) {
  const { got, scoops } = g;
  const n = got.length;
  if (g.lost >= 3 && g.lost >= n * 0.5 && g.paper?.kind !== 'tissue') return `穴が${g.lost}${g.lost < 10 ? 'つ' : '個'}。紙がたるんで、のらなくなったね`;
  if (!n) return null;
  const rim = got.filter((q) => q.share < 0.86).length;
  const big = got.filter((q) => isBig(q.kind)).length;
  const packs = scoops.filter((s) => s.n > 1);
  const most = Math.max(...scoops.map((s) => s.n));
  const together = packs.reduce((a, s) => a + s.n, 0);
  const time = got[n - 1].t;
  const mid = got.slice(0, 3).filter((q) => q.x * q.x + q.y * q.y < 38 * 38).length;
  const list = [
    [n >= 5 && most >= 3 && together >= n * 0.6, `いっぺんに${most}匹とはよく待ったね`],
    [rim >= 4 && rim >= n * 0.5, `${rim}匹もわくに尾をかけていったね`],
    [g.lost === 0 && n >= 6, `${n}匹で、穴が1つもないとはね`],
    [packs.length >= 2 && together >= n * 0.5, `2匹そろうのを${packs.length}回も待ったね`],
    [big >= 3 && big >= n * 0.4, `大きいのを${big}匹。紙がよくもった`],
    [n >= 5 && time / n < 3.2, `${Math.round(time)}秒で${n}匹。手が早いね`],
    [n >= 4 && time / n > 9, `1匹に${Math.round(time / n)}秒。よく見ていたね`],
    [mid >= 2, 'まんなかから使うと、早くなくなるよ'],
  ];
  return list.find(([ok]) => ok)?.[1] ?? null;
}
/** 紙ごとのこつ。 */
const OWN = {
  shinbun: '水はたてに走るので、金魚のま横は長くかわいたままです。',
  monaka: 'ふやけると、まん中からのらなくなります。わくにしっぽをかければ、まだのります。',
  tissue: 'やぶれた所の下に、かわいた紙がもう1枚あります。やぶるのも手です。',
  mushi: '水は穴のむこうへはにじみません。小さい穴なら、金魚がまたいでものります。',
};
/** つぎに試すこと。まだ使っていない手を1つ。 */
export function tip(g) {
  const { got, scoops, lost } = g;
  const n = got.length;
  if (OWN[g.paper?.kind]) return OWN[g.paper.kind];
  if (lost >= 3 && lost >= n * 0.5) return '「やぶれる」の文字が出ているときは、まだすくわない。';
  if (n && got.filter((q) => q.share < 0.86).length < 2) return 'しっぽをわくにかけると、紙をあまり使いません。';
  if (n && !scoops.some((s) => s.n > 1)) return '2匹いっしょにのるまで待つと、にじむ前に使えます。';
  if (n && got[n - 1].t / n > 7) return '水はにじんで広がります。早いほど紙が残ります。';
  if (n >= 4) return 'となりのあとと、同じ向きにならべると、すきまがへります。';
  return '大きい金魚は紙をたくさん使います。小さいのから。';
}
/** 店のおじさんのひとこと。 */
export function uncle(n) {
  if (n < 1) return 'ざんねん賞に、1匹あげるよ';
  if (n < 5) return 'はい、おつかれさん';
  if (n < 8) return 'なかなかやるね';
  if (n < 11) return '……うまいね';
  if (n < 14) return '水そうが、さみしくなってきた';
  if (n < 17) return 'もうそのへんで';
  return 'かんべんしてください';
}
const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export function kanji(n) {
  if (n <= 0) return '零';
  const t = Math.floor(n / 10);
  return `${t > 1 ? DIGITS[t] : ''}${t ? '十' : ''}${DIGITS[n % 10]}`;
}
