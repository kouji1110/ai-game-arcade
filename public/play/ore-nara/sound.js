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
export const play = {
  /** 拡声器 */
  shout: () => [220, 330, 294].forEach((f, i) => tone(f, i * 0.09, 0.16, 'sawtooth', 0.07, f * 1.15)),
  pick: () => tone(420, 0, 0.07, 'triangle', 0.12, 560),
  run: () => [500, 620].forEach((f, i) => tone(f, i * 0.07, 0.07, 'square', 0.04)),
  no: () => tone(150, 0, 0.12, 'square', 0.05, 110),
  /** 帰る人のひとこと */
  grumble: () => tone(170 + Math.random() * 60, 0, 0.16, 'sawtooth', 0.035, 110),
  win: () => [0, 4, 7, 12, 7, 12, 16].forEach((k, i) => tone(392 * 2 ** (k / 12), i * 0.1, 0.3, 'triangle', 0.16)),
  lose: () => [330, 294, 247].forEach((f, i) => tone(f, i * 0.2, 0.3, 'triangle', 0.13, f * 0.95)),
};
