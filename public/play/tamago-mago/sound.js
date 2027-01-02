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
export const sfx = {
  wake: () => ready(),
  /** 字を置く。1字ごとに、少しずつ高く */
  put: (n) => (air(1800, 900, 0.04, 0.25), tone(330 * 1.12 ** n, 320 * 1.12 ** n, 0.09, 0.16, 'triangle')),
  back: () => tone(300, 220, 0.07, 0.12, 'triangle'),
  /** 字をうつ。軽い、ふっという音 */
  shot: () => (air(900, 3200, 0.07, 0.6, 0, 1.4), tone(720, 240, 0.09, 0.16, 'triangle'), tone(190, 120, 0.12, 0.2, 'triangle', 0.16)),
  /** 物が変わる */
  poof: () => (air(400, 1800, 0.2, 0.25, 0.1), tone(392, 587, 0.18, 0.12, 'triangle', 0.14)),
  /** 使った字が落ちる */
  drop: (q) => tone(520 - 220 * q, 180, 0.09, 0.1, 'triangle'),
  look: () => tone(620, 760, 0.07, 0.07),
  no: () => (tone(170, 130, 0.12, 0.2, 'triangle'), tone(150, 110, 0.16, 0.2, 'triangle', 0.13)),
  found: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.26, 0.14, 'triangle', i * 0.07)),
  last: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.5, 0.13, 'triangle', i * 0.13)),
  straw: () => [0, 0.12, 0.22, 0.36, 0.47, 0.6, 0.7, 0.85].forEach((d, i) => tone(160 + (i % 3) * 70, 330 + (i % 2) * 90, 0.09, 0.2, 'sawtooth', 1 + d)),
  peel: (n) => air(1400 + n * 200, 3400, 0.14, 0.35),
  rise: () => (tone(70, 110, 1.6, 0.35), air(500, 1400, 1.6, 0.35)),
  far: () => tone(520, 210, 1.5, 0.1),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
