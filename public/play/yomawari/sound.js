/* 音はぜんぶ、その場で作る。だまっていたぶんだけ、よく響く。 */
let ac = null;
let dry = null;
let wet = null;
let noise = null;
export const sound = { on: true };

function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      dry = ac.createGain();
      dry.gain.value = 0.85;
      dry.connect(ac.destination);
      const n = Math.floor(ac.sampleRate * 2.6);
      const buf = ac.createBuffer(2, n, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4.2) * (i < 900 ? i / 900 : 1);
      }
      const rev = ac.createConvolver();
      rev.buffer = buf;
      wet = ac.createGain();
      wet.gain.value = 1;
      wet.connect(rev);
      rev.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      wind();
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
let breeze = null;
function wind() {
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 340;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.frequency.value = 0.11;
  g.gain.value = 150;
  o.connect(g).connect(f.frequency);
  breeze = ac.createGain();
  breeze.gain.value = 0.03;
  s.connect(f).connect(breeze).connect(ac.destination);
  s.start();
  o.start();
}
function out(node, echo) {
  node.connect(dry);
  if (echo > 0) {
    const g = ac.createGain();
    g.gain.value = echo;
    node.connect(g).connect(wet);
  }
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0, echo = 0.1) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  out(g, echo);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(freq, q, dur, vol, type = 'bandpass', delay = 0, echo = 0.1) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g);
  out(g, echo);
  s.start(t, Math.random());
  s.stop(t + dur + 0.03);
}
/** 拍子木のひと打ち。far 0〜1 が大きいほど、長く響く。 */
function wood(far, low = 1, vol = 1) {
  const e = 0.12 + far * 1.5;
  const v = (0.3 + far * 0.32) * vol;
  tone(1240 * low, 1190 * low, 0.085, v, 'triangle', 0, e);
  tone(3370 * low, 3300 * low, 0.04, v * 0.4, 'triangle', 0, e);
  tone(520 * low, 470 * low, 0.05, v * 0.5, 'sine', 0, e * 0.6);
  hiss(3000 * low, 2.6, 0.028, v * 0.9, 'bandpass', 0, e);
}
const last = {};
function gate(k, gap) {
  const now = performance.now();
  if (now - (last[k] || 0) < gap) return false;
  last[k] = now;
  return true;
}
export const sfx = {
  wake: () => ready(),
  tick: () => tone(700, 900, 0.05, 0.08),
  clap: (far) => wood(far),
  okuri: (far) => wood(far * 0.8, 0.74, 0.7),
  step: (odd) => hiss(odd ? 620 : 780, 0.8, 0.09, 0.07, 'lowpass'),
  /** 「はーい」。つづくほど高い。 */
  hai: (n) => {
    const f = 440 * Math.pow(1.0595, Math.min(24, [0, 0, 4, 7, 12, 16, 19][Math.min(6, n)] + Math.max(0, n - 6)));
    tone(f, f * 1.01, 0.12, 0.13, 'triangle', 0.02, 0.3);
    tone(f * 1.26, f * 1.24, 0.24, 0.13, 'triangle', 0.13, 0.3);
    hiss(4200, 0.8, 0.22, 0.05, 'highpass');
  },
  hee: () => (tone(300, 420, 0.2, 0.14, 'triangle', 0, 0.2), tone(420, 400, 0.12, 0.1, 'triangle', 0.18, 0.2)),
  wan: () => [0, 0.16].forEach((d) => (tone(520, 260, 0.1, 0.2, 'sawtooth', d, 0.3), hiss(900, 1, 0.08, 0.16, 'bandpass', d, 0.2))),
  naku: () => [0, 0.42, 0.84].forEach((d, i) => tone(610 + i * 20, 430, 0.36, 0.12, 'sawtooth', d, 0.25)),
  munya: () => gate('munya', 200) && tone(520, 640, 0.14, 0.07, 'sine', 0.05, 0.3),
  boya: () => (hiss(500, 0.6, 0.7, 0.3, 'lowpass'), tone(196, 98, 0.5, 0.2, 'triangle')),
  nige: () => (tone(900, 300, 0.22, 0.14, 'triangle'), tone(1000, 1500, 0.1, 0.08, 'sine', 0.16)),
  nusumu: () => [392, 330, 262].forEach((f, i) => tone(f, f * 0.97, 0.16, 0.13, 'triangle', i * 0.12)),
  doro: () => [0, 0.14, 0.28].forEach((d) => tone(180, 150, 0.05, 0.14, 'square', d)),
  kane: () => [[98, 5, 0.3], [196, 4, 0.13], [262, 2.6, 0.09], [331, 1.8, 0.06], [523, 1, 0.04]].forEach(([f, d, v]) => tone(f, f * 0.995, d, v, 'sine', 0, 0.5)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.5, 0.12, 'triangle', 0.3 + i * 0.12, 0.5)),
  lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, f, 0.4, 0.11, 'triangle', 0.2 + i * 0.18, 0.4)),
};
export function hush(on) {
  if (!ac) return;
  if (on) ac.suspend();
  else if (sound.on) ac.resume();
}
