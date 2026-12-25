/**
 * 「ケーキを5人で同じに切る」の絵（SVG の文字列）。真上より少し手前から見たテーブル。長さは全部 cm で、
 * お皿・わりばし・包丁も本当の大きさ。カメラが寄って切り、引いてお皿へくばる。DOM は使わない。
 *
 * time は段の数: 0=テーブル　0→1=寄る　1→2=ふちに印　2→3=切る　3→4=引いて、くばる。
 */
import { MARK_NAMES, chord, cutTurns, pieceTurns, rectMarks, rectPieces, round1, straightAcross, type Pt, type State } from '../lib/cake';

export const STAGES = 4;
const PLATE = 8.5;
const STICK = 21;
/** これより長いと、わりばしでは足りないので紙の帯にする。 */
export const STICK_MAX = 20;

export interface Room {
  w: number;
  h: number;
  /** ケーキとお皿を置いてよい場所 */
  fit: { x: number; y: number; w: number; h: number };
}
export interface Look {
  /** 勘で切った場所（ひとまわり=1、0〜1）。ないときは、計算した場所。 */
  guess?: readonly number[] | null;
}

const n2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const dir = (turn: number): Pt => [Math.sin(2 * Math.PI * turn), -Math.cos(2 * Math.PI * turn)];
const poly = (pts: readonly Pt[]) => pts.map(([x, y]) => `${n2(x)} ${n2(y)}`).join('L');

/** 1切れ。中心を (0,0) とした cm。rim は「ふち」にあたる辺の番号（その点から次の点まで）。 */
export interface Slice {
  points: Pt[];
  rim: boolean[];
  /** 向かう先（ひとまわり=1） */
  mid: number;
  share: number;
}

function wedge(R: number, from: number, f: number): Slice {
  const steps = Math.max(2, Math.ceil(f * 72));
  const arc = Array.from({ length: steps + 1 }, (_, i): Pt => {
    const [x, y] = dir(from + (f * i) / steps);
    return [x * R, y * R];
  });
  return { points: [[0, 0], ...arc], rim: [false, ...arc.map((_, i) => i < steps)], mid: from + f / 2, share: f };
}

/** 勘で切った場所を、右まわりの切れはしにする。 */
export function guessTurns(cuts: readonly number[]): { from: number; f: number }[] {
  const list = cuts.toSorted((a, b) => a - b);
  return list.map((from, i) => ({ from, f: (list[i + 1] ?? list[0]! + 1) - from }));
}

export function slices(s: State, guess?: readonly number[] | null): Slice[] {
  const R = s.d / 2;
  if (s.shape === 'round') {
    if (guess) return guessTurns(guess).map(({ from, f }) => wedge(R, from, f));
    const sizes = pieceTurns(s.n, s.big);
    return cutTurns(s.n, s.big).map((from, i) => wedge(R, from, sizes[i]!));
  }
  const area = s.a * s.b;
  return rectPieces(s.a, s.b, s.n, s.big).map((p) => {
    const points = p.points.map(([x, y]): Pt => [x - s.a / 2, y - s.b / 2]);
    const c = middle(points);
    return { points, rim: points.map((_, i) => i > 0 && i < points.length - 1), mid: (Math.atan2(c[0], -c[1]) / (2 * Math.PI) + 1) % 1, share: p.area / area };
  });
}

/** 面積の重心。先頭の点から三角形に分けて平均する。 */
function middle(points: readonly Pt[]): Pt {
  let [sx, sy, sum] = [0, 0, 0];
  const o = points[0]!;
  for (let i = 1; i + 1 < points.length; i++) {
    const [p, q] = [points[i]!, points[i + 1]!];
    const area = Math.abs((p[0] - o[0]) * (q[1] - o[1]) - (q[0] - o[0]) * (p[1] - o[1]));
    sx += ((o[0] + p[0] + q[0]) / 3) * area;
    sy += ((o[1] + p[1] + q[1]) / 3) * area;
    sum += area;
  }
  return sum ? [sx / sum, sy / sum] : o;
}

/** 点から線分までの距離。 */
function toEdge([x, y]: Pt, [ax, ay]: Pt, [bx, by]: Pt): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
const inside = ([x, y]: Pt, pts: readonly Pt[]) =>
  pts.reduce((odd, [ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length]!;
    return ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !odd : odd;
  }, false);

/** いちごの場所: どの切り口からも離れていて、外寄り。細すぎる切れはしには置かない。 */
export function berrySpot(p: Slice, r: number): Pt | null {
  const c = middle(p.points);
  const want: Pt = [c[0] * 1.12, c[1] * 1.12];
  const far = Math.max(...p.points.map(([x, y]) => Math.hypot(x, y)));
  let best: Pt | null = null;
  let near = Infinity;
  const step = far / 14;
  for (let i = -14; i <= 14; i++) {
    for (let j = -14; j <= 14; j++) {
      const at: Pt = [i * step, j * step];
      const away = Math.hypot(at[0] - want[0], at[1] - want[1]);
      if (away >= near || !inside(at, p.points)) continue;
      if (p.points.some((q, k) => toEdge(at, q, p.points[(k + 1) % p.points.length]!) < r * (p.rim[k] ? 1.9 : 1.05))) continue;
      [best, near] = [at, away];
    }
  }
  return best;
}

const berry = ([x, y]: Pt, r: number) =>
  `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(r / 10)})"><ellipse cy="5" rx="10" ry="8" class="ct-shade"/><path class="ct-berry" d="M0 11C-7 7-11 0-9-5C-7-10 7-10 9-5C11 0 7 7 0 11Z"/><path class="ct-seed" d="M-4-2v1M3-3v1M0 3v1M-3 5v1M5 2v1"/><path class="ct-leaf" d="M-7-8L-2-7 0-11 2-7 7-8 3-4 0-6-3-4Z"/></g>`;
const candle = ([x, y]: Pt, k: number) =>
  `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(k)})"><rect x="-.35" y="-3.2" width=".7" height="3.4" rx=".15" class="ct-candle"/><path class="ct-wind" d="M-.35-2.2l.7-.5M-.35-1.2l.7-.5M-.35-.2l.7-.5"/><path class="ct-flame" d="M0-5.2C.6-4.4.5-3.6 0-3.4C-.5-3.6-.6-4.4 0-5.2Z"/></g>`;

/** しぼったクリーム。ふちに沿って、切り口をよけてならべる。 */
function dollops(p: Slice, r: number): string {
  let out = '';
  const rim = p.points.filter((_, i) => i > 0);
  const lens = rim.slice(1).map((q, i) => Math.hypot(q[0] - rim[i]![0], q[1] - rim[i]![1]));
  const total = lens.reduce((a, b) => a + b, 0);
  const count = Math.max(1, Math.round(total / (r * 2.25)));
  for (let k = 0; k < count; k++) {
    let at = ((k + 0.5) / count) * total;
    let i = 0;
    while (i < lens.length - 1 && at > lens[i]!) at -= lens[i++]!;
    const [a, b] = [rim[i]!, rim[i + 1]!];
    const [ux, uy] = [(b[0] - a[0]) / lens[i]!, (b[1] - a[1]) / lens[i]!];
    const inset = r * 1.15;
    const [x, y] = [a[0] + ux * at - uy * inset, a[1] + uy * at + ux * inset];
    if (p.points.some((q, j) => !p.rim[j] && toEdge([x, y], q, p.points[(j + 1) % p.points.length]!) < r * 0.75)) continue;
    out += `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" class="ct-dollop"/><path class="ct-swirl" d="M${n2(x - r * 0.45)} ${n2(y)}a${n2(r * 0.45)} ${n2(r * 0.45)} 0 1 1 ${n2(r * 0.6)} ${n2(r * 0.36)}"/>`;
  }
  return out;
}

/** 切れはしの体: 手前を向いた面（ふちはクリーム、切り口はスポンジの層）と、上の面。 */
function body(points: readonly Pt[], rim: readonly boolean[], tall: number): string {
  let sides = '';
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]!;
    if (a[0] - b[0] <= 1e-6) return; // 右まわりなので、左へ進む辺だけが手前を向く
    const band = (from: number, to: number, cls: string) => {
      sides += `<path class="${cls}" d="M${poly([[a[0], a[1] + tall * from], [b[0], b[1] + tall * from], [b[0], b[1] + tall * to], [a[0], a[1] + tall * to]])}Z"/>`;
    };
    if (rim[i]) return band(0, 1, 'ct-side');
    band(0, 1, 'ct-sponge');
    band(0, 0.14, 'ct-side');
    band(0.46, 0.62, 'ct-side');
    band(0.5, 0.57, 'ct-jam');
  });
  return `${sides}<path class="ct-top" d="M${poly(points)}Z"/>`;
}

/** 直前と同じケーキなら、計算しなおさない（動いているあいだ、1こまごとに描くので）。 */
let kept: { key: string; pieces: Slice[]; spots: (Pt | null)[]; rx: number; ry: number } | null = null;
function layout(s: State, room: Room, cuts: readonly number[] | null, berryR: number) {
  const key = JSON.stringify([s, room.fit.w, room.fit.h, cuts]);
  if (kept?.key !== key) {
    const pieces = slices(s, cuts);
    kept = { key, pieces, spots: pieces.map((p) => berrySpot(p, berryR)), ...ring(s, room) };
  }
  return kept;
}

/** お皿の輪の大きさ（横とたての半径、cm）。ケーキにも、となりのお皿にも当たらない。 */
export function ring(s: State, room: Room): { rx: number; ry: number } {
  const [halfX, halfY] = s.shape === 'round' ? [s.d / 2, s.d / 2] : [s.a / 2, s.b / 2];
  const tall = Math.min(1.45, Math.max(0.72, room.fit.h / room.fit.w));
  const ways = slices(s).map((p, i) => dir(s.shape === 'round' ? p.mid : i / s.n));
  let r = Math.max(halfX, halfY) + PLATE + 6.5;
  for (;;) {
    const [rx, ry] = tall > 1 ? [r, r * tall] : [r / tall, r];
    const at = ways.map(([x, y]): Pt => [x * rx, y * ry]);
    const free = at.every((p, i) => at.every((q, j) => i === j || Math.hypot(p[0] - q[0], p[1] - q[1]) > PLATE * 2 + 0.8));
    if (free || r > 400) return { rx, ry };
    r += 1;
  }
}

const label = (x: number, y: number, words: string, px: number, k: number, cls = 'ct-tag') => {
  const size = px / k;
  const w = (words.length * 0.62 + 0.9) * size;
  return `<g class="${cls}"><rect x="${n2(x - w / 2)}" y="${n2(y - size * 0.8)}" width="${n2(w)}" height="${n2(size * 1.6)}" rx="${n2(size * 0.8)}"/><text x="${n2(x)}" y="${n2(y)}" font-size="${n2(size)}">${words}</text></g>`;
};

/** わりばし（長いときは紙の帯）。先が at、向きは angle（ラジアン）。bands は印の場所。 */
function stick(at: Pt, angle: number, bands: number[], k: number, show: number): string {
  const long = Math.max(...bands) > STICK_MAX;
  const len = long ? Math.max(...bands) + 4 : STICK;
  const shape = long
    ? `<rect x="0" y="-.9" width="${n2(len)}" height="1.8" class="ct-paper"/>`
    : `<path d="M0-.3L${STICK}-.55V.55L0 .3Z" class="ct-wood"/><path d="M.6 0H${STICK}" class="ct-grain"/>`;
  const marks = bands.map((b) => `<rect x="${n2(b - 0.22)}" y="${long ? -0.9 : -0.62}" width=".44" height="${long ? 1.8 : 1.24}" rx=".12" class="ct-band"/>`).join('');
  const turn = (angle * 180) / Math.PI;
  const body = `<g transform="translate(${n2(at[0])} ${n2(at[1])}) rotate(${n2(turn)})"><g transform="translate(.25 .4)" class="ct-shade">${long ? '' : `<path d="M0-.3L${STICK}-.55V.55L0 .3Z"/>`}</g>${shape}${marks}</g>`;
  if (!show) return body;
  // 長さの字は、いつも横書き。棒の外がわに置く。
  const tags = bands
    .map((b, i) => {
      const [mx, my] = [at[0] + Math.cos(angle) * b, at[1] + Math.sin(angle) * b];
      const off = (i ? -1 : 1) * (26 / k);
      return label(mx - Math.sin(angle) * off * 0.4, my + Math.max(0.55, Math.abs(Math.cos(angle))) * off, `${round1(b)}cm`, show, k);
    })
    .join('');
  return body + tags;
}

/** 包丁。先が (0,0)、右へのびる。 */
const KNIFE = '<path class="ct-shade" d="M.6 1Q4-1 8-1H19.5V2.4H31V1.2H.6Z"/><path class="ct-blade" d="M0 0Q4-2.2 8-2.2H20V.7H2Z"/><path class="ct-edge" d="M0 0L2 .7H20"/><rect x="19.5" y="-2.3" width="11" height="2.9" rx=".9" class="ct-handle"/><circle cx="22.5" cy="-.85" r=".35" class="ct-rivet"/><circle cx="27.5" cy="-.85" r=".35" class="ct-rivet"/>';

const RIMS = ['#d8452f', '#2f6f9f', '#3f8a4a', '#e08a1e', '#7a4f9a', '#1f8a86'];

/** テーブル1枚。 */
export function drawTable(s: State, time: number, room: Room, look: Look = {}): string {
  const round = s.shape === 'round';
  const guess = look.guess ?? null;
  const cuts = guess ?? null;
  const ready = !cuts || cuts.length === s.n;
  const R = s.d / 2;
  const [halfX, halfY] = round ? [R, R] : [s.a / 2, s.b / 2];
  const berryR = Math.min(1.35, Math.max(halfX, halfY) * 0.17);
  const { pieces, spots, rx, ry } = layout(s, room, ready ? cuts : null, berryR);

  const far = Math.min(room.fit.w / (2 * (rx + PLATE + 0.5)), room.fit.h / (2 * (ry + PLATE + 0.5)));
  const near = Math.min(room.fit.w / (halfX * 2 + 3.4), room.fit.h / (halfY * 2 + 5));
  const zoom = ease(time) * (1 - ease(time - 3));
  const k = Math.exp(lerp(Math.log(far), Math.log(near), zoom));
  const cx = room.fit.x + room.fit.w / 2;
  const cy = room.fit.y + room.fit.h / 2 - zoom * k * 0.6;
  const tall = Math.min(2.4, Math.max(halfX, halfY) * 0.24);
  const px = room.w < 600 ? 15 : 19;

  let out = `<defs><pattern id="ct-cloth" width="6" height="6" patternUnits="userSpaceOnUse"><path class="ct-check" d="M0 0H3V6H0ZM0 0H6V3H0Z"/></pattern></defs><g transform="translate(${n2(cx)} ${n2(cy)}) scale(${n2(k)})">`;
  const [bw, bh] = [room.w / k + 2, room.h / k + 2];
  out += `<rect x="${n2(-bw * 1.5)}" y="${n2(-bh * 1.5)}" width="${n2(bw * 3)}" height="${n2(bh * 3)}" fill="url(#ct-cloth)"/>`;

  // お皿とフォーク
  const seats = pieces.map((p): Pt => [dir(p.mid)[0] * rx, dir(p.mid)[1] * ry]);
  const homes = (ready && cuts) || !round ? spread(seats, rx, ry) : seats;
  if (zoom < 0.98) {
    homes.forEach(([x, y], i) => {
      out += `<g class="ct-plate" data-plate="${i}"><ellipse cx="${n2(x + 0.3)}" cy="${n2(y + 0.7)}" rx="${PLATE}" ry="${PLATE}" class="ct-shade"/><circle cx="${n2(x)}" cy="${n2(y)}" r="${PLATE}" class="ct-dish"/><circle cx="${n2(x)}" cy="${n2(y)}" r="${PLATE - 0.9}" class="ct-line" style="stroke:${RIMS[i % RIMS.length]}"/><circle cx="${n2(x)}" cy="${n2(y)}" r="${PLATE - 2.3}" class="ct-well"/>`;
      out += time < 3 ? fork(x, y) : '';
      if (s.big && !cuts && i === 0 && time < 3) out += candle([x - 1.2, y + 2.4], 1.7);
      out += '</g>';
    });
  }

  // ケーキの台と、ケーキ
  const serve = ease(time - 3);
  const lift = clamp((time - 3) * 4);
  if (round) out += `<circle cy="${n2(tall + 0.5)}" r="${n2(R + 1.7)}" class="ct-shade"/><circle cy="${n2(tall * 0.7)}" r="${n2(R + 1.6)}" class="ct-board"/>`;
  else out += `<rect x="${n2(-halfX - 1.5)}" y="${n2(-halfY - 0.4 + tall)}" width="${n2(s.a + 3)}" height="${n2(s.b + 1.9)}" rx="1.6" class="ct-shade"/><rect x="${n2(-halfX - 1.5)}" y="${n2(-halfY - 1.3 + tall * 0.7)}" width="${n2(s.a + 3)}" height="${n2(s.b + 2.6)}" rx="1.4" class="ct-board"/>`;

  const size = Math.max(0.5, Math.min(0.85, Math.max(halfX, halfY) * 0.09));
  const some = spots.filter(Boolean).length === spots.length;
  const top = (p: Slice, i: number) => {
    let t = dollops(p, size);
    const spot = spots[i];
    if (s.big && !cuts && i === 0) t += candle([middle(p.points)[0], middle(p.points)[1] + 0.5], 1.1);
    else if (spot && (some || (cuts && ready) || s.big) && (!cuts || time > 3)) t += berry(spot, berryR);
    return t;
  };

  if (time <= 3 || !ready) {
    const outline: Pt[] = round ? Array.from({ length: 96 }, (_, i): Pt => [dir(i / 96)[0] * R, dir(i / 96)[1] * R]) : [[-halfX, -halfY], [halfX, -halfY], [halfX, halfY], [-halfX, halfY]];
    out += body(outline, outline.map(() => true), tall);
    if (cuts) out += dollops(wedge(R, 0, 0.99999), size);
    else out += pieces.map(top).join('');
  } else {
    const order = pieces.map((p, i) => {
      const c = middle(p.points);
      const [tx, ty] = homes[i]!;
      const pop = 1.2 * lift;
      const len = Math.hypot(c[0], c[1]) || 1;
      const x = lerp((c[0] / len) * pop, tx - c[0], serve);
      const y = lerp((c[1] / len) * pop, ty - c[1] - tall / 2, serve);
      return { p, i, x, y, z: c[1] + y };
    });
    for (const { p, i, x, y } of order.toSorted((a, b) => a.z - b.z)) {
      out += `<g transform="translate(${n2(x)} ${n2(y)})">${body(p.points, p.rim, tall)}${top(p, i)}</g>`;
    }
  }

  // 切り口の線
  const line = (a: Pt, b: Pt) => `<path class="ct-cut" d="M${poly([a, b])}"/>`;
  const rimAt = (turn: number): Pt => [dir(turn)[0] * R, dir(turn)[1] * R];
  if (cuts && time <= 3) out += cuts.map((c) => line([0, 0], rimAt(c))).join('');

  if (!cuts) {
    const marks: Pt[] = round ? cutTurns(s.n, s.big).map(rimAt) : rectMarks(s.a, s.b, s.n, s.big).map((m): Pt => [m.x - halfX, m.y - halfY]);
    const across = round && straightAcross(s.n, s.big);
    const lines = across ? marks.slice(0, s.n / 2).map((m, i): [Pt, Pt] => [m, marks[i + s.n / 2]!]) : marks.map((m): [Pt, Pt] => [m, [0, 0]]);
    const done = (time - 2) * lines.length;
    let knife = '';
    if (time > 2 && time <= 3) {
      lines.forEach(([from, to], i) => {
        const part = clamp((done - i) / 0.8);
        if (!part) return;
        const tip: Pt = [lerp(from[0], to[0], part), lerp(from[1], to[1], part)];
        out += line(from, tip);
        if (done - i < 1 && time < 3) knife = `<g transform="translate(${n2(tip[0])} ${n2(tip[1])}) rotate(${n2((Math.atan2(from[1] - to[1], from[0] - to[0]) * 180) / Math.PI)})">${KNIFE}</g>`;
      });
    }
    // 印。1周のあいだに、順につく。
    const walked = clamp(time - 1) * s.n;
    if (time > 1 && time < 3.02) {
      marks.forEach((m, i) => {
        if (i > walked + 1e-6) return;
        out += `<circle cx="${n2(m[0])}" cy="${n2(m[1])}" r="${n2(7 / k)}" class="ct-mark" style="stroke-width:${n2(2.5 / k)}"/>`;
        if (!round) {
          const sx = Math.abs(m[0]) > halfX - 1e-6 ? Math.sign(m[0]) : 0;
          const oy = Math.abs(m[1]) > halfY - 1e-6 ? Math.sign(m[1]) : 0;
          out += label(m[0] + (sx * 21) / k, m[1] + (oy * 21) / k, MARK_NAMES[i]!, px * 0.9, k);
        }
      });
    }
    if (round) out += roundStick(s, time, marks, R, k, px, tall);
    else if (time < 2.2) out += ruler(s, time, walked, k, px, tall);
    out += knife;
  }
  if (cuts && ready && time >= 3.9) {
    const even = 1 / s.n;
    homes.forEach(([x, y], i) => (out += label(x, y + PLATE * 0.86, `${Math.round((pieces[i]!.share / even) * 100)}%`, px * 0.95, k)));
  }
  return `${out}</g>`;
}

/** 勘で切った切れはしは大きさがばらばらなので、お皿はそのままの順で、重ならないように等しくならべる。 */
function spread(seats: readonly Pt[], rx: number, ry: number): Pt[] {
  const first = Math.atan2(seats[0]![0] / rx, -seats[0]![1] / ry) / (2 * Math.PI);
  return seats.map((_, i) => [dir(first + i / seats.length)[0] * rx, dir(first + i / seats.length)[1] * ry]);
}

const fork = (x: number, y: number) =>
  `<path class="ct-fork" d="M${n2(x + 1.6)} ${n2(y + 5)}L${n2(x + 0.5)} ${n2(y - 0.6)}M${n2(x - 0.7)} ${n2(y - 4.2)}l.4 2.1q.3 1.4 1.1 1.4t.8-1.8l-.4-2.1M${n2(x + 0.25)} ${n2(y - 4.4)}L${n2(x + 0.7)} ${n2(y - 1.2)}"/>`;

/** 印と印を結んで回る、わりばし。 */
function roundStick(s: State, time: number, marks: Pt[], R: number, k: number, px: number, tall: number): string {
  const sizes = pieceTurns(s.n, s.big);
  const bands = [...new Set((s.big ? [sizes[1]!, sizes[0]!] : [sizes[0]!]).map((f) => round1(chord(s.d, f))))];
  // ケーキの手前に置いてある
  const rest = { at: [-Math.max(STICK, ...bands.map((b) => b + 4)) / 2, R + tall + 2.4] as Pt, angle: 0 };
  if (time <= 1) return stick(rest.at, rest.angle, bands, k, time > 0.55 ? px : 0);
  if (time >= 2.25) return '';
  const walked = Math.min(s.n - 1e-6, clamp(time - 1) * s.n);
  const i = Math.floor(walked);
  const [a, b] = [marks[i]!, marks[(i + 1) % s.n]!];
  const aim = (p: Pt, q: Pt) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  const before = i ? { at: marks[i - 1]!, angle: aim(marks[i - 1]!, a) } : rest;
  const move = ease((walked - i) / 0.55);
  let turn = aim(a, b) - before.angle;
  while (turn < -Math.PI) turn += 2 * Math.PI;
  while (turn > Math.PI) turn -= 2 * Math.PI;
  const at: Pt = [lerp(before.at[0], a[0], move), lerp(before.at[1], a[1], move)];
  const fade = clamp((2.25 - time) / 0.25);
  return `<g opacity="${n2(fade)}">${stick(at, before.angle + turn * move, [round1(chord(s.d, sizes[i]!))], k, s.n <= 8 || walked - i > 0.5 ? px : 0)}</g>`;
}

/** 四角いケーキは、角からものさしではかる。 */
function ruler(s: State, time: number, walked: number, k: number, px: number, tall: number): string {
  const len = Math.max(s.a, s.b) > 28 ? Math.max(s.a, s.b) + 2 : 30;
  let ticks = '';
  for (let c = 0; c <= len - 0.5; c++) ticks += `M${c} 0V${c % 5 ? 0.6 : 1.1}`;
  const shape = `<rect x="-.4" y="0" width="${n2(len + 0.8)}" height="2.4" rx=".3" class="ct-ruler"/><path d="${ticks}" class="ct-ticks"/>`;
  if (time <= 1) return `<g transform="translate(${n2(-s.a / 2)} ${n2(s.b / 2 + tall + 2)})">${shape}</g>`;
  const list = rectMarks(s.a, s.b, s.n, s.big);
  const m = list[Math.min(s.n - 1, Math.floor(walked))]!;
  // 角から、辺にそって。目もりが辺につくように、ケーキの外がわに当てる。
  const corner = ([[-s.a / 2, -s.b / 2], [s.a / 2, -s.b / 2], [s.a / 2, s.b / 2], [-s.a / 2, s.b / 2]] as Pt[])[m.side]!;
  const [x, y] = [m.x - s.a / 2, m.y - s.b / 2];
  const fade = clamp((2.2 - time) / 0.2);
  const inward = 24 / k;
  const [ix, iy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][m.side] as Pt;
  const tag = m.dist > 0.05 ? label(x + ix * inward * 1.3, y + iy * inward, `${round1(m.dist)}cm`, px, k) : '';
  return `<g opacity="${n2(fade)}"><g transform="translate(${n2(corner[0])} ${n2(corner[1])}) rotate(${m.side * 90}) scale(1 -1)">${shape}</g>${tag}</g>`;
}

/** 画面の場所から、ケーキの上の向き（ひとまわり=1）。ケーキの外なら null。寄りきった画面（time 1）で使う。 */
export function turnAt(s: State, room: Room, x: number, y: number): number | null {
  const R = s.d / 2;
  const near = Math.min(room.fit.w / (s.d + 3.4), room.fit.h / (s.d + 5));
  const dx = (x - room.fit.x - room.fit.w / 2) / near;
  const dy = (y - room.fit.y - room.fit.h / 2) / near + 0.6;
  const far = Math.hypot(dx, dy);
  if (far > R + 2 || far < R * 0.08) return null;
  return (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;
}
