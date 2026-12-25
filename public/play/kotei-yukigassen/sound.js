/* 音はぜんぶ、その場で作る。雪は、にぶい音。 */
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
      out.gain.value = 0.85;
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
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.8);
  s.stop(t + dur + 0.03);
}
/** 学校の鐘。 */
const bell = (f, at) => [[1, 0.13, 1.6], [2, 0.05, 1], [2.76, 0.03, 0.6]].forEach(([k, v, d]) => tone(f * k, f * k * 0.999, d, v, 'sine', at));
export const sfx = {
  wake: () => ready(),
  tick: () => tone(700, 900, 0.05, 0.07),
  /** 雪をつかむ: ぎゅっ、ぎゅっ。 */
  grab: () => [0, 0.09].forEach((d) => hiss(1500, 700, 2.4, 0.08, 0.3, 'bandpass', d)),
  toss: (v) => hiss(900 + v * 900, 2600, 1.1, 0.2, 0.16, 'bandpass'),
  hit: (n) => (hiss(700, 160, 0.7, 0.24, 0.8, 'lowpass'), tone(170 + n * 14, 58, 0.18, 0.4), hiss(3000, 1800, 0.8, 0.16, 0.12, 'highpass', 0.03)),
  ouch: () => (hiss(500, 120, 0.7, 0.3, 0.9, 'lowpass'), tone(120, 44, 0.26, 0.5)),
  puff: (near) => hiss(620, 220, 0.6, 0.2, near ? 0.42 : 0.24, 'lowpass'),
  /** 走ってくる足音と、ごっそり持っていかれる音。 */
  run: () => [0, 0.16, 0.32, 0.48].forEach((d) => hiss(1300, 600, 2, 0.07, 0.26, 'bandpass', d)),
  steal: () => (hiss(500, 1500, 1.2, 0.34, 0.5), tone(300, 150, 0.3, 0.16, 'triangle')),
  /** 相手の壁がふえた。 */
  gift: () => (tone(330, 262, 0.16, 0.1, 'triangle', 0.08), tone(262, 208, 0.22, 0.1, 'triangle', 0.22)),
  rise: () => hiss(420, 900, 1.4, 0.12, 0.1),
  out: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.2, 0.14, 'triangle', i * 0.08)),
  empty: () => tone(180, 140, 0.12, 0.12, 'square'),
  go: () => (tone(880, 880, 0.12, 0.14, 'square'), tone(1320, 1320, 0.3, 0.1, 'triangle', 0.1)),
  bell: () => [659, 523, 587, 392].forEach((f, i) => bell(f, i * 0.42)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.45, 0.13, 'triangle', 0.25 + i * 0.12)),
  lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, f, 0.4, 0.11, 'triangle', 0.25 + i * 0.18)),
};
export function hush(on) {
  if (!ac) return;
  if (on) ac.suspend();
  else if (sound.on) ac.resume();
}
