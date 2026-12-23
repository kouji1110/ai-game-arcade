import { VERTEX } from '../../lib/zukan/shader';

/** Shows a specimen on `canvas`. Its size goes down by itself on slow devices, and it rests while out of sight. */
export function viewer(canvas: HTMLCanvasElement, picture: string, signal: AbortSignal, tooSlow: () => void, look: { up: number; flat?: boolean }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, picture]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [uSize, uTurn, uTime, uView, uLamp, uKnob] = ['uSize', 'uTurn', 'uTime', 'uView', 'uLamp', 'uKnob'].map(at) as [WebGLUniformLocation | null, WebGLUniformLocation | null, WebGLUniformLocation | null, WebGLUniformLocation | null, WebGLUniformLocation | null, WebGLUniformLocation | null];
  const flat = !!look.flat;
  const now = { turn: 0.5, speed: 0.16, x: 0, y: look.up, time: 0, lamp: 1, lit: 1, knob: 0 };
  const LEAST = 0.4;
  let share = 0.7;
  let gone = false;
  let seen = true;
  let id = 0;
  let last = 0;
  let slow = 0;
  const px = new Uint8Array(4);
  const draw = () => {
    const r = Math.min(2, window.devicePixelRatio || 1) * share;
    const [w, h] = [Math.max(160, Math.round(canvas.clientWidth * r)), Math.max(160, Math.round(canvas.clientHeight * r))];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uSize, w, h);
    gl.uniform1f(uTurn, now.turn % (Math.PI * 200));
    gl.uniform1f(uTime, now.time);
    gl.uniform2f(uView, now.x, now.y);
    gl.uniform1f(uLamp, now.lit);
    gl.uniform1f(uKnob, now.knob);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (t: number) => {
    id = requestAnimationFrame(tick);
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
    last = t;
    now.turn += dt * now.speed;
    now.time += dt;
    now.lit += (now.lamp - now.lit) * Math.min(1, dt * 5);
    const from = performance.now();
    draw();
    // Reading one pixel waits for the picture, so this is the real time it took.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const ms = performance.now() - from;
    slow = slow * 0.8 + ms * 0.2;
    if (slow > 30 && share > LEAST) {
      share = Math.max(LEAST, share * 0.8);
      slow = 16;
    } else if (slow > 110) {
      // Even small it cannot keep up: the still picture is better than a jerking one.
      cancelAnimationFrame(id);
      watch.disconnect();
      gone = true;
      tooSlow();
    } else if (slow < 7 && share < 1) share = Math.min(1, share * 1.03);
  };
  const wake = () => {
    cancelAnimationFrame(id);
    last = 0;
    if (seen && !gone && !document.hidden) id = requestAnimationFrame(tick);
  };
  const watch = new IntersectionObserver(([e]) => {
    seen = e!.isIntersecting;
    wake();
  });
  watch.observe(canvas);
  document.addEventListener('visibilitychange', wake, { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(id);
    watch.disconnect();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  });
  // Sideways turns it (a finger moving up or down still moves the page); a mouse may look from above too.
  let grab: { x: number; y: number; id: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    grab = { x: e.clientX, y: e.clientY, id: e.pointerId };
    if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!grab || grab.id !== e.pointerId) return;
    const k = 4 / canvas.clientWidth;
    if (flat) now.turn += (e.clientX - grab.x) * k;
    else {
      now.x -= (e.clientX - grab.x) * k;
      if (e.pointerType === 'mouse') now.y = Math.max(-1.4, Math.min(1.4, now.y + (e.clientY - grab.y) * k));
    }
    grab = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  const drop = () => (grab = null);
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);
  return { now, draw };
}
