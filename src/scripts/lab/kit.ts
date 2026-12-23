/** Shared by the pages of 実験室: a canvas that fits its box, the page's own colours, a loop that ends with the page. */
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Tones {
  text: string;
  muted: string;
  surface: string;
  soft: string;
  line: string;
  bg: string;
  hi: string;
  onHi: string;
}
export function tones(el: Element): Tones {
  const s = getComputedStyle(el);
  const v = (name: string) => s.getPropertyValue(name).trim();
  return { text: v('--text'), muted: v('--muted'), surface: v('--surface'), soft: v('--surface-2'), line: v('--line'), bg: v('--bg'), hi: v('--hi'), onHi: v('--on-hi') };
}
export function pen(canvas: HTMLCanvasElement) {
  const r = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) {
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);
  }
  const c = canvas.getContext('2d')!;
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, w, h);
  return { c, w, h, t: tones(canvas) };
}
export const font = (size: number, heavy = true) =>
  `${heavy ? 800 : 600} ${size * (document.documentElement.dataset.text === 'large' ? 1.15 : 1)}px ${getComputedStyle(document.body).fontFamily}`;

/** Calls `frame` until it returns false or the page goes away. A second call with the same `run` object replaces the first. */
export function loop(signal: AbortSignal, frame: (seconds: number) => boolean | void) {
  let id = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (frame(dt) !== false) id = requestAnimationFrame(tick);
  };
  const start = () => {
    cancelAnimationFrame(id);
    last = 0;
    id = requestAnimationFrame(tick);
  };
  const stop = () => cancelAnimationFrame(id);
  signal.addEventListener('abort', stop);
  return { start, stop };
}
/** Redraw when the box, the theme or the text size changes. */
export function onLook(el: Element, signal: AbortSignal, draw: () => void) {
  const watch = new ResizeObserver(draw);
  watch.observe(el);
  signal.addEventListener('abort', () => watch.disconnect());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw, { signal });
}
/** One of a row of buttons is on. */
export function choose(box: Element, onPick: (value: string) => void) {
  const all = [...box.querySelectorAll<HTMLButtonElement>('button')];
  for (const b of all) b.addEventListener('click', () => {
    for (const o of all) o.setAttribute('aria-pressed', String(o === b));
    onPick(b.value);
  });
}
/** The experiment has shown its result: now the answer may appear. */
export const done = (root: Element) => root.dispatchEvent(new CustomEvent('lab:done', { bubbles: true }));

/** Yellow does not read on white by itself: a dark edge goes under it. */
export function hiLine(c: CanvasRenderingContext2D, t: Tones, width: number, trace: () => void) {
  c.lineCap = c.lineJoin = 'round';
  for (const [style, w] of [[t.text, width + 3], [t.hi, width]] as const) {
    c.beginPath();
    trace();
    c.strokeStyle = style;
    c.lineWidth = w;
    c.stroke();
  }
}
