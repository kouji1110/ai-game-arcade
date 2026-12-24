/** The sounds of the wheel: a bell, the wind that grows with the height, and at the top the first line of 町の歌. */
import { TUNE } from '../../lib/radio/song';

export function sounds(signal: AbortSignal) {
  let ac: AudioContext | undefined;
  let out: GainNode | undefined;
  let wind: GainNode | undefined;
  let on = true;
  let sung = 0;
  const strike = (key: number, at: number, secs: number, loud: number) => {
    if (!ac || !out) return;
    // A music box: the note, and two thin ones above it that die sooner.
    for (const [times, share, last] of [[1, 1, 1], [2.99, 0.22, 0.4], [5.4, 0.08, 0.2]] as const) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = 440 * 2 ** ((key - 69) / 12) * times;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(loud * share, at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, at + secs * last);
      o.connect(g).connect(out);
      o.start(at);
      o.stop(at + secs * last + 0.05);
    }
  };
  signal.addEventListener('abort', () => void ac?.close().catch(() => undefined));
  return {
    /** Only after a press. */
    start() {
      try {
        ac ??= new AudioContext();
        void ac.resume();
        if (out) return;
        out = ac.createGain();
        out.gain.value = on ? 1 : 0;
        out.connect(ac.destination);
        const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = ac.createBufferSource();
        s.buffer = noise;
        s.loop = true;
        const f = ac.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 340;
        wind = ac.createGain();
        wind.gain.value = 0;
        s.connect(f).connect(wind).connect(out);
        s.start();
      } catch { /* no sound here */ }
    },
    bell() {
      if (!ac) return;
      strike(84, ac.currentTime + 0.02, 1.4, 0.09);
      strike(79, ac.currentTime + 0.4, 1.8, 0.09);
    },
    height(h: number) {
      if (ac && wind) wind.gain.setTargetAtTime(0.006 + h * 0.05, ac.currentTime, 0.6);
    },
    /** Once a ride: two phrases of the song, a little slower than on the radio. */
    song() {
      if (!ac || ac.currentTime - sung < 60) return;
      sung = ac.currentTime;
      let at = ac.currentTime + 0.3;
      for (const { keys, beats } of [TUNE[4]!, TUNE[7]!])
        keys.forEach((key, i) => { strike(key + 12, at, 1.6, 0.075); at += beats[i]! * 0.31; });
    },
    toggle() {
      on = !on;
      if (ac && out) out.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.05);
      return on;
    },
  };
}
