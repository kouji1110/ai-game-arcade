/**
 * 「凧あげ」のお手本を作る。 node scripts/takoage-tehon.mjs [題の id …]（kao:1,3 のように書くと、その字だけ）
 *
 * 字の骨組み（SKETCH）を、ゲームと同じ凧・同じ風で、ほんとうに書ける形にする。
 * 高さごとの風と、指の高さの動きを少しずつ変えて、骨組みにいちばん近い道すじを探し、public/play/takoage/letters.js に書く。
 * だから、お手本のとおりの字は、かならず書ける。1つの題に1分ほど。凧の動き（logic.js の stepKite）を変えたら、ぜんぶ作り直す。
 */
import { existsSync, writeFileSync } from 'node:fs';

const FILE = new URL('../public/play/takoage/letters.js', import.meta.url);
if (!existsSync(FILE)) writeFileSync(FILE, 'export const WORKS = [];\n');
const { BEAT, BOX, LEVELS, fly, middle, spread } = await import('../public/play/takoage/logic.js');

/** 絵の中の場所で書いた、一筆の骨組み。よこ 0〜300、たて 0〜330（上が大きい）。 */
const SKETCH = {
  kao: {
    word: 'へのへのもへじ',
    birds: [[250, 288], [278, 302]],
    parts: [
      ['へ', [[50, 214], [66, 230], [84, 246], [100, 238], [118, 222], [136, 208]]],
      ['の', [[100, 204], [95, 184], [84, 168], [71, 163], [63, 176], [70, 194], [92, 206], [116, 202], [128, 186], [122, 168], [102, 156]]],
      ['へ', [[172, 212], [190, 232], [206, 246], [222, 238], [240, 220], [256, 204]]],
      ['の', [[222, 204], [217, 184], [206, 168], [193, 163], [185, 176], [192, 194], [214, 206], [238, 202], [250, 186], [244, 168], [224, 156]]],
      ['も', [[148, 168], [146, 138], [147, 108], [158, 93], [174, 94], [185, 110], [180, 132], [152, 143], [126, 142], [120, 130], [142, 124], [176, 126]]],
      ['へ', [[92, 56], [120, 66], [146, 76], [172, 70], [198, 58], [220, 46]]],
      ['し', [[24, 306], [17, 240], [14, 160], [24, 90], [62, 30], [130, 6], [204, 18], [258, 62], [284, 120]]],
    ],
  },
  hitsuji: {
    word: 'ひつじ',
    birds: [[106, 142], [184, 142]],
    parts: [
      ['ひ', [[6, 206], [44, 216], [90, 222], [72, 184], [60, 120], [78, 50], [142, 18], [206, 48], [228, 118], [220, 180], [212, 222], [242, 204], [292, 172]]],
      ['つ', [[92, 252], [120, 280], [160, 294], [200, 282], [208, 256], [184, 238], [146, 232]]],
      ['し', [[142, 112], [139, 90], [142, 68], [158, 56], [178, 62], [190, 78]]],
    ],
  },
  kujira: {
    word: 'くじら',
    birds: [[74, 138], [102, 146]],
    parts: [
      ['く', [[292, 236], [266, 214], [240, 192], [264, 176], [290, 160]]],
      ['し', [[30, 196], [20, 150], [24, 96], [54, 52], [108, 30], [168, 42], [214, 92], [238, 186]]],
      ['ら', [[80, 304], [98, 298], [110, 288], [94, 262], [84, 226], [100, 240], [124, 240], [138, 224], [126, 206], [104, 198]]],
    ],
  },
  tsukushi: {
    word: 'つくし',
    birds: [],
    parts: [
      ['つ', [[98, 256], [118, 290], [150, 306], [180, 296], [192, 266], [176, 238], [142, 228]]],
      ['く', [[176, 192], [152, 164], [126, 142], [150, 122], [178, 102]]],
      ['し', [[150, 216], [147, 150], [146, 80], [152, 30], [180, 8], [216, 18], [246, 50]]],
    ],
  },
  shishi: {
    word: 'へへののしし',
    birds: [],
    parts: [
      ['へ', [[26, 214], [52, 254], [74, 286], [92, 264], [112, 232]]],
      ['へ', [[186, 232], [206, 262], [226, 288], [248, 258], [276, 214]]],
      ['の', [[104, 186], [96, 160], [82, 140], [66, 136], [54, 152], [60, 176], [88, 192], [122, 186], [138, 164], [130, 140], [104, 126]]],
      ['の', [[208, 186], [200, 160], [186, 140], [170, 136], [158, 152], [164, 176], [192, 192], [226, 186], [242, 164], [234, 140], [208, 126]]],
      ['し', [[96, 108], [94, 84], [98, 62], [116, 50], [136, 58], [148, 80]]],
      ['し', [[152, 108], [150, 84], [154, 62], [172, 50], [192, 58], [204, 80]]],
    ],
  },
};
const WMAX = 86; // 風は、ここまで
const TRIALS = Number(process.env.TRIALS ?? 6);
const TURNS = Number(process.env.TURNS ?? 11000);

function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function curve(P, m = 14) {
  const o = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    for (let k = 0; k < m; k++) {
      const t = k / m;
      o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  return [...o, P[P.length - 1]];
}
const span = (p, j) => [Math.min(...p.map((q) => q[j])), Math.max(...p.map((q) => q[j]))];

function fit(points, seed) {
  const r = rng(seed);
  const bell = () => (r() + r() + r() + r() + r() + r() - 3) / 0.7;
  const sketch = curve(points);
  const [x0, x1] = span(sketch, 0);
  const [y0, y1] = span(sketch, 1);
  const big = 226 / Math.max(x1 - x0, y1 - y0);
  const goal = spread(sketch.map(([x, y]) => [(x - x0) * big, 150 + (y - (y0 + y1) / 2) * big]), 64);
  const G = middle(goal);
  const cost = (g) => {
    const p = fly(g.w, g.h);
    const q = spread(p, 64);
    const m = middle(q);
    let c = 0;
    for (let i = 0; i < 64; i++) c += Math.hypot((q[i][0] - m.x) / m.r - (goal[i][0] - G.x) / G.r, (q[i][1] - m.y) / m.r - (goal[i][1] - G.y) / G.r);
    c /= 64;
    let rough = 0;
    for (let i = 1; i < LEVELS; i++) rough += Math.abs(g.w[i] - g.w[i - 1]);
    let jerk = 0;
    for (let i = 2; i < g.h.length; i++) jerk += Math.abs(g.h[i] - 2 * g.h[i - 1] + g.h[i - 2]);
    // 線そのものの、ふるえ
    let wob = 0;
    for (let i = 16; i < p.length - 8; i += 8) {
      let d = Math.abs(Math.atan2(p[i][1] - p[i - 8][1], p[i][0] - p[i - 8][0]) - Math.atan2(p[i + 8][1] - p[i][1], p[i + 8][0] - p[i][0]));
      if (d > Math.PI) d = 2 * Math.PI - d;
      wob += d;
    }
    let lo = 1e9, hi = -1e9, le = 1e9, ri = -1e9;
    for (const [x, y] of p) {
      if (y < lo) lo = y;
      if (y > hi) hi = y;
      if (x < le) le = x;
      if (x > ri) ri = x;
    }
    const size = Math.max(hi - lo, ri - le);
    const t = (g.h.length - 1) * BEAT;
    return c + 0.00004 * rough + 0.00004 * jerk + 0.005 * wob + 0.01 * Math.max(0, t - 7) + 0.003 * Math.max(0, 215 - size) + 0.004 * Math.max(0, size - 242) + 0.01 * Math.max(0, 14 - lo) + 0.01 * Math.max(0, hi - 288);
  };
  let best = null;
  for (let trial = 0; trial < TRIALS; trial++) {
    const n = 12 + Math.floor(r() * 9);
    const sum = Array(LEVELS).fill(0);
    const cnt = Array(LEVELS).fill(0.001);
    for (let i = 1; i < 64; i++) {
      const k = Math.max(0, Math.min(LEVELS - 1, Math.round(((goal[i][1] + goal[i - 1][1]) / 2 / BOX) * (LEVELS - 1))));
      sum[k] += (goal[i][0] - goal[i - 1][0]) / ((BEAT * n) / 64);
      cnt[k]++;
    }
    let g = { h: spread(goal, n).map((q) => q[1]), w: sum.map((v, k) => Math.max(-WMAX, Math.min(WMAX, v / cnt[k] + bell() * 15))) };
    let c = cost(g);
    for (let k = 0; k < TURNS; k++) {
      const u = 1 - k / TURNS;
      const temp = 0.07 * u * u + 0.00015;
      const size = 0.06 + 0.9 * u;
      const q = { w: g.w.slice(), h: g.h.slice() };
      const m = r();
      if (m < 0.33) {
        const i = Math.floor(r() * LEVELS);
        q.w[i] = Math.max(-WMAX, Math.min(WMAX, q.w[i] + bell() * 30 * size));
      } else if (m < 0.92) {
        const i = Math.floor(r() * q.h.length);
        const d = bell() * 30 * size;
        const wide = r() * 3.5;
        for (let j = 0; j < q.h.length; j++) q.h[j] = Math.max(6, Math.min(296, q.h[j] + d * Math.max(0, 1 - Math.abs(j - i) / (1 + wide))));
      } else if (m < 0.96 && q.h.length < 27) {
        const i = 1 + Math.floor(r() * (q.h.length - 1));
        q.h.splice(i, 0, (q.h[i] + q.h[i - 1]) / 2);
      } else if (q.h.length > 7) q.h.splice(Math.floor(r() * q.h.length), 1);
      const e = cost(q);
      if (e < c || r() < Math.exp((c - e) / temp)) {
        g = q;
        c = e;
      }
    }
    if (!best || c < best.c) best = { ...g, c };
  }
  const w = best.w.map((v) => Math.round(v));
  const h = best.h.map((v) => Math.round(v));
  const M = middle(spread(sketch));
  const m = middle(spread(fly(w, h)));
  return { part: { w, h, at: [Math.round(M.x), Math.round(M.y)], k: Math.round((M.r / m.r) * 1000) / 1000 }, c: best.c };
}

const asked = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SKETCH);
for (const one of asked) {
  const [id, some] = one.split(':');
  const old = (await import(`${FILE.href}?${id}`)).WORKS.find((o) => o.id === id);
  const s = SKETCH[id];
  const parts = s.parts.map(([c, points], i) => {
    if (some && !some.split(',').includes(String(i))) return old.parts[i];
    const { part, c: left } = fit(points, 11 + i * 7);
    console.log(id, c, 'のこり', left.toFixed(3), ((part.h.length - 1) * BEAT).toFixed(1) + '秒', part.w.join(' '));
    return { c, ...part };
  });
  // ほかの題を同時に作っていても、消さないように、書く直前に読みなおす
  const now = (await import(`${FILE.href}?${id}${process.pid}${Date.now()}`)).WORKS.filter((o) => o.id !== id);
  now.push({ id, word: s.word, birds: s.birds, parts });
  now.sort((a, b) => Object.keys(SKETCH).indexOf(a.id) - Object.keys(SKETCH).indexOf(b.id));
  const text = now.map((o) => `  {\n    id: '${o.id}',\n    word: '${o.word}',\n    birds: ${JSON.stringify(o.birds)},\n    parts: [\n${o.parts.map((p) => `      { c: '${p.c}', w: ${JSON.stringify(p.w)}, h: ${JSON.stringify(p.h)}, at: ${JSON.stringify(p.at)}, k: ${p.k} },`).join('\n')}\n    ],\n  },`).join('\n');
  writeFileSync(FILE, `/* scripts/takoage-tehon.mjs が書く。手で直さない。w: 高さごとの風、h: お手本の指の高さ（0.3秒ごと）、at・k: 絵の中の場所と大きさ */\nexport const WORKS = [\n${text}\n];\n`);
}
