/* 音はぜんぶ、その場で作る。音がなくても、点と字で分かる */
let ac = null;
let out = null;
let murmur = null;
export const sound = { on: true };
export function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.8;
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
  if (!off) ready();
}
let noise = null;
function hiss(dur, freq, vol, delay = 0, q = 1) {
  if (!ready()) return;
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t);
  s.stop(t + dur + 0.02);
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
export const sfx = {
  mine: () => (tone(170, 80, 0.15, 0.8), hiss(0.05, 900, 0.5)),
  his: (weak) => (tone(weak ? 105 : 125, 62, 0.2, weak ? 0.35 : 0.75), hiss(0.04, 380, weak ? 0.12 : 0.35)),
  door: () => hiss(0.32, 700, 0.25, 0, 0.7),
  slam: () => (tone(110, 50, 0.22, 0.9), hiss(0.08, 1300, 0.7)),
  put: () => (tone(150, 90, 0.1, 0.4), hiss(0.04, 500, 0.2)),
  cat: () => (tone(520, 760, 0.16, 0.14, 'triangle'), tone(760, 430, 0.3, 0.14, 'triangle', 0.15)),
  goal: () => [440, 587, 740].forEach((f, i) => tone(f, f, 0.24, 0.13, 'triangle', i * 0.09)),
  gong: () => [98, 147, 196.5, 261, 393].forEach((f, i) => tone(f, f * 0.995, 5.5 - i * 0.7, 0.34 / (i + 1))),
};
/** となりのテレビ。言葉の聞きとれない、くぐもった声 */
export function tv(v) {
  clearInterval(murmur);
  murmur = null;
  if (!v) return;
  murmur = setInterval(() => {
    if (!sound.on || !ac || document.hidden) return;
    const f = 120 + Math.random() * 130;
    tone(f, f * (0.8 + Math.random() * 0.4), 0.2, 0.05 * v, 'triangle');
    if (Math.random() < 0.18) for (let i = 0; i < 5; i += 1) hiss(0.1, 480, 0.07 * v, i * 0.13, 3);
  }, 230);
}
