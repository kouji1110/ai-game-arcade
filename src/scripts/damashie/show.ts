import { DRAW, SHEET } from '../../lib/damashie/draw';

export interface Live {
  (knob: number): void;
  /** Starts or stops what `moves`; on a device that asks for less motion it stands still until somebody starts it. */
  run(on: boolean): void;
}

/** Draws one flat trick on `canvas`; the returned function sets the knob. Only what `moves` is drawn all the time, and only while it is seen. */
export function show(canvas: HTMLCanvasElement, slug: string, signal: AbortSignal, moves: boolean, clock: () => number | null = () => null): Live {
  let knob = 0;
  const c = canvas.getContext('2d')!;
  const paint = (t: number) => {
    const r = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.max(200, Math.round(canvas.clientWidth * r)), Math.max(150, Math.round(canvas.clientHeight * r))];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    c.setTransform(w / SHEET.w, 0, 0, h / SHEET.h, 0, 0);
    DRAW[slug]!(c, knob, t);
  };
  let id = 0;
  let t = 0;
  let last = 0;
  let seen = false;
  let runs = moves && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = (now: number) => {
    t += last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    t = clock() ?? t;
    paint(t);
    id = requestAnimationFrame(tick);
  };
  const wake = () => {
    cancelAnimationFrame(id);
    last = 0;
    if (runs && seen && !document.hidden) id = requestAnimationFrame(tick);
  };
  const watch = new IntersectionObserver(([e]) => {
    seen = e!.isIntersecting;
    wake();
  });
  watch.observe(canvas);
  document.addEventListener('visibilitychange', wake, { signal });
  const box = new ResizeObserver(() => paint(t));
  box.observe(canvas);
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(id);
    watch.disconnect();
    box.disconnect();
  });
  paint(0);
  const set = (k: number) => {
    knob = k;
    if (!runs) paint(t);
  };
  return Object.assign(set, {
    run(on: boolean) {
      runs = moves && on;
      wake();
    },
  });
}
