/* 音はその場で作る。音がなくても遊べる */
let ac = null;
let out = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.6;
      out.connect(ac.destination);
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
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const [o, g] = [ac.createOscillator(), ac.createGain()];
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(sec, vol, f0, f1, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const n = Math.ceil(ac.sampleRate * sec);
  const b = ac.createBuffer(1, n, ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const [s, f, g] = [ac.createBufferSource(), ac.createBiquadFilter(), ac.createGain()];
  s.buffer = b;
  f.type = 'bandpass';
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + sec);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
  s.connect(f).connect(g).connect(out);
  s.start(t);
}
export const sfx = {
  put: () => tone(320, 480, 0.1, 0.2, 'triangle'),
  sneeze: () => (hiss(0.18, 0.15, 900, 1600), hiss(0.32, 0.6, 2600, 700, 0.24)),
  boing: () => (tone(180, 620, 0.16, 0.25, 'triangle'), tone(620, 300, 0.2, 0.18, 'triangle', 0.16)),
  bang: () => (tone(130, 60, 0.22, 0.6, 'triangle', 0.3), hiss(0.12, 0.3, 700, 300, 0.3)),
  splash: () => (hiss(0.5, 0.35, 1800, 500, 0.12), tone(500, 900, 0.1, 0.1, 'sine', 0.2)),
  step: () => [0, 0.28, 0.56].forEach((d) => tone(150, 110, 0.07, 0.35, 'triangle', d)),
  loud: () => [0, 0.14, 0.28, 0.42].forEach((d, i) => tone(300 + 90 * (i % 2), 280, 0.12, 0.12, 'sawtooth', d)),
  click: () => (tone(300, 900, 0.3, 0.1), tone(1500, 1200, 0.04, 0.25, 'square', 0.4)),
  slip: () => (tone(700, 160, 0.3, 0.2), tone(110, 60, 0.2, 0.6, 'triangle', 0.32)),
  cloth: () => hiss(0.35, 0.35, 600, 1500),
  pop: () => (tone(300, 420, 0.7, 0.05), hiss(0.1, 0.9, 2200, 900, 0.85)),
  splat: () => (tone(300, 900, 0.2, 0.15), hiss(0.15, 0.5, 500, 250, 0.3), tone(140, 80, 0.16, 0.5, 'triangle', 0.3)),
  drop: () => (tone(900, 400, 0.35, 0.1), tone(500, 1100, 0.09, 0.25, 'sine', 0.5)),
  sour: () => (tone(520, 700, 0.18, 0.14, 'triangle'), tone(700, 380, 0.3, 0.14, 'triangle', 0.18)),
  wind: () => hiss(0.9, 0.4, 400, 1100),
  swim: () => [0, 0.3, 0.6].forEach((d) => hiss(0.25, 0.25, 900, 1500, d)),
  ring: () => [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach((d) => tone(1700, 1700, 0.08, 0.1, 'square', d + 0.2)),
  bell: () => (tone(1050, 1045, 1, 0.16), tone(2110, 2100, 0.6, 0.06)),
  /** 巻きもどし: キュルキュル */
  back: () => [0, 0.07, 0.14, 0.21, 0.28, 0.35].forEach((d, i) => tone(900 + (i % 2) * 500, 1500 + (i % 3) * 300, 0.06, 0.09, 'sawtooth', d)),
  no: () => (tone(240, 180, 0.16, 0.25, 'triangle'), tone(180, 130, 0.24, 0.25, 'triangle', 0.14)),
  jam: () => (hiss(0.5, 0.3, 3000, 300), tone(400, 60, 0.6, 0.25, 'sawtooth')),
  yes: () => [392, 523, 659].forEach((f, i) => tone(f, f, 0.4, 0.16, 'triangle', i * 0.12)),
};
