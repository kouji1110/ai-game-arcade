/* 音はぜんぶ、その場で作る。 */
let ac;
export const sound = { on: true };
function tone(f, at = 0, len = 0.12, type = 'triangle', vol = 0.13, to = f) {
  if (!sound.on) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  } catch { /* 音なしで遊べる */ }
}
export const play = {
  pick: () => tone(520, 0, 0.06, 'sine', 0.1, 640),
  put: (heavy) => tone(heavy ? 110 : 230, 0, heavy ? 0.2 : 0.1, 'triangle', heavy ? 0.3 : 0.18, heavy ? 55 : 150),
  crack: () => [2300, 3100, 1700].forEach((f, i) => tone(f, i * 0.04, 0.16, 'square', 0.035, f * 0.7)),
  bag: () => tone(340, 0, 0.07, 'sawtooth', 0.03, 900),
  /** うれしいことが続くほど、高くなる */
  up: (n) => [0, 4, 7].forEach((k, i) => tone(392 * 2 ** ((k + n * 2) / 12), 0.1 + i * 0.07, 0.2, 'triangle', 0.14)),
  pair: () => [0, 4, 7, 12, 16].forEach((k, i) => tone(523 * 2 ** (k / 12), 0.1 + i * 0.07, 0.26, 'triangle', 0.15)),
  down: () => [[330, 0.1], [262, 0.28]].forEach(([f, t]) => tone(f, t, 0.24, 'triangle', 0.14, f * 0.94)),
  first: () => tone(392, 0.1, 0.14, 'triangle', 0.1),
  win: () => [0, 4, 7, 12, 7, 12, 16].forEach((k, i) => tone(392 * 2 ** (k / 12), i * 0.1, 0.3, 'triangle', 0.16)),
};
