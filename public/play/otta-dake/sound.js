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
      for (let i = 0; i < d.length; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 1.4;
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
/** 紙のこすれる音。band が高いほど、かたい紙 */
function rub(band, vol, dur = 0.16, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  const b = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  s.playbackRate.value = 0.25 / dur;
  b.type = 'bandpass';
  b.frequency.setValueAtTime(band * 0.7, t);
  b.frequency.linearRampToValueAtTime(band, t + dur);
  b.Q.value = 0.7;
  g.gain.value = vol;
  s.connect(b).connect(g).connect(out);
  s.start(t);
}
const run = (fs, step, dur, vol) => fs.forEach((f, i) => tone(f, f * 0.998, dur, vol, 'triangle', i * step));
export const sfx = {
  wake: () => ready(),
  grab: () => rub(2600, 0.12, 0.07),
  /** 1字ぶん動くたび */
  tick: (n) => rub(3000 + n * 180, 0.16, 0.05),
  crease: () => (rub(4200, 0.5, 0.16), rub(5200, 0.28, 0.07, 0.13)),
  open: () => rub(2200, 0.4, 0.24),
  stuck: () => tone(150, 120, 0.12, 0.12, 'triangle'),
  found: () => run([740, 988], 0.09, 0.2, 0.1),
  win: () => run([523, 659, 784, 1047], 0.1, 0.34, 0.12),
  last: () => run([392, 494, 587, 740, 880], 0.26, 0.9, 0.09),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
