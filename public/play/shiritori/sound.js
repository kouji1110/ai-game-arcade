/* 音はぜんぶ、その場で作る。子どもの声は、言葉の長さだけ鳴る小さな音 */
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
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  } catch { /* 音なしで遊べる */ }
}
export const play = {
  pick: () => tone(520, 0, 0.06, 'sine', 0.09, 640),
  /** 大人が言う。ひくい声で、さいごの「ん」が下がる */
  say: (n) => { for (let i = 0; i < n; i++) tone(i === n - 1 ? 150 : 190 + (i % 3) * 12, i * 0.075, 0.09, 'triangle', 0.16, i === n - 1 ? 118 : 185); },
  /** 子ども。年が上がると、声もひくくなる */
  kid: (n, age) => { const f = 660 - age * 17; for (let i = 0; i < n; i++) tone(f * [1, 1.12, 1.25, 1.12][i % 4], i * 0.08, 0.1, 'square', 0.045, f * 1.05); },
  slap: () => { tone(240, 0, 0.07, 'square', 0.07, 90); tone(1400, 0, 0.03, 'square', 0.03, 500); },
  lose: () => [[523, 0], [659, 0.1], [784, 0.2], [784, 0.36]].forEach(([f, t]) => tone(f, t, 0.13, 'square', 0.05)),
  win: () => [0, 4, 7, 12, 9, 7].forEach((k, i) => tone(262 * 2 ** (k / 12), i * 0.17, 0.42, 'sine', 0.15)),
};
