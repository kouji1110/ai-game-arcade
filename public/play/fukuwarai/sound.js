/* 音はぜんぶ、その場で作る。紙を置く音、返事、わらい声。 */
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
/** 「は」1つ: 息と、口の形（2つの山）を通した声 */
function ha(f, delay, vol) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  hiss(1500, 0.06, vol * 0.5, delay);
  const o = ac.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f * 1.12, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.86, t + 0.13);
  for (const [hz, k] of [[820, 1], [1250, 0.6]]) {
    const q = ac.createBiquadFilter();
    q.type = 'bandpass';
    q.frequency.value = hz;
    q.Q.value = 6;
    const g = ac.createGain();
    env(g, t + 0.02, vol * k, 0.13);
    o.connect(q).connect(g).connect(out);
  }
  o.start(t);
  o.stop(t + 0.2);
}
const VOICE = { otouto: 330, haha: 262, jii: 118, chichi: 138, baa: 220 };
export const sfx = {
  wake: () => ready(),
  say: (w) => tone(...({ up: [440, 560], down: [440, 340], left: [420, 440], right: [440, 420], soko: [620, 620] }[w]), 0.09, 0.14, 'triangle'),
  reply: (id) => (tone(VOICE[id], VOICE[id] * 1.25, 0.12, 0.1, 'triangle', 0.1), tone(VOICE[id] * 1.1, VOICE[id] * 1.4, 0.1, 0.08, 'triangle', 0.22)),
  put: () => (hiss(900, 0.07, 0.5), tone(150, 90, 0.09, 0.4, 'triangle')),
  laugh(who, n) {
    who.forEach((id, j) => {
      for (let i = 0; i < 3 + n; i++) ha(VOICE[id] * (1.25 - i * 0.03), 0.05 + j * 0.13 + i * 0.17, 0.5 / Math.sqrt(who.length));
    });
  },
  quiet: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.4, 0.12, 'sine', i * 0.14)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
