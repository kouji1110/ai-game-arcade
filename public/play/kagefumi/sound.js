/* 音はぜんぶ、その場で作る。足音、ふんだ音、町のスピーカー。 */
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
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function env(g, t, vol, dur, up = 0.01) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + up);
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
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(f, dur, vol, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const q = ac.createBiquadFilter();
  q.type = 'bandpass';
  q.frequency.value = f;
  const g = ac.createGain();
  env(g, t, vol, dur, 0.004);
  s.connect(q).connect(g).connect(out);
  s.start(t, Math.random() * 0.8);
  s.stop(t + dur + 0.03);
}
// ラジオの「町の歌」の、はじめの1行（src/lib/radio/song.ts の HOME と同じ音）
const SONG = [64, 65, 67, 67, 69, 67, 64, 69, 71, 72, 71, 69];
const BEATS = [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 4];
export const sfx = {
  wake: () => ready(),
  step: (mine) => hiss(mine ? 520 : 760, 0.05, mine ? 0.16 : 0.035),
  count: (n) => tone(n % 2 ? 392 : 440, n % 2 ? 392 : 440, 0.12, 0.14, 'triangle'),
  step_on: () => (hiss(240, 0.14, 0.8), tone(240, 110, 0.22, 0.3, 'triangle')),
  mine: () => (hiss(240, 0.14, 0.9), tone(330, 98, 0.45, 0.35, 'triangle')),
  got: () => (hiss(240, 0.14, 0.7), tone(660, 880, 0.12, 0.25, 'triangle', 0.05), tone(988, 1320, 0.2, 0.25, 'triangle', 0.15)),
  bell: (n) => (tone(n % 2 ? 740 : 698, n % 2 ? 735 : 693, 0.22, 0.11, 'triangle'), tone(n % 2 ? 1865 : 1760, 1750, 0.12, 0.03)),
  train: () => [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => (hiss(170, 0.16, 0.5, i * 0.7), hiss(210, 0.14, 0.4, i * 0.7 + 0.17), hiss(620, 0.6, 0.05, i * 0.7))),
  tick: () => tone(1180, 1180, 0.05, 0.12, 'square'),
  song() {
    let t = 0.3;
    SONG.forEach((n, i) => {
      const f = 440 * 2 ** ((n - 69) / 12);
      const d = BEATS[i] * 0.27;
      tone(f, f, d + 0.5, 0.09, 'sine', t);
      tone(f * 2, f * 2, d + 0.3, 0.025, 'sine', t);
      t += d;
    });
  },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.32, 0.16, 'triangle', i * 0.11)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
