/* 音はぜんぶ、その場で作る */
let ac = null;
let out = null;
let noise = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.8;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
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
function hiss(f, q, dur, vol, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const b = ac.createBiquadFilter();
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random() * 0.3);
  s.stop(t + dur + 0.03);
}
export const sfx = {
  wake: () => ready(),
  pick: () => tone(520, 640, 0.07, 0.1, 'triangle'),
  drop: () => tone(300, 210, 0.09, 0.14, 'triangle'),
  /** 巻きすの音: 竹が1本ずつ当たる */
  roll: (dur) => { for (let i = 0; i < 9; i++) hiss(2100 + (i % 3) * 300, 3, 0.1, 0.22, (i * dur) / 9); },
  cut: () => (hiss(5200, 1.5, 0.12, 0.3), tone(190, 90, 0.12, 0.32, 'triangle', 0.09)),
  tap: () => tone(170, 100, 0.07, 0.2, 'triangle'),
  /** 断面がこっちを向く */
  look: () => (tone(300, 760, 0.16, 0.13, 'triangle'), tone(760, 620, 0.12, 0.1, 'triangle', 0.16)),
  no: () => (tone(330, 250, 0.2, 0.14, 'triangle'), tone(262, 150, 0.42, 0.14, 'triangle', 0.19)),
  win: () => [523, 659, 587, 784, 1047].forEach((f, i) => tone(f, f * 0.999, 0.3, 0.13, 'triangle', i * 0.11)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
