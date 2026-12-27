/* 音はぜんぶ、その場で作る。エンジン、雪をおす音、投げ返す音、朝のチャイム */
let ac = null;
let out = null;
let noise = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.55;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function hiss(f, to, dur, vol, delay = 0, q = 0.8) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const b = ac.createBiquadFilter();
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random() * 0.4);
  s.stop(t + dur + 0.02);
}
function tone(f, dur, vol, delay = 0, type = 'triangle', to = f) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}
export const sfx = {
  wake: () => ready(),
  drive: () => tone(74, 0.4, 0.16, 0, 'triangle', 88),
  push: () => (tone(66, 0.46, 0.18, 0, 'triangle', 80), hiss(900, 2600, 0.44, 0.5)),
  back: () => (hiss(2400, 500, 0.3, 0.7, 0.1), tone(330, 0.12, 0.16, 0.04, 'square', 392), tone(294, 0.2, 0.14, 0.17, 'square', 233)),
  turn: () => (hiss(700, 1800, 0.2, 0.35), tone(196, 0.09, 0.16, 0, 'square', 220), tone(294, 0.16, 0.16, 0.12, 'square', 330)),
  slip: () => (hiss(3200, 1400, 0.3, 0.3), tone(140, 0.24, 0.12, 0, 'triangle', 70)),
  undo: () => tone(440, 0.1, 0.1, 0, 'triangle', 330),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.13, 0.2 + i * 0.15)),
  lose: () => [330, 294, 247].forEach((f, i) => tone(f, 0.4, 0.13, i * 0.22)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
