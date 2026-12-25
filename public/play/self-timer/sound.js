/* 音はぜんぶ、その場で作る。くずれた人は、それぞれ別の音で知らせる。 */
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
const chord = (list, dur, vol, gap = 0.1, type = 'triangle') => list.forEach((f, i) => tone(f, f, dur, vol, type, i * gap));
export const sfx = {
  wake: () => ready(),
  press: () => (tone(190, 90, 0.07, 0.4, 'triangle'), tone(1500, 900, 0.03, 0.1, 'square')),
  beep: (last) => tone(last ? 1760 : 1320, last ? 1760 : 1320, last ? 0.07 : 0.1, 0.13, 'square'),
  step: (n) => tone(150 + (n % 2) * 40, 80, 0.05, 0.14, 'triangle'),
  pick: () => tone(620, 830, 0.07, 0.12),
  fix: () => (tone(300, 210, 0.05, 0.3, 'triangle'), chord([784, 1047], 0.13, 0.13, 0.07)),
  sleep: () => (tone(120, 85, 0.5, 0.2, 'sawtooth'), tone(900, 1300, 0.25, 0.05, 'sine', 0.45)),
  face: () => (tone(300, 560, 0.12, 0.14, 'square'), tone(560, 240, 0.2, 0.12, 'square', 0.12)),
  phone: () => [0, 0.09, 0.28, 0.37].forEach((d) => tone(165, 160, 0.06, 0.22, 'square', d)),
  chat: () => [520, 610, 480, 640, 560].forEach((f, i) => tone(f, f * 1.12, 0.06, 0.09, 'triangle', i * 0.075)),
  cat: () => (tone(620, 900, 0.14, 0.12), tone(900, 520, 0.26, 0.12, 'sine', 0.14)),
  baby: () => chord([700, 940, 700], 0.11, 0.1, 0.12, 'sine'),
  hat: () => tone(900, 260, 0.6, 0.09),
  sun: () => chord([659, 988], 0.3, 0.1, 0.12, 'sine'),
  yawn: () => (tone(300, 420, 0.3, 0.1, 'triangle'), tone(420, 190, 0.6, 0.1, 'triangle', 0.3)),
  warau: () => [330, 392, 440, 392, 349].forEach((f, i) => tone(f, f * 0.8, 0.09, 0.14, 'square', i * 0.12)),
  tilt: () => (tone(240, 110, 0.5, 0.2, 'sawtooth'), tone(90, 60, 0.3, 0.3, 'triangle')),
  place: () => chord([523, 784], 0.13, 0.17, 0.06),
  flash: () => (tone(2400, 300, 0.05, 0.3, 'square'), tone(900, 200, 0.05, 0.25, 'square', 0.08)),
  win: () => chord([523, 659, 784, 1047, 1319], 0.32, 0.16),
  ok: () => chord([523, 659, 784], 0.24, 0.15),
  over: () => (tone(330, 311, 0.2, 0.16, 'triangle'), tone(294, 233, 0.45, 0.16, 'triangle', 0.2)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
