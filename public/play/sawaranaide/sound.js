/* 音はぜんぶ、その場で作る */
let ac = null;
let out = null;
let hiss = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
      out.connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0);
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function air(f0, f1, dur, vol, delay = 0, q = 0.8) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  const b = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  s.loop = true;
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(f0, t);
  b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t);
  s.stop(t + dur + 0.03);
}
const meow = (f, d = 0) => (tone(f, f * 1.5, 0.12, 0.12, 'triangle', d), tone(f * 1.5, f * 0.9, 0.26, 0.12, 'triangle', d + 0.11));
/** 起きたことごとの音 */
const SOUND = {
  press: () => [0, 0.13, 0.26, 0.39, 0.52].forEach((d) => (tone(1240, 1230, 0.3, 0.16, 'triangle', d), tone(1870, 1860, 0.2, 0.07, 'sine', d))),
  wake: () => meow(520),
  tilt: () => tone(210, 150, 0.16, 0.2, 'triangle'),
  drop: () => (tone(120, 45, 0.3, 0.6), air(500, 160, 0.18, 0.5)),
  smash: () => (air(5200, 2600, 0.3, 0.5), [3100, 2500, 3900, 2100, 3400].forEach((f, i) => tone(f, f * 0.94, 0.2, 0.09, 'triangle', 0.03 + i * 0.045))),
  open: () => air(300, 900, 1.1, 0.4),
  cards: () => [0, 0.05, 0.1, 0.14, 0.17, 0.2, 0.23].forEach((d, i) => air(2600 + (i % 3) * 700, 2000, 0.05, 0.3, d)),
  pet: () => [0, 0.09, 0.18, 0.27, 0.36, 0.45].forEach((d) => tone(62, 58, 0.07, 0.4, 'triangle', d)),
  invase: () => (tone(300, 180, 0.14, 0.2), tone(240, 420, 0.1, 0.12, 'sine', 0.14)),
  blow: () => air(1800, 400, 0.35, 0.3),
  leave: () => [0, 0.16, 0.32].forEach((d) => tone(180, 90, 0.09, 0.3, 'triangle', d)),
  pressby: () => tone(420, 640, 0.3, 0.1),
  petby: () => tone(420, 640, 0.3, 0.1),
  balloon: () => tone(300, 900, 0.6, 0.1),
  rain: () => air(3200, 2800, 1.8, 0.24, 0, 0.4),
  wetcat: () => meow(700),
  melt: () => tone(500, 70, 0.8, 0.16),
  catvase: () => meow(420, 0.1),
};
export const sfx = {
  wake: () => ready(),
  event: (id) => SOUND[id]?.(),
  tear: () => (air(2400, 6000, 0.2, 0.4), air(1600, 3800, 0.09, 0.3, 0.16)),
  touch: () => tone(320, 240, 0.05, 0.12, 'triangle'),
  clear: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.4, 0.13, 'triangle', i * 0.11)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
