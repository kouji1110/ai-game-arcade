import { DRAW, SHEET } from '../../lib/damashie/draw';
import { SOLIDS } from '../../lib/damashie/solid';
import { VERTEX } from '../../lib/zukan/shader';

/** Draws one trick on `canvas`; the returned function sets the knob. `once` stops after the first picture (cards). */
export function show(canvas: HTMLCanvasElement, slug: string, signal: AbortSignal, moves: boolean, clock: () => number | null = () => null): ((knob: number) => void) | null {
  let knob = 0;
  let paint: (seconds: number) => void;
  const solid = SOLIDS[slug];
  const fit = (most: number) => {
    const r = Math.min(most, window.devicePixelRatio || 1);
    const [w, h] = [Math.max(200, Math.round(canvas.clientWidth * r)), Math.max(150, Math.round(canvas.clientHeight * r))];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    return [w, h] as const;
  };
  if (solid) {
    const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    const p = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, solid]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    gl.bindVertexArray(gl.createVertexArray());
    const at = (n: string) => gl.getUniformLocation(p, n);
    const [size, k, time] = [at('uSize'), at('uKnob'), at('uTime')];
    paint = (t) => {
      const [w, h] = fit(1.5);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(size, w, h);
      gl.uniform1f(k, knob);
      gl.uniform1f(time, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  } else {
    const c = canvas.getContext('2d')!;
    paint = (t) => {
      const [w, h] = fit(2);
      c.setTransform(w / SHEET.w, 0, 0, h / SHEET.h, 0, 0);
      DRAW[slug]!(c, knob, t);
    };
  }
  let id = 0;
  let t = 0;
  let last = 0;
  const tick = (now: number) => {
    t += last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    t = clock() ?? t;
    paint(t);
    id = requestAnimationFrame(tick);
  };
  const watch = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(id);
    last = 0;
    if (moves && e!.isIntersecting) id = requestAnimationFrame(tick);
  });
  watch.observe(canvas);
  const box = new ResizeObserver(() => paint(t));
  box.observe(canvas);
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(id);
    watch.disconnect();
    box.disconnect();
  });
  paint(0);
  return (k) => {
    knob = k;
    if (!moves) paint(t);
  };
}
