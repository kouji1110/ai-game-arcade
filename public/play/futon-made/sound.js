/* 音はぜんぶ、その場で作る。走る車の低い音と、自分の息。 */
let ac = null;
let noise = null;
let air = null;
let tone1 = null;
let hum = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const loop = (type, f, q) => {
        const s = ac.createBufferSource();
        s.buffer = noise;
        s.loop = true;
        const k = ac.createBiquadFilter();
        k.type = type;
        k.frequency.value = f;
        k.Q.value = q;
        const g = ac.createGain();
        g.gain.value = 0;
        s.connect(k).connect(g).connect(ac.destination);
        s.start();
        return { g, k };
      };
      hum = loop('lowpass', 130, 0.8);
      const a = loop('bandpass', 900, 0.9);
      air = a.g;
      tone1 = a.k;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function ping(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export const sfx = {
  wake: () => ready(),
  /** 息。v は坂の向き */
  breath(v, driving) {
    if (!ac || !sound.on) return;
    air.gain.setTargetAtTime(Math.min(0.075, Math.abs(v) * 0.15), ac.currentTime, 0.06);
    tone1.frequency.setTargetAtTime(v > 0 ? 1500 : 720, ac.currentTime, 0.08);
    hum.g.gain.setTargetAtTime(driving ? 0.14 : 0, ac.currentTime, 0.3);
  },
  quiet() {
    if (!ac) return;
    air.gain.setTargetAtTime(0, ac.currentTime, 0.1);
    hum.g.gain.setTargetAtTime(0, ac.currentTime, 0.4);
  },
  pass: (up) => (up ? (ping(420, 210, 0.13, 0.12), ping(200, 150, 0.1, 0.1, 'sine', 0.1)) : ping(620, 480, 0.3, 0.06, 'triangle')),
  talk: (who) => ping(who === 'f' ? 165 : who === 'm' ? 330 : 247, who === 'f' ? 150 : who === 'm' ? 350 : 240, 0.09, 0.05, 'triangle'),
  slip: () => (ping(520, 880, 0.12, 0.16, 'triangle'), ping(880, 640, 0.16, 0.12, 'triangle', 0.1)),
  click: () => [0, 0.42, 0.84, 1.26].forEach((d) => (ping(1500, 1300, 0.03, 0.06, 'square', d), ping(1100, 1000, 0.03, 0.05, 'square', d + 0.2))),
  door: () => (ping(120, 60, 0.18, 0.3, 'triangle', 0), ping(110, 55, 0.18, 0.2, 'triangle', 0.5)),
  home: () => [392, 523, 659, 784].forEach((f, i) => ping(f, f, 0.6, 0.08, 'triangle', 0.6 + i * 0.16)),
};
export function hush(on) {
  if (!ac) return;
  if (on) ac.suspend();
  else if (sound.on) ac.resume();
}
