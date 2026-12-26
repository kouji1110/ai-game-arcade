/* 音はぜんぶ、その場で作る。ガラスの小さな音。 */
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
      out.gain.value = 0.9;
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
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(freq, q, dur, vol, type = 'bandpass', delay = 0, to = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.03);
}
const last = {};
function gate(k, gap) {
  const now = performance.now();
  if (now - (last[k] || 0) < gap) return false;
  last[k] = now;
  return true;
}
export const sfx = {
  wake: () => ready(),
  tick: () => tone(760, 980, 0.05, 0.08),
  touch: () => tone(1180, 1240, 0.05, 0.05),
  line: () => hiss(2600, 1.2, 0.55, 0.07, 'bandpass', 0.15, 3800),
  flick: (p) => (hiss(1500, 0.8, 0.06, 0.24), tone(420, 200, 0.06, 0.12 + p * 0.1, 'triangle')),
  /** カチン。強いほど、高くて長い。 */
  clink: (p) => {
    if (!gate('clink', 18)) return;
    const f = 2350 + Math.random() * 500 + p * 500;
    tone(f, f * 0.998, 0.1 + p * 0.16, 0.05 + p * 0.2);
    tone(f * 1.51, f * 1.505, 0.06 + p * 0.1, 0.03 + p * 0.1);
    tone(f * 2.27, f * 2.26, 0.03 + p * 0.04, 0.02 + p * 0.06);
  },
  /** 指が、板の上をすっと通る。 */
  pass: () => hiss(3200, 1.4, 0.2, 0.12, 'bandpass', 0, 5200),
  wall: (p) => gate('wall', 40) && tone(300, 210, 0.07, 0.06 + p * 0.12, 'triangle'),
  cup: (p) => (tone(1420, 1400, 0.16, 0.06 + p * 0.1, 'triangle'), tone(2130, 2110, 0.08, 0.04)),
  fall: () => hiss(520, 0.7, 0.24, 0.3, 'lowpass', 0.05),
  scatter: () => [0.12, 0.2, 0.26, 0.35, 0.47, 0.6, 0.78].forEach((d, i) => tone(2300 + ((i * 7) % 5) * 210, 2280, 0.09, 0.09 - i * 0.008, 'sine', d)),
  /** もらった。皿に入る音が、1枚ごとに高くなる。 */
  get: (n) => {
    const f = [523, 587, 659, 784, 880, 1047][Math.min(5, Math.max(0, n - 1))];
    tone(f, f, 0.3, 0.13, 'triangle', 0.45);
    tone(f * 1.5, f * 1.5, 0.26, 0.08, 'sine', 0.53);
    tone(2700, 2690, 0.12, 0.08, 'sine', 0.98);
  },
  lost: () => (tone(330, 294, 0.2, 0.1, 'triangle', 0.4), tone(2500, 2490, 0.1, 0.05, 'sine', 0.98)),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.4, 0.12, 'triangle', 0.1 + i * 0.1)),
  lose: () => [392, 330, 294].forEach((f, i) => tone(f, f * 0.98, 0.32, 0.1, 'triangle', 0.1 + i * 0.16)),
};
export function hush(on) {
  if (!ac) return;
  if (on) ac.suspend();
  else if (sound.on) ac.resume();
}
