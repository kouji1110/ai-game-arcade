/**
 * The floor plan on /tools/kagu/: one whole house, and the piece on its way from the road into the room.
 * The maths is in src/lib/kagu.ts, the house in src/lib/kagu-house.ts; here it is only drawn.
 */
import { WALL, changeText, type Kind, type Motion, type Route, type StepId, type StepResult } from '../lib/kagu';
import { house, legs, poseAt, type House, type Leg, type Room } from '../lib/kagu-house';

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
  } else if (kind === 'desk') {
    // Its drawers on the right, a mat to write on, one leg at each corner.
    g.append(rect(x + w * 0.72, y + 3, w * 0.25, d - 6, 'kg-part', 4));
    for (let i = 1; i < 3; i++) g.append(line(x + w * 0.72, y + (d * i) / 3, x + w * 0.97, y + (d * i) / 3, 'kg-line'));
    g.append(rect(x + w * 0.16, y + d * 0.42, w * 0.42, d * 0.46, 'kg-soft', 4));
    for (const [a, b] of [[4, 4], [w - 11, 4], [4, d - 11], [w - 11, d - 11]] as const) g.append(rect(x + a, y + b, 7, 7, 'kg-dark', 2));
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

/** What a room looks like from above: only its floor, and one or two things that say which room it is. */
function furnish({ kind, at: [x0, y0, x1, y1] }: Room): SVGElement[] {
  const [w, h] = [x1 - x0, y1 - y0];
  const out = [rect(x0, y0, w, h, `kg-${kind}`)];
  // Things stand in a corner of 280 cm, however far the room goes on beyond the window.
  const small = w < 420 && h < 420;
  if (kind === 'tatami') {
    // Whole mats only: two lie one way, one stands beside them.
    const u = Math.min(w, h, 282) / 3;
    const [nx, ny] = [Math.min(12, Math.floor(w / u)), Math.min(12, Math.floor(h / u))];
    let d = '';
    for (let j = 0; j <= ny; j++) for (let i = (j + 1) % 2; i <= nx; i += 1) if ((i + j) % 3) d += `M${x0 + i * u} ${y0 + j * u}h${Math.min(u, x1 - x0 - i * u)}`;
    for (let i = 1; i <= nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 3 !== 1) d += `M${x0 + i * u} ${y0 + j * u}v${u}`;
    out.push(el('path', { d, class: 'kg-mat' }));
  } else if (kind === 'wood' || kind === 'hall' || kind === 'goal') {
    let d = '';
    if (kind === 'hall' ? w > h : true) for (let y = y0 + 22; y < Math.min(y1 - 4, y0 + 900); y += 22) d += `M${x0} ${y}H${x1}`;
    else for (let x = x0 + 22; x < x1 - 4; x += 22) d += `M${x} ${y0}V${y1}`;
    out.push(el('path', { d, class: 'kg-boards' }));
    if (kind === 'wood' && small) out.push(rect(x0 + w / 2 - 62, y0 + h / 2 - 40, 124, 80, 'kg-stuff', 8), ...[-1, 1].flatMap((s) => [-32, 32].map((x) => rect(x0 + w / 2 + x - 19, y0 + h / 2 + s * 62 - 17, 38, 34, 'kg-stuff', 8))));
  } else if (kind === 'bath' && small) {
    out.push(rect(x0 + 14, y0 + 14, Math.min(76, w - 28), Math.min(150, h - 28), 'kg-stuff', 18), rect(x0 + 24, y0 + 24, Math.min(56, w - 48), Math.min(130, h - 48), 'kg-water', 14));
  } else if (kind === 'kitchen' && small) {
    out.push(rect(x0, y0, w, 60, 'kg-stuff'), rect(x0 + 24, y0 + 12, 70, 36, 'kg-water', 6));
    for (const x of [130, 172]) out.push(el('circle', { cx: x0 + x, cy: y0 + 30, r: 14, class: 'kg-ring' }));
  }
  return out;
}

export interface Pill {
  id: StepId;
  field: string;
  text: string;
  /** In pixels of the picture. */
  x: number;
  y: number;
}
export interface Hooks {
  say(text: string, x: number, y: number): void;
  /** Another leg begins (or the way was chosen by hand). */
  moved(index: number): void;
  /** Where the numbers stand on the plan. */
  pills(list: Pill[]): void;
  /** The part of the picture that nothing lies over: how far from each edge, in pixels. */
  inset(): { left: number; top: number; right: number; bottom: number };
}
export interface Scene {
  set(kind: Kind, route: Route, steps: StepResult[], motions: Motion[]): void;
  go(index: number): void;
  playing(on?: boolean): boolean;
  refit(): void;
  destroy(): void;
}

export function createScene(svg: SVGSVGElement, hooks: Hooks, still: boolean): Scene {
  let kind: Kind = 'shelf';
  let route: Route;
  let plan: House | null = null;
  let road: Leg[] = [];
  let index = 0;
  let t = 0;
  let play = !still;
  let raf = 0;
  let last = 0;
  let visible = true;
  let unit = 1; // cm per CSS pixel
  let view = { x: 0, y: 0 };
  let body: SVGElement;
  let inner: SVGElement;
  let marks: SVGElement;
  let ghosts: { node: SVGElement; leg: number; at: number }[] = [];

  const stuck = (s: Leg) => s.step.verdict === 'no';
  const turned = (i: number) => i > 0 && !stuck(road[i - 1]!) && road[i - 1]!.step.hold.orient !== road[i]!.step.hold.orient;
  /** Seconds: turning it over, the move, the rest at the end. */
  const times = (i: number) => {
    const s = road[i]!;
    const end = i === road.length - 1;
    return { change: turned(i) ? 1.2 : i === 0 ? 0.3 : 0, move: Math.min(6, Math.max(1.2, s.run.at(-1)! / 115)), rest: stuck(s) ? 2.8 : end ? 1.6 : 0 };
  };

  const dress = () => {
    const s = road[index]!;
    const { p, q, orient, long, short } = s.step.hold;
    if (orient === 'up') {
      const drawing = art(kind, p, q);
      if (q > p) drawing.setAttribute('transform', 'rotate(90)');
      inner.replaceChildren(drawing);
      return;
    }
    // Laid down or stood on end: another face is on top. Show it wrapped with two straps.
    inner.replaceChildren(rect(-long / 2, -short / 2, long, short, 'kg-body', Math.min(8, short * 0.2)), ...[-0.26, 0.26].map((k) => rect(long * k - 3, -short / 2, 6, short, 'kg-part')));
  };

  const draw = () => {
    if (!plan || !road.length) return;
    const size = svg.getBoundingClientRect();
    const [W, H] = [size.width || 360, size.height || 480];
    const free = hooks.inset();
    const [x0, y0, x1, y1] = plan.box;
    const [fw, fh] = [Math.max(120, W - free.left - free.right), Math.max(120, H - free.top - free.bottom)];
    unit = Math.max((x1 - x0) / fw, (y1 - y0) / fh);
    view = { x: (x0 + x1) / 2 - (free.left + fw / 2) * unit, y: (y0 + y1) / 2 - (free.top + fh / 2) * unit };
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${W * unit} ${H * unit}`);
    const seen: [number, number, number, number] = [view.x, view.y, view.x + W * unit, view.y + H * unit];

    const ground = el('g', {}, rect(seen[0], seen[1], W * unit, H * unit, 'kg-out'));
    const front = plan.front ?? seen[3] + 50;
    ground.append(rect(seen[0] - 50, seen[1] - 50, W * unit + 100, front - seen[1] + 50, 'kg-wall'));
    if (plan.front !== null) {
      const door = plan.places.door!;
      const w = route.door.width;
      // Stepping stones up to the door.
      for (let i = 0; door.y + 14 + i * 62 < seen[3]; i++) ground.append(rect(door.x - w * 0.42 + (i % 2) * 8 - 4, door.y + 14 + i * 62, w * 0.84, 50, 'kg-stone', 14));
      for (const [dx, dy, r] of [[-w / 2 - 74, 58, 38], [w / 2 + 96, 78, 52], [w / 2 + 210, 60, 34], [-w / 2 - 190, 84, 50], [-w / 2 - 330, 60, 36], [w / 2 + 340, 84, 44]] as const) ground.append(el('circle', { cx: door.x + dx, cy: door.y + dy, r, class: 'kg-bush' }), el('circle', { cx: door.x + dx - r * 0.2, cy: door.y + dy - r * 0.2, r: r * 0.6, class: 'kg-leaf' }));
    }
    for (const r of plan.rooms) if (r.at[2] > seen[0] && r.at[0] < seen[2] && r.at[3] > seen[1] && r.at[1] < seen[3]) ground.append(...furnish(r));
    for (const g of plan.gaps) ground.append(rect(g.at[0], g.at[1], g.at[2] - g.at[0], g.at[3] - g.at[1], 'kg-gap'));

    const k = 5 * unit;
    for (const { from: [ax, ay], to: [bx, by] } of plan.spans) {
      const [tx, ty] = ay === by ? [0, k] : [k, 0];
      ground.append(el('path', { d: `M${ax} ${ay}L${bx} ${by}M${ax - tx} ${ay - ty}l${tx * 2} ${ty * 2}M${bx - tx} ${by - ty}l${tx * 2} ${ty * 2}`, class: 'kg-tape', 'stroke-width': 1.8 * unit }));
    }
    const goal = plan.rooms.find((r) => r.kind === 'goal')!.at;
    const name = el('text', { x: goal[0] + 14 * unit, y: Math.max(goal[1], seen[1]) + 28 * unit, 'font-size': 14 * unit, class: 'kg-name' });
    name.textContent = plan.places.room || !plan.places.corner ? '入れたい部屋' : '部屋';
    ground.append(name);

    const trail = el('g');
    ghosts = [];
    road.forEach((s, leg) => {
      const { long, short } = s.step.hold;
      if (leg && stuck(road[leg - 1]!)) return;
      const total = s.run.at(-1)!;
      for (let at = 0; at < total; at += Math.max(44, total / 8)) {
        const p = poseAt(s, at);
        const node = rect(-long / 2, -short / 2, long, short, 'kg-ghost', 5);
        node.setAttribute('transform', `translate(${p[0]} ${p[1]}) rotate(${p[2]})`);
        trail.append(node);
        ghosts.push({ node, leg, at });
      }
    });
    inner = el('g');
    body = el('g', {}, inner);
    marks = el('g', { class: 'kg-marks' });
    svg.replaceChildren(ground, trail, body, marks);
    enter();

    // The numbers, at the end of the line that each of them measures.
    const pills: Pill[] = plan.spans.map(({ id, field, from, to }) => {
      const level = from[1] === to[1];
      // The door of the room has its number on the side one comes from, so that it stays clear of the way in.
      const left = field === 'room.width' && level;
      const [x, y] = level ? (left ? [Math.min(from[0], to[0]), from[1]] : [Math.max(from[0], to[0]), from[1]]) : [from[0], Math.max(from[1], to[1])];
      const [group, key] = field.split('.') as [StepId, string];
      return { id, field, text: `${(route[group] as unknown as Record<string, number>)[key]}`, x: (x - view.x) / unit + (level ? (left ? -28 : 28) : 0), y: (y - view.y) / unit + (level ? 0 : 20) };
    });
    hooks.pills(pills);
  };

  /** Dress the piece and set the marks for the leg that begins. */
  const enter = () => {
    const s = road[index]!;
    dress();
    marks.replaceChildren(...s.marks.map(([x, y]) => el('polygon', {
      points: Array.from({ length: 16 }, (_, i) => {
        const r = (i % 2 ? 8 : 20) * unit;
        return `${x + r * Math.cos((i * Math.PI) / 8)},${y + r * Math.sin((i * Math.PI) / 8)}`;
      }).join(' '),
      class: 'kg-mark',
    })));
    frame();
  };

  const frame = () => {
    const s = road[index];
    if (!s) return false;
    const { change, move, rest } = times(index);
    const total = s.run.at(-1)!;
    const u = Math.min(1, Math.max(0, (t - change) / move));
    // One road: it only starts slowly at the beginning and stops slowly at the end.
    const [soft, hard] = [index === 0 || turned(index), rest > 0 || turned(index + 1 < road.length ? index + 1 : 0)];
    const eased = soft && hard ? (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2) : soft ? u ** 1.5 : hard ? 1 - (1 - u) ** 1.5 : u;
    let dist = total * eased;
    const after = t - change - move;
    const bumping = stuck(s) && after >= 0;
    // Stuck: back off a little and knock again, three times.
    if (bumping && after < 1.8) dist = total - Math.min(total, 9) * Math.abs(Math.sin((after / 0.6) * Math.PI));
    const p = poseAt(s, dist);
    const shake = bumping && after < 1.95 && after % 0.6 < 0.14 ? Math.sin(after * 90) * 4 * unit : 0;
    body.setAttribute('transform', `translate(${p[0] + shake} ${p[1]}) rotate(${p[2]})`);
    marks.classList.toggle('is-on', bumping);
    for (const g of ghosts) g.node.classList.toggle('is-on', (still && !play) || g.leg < index || (g.leg === index && g.at < dist - 6));
    let words = '';
    if (turned(index) && t < change) {
      // Another way to hold it: the outline goes over from the old faces to the new.
      const k = Math.min(1, Math.max(0, (t - 0.2) / 0.8));
      const [a, b] = [road[index - 1]!.step.hold, s.step.hold];
      inner.setAttribute('transform', `scale(${(a.long + (b.long - a.long) * k) / b.long} ${(a.short + (b.short - a.short) * k) / b.short})`);
      words = changeText(s.step.hold.orient);
    } else {
      inner.removeAttribute('transform');
      if (bumping) words = s.step.reason === 'height' ? '高さがひっかかった！' : 'ひっかかった！';
      else if (index === road.length - 1 && after >= 0) words = s.step.verdict === 'tight' ? 'ぎりぎり入った' : '入った！';
    }
    hooks.say(words, (p[0] - view.x) / unit, (p[1] - view.y) / unit);
    return t >= change + move + rest;
  };

  const tick = (now: number) => {
    raf = 0;
    if (!play || !visible || !road.length) return;
    t += Math.min(0.05, (now - last) / 1000);
    last = now;
    if (frame()) {
      // On to the next place; after the last (or where it stuck), from the road again.
      index = stuck(road[index]!) || index === road.length - 1 ? 0 : index + 1;
      t = 0;
      enter();
      hooks.moved(index);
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
  const seenBy = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    if (visible) run();
    else stop();
  });
  seenBy.observe(svg);

  /** When still, stand at the end of the leg so that the whole road shows. */
  const rest = () => {
    const { change, move } = times(index);
    t = change + move + (stuck(road[index]!) ? 1.96 : 0);
  };
  const go = (i: number) => {
    index = Math.min(Math.max(0, i), road.length - 1);
    t = 0;
    if (!play) rest();
    draw();
    hooks.moved(index);
    run();
  };

  return {
    set(k, r, steps, motions) {
      kind = k;
      route = r;
      plan = house(r, steps, motions);
      road = legs(plan, steps, motions);
      const no = road.findIndex(stuck);
      go(play ? 0 : no < 0 ? road.length - 1 : no);
    },
    go,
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
      seenBy.disconnect();
    },
  };
}
