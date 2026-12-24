/* 音は、その場で作る。足音は低い太鼓、家は木づちの音 */
export const sound = { on: true };
let ac = null;
let bus = null;
function out() {
  if (!sound.on) return null;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (!bus) {
      bus = ac.createGain();
      bus.gain.value = 0.5;
      bus.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  } catch {
    return null;
  }
}
function note(f, at, len, vol, type = 'sine', to = f) {
  const a = out();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const v = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(v).connect(bus);
  o.start(t);
  o.stop(t + len + 0.03);
}
const koto = (n, at, vol = 0.22) => {
  const f = 293.66 * 2 ** (n / 12);
  note(f, at, 0.9, vol, 'triangle');
  note(f * 2, at, 0.4, vol * 0.3);
};
export const sfx = {
  step: () => note(92, 0, 0.34, 0.8, 'sine', 48),
  no: () => (note(150, 0, 0.1, 0.35, 'triangle', 110), note(130, 0.12, 0.12, 0.35, 'triangle', 95)),
  build: (n) => {
    for (let k = 0; k < Math.min(n, 4); k++) note(720 + (k % 2) * 160, 0.32 + k * 0.09, 0.07, 0.3, 'triangle', 520);
  },
  tree: () => note(300, 0.3, 0.3, 0.25, 'sawtooth', 90),
  gift: () => (koto(7, 0), koto(12, 0.1)),
  undo: () => (koto(7, 0, 0.12), koto(0, 0.08, 0.12)),
  win: () => [0, 2, 7, 9, 14, 19].forEach((n, i) => koto(n, i * 0.13)),
};
export function hush() {
  try {
    ac?.suspend();
  } catch {
    /* 音なしで遊べる */
  }
}
