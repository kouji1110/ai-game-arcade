/*
 * 体を、地面の上でうごかす計算。足し算・かけ算・わり算・平方根だけを使うので、どの端末でも同じ結果になる
 * （Math.sin などは、ブラウザによって最後の1けたがちがう）。
 * 100 で 1m。y は下向き。x は右向きが前。
 */
import { random } from './random.js';
import { STAGES, TIME, createWorld } from './stages.js';

export const FPS = 60;
export const RUN = 10; // 本番は10秒
const SUB = 5;
const H = 1 / (FPS * SUB);
const G = 1000;
const PI = 3.141592653589793;

/** 1周を1とする sin。 */
export function wave(t) {
  let x = t - Math.floor(t);
  if (x > 0.5) return -wave(x - 0.5);
  if (x > 0.25) x = 0.5 - x;
  const a = x * 2 * PI;
  const s = a * a;
  return a * (1 - (s / 6) * (1 - (s / 20) * (1 - (s / 42) * (1 - s / 72))));
}
function atan2(y, x) {
  const [ax, ay] = [Math.abs(x), Math.abs(y)];
  if (ax + ay < 1e-12) return 0;
  const big = ay > ax;
  const z = big ? ax / ay : ay / ax;
  let r = z * (0.9998660 + z * z * (-0.3302995 + z * z * (0.1801410 + z * z * (-0.0851330 + z * z * 0.0208351))));
  if (big) r = PI / 2 - r;
  if (x < 0) r = PI - r;
  return y < 0 ? -r : r;
}

/** 道。x（m ではなく、100 で 1m）→ 地面の高さ（y、下向き）。mu はすべりにくさ。 */
const steps = (x, wide, high) => {
  const n = Math.floor(x / wide);
  const t = x - n * wide;
  return n * high + Math.max(0, (t - wide + 10) / 10) * high;
};
export const COURSES = [
  { id: 'hiroba', name: '広場', mu: 1, y: () => 0 },
  { id: 'saka', name: '坂道', mu: 1.1, y: (x) => (x < 150 ? 0 : -(x - 150) * 0.24) },
  { id: 'dekoboko', name: 'でこぼこ道', mu: 1, y: (x) => (x < 130 ? 0 : -13 * (1 - wave(x / 150 + 0.25 - 130 / 150)) - 5 * (1 - wave(x / 61 + 0.25 - 130 / 61))) },
  { id: 'kaidan', name: '石段', mu: 1, y: (x) => (x < 160 ? 0 : -steps(x - 160, 120, 15)) },
  { id: 'kori', name: 'こおった池', mu: 0.16, y: () => 0 },
  // 山のてっぺんは 4.2m 先、高さ 1.08m。こえた子は、向こうの下り坂で速くなる
  { id: 'yama', name: '山ひとつ', mu: 1, y: (x) => (x < 120 ? 0 : x < 420 ? -(x - 120) * 0.36 : x < 960 ? -108 + (x - 420) * 0.2 : 0) },
];
export const courseOf = (id) => COURSES.find((c) => c.id === id) || STAGES.find((c) => c.id === id) || COURSES[0];
export const secondsOf = (course) => (course.stage ? TIME : RUN);

/**
 * 動かしかた（遺伝子）: [テンポ, 関節ごとに 大きさ・ずれ・くせ]。
 * 足のうらで感じる子は、そのうしろに、関節ごとの「先が地面についているあいだ、どれだけ曲げるか」が1つずつ続く。
 * かたむきを感じる子は、関節ごとに「かたむいた分だけ曲げる」「かたむく速さの分だけ曲げる」の2つが続く。
 * どの子かは、長さで分かる（1関節に 3・4・5）。sense は '' か 'touch' か 'tilt'。
 */
const PER = { '': 3, touch: 4, tilt: 5 };
export const geneLength = (rig, sense = '') => 1 + rig.hinges.length * PER[sense];
/** 関節ごとの「足のうら」: その関節から先（軽いほう）にある節。先がぐるりとつながっているときは、となりの節だけ。 */
const feet = new WeakMap();
export function solesOf(rig) {
  if (feet.has(rig)) return feet.get(rig);
  const near = rig.nodes.map(() => new Set());
  for (const [a, b] of rig.bones) near[a].add(b), near[b].add(a);
  for (const ids of rig.bodies) for (const a of ids) for (const b of ids) if (a !== b) near[a].add(b);
  const beyond = (from, joint) => {
    const found = [from];
    for (const i of found) for (const k of near[i]) if (k !== joint && !found.includes(k)) found.push(k);
    return found;
  };
  const weight = (ids) => ids.reduce((sum, i) => sum + rig.nodes[i].m, 0);
  const soles = rig.hinges.map(([a, j, b]) => {
    const [p, q] = [beyond(a, j), beyond(b, j)];
    return p.includes(b) ? [b] : weight(p) < weight(q) ? p : q;
  });
  feet.set(rig, soles);
  return soles;
}

export function createSim(rig, genes, course) {
  const n = rig.nodes.length;
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const px = new Float64Array(n);
  const py = new Float64Array(n);
  const vx = new Float64Array(n);
  const vy = new Float64Array(n);
  const w = new Float64Array(n);
  let mass = 0;
  const low = Math.max(...rig.nodes.map((p) => p.y));
  const mid = (Math.min(...rig.nodes.map((p) => p.x)) + Math.max(...rig.nodes.map((p) => p.x))) / 2;
  rig.nodes.forEach((p, i) => {
    x[i] = p.x - mid;
    y[i] = p.y - low - 1;
    w[i] = 1 / p.m;
    mass += p.m;
  });
  const tall = Math.max(60, low - Math.min(...rig.nodes.map((p) => p.y)));
  const bones = rig.bones.map(([a, b]) => ({ a, b, len: Math.sqrt((x[a] - x[b]) ** 2 + (y[a] - y[b]) ** 2) }));
  const bodies = rig.bodies.map((ids) => {
    let [m, cx, cy] = [0, 0, 0];
    for (const i of ids) {
      m += 1 / w[i];
      cx += x[i] / w[i];
      cy += y[i] / w[i];
    }
    cx /= m;
    cy /= m;
    return { ids, m, rx: ids.map((i) => x[i] - cx), ry: ids.map((i) => y[i] - cy), cx, cy, cos: 1, sin: 0, x0: cx + mid, y0: cy + low + 1 };
  });
  const tempo = genes[0];
  // 力は、体の重さと大きさに合わせる（大きくても小さくても、同じくらいの力持ち）
  const soft = 1 / (mass * G * tall * 1.0 * H * H);
  const muscles = rig.hinges.map(([a, j, b], i) => {
    const rest = atan2((x[a] - x[j]) * (y[b] - y[j]) - (y[a] - y[j]) * (x[b] - x[j]), (x[a] - x[j]) * (x[b] - x[j]) + (y[a] - y[j]) * (y[b] - y[j]));
    return { a, j, b, rest, amp: genes[1 + i * 3], phase: genes[2 + i * 3], bias: genes[3 + i * 3], soft: soft / (rig.grip?.[i] ?? 1) };
  });
  // 足のうらで感じる子だけ。前からいる子は、ここを通らず、計算も前のまま
  const touch = rig.hinges.length > 0 && genes.length === geneLength(rig, 'touch');
  const tilt = rig.hinges.length > 0 && genes.length === geneLength(rig, 'tilt');
  if (touch) {
    const soles = solesOf(rig);
    muscles.forEach((q, i) => Object.assign(q, { sole: soles[i], push: genes[geneLength(rig) + i], on: 0 }));
  }
  if (tilt) {
    const at = geneLength(rig);
    muscles.forEach((q, i) => Object.assign(q, { lean: genes[at + i * 2], rate: genes[at + i * 2 + 1], add: 0 }));
  }
  const x0 = Float64Array.from(x);
  const y0 = Float64Array.from(y);
  let mx0 = 0;
  let my0 = 0;
  for (let i = 0; i < n; i++) {
    mx0 += x0[i] / w[i] / mass;
    my0 += y0[i] / w[i] / mass;
  }
  /** はじめの姿とくらべて、体ぜんぶがどれだけかたむいたか。右まわりが正（ラジアン）。 */
  function lean() {
    let [cx, cy, c, s] = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      cx += x[i] / w[i] / mass;
      cy += y[i] / w[i] / mass;
    }
    for (let i = 0; i < n; i++) {
      const [ax, ay, bx, by] = [x0[i] - mx0, y0[i] - my0, x[i] - cx, y[i] - cy];
      c += (ax * bx + ay * by) / w[i];
      s += (ax * by - ay * bx) / w[i];
    }
    return atan2(s, c);
  }
  let was = 0;
  /** いま、何かを感じて、はっきり動きを変えている関節の節。画面で光らせる。 */
  const felt = () => {
    if (tilt) return muscles.filter((q) => Math.abs(q.add) > 0.12).map((q) => q.j);
    return touch ? muscles.filter((q) => q.on > 0.3 && Math.abs(q.push) > 0.1).map((q) => q.j) : [];
  };
  /** 横から、ぽんとつく。上のほうほど強く。speed は、重さに関係なく、つかれたあとの速さ（100 で毎秒1m）。 */
  function shove(speed) {
    let [top, base] = [Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      top = Math.min(top, y[i]);
      base = Math.max(base, y[i]);
    }
    for (let i = 0; i < n; i++) vx[i] += speed * (0.3 + (0.7 * (base - y[i])) / Math.max(1, base - top));
  }
  const world = course.stage ? createWorld(course, mass) : null;
  const floaty = new Uint8Array(n);
  for (const ids of rig.bodies) for (const i of ids) floaty[i] = 1;
  const sim = { world, state: '', far: 0, x, y, bodies, t: 0, frame: 0, mid, low: low + 1, step, center, felt, lean, shove, touching: new Uint8Array(n) };

  /** 風と水。 */
  function push(i) {
    if (course.wind) vx[i] -= course.wind * H * Math.max(0, -y[i] / 100);
    const { water } = course;
    if (!water || y[i] < water.y || x[i] < water.x0 || x[i] > water.x1) return;
    // かたい体は浮き、線はゆっくり沈む
    vy[i] -= G * H * (floaty[i] ? 1.7 : 0.75) * Math.min(1, (y[i] - water.y) / 24);
    vx[i] *= 0.9975;
    vy[i] *= 0.9925;
  }
  /** 水をかく: 線は、横向きに動くときだけ、水に強くあたる。 */
  function paddle() {
    const { water } = course;
    for (const s of bones) {
      const mx = (x[s.a] + x[s.b]) / 2;
      if ((y[s.a] + y[s.b]) / 2 < water.y || mx < water.x0 || mx > water.x1) continue;
      const nx = -(y[s.b] - y[s.a]) / s.len;
      const ny = (x[s.b] - x[s.a]) / s.len;
      const v = ((vx[s.a] + vx[s.b]) * nx + (vy[s.a] + vy[s.b]) * ny) / 2;
      const k = v * 0.03;
      vx[s.a] -= k * nx;
      vy[s.a] -= k * ny;
      vx[s.b] -= k * nx;
      vy[s.b] -= k * ny;
    }
  }
  /** ステージの地面・壁・天井。前の場所が外なら、壁は横に止める。 */
  function collide(i) {
    if (y[i] < world.top(x[i])) {
      if (py[i] < world.top(px[i]) - 2 || world.top(px[i]) === -Infinity) x[i] = px[i];
      if (y[i] < world.top(x[i])) y[i] = world.top(x[i]);
    }
    let floor = world.y(x[i]);
    if (y[i] - floor > 12 && py[i] <= world.y(px[i]) + 3) {
      x[i] = px[i];
      floor = world.y(x[i]);
    }
    let deep = y[i] - floor;
    if (deep <= 0) return;
    const rise = world.y(x[i] + 1) - world.y(x[i] - 1);
    const slope = Math.abs(rise) > 6 ? 0 : rise / 2;
    const len = Math.sqrt(1 + slope * slope);
    deep /= len;
    x[i] += (slope / len) * deep;
    y[i] -= deep / len;
    const [tx, ty] = [1 / len, slope / len];
    const slide = (x[i] - px[i]) * tx + (y[i] - py[i]) * ty;
    const grip = course.mu * (deep + 0.004);
    const back = slide > grip ? grip : slide < -grip ? -grip : slide;
    x[i] -= tx * back;
    y[i] -= ty * back;
    sim.touching[i] = 1;
    world.touch(x[i]);
  }
  /** 鈴までの近さ。線のとちゅうでも、さわれる。 */
  function reach() {
    const { bell } = course;
    let min = Infinity;
    const near = (px0, py0) => (min = Math.min(min, (px0 - bell.x) * (px0 - bell.x) + (py0 - bell.y) * (py0 - bell.y)));
    for (let i = 0; i < n; i++) near(x[i], y[i]);
    for (const s of bones) {
      const [dx, dy] = [x[s.b] - x[s.a], y[s.b] - y[s.a]];
      const u = Math.max(0, Math.min(1, ((bell.x - x[s.a]) * dx + (bell.y - y[s.a]) * dy) / (dx * dx + dy * dy + 1e-6)));
      near(x[s.a] + dx * u, y[s.a] + dy * u);
    }
    return Math.sqrt(min);
  }
  /** 着いたか、落ちたか。far は、ゴールへの近さ（0〜1）のいちばん良かったもの。 */
  function judge() {
    if (sim.state) return;
    if (course.bell) {
      const d = reach();
      sim.near0 ??= Math.max(60, d);
      sim.far = Math.max(sim.far, Math.min(1, 1 - (d - course.bell.r) / sim.near0));
      if (d <= course.bell.r) sim.state = 'clear';
    } else {
      const c = center();
      sim.far = Math.max(sim.far, Math.min(1, c / course.goal));
      if (c >= course.goal) sim.state = 'clear';
      else {
        let cy = 0;
        for (let i = 0; i < n; i++) cy += y[i] / w[i];
        if (cy / mass > 230) sim.state = 'fell';
      }
    }
    if (sim.state) sim.at = sim.t;
  }

  function sub(ease) {
    if (course.water) paddle();
    for (let i = 0; i < n; i++) {
      px[i] = x[i];
      py[i] = y[i];
      vy[i] += G * H;
      if (world) push(i);
      x[i] += vx[i] * H;
      y[i] += vy[i] * H;
    }
    for (const q of muscles) {
      const target = tilt
        ? q.rest + ease * (q.bias + q.add + q.amp * wave(sim.t * tempo + q.phase))
        : touch
        ? q.rest + ease * (q.bias + q.push * q.on + q.amp * wave(sim.t * tempo + q.phase))
        : q.rest + ease * (q.bias + q.amp * wave(sim.t * tempo + q.phase));
      const ax = x[q.a] - x[q.j];
      const ay = y[q.a] - y[q.j];
      const bx = x[q.b] - x[q.j];
      const by = y[q.b] - y[q.j];
      const la = ax * ax + ay * ay + 1;
      const lb = bx * bx + by * by + 1;
      let err = atan2(ax * by - ay * bx, ax * bx + ay * by) - target;
      while (err > PI) err -= 2 * PI;
      while (err < -PI) err += 2 * PI;
      err = err > 0.5 ? 0.5 : err < -0.5 ? -0.5 : err;
      const gax = ay / la;
      const gay = -ax / la;
      const gbx = -by / lb;
      const gby = bx / lb;
      const gjx = -gax - gbx;
      const gjy = -gay - gby;
      const k = -err / (w[q.a] * (gax * gax + gay * gay) + w[q.b] * (gbx * gbx + gby * gby) + w[q.j] * (gjx * gjx + gjy * gjy) + q.soft);
      x[q.a] += w[q.a] * gax * k;
      y[q.a] += w[q.a] * gay * k;
      x[q.b] += w[q.b] * gbx * k;
      y[q.b] += w[q.b] * gby * k;
      x[q.j] += w[q.j] * gjx * k;
      y[q.j] += w[q.j] * gjy * k;
    }
    for (let pass = 0; pass < 3; pass++) {
      for (const s of bones) {
        const dx = x[s.b] - x[s.a];
        const dy = y[s.b] - y[s.a];
        const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
        const k = (d - s.len) / d / (w[s.a] + w[s.b]);
        x[s.a] += dx * k * w[s.a];
        y[s.a] += dy * k * w[s.a];
        x[s.b] -= dx * k * w[s.b];
        y[s.b] -= dy * k * w[s.b];
      }
      for (const b of bodies) {
        let [cx, cy, c, s] = [0, 0, 0, 0];
        for (const i of b.ids) {
          cx += x[i] / w[i];
          cy += y[i] / w[i];
        }
        cx /= b.m;
        cy /= b.m;
        for (let k = 0; k < b.ids.length; k++) {
          const i = b.ids[k];
          const [dx, dy] = [(x[i] - cx) / w[i], (y[i] - cy) / w[i]];
          c += dx * b.rx[k] + dy * b.ry[k];
          s += dy * b.rx[k] - dx * b.ry[k];
        }
        const len = Math.sqrt(c * c + s * s) || 1;
        b.cos = c / len;
        b.sin = s / len;
        b.cx = cx;
        b.cy = cy;
        for (let k = 0; k < b.ids.length; k++) {
          const i = b.ids[k];
          x[i] = cx + b.rx[k] * b.cos - b.ry[k] * b.sin;
          y[i] = cy + b.rx[k] * b.sin + b.ry[k] * b.cos;
        }
      }
    }
    if (world) for (let i = 0; i < n; i++) collide(i);
    else for (let i = 0; i < n; i++) {
      const ground = course.y(x[i]);
      let deep = y[i] - ground;
      if (deep > 0) {
        // 坂の向きを見て、垂直に押しもどす。すべりにくさの分だけ、横の動きを止める
        const slope = (course.y(x[i] + 1) - course.y(x[i] - 1)) / 2;
        const len = Math.sqrt(1 + slope * slope);
        deep /= len;
        x[i] += (slope / len) * deep;
        y[i] -= deep / len;
        const [tx, ty] = [1 / len, slope / len];
        const slide = (x[i] - px[i]) * tx + (y[i] - py[i]) * ty;
        const grip = course.mu * (deep + 0.004);
        const back = slide > grip ? grip : slide < -grip ? -grip : slide;
        x[i] -= tx * back;
        y[i] -= ty * back;
        sim.touching[i] = 1;
      }
    }
    for (let i = 0; i < n; i++) {
      vx[i] = ((x[i] - px[i]) / H) * 0.9992;
      vy[i] = ((y[i] - py[i]) / H) * 0.9992;
    }
    sim.t += H;
  }
  /** 直前のコマで、足のうらが地面についていたか。on は 0〜1 で、少しおくれて変わる。 */
  function feel() {
    for (const q of muscles) {
      let hit = 0;
      for (const i of q.sole) if (sim.touching[i]) hit = 1;
      q.on += (hit - q.on) * 0.4;
    }
  }
  /** 直前のコマの、かたむきと、かたむく速さ。曲げる大きさは 0.9 まで。 */
  function balance() {
    const now = lean();
    let turn = now - was;
    if (turn > PI) turn -= 2 * PI;
    if (turn < -PI) turn += 2 * PI;
    was = now;
    for (const q of muscles) {
      const v = q.lean * now + q.rate * turn * 12;
      q.add = v > 0.9 ? 0.9 : v < -0.9 ? -0.9 : v;
    }
  }
  function step() {
    if (touch) feel();
    if (tilt) balance();
    if (course.shoves) for (const [at, speed] of course.shoves) if (sim.frame === at) shove(speed);
    sim.touching.fill(0);
    const ease = Math.min(1, sim.t * 2);
    for (let i = 0; i < SUB; i++) sub(ease);
    sim.frame++;
    if (world) {
      world.tick(SUB * H);
      judge();
    }
  }
  function center() {
    let c = 0;
    for (let i = 0; i < n; i++) c += x[i] / w[i];
    return c / mass;
  }
  // 頭: 目のついた体のまん中。なければ、はじめにいちばん高かった節
  const crown = rig.nodes.reduce((best, p, i) => (p.y < rig.nodes[best].y ? i : best), 0);
  const skull = rig.eye && rig.eye.group !== undefined ? bodies[rig.eye.group] : null;
  const headY = () => (skull ? course.y(skull.cx) - skull.cy : course.y(x[crown]) - y[crown]);
  const headTop = Math.max(20, headY());
  sim.headUp = () => Math.max(0, Math.min(1.15, headY() / headTop));
  /** 立っているか: 頭が高く、体がさかさまではない。 */
  sim.standing = () => Math.abs(lean()) < 1.7 && sim.headUp() > STANDING;
  /** 地面から、いちばん低い所までのすきま。 */
  sim.gap = () => {
    let g = Infinity;
    for (let i = 0; i < n; i++) g = Math.min(g, course.y(x[i]) - y[i]);
    return Math.max(0, g);
  };
  sim.start = center();
  sim.distance = () => center() - sim.start;
  return sim;
}

/** 10秒歩かせて、ようすをはかる。m 進んだ長さ、up 頭の高さ（はじめを1とする平均）、air いちばん高くとんだ高さ（m）。 */
export function run(rig, genes, course, seconds = secondsOf(course)) {
  const sim = createSim(rig, genes, course);
  let up = 0;
  let air = 0;
  let kept = 0; // つかれて1秒半たっても、頭が下がっていなかった回数
  const frames = seconds * FPS;
  for (let i = 0; i < frames; i++) {
    sim.step();
    if (course.shoves?.some(([at]) => at + AFTER === i) && sim.standing()) kept++;
    if (i % 3) continue;
    up += sim.headUp();
    if (i > 20) air = Math.max(air, sim.gap());
    if (sim.state) break;
  }
  const m = sim.distance() / 100;
  if (!Number.isFinite(m) || Math.abs(m) > 200) return { m: 0, up: 0, air: 0, bad: true };
  if (course.stage) return { m, up: up / (sim.frame / 3), air: air / 100, near: sim.far, state: sim.state, time: sim.at ?? seconds, x: Math.round(sim.center()) };
  return { m, up: up / (frames / 3), air: air / 100, ...(course.shoves ? { kept } : {}) };
}

/** つついてから、立っているかを見るまでのコマ数と、立っていると言える頭の高さ（はじめを1として）。 */
export const AFTER = 85;
const STANDING = 0.62;
/** つつく練習の試験は、いつも同じ4組20回。運のよかった子を選ばないように。 */
const EXAMS = [9001, 9002, 9003, 9004];
/**
 * 覚えた動きをはかる。つつく練習の子だけ、20回つついて平均をとる。
 * @returns {any}
 */
export function measure(rig, genes, course, praise) {
  if (!praise.shoves) return run(rig, genes, course);
  const all = EXAMS.map((k) => run(rig, genes, { ...course, shoves: shovesOf(k) }));
  const sum = (key) => all.reduce((n, r) => n + (r[key] || 0), 0);
  return { m: sum('m') / 4, up: sum('up') / 4, air: Math.max(...all.map((r) => r.air)), kept: sum('kept'), ...(all.some((r) => r.bad) && { bad: true }) };
}
/** 遊ぶ人がつつく強さ。もちこたえるたびに、強くなる。 */
export const pokeSpeed = (count) => 220 * (1 + count * 0.18);
/** 10秒に5回、左右どちらかから、だんだん強くつつく（遊ぶ人の1回めから9回めくらいの強さ）。seed がちがえば、いつ・どちらから・どれだけ強くが変わる。 */
export function shovesOf(seed) {
  const rnd = random(seed * 6007 + 11);
  return Array.from({ length: 5 }, (_, i) => [70 + i * 98 + Math.floor(rnd() * 20), Math.round((rnd() < 0.5 ? -1 : 1) * pokeSpeed(i * 2) * (0.85 + rnd() * 0.3))]);
}

/** ほめかた。何をほめるかで、覚えることが変わる。and と part は、2つまとめてほめるときの言いかたと、できぐあい（1 くらいで、よくできた）。 */
export const PRAISES = [
  { id: 'far', name: '遠くまで行ったら', and: '遠くまで行って', short: '遠くへ', of: (r) => r.m, show: (r) => r.m, unit: '10秒で', part: (r) => r.m / 4 },
  { id: 'stand', name: '立って歩いたら', and: '立って歩いて', short: '立って', of: (r) => r.up * r.up * Math.max(0, r.m) + r.up * 2, show: (r) => r.m, unit: '10秒で', part: (r) => r.up * r.up * (0.4 + Math.abs(r.m) / 6) },
  { id: 'jump', name: '高くとんだら', and: '高くとんで', short: '高く', of: (r) => r.air, show: (r) => r.air, unit: '高さ', part: (r) => r.air },
  { id: 'back', name: 'うしろへ行ったら', and: 'うしろへ行って', short: 'うしろ', of: (r) => -r.m, show: (r) => -r.m, unit: 'うしろへ', part: (r) => -r.m / 4 },
];
/** つつかれても、ころばなかったら。毎回ちがう所から5回つつくので、うごきを丸ごと覚えても通じない。 */
export const STEADY = { id: 'steady', name: 'つついても、ころばなかったら', short: 'ころばない', shoves: true, of: (r) => r.kept + r.up + Math.max(0, Math.min(5, r.m)) * 0.05, show: (r) => r.kept, unit: '20回つついて' };
/**
 * 2つまとめてほめる。できぐあいをかけ算するので、片方だけ上手な子より、両方できる子が残る。
 * どちらも 0 の子にも差がつくように、少しだけ下駄をはかせる。
 */
function both(a, b) {
  const main = a.id === 'far' || b.id === 'jump' ? a : b; // 数字に出すのは、進んだ長さ
  return { id: `${a.id}+${b.id}`, name: `${a.and}、${b.name}`, short: `${a.short}＋${b.short}`, two: [a, b], show: main.show, unit: main.unit, of: (r) => 10 * (0.1 + Math.max(0, a.part(r))) * (0.1 + Math.max(0, b.part(r))) };
}
/** 前とうしろは、いっしょにはほめられない。 */
export const canMix = (a, b) => a !== b && ![a.id, b.id].every((id) => id === 'far' || id === 'back');
const MIXES = PRAISES.flatMap((a, i) => PRAISES.slice(i + 1).filter((b) => canMix(a, b)).map((b) => both(a, b)));
/** ステージでは、ゴールへ近づいた分だけほめる。着いたら大きくほめ、早いほど、もっと。 */
export const GOAL = { id: 'goal', name: 'ゴールに近づいたら', short: 'ゴールへ', of: (r) => r.near * 10 + (r.state === 'clear' ? 5 + (TIME - r.time) / 2 : 0), show: (r) => r.near * 100, unit: 'ゴールまで' };
/** @type {(id: string) => any} */
export const praiseOf = (id) => (id === 'goal' ? GOAL : id === 'steady' ? STEADY : [...PRAISES, ...MIXES].find((p) => p.id === id) || PRAISES[0]);
