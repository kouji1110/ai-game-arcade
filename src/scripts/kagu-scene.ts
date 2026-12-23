/**
 * The top view on /tools/kagu/: walls, the piece, and the move along its path.
 * The maths is in src/lib/kagu.ts; here it is only drawn.
 */
import { WALL, changeText, corners, travel, walls, type Kind, type Motion, type Pose, type Route, type StepResult } from '../lib/kagu';

const NS = 'http://www.w3.org/2000/svg';
type Attrs = Record<string, string | number>;

function el(tag: string, attrs: Attrs = {}, ...kids: SVGElement[]): SVGElement {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  node.append(...kids);
  return node;
}

const rect = (x: number, y: number, w: number, h: number, cls: string, rx = 0) =>
  el('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), rx, class: cls });
const line = (x1: number, y1: number, x2: number, y2: number, cls: string) => el('line', { x1, y1, x2, y2, class: cls });

/** A flat drawing seen from above, w wide and d deep, front toward +y. */
export function art(kind: Kind, w: number, d: number): SVGElement {
  const x = -w / 2;
  const y = -d / 2;
  const u = Math.min(w, d);
  const g = el('g');
  g.append(rect(x, y, w, d, 'kg-body', Math.min(u * 0.18, kind === 'mattress' ? 14 : 8)));
  if (kind === 'sofa') {
    const back = d * 0.3;
    const arm = Math.min(w * 0.11, 22);
    g.append(rect(x + 2, y + 2, w - 4, back - 2, 'kg-part', 6));
    g.append(rect(x + 2, y + back + 2, arm, d - back - 4, 'kg-part', 6));
    g.append(rect(x + w - arm - 2, y + back + 2, arm, d - back - 4, 'kg-part', 6));
    const seats = Math.max(1, Math.round((w - arm * 2) / 55));
    const seat = (w - arm * 2 - 8) / seats;
    for (let i = 0; i < seats; i++) g.append(rect(x + arm + 4 + i * seat + 1, y + back + 3, seat - 2, d - back - 7, 'kg-soft', 7));
  } else if (kind === 'fridge') {
    g.append(line(x, y + d * 0.82, x + w, y + d * 0.82, 'kg-line'));
    g.append(rect(x + w * 0.12, y + d * 0.89, w * 0.3, d * 0.07, 'kg-dark', 2));
    g.append(rect(x + w * 0.58, y + d * 0.89, w * 0.3, d * 0.07, 'kg-dark', 2));
    for (let i = 0; i < 3; i++) g.append(line(x + w * 0.2, y + d * (0.12 + i * 0.08), x + w * 0.8, y + d * (0.12 + i * 0.08), 'kg-line'));
  } else if (kind === 'shelf') {
    // Two side boards, and a row of books seen from their tops.
    g.append(rect(x + 2, y + 2, 5, d - 4, 'kg-part', 2), rect(x + w - 7, y + 2, 5, d - 4, 'kg-part', 2));
    let at = x + 10;
    for (let i = 0; at < x + w - 14; i++) {
      const bw = Math.min([9, 7, 11, 8, 6, 10][i % 6]!, x + w - 10 - at);
      const deep = d * [0.7, 0.62, 0.74, 0.56][i % 4]!;
      g.append(rect(at, y + d * 0.14, bw - 1.5, deep, ['kg-soft', 'kg-part', 'kg-soft', 'kg-dark', 'kg-part'][i % 5]!, 1.5));
      at += bw;
    }
  } else if (kind === 'mattress') {
    g.append(rect(x + 4, y + 4, w - 8, d - 8, 'kg-stitch', 8));
    const nx = Math.max(2, Math.round(w / 28));
    const ny = Math.max(1, Math.round(d / 28));
    for (let i = 1; i < nx; i++)
      for (let j = 1; j <= ny; j++) g.append(el('circle', { cx: x + (w * i) / nx, cy: y + (d * j) / (ny + 1), r: 1.8, class: 'kg-dark' }));
  } else if (kind === 'washer') {
    g.append(rect(x + 3, y + 3, w - 6, d * 0.18, 'kg-part', 3));
    g.append(el('circle', { cx: x + w * 0.76, cy: y + 3 + d * 0.09, r: d * 0.055, class: 'kg-dark' }));
    g.append(el('circle', { cx: 0, cy: d * 0.11, r: u * 0.34, class: 'kg-soft' }));
    g.append(el('circle', { cx: 0, cy: d * 0.11, r: u * 0.22, class: 'kg-part' }));
  } else {
    g.append(rect(x + 3, y + 3, w - 6, d * 0.55, 'kg-part', 4));
    const keys = y + d * 0.68;
    const kw = w - 12;
    g.append(rect(x + 6, keys, kw, d * 0.26, 'kg-soft', 2));
    const n = 21;
    for (let i = 1; i < n; i++) {
      g.append(line(x + 6 + (kw * i) / n, keys, x + 6 + (kw * i) / n, keys + d * 0.26, 'kg-line'));
      if (![0, 3].includes(i % 7)) g.append(rect(x + 6 + (kw * i) / n - kw / n / 3.4, keys, kw / n / 1.7, d * 0.15, 'kg-dark'));
    }
  }
  return g;
}

/** The piece in its own frame: the long edge along x. */
function piece(kind: Kind, step: StepResult): SVGElement {
  const { p, q, orient, long, short } = step.hold;
  if (orient === 'up') {
    const drawing = art(kind, p, q);
    if (q > p) drawing.setAttribute('transform', 'rotate(90)');
    return el('g', {}, drawing);
  }
  // Laid down or stood on end: another face is on top. Show it wrapped with two straps.
  const g = el('g', {}, rect(-long / 2, -short / 2, long, short, 'kg-body', Math.min(8, short * 0.2)));
  for (const s of [-0.26, 0.26]) g.append(rect(long * s - 3, -short / 2, 6, short, 'kg-part'));
  return g;
}

interface Seg {
  step: StepResult;
  motion: Motion;
  /** cm travelled up to each frame. */
  run: number[];
  from?: StepResult;
}

export interface Scene {
  set(kind: Kind, route: Route, steps: StepResult[], motions: Motion[]): void;
  go(index: number): void;
  playing(on?: boolean): boolean;
  refit(): void;
  destroy(): void;
}

export function createScene(
  svg: SVGSVGElement,
  say: (text: string) => void,
  moved: (index: number) => void,
  still: boolean,
): Scene {
  let kind: Kind = 'shelf';
  let route: Route;
  let segs: Seg[] = [];
  let index = 0;
  let t = 0;
  let play = !still;
  let raf = 0;
  let last = 0;
  let visible = true;
  let body: SVGElement;
  let inner: SVGElement;
  let marks: SVGElement;
  let ghosts: { node: SVGElement; at: number }[] = [];

  const stuck = (s: Seg) => s.step.verdict === 'no';
  /** Seconds: change of hold, the move, the rest at the end. */
  const times = (s: Seg) => {
    const change = s.from ? 1.3 : 0.25;
    const move = Math.min(6, Math.max(1.8, s.run[s.run.length - 1]! / 95));
    return { change, move, rest: stuck(s) ? 2.6 : 0.6 };
  };

  const poseAt = (s: Seg, dist: number): Pose => {
    const f = s.motion.frames;
    let i = 1;
    while (i < f.length - 1 && s.run[i]! < dist) i++;
    const a = f[i - 1]!;
    const b = f[i] ?? a;
    const span = s.run[i]! - s.run[i - 1]!;
    const u = span > 0 ? Math.min(1, Math.max(0, (dist - s.run[i - 1]!) / span)) : 1;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  };

  const bounds = (s: Seg): [number, number, number, number] => {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    const add = (x: number, y: number) => {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    };
    for (const p of s.motion.frames) for (const [x, y] of corners(p, s.step.hold.long, s.step.hold.short)) add(x, y);
    const id = s.step.id;
    if (id === 'corner') {
      add(-10, -10);
      add(route.corner.before + 30, route.corner.after + 30);
    } else if (id === 'room') {
      add(-route.room.width / 2 - 30, route.room.corridor + 10);
      add(route.room.width / 2 + 30, -60);
    } else {
      add(-route.door.width / 2 - 36, -WALL - 30);
      add(route.door.width / 2 + 36, 40);
    }
    return [x0 - 4, y0 - 4, x1 + 4, y1 + 4];
  };

  let unit = 1; // cm per CSS pixel
  const label = (x: number, y: number, text: string, cls = 'kg-label', size = 13) => {
    const node = el('text', { x, y, class: cls, 'font-size': size * unit });
    node.textContent = text;
    return node;
  };
  /** A measuring line with its number. */
  const measure = (x1: number, y1: number, x2: number, y2: number, text: string) => {
    const g = el('g', {}, line(x1, y1, x2, y2, 'kg-tape'));
    const k = 5 * unit;
    const flat = y1 === y2;
    for (const [x, y] of [
      [x1, y1],
      [x2, y2],
    ])
      g.append(flat ? line(x!, y! - k, x!, y! + k, 'kg-tape') : line(x! - k, y!, x! + k, y!, 'kg-tape'));
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const w = (text.length * 8 + 12) * unit;
    g.append(rect(cx - w / 2, cy - 10 * unit, w, 20 * unit, 'kg-tag', 10 * unit));
    g.append(label(cx, cy + 4.5 * unit, text, 'kg-num'));
    return g;
  };

  const draw = () => {
    const s = segs[index];
    if (!s) return;
    const box = svg.getBoundingClientRect();
    const W = box.width || 360;
    const H = box.height || 360;
    let [x0, y0, x1, y1] = bounds(s);
    // Room at the top for the verdict that sits on the picture.
    y0 -= (56 * (y1 - y0)) / (H - 56);
    unit = Math.max((x1 - x0) / W, (y1 - y0) / H);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    [x0, x1, y0, y1] = [cx - (W * unit) / 2, cx + (W * unit) / 2, cy - (H * unit) / 2, cy + (H * unit) / 2];
    svg.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);

    const floor = el('g', {}, rect(x0, y0, x1 - x0, y1 - y0, 'kg-floor'));
    const id = s.step.id;
    if (id === 'room') floor.append(rect(x0, y0, x1 - x0, -WALL - y0, 'kg-room'));
    if (id === 'door') floor.append(rect(x0, y0, x1 - x0, -WALL - y0, 'kg-room'));
    const wall = el('g');
    for (const [a, b, c, d] of walls(id, route)) {
      const [l, r, up, down] = [Math.max(a, x0 - 9), Math.min(c, x1 + 9), Math.max(b, y0 - 9), Math.min(d, y1 + 9)];
      if (r > l && down > up) wall.append(rect(l, up, r - l, down - up, 'kg-wall', 3));
    }

    const notes = el('g');
    const pad = 16 * unit;
    if (id === 'corner') {
      const { before: a, after: b } = route.corner;
      notes.append(measure(0, y1 - pad, a, y1 - pad, `${a}`));
      notes.append(measure(x1 - pad, 0, x1 - pad, b, `${b}`));
    } else {
      const d = id === 'door' ? route.door.width : route.room.width;
      notes.append(line(-d / 2, -WALL / 2, d / 2, -WALL / 2, 'kg-lintel'));
      notes.append(label(x0 + 10 * unit, -WALL - 10 * unit, id === 'door' ? '家の中' : '部屋', 'kg-place'));
      notes.append(label(x0 + 10 * unit, 22 * unit, id === 'door' ? '外' : '廊下', 'kg-place'));
      notes.append(measure(-d / 2, -WALL - 14 * unit, d / 2, -WALL - 14 * unit, `${d}`));
      if (id === 'room') {
        const c = route.room.corridor;
        notes.append(measure(x1 - pad, 0, x1 - pad, c, `${c}`));
      }
    }

    const { long, short } = s.step.hold;
    const trail = el('g');
    ghosts = [];
    const total = s.run[s.run.length - 1]!;
    const gap = Math.max(34, total / 9);
    for (let at = 0; at < total - gap / 2; at += gap) {
      const p = poseAt(s, at);
      const node = rect(-long / 2, -short / 2, long, short, 'kg-ghost', 5);
      node.setAttribute('transform', `translate(${p[0]} ${p[1]}) rotate(${p[2]})`);
      trail.append(node);
      ghosts.push({ node, at });
    }

    inner = el('g', {}, piece(kind, s.step));
    body = el('g', {}, inner);
    marks = el('g', { class: 'kg-marks' });
    for (const [x, y] of s.motion.marks) {
      const pts = Array.from({ length: 16 }, (_, i) => {
        const r = (i % 2 ? 7 : 17) * unit;
        const a = (i * Math.PI) / 8;
        return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`;
      }).join(' ');
      marks.append(el('polygon', { points: pts, class: 'kg-mark' }));
    }
    svg.replaceChildren(floor, wall, notes, trail, body, marks);
    frame();
  };

  const frame = () => {
    const s = segs[index];
    if (!s) return;
    const { change, move, rest } = times(s);
    const total = s.run[s.run.length - 1]!;
    const u = Math.min(1, Math.max(0, (t - change) / move));
    const eased = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    let dist = total * eased;
    const after = t - change - move;
    const bumping = stuck(s) && after >= 0;
    // Stuck: back off a little and knock again, three times.
    if (bumping && after < 1.8) dist = total - Math.min(total, 9) * Math.abs(Math.sin((after / 0.6) * Math.PI));
    const p = poseAt(s, dist);
    let shake = 0;
    if (bumping && after < 1.95 && after % 0.6 < 0.14) shake = Math.sin(after * 90) * 4 * unit;
    body.setAttribute('transform', `translate(${p[0] + shake} ${p[1]}) rotate(${p[2]})`);
    marks.classList.toggle('is-on', bumping || (still && !play && stuck(s)));
    for (const g of ghosts) g.node.classList.toggle('is-on', (still && !play) || g.at < dist - 6);
    // Change of hold: the outline morphs from the old faces to the new.
    if (s.from && t < change) {
      const k = Math.min(1, Math.max(0, (t - 0.25) / 0.8));
      const a = s.from.hold;
      const b = s.step.hold;
      inner.setAttribute('transform', `scale(${(a.long + (b.long - a.long) * k) / b.long} ${(a.short + (b.short - a.short) * k) / b.short})`);
      say(changeText(b.orient));
    } else {
      inner.removeAttribute('transform');
      say(bumping ? (s.step.reason === 'height' ? '高さがつかえる！' : 'つかえた！') : '');
    }
    return t >= change + move + rest;
  };

  const tick = (now: number) => {
    raf = 0;
    if (!play || !visible || !segs.length) return;
    t += Math.min(0.05, (now - last) / 1000);
    last = now;
    if (frame()) {
      // On to the next step; after the last (or where it stuck), from the top.
      index = stuck(segs[index]!) || index === segs.length - 1 ? 0 : index + 1;
      t = 0;
      draw();
      svg.animate([{ opacity: 0.25 }, { opacity: 1 }], 220);
      moved(index);
    }
    raf = requestAnimationFrame(tick);
  };
  const run = () => {
    if (raf || !play || !visible) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const seen = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    if (visible) run();
    else stop();
  });
  seen.observe(svg);

  /** When still, rest near the end so the whole road shows. */
  const rest = () => {
    const s = segs[index];
    if (!s) return;
    const { change, move } = times(s);
    t = change + move * (stuck(s) ? 1 : 0.55) + (stuck(s) ? 1.95 : 0);
  };

  return {
    set(k, r, steps, motions) {
      kind = k;
      route = r;
      segs = steps.map((step, i) => {
        const motion = motions[i]!;
        const run = [0];
        for (let n = 1; n < motion.frames.length; n++) run.push(run[n - 1]! + travel(motion.frames[n - 1]!, motion.frames[n]!, step.hold.long));
        const from = i && steps[i - 1]!.hold.orient !== step.hold.orient ? steps[i - 1] : undefined;
        return { step, motion, run, from };
      });
      index = 0;
      t = 0;
      if (!play) rest();
      draw();
      moved(0);
      run();
    },
    go(i) {
      index = Math.min(Math.max(0, i), segs.length - 1);
      t = 0;
      if (!play) rest();
      draw();
      moved(index);
      run();
    },
    playing(on) {
      if (on !== undefined) {
        if (on && !play) t = 0;
        play = on;
        if (on) run();
        else stop();
      }
      return play;
    },
    refit: draw,
    destroy() {
      stop();
      seen.disconnect();
    },
  };
}
