/* 音はぜんぶ、その場で作る。皿の鳴る音は、わざと整数倍でない高さを重ねる。 */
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
function hiss(f0, f1, dur, vol, delay = 0, q = 1) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const b = ac.createBiquadFilter();
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(f0, t);
  b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random() * 0.6);
  s.stop(t + dur + 0.03);
}
/** せとものが1回鳴る */
function clink(f, delay = 0, vol = 0.16, long = 0.5) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  for (const [k, v, d] of [[1, 1, 1], [2.76, 0.6, 0.55], [5.4, 0.35, 0.3], [8.9, 0.16, 0.16]]) {
    if (f * k > 16000) continue;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = f * k;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d * long);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d * long + 0.03);
  }
}
const UP = [523.3, 587.3, 698.5, 784, 880, 1046.5, 1174.7, 1396.9, 1568, 1760, 2093, 2349.3];
export const sfx = {
  wake: () => ready(),
  crash(n) {
    hiss(2400, 900, 0.16, 0.5);
    for (let i = 0; i < n + 4; i++) clink(900 + Math.random() * 1900, 0.01 + Math.random() * 0.42 * (i / n), 0.12, 0.22);
  },
  pick: () => clink(2100, 0, 0.05, 0.12),
  put: () => (hiss(700, 300, 0.07, 0.22), clink(1500, 0, 0.03, 0.08)),
  turn: () => hiss(1500, 2300, 0.05, 0.1),
  /** つながるたびに、少しずつ高く */
  join: (i) => clink(UP[Math.min(UP.length - 1, i)], 0, 0.2, 0.9),
  pour: (i) => clink(UP[i % UP.length], 0, 0.05, 1.4),
  done: () => [0, 2, 4, 7].forEach((k, i) => clink(UP[k], i * 0.13, 0.15, 1.8)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
