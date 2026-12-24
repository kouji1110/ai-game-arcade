/* 音はぜんぶ、その場で作る。話し声のかわりの小さな音、時計、ひとくち */
let ac = null;
let out = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function tone(f, dur, vol, delay = 0, type = 'triangle', to = f) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}
const VOICE = { haha: 392, chichi: 196, imo: 587, baa: 294, me: 330 };
export const sfx = {
  wake: () => ready(),
  /** だれが話しているかは、高さで分かる */
  talk: (w, n = 4) => Array.from({ length: n }, (_, i) => tone(VOICE[w] * [1, 1.12, 0.94, 1.06, 0.9][i % 5], 0.09, 0.09, i * 0.085, 'sine')),
  step: () => tone(120, 0.09, 0.14, 0, 'sine', 80),
  bite: () => (tone(520, 0.08, 0.14, 0, 'triangle', 240), tone(460, 0.1, 0.12, 0.17, 'triangle', 200)),
  yes: () => (tone(523, 0.14, 0.12), tone(659, 0.22, 0.12, 0.1)),
  hmm: () => tone(262, 0.3, 0.12, 0, 'sine', 247),
  caught: () => (tone(233, 0.5, 0.2, 0, 'sawtooth', 220), tone(247, 0.5, 0.14, 0, 'sawtooth', 233), tone(98, 0.6, 0.2, 0.02, 'sine', 70)),
  win: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.4, 0.13, 0.1 + i * 0.13)),
  told: () => [330, 392, 523].forEach((f, i) => tone(f, 0.7, 0.13, i * 0.24, 'sine')),
  meow: () => tone(620, 0.35, 0.1, 0, 'triangle', 480),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
