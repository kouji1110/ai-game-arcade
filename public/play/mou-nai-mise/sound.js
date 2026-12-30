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
      out.gain.value = 0.7;
      out.connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function air(f0, f1, dur, vol, delay = 0, q = 0.8) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  const b = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  s.loop = true;
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(f0, t);
  b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t);
  s.stop(t + dur + 0.03);
}
export const sfx = {
  wake: () => ready(),
  /** 黒電話ではなく、駅前でふるえる携帯 */
  ring: () => [0, 0.09, 0.18, 0.27].forEach((d) => tone(880, 1100, 0.07, 0.07, 'triangle', d)),
  voice: () => tone(330, 300, 0.05, 0.05, 'triangle'),
  /** 姉さんの声は、少し低い */
  voice2: () => tone(220, 196, 0.07, 0.07, 'triangle'),
  step: () => air(500, 300, 0.05, 0.3),
  walk: () => [0, 0.27, 0.54, 0.81, 1.08, 1.35].forEach((d) => air(520, 280, 0.05, 0.26, d)),
  /** 昔があかりになって、ひらく */
  old: () => (air(300, 1500, 0.9, 0.16), [262, 330, 392, 494].forEach((f, i) => tone(f, f, 0.9, 0.09, 'triangle', i * 0.12))),
  /** ユイの絵になる */
  kid: () => [523, 659, 587, 784].forEach((f, i) => tone(f, f * 1.02, 0.16, 0.1, 'triangle', i * 0.1)),
  now: () => (air(1200, 260, 0.5, 0.14), tone(392, 262, 0.5, 0.07, 'triangle')),
  bark: () => [0, 0.26].forEach((d) => (tone(420, 170, 0.12, 0.2, 'sawtooth', d), air(900, 400, 0.1, 0.35, d))),
  bird: () => [0.9, 1.05, 1.5, 1.62].forEach((d) => tone(2300, 3100, 0.08, 0.05, 'sine', d)),
  done: () => [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f, 0.8, 0.1, 'triangle', i * 0.16)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
