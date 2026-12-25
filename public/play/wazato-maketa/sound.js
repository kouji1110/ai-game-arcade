/* 音はぜんぶ、その場で作る */
let ac = null;
let out = null;
let hiss = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.8;
      out.connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate / 4, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
/** カードを台に置く音 */
function slap(f, vol) {
  if (!ready()) return;
  const s = ac.createBufferSource();
  const b = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = 0.8;
  g.gain.value = vol;
  s.connect(b).connect(g).connect(out);
  s.start();
  tone(170, 90, 0.09, vol * 0.5);
}
const run = (fs, step, dur, vol, type) => fs.forEach((f, i) => tone(f, f * 0.998, dur, vol, type, i * step));
export const sfx = {
  wake: () => ready(),
  mine: () => slap(1500, 0.5),
  theirs: () => slap(1050, 0.4),
  glad: () => run([659, 880], 0.08, 0.16, 0.1, 'triangle'),
  sad: () => run([330, 277], 0.1, 0.18, 0.09, 'triangle'),
  eye: () => tone(260, 390, 0.32, 0.09, 'sine'),
  kept: () => run([784, 988, 1175], 0.07, 0.18, 0.1, 'triangle'),
  doubt: () => (tone(311, 294, 0.5, 0.13, 'sawtooth'), tone(233, 220, 0.6, 0.12, 'triangle', 0.14)),
  back: () => tone(520, 380, 0.1, 0.07, 'triangle'),
  win: () => run([523, 659, 784, 1047, 1319], 0.09, 0.3, 0.12, 'triangle'),
  lose: () => run([392, 349, 294], 0.16, 0.34, 0.11, 'triangle'),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
