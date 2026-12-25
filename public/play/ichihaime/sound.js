/* 音はぜんぶ、その場で作る。つぐ音は、湯のみがいっぱいになるほど高くなる（本物と同じ）。 */
let ac = null;
let out = null;
let noise = null;
let water = null;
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
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export const sfx = {
  wake: () => ready(),
  /** flow 0〜1、full 0〜1。毎コマよぶ */
  pour(flow, full) {
    if (!sound.on || !ac) return;
    if (!water) {
      if (flow <= 0) return;
      const s = ac.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      const a = ac.createBiquadFilter();
      const b = ac.createBiquadFilter();
      a.type = b.type = 'bandpass';
      a.Q.value = 7;
      b.Q.value = 1.2;
      const g = ac.createGain();
      g.gain.value = 0;
      s.connect(a).connect(g);
      s.connect(b).connect(g);
      g.connect(out);
      s.start();
      water = { a, b, g };
    }
    const t = ac.currentTime;
    water.g.gain.setTargetAtTime(flow * 0.5, t, 0.04);
    water.a.frequency.setTargetAtTime(420 + full * full * 1500 + full * 300, t, 0.05);
    water.b.frequency.setTargetAtTime(1700 + full * 900, t, 0.05);
  },
  chime: () => (tone(659, 657, 0.7, 0.22), tone(523, 521, 0.9, 0.22, 'sine', 0.38)),
  bye: () => tone(420, 300, 0.25, 0.14, 'triangle'),
  stem: () => [1175, 1568].forEach((f, i) => tone(f, f, 0.3, 0.14, 'sine', i * 0.09)),
  good: () => tone(784, 790, 0.16, 0.12, 'triangle'),
  no: () => (tone(233, 196, 0.28, 0.16, 'triangle'), tone(196, 150, 0.4, 0.16, 'triangle', 0.2)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 0.999, 0.32, 0.14, 'triangle', i * 0.1)),
  over: () => tone(300, 900, 0.18, 0.16, 'square'),
};
export function hush(off) {
  sound.on = !off;
  water?.g.gain.setTargetAtTime(0, ac.currentTime, 0.02);
  if (off && ac) ac.suspend().catch(() => {});
}
