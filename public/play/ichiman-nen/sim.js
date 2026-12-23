/*
 * 体を、島の上でうごかす計算。100 で 1m。y は下向き。x は右向き。
 * 動かしかた（gait）は [テンポ, 関節ごとに 大きさ・ずれ・くせ・感じかた]。
 * 「感じかた」は、体がかたむいた分だけ関節を曲げる反射。立て直す子も、わざところがる子も、ここから出てくる。
 */
export const FPS = 60;
const SUB = 4;
const H = 1 / (FPS * SUB);
const G = 1000;
const PI = Math.PI;
export const PER = 4; // 関節1つに、数字4つ
export const gaitLength = (rig) => 1 + rig.hinges.length * PER;

/**
 * place: { y(x), top?(x), water?: 水面の高さ, wind?: 下から吹く風の速さ, lift?: はじめの高さ, mu }。high は、いまの高さを引きつぐとき。
 *dir が -1 なら、道を左右さかさに歩く（体はいつも右向きで計算する）。
 * @returns {any}
 */
export function createSim(rig, gait, place, { at = 0, dir = 1, warm = 0, high } = {}) {
  const n = rig.nodes.length;
  const make = () => new Float64Array(n);
  const [x, y, px, py, vx, vy, w] = [make(), make(), make(), make(), make(), make(), make()];
  const Y = (q) => place.y(at + dir * q);
  const TOP = place.top ? (q) => place.top(at + dir * q) : null;
  /** 上へ行くほど、風は弱まる（飛びすぎて、いなくならないように）。 */
  const gust = (h) => place.wind * Math.max(0, Math.min(1, 1 + (h + 130) / 480));
  let mass = 0;
  const xs = rig.nodes.map((p) => p.x);
  const ys = rig.nodes.map((p) => p.y);
  const low = Math.max(...ys);
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  let base = Infinity;
  rig.nodes.forEach((p, i) => {
    x[i] = p.x - mid;
    w[i] = 1 / p.m;
    mass += p.m;
    base = Math.min(base, Y(x[i]) - (p.y - low));
  });
  if (place.water !== undefined) base = Math.min(base, place.water + (low - Math.min(...ys)) * 0.75);
  if (place.lift !== undefined) base = Math.min(base, place.lift);
  if (high !== undefined) base = Math.min(base, high + (low - Math.min(...ys)) / 2);
  rig.nodes.forEach((p, i) => (y[i] = p.y - low + base - 1));
  const tall = Math.max(60, low - Math.min(...ys));
  const bones = rig.bones.map(([a, b]) => ({ a, b, len: Math.hypot(x[a] - x[b], y[a] - y[b]) || 1 }));
  const floaty = new Uint8Array(n);
  const bodies = rig.bodies.map((ids) => {
    let [m, cx, cy] = [0, 0, 0];
    for (const i of ids) {
      floaty[i] = 1;
      m += 1 / w[i];
      cx += x[i] / w[i];
      cy += y[i] / w[i];
    }
    cx /= m;
    cy /= m;
    return { ids, m, rx: ids.map((i) => x[i] - cx), ry: ids.map((i) => y[i] - cy), cx, cy, cos: 1, sin: 0, x0: cx + mid, y0: cy + low + 1 - base };
  });
  const tempo = gait[0];
  const soft = 1 / (mass * G * tall * H * H);
  const muscles = rig.hinges.map(([a, j, b], i) => {
    const rest = Math.atan2((x[a] - x[j]) * (y[b] - y[j]) - (y[a] - y[j]) * (x[b] - x[j]), (x[a] - x[j]) * (x[b] - x[j]) + (y[a] - y[j]) * (y[b] - y[j]));
    const k = 1 + i * PER;
    return { a, j, b, rest, amp: gait[k], phase: gait[k + 1] * 2 * PI, bias: gait[k + 2], feel: gait[k + 3], soft: soft / (rig.grip?.[i] ?? 1) };
  });
  // かたむき: いちばん重い体の向き。体のない子は、いちばん長い骨の向き
  const trunk = bodies.length ? bodies.reduce((p, q) => (q.m > p.m ? q : p)) : null;
  const spine = bones.length ? bones.reduce((p, q) => (q.len > p.len ? q : p)) : null;
  const spine0 = spine ? Math.atan2(y[spine.b] - y[spine.a], x[spine.b] - x[spine.a]) : 0;
  const lean = () => {
    if (trunk) return trunk.sin;
    return spine ? Math.sin(Math.atan2(y[spine.b] - y[spine.a], x[spine.b] - x[spine.a]) - spine0) : 0;
  };
  const sim = { x, y, bodies, mid, low: low + 1 - base, at, dir, t: 0, frame: 0, step, center, height, touching: new Uint8Array(n), mass };

  function sub(ease) {
    const tilt = lean();
    if (place.water !== undefined) for (const s of bones) {
      if ((y[s.a] + y[s.b]) / 2 < place.water) continue;
      const nx = -(y[s.b] - y[s.a]) / s.len;
      const ny = (x[s.b] - x[s.a]) / s.len;
      const k = (((vx[s.a] + vx[s.b]) * nx + (vy[s.a] + vy[s.b]) * ny) / 2) * 0.045;
      vx[s.a] -= k * nx;
      vy[s.a] -= k * ny;
      vx[s.b] -= k * nx;
      vy[s.b] -= k * ny;
    }
    // 風: 線は、つばさ。風を横から受けた分だけ押される（まるい体は、重いだけ）
    if (place.wind) for (const s of bones) {
      const nx = -(y[s.b] - y[s.a]) / s.len;
      const ny = (x[s.b] - x[s.a]) / s.len;
      const u = ((vx[s.a] + vx[s.b]) / 2) * nx + ((vy[s.a] + vy[s.b]) / 2 + gust((y[s.a] + y[s.b]) / 2)) * ny;
      const push = Math.min(0.2, Math.abs(u) * s.len * 2.6e-7 * (w[s.a] + w[s.b])) * u;
      vx[s.a] -= push * nx;
      vy[s.a] -= push * ny;
      vx[s.b] -= push * nx;
      vy[s.b] -= push * ny;
    }
    for (let i = 0; i < n; i++) {
      px[i] = x[i];
      py[i] = y[i];
      vy[i] += G * H;
      if (place.water !== undefined && y[i] > place.water) {
        // まるい体は浮き、線はゆっくり沈む
        vy[i] -= G * H * (floaty[i] ? 1.25 : 0.86) * Math.min(1, (y[i] - place.water) / 24);
        vx[i] *= 0.997;
        vy[i] *= 0.99;
      }
      x[i] += vx[i] * H;
      y[i] += vy[i] * H;
    }
    for (const q of muscles) {
      const target = q.rest + ease * (q.bias + q.feel * tilt + q.amp * Math.sin(sim.t * tempo * 2 * PI + q.phase));
      const ax = x[q.a] - x[q.j];
      const ay = y[q.a] - y[q.j];
      const bx = x[q.b] - x[q.j];
      const by = y[q.b] - y[q.j];
      const la = ax * ax + ay * ay + 1;
      const lb = bx * bx + by * by + 1;
      let err = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) - target;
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
    for (let i = 0; i < n; i++) {
      if (TOP) {
        const roof = TOP(x[i]);
        if (y[i] < roof) {
          // 入口の上の岩には、横からは入れない
          if (py[i] < TOP(px[i]) - 2 || TOP(px[i]) === -Infinity) x[i] = px[i];
          y[i] = Math.max(y[i], TOP(x[i]));
        }
      }
      let ground = Y(x[i]);
      // 高い段の横からぶつかったら、のぼらずに止まる
      if (y[i] - ground > 12 && py[i] <= Y(px[i]) + 3) {
        x[i] = px[i];
        ground = Y(x[i]);
      }
      let deep = y[i] - ground;
      if (deep <= 0) continue;
      const rise = Y(x[i] + 1) - Y(x[i] - 1);
      const slope = Math.abs(rise) > 6 ? 0 : rise / 2;
      const len = Math.sqrt(1 + slope * slope);
      deep /= len;
      x[i] += (slope / len) * deep;
      y[i] -= deep / len;
      const [tx, ty] = [1 / len, slope / len];
      const slide = (x[i] - px[i]) * tx + (y[i] - py[i]) * ty;
      const grip = (place.mu ?? 1) * (deep + 0.005);
      const back = slide > grip ? grip : slide < -grip ? -grip : slide;
      x[i] -= tx * back;
      y[i] -= ty * back;
      sim.touching[i] = 1;
    }
    for (let i = 0; i < n; i++) {
      vx[i] = ((x[i] - px[i]) / H) * 0.999;
      vy[i] = ((y[i] - py[i]) / H) * 0.999;
    }
    sim.t += H;
  }
  function step() {
    sim.touching.fill(0);
    const ease = Math.min(1, sim.t * 2);
    for (let i = 0; i < SUB; i++) sub(ease);
    sim.frame++;
  }
  function center() {
    let c = 0;
    for (let i = 0; i < n; i++) c += x[i] / w[i];
    return c / mass;
  }
  /** いちばん高い所の、足もとの地面からの高さ。 */
  function height() {
    let h = 0;
    for (let i = 0; i < n; i++) h = Math.max(h, Y(x[i]) - y[i]);
    return h;
  }
  /** いちばん低い所と、地面のあいだ。 */
  sim.gap = () => {
    let g = Infinity;
    for (let i = 0; i < n; i++) g = Math.min(g, Y(x[i]) - y[i]);
    return Math.max(0, g);
  };
  sim.middle = () => {
    let c = 0;
    for (let i = 0; i < n; i++) c += y[i] / w[i];
    return c / mass;
  };
  sim.t = warm;
  sim.start = center();
  sim.distance = () => center() - sim.start;
  /** 島の上での場所。 */
  sim.where = () => at + dir * center();
  sim.ok = () => Number.isFinite(x[0]) && Math.abs(x[0]) < 1e5;
  return sim;
}

/** ためしに歩かせて、1秒に何 m 進むか、頭がどこまで届くかをはかる。 */
export function trial(rig, gait, place, seconds = 4, at = 0) {
  const sim = createSim(rig, gait, place, { at });
  let reach = 0;
  let loft = 0;
  const frames = seconds * FPS;
  for (let i = 0; i < frames; i++) {
    sim.step();
    if (i % 6) continue;
    reach += sim.height();
    if (place.wind) loft += Math.min(1, sim.gap() / 200);
  }
  if (!sim.ok()) return { v: 0, reach: 0, loft: 0, bad: true };
  return { v: Math.max(0, sim.distance() / 100 / seconds), reach: reach / (frames / 6), loft: loft / (frames / 6) };
}
