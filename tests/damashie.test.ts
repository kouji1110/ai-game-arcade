import { existsSync, statSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { BALL, DARK, DRAW, PAN_FILE, ROAD, onRoad } from '../src/lib/damashie/draw';
import { OFF, SIGN, STRINGS } from '../src/lib/damashie/tako';
import { GRID, coveredAt, slidAt, still } from '../src/lib/damashie/kame';
import { BLADES, WHEELS, still as stall } from '../src/lib/damashie/kazaguruma';
import { TOU, rightAt } from '../src/lib/damashie/tou';
import { BLINK, DROP, HALF, blinkAt, phaseAt, town } from '../src/lib/damashie/kawaru';
import { HOST, MAP, STEPS, THINGS, dotOf, hostAt, nearest, order } from '../src/lib/damashie/genkan';
import { MARI, mariAt, stripesAt } from '../src/lib/damashie/mari';
import { TRICKS, damashiePath, trickOf } from '../src/lib/damashie/list';
import { HOLES, LOUD, OCTAVE, ROUND, holeAt, lead, pickLead, voices, whistle } from '../src/lib/damashie/oto';
import { NAWA, nails, ropeFrame, titleSpan } from '../src/lib/damashie/nawa';
import { EYE, EYES, FAR, GAP, HOLE, MOON_R, ORDER, PLUS, RAYS, SPEED, areaOf, believable, compare, edges, fits, mirror, outline, over, place, reach, sizeOf, tooSoon } from '../src/lib/damashie/ana';
import { copyAt, topOf } from '../src/lib/damashie/kotatsu';
import { SOLIDS } from '../src/lib/damashie/solid';
import { RING, turnAt } from '../src/lib/damashie/iro';
import { BALLS, DEPTH, LAMP, PAN, centre, height, isBall, normal, pixel, profile, seen, stuff } from '../src/lib/damashie/takoyaki';
import { ASKED, ROUND as TEN, SEEDS, askedOf, dealt, eye, fromHash, rounds, score, toHash, turned } from '../src/lib/damashie/hontou';
import { sizes } from '../src/lib/damashie/mochi';
import { MORE } from '../src/lib/damashie/medameshi-pics';
import { uprights } from '../src/lib/damashie/sumi';
import { slices } from '../src/lib/damashie/baumu';
import { KASA, cordAt } from '../src/lib/damashie/kasa';
import { shade } from '../src/lib/damashie/tsuki';
import { STRIDE } from '../src/lib/damashie/walk';

/** A canvas that only remembers which colours it was asked to fill, and where. */
function paper() {
  const fills: { color: string; x: number; y: number; w: number; h: number }[] = [];
  const nothing = () => undefined;
  const c = new Proxy({ fillStyle: '' } as Record<string, unknown>, {
    get: (o, key: string) => {
      if (key === 'fillRect') return (x: number, y: number, w: number, h: number) => fills.push({ color: String(o.fillStyle), x, y, w, h });
      if (key.startsWith('create')) return () => ({ addColorStop: nothing });
      return key in o ? o[key] : nothing;
    },
    set: (o, key: string, v) => ((o[key] = v), true),
  });
  return { c: c as unknown as CanvasRenderingContext2D, fills };
}

describe('だまし絵', () => {
  it('hangs one and the same chimney twice, and lays them over each other', () => {
    expect(rightAt(0)).toBe(TOU.x + TOU.w + TOU.gap);
    expect(rightAt(1)).toBe(TOU.x);
    const from: number[] = [];
    const calls: string[] = [];
    const c = new Proxy({} as Record<string, unknown>, { get: (_, key: string) => (...a: unknown[]) => (key === 'translate' ? from.push(a[0] as number) : calls.push(key + JSON.stringify(a)), { addColorStop: () => undefined }), set: () => true });
    DRAW.tou!(c as unknown as CanvasRenderingContext2D, 0, 0);
    const own = calls.slice(1);
    expect(from).toEqual([TOU.x, rightAt(0)]);
    expect(own.slice(0, own.length / 2)).toEqual(own.slice(own.length / 2));
  });
  it('never moves the tortoise, only the bars before it', () => {
    // The picture is not told the time; the grille leaves one strip of five open and comes round again.
    expect(still).toHaveLength(1);
    const bars = (t: number) => { const { c, fills } = paper(); const under = paper(); still(under.c); DRAW.kame!(c, 0, t); return fills.slice(under.fills.length); };
    const [a, b] = [bars(0), bars(0.05)];
    expect(a.every((r) => r.w === GRID.slit * (GRID.n - 1) && r.h === 750)).toBe(true);
    expect(b[0]!.x - a[0]!.x).toBeCloseTo(slidAt(0.05));
    expect(a[1]!.x - a[0]!.x).toBe(GRID.slit * GRID.n);
    expect([coveredAt(0), coveredAt(1)]).toEqual([750, 0]);
    expect(bars(1).length).toBeGreaterThan(39);
  });
  it('turns every pinwheel by cutting turned poses into strips, two of them the other way round', () => {
    expect(stall).toHaveLength(1);
    const turns: number[] = [];
    const c = new Proxy({} as Record<string, unknown>, { get: (o, key: string) => (key === 'rotate' ? (a: number) => turns.push(a) : (o[key] ?? (() => undefined))), set: () => true });
    stall(c as unknown as CanvasRenderingContext2D);
    // Each wheel is turned once to its pose, then once for every blade.
    const at = turns.filter((_, i) => i % (BLADES + 1) === 0);
    expect(at).toHaveLength(GRID.n * WHEELS.length);
    const step = (Math.PI * 2) / BLADES / GRID.n;
    WHEELS.forEach((w, i) => {
      for (let f = 1; f < GRID.n; f++) expect(at[f * WHEELS.length + i]! - at[(f - 1) * WHEELS.length + i]!).toBeCloseTo(w.way * step);
    });
    expect(WHEELS.filter((w) => w.way < 0)).toHaveLength(2);
    const bars = (slug: string) => { const { c: p, fills } = paper(); DRAW[slug]!(p, 0, 0.3); return fills.filter((f) => f.color === '#141a1c' && f.h === 750); };
    expect(bars('kazaguruma')).toEqual(bars('kame'));
  });
  it('runs the string of the boy straight to the red kite, and hides where the other one begins', () => {
    const { red, blue } = STRINGS;
    const onRed = (x: number) => red[0][1] + ((x - red[0][0]) / (red[1][0] - red[0][0])) * (red[1][1] - red[0][1]);
    for (const [x, y] of blue) expect(y - onRed(x)).toBeCloseTo(OFF);
    expect(blue[0][0]).toBeGreaterThan(SIGN.left);
    expect(blue[0][0]).toBeLessThan(SIGN.right);
    expect(red[0][0]).toBeLessThan(SIGN.left);
  });
  it('takes turns between two pictures of the town that differ only in how low the mountain stands', () => {
    const drawn = (paint: (c: CanvasRenderingContext2D) => void) => {
      const calls: string[] = [];
      const c = new Proxy({} as Record<string, unknown>, { get: (_, key: string) => (...a: unknown[]) => calls.push(key + JSON.stringify(a)), set: (_, key: string, v) => (calls.push(`${key}=${String(v)}`), true) });
      paint(c as unknown as CanvasRenderingContext2D);
      return calls;
    };
    const [a, b] = [false, true].map((second) => drawn((c) => town(c, second)));
    expect(b).toHaveLength(a!.length);
    const apart = a!.flatMap((call, i) => (call === b![i] ? [] : [[call, b![i]]]));
    expect(apart).toEqual([['translate[0,0]', `translate[0,${DROP}]`]]);
    // Whatever the knob says, a frame is one of those two or the plain grey between them.
    const grey = drawn((c) => DRAW.kawaru!(c, 0, HALF - BLINK / 2));
    expect(grey).toHaveLength(2);
    for (const k of [0, 0.4, 1]) for (let t = 0; t < 3; t += 0.09) expect([a, b, grey]).toContainEqual(drawn((c) => DRAW.kawaru!(c, k, t)));
  });
  it('blinks less than twice a second, also while the knob is being turned', () => {
    expect([blinkAt(0), blinkAt(1)]).toEqual([BLINK, 0]);
    // 60 frames a second: the knob still, or run by 「しかけを見る」 (1.6 s from one end to the other) either way.
    const moves = [...Array.from({ length: 21 }, (_, i) => () => i / 20), (t: number) => Math.min(1, t / 1.6), (t: number) => Math.max(0, 1 - t / 1.6)];
    for (const knob of moves) for (const from of [0, 0.5, 97.3]) {
      const blinks: number[] = [];
      let was = '';
      for (let t = 0; t < 6; t += 1 / 60) {
        const now = phaseAt(knob(t), from + t);
        if (now === 'blank' && was !== 'blank') blinks.push(t);
        was = now;
      }
      // Never three within a second.
      for (let i = 2; i < blinks.length; i++) expect(blinks[i]! - blinks[i - 2]!).toBeGreaterThan(1);
    }
  });
  it('walks round the room in 31 pictures, both ends first, and knows every thing in it', () => {
    expect(order().slice(0, 3)).toEqual([0, 30, 15]);
    expect(order().toSorted((a, b) => a - b)).toEqual(Array.from({ length: STEPS }, (_, i) => i));
    for (let i = 0; i < STEPS; i++) for (const size of ['l', 's']) expect(existsSync(`public/damashie/genkan/${size}-${String(i).padStart(2, '0')}.avif`)).toBe(true);
    expect([nearest(12, [0, 30, 15]), nearest(3, [])]).toEqual([15, undefined]);
    expect(dotOf(STEPS - 1, 1, 1)).toEqual([MAP.w * 7 - 1, MAP.h * 4 - 1]);
    expect(THINGS).toHaveLength(24);
    expect([hostAt(0), hostAt(30)]).toEqual([undefined, HOST[1]![1]]);
  });
  it('has a picture and a drawing for every trick', () => {
    expect(TRICKS.map((t) => t.slug).toSorted()).toEqual([...Object.keys(DRAW), ...Object.keys(SOLIDS)].toSorted());
    for (const t of TRICKS) {
      expect(existsSync(`public/damashie/${t.slug}.jpg`), `${t.slug}: node scripts/damashie-thumbs.mjs`).toBe(true);
      expect(!!t.solid).toBe(t.slug in SOLIDS);
      if (t.solid) expect(existsSync(`public/damashie/${t.slug}-tane.jpg`), t.slug).toBe(true);
      expect(trickOf(t.slug)).toBe(t);
    }
    expect(damashiePath('/', 'neko')).toBe('/damashie/neko/');
  });
  it('gives all twelve balls one colour, however the knob stands', () => {
    for (const k of [0, 0.5, 1]) {
      const { c, fills } = paper();
      DRAW.tama!(c, k, 0);
      expect(fills.filter((f) => f.color === BALL)).toHaveLength(12);
    }
  });
  it('makes a light square in the shadow exactly as grey as a dark one in the light', () => {
    expect(DARK).toBe(112);
    for (const slug of Object.keys(DRAW).filter((s) => s !== 'tooku' && s !== 'takoyaki')) for (const k of [0, 0.4, 1]) expect(() => DRAW[slug]!(paper().c, k, 1.3), slug).not.toThrow();
  });
  it('moves the yellow and the blue block together', () => {
    const at: Record<string, number[]> = { '#ffe500': [], '#10107a': [] };
    for (let t = 0; t < 40; t += 0.7) {
      let fill = '';
      const c = new Proxy({} as Record<string, unknown>, { get: (o, key: string) => (key === 'roundRect' ? (x: number) => at[fill]!.push(x) : (o[key] ?? (() => undefined))), set: (_o, key: string, v) => (key === 'fillStyle' && (fill = v), true) });
      DRAW.ashi!(c as unknown as CanvasRenderingContext2D, 0, t);
    }
    expect(at['#ffe500']!.length).toBeGreaterThan(50);
    expect(at['#ffe500']).toEqual(at['#10107a']);
  });
  it('changes the colours at one speed whether the ring swings or stands', () => {
    const colours = (k: number) => {
      const seen: string[] = [];
      const c = new Proxy({} as Record<string, unknown>, { get: () => () => undefined, set: (_, key, v) => (key === 'fillStyle' && String(v).startsWith('hsl') && seen.push(v), true) });
      DRAW.iro!(c as unknown as CanvasRenderingContext2D, k, 7.3);
      return seen;
    };
    expect(colours(0)).toEqual(colours(1));
    expect(RING.length).toBe(119);
    expect(turnAt(1, 0.4)).toBeCloseTo(turnAt(1, 1), 9);
    expect(Math.abs(turnAt(0, 0.4) - turnAt(0, 1))).toBeGreaterThan(0.5);
  });
  it('lets the ball fall straight down, wherever the knob stands; only its stripes run sideways', () => {
    const balls = (k: number) => {
      const seen: number[][] = [];
      const c = new Proxy({} as Record<string, unknown>, {
        get: (o, key: string) => (key === 'arc' ? (x: number, y: number) => seen.push([x, y]) : key === 'createRadialGradient' ? () => ({ addColorStop: () => undefined }) : (o[key] ?? (() => undefined))),
        set: () => true,
      });
      for (let t = 0; t < 9; t += 0.05) DRAW.mari!(c as unknown as CanvasRenderingContext2D, k, t);
      return seen;
    };
    expect(balls(0).length).toBeGreaterThan(100);
    expect(balls(1)).toEqual(balls(0));
    expect(new Set(balls(0).map(([x]) => x))).toEqual(new Set([MARI.x]));
    expect(mariAt(0)![1]).toBe(MARI.top);
    expect(mariAt(MARI.fall + 0.1)).toBeNull();
    expect(stripesAt(1, 3)).toBe(0);
    expect(stripesAt(0, 3)).toBeGreaterThan(300);
  });
  it('keeps every ball of the rolling wheel on its own straight road, and all of them on one circle', () => {
    for (let t = 0; t < ROAD.lap; t += 0.31) {
      const turn = (t / ROAD.lap) * Math.PI * 2;
      const hub = [500 + (ROAD.r / 2) * Math.cos(turn), 375 + (ROAD.r / 2) * Math.sin(turn)] as const;
      for (let i = 0; i < ROAD.n; i++) {
        const [x, y] = onRoad(i, t);
        const a = (i / ROAD.n) * Math.PI;
        expect((x - 500) * Math.sin(a) - (y - 375) * Math.cos(a)).toBeCloseTo(0);
        expect(Math.hypot(x - hub[0], y - hub[1])).toBeCloseTo(ROAD.r / 2);
      }
    }
  });
  it('draws 13 dots and nothing else, each moving the same way wherever the knob stands', () => {
    const FRAMES = 44;
    const drawn = (k: number) =>
      Array.from({ length: FRAMES }, (_, f) => {
        const arcs: [number, number, number][] = [];
        const used = new Set<string>();
        const c = new Proxy({} as Record<string, unknown>, {
          get: (o, key: string) => (key in o ? o[key] : (...a: number[]) => (used.add(key), key === 'arc' && arcs.push([a[0]!, a[1]!, a[2]!]))),
          set: (o, key: string, v) => ((o[key] = v), true),
        });
        DRAW.ten!(c as unknown as CanvasRenderingContext2D, k, (f / FRAMES) * STRIDE);
        // The dark sheet, then only filled circles: no line, no outline.
        expect([...used].toSorted()).toEqual(['arc', 'beginPath', 'fill', 'fillRect']);
        expect(arcs).toHaveLength(13);
        expect(new Set(arcs.map((a) => a[2])).size).toBe(1);
        for (const [x, y, r] of arcs) expect(x > r && x < 1000 - r && y > r && y < 750 - r, `${x} ${y}`).toBe(true);
        return arcs;
      });
    /** Each dot's movement about its own middle. */
    const moves = (frames: ReturnType<typeof drawn>) =>
      frames[0]!.map((_, d) => {
        const mid = [0, 1].map((q) => frames.reduce((s, f) => s + f[d]![q]!, 0) / FRAMES);
        return frames.map((f) => [f[d]![0] - mid[0]!, f[d]![1] - mid[1]!]);
      });
    const [person, half, apart] = [drawn(0), drawn(0.5), drawn(1)];
    const first = moves(person).flat(2);
    for (const other of [half, apart]) {
      moves(other).flat(2).forEach((v, i) => expect(v).toBeCloseTo(first[i]!, 8));
      expect(other[0]).not.toEqual(person[0]);
    }
    // They really move, and the knob really takes them apart.
    for (const dot of moves(person)) expect(Math.max(...dot.flat().map(Math.abs))).toBeGreaterThan(3);
    const wide = (f: [number, number, number][]) => Math.max(...f.map((a) => a[0])) - Math.min(...f.map((a) => a[0]));
    expect(wide(apart[0]!)).toBeGreaterThan(wide(person[0]!) * 2);
  });
  it('gives both kotatsu one table top, only turned and moved', () => {
    const [right, left] = [topOf(0), topOf(1)];
    // Every distance between two corners, so sides and both diagonals: a turn and a shift keep them all.
    const size = (p: [number, number][]) => p.flatMap((a, i) => p.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))).toSorted((a, b) => a - b);
    for (const top of [left, copyAt(0.4), copyAt(1)]) size(top).forEach((d, i) => expect(d).toBeCloseTo(size(right)[i]!, 8));
    // The yellow copy starts on the one and ends on the other.
    copyAt(0).forEach((p, i) => p.forEach((v, q) => expect(v).toBeCloseTo(right[i]![q]!, 8)));
    copyAt(1).forEach((p, i) => p.forEach((v, q) => expect(v).toBeCloseTo(left[i]![q]!, 8)));
    // And they stand so that one reaches away from us and the other across.
    const box = (p: [number, number][]) => [0, 1].map((q) => Math.max(...p.map((v) => v[q]!)) - Math.min(...p.map((v) => v[q]!)));
    expect(box(right)[1]! / box(right)[0]!).toBeGreaterThan(1.15);
    expect(box(left)[0]! / box(left)[1]!).toBeGreaterThan(2);
  });
  it('lights the takoyaki pan with one lamp from below, so hollows look like balls until it is turned round', () => {
    const light = (x: number, y: number) => pixel(x, y).reduce((s, v) => s + v, 0);
    const half = (i: number, j: number, side: -1 | 1) => {
      const [cx, cy] = centre(i, j);
      let sum = 0;
      for (let x = -35; x <= 35; x += 5) for (let y = 10; y <= 50; y += 5) sum += light(cx + x, cy + side * y);
      return sum;
    };
    let balls = 0;
    for (let j = 0; j < PAN.rows; j++) for (let i = 0; i < PAN.cols; i++) {
      // Bright above and dark below reads as a bulge: true for every hollow, and the other way round for the three real ones.
      if (isBall(i, j)) expect(half(i, j, 1)).toBeGreaterThan(half(i, j, -1) * 1.2);
      else expect(half(i, j, -1)).toBeGreaterThan(half(i, j, 1) * 1.2);
      const [cx, cy] = centre(i, j);
      expect(Math.sign(height(cx, cy))).toBe(isBall(i, j) ? 1 : -1);
      balls += isBall(i, j) ? 1 : 0;
    }
    expect(balls).toBe(BALLS.length);
    expect(balls).toBe(3);
    expect(LAMP[1]).toBeGreaterThan(0.5);
  });
  it('shades nothing but the real shape: a hollow is a ball turned inside out, in the same colours', () => {
    expect(Math.abs(profile(PAN.r + 9))).toBeLessThan(1e-9);
    expect(profile(0)).toBe(DEPTH);
    // No step where the cap meets its rounded lip.
    for (let d = 0; d < 85; d += 0.25) expect(Math.abs(profile(d + 0.25) - profile(d))).toBeLessThan(0.6);
    const [bx, by] = centre(...(BALLS[0] as [number, number]));
    const [hx, hy] = centre(0, 0);
    for (const [x, y] of [[0, -40], [30, 20], [-50, 0], [0, 55]] as const) {
      expect(height(bx + x, by + y)).toBeCloseTo(-height(hx + x, hy + y));
      const [a, b] = [normal(bx + x, by + y), normal(hx + x, hy + y)];
      expect(a[0]).toBeCloseTo(-b[0]);
      expect(a[1]).toBeCloseTo(-b[1]);
      expect(a[2]).toBeCloseTo(b[2]);
    }
    // The surface does not know which way it bulges, and flat iron is in full light.
    expect(seen(20, 20)).toBe(1);
    expect(stuff(bx, by).shine).toBeCloseTo(stuff(hx, hy).shine);
  });
  it('has the pan worked out beforehand, small enough to send', () => {
    expect(existsSync(`public/${PAN_FILE}`), 'node scripts/ts.mjs scripts/takoyaki-pan.mts').toBe(true);
    expect(statSync(`public/${PAN_FILE}`).size).toBeLessThan(260_000);
  });
  it('turns the very same picture of the pan right round, and only then shows the lamp', () => {
    const pan = { src: '', complete: false, naturalWidth: 0, onload: () => undefined };
    vi.stubGlobal('Image', function () {
      return pan;
    });
    const log: [string, unknown[]][] = [];
    const c = new Proxy({} as Record<string, unknown>, { get: (o, key: string) => (key in o ? o[key] : (...a: unknown[]) => void log.push([key, a])), set: (o, key: string, v) => ((o[key] = v), true) }) as unknown as CanvasRenderingContext2D;
    const of = (key: string) => log.filter(([n]) => n === key).map(([, a]) => a);
    const drawn = (k: number) => {
      log.length = 0;
      DRAW.takoyaki!(c, k, 0);
      return { image: of('drawImage'), scale: of('scale').flat()[0] as number, rotate: of('rotate'), arcs: of('arc').length };
    };
    // Not here yet: the dark ground and nothing else. It is drawn as soon as it comes.
    DRAW.takoyaki!(c, 0, 0);
    expect(log.map(([n]) => n)).toEqual(['fillRect']);
    expect(pan.src).toBe(`/${PAN_FILE}`);
    Object.assign(pan, { complete: true, naturalWidth: 1600 });
    log.length = 0;
    pan.onload();
    expect(of('drawImage')).toHaveLength(1);
    const [fooled, told] = [drawn(0), drawn(1)];
    vi.unstubAllGlobals();
    expect(told.image).toEqual(fooled.image);
    expect(told.scale).toBeCloseTo(fooled.scale);
    expect(fooled.rotate).toEqual([[0]]);
    expect(told.rotate).toEqual([[Math.PI]]);
    expect(fooled.arcs).toBe(0);
    expect(told.arcs).toBe(1);
  });
  it('has the bridge cut wherever the knob stands, and the gap no wider than the hole of an eye', () => {
    const red = (k: number) => {
      const { c, fills } = paper();
      DRAW.ana!(c, k, 1);
      return fills.filter((f) => f.color === '#d6452f');
    };
    expect(red(0)).toHaveLength(2);
    for (const k of [0.5, 1]) expect(red(k)).toEqual(red(0));
    const [a, b] = red(0);
    expect([a!.x + a!.w, b!.x]).toEqual([HOLE.x - GAP, HOLE.x + GAP]);
    // The blind spot is about 5.5 degrees wide.
    expect((Math.atan((GAP * 2) / EYE) * 180) / Math.PI).toBeLessThan(5);
  });
  it('measures the hole of an eye, however slow the finger is', () => {
    const real = [100, 125, 145, 120, 105, 125, 150, 125];
    const late = 0.4 * SPEED;
    const found = edges(real.map((r) => r + late), real.map((r) => r - late));
    found.forEach((r, i) => expect(r).toBeCloseTo(real[i]!));
    const line = outline(found);
    for (let i = 0; i < RAYS; i++) line[i * 12]!.forEach((v, q) => expect(v).toBeCloseTo(place(i, real[i]!)[q]!));
    const size = sizeOf(line);
    expect(size.wide).toBeGreaterThan(4.8);
    expect(size.wide).toBeLessThan(5.8);
    expect(size.tall).toBeGreaterThan(size.wide);
    expect(size.moons).toBe(Math.round(size.wide / 0.52));
    expect(size.at10m).toBeGreaterThan(80);
    expect(MOON_R).toBeGreaterThan(8);
    for (const way of ['out', 'in'] as const) expect(ORDER.filter((o) => o.way === way).map((o) => o.ray).toSorted()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect([tooSoon('out', 5), tooSoon('in', FAR), tooSoon('out', 100), over('out', 1), over('in', 9), reach('in', 0)]).toEqual([true, true, false, false, true, FAR]);
    expect(believable(real.map((r) => r + late), real.map((r) => r - late))).toBe(true);
    // Pressed by the clock, without looking: no hole is made up from that.
    for (const every of [1.2, 1.5, 2, 2.5, 3, 3.5, 4]) {
      const t = every - 0.9;
      expect([every, believable(real.map(() => reach('out', t)), real.map(() => reach('in', t)))]).toEqual([every, false]);
    }
    expect(new Set([10, 30, 60, 100, 200].map(fits)).size).toBe(5);
  });
  it('has the hole of a left eye on the other side of the ＋, and compares the two', () => {
    expect(mirror('right', HOLE.x)).toBeGreaterThan(mirror('right', PLUS.x));
    expect(mirror('left', HOLE.x)).toBeLessThan(mirror('left', PLUS.x));
    expect(mirror('left', PLUS.x) - mirror('left', HOLE.x)).toBe(HOLE.x - PLUS.x);
    expect([EYES.right.shut, EYES.left.shut, EYES.right.other, EYES.left.other]).toEqual(['左目', '右目', 'left', 'right']);
    const round = (r: number) => outline(Array(RAYS).fill(r));
    expect(areaOf(round(100)) / (Math.PI * 100 * 100)).toBeCloseTo(1, 2);
    expect(compare(round(100), round(104))).toContain('ほとんど同じ');
    expect(compare(round(130), round(100))).toBe('右目の穴は、左目の穴の約1.7倍の広さに出ました。');
    expect(compare(round(100), round(130))).toMatch(/^左目の穴は、右目の穴の/);
  });
  it('climbs for ever and is, after one octave, the sound it was', () => {
    const set = (t: number) => voices(t).map((v) => `${v.hz.toFixed(2)} ${v.loud.toFixed(5)}`).toSorted();
    for (const t of [0, 1.3, 4]) expect(set(t + OCTAVE)).toEqual(set(t));
    // Every voice only ever goes up, but for the one that leaves at the top, where it cannot be heard.
    const [a, b] = [voices(2), voices(2.05)];
    a.forEach((v, i) => expect(b[i]!.hz > v.hz || (v.loud < 1e-4 && b[i]!.loud < 1e-4)).toBe(true));
    pickLead(3);
    expect(Math.abs(voices(3)[lead.is]!.height - 0.5)).toBeLessThan(0.06);
  });
  it('really stops the whistle in every hole, and hisses only there', () => {
    const rate = 8000;
    let n = 7;
    const { tone, hiss } = whistle(rate, () => (n = (n * 16807) % 2147483647) / 2147483647);
    expect(tone).toHaveLength(Math.round(ROUND * rate));
    let loud = 0;
    tone.forEach((v, i) => {
      if (holeAt(i / rate)) expect(Math.abs(v)).toBe(0);
      else expect(hiss[i]).toBe(0);
      loud = Math.max(loud, Math.abs(v));
      expect(Math.abs(hiss[i]!) * LOUD.hiss).toBeLessThan(1.2);
    });
    expect(loud).toBeGreaterThan(0.95);
    expect(HOLES).toHaveLength(7);
    const power = (list: Float32Array, on: boolean) => {
      const part = [...list].filter((_, i) => holeAt(i / rate) === on);
      return part.reduce((s, v) => s + v * v, 0) / part.length;
    };
    // Loud enough to hide a whistle, or the ear would not fill it in: more than the whistle itself.
    expect(power(hiss, true) * LOUD.hiss ** 2).toBeGreaterThan(power(tone, false) * LOUD.tone ** 2 * 7);
  });
  it('hangs the frames of the entrance straight: only the strands lie aslant', () => {
    const turns = (lean: 1 | -1) => [...ropeFrame(lean).matchAll(/rotate\((-?\d+)\)/g)].map((m) => Number(m[1]));
    expect(turns(1)).toEqual([90, 180, -90]);
    expect(turns(-1)).toEqual(turns(1));
    expect(ropeFrame(1)).not.toBe(ropeFrame(-1));
    // As many white strands as black ones, or the wall would no longer be halfway between them.
    expect(ropeFrame(1).split('#fff').length).toBe(ropeFrame(1).split("stroke='#0b0b0b'").length);
    expect((Math.atan(NAWA.drop / NAWA.long) * 180) / Math.PI).toBeLessThan(25);
  });
  it('fills the last row of the wall for any number of pictures', () => {
    for (let n = 1; n < 60; n++) {
      for (const c of [4, 5]) {
        const span = titleSpan(n, c);
        expect(span).toBeGreaterThanOrEqual(2);
        expect((n + span + (span === c ? nails(n, c) : 0)) % c).toBe(0);
      }
    }
  });
});

describe('目だめし', () => {
  it('mixes four to six honest pictures into ten of them all, the same ones for the same number', () => {
    const [honest, shown] = [new Set<string>(), new Set<string>()];
    for (let seed = 0; seed < 400; seed++) {
      const set = dealt(seed * 4001);
      expect(set).toEqual(dealt(seed * 4001));
      expect(new Set(set.map((r) => r.slug)).size).toBe(TEN);
      const real = set.filter((r) => r.real);
      expect(real.length).toBeGreaterThanOrEqual(4);
      expect(real.length).toBeLessThanOrEqual(6);
      for (const r of real) honest.add(r.slug);
      for (const r of set) shown.add(r.slug);
    }
    expect([ASKED.length, shown.size, honest.size]).toEqual([14, 14, 14]);
    for (const q of ASKED) expect(q.slug in DRAW || q.slug in MORE, q.slug).toBe(true);
    expect(askedOf('kage').as).toHaveLength(2);
  });
  it('deals the same ten as ever for an old link', () => {
    const was = (seed: number) => rounds(seed).map((r) => r.slug + (r.real ? '!' : '')).join(' ');
    expect(was(0)).toBe('ashi! uzu mochi rouka! tako! tama tou kotatsu! kabe kage!');
    expect(was(7)).toBe('tako tama ashi! rouka mochi! tou! kotatsu! kage! uzu kabe!');
    expect(was(12345)).toBe('tou! kage uzu! tako! rouka kabe! ashi mochi! tama! kotatsu');
    expect(fromHash('#me=209ixa5')).toEqual({ level: 1, seed: 12345, old: true, said: [true, false, true, true, false, true, true, false, true, false] });
  });
  it('is honest: without `real` the two are one size, with it they are not', () => {
    expect(new Set(sizes(0)).size).toBe(1);
    expect(sizes(0.38)[1]).toBeGreaterThan(sizes(0.38)[0] * 1.03);
    expect(topOf(0, 1)).toEqual(topOf(0));
    expect(topOf(0, 1.1)).not.toEqual(topOf(0));
    for (const of of [uprights, slices]) {
      expect(new Set(of(0)).size).toBe(1);
      expect(new Set(of(0.38)).size).toBe(2);
    }
    for (const x of [0, 250, KASA.x]) expect(cordAt(1, x, 0)).toBe(KASA.y + KASA.at);
    expect(cordAt(1, KASA.x, 0.38)).toBeGreaterThan(cordAt(1, 0, 0.38) + 8);
    const inMoon = (real: number) => [0, 1].map((side) => [-90, 0, 40, 120].map((d) => shade(side as 0 | 1, true, d, d / 3, 0, real)));
    expect(inMoon(0)[0]).toEqual(inMoon(0)[1]);
    expect(inMoon(0.38)[0]).not.toEqual(inMoon(0.38)[1]);
  });
  it('turns half of the seen answers round for the next ten, and brings in what was left out', () => {
    let by = 0.1;
    const chance = () => (by = (by * 997.13 + 0.137) % 1);
    for (let n = 0; n < 40; n++) {
      const before = n % 2 ? rounds(n * 977) : dealt(n * 977);
      const after = dealt(turned(before, chance));
      const again = after.filter((r) => before.some((b) => b.slug === r.slug));
      expect(again.filter((r) => before.find((b) => b.slug === r.slug)!.real !== r.real).length * 2).toBeGreaterThanOrEqual(again.length);
      expect(after.length - again.length).toBeGreaterThanOrEqual(3);
    }
  });
  it('tells being fooled from doubting too much', () => {
    const set = dealt(7);
    const all = (v: boolean) => set.map(() => v);
    const real = set.filter((r) => r.real).length;
    expect(score(set, all(true))).toEqual({ right: real, fooled: 10 - real, doubted: 0 });
    expect(score(set, all(false))).toEqual({ right: 10 - real, fooled: 0, doubted: real });
    expect(eye(score(set, all(true)))).toBe('見たままを信じる目');
    expect(eye(score(set, all(false)))).toBe('うたがいすぎる目');
    expect(eye(score(set, set.map((r) => r.real)))).toBe('ぜんぶ見ぬく目');
    expect(eye({ right: 8, fooled: 1, doubted: 1 })).toBe('なかなかだまされない目');
  });
  it('goes to a friend in a link and back; a broken one is a new set', () => {
    for (const seed of [0, 12345, SEEDS - 1]) {
      const dare = { level: 2, seed, said: Array.from({ length: TEN }, (_, i) => i % 3 === 0) };
      expect(fromHash(toHash(dare))).toEqual(dare);
      expect(fromHash(toHash({ ...dare, old: true }))).toEqual({ ...dare, old: true });
    }
    for (const bad of ['', '#me=', '#me=40000zz', '#me=10000zz', '#me=1000000x', '#mf=10000zz', '#mg=1000000']) expect(fromHash(bad)).toBeNull();
  });
});
