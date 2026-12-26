/* 音はぜんぶ、その場で作る。 */
let ac;
export const sound = { on: true };
function tone(f, at = 0, len = 0.12, type = 'triangle', vol = 0.13, to = f) {
  if (!sound.on) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const [t, o, g] = [ac.currentTime + at, ac.createOscillator(), ac.createGain()];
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
/** 牌が卓に当たる、かたい音 */
function clack(at = 0, vol = 0.12) { tone(1500 + Math.random() * 300, at, 0.035, 'square', vol * 0.5, 700); tone(260, at, 0.05, 'triangle', vol, 150); }
export const play = {
  shout: () => [220, 330, 294].forEach((f, i) => tone(f, i * 0.09, 0.16, 'sawtooth', 0.06, f * 1.15)),
  pick: () => tone(420, 0, 0.06, 'triangle', 0.1, 560),
  put: () => clack(),
  riichi: () => { clack(0, 0.2); [523, 659, 784].forEach((f, i) => tone(f, 0.08 + i * 0.07, 0.2, 'triangle', 0.1)); },
  tick: (u) => tone(300 + u * 500, 0, 0.03, 'triangle', 0.05),
  win: () => [0, 4, 7, 12, 7, 12, 16].forEach((k, i) => tone(392 * 2 ** (k / 12), i * 0.1, 0.3, 'triangle', 0.14)),
  lose: () => [330, 294, 247].forEach((f, i) => tone(f, i * 0.2, 0.3, 'triangle', 0.11, f * 0.95)),
};
