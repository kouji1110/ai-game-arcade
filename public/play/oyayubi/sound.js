/* 音はぜんぶ、その場で作る */
let ac = null;
let out = null;
let hiss = null;
let rail = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
      out.connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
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
  /** レールのつぎ目 */
  joint: () => [0, 0.13].forEach((d) => (tone(92, 48, 0.09, 0.2, 'sine', d), air(260, 140, 0.06, 0.12, d))),
  turn: () => (air(1800, 4200, 0.16, 0.13), air(3600, 1500, 0.14, 0.09, 0.13)),
  shift: () => air(900, 600, 0.12, 0.12),
  cough: () => [0, 0.24].forEach((d) => (air(640, 300, 0.15, 0.6, d, 1.4), tone(190, 110, 0.13, 0.14, 'sawtooth', d))),
  nod: () => (tone(240, 130, 0.5, 0.05, 'triangle'), air(300, 700, 0.9, 0.1, 0.5)),
  snort: () => (air(420, 900, 0.22, 0.5, 0, 2), tone(95, 150, 0.2, 0.16, 'sawtooth')),
  bell: () => [659, 523].forEach((f, i) => tone(f, f, 0.9, 0.11, 'triangle', i * 0.34)),
  pick: () => tone(440, 520, 0.08, 0.08, 'triangle'),
  hit: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.5, 0.1, 'triangle', i * 0.11)),
  miss: () => tone(262, 196, 0.5, 0.1, 'triangle'),
  pen: () => air(3000, 3900, 0.06, 0.07),
};
/** 走っている音 */
export function run(on) {
  if (!on) {
    if (rail) {
      try {
        rail.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.25);
        rail.s.stop(ac.currentTime + 1.2);
      } catch {
        /* もう止まっている */
      }
    }
    rail = null;
    return;
  }
  if (rail || !ready()) return;
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  s.loop = true;
  f.type = 'lowpass';
  f.frequency.value = 210;
  g.gain.value = 0.0001;
  g.gain.setTargetAtTime(0.13, ac.currentTime, 0.6);
  s.connect(f).connect(g).connect(out);
  s.start();
  rail = { s, g };
}
export function hush(off) {
  sound.on = !off;
  if (off) {
    rail = null;
    if (ac) ac.suspend().catch(() => {});
  }
}
