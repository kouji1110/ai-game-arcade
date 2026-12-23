/* 音はぜんぶ、その場で作る。銭湯なので、よくひびく。 */
let ac = null;
let dry = null;
let wet = null;
let noiseBuf = null;
export const sound = { on: true };

function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      dry = ac.createGain();
      dry.gain.value = 0.8;
      dry.connect(ac.destination);
      const n = Math.floor(ac.sampleRate * 1.5);
      const buf = ac.createBuffer(2, n, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
      }
      const rev = ac.createConvolver();
      rev.buffer = buf;
      wet = ac.createGain();
      wet.gain.value = 0.34;
      wet.connect(rev);
      rev.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function out(node) {
  node.connect(dry);
  node.connect(wet);
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  out(g);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(freq, q, dur, vol, type = 'bandpass', f1 = 0) {
  if (!ready()) return;
  const t = ac.currentTime;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  out(g);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.03);
}
const last = {};
/** 同じ音が、いちどに重なりすぎないように。 */
function gate(k, gap) {
  const now = performance.now();
  if (now - (last[k] || 0) < gap) return false;
  last[k] = now;
  return true;
}
const kapon = (f, vol) => {
  tone(f, f * 0.97, 0.16, vol, 'sine');
  tone(f * 1.52, f * 1.5, 0.09, vol * 0.5, 'sine');
  hiss(f * 2.2, 3, 0.03, vol * 0.7);
};
export const sfx = {
  wake: () => ready(),
  tick: () => tone(700, 900, 0.05, 0.08),
  flick: (p) => {
    hiss(900, 0.7, 0.35 + p * 0.003, 0.26, 'bandpass', 3400);
    tone(300, 760, 0.12, 0.12);
  },
  slip: (n) => {
    // つるっ（上がって、下がる）。つづくほど高い
    const f = 420 * Math.pow(1.0595, Math.min(n, 22));
    tone(f, f * 2.1, 0.11, 0.2, 'triangle');
    tone(f * 2.1, f * 1.1, 0.2, 0.13, 'triangle', 0.1);
  },
  don: () => gate('don', 60) && (tone(150, 62, 0.16, 0.36), hiss(260, 0.8, 0.07, 0.2, 'lowpass')),
  wall: () => gate('wall', 50) && tone(980, 860, 0.05, 0.09),
  kapon: () => gate('kapon', 55) && kapon(540 + Math.random() * 260, 0.22),
  pile: () => [0, 70, 130, 210].forEach((d, i) => setTimeout(() => kapon(480 + i * 90, 0.26), d)),
  zabun: (big) => {
    hiss(big ? 500 : 800, 0.5, big ? 1.4 : 0.8, big ? 0.6 : 0.38, 'lowpass', 220);
    hiss(2600, 0.6, big ? 0.9 : 0.5, 0.12, 'bandpass', 900);
  },
  pochan: () => (tone(520, 1300, 0.09, 0.2), tone(900, 380, 0.12, 0.1, 'sine', 0.08)),
  kame: () => gate('kame', 80) && tone(220, 200, 0.1, 0.26, 'square'),
  goal: () => [784, 1175].forEach((f, i) => tone(f, f, 0.3, 0.15, 'triangle', i * 0.1)),
  all: () => {
    kapon(392, 0.42);
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.42, 0.13, 'triangle', 0.32 + i * 0.09));
  },
  end: () => (kapon(392, 0.36), tone(330, 294, 0.4, 0.1, 'triangle', 0.25)),
};
