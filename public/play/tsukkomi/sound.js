/* 音はぜんぶ、その場で作る。音がなくても、顔と字で分かる */
let ac = null;
let out = null;
let noise = null;
export const sound = { on: true };
export function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
  if (!off) ready();
}
function hiss(dur, freq, vol, delay = 0, q = 1) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.8);
  s.stop(t + dur + 0.02);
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
/** 拍手。n 人ぶん */
function claps(n, dur) {
  for (let i = 0; i < Math.min(110, n * 4); i += 1) hiss(0.035, 900 + Math.random() * 1500, 0.1 + Math.random() * 0.12, Math.random() * dur, 1.4);
}
export const sfx = {
  talk: () => tone(150 + Math.random() * 45, 120, 0.05, 0.07, 'triangle'),
  glass: () => [2900, 4100, 5300].forEach((f, i) => tone(f, f * 0.96, 0.18, 0.05, 'triangle', i * 0.03)),
  pan: () => (hiss(0.09, 1700, 1.1, 0, 0.6), hiss(0.2, 700, 0.5, 0.005, 0.7), tone(210, 90, 0.08, 0.5)),
  claps: (n) => claps(n, 0.7 + n / 40),
  cough: () => (hiss(0.09, 420, 0.3, 0.3, 2), hiss(0.12, 360, 0.25, 0.52, 2)),
};
