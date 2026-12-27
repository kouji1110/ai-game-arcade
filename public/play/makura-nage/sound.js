/* 音はぜんぶ、その場で作る。こけしに当たると、木の音がする */
let ac = null;
let out = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(ac.destination);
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function air(f, dur, vol, q = 1) {
  if (!ready()) return;
  const n = Math.ceil(ac.sampleRate * dur);
  const b = ac.createBuffer(1, n, ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
  const s = ac.createBufferSource();
  const l = ac.createBiquadFilter();
  const g = ac.createGain();
  l.type = 'bandpass';
  l.frequency.value = f;
  l.Q.value = q;
  g.gain.value = vol;
  s.buffer = b;
  s.connect(l).connect(g).connect(out);
  s.start();
}
export const play = {
  throw: (k, mine) => air(k === 'futon' ? 260 : 700, k === 'futon' ? 0.4 : 0.16, mine ? 0.5 : 0.28),
  wood(big) {
    tone(big ? 620 : 880, big ? 560 : 820, 0.09, 0.4, 'triangle');
    tone(big ? 300 : 420, big ? 280 : 400, 0.05, 0.25, 'square');
    if (big) air(180, 0.25, 0.8);
  },
  puff: () => air(420, 0.14, 0.5),
  ouch() {
    air(200, 0.22, 0.9);
    tone(240, 110, 0.2, 0.25, 'triangle');
  },
  roll() {
    [0, 0.13, 0.24, 0.33, 0.4].forEach((d, i) => tone(700 - i * 40, 640 - i * 40, 0.07, 0.3 - i * 0.04, 'triangle', d));
  },
  click: () => tone(1500, 1300, 0.03, 0.3, 'square'),
  door() {
    air(900, 0.35, 0.35, 0.6);
    tone(130, 90, 0.12, 0.35, 'triangle', 0.3);
  },
  win() {
    [392, 440, 587, 659, 880].forEach((f, i) => tone(f, f * 0.995, 0.5, 0.18, 'triangle', i * 0.09));
  },
  lose() {
    [330, 294, 220].forEach((f, i) => tone(f, f * 0.98, 0.35, 0.18, 'triangle', i * 0.17));
  },
  steps() {
    for (let i = 0; i < 6; i++) tone(95, 60, 0.13, 0.25 + i * 0.09, 'triangle', i * 0.29);
  },
  slide: () => air(1100, 0.28, 0.5, 0.7),
  scold() {
    [0, 0.12].forEach((d) => tone(1900, 2100, 0.1, 0.12, 'square', d));
    air(200, 0.2, 0.6);
  },
  eat: () => tone(520, 640, 0.07, 0.2, 'triangle'),
};
