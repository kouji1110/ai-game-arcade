/* 音はその場で作る。レールのつぎ目、ドア、駅の合図 */
let ac = null;
let noise = null;
let hum = null;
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
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = 0.8;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(ac.destination);
  s.start(t, Math.random() * 0.4);
  s.stop(t + dur + 0.02);
}
function tone(f, dur, vol, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = 'triangle';
  o.frequency.value = f;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
/** 走る音。速さ 0..1 */
export function run(speed) {
  if (!ac || !sound.on) {
    if (hum) hum.gain.gain.value = 0;
    return;
  }
  if (!hum) {
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 170;
    const gain = ac.createGain();
    gain.gain.value = 0;
    s.connect(f).connect(gain).connect(ac.destination);
    s.start();
    hum = { gain, f };
  }
  hum.gain.gain.setTargetAtTime(speed * 0.16, ac.currentTime, 0.2);
  hum.f.frequency.setTargetAtTime(90 + speed * 130, ac.currentTime, 0.2);
}
export const sfx = {
  start: () => ready(),
  joint: () => { hiss(230, 0.09, 0.24); hiss(260, 0.09, 0.2, 0.13); },
  door: () => { hiss(1500, 0.5, 0.05); hiss(300, 0.16, 0.16, 0.42); },
  chime: () => [659, 523, 587, 392].forEach((f, i) => tone(f, 0.5, 0.06, i * 0.2)),
  sit: () => { hiss(380, 0.3, 0.2); tone(523, 0.22, 0.07, 0.06); tone(784, 0.4, 0.07, 0.18); },
  step: () => hiss(520, 0.06, 0.07),
  no: () => tone(196, 0.12, 0.06),
  page: () => hiss(2600, 0.12, 0.05),
};
