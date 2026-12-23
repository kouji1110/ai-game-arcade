import { HEAVY_KEY, LEAST, PROBE, TOO_MUCH, WARM, canShow, heavyList, isHeavy, nextWidth } from '../lib/gl-guard';

/**
 * The one door to WebGL on this site (tests/gl-guard.test.ts). A page shows a finished picture; only when somebody asks
 * does their device work it out. One at a time, small first and timed, and it lets go of the GPU as soon as it leaves the
 * screen, the tab is hidden, or the page changes.
 */
export type LiveState = 'still' | 'loading' | 'live' | 'heavy';
export interface LivePicture {
  /** Holds the finished picture; the canvas is put in here, and it has the class `is-live` while it runs. */
  frame: HTMLElement;
  name: string;
  signal: AbortSignal;
  load: () => Promise<{ vertex: string; fragment: string }>;
  uniforms: (gl: WebGL2RenderingContext, at: (name: string) => WebGLUniformLocation | null) => void;
  /** Moves things on by `dt` seconds. True: it goes on changing, draw again. */
  step: (dt: number) => boolean;
  /** With a mouse it may begin by itself, when it stands in the middle of the screen. */
  auto?: boolean;
  onState: (state: LiveState) => void;
  onCanvas?: (canvas: HTMLCanvasElement) => void;
}
export interface Live {
  readonly state: LiveState;
  /** Resolves to whether it runs. Asking again while it runs is fine. */
  start: () => Promise<boolean>;
  /** Back to the finished picture. `by`: the visitor said so, do not begin by itself again. */
  stop: (by?: 'visitor') => void;
  /** Something has changed: draw. */
  wake: () => void;
}

/** After this long without a touch it stops turning: a page left open must not keep the device warm. */
const REST = 60;
/** A slow turn needs no more than 30 pictures a second. */
const PACE = 31;
let running: { stop: () => void } | null = null;
const read = () => {
  try {
    return heavyList(localStorage.getItem(HEAVY_KEY));
  } catch {
    return [];
  }
};
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function live(p: LivePicture): Live {
  let state: LiveState = isHeavy(read(), p.name) ? 'heavy' : 'still';
  let going: Promise<boolean> | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let gl: WebGL2RenderingContext | null = null;
  let turn = 0;
  let id = 0;
  let width = LEAST;
  let last = 0;
  let drawn = 0;
  let idle = 0;
  let quick = false;
  let bad = 0;
  let told = false;
  const spot = new Uint8Array(4);
  let where = new Map<string, WebGLUniformLocation | null>();

  const set = (s: LiveState) => {
    state = s;
    p.frame.classList.toggle('is-live', s === 'live');
    p.onState(s);
  };
  const most = () => Math.round(p.frame.clientWidth * Math.min(2, window.devicePixelRatio || 1));
  /** One frame, and how long it really took: reading a pixel waits until the GPU has finished. Nothing is ever queued. */
  const draw = (w: number) => {
    const h = Math.max(1, Math.round((w * p.frame.clientHeight) / Math.max(1, p.frame.clientWidth)));
    if (canvas!.width !== w || canvas!.height !== h) Object.assign(canvas!, { width: w, height: h });
    gl!.viewport(0, 0, w, h);
    p.uniforms(gl!, (name) => {
      if (!where.has(name)) where.set(name, gl!.getUniformLocation(gl!.getParameter(gl!.CURRENT_PROGRAM) as WebGLProgram, name));
      return where.get(name)!;
    });
    const from = performance.now();
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    gl!.finish();
    gl!.readPixels(0, 0, 1, 1, gl!.RGBA, gl!.UNSIGNED_BYTE, spot);
    return performance.now() - from;
  };
  const free = () => {
    turn++;
    cancelAnimationFrame(id);
    id = 0;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    if (canvas) {
      canvas.remove();
      canvas.width = canvas.height = 0;
    }
    gl = canvas = null;
    where = new Map();
    going = null;
    if (running === self) running = null;
  };
  const refuse = () => {
    free();
    try {
      localStorage.setItem(HEAVY_KEY, JSON.stringify([...new Set([...read(), p.name])]));
    } catch {
      // Then it is only remembered until the page is left.
    }
    set('heavy');
    return false;
  };

  const begin = async (): Promise<boolean> => {
    running?.stop();
    running = self;
    const mine = ++turn;
    const gone = () => mine !== turn;
    set('loading');
    const fail = () => {
      if (gone()) return false;
      free();
      set('still');
      return false;
    };
    const text = await p.load().catch(() => null);
    if (gone() || !text) return fail();
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = canvas.height = WARM;
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false });
    if (!gl) return refuse();
    canvas.addEventListener('webglcontextlost', () => mine === turn && fail());
    const program = gl.createProgram()!;
    for (const [kind, code] of [[gl.VERTEX_SHADER, text.vertex], [gl.FRAGMENT_SHADER, text.fragment]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    // Where the browser can compile beside the page, look in now and then instead of standing still for it.
    const beside = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
    while (beside && !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR)) {
      await wait(40);
      if (gone()) return false;
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return refuse();
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    // The first draw also builds the last bits of the program, so it does not count. Then a small one, twice.
    draw(WARM);
    await wait(0);
    if (gone()) return false;
    const probe = Math.min(draw(PROBE), draw(PROBE));
    if (!canShow(probe)) return refuse();
    width = Math.min(LEAST, most());
    for (let k = 0; k < 9; k++) {
      await wait(0);
      if (gone()) return false;
      const next = nextWidth(draw(width), width, most());
      if (next === null) return refuse();
      if (next === width) break;
      width = next;
    }
    p.frame.append(canvas);
    p.onCanvas?.(canvas);
    [last, drawn, idle, bad] = [0, 0, 0, 0];
    set('live');
    draw(width);
    ask();
    return true;
  };

  const tick = (t: number) => {
    id = 0;
    if (state !== 'live' || !gl) return;
    if (!quick && t - drawn < PACE - 4) return ask();
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
    [last, drawn] = [t, t];
    quick = false;
    idle += dt;
    const more = p.step(dt);
    const ms = draw(width);
    // One slow frame can be anything; three in a row are the picture
    bad = ms > TOO_MUCH ? bad + 1 : 0;
    const next = nextWidth(ms, width, most());
    if (next === null) {
      if (bad >= 3) return void refuse();
    } else width = next;
    if (more && idle < REST) ask();
    else last = 0;
  };
  const ask = () => {
    if (!id && state === 'live') id = requestAnimationFrame(tick);
  };

  const self: Live = {
    get state() {
      return state;
    },
    start: () => {
      if (state === 'live') return Promise.resolve(true);
      if (state === 'heavy') return Promise.resolve(false);
      return (going ??= begin());
    },
    stop: (by) => {
      if (by) told = true;
      if (state !== 'live' && state !== 'loading') return;
      free();
      set('still');
    },
    wake: () => {
      idle = 0;
      quick = true;
      ask();
    },
  };

  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let begun = 0;
  const watch = new IntersectionObserver(
    ([e]) => {
      clearTimeout(begun);
      if (e!.intersectionRatio < 0.2) return self.stop();
      // Not while the page is still being read in or scrolled past
      if (p.auto && mouse && e!.intersectionRatio > 0.7) begun = window.setTimeout(() => state === 'still' && !told && !running && !document.hidden && void self.start(), 700);
    },
    { threshold: [0, 0.2, 0.75] },
  );
  watch.observe(p.frame);
  document.addEventListener('visibilitychange', () => document.hidden && self.stop(), { signal: p.signal });
  addEventListener('pagehide', () => self.stop(), { signal: p.signal });
  p.signal.addEventListener('abort', () => {
    clearTimeout(begun);
    watch.disconnect();
    self.stop();
  });
  set(state);
  return self;
}
