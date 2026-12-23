import type { Pose } from '../../lib/zukan/pose';
import { live, type LiveState } from '../live-gl';

export interface Still {
  src: string;
  srcset?: string;
  sizes?: string;
}
export interface Now {
  /** How far it has turned, and how fast it turns by itself (radians, radians a second). */
  turn: number;
  speed: number;
  x: number;
  y: number;
  time: number;
  /** Where the lamp and the specimen's own knob are, and where they are going. */
  lit: number;
  lamp: number;
  knob: number;
  knobTo: number;
}
interface Options {
  name: string;
  pose: Pose;
  load: () => Promise<{ VERTEX: string; fragment: string }>;
  signal: AbortSignal;
  back?: readonly [number, number, number];
  speed?: number;
  knob?: number;
  /** Something is moving in it even when it does not turn. */
  flows?: boolean;
  onState?: (state: LiveState) => void;
}
export const CALM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * One specimen: its case ([data-case]) with the finished picture, and a button ([data-go]). The picture is what everybody sees;
 * 「回して見る」 has the device work the thing out, as long as it stays on the screen.
 */
export function viewer(root: HTMLElement, o: Options) {
  const frame = root.querySelector<HTMLElement>('[data-case]')!;
  const img = frame.querySelector('img')!;
  const go = root.querySelector<HTMLButtonElement>('[data-go]')!;
  const say = root.querySelector<HTMLElement>('[data-say]')!;
  const calm = CALM();
  const now: Now = { turn: 0, speed: calm ? 0 : (o.speed ?? 0.16), x: 0, y: 0, time: 0, lit: 1, lamp: 1, knob: o.knob ?? 0, knobTo: o.knob ?? 0 };
  let line: string | null = null;
  let wanted: Still | null = null;

  /** What was on its way has arrived: so stands the next finished picture. */
  const settle = () => {
    Object.assign(now, { turn: o.pose.turn, x: 0, y: o.pose.up, time: o.pose.time, lit: now.lamp, knob: now.knobTo });
  };
  settle();
  const hang = () => {
    if (!wanted) return;
    img.sizes = wanted.sizes ?? '';
    img.srcset = wanted.srcset ?? '';
    img.src = wanted.src;
    wanted = null;
  };
  const speak = () => {
    say.textContent = line ?? (view.state === 'live' ? '横になぞると、まわりから見られます。' : view.state === 'heavy' ? 'この端末には重いので、止まった絵でお見せしています。' : '');
  };

  const near = (from: number, to: number, by: number) => (Math.abs(to - from) <= by ? to : from + Math.sign(to - from) * by);
  const view = live({
    frame,
    name: o.name,
    signal: o.signal,
    auto: true,
    load: async () => {
      const { VERTEX: vertex, fragment } = await o.load();
      return { vertex, fragment };
    },
    uniforms: (gl, at) => {
      gl.uniform2f(at('uSize'), gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform1f(at('uTurn'), now.turn % (Math.PI * 200));
      gl.uniform1f(at('uTime'), now.time);
      gl.uniform2f(at('uView'), now.x, now.y);
      gl.uniform1f(at('uLamp'), now.lit);
      gl.uniform1f(at('uKnob'), now.knob);
      if (o.back) gl.uniform3f(at('uBack'), ...o.back);
    },
    step: (dt) => {
      now.turn += dt * now.speed;
      if (!calm) now.time += dt;
      now.lit = calm ? now.lamp : near(now.lit, now.lamp, Math.max(0.002, Math.abs(now.lamp - now.lit) * Math.min(1, dt * 5)));
      now.knob = calm ? now.knobTo : near(now.knob, now.knobTo, dt * 0.8);
      // At its true speed a planet stands still to the eye: one picture is enough
      return Math.abs(now.speed) > 0.002 || (!!o.flows && !calm) || now.lit !== now.lamp || now.knob !== now.knobTo;
    },
    onState: (state) => {
      go.hidden = state === 'heavy';
      go.disabled = state === 'loading';
      go.textContent = state === 'live' ? '止める' : state === 'loading' ? '用意しています…' : '回して見る';
      go.classList.toggle('btn-hi', state !== 'live');
      go.classList.toggle('btn-quiet', state === 'live');
      if (state === 'still' || state === 'heavy') {
        settle();
        hang();
      }
      queueMicrotask(speak);
      o.onState?.(state);
    },
    onCanvas: (canvas) => {
      // Sideways turns it (a finger moving up or down still moves the page); a mouse may look from above too.
      let grab: { x: number; y: number; id: number } | null = null;
      canvas.addEventListener('pointerdown', (e) => {
        grab = { x: e.clientX, y: e.clientY, id: e.pointerId };
        if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!grab || grab.id !== e.pointerId) return;
        const k = 4 / canvas.clientWidth;
        if (o.pose.flat) now.turn += (e.clientX - grab.x) * k;
        else {
          now.x -= (e.clientX - grab.x) * k;
          if (e.pointerType === 'mouse') now.y = Math.max(-1.4, Math.min(1.4, now.y + (e.clientY - grab.y) * k));
        }
        grab = { x: e.clientX, y: e.clientY, id: e.pointerId };
        view.wake();
      });
      const drop = () => (grab = null);
      canvas.addEventListener('pointerup', drop);
      canvas.addEventListener('pointercancel', drop);
    },
  });
  go.addEventListener('click', () => (view.state === 'live' ? view.stop('visitor') : void view.start()));

  return {
    now,
    get state() {
      return view.state;
    },
    /** A line under the picture instead of the usual one; null: the usual one. */
    tell: (text: string | null) => {
      line = text;
      speak();
    },
    /** A button of the specimen was pressed: `change` says where things go now, `still` is how that looks when finished. */
    async change(change: (now: Now) => void, still?: Still) {
      const runs = await view.start();
      change(now);
      if (still) wanted = still;
      if (!runs) settle();
      hang();
      view.wake();
    },
  };
}
