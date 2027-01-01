/* 音はぜんぶ、その場で作る。むいているあいだの「しゃー」は、うすいほど高い。 */
let ac = null, out = null, hiss = null, band = null, level = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
      out.connect(ac.destination);
      const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      hiss = ac.createBufferSource();
      hiss.buffer = buf;
      hiss.loop = true;
      band = ac.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 1.4;
      level = ac.createGain();
      level.gain.value = 0;
      hiss.connect(band).connect(level).connect(out);
      hiss.start();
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
/** mm: いまの厚さ。0 なら止まっている */
export function peel(mm) {
  if (!ac || !level) return;
  const t = ac.currentTime;
  level.gain.setTargetAtTime(mm && sound.on ? 0.05 + Math.min(8, mm) * 0.012 : 0, t, 0.04);
  if (mm) band.frequency.setTargetAtTime(5200 / (0.55 + mm * 0.32), t, 0.05);
}
export const sfx = {
  wake: () => ready(),
  place: () => (tone(620, 590, 0.09, 0.22, 'triangle'), tone(930, 900, 0.14, 0.14, 'triangle', 0.06)),
  turn: () => tone(300, 290, 0.06, 0.16, 'triangle'),
  tear: () => (tone(1900, 240, 0.07, 0.3, 'square'), tone(150, 70, 0.22, 0.4, 'sine', 0.03)),
  tug: () => (tone(210, 390, 0.3, 0.3, 'triangle'), tone(95, 120, 0.3, 0.3, 'sine')),
  pick: () => tone(1250, 1180, 0.04, 0.22, 'triangle'),
  goal: () => [392, 523, 659, 784].forEach((f, i) => tone(f, f, 0.34, 0.16, 'triangle', i * 0.09)),
  done: () => tone(170, 110, 0.3, 0.32, 'triangle'),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
