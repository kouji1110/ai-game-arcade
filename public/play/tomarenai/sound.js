/* 音はぜんぶ、その場で作る */
let ac = null;
let hiss = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (!hiss) {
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
function env(g, t, vol, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, vol, dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function air(f, dur, vol) {
  if (!ready()) return;
  const t = ac.currentTime;
  const s = ac.createBufferSource();
  const b = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  b.type = 'bandpass';
  b.frequency.value = f;
  env(g, t, vol, dur);
  s.connect(b).connect(g).connect(ac.destination);
  s.start(t);
  s.stop(t + dur + 0.03);
}
export const sfx = {
  slide: (sec) => air(2300, sec + 0.06, 0.07),
  bump: () => tone(190, 90, 0.12, 0.22, 'triangle'),
  bucket: () => { tone(640, 380, 0.14, 0.2, 'triangle'); tone(960, 700, 0.08, 0.08); },
  pop: () => tone(800, 1500, 0.08, 0.12),
  small: () => { tone(500, 900, 0.1, 0.12); tone(900, 1300, 0.1, 0.1, 'sine', 0.09); },
  fall: () => { tone(520, 110, 0.4, 0.16); air(500, 0.5, 0.08); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.26, 0.12, 'triangle', i * 0.09)),
  tick: () => tone(660, 640, 0.05, 0.05, 'square'),
};
