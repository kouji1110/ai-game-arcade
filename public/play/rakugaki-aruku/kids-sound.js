/* 「えが あるくよ」の音。ぜんぶ、その場で作る。 */
let ac = null;
const ready = () => {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch {
    ac = null;
  }
  return ac;
};
function tone(f0, f1, dur, vol, type = 'triangle', delay = 0) {
  if (!ac) return;
  const t = ac.currentTime + delay;
  const [o, e] = [ac.createOscillator(), ac.createGain()];
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  e.gain.setValueAtTime(0.0001, t);
  e.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(e).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175];
export const sfx = {
  wake: ready,
  line: () => tone(420, 520, 0.09, 0.07),
  leg: (i) => tone(200, 560, 0.2, 0.16, 'sine', i * 0.12),
  eyes: () => [0, 0.09].forEach((d) => tone(1200, 1500, 0.07, 0.07, 'sine', d)),
  step: (heavy) => tone(heavy ? 130 : 190, 80, 0.07, 0.09, 'sine'),
  cheer: (i) => tone(SCALE[i % 7], SCALE[i % 7] * 1.02, 0.14, 0.11),
  full: () => [0, 2, 4].forEach((k, i) => tone(SCALE[k + 1], SCALE[k + 1], 0.16, 0.1, 'triangle', i * 0.07)),
  mark: (id) => ({
    hana: () => tone(900, 1300, 0.22, 0.1, 'sine'),
    neko: () => (tone(620, 900, 0.14, 0.1, 'sawtooth'), tone(900, 480, 0.24, 0.08, 'sawtooth', 0.13)),
    posuto: () => (tone(240, 240, 0.08, 0.14, 'square'), tone(180, 180, 0.1, 0.12, 'square', 0.1)),
    zou: () => tone(180, 520, 0.5, 0.12, 'sawtooth'),
    umi: () => [0, 0.08, 0.16, 0.24].forEach((d, i) => tone(500 + i * 220, 200, 0.25, 0.08, 'sine', d)),
    ouchi: () => (tone(880, 880, 0.1, 0.1, 'sine'), tone(660, 660, 0.18, 0.1, 'sine', 0.12)),
    daruma: () => [0, 0.1].forEach((d, i) => tone(300 + i * 160, 500 + i * 200, 0.14, 0.1, 'sine', d)),
    usagi: () => [0, 0.14].forEach((d) => tone(400, 1100, 0.1, 0.09, 'sine', d)),
    momi: () => [0, 0.04, 0.09].forEach((d, i) => tone(340 - i * 70, 80, 0.2, 0.07, 'square', d)),
    yama: () => [0, 0.12, 0.24].forEach((d, i) => tone(SCALE[i * 2], SCALE[i * 2], 0.2, 0.1, 'triangle', d)),
  })[id]?.(),
  jump: () => tone(330, 980, 0.22, 0.12, 'sine'),
  thud: () => tone(160, 60, 0.14, 0.14, 'sine'),
  puff: () => [0, 0.03, 0.06].forEach((d, i) => tone(300 - i * 60, 70, 0.22, 0.07, 'square', d)),
  whee: () => tone(300, 900, 0.8, 0.08, 'triangle'),
  scoop: () => [0, 2, 4].forEach((k, i) => tone(SCALE[k], SCALE[k + 2], 0.12, 0.1, 'sine', i * 0.08)),
  lift: () => [0, 0.3, 0.6, 0.9].forEach((d) => tone(620, 700, 0.12, 0.07, 'triangle', d)),
  party: () => [0, 2, 4, 5, 4, 5].forEach((k, i) => tone(SCALE[k], SCALE[k], 0.2, 0.12, 'triangle', i * 0.12)),
};
