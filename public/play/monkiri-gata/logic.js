/*
 * 紋切り型: 折った紙と、はさみ。画面のことは、ここには何もない。
 * 丸い紙（半径1）を n 回ぶんのくり返しに折ると、角度 π/n の扇になる。扇の両わきは、どちらも紙の「わ」。
 * 扇は、こまかい目のマスク（1 = 紙がある）で持つ。切ると、線で分かれた切れはしに番号がつき、いらないほうを捨てる。
 */
export const RES = 480;
/** ここから、できあがり */
export const PASS = 70;
const PAD = 8;

/**
 * たたんだ紙。angle は扇の角度。θ は 0 から angle、右から下まわり。
 * off = { d, at } は、折り目の先が、紙のまん中でないとき: まん中から d（紙の半径 = 1）だけ、at の向き（開いた絵の上から時計まわり）。
 * そのときも扇の座標は半径1に収める（紙の半径は s = 1 / (1 + d)）。
 */
export function fold(n, off) {
  const angle = Math.PI / n;
  const ox = n === 1 ? RES + PAD : PAD;
  const w = ox + RES + PAD;
  const h = Math.ceil((n === 2 || n === 1 ? 1 : Math.sin(angle)) * RES) + PAD * 2;
  const p = { n, angle, w, h, ox, oy: PAD, m: new Uint8Array(w * h) };
  if (off) Object.assign(p, { off, s: 1 / (1 + off.d) });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inWedge(p, (x - ox) / RES, (y - PAD) / RES, 4 / RES)) p.m[y * w + x] = 1;
  return p;
}
/** 扇の中か。e だけ、折り目の外まで広げて見る（折り目の上で、紙が切れて見えないように） */
function inWedge(p, x, y, e = 0) {
  if (p.off) {
    const r = outer(p, Math.max(0, Math.min(p.angle, Math.atan2(y, x))));
    if (x * x + y * y > r * r) return false;
  } else if (x * x + y * y > 1) return false;
  if (y < -e) return false;
  if (p.n === 1) return true;
  return x * Math.sin(p.angle) - y * Math.cos(p.angle) >= -e;
}
/*
 * 折り目の先がずれた紙。開くと、まわりの 0 〜 2n−1 番めの扇。たたむと同じ所に重なるが、紙のふちまでの遠さは、1枚ずつちがう。
 * はさみは全部の紙を同じ線で切るので、マスクは「いちばん出ている紙」の形で1つ持てば足りる。
 */
/** k 番めの扇の、扇の角度 θ の向きの、ふちまでの遠さ（扇の座標） */
export function edge(p, k, theta) {
  if (!p.off) return 1;
  const phi = k % 2 ? (k + 1) * p.angle - theta : k * p.angle + theta;
  const a = phi - p.off.at;
  return p.s * (Math.sqrt(1 - (p.off.d * Math.sin(a)) ** 2) - p.off.d * Math.cos(a));
}
/** いちばん出ている紙のふち */
export function outer(p, theta) {
  let r = 0;
  for (let k = 0; k < 2 * p.n; k++) r = Math.max(r, edge(p, k, theta));
  return r;
}
/** 開いた絵（紙の半径 = 1、まん中が原点）の上の、折り目の先 */
export const apex = (p) => (p.off ? [p.off.d * Math.sin(p.off.at), -p.off.d * Math.cos(p.off.at)] : [0, 0]);
/** 開いた紙の上の1点が、たたんだ紙のどこか: 扇の座標と、裏返っているか */
export function folded(p, u, v, turn = 0) {
  const [ax, ay] = apex(p);
  const [x, y] = [u - ax, v - ay];
  const two = p.angle * 2;
  // 上が θ=0
  let q = (Math.atan2(y, x) + Math.PI / 2 - turn) % two;
  if (q < 0) q += two;
  const back = q > p.angle;
  if (back) q = two - q;
  return { r: Math.hypot(x, y) * (p.s ?? 1), q, back };
}
export const copy = (p) => ({ ...p, m: p.m.slice() });
/** (r, t): まん中からの遠さと、扇のどのへんか（0 と 1 が折り目） */
export const polar = (n, r, t) => [r * Math.cos((t * Math.PI) / n), r * Math.sin((t * Math.PI) / n)];
const at = (p, x, y) => {
  const i = Math.round(x * RES) + p.ox;
  const j = Math.round(y * RES) + p.oy;
  return i >= 0 && j >= 0 && i < p.w && j < p.h ? j * p.w + i : -1;
};
export const hasPaper = (p, x, y) => {
  const i = at(p, x, y);
  return i >= 0 && p.m[i] === 1;
};
export function area(m) {
  let s = 0;
  for (let i = 0; i < m.length; i++) s += m[i];
  return s;
}

/* ---- 手の線を、はさみの線に ---- */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengths = (q) => {
  const s = [0];
  for (let i = 1; i < q.length; i++) s.push(s[i - 1] + dist(q[i - 1], q[i]));
  return s;
};
/** 同じ間かくの点に */
function even(q, step) {
  const s = lengths(q);
  const all = s[s.length - 1];
  const k = Math.max(2, Math.round(all / step));
  const out = [];
  for (let i = 0, j = 0; i <= k; i++) {
    const d = (all * i) / k;
    while (j < q.length - 2 && s[j + 1] < d) j++;
    const f = s[j + 1] > s[j] ? (d - s[j]) / (s[j + 1] - s[j]) : 0;
    out.push([q[j][0] + (q[j + 1][0] - q[j][0]) * f, q[j][1] + (q[j + 1][1] - q[j][1]) * f]);
  }
  return out;
}
const curve = (a, b, c, u) => [0, 1].map((k) => (1 - u) * (1 - u) * a[k] + 2 * u * (1 - u) * b[k] + u * u * c[k]);
/** 角から角まで: まっすぐか、1つの曲がりで足りればそれで。足りなければ、ふるえだけならして、そのまま */
function trace(q, tol, out) {
  const a = q[0];
  const z = q[q.length - 1];
  const long = dist(a, z);
  let far = 0;
  for (const p of q) far = Math.max(far, Math.abs((z[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (z[1] - a[1])) / (long || 1));
  if (q.length < 4 || (long > 0 && far < Math.max(tol * 0.8, long * 0.028))) return void out.push(z);
  const s = lengths(q);
  const all = s[s.length - 1];
  // 引っぱる点を最小二乗で
  const num = [0, 0];
  let den = 0;
  q.forEach((p, i) => {
    const u = s[i] / all;
    const k = 2 * u * (1 - u);
    den += k * k;
    for (const j of [0, 1]) num[j] += k * (p[j] - (1 - u) * (1 - u) * a[j] - u * u * z[j]);
  });
  const b = [num[0] / den, num[1] / den];
  if (q.every((p, i) => dist(p, curve(a, b, z, s[i] / all)) < tol * 1.2)) {
    const k = Math.max(4, Math.ceil(all / 0.02));
    for (let i = 1; i <= k; i++) out.push(curve(a, b, z, i / k));
    return;
  }
  let r = q;
  for (let n = 0; n < 3; n++) {
    r = r.map((p, i) => {
      const w = Math.min(3, i, r.length - 1 - i);
      const t = [0, 0];
      for (let j = i - w; j <= i + w; j++) (t[0] += r[j][0]), (t[1] += r[j][1]);
      return [t[0] / (2 * w + 1), t[1] / (2 * w + 1)];
    });
  }
  out.push(...r.slice(1));
}
/** 指の線 → すっきりした線。角は角のまま、ふるえは消える */
export function tidy(raw, tol = 0.014) {
  if (raw.length < 2) return raw;
  const q = even(raw, 0.012);
  if (q.length < 5) return [q[0], q[q.length - 1]];
  const turn = q.map((p, i) => {
    const a = q[Math.max(0, i - 4)];
    const b = q[Math.min(q.length - 1, i + 4)];
    if (i < 4 || i > q.length - 5) return 0;
    let d = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]);
    d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    return d;
  });
  const cuts = [0];
  for (let i = 4; i < q.length - 4; i++) if (turn[i] > 0.85 && turn[i] === Math.max(...turn.slice(Math.max(0, i - 5), i + 6)) && i - cuts[cuts.length - 1] > 4) cuts.push(i);
  cuts.push(q.length - 1);
  const out = [q[0]];
  for (let i = 1; i < cuts.length; i++) trace(q.slice(cuts[i - 1], cuts[i] + 1), tol, out);
  return out;
}
/** はしが紙の中で止まっていても、ふちのすぐそばなら、ふちまで切る。外から入った線も、すこし先まで */
export function reach(p, q, near = 0.09) {
  const grow = (a, b) => {
    const d = dist(a, b) || 1;
    const v = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    if (!hasPaper(p, b[0], b[1])) return [b[0] + v[0] * 0.02, b[1] + v[1] * 0.02];
    for (let s = 0; s <= near; s += 1 / RES) if (!hasPaper(p, b[0] + v[0] * s, b[1] + v[1] * s)) return [b[0] + v[0] * (s + 0.02), b[1] + v[1] * (s + 0.02)];
    return null;
  };
  // ふるえで、はしの向きが当てにならないので、すこし手前から見た向きで
  const back = (list) => list.find((x) => dist(x, list[0]) > 0.05) ?? list[list.length - 1];
  const rev = [...q].reverse();
  const head = grow(back(q), q[0]);
  const tail = grow(back(rev), rev[0]);
  return [...(head ? [head] : []), ...q, ...(tail ? [tail] : [])];
}

/* ---- 切る ---- */
/** 線にそって刃を入れる。返り値: 切れはし（多い順）。1つしかなければ、まだつながっている */
export function cut(p, line) {
  const { w, h, m } = p;
  const wall = new Set();
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const k = Math.ceil(dist(a, b) * RES * 2.5) + 1;
    let was = null;
    for (let j = 0; j <= k; j++) {
      const x = Math.round((a[0] + ((b[0] - a[0]) * j) / k) * RES) + p.ox;
      const y = Math.round((a[1] + ((b[1] - a[1]) * j) / k) * RES) + p.oy;
      const put = (u, v) => u >= 0 && v >= 0 && u < w && v < h && m[v * w + u] && wall.add(v * w + u);
      put(x, y);
      // ななめに進んだ所のすきまを、ふさぐ
      if (was && was[0] !== x && was[1] !== y) put(was[0], y);
      was = [x, y];
    }
  }
  const label = new Int32Array(w * h);
  for (const i of wall) label[i] = -1;
  const parts = [];
  const stack = new Int32Array(w * h);
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || label[i]) continue;
    const id = parts.length + 1;
    let top = 0;
    let size = 0;
    let sx = 0;
    let sy = 0;
    stack[top++] = i;
    label[i] = id;
    while (top) {
      const c = stack[--top];
      const x = c % w;
      size++;
      sx += x;
      sy += (c - x) / w;
      if (x > 0 && m[c - 1] && !label[c - 1]) (label[c - 1] = id), (stack[top++] = c - 1);
      if (x < w - 1 && m[c + 1] && !label[c + 1]) (label[c + 1] = id), (stack[top++] = c + 1);
      if (c >= w && m[c - w] && !label[c - w]) (label[c - w] = id), (stack[top++] = c - w);
      if (c < m.length - w && m[c + w] && !label[c + w]) (label[c + w] = id), (stack[top++] = c + w);
    }
    // 折り目の外にはみだした、1すじだけのくずは、数えない
    parts.push({ id, size, x: (sx / size - p.ox) / RES, y: (sy / size - p.oy) / RES });
  }
  const real = parts.filter((q) => q.size > 30).sort((a, b) => b.size - a.size);
  return { label, parts: real };
}
/** 小さなくずは、ひとりでに落ちる。残りが2つ以上なら、どれを捨てるかは、切った人が決める */
export const SCRAP = 0.2;
export const falls = (parts) => parts.filter((q) => q.size < parts[0].size * SCRAP);
export const stays = (parts) => parts.filter((q) => q.size >= parts[0].size * SCRAP);
/** いちばん最後まで残す1つだけの紙 */
export function keepOnly(p, label, id) {
  for (let i = 0; i < p.m.length; i++) p.m[i] = label[i] === id ? 1 : 0;
  return p;
}
/** そこにある切れはしの番号。押したのが線の上なら、いちばん近いもの */
export function partAt(p, label, parts, x, y) {
  const i = at(p, x, y);
  if (i >= 0 && label[i] > 0 && parts.some((q) => q.id === label[i])) return label[i];
  return null;
}

/** 開いた紙が、いくつに分かれているか（粗い目で、本当に開いて数える） */
function islands(p) {
  const N = 240;
  const m = new Uint8Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const [u, v] = [((i + 0.5) / N) * 2 - 1, ((j + 0.5) / N) * 2 - 1];
      if (u * u + v * v > 1) continue;
      const { r, q } = folded(p, u, v);
      m[j * N + i] = hasPaper(p, r * Math.cos(q), r * Math.sin(q)) ? 1 : 0;
    }
  let count = 0;
  for (let i = 0; i < m.length; i++) {
    if (!m[i]) continue;
    let size = 0;
    const st = [i];
    m[i] = 0;
    while (st.length) {
      const q = st.pop();
      size++;
      for (const o of [q - 1, q + 1, q - N, q + N]) if (m[o]) (m[o] = 0), st.push(o);
    }
    if (size > 30) count++;
  }
  return count;
}
/** 開くと1まいか。折り目に紙が残っていないと、となりとつながらない */
export function hold(p) {
  let a = 0;
  let b = 0;
  for (let r = 3; r < RES; r++) {
    if (p.m[p.oy * p.w + p.ox + r]) a++;
    const [x, y] = polar(p.n, r / RES, 1);
    if (hasPaper(p, x, y)) b++;
  }
  const need = RES * 0.02;
  const [l, z] = [a >= need, b >= need];
  // 先がずれた紙は、折り目が両方残っていても、出ている紙だけでつながっていると、開いたとき離れる
  if (p.off && l && z) {
    const pieces = islands(p);
    return { whole: pieces === 1, l, z, pieces };
  }
  // n が 1 のときは、折り目は1本
  if (p.n === 1) return { whole: l || z, l, z, pieces: l || z ? 1 : 2 };
  return { whole: l && z, l, z, pieces: l && z ? 1 : l || z ? p.n : p.n * 2 };
}

/* ---- どれだけ似ているか ---- */
const Q = 4;
function small(p, flip) {
  const w = Math.ceil(p.w / Q);
  const h = Math.ceil(p.h / Q);
  const out = new Uint8Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let x = (i * Q + Q / 2 - p.ox) / RES;
      let y = (j * Q + Q / 2 - p.oy) / RES;
      if (!inWedge(p, x, y)) continue;
      if (flip) {
        const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)];
        [x, y] = [x * c + y * s, x * s - y * c];
      }
      out[j * w + i] = hasPaper(p, x, y) ? 1 : 0;
    }
  return { w, h, m: out };
}
/** 「1 の所」までの遠さ（目の数）。2回なぞるだけの、あらい数えかた */
function away({ w, h, m }) {
  const d = Float32Array.from(m, (v) => (v ? 0 : 1e6));
  const near = (i, j, s) => (d[i] = Math.min(d[i], d[j] + s));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (x) near(i, i - 1, 1);
      if (y) near(i, i - w, 1);
      if (x && y) near(i, i - w - 1, 1.414);
      if (x < w - 1 && y) near(i, i - w + 1, 1.414);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (x < w - 1) near(i, i + 1, 1);
      if (y < h - 1) near(i, i + w, 1);
      if (x < w - 1 && y < h - 1) near(i, i + w + 1, 1.414);
      if (x && y < h - 1) near(i, i + w - 1, 1.414);
    }
  return d;
}
/** はみだしと切りすぎを、お手本の紙と、切りとる所の、小さいほうで割る。0.026 までのずれは、手のふるえとして見のがす */
export const SLACK = 0.026;
function match(want, got, total) {
  const dw = away(want);
  const dg = away(got);
  const lim = (SLACK * RES) / Q;
  let miss = 0;
  let paper = 0;
  for (let i = 0; i < want.m.length; i++) {
    paper += want.m[i];
    if (want.m[i] !== got.m[i] && (want.m[i] ? dg[i] : dw[i]) > lim) miss++;
  }
  return Math.max(0, Math.round(100 * (1 - miss / (0.7 * Math.min(paper, total - paper)))));
}
/** 切りぬいた窓の数（紙の外とつながっている所は、数えない） */
function windows(p) {
  const { w, h, m } = small(p);
  const seen = new Uint8Array(w * h);
  const off = (i) => {
    const [x, y] = [((i % w) * Q + Q / 2 - p.ox) / RES, (Math.floor(i / w) * Q + Q / 2 - p.oy) / RES];
    if (!inWedge(p, x, y)) return 1;
    const rim = p.off ? outer(p, Math.max(0, Math.min(p.angle, Math.atan2(y, x)))) : 1;
    return x * x + y * y > 0.94 * rim * rim ? 2 : 0;
  };
  let count = 0;
  for (let i = 0; i < m.length; i++) {
    if (m[i] || seen[i] || off(i) === 1) continue;
    let size = 0;
    let out = false;
    const st = [i];
    seen[i] = 1;
    while (st.length) {
      const q = st.pop();
      size++;
      if (off(q) === 2) out = true;
      const x = q % w;
      for (const o of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (o >= 0 && o < m.length && !m[o] && !seen[o] && off(o) !== 1) (seen[o] = 1), st.push(o);
    }
    if (!out && size > 18) count++;
  }
  return count;
}
/** 点と、右左がお手本と逆だったか（開けば、まわしただけの同じ紋になる） */
export function compare(want, got) {
  const a = small(want);
  let total = 0;
  for (const v of small(fold(want.n, want.off)).m) total += v;
  const straight = match(a, small(got), total);
  // 先がずれた紙は、左右を逆に切ると別の紋になる
  const turned = want.off ? -1 : match(a, small(got, true), total);
  // 窓の数がちがえば、形がどれだけ近くても、まだできあがりではない
  const gap = windows(got) - windows(want);
  const cap = gap ? PASS - 1 : 100;
  return turned > straight ? { score: Math.min(cap, turned), turned: true, gap } : { score: Math.min(cap, straight), turned: false, gap };
}

/* ---- お手本 ---- */
/** 線の書きかた: [r, t] の列。['q', r, t, r, t] は、1つめの点に引かれて曲がる */
export function lineOf(n, spec) {
  const out = [polar(n, ...spec[0])];
  for (const s of spec.slice(1)) {
    if (s[0] !== 'q') {
      out.push(polar(n, ...s));
      continue;
    }
    const a = out[out.length - 1];
    const b = polar(n, s[1], s[2]);
    const c = polar(n, s[3], s[4]);
    for (let i = 1; i <= 24; i++) out.push(curve(a, b, c, i / 24));
  }
  return out;
}
/** お手本のとおりに切った紙。cuts の1つ = { line, keep: 残すほうの1点 } */
export function made(d) {
  const p = fold(d.n, d.off);
  for (const c of d.cuts) {
    const { label, parts } = cut(p, lineOf(d.n, c.line));
    const [x, y] = polar(d.n, ...c.keep);
    const id = partAt(p, label, parts, x, y) ?? parts[0].id;
    keepOnly(p, label, id);
  }
  return p;
}
const c = (keep, ...line) => ({ keep, line });
/** まん中で折る紋。to は、どこに貼るものか */
export const CRESTS = [
  { id: 'hoshi', name: '星', n: 5, to: '観覧車の てっぺんに', cuts: [c([0.2, 0.5], [0.4, 1.12], [1.06, -0.05])] },
  { id: 'ume', name: '梅', n: 5, to: '梅干し屋の のれんに', cuts: [c([0.2, 0.5], [0.53, 1.12], [0.56, 1], ['q', 0.82, 1.12, 0.92, 0.62], ['q', 0.98, 0.33, 0.955, 0], [0.96, -0.12])] },
  { id: 'kokoro', name: 'ハート', n: 1, to: '保健室の ドアに', cuts: [c([0.2, 0.5], [0.36, -0.02], [0.4, 0], ['q', 0.98, 0.06, 0.9, 0.3], ['q', 0.86, 0.52, 0.92, 1], [0.95, 1.02])] },
  { id: 'yotsuba', name: '四つ葉', n: 4, to: '牧場の 看板に', cuts: [c([0.2, 0.3], [0.2, 1.2], [0.24, 1], ['q', 0.8, 1.05, 0.94, 0.5], ['q', 0.98, 0.18, 0.7, 0], [0.66, -0.1])] },
  { id: 'sakura', name: '桜', n: 5, to: '写真館の アルバムに', cuts: [c([0.2, 0.5], [0.3, 1.2], [0.32, 1], ['q', 0.78, 1.2, 0.97, 0.3], [0.8, 0], [0.76, -0.2])] },
  { id: 'kuruma', name: '車輪', n: 6, to: '3番バスの 横っぱらに', cuts: [c([0.05, 0.5], [0.8, 1.05], [0.8, 1], ['q', 0.83, 0.6, 0.8, 0.26], [0.32, 0.6], ['q', 0.29, 0.8, 0.28, 1], [0.28, 1.1])] },
  { id: 'yuki', name: '雪', n: 6, to: '雪の駅の 待合室の窓に', cuts: [c([0.2, 0.5], [0.3, 1.15], [0.3, 1], [0.46, 0.45], [0.98, 0.45], [1.05, 0.42]), c([0.2, 0.5], [0.9, -0.1], [0.9, 0], [0.72, 0.6]), c([0.1, 0.5], [0.4, -0.1], [0.4, 0], [0.5, 0.24], [0.6, 0], [0.6, -0.1])] },
  { id: 'neko', name: 'ねこ', n: 1, to: '猫よけの ペットボトルに', cuts: [c([0.2, 0.5], [0.6, -0.03], [0.6, 0], ['q', 0.62, 0.06, 0.66, 0.11], [0.99, 0.2], ['q', 0.92, 0.27, 0.86, 0.36], ['q', 1.06, 0.7, 0.64, 1], [0.6, 1.03])] },
  { id: 'kiku', name: '菊', n: 8, to: '和菓子屋の 箱に', cuts: [c([0.2, 0.5], [0.76, 1.2], [0.78, 1], ['q', 0.99, 0.95, 0.97, -0.15]), c([0.2, 0.2], [0.68, 1.1], [0.68, 1], ['q', 0.6, 0.3, 0.3, 1], [0.28, 1.2]), c([0.5, 0.2], [0.14, -0.3], [0.14, 1.3])] },
  { id: 'kagome', name: 'かごの目', n: 6, to: 'かご屋の 軒さきに', cuts: [c([0.2, 0.5], [0.56, 1.1], [0.99, -0.03]), c([0.2, 0.5], [0.78, -0.1], [0.78, 0], [0.52, 0.72], [0.52, 0], [0.52, -0.1]), c([0.5, 0.9], [0.39, 1.15], [0.36, 0.5], [0.39, -0.15])] },
  { id: 'hanabi', name: '花火', n: 8, to: '花火師の はっぴに', cuts: [c([0.2, 0.5], [0.66, 1.2], [0.68, 1], [0.99, -0.04]), c([0.2, 0.2], [0.58, 1.1], [0.58, 1], [0.5, 0.3], [0.24, 1], [0.22, 1.2]), c([0.2, 0.5], [0.86, -0.15], [0.84, 0], ['q', 0.74, 0.55, 0.62, 0], [0.6, -0.15]), c([0.3, 0.2], [0.11, -0.3], [0.11, 1.3])] },
  { id: 'bucho', name: 'カメの部長', n: 1, to: '部長の 名刺に', cuts: [c([0.2, 0.5], [0.96, -0.015], [0.96, 0], ['q', 1.0, 0.07, 0.78, 0.075], ['q', 0.68, 0.08, 0.63, 0.11], [0.68, 0.19], ['q', 1.0, 0.17, 0.96, 0.27], ['q', 0.88, 0.34, 0.68, 0.32], ['q', 0.75, 0.5, 0.67, 0.67], ['q', 0.92, 0.7, 0.9, 0.8], ['q', 0.8, 0.86, 0.65, 0.81], ['q', 0.62, 0.9, 0.65, 0.955], [0.87, 1], [0.91, 1.01])] },
  { id: 'suzu', name: '鈴', n: 1, to: 'ねこの 首輪に', cuts: [c([0.2, 0.5], [0.96, -0.01], [0.96, 0], ['q', 0.983, 0.07, 0.769, 0.09], ['q', 0.674, 0.1, 0.589, 0.08], ['q', 0.866, 0.33, 0.753, 0.56], ['q', 1.135, 0.77, 0.86, 1], [0.861, -0.99]), c([0.2, 0.5], [0.831, -0.01], [0.83, 0], ['q', 0.834, 0.03, 0.75, 0.04], ['q', 0.665, 0.04, 0.66, 0], [0.661, -0.01]), c([0.2, 0.5], [0.361, -0.97], [0.36, 1], [0.469, 0.78], ['q', 0.434, 0.71, 0.524, 0.69], ['q', 0.647, 0.68, 0.688, 0.73], ['q', 0.745, 0.78, 0.646, 0.81], ['q', 0.602, 0.82, 0.558, 0.82], [0.47, 1], [0.471, -0.98])] },
  { id: 'kikko', name: '亀甲', n: 6, to: '酒屋の 前かけに', cuts: [c([0.3, 0.5], [0.872, -0.13], [0.87, 0], [1.005, 1], [1.036, 1.1]), c([0.3, 0.5], [0.765, -0.1], [0.764, 0], [0.772, 0.29], [0.607, 0.76], [0.375, 0.61], [0.356, 0], [0.359, -0.21]), c([0.4, 0.5], [0.22, -0.3], [0.22, 0], [0.254, 1], [0.254, 1.3])] },
  { id: 'haguruma', name: '歯車', n: 5, to: '時計屋の 戸に', cuts: [c([0.2, 0.5], [1.06, 0.22], [1, 0.25], [0.8, 0.31], [0.8, 0.69], [1, 0.75], [1.06, 0.78]), c([0.2, 0.5], [0.65, 1.12], [0.65, 1], ['q', 0.66, 0.56, 0.49, 0.52], ['q', 0.32, 0.45, 0.33, 1], [0.33, 1.12]), c([0.5, 0.5], [0.15, -0.3], [0.15, 1.3])] },
];

/**
 * 16の紋。最後の1つは、折り目の先が紙のまん中でない。
 * 切り紙の型紙（/tools/katagami/）は、まん中で折る CRESTS だけを刷る。
 */
export const STAGES = [
  ...CRESTS,
  { id: 'ichiban', name: '一番星', n: 5, to: '天文台の 丸窓に', off: { d: 0.42, at: 0.62 }, cuts: [c([0.7, 0.5], [0.13, 1.14], [0.34, -0.07]), c([0.7, 0.5], [0.37, 1.12], [0.365, 1], ['q', 0.365, 0.74, 0.305, 0.74], ['q', 0.245, 0.72, 0.243, 1], [0.24, 1.12])] },
];

/* ---- 今日の紋 ---- */
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 1つの案: 外まわり、折り目のくりぬき、まん中の穴。k は切る回数 */
function draft(rnd, k) {
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const between = (a, b) => a + (b - a) * rnd();
  const n = pick(k > 2 ? [4, 5, 6] : [4, 5, 6, 8]);
  const cuts = [];
  const valley = between(0.5, 0.78);
  const tip = between(0.92, 0.98);
  const rim = pick(['line', 'petal', 'notch', 'step', 'spear']);
  cuts.push({
    line: c([0.1, 0.5], [valley - 0.02, 1.15], [valley, 1], [tip + 0.02, -0.06]),
    petal: c([0.1, 0.5], [valley - 0.02, 1.15], [valley, 1], ['q', tip + 0.05, 0.95, tip, 0.3], ['q', tip, 0.1, tip, -0.12]),
    notch: c([0.1, 0.5], [valley - 0.02, 1.15], [valley, 1], ['q', tip - 0.05, 1.05, tip, 0.34], [tip - 0.16, 0], [tip - 0.2, -0.15]),
    step: c([0.1, 0.5], [valley - 0.02, 1.15], [valley, 1], [valley + 0.06, 0.48], [tip, 0.4], [tip + 0.06, 0.36]),
    spear: c([0.1, 0.5], [valley - 0.02, 1.15], [valley, 1], ['q', valley + 0.02, 0.35, tip, 0], [tip + 0.04, -0.06]),
  }[rim]);
  const bite = (side, a, b, deep, shape) => {
    const t = (v) => (side ? 1 - v : v);
    const mid = (a + b) / 2;
    const body = { tri: [[mid, t(deep)]], leaf: [['q', mid, t(deep * 1.7), a, t(0)]], box: [[b - 0.02, t(deep)], [a + 0.02, t(deep)]] }[shape];
    return c([0.1, side ? 0.2 : 0.8], [b, t(-0.12)], [b, t(0)], ...body, ...(shape === 'leaf' ? [] : [[a, t(0)]]), [a, t(-0.12)]);
  };
  const spots = [
    () => bite(1, between(0.24, 0.3), valley - between(0.09, 0.14), between(0.38, 0.6), pick(['tri', 'leaf', 'box'])),
    () => bite(0, between(0.5, 0.56), between(0.72, 0.78), between(0.3, 0.42), pick(['tri', 'leaf'])),
    () => c([0.6, 0.2], [0.13, -0.3], ['q', 0.15, 0.5, 0.13, 1.3]),
  ];
  for (let i = 1; i < k; i++) cuts.push(spots.splice(Math.floor(rnd() * spots.length), 1)[0]());
  return { n, cuts };
}
/** 紙のいちばん細い所が、切れそうでないか: すこし細らせても、つながったままか */
function sturdy(p) {
  const s = small(p);
  const out = { ...s, m: Uint8Array.from(s.m, (v) => 1 - v) };
  // 折り目と、扇の外は、細らせない
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (!inWedge(p, (i * Q + Q / 2 - p.ox) / RES, (j * Q + Q / 2 - p.oy) / RES)) out.m[j * s.w + i] = 0;
  const d = away(out);
  const m = Uint8Array.from(s.m, (v, i) => (v && d[i] > 0.022 * (RES / Q) ? 1 : 0));
  let seen = 0;
  const label = new Uint8Array(m.length);
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || label[i]) continue;
    let size = 0;
    const st = [i];
    label[i] = 1;
    while (st.length) {
      const q = st.pop();
      size++;
      for (const o of [q - 1, q + 1, q - s.w, q + s.w]) if (m[o] && !label[o]) (label[o] = 1), st.push(o);
    }
    if (size > 12) seen++;
  }
  return seen === 1;
}
/** その日の紋。日曜は4回、水・土は3回、ほかは2回で切れる */
export function dailyCrest(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const day = Math.round(Date.UTC(y, m - 1, d) / 864e5);
  const week = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const k = week === 0 ? 4 : week === 3 || week === 6 ? 3 : 2;
  const rnd = mulberry(day * 7919 + 11);
  for (let i = 0; i < 60; i++) {
    const s = draft(rnd, k);
    const p = made(s);
    const part = area(p.m) / area(fold(s.n).m);
    if (hold(p).whole && part > 0.3 && part < 0.72 && sturdy(p)) return { id: 'kyou', name: '今日の紋', to: `${s.cuts.length}回で 切れます`, ...s };
  }
  return { ...CRESTS[1], id: 'kyou', name: '今日の紋' };
}
export const praise = (s) => (s >= 95 ? '瓜二つ' : s >= 85 ? 'みごと' : s >= PASS ? 'できあがり' : s >= 40 ? '惜しい' : 'べつの紋');
/** 覚えておく形: 線の点を千分の1で、ひとつながりの数に。残したほうの1点もいっしょに */
export const pack = (n, cuts, off) => ({ n, ...(off ? { o: [off.d, off.at] } : {}), c: cuts.map((q) => ({ l: q.line.flat().map((v) => Math.round(v * 1000)), k: q.keep.map((v) => Math.round(v * 1000)) })) });
export function unpack(d) {
  try {
    if (![1, 2, 3, 4, 5, 6, 8].includes(d.n) || !Array.isArray(d.c) || d.c.length > 40) return null;
    if (d.o && !(Array.isArray(d.o) && d.o.every(Number.isFinite) && d.o[0] >= 0 && d.o[0] <= 0.6)) return null;
    const p = fold(d.n, d.o && { d: d.o[0], at: d.o[1] });
    for (const q of d.c) {
      if (!Array.isArray(q.l) || q.l.length > 4000 || !q.l.every(Number.isFinite) || !q.k.every(Number.isFinite)) return null;
      const line = [];
      for (let i = 0; i + 1 < q.l.length; i += 2) line.push([q.l[i] / 1000, q.l[i + 1] / 1000]);
      const { label, parts } = cut(p, line);
      if (!parts.length) return null;
      keepOnly(p, label, partAt(p, label, parts, q.k[0] / 1000, q.k[1] / 1000) ?? parts[0].id);
    }
    return p;
  } catch {
    return null;
  }
}
