/* 「だれの かげ？」の音。ぜんぶ、その場で作る。足音は、影の主のもの（大きい人ほど低い）。 */
let ac = null;
let out = null;
let noise = null;
function ready() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.75;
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
function shape(node, vol, dur, delay, up = 0.01) {
  const t = ac.currentTime + delay;
  const e = ac.createGain();
  e.gain.setValueAtTime(0.0001, t);
  e.gain.exponentialRampToValueAtTime(vol, t + up);
  e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  node.connect(e).connect(out);
  node.start(t);
  node.stop(t + dur + 0.03);
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ac || !ready()) return;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, ac.currentTime + delay);
  o.frequency.exponentialRampToValueAtTime(f1, ac.currentTime + delay + dur);
  shape(o, vol, dur, delay);
}
function hiss(f, dur, vol, delay = 0) {
  if (!ac || !ready()) return;
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  const q = ac.createBiquadFilter();
  q.type = 'bandpass';
  q.frequency.value = f;
  s.connect(q);
  const e = { connect: (n) => q.connect(n), start: (t) => s.start(t), stop: (t) => s.stop(t) };
  shape(e, vol, dur, delay, 0.03);
}
/** 足音: [高さ, 大きさ, 間] */
const STEP = { neko: [420, 0.05, 0.36], kaiju: [150, 0.16, 0.42], noppo: [260, 0.1, 0.3], negi: [320, 0.1, 0.5], ahiru: [540, 0.08, 0.24], zou: [58, 0.5, 0.7], kirin: [190, 0.13, 0.55], ari: [1500, 0.02, 0.1], fuusen: [470, 0.08, 0.3], kaeru: [360, 0.1, 0.52], hitsuji: [130, 0.12, 0.34] };
let next = 0;
const VOICE = {
  neko: () => tone(620, 460, 0.34, 0.12, 'triangle'),
  kaiju: () => (tone(170, 90, 0.45, 0.14, 'sawtooth'), tone(780, 980, 0.2, 0.1, 'triangle', 0.5)),
  noppo: () => [0, 0.14, 0.28].forEach((d, i) => tone(300 - i * 40, 240 - i * 40, 0.12, 0.16, 'triangle', d)),
  negi: () => (tone(210, 180, 0.2, 0.14, 'triangle'), tone(180, 150, 0.3, 0.14, 'triangle', 0.22)),
  hebi: () => hiss(5200, 0.7, 0.1),
  ahiru: () => [0, 0.2].forEach((d) => tone(420, 300, 0.14, 0.12, 'square', d)),
  zou: () => (tone(300, 620, 0.35, 0.16, 'sawtooth'), tone(620, 380, 0.4, 0.14, 'sawtooth', 0.35)),
  kirin: () => tone(240, 330, 0.4, 0.12, 'triangle'),
  ari: () => [0, 0.09, 0.18].forEach((d) => tone(1900, 2200, 0.06, 0.05, 'sine', d)),
  kaeru: () => [0, 0.16, 0.42, 0.58].forEach((d, i) => tone(i % 2 ? 260 : 190, i % 2 ? 190 : 250, 0.13, 0.13, 'square', d)),
  hitsuji: () => [0, 0.1, 0.2, 0.3, 0.4].forEach((d, i) => tone(i % 2 ? 430 : 400, i % 2 ? 400 : 420, 0.1, 0.12, 'sawtooth', d)),
  fuusen: () => [0, 0.12, 0.24, 0.36].forEach((d, i) => tone(520 + i * 130, 540 + i * 130, 0.12, 0.09, 'sine', d)),
};
export const sfx = {
  wake: () => void ready(),
  open: () => (tone(784, 784, 0.32, 0.13), tone(622, 622, 0.5, 0.13, 'sine', 0.2), hiss(900, 0.5, 0.05)),
  shut: () => tone(120, 80, 0.12, 0.2),
  knock: () => [0, 0.2].forEach((d) => tone(230, 150, 0.08, 0.3, 'triangle', d)),
  pinch: () => (tone(330, 760, 0.12, 0.16, 'triangle'), tone(760, 420, 0.2, 0.13, 'triangle', 0.12)),
  enter: () => {},
  in: (id) => (id === 'obake' ? tone(300, 700, 0.8, 0.12) : VOICE[id]?.()),
  steps(id, dt) {
    if (!STEP[id] || !ac) return;
    next -= dt;
    if (next > 0) return;
    const [f, v, gap] = STEP[id];
    next = gap;
    tone(f, f * 0.6, 0.09 + 20 / f, v, 'triangle');
  },
  party: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 0.12, 'triangle', i * 0.13)),
};
