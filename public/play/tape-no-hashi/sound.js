/* 音はその場で作る。音がなくても遊べる */
let ac = null;
let out = null;
let grain = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(ac.destination);
      grain = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = grain.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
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
function hiss(sec, vol, freq, q = 1, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const [s, f, g] = [ac.createBufferSource(), ac.createBiquadFilter(), ac.createGain()];
  s.buffer = grain;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.8);
  s.stop(t + sec);
}
function tone(f0, f1, dur, vol, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const [o, g] = [ac.createOscillator(), ac.createGain()];
  o.type = 'triangle';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur);
}
export const sfx = {
  slip: () => hiss(0.05, 0.1, 5200, 2),
  catch: () => (hiss(0.05, 0.5, 2600, 3), tone(900, 500, 0.05, 0.12)),
  peel: (speed) => hiss(0.07, Math.min(0.6, 0.16 + speed * 0.014), 1500 + speed * 60, 0.8),
  tear: () => (hiss(0.22, 0.7, 3400, 0.6), tone(500, 180, 0.16, 0.14)),
  join: () => (tone(520, 780, 0.1, 0.2), hiss(0.14, 0.4, 1200, 0.7)),
  snap: () => (hiss(0.06, 0.9, 1800, 0.5), tone(240, 90, 0.14, 0.4)),
  cut: () => (hiss(0.06, 0.6, 4200, 2), hiss(0.06, 0.7, 5200, 2, 0.09)),
  stick: () => (tone(170, 90, 0.12, 0.5), hiss(0.1, 0.3, 700)),
  fold: () => (hiss(0.08, 0.35, 2400), tone(420, 640, 0.09, 0.16, 0.07)),
  crumple: () => [0, 0.05, 0.11, 0.16, 0.23].forEach((d, i) => hiss(0.05, 0.4, 1800 + i * 400, 1, d)),
};
