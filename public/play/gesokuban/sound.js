/* 音はぜんぶ、その場で作る。 */
let ac = null;
let out = null;
let noise = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return false;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.6), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return false;
  }
  return true;
}
function tone(f, at, vol, dur, type = 'sine', to = 0) {
  if (!ready()) return;
  const t = ac.currentTime + at;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(g);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function hit(f, q, vol, dur, at = 0) {
  if (!ready()) return;
  const t = ac.currentTime + at;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const b = ac.createBiquadFilter();
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(b);
  b.connect(g);
  g.connect(out);
  s.start(t);
  s.stop(t + dur + 0.05);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
export const sfx = {
  wake: () => ready(),
  tick: () => tone(660, 0, 0.12, 0.08),
  come: () => (hit(700, 2, 0.16, 0.12), hit(520, 2, 0.16, 0.12, 0.13)),
  eye: () => (hit(430, 2, 0.24, 0.12), hit(430, 2, 0.24, 0.12, 0.17), hit(520, 2, 0.28, 0.12, 0.34)),
  put: () => (hit(1300, 4, 0.6, 0.06), tone(210, 0, 0.35, 0.09, 'sine', 80)),
  ok: (n) => {
    hit(1100, 4, 0.5, 0.06);
    const f = 660 * Math.pow(2, PENTA[Math.min(n, PENTA.length - 1)] / 12);
    tone(f, 0.05, 0.2, 0.4, 'triangle');
    tone(f * 1.5, 0.13, 0.16, 0.5);
  },
  miss: () => (tone(130, 0, 0.5, 0.3, 'sine', 48), hit(260, 1, 0.4, 0.14)),
  dark: () => (tone(420, 0, 0.3, 0.9, 'sawtooth', 40), hit(180, 1, 0.5, 0.3)),
  light: () => [523, 784].forEach((f, i) => tone(f, i * 0.09, 0.18, 0.4, 'triangle')),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.2, 0.7, 'triangle')),
  lose: () => [392, 349, 294].forEach((f, i) => tone(f, i * 0.2, 0.18, 0.6, 'triangle')),
};
