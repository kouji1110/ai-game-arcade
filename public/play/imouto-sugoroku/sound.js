/* 音はぜんぶ、その場で作る。サイコロ、こまの足音、紙を貼る音、家の木琴 */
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
      out.gain.value = 0.6;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function tap(f, dur, vol, delay = 0, q = 6) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const b = ac.createBiquadFilter();
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.value = f;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random() * 0.2);
  s.stop(t + dur + 0.02);
}
/** 木琴 */
function bar(f, delay = 0, vol = 0.2, to = f) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  for (const [k, v, d] of [[1, 1, 0.38], [3.93, 0.28, 0.12], [9.2, 0.08, 0.05]]) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.setValueAtTime(f * k, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to * k, t + d);
    g.gain.setValueAtTime(vol * v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d + 0.02);
  }
}
const SCALE = [392, 440, 494, 587, 659, 784, 880, 988, 1175, 1319];
export const sfx = {
  wake: () => ready(),
  dice: () => [0, 0.05, 0.12, 0.17, 0.25].forEach((d, i) => tap(2300 + (i % 3) * 500, 0.04, 1.4 - i * 0.2, d, 9)),
  step: (i) => bar(SCALE[Math.min(9, i % 10)], 0, 0.12),
  stick: () => (tap(700, 0.09, 1.1, 0, 2), tap(2600, 0.04, 0.5, 0.03, 2)),
  peel: () => tap(3600, 0.12, 0.6, 0, 1.5),
  card: (k) => (k === 'f' ? [0, 1, 2].forEach((i) => bar(SCALE[4 + i * 2], i * 0.06, 0.16)) : k === 'w' ? [523, 523, 659, 784].forEach((f, i) => bar(f, i * 0.09, 0.17)) : k === 'm' ? [392, 523, 659, 784, 1047].forEach((f, i) => bar(f, i * 0.05, 0.12)) : k === 'q' ? (bar(784, 0, 0.12), bar(660, 0.14, 0.24, 200)) : k === 'x' ? (bar(494, 0, 0.18, 988), bar(988, 0.12, 0.14, 494)) : k === 'z' ? (bar(330, 0, 0.16), bar(294, 0.16, 0.14)) : bar(660, 0, 0.2, k === 's' ? 130 : 260)),
  up: (r) => [0, 1, 2, 3].slice(0, r === 1 ? 4 : 2).forEach((i) => bar([587, 740, 880, 1175][i], i * 0.09, 0.2)),
  win: () => [587, 587, 740, 880, 740, 880, 1175].forEach((f, i) => bar(f, 0.1 + [0, 0.12, 0.24, 0.42, 0.6, 0.72, 0.9][i], 0.2)),
  lose: () => [440, 392, 330].forEach((f, i) => bar(f, i * 0.2, 0.16)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
