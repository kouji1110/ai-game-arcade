/* 音はぜんぶ、その場で作る。となえる声、足音、5時のチャイム。 */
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
function env(g, t, vol, dur, up = 0.01) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + up);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, vol, dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(f, dur, vol, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const q = ac.createBiquadFilter();
  q.type = 'bandpass';
  q.frequency.value = f;
  const g = ac.createGain();
  env(g, t, vol, dur, 0.004);
  s.connect(q).connect(g).connect(out);
  s.start(t, Math.random() * 0.8);
  s.stop(t + dur + 0.03);
}
// 口の形（あ・う・お・ん）を、2つの山で
const MOUTH = { a: [800, 1250], u: [360, 1150], o: [480, 880], n: [280, 900] };
const WORDS = ['a', 'u', 'a', 'a', 'n', 'a', 'o', 'o', 'n', 'a'];
const HIGH = [1, 1, 1, 0.89, 0.89, 1, 1, 1.125, 1, 1];
export const sfx = {
  wake: () => ready(),
  /** となえる1文字。low: 声の高さ、long: のばす秒 */
  say(i, low = 1, long = 0) {
    if (!ready()) return;
    const t = ac.currentTime;
    const f = 294 * HIGH[i] * low;
    const dur = Math.max(long, i === 9 ? 0.34 : 0.21);
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.94, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    if (i === 9) o.frequency.exponentialRampToValueAtTime(f * 1.12, t + dur);
    for (const [k, hz] of MOUTH[WORDS[i]].entries()) {
      const b = ac.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = hz * 1.12;
      b.Q.value = 6;
      const g = ac.createGain();
      env(g, t, k ? 0.32 : 0.6, dur, 0.018);
      o.connect(b).connect(g).connect(out);
    }
    o.start(t);
    o.stop(t + dur + 0.03);
  },
  step: (near) => hiss(420 + near * 300, 0.05, 0.05 + near * 0.3),
  turn: () => hiss(900, 0.2, 0.25),
  got: () => (tone(660, 880, 0.12, 0.25, 'triangle'), tone(988, 1320, 0.2, 0.25, 'triangle', 0.1)),
  no: () => (tone(330, 300, 0.12, 0.2, 'square'), tone(277, 220, 0.24, 0.2, 'square', 0.13), [0.3, 0.42, 0.54].forEach((d) => hiss(500, 0.06, 0.4, d))),
  hop: () => [0, 0.13, 0.26].forEach((d) => hiss(600, 0.05, 0.3, d)),
  touch: () => (hiss(300, 0.12, 0.9), tone(196, 92, 0.4, 0.4, 'triangle')),
  chime: () => [659, 523, 587, 392].forEach((f, i) => tone(f, f * 0.999, 1.3, 0.14, 'sine', i * 0.42)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.32, 0.16, 'triangle', i * 0.11)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
