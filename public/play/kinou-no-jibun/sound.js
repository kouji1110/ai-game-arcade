/* 音はぜんぶ、その場で作る。紙を置く音、押しつける音、ことわる音 */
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
      out.gain.value = 0.5;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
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
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random() * 0.2);
  s.stop(t + dur + 0.02);
}
function tone(f, dur, vol, delay = 0, to = f) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}
export const sfx = {
  put: () => hiss(2600, 0.07, 0.5),
  back: () => hiss(1500, 0.07, 0.35),
  hit: (n, delay = 0) => (tone(120, 0.2, Math.min(0.4, 0.12 + n * 0.03), delay, 60), hiss(500, 0.12, 0.4, delay)),
  stop: (delay = 0) => tone(660, 0.12, 0.12, delay, 520),
  win: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.42, 0.16, i * 0.12)),
  lose: () => [330, 294, 233].forEach((f, i) => tone(f, 0.4, 0.16, i * 0.2)),
  turn: () => (hiss(1200, 0.35, 0.4), hiss(2400, 0.2, 0.3, 0.15)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
