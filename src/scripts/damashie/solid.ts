import { live, type LiveState } from '../live-gl';

/** The moment a finished picture of a solid trick shows; the moving one begins from there. */
export const STILL_AT = 1.4;

/** One of the two tricks that are things: worked out by the visitor's device only when asked (src/scripts/live-gl.ts). */
export function solid(root: HTMLElement, slug: string, signal: AbortSignal, moves: boolean, onState: (state: LiveState) => void) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let knob = 0;
  let time = STILL_AT;
  const view = live({
    frame: root.querySelector<HTMLElement>('.dm-pic')!,
    name: `damashie:${slug}`,
    signal,
    auto: moves,
    load: async () => {
      const [{ SOLIDS }, { VERTEX }] = await Promise.all([import('../../lib/damashie/solid'), import('../../lib/zukan/shader')]);
      return { vertex: VERTEX, fragment: SOLIDS[slug]! };
    },
    uniforms: (gl, at) => {
      gl.uniform2f(at('uSize'), gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform1f(at('uKnob'), knob);
      gl.uniform1f(at('uTime'), time);
    },
    step: (dt) => {
      if (!moves || calm) return false;
      time += dt;
      return true;
    },
    onState: (state) => {
      if (state === 'still' || state === 'heavy') time = STILL_AT;
      onState(state);
    },
  });
  return {
    view,
    set: (k: number) => {
      knob = k;
      view.wake();
    },
  };
}
