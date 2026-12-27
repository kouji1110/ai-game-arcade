/* 音はぜんぶ、その場で作る。きねの音、もちを返す音、かけ声。 */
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
function env(g, t, vol, dur, up = 0.008) {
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
/** ふりおろす人の声。人によって高さがちがう。 */
const PITCH = { baa: 262, jii: 147, mio: 370, dai: 131, futa: 392, tomi: 294, kotai: 196 };
export const sfx = {
  wake: () => ready(),
  /** ふりおろす前の「よっ」。これが聞こえたら、手をぬく。 */
  yo(id) {
    const f = PITCH[id];
    if (!f || !ready()) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.9, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.16);
    for (const [hz, v] of [[500, 0.5], [900, 0.25]]) {
      const b = ac.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = hz;
      b.Q.value = 5;
      const g = ac.createGain();
      env(g, t, v, 0.17, 0.02);
      o.connect(b).connect(g).connect(out);
    }
    o.start(t);
    o.stop(t + 0.2);
  },
  /** ぺったん。なめらかになるほど、音がまるくなる。full: 丸の中のつぶの割合。多いと重く、ないと からぶりの音。 */
  hit: (s, full = 0.2) => full >= 0.34 ? (tone(150, 38, 0.34, 1), hiss(900, 0.12, 0.7), tone(75, 34, 0.4, 0.7, 'sine', 0.02)) : full < 0.1 ? (tone(420, 260, 0.06, 0.22, 'triangle'), hiss(2600, 0.05, 0.25)) : (tone(190 - s * 40, 58, 0.17, 0.75), hiss(1500 - s * 900, 0.07, 0.6 - s * 0.25), tone(420, 300, 0.05, 0.1, 'triangle')),
  fold: () => (hiss(700, 0.09, 0.32), hiss(420, 0.12, 0.3, 0.05)),
  ouch: () => (tone(196, 88, 0.3, 0.4, 'triangle'), hiss(350, 0.12, 0.8)),
  tick: () => tone(880, 860, 0.05, 0.12, 'triangle'),
  stretch: (k) => tone(260 + k * 420, 270 + k * 430, 0.07, 0.09, 'sine'),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 0.999, 0.32, 0.15, 'triangle', i * 0.11)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
