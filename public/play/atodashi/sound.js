/* 音はぜんぶ、その場で作る。拍は台をたたく音、「ぽん」だけ高い。 */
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export const sfx = {
  wake: () => ready(),
  beat: () => (tone(210, 120, 0.16, 0.6), tone(520, 400, 0.04, 0.2, 'triangle')),
  pon: () => (tone(330, 175, 0.2, 0.7), tone(1040, 880, 0.07, 0.28, 'triangle')),
  out: () => tone(700, 1100, 0.05, 0.16, 'triangle'),
  win: () => [784, 1175].forEach((f, i) => tone(f, f, 0.16, 0.2, 'triangle', i * 0.07)),
  lose: () => tone(220, 130, 0.28, 0.3, 'triangle'),
  draw: () => tone(520, 520, 0.09, 0.14, 'triangle'),
  bad: () => [0, 0.13].forEach((d) => tone(185, 170, 0.11, 0.34, 'square', d)),
  done: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 0.17, 'triangle', i * 0.1)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
