/* 音はぜんぶ、その場で作る。夜の部屋なので、足音は小さく、ふんだ音だけ大きい。 */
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
      out.gain.value = 0.8;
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(f0, f1, q, dur, vol, type = 'bandpass', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.8);
  s.stop(t + dur + 0.03);
}
const bell = (f, vol, d = 0) => [[1, 1, 0.9], [2.76, 0.5, 0.5], [5.4, 0.25, 0.25]].forEach(([k, v, len]) => tone(f * k, f * k * 0.998, len, vol * v, 'sine', d));
const HIT = {
  block: () => (hiss(2400, 1500, 2, 0.05, 0.5), tone(760, 420, 0.09, 0.22, 'triangle')),
  duck: () => (tone(900, 1500, 0.09, 0.2, 'sawtooth'), tone(1450, 760, 0.22, 0.2, 'sawtooth', 0.09)),
  train: () => (hiss(700, 1700, 3, 0.34, 0.4), tone(220, 420, 0.3, 0.1, 'triangle')),
  bear: () => hiss(300, 160, 0.8, 0.2, 0.3, 'lowpass'),
  drum: () => (tone(150, 62, 0.5, 0.7), hiss(700, 200, 0.7, 0.12, 0.4, 'lowpass')),
  creak: () => [0, 0.07, 0.13, 0.18, 0.22].forEach((d, i) => tone(190 + i * 34, 210 + i * 30, 0.07, 0.17, 'sawtooth', d)),
  cat: () => (tone(520, 900, 0.14, 0.2, 'sawtooth'), tone(900, 380, 0.26, 0.17, 'sawtooth', 0.13)),
  string: () => [0, 0.07, 0.16, 0.27].forEach((d, i) => bell(2100 + (i % 2) * 380, 0.13, d)),
  table: () => tone(130, 70, 0.16, 0.6),
  tree: () => hiss(3800, 2400, 1, 0.3, 0.3),
  futon: () => hiss(420, 200, 0.8, 0.24, 0.4, 'lowpass'),
  dad: () => tone(96, 60, 0.5, 0.35, 'sawtooth'),
  kame: () => tone(300, 210, 0.08, 0.2),
};
export const sfx = {
  wake: () => ready(),
  /** おもちゃを置く。 */
  put: (i) => (tone(380 + (i % 5) * 60, 260, 0.09, 0.18, 'triangle'), hiss(1500, 700, 1.4, 0.05, 0.16)),
  creak: () => HIT.creak(),
  bells: () => bell(2300, 0.05),
  click: () => (tone(1500, 900, 0.03, 0.2, 'square'), tone(600, 400, 0.05, 0.12, 'square', 0.06)),
  /** くつ下で歩くような、そっとした1歩。 */
  step: () => (tone(92, 58, 0.13, 0.4), hiss(320, 150, 0.7, 0.14, 0.14, 'lowpass')),
  scratch: () => hiss(2600, 3600, 1.4, 0.13, 0.13),
  hit: (kind) => HIT[kind]?.(),
  /** 寝息。 */
  breath: () => (hiss(420, 620, 1.6, 1.1, 0.045), hiss(520, 260, 1.6, 1.2, 0.035, 'bandpass', 1.3)),
  stir: () => hiss(900, 500, 0.8, 0.5, 0.12, 'lowpass', 0.25),
  scrub: (sec) => { for (let i = 0; i < 9; i++) hiss(i % 2 ? 1700 : 2300, i % 2 ? 2300 : 1700, 1.2, (sec / 9) * 0.95, 0.24, 'bandpass', (i * sec) / 9); },
  bus: () => hiss(90, 160, 0.9, 2.1, 0.5, 'lowpass'),
  gift: () => [784, 988, 1319].forEach((f, i) => bell(f, 0.09, i * 0.09)),
  morning: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => bell(f, 0.1, i * 0.15)),
  caught: () => (tone(392, 370, 0.3, 0.16, 'triangle'), tone(294, 262, 0.6, 0.16, 'triangle', 0.32)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
