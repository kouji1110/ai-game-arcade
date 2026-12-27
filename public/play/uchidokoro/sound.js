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
const run = (fs, step, dur, vol) => fs.forEach((f, i) => tone(f, f * 0.995, dur, vol, 'triangle', i * step));
export const sfx = {
  wake: () => ready(),
  /** 筆で点を打つ */
  put: () => (tone(210, 120, 0.09, 0.22), rub(1800, 0.3, 0.09)),
  /** 貼った人のつもりどおり */
  right: () => run([523, 659, 784], 0.08, 0.26, 0.11),
  /** 打ちどころが悪い（でも読める）: 三味線のように、すこしずれる */
  wrong: () => run([392, 415, 622, 587], 0.075, 0.2, 0.12),
  lost: () => (tone(330, 262, 0.16, 0.08, 'triangle'), tone(262, 220, 0.22, 0.08, 'triangle', 0.17)),
  done: () => run([523, 587, 784, 880, 1047], 0.09, 0.4, 0.11),
  last: () => run([392, 440, 523, 587, 659, 784, 1047], 0.13, 0.8, 0.1),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
