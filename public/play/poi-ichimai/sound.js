/* 音はぜんぶ、その場で作る。水、紙、おわん。 */
let ac = null;
let noise = null;
let out = null;
export const sound = { on: true };

function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.9;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(freq, to, q, dur, vol, type = 'bandpass', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random());
  s.stop(t + dur + 0.03);
}
/** 水のしずくひとつ。 */
const drip = (f, vol, delay = 0) => tone(f, f * 1.7, 0.09, vol, 'sine', delay);
const SCALE = [0, 2, 4, 7, 9]; // お囃子の、ヨナ抜き
const note = (n) => 392 * 2 ** ((SCALE[n % 5] + 12 * Math.floor(n / 5)) / 12);

export const sfx = {
  wake: () => ready(),
  tick: () => tone(700, 900, 0.05, 0.07),
  /** すくい上げる。水が、ざばっ */
  lift: (n) => {
    hiss(500, 2600, 0.7, 0.3, 0.26);
    hiss(2600, 900, 0.9, 0.5, 0.09, 'bandpass', 0.16);
    for (let i = 0; i < 4 + n * 2; i++) drip(900 + Math.random() * 900, 0.035, 0.25 + Math.random() * 0.6);
  },
  /** 紙の上で、ぴちぴち */
  flop: (big) => [0, 0.13, 0.24, 0.4].forEach((d) => hiss(big ? 700 : 1300, big ? 300 : 700, 1.6, 0.06, 0.24, 'bandpass', d + Math.random() * 0.03)),
  /** おわんへ、ぽちゃん。多くなるほど高い */
  plop: (n) => {
    drip(330, 0.22);
    hiss(700, 1500, 1.5, 0.12, 0.16);
    tone(note(n - 1), 0, 0.5, 0.11, 'triangle', 0.05);
    tone(note(n - 1) * 2, 0, 0.28, 0.035, 'sine', 0.05);
  },
  many: (n) => Array.from({ length: n + 1 }, (_, i) => tone(note(i * 2 + 5), 0, 0.3, 0.07, 'triangle', 0.1 + i * 0.07)),
  /** みしっ */
  creak: () => [0, 0.09, 0.15, 0.24].forEach((d, i) => hiss(1800 + i * 500, 900, 9, 0.05, 0.42, 'bandpass', d)),
  /** びりっ */
  tear: () => {
    for (let i = 0; i < 9; i++) hiss(2400 + Math.random() * 2600, 1500, 1.2, 0.05, 0.32, 'bandpass', i * 0.026);
    hiss(700, 200, 0.7, 0.4, 0.3, 'lowpass', 0.2);
    drip(260, 0.2, 0.26);
  },
  fall: () => hiss(500, 1300, 0.8, 0.5, 0.26, 'bandpass', 0.35),
  over: () => {
    [0, 0.13, 0.26, 0.52].forEach((d, i) => tone([392, 440, 587, 784][i], 0, 0.6, 0.1, 'triangle', 0.3 + d));
    hiss(400, 1800, 0.6, 0.8, 0.2);
  },
};
export function hush(on) {
  if (!ac) return;
  if (on) ac.suspend();
  else if (sound.on) ac.resume();
}
