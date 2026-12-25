/* 音はその場で作る。輪のカチカチ、シャッター、ベル。 */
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function click(freq, dur, vol, delay = 0) {
  if (!ready()) return;
  const len = Math.ceil(ac.sampleRate * dur);
  const b = ac.createBuffer(1, len, ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4;
  const s = ac.createBufferSource();
  s.buffer = b;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 1.1;
  const g = ac.createGain();
  g.gain.value = vol;
  s.connect(f).connect(g).connect(out);
  s.start(ac.currentTime + delay);
}
export const sfx = {
  tick: () => click(3600, 0.018, 0.22),
  focus: () => (tone(1760, 1760, 0.05, 0.07), tone(1760, 1760, 0.06, 0.07, 'sine', 0.08)),
  shutter: () => (click(1900, 0.05, 1), click(900, 0.09, 0.9, 0.075), tone(150, 80, 0.08, 0.25, 'triangle')),
  ok: () => [784, 988, 1175].forEach((f, i) => tone(f, f, 0.32, 0.13, 'triangle', 0.55 + i * 0.09)),
  fine: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.4, 0.13, 'triangle', 0.55 + i * 0.08)),
  no: () => (tone(330, 320, 0.14, 0.12, 'triangle', 0.55), tone(262, 250, 0.22, 0.12, 'triangle', 0.7)),
};
export function hush() {
  if (ac) (document.hidden || !sound.on ? ac.suspend() : ac.resume()).catch?.(() => {});
}
