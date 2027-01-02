/* 音はぜんぶ、その場で作る。うわさは1人ごとに少しずつ高くなる */
let ac = null, out = null;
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
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export const sfx = {
  wake: () => ready(),
  pick: () => tone(520, 560, 0.05, 0.15, 'triangle'),
  hop: (n, mood) => (mood === 'like' ? tone(440 * 1.122 ** Math.min(n, 9), 470 * 1.122 ** Math.min(n, 9), 0.11, 0.2, 'triangle') : mood === 'none' ? tone(300, 290, 0.05, 0.1) : tone(190, 150, 0.16, 0.2, 'triangle')),
  liar: () => tone(330, 120, 0.3, 0.2, 'sawtooth'),
  press: () => [0, 0.07, 0.14, 0.21].forEach((d) => tone(1300, 900, 0.04, 0.12, 'square', d)),
  chalk: (me) => tone(me ? 1500 : 1000, me ? 1300 : 900, 0.05, 0.14, 'triangle'),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.32, 0.16, 'triangle', i * 0.11)),
  lose: () => [392, 349, 311].forEach((f, i) => tone(f, f, 0.3, 0.16, 'triangle', i * 0.18)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
