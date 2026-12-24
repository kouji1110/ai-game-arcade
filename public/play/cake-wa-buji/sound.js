/* 音はぜんぶ、その場で作る。鈴、足音、箱の中の音。 */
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
      out.gain.value = 0.75;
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
function hiss(f, dur, vol, q = 1, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const b = ac.createBiquadFilter();
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random() * 0.7);
  s.stop(t + dur + 0.03);
}
const NOTE = { do: 523.25, mi: 659.25, so: 784, la: 880, DO: 1046.5, MI: 1318.5, SO: 1568 };
export const sfx = {
  wake: () => ready(),
  step: (n) => hiss(n % 2 ? 620 : 520, 0.09, 0.07, 0.8),
  bell: (k) => { for (const [f, v] of [[2790, 0.05], [4130, 0.035], [5870, 0.016]]) tone(f * (1 + Math.random() * 0.01), 0, 0.22, v * (0.4 + k)); },
  slip: (k) => hiss(260, 0.16, 0.2 + k * 0.25, 1.6),
  splat: (k) => { hiss(380, 0.2, 0.3 + k * 0.3, 0.7); tone(150, 62, 0.16, 0.24); },
  drop: () => { tone(300, 170, 0.07, 0.2, 'triangle'); tone(260, 150, 0.06, 0.13, 'triangle', 0.1); },
  // ぶつかった: どん（体）と、こつ（手の中の箱）。強さは ぶつかった力のぶん
  bump: (k = 0.5) => { tone(140, 52, 0.26, 0.45 + k * 0.45); hiss(190, 0.18, 0.3 + k * 0.45); tone(430, 210, 0.07, 0.14 + k * 0.2, 'triangle', 0.05); hiss(2100, 0.05, 0.12 + k * 0.14, 1.4); },
  skid: (k) => { hiss(1500, 0.16, 0.1 + k * 0.2, 2.2); tone(170, 90, 0.1, 0.12 + k * 0.18); },
  lid: () => { hiss(900, 0.5, 0.09, 0.5); tone(NOTE.do, 0, 0.5, 0.07); tone(NOTE.so, 0, 0.7, 0.05, 'sine', 0.12); },
  good: () => ['do', 'mi', 'so', 'DO', 'MI', 'SO'].forEach((k, i) => tone(NOTE[k], 0, 0.6, 0.13, 'triangle', i * 0.08)),
  fair: () => ['mi', 'so', 'la'].forEach((k, i) => tone(NOTE[k], 0, 0.45, 0.12, 'triangle', i * 0.13)),
  sad: () => { tone(330, 250, 0.35, 0.14, 'triangle'); tone(262, 165, 0.7, 0.14, 'triangle', 0.32); },
  tap: () => tone(880, 0, 0.09, 0.08, 'triangle'),
};
