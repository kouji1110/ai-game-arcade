/* 音はその場で作る。音がなくても遊べる */
let ac = null;
let out = null;
let grain = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(ac.destination);
      grain = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = grain.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
export function hush(off) {
  sound.on = !off;
  if (off) pour(0);
  if (off && ac) ac.suspend().catch(() => {});
}
function hiss(sec, vol, freq, q = 1, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const [s, f, g] = [ac.createBufferSource(), ac.createBiquadFilter(), ac.createGain()];
  s.buffer = grain;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.8);
  s.stop(t + sec);
}
function tone(f0, f1, dur, vol, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const [o, g] = [ac.createOscillator(), ac.createGain()];
  o.type = 'triangle';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur);
}
/** ふりつづける雨。強さ 0 で止まる。 */
let bed = null;
export function pour(vol) {
  if (vol > 0 && !ready()) return;
  if (!ac) return;
  if (vol > 0 && !bed) {
    const [s, lo, g] = [ac.createBufferSource(), ac.createBiquadFilter(), ac.createGain()];
    s.buffer = grain;
    s.loop = true;
    lo.type = 'lowpass';
    lo.frequency.value = 2400;
    g.gain.value = 0;
    s.connect(lo).connect(g).connect(out);
    s.start();
    bed = { s, g };
  }
  if (!bed) return;
  bed.g.gain.setTargetAtTime(vol, ac.currentTime, 0.25);
  if (vol === 0) {
    bed.s.stop(ac.currentTime + 1);
    bed = null;
  }
}
export const sfx = {
  /** 傘に当たる1つぶ */
  drop: () => hiss(0.03, 0.05 + Math.random() * 0.06, 1500 + Math.random() * 1900, 4),
  soon: () => tone(520, 560, 0.05, 0.07),
  look: () => tone(740, 640, 0.09, 0.14),
  caught: () => (tone(330, 220, 0.18, 0.3), hiss(0.16, 0.4, 900, 0.7)),
  splash: () => (hiss(0.6, 0.8, 900, 0.5), hiss(0.35, 0.5, 2600, 0.6, 0.06)),
  shield: () => (hiss(0.4, 0.5, 1300, 0.8), tone(420, 560, 0.12, 0.16, 0.05)),
  word: () => tone(300 + Math.random() * 60, 280, 0.035, 0.04),
  arrive: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.32, 0.16, i * 0.12)),
};
