/**
 * The card of 羊2027匹の年賀状 as a meadow one can walk up to: the flock comes in from both sides and becomes the big
 * sheep, a press goes nearer, and near by every sheep answers. Nothing is drawn while nothing moves.
 * The card that is saved is painted by nenga-draw.ts; this file only moves the same animals about.
 */
import { SHAPES, isFound, random, type Animal } from '../lib/nenga';
import { COLORS, drawAnimal, drawWords, type Card } from '../lib/nenga-draw';

export type Pick = { kind: 'near' } | { kind: 'found' } | { kind: 'sheep'; tone: Animal['tone'] } | { kind: 'none' };
export interface Meadow {
  /** `gather`: the flock walks in first. */
  show(card: Card, gather?: boolean): void;
  resize(): void;
  /** Card point under a point of the canvas (CSS pixels); what was pressed there. */
  press(x: number, y: number): Pick;
  /** One window further, or by so many CSS pixels. */
  walk(dx: number, dy: number): void;
  drag(dx: number, dy: number): void;
  back(): void;
  ring(on: boolean): void;
  /** Back to the whole card, and a wave of jumps from the one that was found. */
  cheer(): void;
  isNear(): boolean;
}

const WALK = 3300; // ms until the last one stands
const LINES: Record<Animal['tone'], string[]> = {
  field: ['草の役です', 'ふつうの羊です', 'となりもふつうです', 'わたしもさがしてます', '数えると、ねむくなりますよ', 'ここ、すみっこですか？'],
  wool: ['いま、毛の役です', 'ふつうの羊です', '白い役、当たりました', 'おなかのあたりです', 'メェ', '押すなら毛のところを'],
  dark: ['足の役です。たぶん', '顔の役かもしれません', '黒くぬられました', 'ふつうの羊です', '暗くてすみません'],
};

export function makeMeadow(canvas: HTMLCanvasElement, place: HTMLElement, still: boolean, settled: () => void, signal: AbortSignal): Meadow {
  const g = canvas.getContext('2d')!;
  let card: Card | null = null;
  let ratio = 1;
  let W = 0;
  let H = 0;
  let mid = { x: 0, y: 0 };
  let fit = 1;
  let half = { x: 0, y: 0 }; // of the place, CSS pixels
  let cam = { x: 0, y: 0, z: 1 };
  let goal = { x: 0, y: 0, z: 1 };
  let ringOn = false;
  let raf = 0;
  let last = 0;
  let walkFrom = 0; // performance.now() when the walk began; 0 = everybody stands
  let starts: { x: number; y: number; wait: number; time: number }[] = [];
  let waveFrom = 0;
  let lookUntil = 0; // the one just found is shown large first
  let hop: { i: number; at: number; text: string } | null = null;
  let said = 0;
  const sprites = new Map<string, HTMLCanvasElement>();

  const nearZ = () => Math.max(2.4, 34 / ((card?.flock.size ?? 24) * fit));
  /** One animal as a small picture, so that two thousand can move at once. */
  const sprite = (tone: Animal['tone'], left: boolean, px: number) => {
    const key = `${card!.color}/${tone}/${left}/${px}`;
    let s = sprites.get(key);
    if (!s) {
      s = document.createElement('canvas');
      s.width = s.height = Math.ceil(px * 1.3);
      drawAnimal(s.getContext('2d')!, card!.color, { x: s.width / 2, y: s.height / 2, tone, left }, px, null);
      sprites.set(key, s);
    }
    return s;
  };

  const clamp = (c: typeof cam) => {
    const { w, h } = SHAPES[card!.shape];
    const side = (at: number, size: number, view: number) => (view * 2 >= size ? size / 2 : Math.min(size - view, Math.max(view, at)));
    return { x: side(c.x, w, half.x / (fit * c.z)), y: side(c.y, h, half.y / (fit * c.z)), z: c.z };
  };
  const whole = () => {
    const { w, h } = SHAPES[card!.shape];
    return { x: w / 2, y: h / 2, z: 1 };
  };

  const paint = (now: number) => {
    if (!card) return;
    const { w, h } = SHAPES[card.shape];
    const { animals, odd, size } = card.flock;
    const k = fit * cam.z;
    const X = (x: number) => mid.x + (x - cam.x) * k;
    const Y = (y: number) => mid.y + (y - cam.y) * k;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = COLORS[card.color].hall;
    g.fillRect(0, 0, W, H);
    g.fillStyle = COLORS[card.color].ground;
    g.beginPath();
    g.roundRect(X(0), Y(0), w * k, h * k, 6);
    g.fill();
    g.save();
    g.setTransform(ratio * k, 0, 0, ratio * k, ratio * X(0), ratio * Y(0));
    drawWords(g, card);
    g.restore();

    const px = Math.max(8, Math.round((size * k * ratio) / 4) * 4);
    const box = (size * k * 1.3 * Math.ceil(px * 1.3)) / (px * 1.3);
    const o = animals[odd];
    const since = walkFrom ? now - walkFrom : Infinity;
    animals.forEach((a, i) => {
      let { x, y, left } = a;
      let lift = 0;
      if (since < WALK) {
        const s = starts[i];
        const t = Math.min(1, Math.max(0, (since - s.wait) / s.time));
        const e = 1 - (1 - t) ** 2;
        x = s.x + (a.x - s.x) * e;
        y = s.y + (a.y - s.y) * e;
        if (t < 1) {
          left = s.x > a.x;
          lift = Math.abs(Math.sin(t * s.time * 0.011 + i)) * 0.24 * (1 - t * t);
        }
      }
      if (waveFrom) {
        const t = (now - waveFrom - Math.hypot(a.x - o.x, a.y - o.y) * 0.9) / 420;
        if (t > 0 && t < 2) lift = Math.sin((t % 1) * Math.PI) * (t < 1 ? 0.95 : 0.4);
      }
      if (hop?.i === i) {
        const t = (now - hop.at) / 320;
        if (t < 1) lift = Math.sin(t * Math.PI) * 0.4;
      }
      const sx = X(x);
      const sy = Y(y - lift * size);
      if (sx < -box || sx > W + box || sy < -box || sy > H + box) return;
      // The odd one walks in like everybody else: it is nobody's business yet.
      if (i === odd && since >= WALK) drawAnimal(g, card!.color, { x: sx, y: sy, tone: a.tone, left }, size * k, card!.odd);
      else g.drawImage(sprite(a.tone, left, px), sx - box / 2, sy - box / 2, box, box);
    });

    if (ringOn) {
      const r = Math.max(20, size * k * 0.95);
      for (const [color, wide] of [['#fff', 9], ['#d8321f', 5]] as const) {
        g.strokeStyle = color;
        g.lineWidth = wide;
        g.beginPath();
        g.arc(X(o.x), Y(o.y), r, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // Near by the flock fills the window of the place only: title and buttons keep plain ground under them.
    if (cam.z > 1.05) {
      g.fillStyle = COLORS[card.color].hall;
      g.fillRect(0, 0, W, mid.y - half.y - 4);
      g.fillRect(0, mid.y + half.y + 4, W, H);
    }
    if (hop && now - hop.at < 1900) balloon(hop.text, X(animals[hop.i].x), Y(animals[hop.i].y) - size * k * 0.75);
  };

  const balloon = (text: string, x: number, y: number) => {
    g.font = `800 15px ${card!.sans}`;
    const wide = g.measureText(text).width + 26;
    const left = Math.min(mid.x + half.x - wide - 6, Math.max(mid.x - half.x + 6, x - wide / 2));
    g.fillStyle = '#ffffff';
    g.beginPath();
    y = Math.max(mid.y - half.y + 46, y);
    g.roundRect(left, y - 40, wide, 32, 16);
    g.moveTo(x - 7, y - 10);
    g.lineTo(x, y);
    g.lineTo(x + 7, y - 10);
    g.fill();
    g.fillStyle = '#14161a';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(text, left + 13, y - 23.5);
  };

  const tick = (now: number) => {
    raf = 0;
    if (!card) return;
    const dt = Math.min(50, now - last);
    last = now;
    if (lookUntil && now > lookUntil) {
      lookUntil = 0;
      goal = whole();
      if (!still) waveFrom = now + 400;
    }
    const pull = still ? 1 : 1 - Math.exp(-dt / 95);
    for (const key of ['x', 'y', 'z'] as const) cam[key] += (goal[key] - cam[key]) * pull;
    const far = Math.abs(goal.z - cam.z) > 0.004 || Math.hypot(goal.x - cam.x, goal.y - cam.y) * fit * cam.z > 0.4;
    if (!far) cam = { ...goal };
    let done = false;
    if (walkFrom && now - walkFrom >= WALK) {
      walkFrom = 0;
      done = true;
    }
    if (waveFrom && now - waveFrom > 2700) waveFrom = 0;
    if (hop && now - hop.at > 1900) hop = null;
    paint(now);
    if (done) settled();
    if (far || lookUntil || walkFrom || waveFrom || hop) go();
  };
  const go = () => {
    if (raf || signal.aborted) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  signal.addEventListener('abort', () => cancelAnimationFrame(raf));

  const measure = () => {
    const all = canvas.getBoundingClientRect();
    const p = place.getBoundingClientRect();
    ratio = Math.min(2, devicePixelRatio || 1);
    W = all.width;
    H = all.height;
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    mid = { x: p.left - all.left + p.width / 2, y: p.top - all.top + p.height / 2 };
    half = { x: p.width / 2, y: p.height / 2 };
    const { w, h } = SHAPES[card!.shape];
    fit = Math.min(p.width / w, p.height / h);
    sprites.clear();
  };

  return {
    show(next, gather = false) {
      const fresh = !card || card.shape !== next.shape;
      if (card?.flock !== next.flock) {
        lookUntil = 0;
        ringOn = false;
        hop = null;
      }
      card = next;
      if (fresh) {
        measure();
        goal = whole();
        cam = { ...goal };
      }
      if (gather && !still) {
        const { w } = SHAPES[card.shape];
        const rand = random(2027);
        const reach = Math.max(mid.x, W - mid.x) / fit;
        starts = card.flock.animals.map((a) => ({
          x: w / 2 + (rand() < 0.5 ? -1 : 1) * (reach + 40 + rand() * reach * 0.7),
          y: a.y + (rand() - 0.5) * 420,
          wait: rand() * 900,
          time: 1500 + rand() * 850,
        }));
        walkFrom = performance.now();
      } else if (gather) queueMicrotask(settled);
      go();
    },
    resize() {
      if (!card) return;
      measure();
      goal = goal.z > 1 ? clamp({ ...goal, z: nearZ() }) : whole();
      cam = { ...goal };
      go();
    },
    press(x, y) {
      if (!card || walkFrom || lookUntil) return { kind: 'none' };
      const at = { x: goal.x + (x - mid.x) / (fit * goal.z), y: goal.y + (y - mid.y) / (fit * goal.z) };
      const { w, h, top, bottom } = SHAPES[card.shape];
      if (at.x < 0 || at.x > w || at.y < top - 20 || at.y > h - bottom + 20) return { kind: 'none' };
      if (goal.z === 1) {
        goal = clamp({ ...at, z: nearZ() });
        go();
        return { kind: 'near' };
      }
      const { flock } = card;
      if (isFound(flock, at.x, at.y, Math.max(0.62, 20 / (flock.size * fit * goal.z)))) return { kind: 'found' };
      let best = 0;
      let d = Infinity;
      flock.animals.forEach((a, i) => {
        const e = Math.hypot(a.x - at.x, a.y - at.y);
        if (e < d && i !== flock.odd) [best, d] = [i, e];
      });
      if (d > flock.size * 1.2) return { kind: 'none' };
      const { tone } = flock.animals[best];
      hop = { i: best, at: performance.now(), text: LINES[tone][said++ % LINES[tone].length] };
      go();
      return { kind: 'sheep', tone };
    },
    walk(dx, dy) {
      goal = clamp({ x: goal.x + (dx * half.x * 1.5) / (fit * goal.z), y: goal.y + (dy * half.y * 1.5) / (fit * goal.z), z: goal.z });
      go();
    },
    drag(dx, dy) {
      goal = clamp({ x: goal.x - dx / (fit * goal.z), y: goal.y - dy / (fit * goal.z), z: goal.z });
      cam = { ...goal };
      go();
    },
    back() {
      goal = whole();
      go();
    },
    ring(on) {
      if (lookUntil) goal = whole();
      lookUntil = 0;
      ringOn = on;
      go();
    },
    cheer() {
      ringOn = true;
      hop = null;
      const o = card!.flock.animals[card!.flock.odd];
      goal = clamp({ x: o.x, y: o.y, z: nearZ() * 2.6 });
      lookUntil = performance.now() + 1500;
      go();
    },
    isNear: () => goal.z > 1 && !lookUntil,
  };
}
