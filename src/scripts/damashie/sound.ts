import { LOUD, ROUND, lead, voices, whistle } from '../../lib/damashie/oto';

export interface Sound {
  /** Seconds since it began, or null when it is silent. */
  now(): number | null;
  toggle(): boolean;
  knob(k: number): void;
}
/** Plays one of the tricks for the ear. Nothing sounds before a press. */
export function sound(slug: string, signal: AbortSignal): Sound {
  let ctx: AudioContext | null = null;
  let out: GainNode | null = null;
  let start = 0;
  let k = 0;
  let turn: ((k: number) => void) | null = null;
  let id = 0;
  const climb = (c: AudioContext, to: GainNode) => {
    const list = voices(0).map((v) => {
      const [o, g] = [c.createOscillator(), c.createGain()];
      o.frequency.value = v.hz;
      g.gain.value = 0;
      o.connect(g).connect(to);
      o.start();
      return { o, g };
    });
    let before = voices(0);
    const step = () => {
      const now = voices(c.currentTime - start);
      now.forEach((v, i) => {
        const { o, g } = list[i]!;
        // From the top back to the bottom: silent there, so nobody hears the jump
        if (v.height < before[i]!.height) o.frequency.setValueAtTime(v.hz, c.currentTime);
        else o.frequency.setTargetAtTime(v.hz, c.currentTime, 0.02);
        g.gain.setTargetAtTime(v.loud * 0.30 * (i === lead.is ? 1 + k : (1 - k) ** 2), c.currentTime, 0.03);
      });
      before = now;
      id = requestAnimationFrame(step);
    };
    step();
  };
  const holes = (c: AudioContext, to: GainNode) => {
    const { tone, hiss } = whistle(c.sampleRate, Math.random);
    const play = (data: Float32Array<ArrayBuffer>, loud: number) => {
      const b = c.createBuffer(1, data.length, c.sampleRate);
      b.copyToChannel(data, 0);
      const [s, g] = [c.createBufferSource(), c.createGain()];
      s.buffer = b;
      s.loop = true;
      g.gain.value = loud;
      s.connect(g).connect(to);
      s.start(start);
      return g;
    };
    play(tone, LOUD.tone);
    const g = play(hiss, LOUD.hiss * (1 - k));
    turn = (v) => g.gain.setTargetAtTime(LOUD.hiss * (1 - v), c.currentTime, 0.02);
  };
  const stop = () => {
    cancelAnimationFrame(id);
    void ctx?.close();
    ctx = out = turn = null;
  };
  signal.addEventListener('abort', stop);
  return {
    now: () => (ctx ? Math.max(0, ctx.currentTime - start) % (slug === 'kuchibue' ? ROUND * 1000 : 1e9) : null),
    toggle() {
      if (ctx) {
        stop();
        return false;
      }
      ctx = new AudioContext();
      void ctx.resume();
      out = ctx.createGain();
      out.gain.setValueAtTime(0, ctx.currentTime);
      out.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 0.25);
      out.connect(ctx.destination);
      start = ctx.currentTime + 0.05;
      (slug === 'kuchibue' ? holes : climb)(ctx, out);
      return true;
    },
    knob(v) {
      k = v;
      turn?.(v);
    },
  };
}
