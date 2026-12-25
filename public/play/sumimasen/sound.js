/* 音はその場で作る。くつの音、「あっ」、おじぎ、水の音。 */
let ac = null;
let out = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.6;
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function flush() {
  if (!ready()) return;
  const len = ac.sampleRate * 1.6;
  const b = ac.createBuffer(1, len, ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / len);
  const s = ac.createBufferSource();
  s.buffer = b;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 0.8;
  const t = ac.currentTime + 0.15;
  f.frequency.setValueAtTime(1500, t);
  f.frequency.exponentialRampToValueAtTime(320, t + 1.5);
  const g = ac.createGain();
  g.gain.value = 0.3;
  s.connect(f).connect(g).connect(out);
  s.start(t);
}
let foot = 0;
export const sfx = {
  step: () => tone((foot ^= 1) ? 190 : 160, 90, 0.07, 0.3, 'triangle'),
  no: () => tone(150, 120, 0.09, 0.2, 'square'),
  ah: () => (tone(520, 620, 0.09, 0.16, 'triangle'), tone(660, 560, 0.1, 0.14, 'triangle', 0.09)),
  thanks: () => (tone(620, 620, 0.08, 0.13, 'triangle'), tone(830, 830, 0.12, 0.13, 'triangle', 0.08)),
  bump: () => (tone(130, 60, 0.22, 0.5, 'triangle'), tone(420, 200, 0.2, 0.14, 'square', 0.05)),
  late: () => [440, 392, 330, 262].forEach((f, i) => tone(f, f * 0.98, 0.2, 0.16, 'triangle', i * 0.16)),
  door: () => (tone(660, 660, 0.12, 0.2, 'triangle'), tone(990, 990, 0.3, 0.2, 'triangle', 0.12)),
  flush,
};
export function hush() {
  if (ac) (document.hidden || !sound.on ? ac.suspend() : ac.resume()).catch?.(() => {});
}
