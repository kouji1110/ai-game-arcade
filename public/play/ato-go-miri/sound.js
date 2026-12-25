/* 音はぜんぶ、その場で作る。 */
let ac = null;
let out = null;
let noise = null;
let air = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.8;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(freq, q, dur, vol, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, (delay * 7.3) % 1);
  s.stop(t + dur + 0.02);
}
export const sfx = {
  wake: () => ready(),
  /** チョキ: 刃がすれて、合わさる */
  snip: () => (hiss(5200, 1.4, 0.07, 0.3), hiss(2600, 5, 0.04, 0.55, 0.06), tone(2900, 2500, 0.05, 0.05, 'triangle', 0.06)),
  spray: () => [0, 0.32].forEach((d) => hiss(6400, 0.8, 0.22, 0.35, d)),
  blow(on) {
    if (!on) {
      air?.g.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      return;
    }
    if (!ready()) return;
    if (!air) {
      const s = ac.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1500;
      const g = ac.createGain();
      g.gain.value = 0;
      s.connect(f).connect(g).connect(out);
      s.start();
      air = { g };
    }
    air.g.gain.setTargetAtTime(0.22, ac.currentTime, 0.1);
  },
  hop: () => tone(320, 940, 0.16, 0.16, 'triangle'),
  sniff: () => [0, 0.35, 0.7].forEach((d, i) => hiss(1500 + i * 260, 2, 0.2, 0.22, d)),
  sneeze: () => (hiss(1900, 0.6, 0.26, 0.9), tone(420, 150, 0.2, 0.24, 'sawtooth')),
  shutter: () => (hiss(3800, 2, 0.04, 0.6), hiss(2100, 2, 0.06, 0.5, 0.09)),
  win: () => [659, 784, 1047].forEach((f, i) => tone(f, f * 0.999, 0.3, 0.14, 'triangle', 0.25 + i * 0.1)),
  no: () => (tone(294, 262, 0.26, 0.15, 'triangle', 0.25), tone(233, 185, 0.45, 0.15, 'triangle', 0.5)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) {
    air?.g.gain.setTargetAtTime(0, ac.currentTime, 0.02);
    ac.suspend().catch(() => {});
  }
}
