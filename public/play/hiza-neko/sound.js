/* 音はぜんぶ、その場で作る。ふだんは、布のすれる音と、のどを鳴らす音だけ。 */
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
export const sfx = {
  wake: ready,
  take: () => (hiss(900, 1600, 1.4, 0.07, 0.2), tone(300, 420, 0.07, 0.1, 'triangle')),
  rub: (v) => hiss(500 + v * 900, 420 + v * 700, 0.8, 0.12, 0.03 + v * 0.09),
  ring: () => (bell(2350, 0.13), bell(2510, 0.1, 0.07)),
  clang: () => (bell(890, 0.14), hiss(2600, 1300, 3, 0.09, 0.2)),
  bump: () => (tone(120, 62, 0.16, 0.42), hiss(300, 160, 1, 0.1, 0.18)),
  splash: () => hiss(1500, 640, 2.2, 0.14, 0.16),
  fall: () => (tone(190, 70, 0.2, 0.4), hiss(3200, 900, 1.2, 0.35, 0.42), bell(1500, 0.12, 0.03), bell(2230, 0.09, 0.1)),
  heavy: () => tone(96, 84, 0.18, 0.24, 'triangle'),
  short: () => hiss(700, 400, 1, 0.09, 0.08),
  turn: () => (tone(520, 440, 0.06, 0.09, 'square'), tone(700, 640, 0.07, 0.07, 'square', 0.09)),
  on: () => (tone(520, 520, 0.07, 0.1, 'square'), tone(780, 780, 0.1, 0.1, 'square', 0.1)),
  off: () => (tone(780, 780, 0.07, 0.1, 'square'), tone(520, 520, 0.1, 0.1, 'square', 0.1)),
  hum: () => hiss(340, 330, 5, 0.3, 0.07),
  phone: () => [0, 0.16, 0.32].forEach((d) => (tone(988, 988, 0.12, 0.05, 'triangle', d), tone(1318, 1318, 0.12, 0.04, 'triangle', d + 0.08))),
  purr: () => [0, 1, 2, 3, 4, 5].forEach((i) => hiss(130, 95, 1.5, 0.045, 0.3, 'lowpass', i * 0.045)),
  got: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 0.12, 'triangle', i * 0.085)),
  meow: () => (tone(520, 760, 0.16, 0.16, 'triangle'), tone(760, 430, 0.34, 0.16, 'triangle', 0.15)),
};
