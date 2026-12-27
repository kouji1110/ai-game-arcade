/* 音はぜんぶ、その場で作る */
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export const play = {
  put: () => tone(240, 150, 0.09, 0.4, 'square'),
  take: () => tone(330, 520, 0.08, 0.14, 'triangle'),
  hop: (m) => tone(260 / Math.sqrt(m), 720 / Math.sqrt(m), 0.22, 0.24, 'triangle'),
  leap: () => tone(400, 620, 0.14, 0.12, 'triangle'),
  land: () => tone(150, 90, 0.07, 0.3),
  thud: () => tone(90, 38, 0.3, 0.7),
  bump: () => tone(210, 120, 0.09, 0.22, 'square'),
  bonk: () => tone(700, 380, 0.07, 0.16, 'square'),
  edge: () => tone(620, 760, 0.09, 0.1, 'triangle'),
  slip: () => tone(1500, 900, 0.25, 0.05),
  crack: () => [0, 0.05, 0.11].forEach((d, i) => tone(190 - i * 40, 50, 0.12, 0.45, 'square', d)),
  smash: () => [2100, 2900, 1700, 3400, 2500].forEach((f, i) => tone(f, f * 0.7, 0.16, 0.08, 'triangle', i * 0.035)),
  fell: () => tone(620, 70, 0.7, 0.2, 'triangle'),
  caught: () => [392, 330, 262].forEach((f, i) => tone(f, f, 0.13, 0.16, 'square', i * 0.12)),
  out: () => [660, 880].forEach((f, i) => tone(f, f, 0.13, 0.16, 'triangle', i * 0.1)),
  done: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.2, 0.14, 'triangle', i * 0.11)),
};
