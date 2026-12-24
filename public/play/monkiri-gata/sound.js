/* 音はぜんぶ、その場で作る。はさみ、紙、開いたときの琴。 */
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
      out.gain.value = 0.7;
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
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random() * 0.6);
  s.stop(t + dur + 0.03);
}
/** 琴の糸1本 */
function pluck(f, delay, vol = 0.22) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  for (const [k, v, d] of [[1, 1, 1.5], [2, 0.45, 0.8], [3.01, 0.2, 0.4]]) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f * k * 1.012, t);
    o.frequency.exponentialRampToValueAtTime(f * k, t + 0.06);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d + 0.03);
  }
}
const KOTO = [293.7, 311.1, 392, 440, 466.2, 587.3, 622.3, 784];
export const sfx = {
  wake: () => ready(),
  snip: () => (hiss(5200, 2600, 0.09, 0.35, 0, 3), hiss(3400, 6400, 0.05, 0.3, 0.09, 4)),
  drop: () => hiss(900, 420, 0.28, 0.16),
  flap: (i) => hiss(700 + i * 90, 1900 + i * 120, 0.13, 0.3),
  no: () => pluck(196, 0, 0.14),
  end(score) {
    const k = score >= 95 ? 8 : score >= 85 ? 6 : score >= 70 ? 4 : 2;
    for (let i = 0; i < k; i++) pluck(KOTO[score >= 70 ? i : 1 - i], i * 0.09);
  },
  fall: () => [0, 0.09, 0.2, 0.28].forEach((d) => hiss(1300, 500, 0.12, 0.25, d)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
