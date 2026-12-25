/* 音はぜんぶ、その場で作る。風の音は、ざらざらした音を1つのふくらみに通したもの。 */
let ac = null;
let out = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
const chord = (list, dur, vol, gap = 0.1, type = 'triangle') => list.forEach((f, i) => tone(f, f, dur, vol, type, i * gap));
let noise = null;
function wind() {
  if (!ready()) return;
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 2.2;
  f.frequency.setValueAtTime(320, t);
  f.frequency.exponentialRampToValueAtTime(1500, t + 0.28);
  f.frequency.exponentialRampToValueAtTime(420, t + 0.85);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.7, t + 0.22);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  s.connect(f).connect(g).connect(out);
  s.start(t);
  s.stop(t + 0.95);
}
export const sfx = {
  wake: () => ready(),
  wind,
  coin: () => chord([1568, 2093], 0.16, 0.12, 0.06, 'sine'),
  land: () => tone(210, 120, 0.09, 0.2, 'triangle'),
  worn: () => chord([523, 784, 1047], 0.14, 0.16, 0.07),
  bump: () => (tone(160, 70, 0.14, 0.4, 'triangle'), tone(700, 480, 0.1, 0.1, 'square')),
  sold: () => chord([880, 1175], 0.1, 0.14, 0.08),
  bell: () => [0, 0.5, 1].forEach((d) => (tone(620, 610, 0.9, 0.2, 'triangle', d), tone(1240, 1220, 0.5, 0.07, 'sine', d))),
  snow: () => (tone(140, 50, 0.35, 0.5, 'triangle'), tone(320, 90, 0.2, 0.15, 'sine', 0.05)),
  burn: () => (tone(300, 900, 0.3, 0.12, 'sawtooth'), tone(120, 60, 0.4, 0.2, 'triangle')),
  bus: () => (tone(90, 150, 0.9, 0.2, 'sawtooth'), tone(740, 740, 0.12, 0.1, 'square')),
  bark: () => (tone(480, 260, 0.09, 0.25, 'square'), tone(520, 280, 0.09, 0.25, 'square', 0.16)),
  win: () => chord([523, 659, 784, 1047, 1319], 0.32, 0.16),
  over: () => (tone(330, 311, 0.2, 0.16, 'triangle'), tone(294, 233, 0.45, 0.16, 'triangle', 0.2)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
