/* 音はぜんぶ、その場で作る。手をつなぐ音は、列が長いほど高い。 */
let ac = null;
let out = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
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
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const step = (n) => SCALE[Math.min(SCALE.length - 1, Math.max(0, n))];
export const sfx = {
  wake: () => ready(),
  join: (n) => (tone(step(n - 1), step(n - 1), 0.16, 0.22, 'triangle'), tone(step(n + 1), step(n + 1), 0.2, 0.16, 'triangle', 0.08)),
  cry: () => tone(740, 560, 0.24, 0.06),
  snap: () => (tone(420, 150, 0.2, 0.3, 'triangle'), tone(1300, 500, 0.06, 0.14, 'square')),
  creak: (k) => tone(210 + k * 160, 250 + k * 190, 0.07, 0.05 + k * 0.05, 'triangle'),
  home: (n) => tone(step((n - 1) % 8), step((n - 1) % 8) * 1.005, 0.2, 0.24, 'triangle'),
  want: () => tone(620, 830, 0.15, 0.1),
  ready: () => (tone(300, 260, 0.05, 0.16, 'triangle'), tone(300, 260, 0.05, 0.16, 'triangle', 0.16)),
  drum: () => (tone(125, 52, 0.5, 0.8), tone(230, 90, 0.12, 0.3, 'triangle')),
  bell: () => [98, 147, 233, 311].forEach((f, i) => tone(f, f * 0.995, 5 - i, 0.42 / (i + 1))),
  tick: () => tone(1050, 1000, 0.04, 0.09, 'triangle'),
  scarf: () => [659, 784, 659, 523].forEach((f, i) => tone(f, f, 0.34, 0.11, 'sine', i * 0.2)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 0.17, 'triangle', i * 0.1)),
  over: () => tone(330, 262, 0.4, 0.17, 'triangle'),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
