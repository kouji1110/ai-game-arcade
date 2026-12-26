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
  /** 笛 */
  whistle: (n = 1) => { for (let i = 0; i < n; i++) { tone(2300, i * 0.28, 0.2, 'square', 0.035, 2380); tone(2350, i * 0.28 + 0.02, 0.18, 'sine', 0.05, 2300); } },
  /** ゴムのボタン */
  key: () => tone(190, 0, 0.05, 'triangle', 0.16, 130),
  drop: () => tone(140, 0, 0.07, 'triangle', 0.18, 90),
  kick: () => tone(120, 0, 0.05, 'sine', 0.12, 60),
  shout: () => tone(300, 0, 0.22, 'sawtooth', 0.06, 420),
  no: () => tone(150, 0, 0.12, 'square', 0.05, 110),
  goal: () => [0, 4, 7, 12, 16].forEach((k, i) => tone(330 * 2 ** (k / 12), i * 0.07, 0.35, 'triangle', 0.14)),
  against: () => [262, 208, 165].forEach((f, i) => tone(f, i * 0.16, 0.26, 'triangle', 0.13, f * 0.94)),
};
