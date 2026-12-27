/* 音はその場で作る。音がなくても遊べる */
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
      out.gain.value = 0.6;
      out.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const [o, g] = [ac.createOscillator(), ac.createGain()];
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
/** 砂の落ちる音: 細い、さらさら。sec 秒 */
export function sandFor(sec) {
  if (!ready()) return;
  const n = Math.ceil(ac.sampleRate * sec);
  const b = ac.createBuffer(1, n, ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.25 ? 1 : 0.2);
  hiss = ac.createBufferSource();
  hiss.buffer = b;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 5200;
  const g = ac.createGain();
  g.gain.value = 0.09;
  hiss.connect(f).connect(g).connect(out);
  hiss.start();
}
export const sfx = {
  flip: () => (tone(190, 120, 0.09, 0.4, 'triangle'), tone(150, 95, 0.1, 0.5, 'triangle', 0.24)),
  end: () => (tone(1250, 1250, 0.35, 0.12), tone(1880, 1880, 0.25, 0.05)),
  put: () => tone(300, 520, 0.16, 0.2, 'triangle'),
  no: () => (tone(240, 180, 0.2, 0.25, 'triangle'), tone(180, 130, 0.3, 0.25, 'triangle', 0.18)),
  yes: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.35, 0.16, 'triangle', i * 0.09)),
  /** 除夜の鐘 */
  bell: () => [[98, 5, 0.6], [197, 4, 0.25], [262, 3, 0.16], [415, 2, 0.08]].forEach(([f, d, v]) => tone(f, f * 0.995, d, v)),
};
