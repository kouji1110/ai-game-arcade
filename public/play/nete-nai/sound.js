/* 音はぜんぶ、その場で作る。エンジン、道のつぎ目、ハギの声（寝ると低く、のびる） */
let ac = null, out = null, hum = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
      out.connect(ac.destination);
      const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0, last = 0; i < d.length; i++) d[i] = last = last * 0.97 + (Math.random() * 2 - 1) * 0.03 * 4;
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const low = ac.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 260;
      hum = ac.createGain();
      hum.gain.value = 0;
      src.connect(low).connect(hum).connect(out);
      src.start();
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export const engine = (on) => { if (ready() && hum) hum.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.4); };
export const sfx = {
  wake: () => ready(),
  joint: () => (tone(92, 60, 0.06, 0.16), tone(92, 60, 0.06, 0.13, 'sine', 0.13)),
  voice: (code, sleepy) => { const f = (sleepy ? 128 : 190) + (code % 7) * (sleepy ? 5 : 13); tone(f, f * (sleepy ? 0.86 : 1.04), sleepy ? 0.13 : 0.06, 0.13, 'triangle'); },
  shout: () => (tone(560, 760, 0.1, 0.24, 'triangle'), tone(760, 620, 0.16, 0.2, 'triangle', 0.1)),
  wrong: () => tone(240, 170, 0.22, 0.2, 'triangle'),
  bump: () => { for (let i = 0; i < 16; i++) tone(66, 52, 0.045, 0.4, 'square', i * 0.055); },
  sign: () => (tone(659, 659, 0.16, 0.14), tone(523, 523, 0.3, 0.14, 'sine', 0.16)),
  drift: (k) => tone(54 + k * 26, 50 + k * 22, 0.09, 0.1 + k * 0.22, 'sawtooth'),
  sea: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.6, 0.12, 'triangle', i * 0.14)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
