/* 音はその場で作る。羽根のこすれる音、ふとんの音、朝のすずめ */
let ac = null;
let noise = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function hiss(f, dur, vol, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const b = ac.createBiquadFilter();
  b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 0.9;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(ac.destination);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function tone(f0, f1, dur, vol, delay = 0, type = 'sine') {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  pick: () => tone(420, 520, 0.07, 0.07),
  tickle: () => { for (let i = 0; i < 6; i++) hiss(3200 + (i % 2) * 900, 0.12, 0.05, i * 0.1); },
  twitch: (n) => { hiss(420, 0.2, 0.22, n * 0.07); tone(190, 330, 0.11, 0.1, n * 0.07, 'triangle'); },
  sock: () => { hiss(900, 0.14, 0.1); tone(300, 240, 0.08, 0.06); },
  morning: (ok) => { for (let i = 0; i < (ok ? 5 : 2); i++) { const t = i * 0.23 + (i > 2 ? 0.2 : 0); tone(3100, 4200, 0.07, 0.05, t); tone(4100, 2900, 0.08, 0.05, t + 0.08); } },
};
