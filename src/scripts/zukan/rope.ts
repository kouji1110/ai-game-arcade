import type { Line, Sheet } from '../../lib/zukan/himo/draw';
import type { P3, Rope } from '../../lib/zukan/himo/pull';
import type { Data, State } from '../../lib/zukan/himo/stage';

/**
 * 第4巻「結び目」: the sheets with the rope. A page opens with finished pictures only; the rope is drawn by the processor (2D canvas,
 * no WebGL) the moment somebody takes hold of it, once for every step of the hand, and then not again until the next one.
 */
const FILES = import.meta.glob<{ default: unknown }>('../../data/musubi/*.json');
const file = <T>(name: string) => FILES[`../../data/musubi/${name}.json`]!().then((m) => m.default as T);
type Tools = typeof import('../../lib/zukan/himo/stage') & typeof import('../../lib/zukan/himo/draw') & Pick<typeof import('../../lib/zukan/himo/sheet'), 'open' | 'swung'>;
let tools: Promise<Tools> | null = null;
const fetchTools = () => (tools ??= Promise.all([import('../../lib/zukan/himo/stage'), import('../../lib/zukan/himo/draw'), import('../../lib/zukan/himo/sheet')]).then(([a, b, c]) => ({ ...a, ...b, open: c.open, swung: c.swung })));

/** How finely the rope is drawn while it moves (1 = as finely as when it rests): goes down on a device that needs long for it. */
let quality = 0.75;
/** Too much for this device to do beside scrolling. */
let slow = false;
/** The knots that are pulled along by the page. */
const HAULED = new Set(['chou', 'hon', 'moyai', 'awaji', 'kusari', 'karada', 'gorudiasu']);
const pool = new Map<string, Sheet>();
const CALM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (n: number) => Math.floor(Math.random() * n);

/**
 * A straight piece between two sheets: its strands begin as those above it end, and end as those below it begin (both in turns).
 * It is stretched a little for that, never cut.
 */
function turnLane(lane: HTMLElement, side: 'top' | 'end', turns: number, lay: number) {
  lane.dataset[side] = String(turns - Math.floor(turns));
  const high = lane.offsetHeight;
  if (!high) return;
  const u = lane.offsetWidth / 2.4;
  const [top, end] = [Number(lane.dataset.top ?? 0), Number(lane.dataset.end ?? 0)];
  const extra = end - top;
  const many = Math.max(1, Math.round(high / (u * lay) - extra)) + extra;
  const one = high / Math.max(0.5, many);
  lane.style.backgroundRepeat = 'repeat-y';
  lane.style.backgroundSize = `100% ${one.toFixed(2)}px`;
  lane.style.backgroundPositionY = `${(-top * one).toFixed(2)}px`;
}

/** The path of the grip on the line where the rope comes back, in thicknesses. */
const [FROM, TO] = [12.1, 3.9];

class RopeSheet {
  readonly slug: string;
  readonly s: State = { t: 0, on: 0, n: 24 };
  private readonly box: HTMLElement;
  private readonly canvas = [document.createElement('canvas'), document.createElement('canvas')] as const;
  private readonly grip: HTMLButtonElement | null;
  private readonly act: HTMLButtonElement | null;
  private readonly line: HTMLElement | null;
  private ready: { tools: Tools; data: Data } | null = null;
  private busy = false;
  /** Somebody has pulled or pressed here. */
  private touched = false;
  private times: number[] = [];
  private stopTween: (() => void) | null = null;
  private rest = 0;
  private readonly above: HTMLElement[];
  private readonly below: HTMLElement[];

  constructor(private readonly el: HTMLElement, root: HTMLElement, private readonly signal: AbortSignal) {
    this.slug = el.dataset.rope!;
    this.box = el.querySelector<HTMLElement>('[data-draw]')!;
    this.grip = el.querySelector('[data-grip]');
    const under = root.querySelector<HTMLElement>(`[data-tools="${this.slug}"]`);
    this.act = under?.querySelector('[data-act]') ?? null;
    this.line = under?.querySelector('[data-say-line]') ?? null;
    const block = el.closest('.mu-block');
    let before = block?.previousElementSibling;
    while (before && !before.classList.contains('mu-block')) before = before.previousElementSibling;
    [this.above, this.below] = [before, block].map((b) => [...(b?.querySelectorAll<HTMLElement>('[data-lane]') ?? [])]) as [HTMLElement[], HTMLElement[]];
    if (this.grip) this.hold(this.grip);
    if (this.slug === 'iyahon') this.shaking();
    else if (this.slug === 'fune') this.running();
    else if (this.act) this.pressing(this.act);
    if (this.slug === 'kiipu') this.counting(under!);
  }

  /** What is needed for drawing; asked for as soon as a finger comes near. */
  async load() {
    if (this.ready) return this.ready;
    const t = await fetchTools();
    const { main, other, cords, cut } = t.STAGES[this.slug]!.needs;
    const [a, b, c, d] = await Promise.all([main && file<never>(main), other && file<never>(other), cords && file<never>('cords'), cut && file<never>('gordian-cut')]);
    return (this.ready = { tools: t, data: { main: a && t.open(a), other: b && t.open(b), cords: c, cut: d } as Data });
  }

  /** Draw once, with the next frame. */
  paint = () => {
    if (this.busy) return;
    this.busy = true;
    void this.load().then(() =>
      requestAnimationFrame(() => {
        this.busy = false;
        if (!this.signal.aborted) this.now();
      }),
    );
  };
  private now(fine = false) {
    const { tools: t, data } = this.ready!;
    const stage = t.STAGES[this.slug]!;
    const wide = this.box.clientWidth;
    if (!wide) return;
    const full = (wide / 16) * Math.min(2, devicePixelRatio || 1);
    const scale = Math.round(full * (fine ? 1 : quality) * 2) / 2;
    const [w, h] = [Math.round(16 * scale), Math.round(stage.high * scale)];
    const from = performance.now();
    const name = `${w}x${h}`;
    let sheet = pool.get(name);
    if (!sheet) {
      if (pool.size > 3) pool.clear();
      pool.set(name, (sheet = t.sheetOf(w, h)));
    }
    const lines: Line[] = stage.lines(this.s, data, scale);
    this.along(t, lines, stage.high);
    t.draw(sheet, lines, { scale, cy: stage.yc, turn: stage.turn?.(this.s) ?? 0 });
    const [shade, rope] = this.canvas;
    const put = (c: HTMLCanvasElement, cw: number, ch: number, px: Uint8ClampedArray<ArrayBuffer>) => {
      if (c.width !== cw || c.height !== ch) Object.assign(c, { width: cw, height: ch });
      c.getContext('2d')!.putImageData(new ImageData(px, cw, ch), 0, 0);
    };
    put(shade, sheet.sw, sheet.sh, sheet.shade);
    shade.style.width = `${((sheet.sw * t.SHADE) / w) * 100}%`;
    shade.style.height = `${((sheet.sh * t.SHADE) / h) * 100}%`;
    put(rope, w, h, sheet.rgba);
    if (!rope.isConnected) this.box.append(shade, rope);
    this.box.classList.add('is-live');
    // Drawn coarsely while it moved: once it rests, once more, finely
    clearTimeout(this.rest);
    if (fine) return;
    this.rest = window.setTimeout(() => !this.signal.aborted && this.now(true), 220);
    // The first ones are slow everywhere: the code is still being warmed up
    this.times.push(performance.now() - from);
    if (this.times.length < 9) return;
    this.times = this.times.slice(-5);
    const mid = this.times.toSorted((a, b) => a - b)[2]!;
    this.times.length = 0;
    if (mid > 24) slow = true;
    if (mid > 28 && quality > 0.45) quality *= 0.8;
  }

  /** The rope beside the words above and below goes with it: its strands are turned to meet those on the sheet. */
  private along(t: Tools, lines: readonly Line[], high: number) {
    if (!this.above.length && !this.below.length) return;
    const rope = lines.filter((l) => !l.one);
    const [first, last] = [rope[0]!, rope.at(-1)!];
    let i = 0;
    while (first.p[i * 3 + 1]! < 0) i++;
    for (const lane of this.above) turnLane(lane, 'end', first.s[i]! / t.LAY, t.LAY);
    let j = last.n - 1;
    while (last.p[j * 3 + 1]! > high) j--;
    for (const lane of this.below) turnLane(lane, 'top', (last.s[j]! + t.swung(last)) / t.LAY, t.LAY);
  }

  private say(text: string) {
    if (this.line && this.line.textContent !== text) this.line.textContent = text;
  }
  private set(t: number) {
    this.s.t = Math.max(0, Math.min(1, t));
    this.el.style.setProperty('--t', this.s.t.toFixed(4));
    this.el.classList.toggle('is-pulled', this.s.t > 0.02);
    this.el.classList.toggle('is-over', this.s.t > 0.5);
    this.grip!.setAttribute('aria-valuenow', String(Math.round(this.s.t * 100)));
    if (this.slug === 'iyahon') this.tug();
    else {
      if (this.s.t > 0.96) this.say((this.s.on && this.grip!.dataset.also) || this.grip!.dataset.say!);
      else if (this.s.t < 0.9 && this.s.t > 0.05) this.say('');
      this.paint();
    }
  }
  /** Goes on by itself to `to`, in about a second. */
  private glide(to: number, ms: number, set: (v: number) => void, from: number, then?: () => void) {
    this.stopTween?.();
    if (CALM()) {
      set(to);
      then?.();
      return;
    }
    let on = true;
    let start = 0;
    this.stopTween = () => (on = false);
    const go = (time: number) => {
      if (!on || this.signal.aborted) return;
      start ||= time;
      const x = Math.min(1, (time - start) / ms);
      set(from + (to - from) * (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2));
      if (x < 1) requestAnimationFrame(go);
      else {
        this.stopTween = null;
        then?.();
      }
    };
    void this.load().then(() => requestAnimationFrame(go));
  }

  private hold(grip: HTMLButtonElement) {
    let [x, t, moved, held] = [0, 0, false, false];
    grip.addEventListener('pointerenter', () => void this.load());
    grip.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      this.stopTween?.();
      void this.load();
      [x, t, moved, held] = [e.clientX, this.s.t, false, true];
      grip.setPointerCapture(e.pointerId);
      this.el.classList.add('is-held');
    });
    grip.addEventListener('pointermove', (e) => {
      if (!held) return;
      const by = (x - e.clientX) / (((FROM - TO) / 16) * this.box.clientWidth);
      if (Math.abs(x - e.clientX) > 4) moved = true;
      if (!moved) return;
      this.touched = true;
      this.set(t + by);
    });
    const leave = () => {
      if (!held) return;
      held = false;
      this.el.classList.remove('is-held');
    };
    // The page began to scroll under the finger: let go
    grip.addEventListener('pointercancel', leave);
    grip.addEventListener('pointerup', leave);
    // Only tapped, or pressed with the keyboard: it is pulled all the way, or let back
    grip.addEventListener('click', () => {
      if (moved) {
        moved = false;
        return;
      }
      this.touched = true;
      this.glide(this.s.t > 0.5 ? 0 : 1, 1500, (v) => this.set(v), this.s.t);
    });
    grip.addEventListener('keydown', (e) => {
      const to = { ArrowLeft: this.s.t + 0.05, ArrowUp: this.s.t + 0.05, ArrowRight: this.s.t - 0.05, ArrowDown: this.s.t - 0.05, Home: 0, End: 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      this.touched = true;
      this.set(to);
    });
  }

  private pressing(act: HTMLButtonElement) {
    act.addEventListener('click', () => {
      this.touched = true;
      const on = act.getAttribute('aria-pressed') !== 'true';
      act.setAttribute('aria-pressed', String(on));
      act.textContent = on ? act.dataset.off! : act.dataset.on!;
      this.el.classList.toggle('is-on', on);
      this.say(on ? act.dataset.say! : '');
      const slow = { gorudiasu: 1900, hashi: 1100 }[this.slug];
      if (this.slug === 'gorudiasu') this.grip!.hidden = on;
      if (slow) {
        if (on && this.slug === 'gorudiasu') this.reset();
        this.glide(on ? 1 : 0, on ? slow : slow * 0.6, (v) => {
          this.s.on = v;
          this.paint();
        }, this.s.on);
        return;
      }
      this.s.on = on ? 1 : 0;
      // Changed on the paper, before it is pulled
      if (this.slug !== 'mitsuba') this.reset();
      this.paint();
    });
  }
  private reset() {
    this.s.t = 0;
    this.el.style.setProperty('--t', '0');
    this.el.classList.remove('is-pulled', 'is-over');
    this.grip?.setAttribute('aria-valuenow', '0');
  }

  /** キープ: a number, tied. */
  private counting(under: HTMLElement) {
    const input = under.querySelector<HTMLInputElement>('[data-n]')!;
    const words = (n: number) => {
      const [tens, ones] = [Math.floor(n / 10), n % 10];
      if (!n) return '0は、何も結びません。';
      return `${n} です。${tens ? `ふつうの結び目が${tens}つで ${tens * 10}。` : ''}${ones === 1 ? '8の字が、1。' : ones ? `長い結び目を${ones}回まいて、${ones}。` : '1の位は、あけておきます。'}`;
    };
    const put = (n: number, write = true) => {
      this.s.n = Math.max(0, Math.min(99, n));
      if (write) input.value = String(this.s.n);
      this.say(words(this.s.n));
      this.paint();
    };
    input.addEventListener('focus', () => {
      void this.load();
      input.select();
    });
    input.addEventListener('input', () => {
      const v = input.value.normalize('NFKC').replace(/\D/g, '');
      if (v) put(Number(v), false);
    });
    input.addEventListener('change', () => put(Number(input.value.normalize('NFKC').replace(/\D/g, '')) || 0));
    input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
    under.querySelector('[data-less]')!.addEventListener('click', () => put(this.s.n - 1));
    under.querySelector('[data-more]')!.addEventListener('click', () => put(this.s.n + 1));
    this.say(words(this.s.n));
  }

  /** 船のノット: the line runs out for 28 seconds, moved by the browser as one finished picture. */
  private running() {
    const strip = this.el.querySelector<HTMLCanvasElement>('[data-run]')!;
    const over = this.el.querySelector<HTMLElement>('[data-running]')!;
    const clock = this.el.querySelector<HTMLElement>('[data-clock]')!;
    const act = this.act!;
    let run: Animation | null = null;
    let tick = 0;
    const stop = () => {
      clearInterval(tick);
      run?.cancel();
      run = null;
      clock.hidden = true;
      over.hidden = true;
      this.el.classList.remove('is-running');
      act.textContent = act.dataset.on!;
      act.setAttribute('aria-pressed', 'false');
    };
    act.addEventListener('click', () => {
      if (run) {
        stop();
        this.say('');
        return;
      }
      const knots = 4 + rnd(9);
      over.hidden = false;
      this.el.classList.add('is-running');
      const img = over.querySelector<HTMLImageElement>('[data-piece]')!;
      // As many pieces as will go by, side by side on one sheet, on whole pixels, so that no seam shows
      const k = Math.min(2, devicePixelRatio || 1);
      const piece = Math.round((Number(img.dataset.piece) / 16) * this.box.clientWidth * k);
      const high = Math.round(strip.parentElement!.clientHeight * k);
      Object.assign(strip, { width: piece * (knots + 2), height: high });
      strip.style.width = `${strip.width / k}px`;
      const lay = () => {
        const pen = strip.getContext('2d')!;
        const [w, h] = [img.naturalWidth, img.naturalHeight];
        const off = (w * Number(img.dataset.spare)) / (Number(img.dataset.piece) + 2 * Number(img.dataset.spare));
        for (let i = 0; i < knots + 2; i++) pen.drawImage(img, off, 0, w - off * 2, h, i * piece, 0, piece, high);
      };
      if (img.complete && img.naturalWidth) lay();
      else img.addEventListener('load', lay, { once: true });
      run = strip.animate([{ transform: `translateX(${(-knots * piece) / k}px)` }, { transform: 'translateX(0)' }], { duration: 28_000 });
      act.textContent = act.dataset.off!;
      act.setAttribute('aria-pressed', 'true');
      this.say(act.dataset.say!);
      clock.hidden = false;
      const show = () => (clock.textContent = String(Math.max(0, Math.ceil(28 - Number(run?.currentTime ?? 0) / 1000))));
      show();
      tick = window.setInterval(show, 200);
      run.onfinish = () => {
        stop();
        this.say(`${knots}つ、通りました。この船は、${knots}ノット。時速 ${Math.round(knots * 1.852)}km です。`);
      };
    });
    this.signal.addEventListener('abort', stop);
  }

  /** からまるコード: shaken by the toss of a coin, judged by the sum, then really pulled. */
  private rope: Rope | null = null;
  private pulls: { p: ArrayLike<number>; length: number; gone: number }[] = [];
  private most = 1;
  private pulling = false;
  private shaking() {
    const act = this.act!;
    const tally = [0, 0];
    let going = false;
    act.addEventListener('click', async () => {
      if (going) return;
      going = true;
      this.stopTween?.();
      this.grip!.hidden = true;
      this.reset();
      this.rope = null;
      this.stuck = false;
      this.say('');
      const [{ lying, toss, verdict }, { Rope: Made }] = await Promise.all([import('../../lib/zukan/himo/shake'), import('../../lib/zukan/himo/pull'), this.load()]);
      const moves = toss(2 + rnd(4), Math.random);
      const flat = (p: readonly P3[]) => ({ p: p.flat(), length: p.reduce((sum, q, i) => (i ? sum + Math.hypot(...q.map((v, c) => v - p[i - 1]![c]!)) : 0), 0), gone: 0 });
      this.el.classList.add('is-shaken');
      for (let i = 0; i <= moves.length && !this.signal.aborted; i++) {
        // On the way the end tries other places too
        this.s.rope = flat(lying(i < moves.length ? toss(1 + rnd(4), Math.random) : moves, 3, 7.6));
        this.paint();
        await new Promise((f) => setTimeout(f, CALM() ? 0 : 150));
      }
      this.el.classList.remove('is-shaken');
      const rope = new Made(lying(moves, 3, 7.6), { yc: 3, h: 0.45 });
      // It comes to rest: a few steps a frame
      for (let i = 0; i < 60 && !this.signal.aborted; ) {
        const until = performance.now() + 9;
        while (i < 60 && performance.now() < until) {
          rope.thick = Math.min(1, 0.35 + i / 60);
          rope.step(0, 18, 0.3);
          i++;
        }
        const s = rope.shot();
        this.s.rope = { p: s.points.flat(), length: s.length, gone: 0 };
        this.paint();
        await new Promise(requestAnimationFrame);
      }
      going = false;
      if (this.signal.aborted) return;
      const { knot, name } = verdict(rope.shot().points);
      tally[0]!++;
      if (knot) tally[1]!++;
      this.rope = rope;
      const s = rope.shot();
      this.pulls = [{ p: s.points.flat(), length: s.length, gone: 0 }];
      this.most = s.length - 11.3;
      act.textContent = act.dataset.off!;
      this.grip!.hidden = false;
      this.knot = knot;
      this.say(`${knot ? `結ばれました。${name || 'こみいっていて、ふつうの名前はありません。'}${name ? 'です。' : ''}` : '結ばれませんでした。'}引くと、分かります。（${tally[0]}回ゆすって、${tally[1]}回）`);
    });
  }
  private knot = false;
  private stuck = false;
  /** Pulled as far as the grip says, a few steps a frame; back again through the pictures of the way there. */
  private tug() {
    const EACH = 0.5;
    const want = () => (this.s.t * this.most) / EACH;
    if (this.pulling || !this.rope) return;
    this.pulling = true;
    const go = () => {
      const rope = this.rope;
      if (!rope || this.signal.aborted) {
        this.pulling = false;
        return;
      }
      const until = performance.now() + 10;
      while (this.pulls.length - 1 < want() && !this.stuck && performance.now() < until) {
        this.stuck = !rope.haul(0.1, 18);
        if (rope.pulled < this.pulls.length * EACH && !this.stuck) continue;
        const s = rope.shot();
        this.pulls.push({ p: s.points.flat(), length: s.length, gone: s.gone });
      }
      const behind = this.pulls.length - 1 < want() && !this.stuck;
      const now = this.pulls[Math.min(this.pulls.length - 1, Math.round(want()))]!;
      this.s.rope = now;
      this.now();
      if (behind) requestAnimationFrame(go);
      else {
        this.pulling = false;
        if (this.stuck && want() >= this.pulls.length - 1) this.say(this.knot ? 'しまりました。本物の結び目です。' : 'つかえていますが、結び目ではありません。');
        else if (this.s.t > 0.96) this.say(this.knot ? 'しまりました。本物の結び目です。' : 'まっすぐに、もどりました。結ばれていません。');
      }
    };
    requestAnimationFrame(go);
  }

  /** The page is hauled along: a knot that leaves at the top goes a little tighter. Not once somebody has taken hold of it. */
  passing(high: number) {
    if (this.touched || !HAULED.has(this.slug) || slow) return;
    const r = this.el.getBoundingClientRect();
    const x = (high * 0.36 - (r.top + r.height / 2)) / (high * 0.6);
    const t = r.bottom < 0 ? this.s.t : Math.max(0, Math.min(1, x)) * 0.34;
    if (Math.abs(t - this.s.t) > 0.004) this.set(t);
  }

  /** The window has another width: what stands there is drawn again. */
  resize() {
    if (this.box.classList.contains('is-live')) this.paint();
  }
}

export function himo(root: HTMLElement, signal: AbortSignal) {
  const all = [...root.querySelectorAll<HTMLElement>('[data-rope]')].map((el) => new RopeSheet(el, root, signal));
  let wide = root.clientWidth;
  addEventListener('resize', () => {
    if (root.clientWidth === wide) return;
    wide = root.clientWidth;
    for (const s of all) s.resize();
  }, { signal });
  if (root.classList.contains('mu-one') || CALM()) return;
  let waiting = false;
  addEventListener('scroll', () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      if (!signal.aborted) for (const s of all) s.passing(innerHeight);
    });
  }, { passive: true, signal });
}
