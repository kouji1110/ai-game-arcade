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
/** 風や水の音 */
function wind(band, vol, dur, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  const b = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  s.playbackRate.value = 0.25 / dur;
  b.type = 'bandpass';
  b.frequency.setValueAtTime(band, t);
  b.frequency.linearRampToValueAtTime(band * 1.8, t + dur);
  b.Q.value = 1.2;
  g.gain.value = vol;
  s.connect(b).connect(g).connect(out);
  s.start(t);
}
const run = (fs, step, dur, vol) => fs.forEach((f, i) => tone(f, f * 0.998, dur, vol, 'triangle', i * step));
export const sfx = {
  wake: () => ready(),
  smell: () => wind(900, 0.22, 0.3),
  neko: () => (tone(620, 880, 0.13, 0.09, 'triangle'), tone(880, 520, 0.24, 0.08, 'triangle', 0.13)),
  mado: () => wind(500, 0.5, 0.7),
  yutanpo: () => tone(150, 95, 0.2, 0.2),
  mizu: () => (tone(420, 900, 0.09, 0.12), tone(520, 1150, 0.1, 0.09, 'sine', 0.1)),
  /** 夢が変わるとき */
  dream: () => run([523, 698, 880], 0.07, 0.5, 0.045),
  hit: () => run([659, 784, 988, 1319], 0.1, 0.5, 0.1),
  turn: () => wind(260, 0.6, 0.45),
  up: () => tone(330, 160, 0.4, 0.14, 'square'),
  morning: () => run([392, 523, 659, 784, 1047], 0.13, 0.7, 0.09),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
