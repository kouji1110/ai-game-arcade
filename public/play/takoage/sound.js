/*
 * 音はぜんぶ、その場で作る。空には、見えない琴の糸が13本、横に張ってある。
 * 凧がその高さを通ると、鳴る。だから、字には1つずつ、節がある。
 */
let ac = null;
let dry = null;
let wet = null;
let noise = null;
let air = null;
let hair = null;
const koto = [];
export const sound = { on: true };
/** 平調子（ひくい所から）。 */
const SCALE = [146.8, 196, 207.7, 261.6, 277.2, 311.1, 392, 415.3, 523.3, 554.4, 622.3, 784, 830.6];
export const STRINGS = SCALE.length;

function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      dry = ac.createGain();
      dry.gain.value = 0.85;
      dry.connect(ac.destination);
      const n = Math.floor(ac.sampleRate * 1.8);
      const buf = ac.createBuffer(2, n, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5) * 0.6;
      }
      const rev = ac.createConvolver();
      rev.buffer = buf;
      wet = ac.createGain();
      wet.gain.value = 0.5;
      wet.connect(rev);
      rev.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      air = loop('bandpass', 420, 0.6);
      hair = loop('highpass', 2600, 0.4);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function loop(type, freq, q) {
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ac.createGain();
  g.gain.value = 0;
  s.connect(f).connect(g).connect(dry);
  s.start();
  return { f, g };
}
/** 風の強さ（0〜1）と、筆の速さ（0〜1）。 */
export function weather(gale, brush) {
  if (!ac || !sound.on) return;
  const t = ac.currentTime;
  air.f.frequency.setTargetAtTime(260 + gale * 620, t, 0.12);
  air.g.gain.setTargetAtTime(0.012 + gale * 0.075, t, 0.12);
  hair.g.gain.setTargetAtTime(brush * 0.022, t, 0.05);
}
function string(j) {
  if (koto[j]) return koto[j];
  // はじいた糸（輪になった波が、少しずつ丸くなる）
  const sr = ac.sampleRate;
  const len = Math.floor(sr * 1.6);
  const n = Math.round(sr / SCALE[j]);
  const ring = new Float32Array(n);
  for (let i = 0; i < n; i++) ring[i] = (Math.random() * 2 - 1) * 0.6 + (i < n * 0.18 ? 0.7 : -0.15);
  const buf = ac.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const k = i % n;
    const v = ring[k];
    d[i] = v * Math.min(1, (len - i) / 4000);
    last = (v + ring[(k + 1) % n]) * 0.4982;
    ring[k] = last;
  }
  return (koto[j] = buf);
}
function out(node, echo) {
  node.connect(dry);
  if (echo > 0) {
    const g = ac.createGain();
    g.gain.value = echo;
    node.connect(g).connect(wet);
  }
}
export function pluck(j, vol = 0.2, delay = 0) {
  if (!ready() || j < 0 || j >= STRINGS) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = string(j);
  const g = ac.createGain();
  g.gain.value = vol;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 3200;
  s.connect(f).connect(g);
  out(g, 0.5);
  s.start(t);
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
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
/** 声のようなもの: のこぎりの波を、口の形にけずる。 */
function voice(f0, f1, dur, vol, mouth, delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.linearRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.05);
  g.gain.setValueAtTime(vol, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  for (const f of mouth) {
    const b = ac.createBiquadFilter();
    b.type = 'bandpass';
    b.Q.value = 7;
    b.frequency.value = f;
    o.connect(b).connect(g);
  }
  out(g, 0.3);
  o.start(t);
  o.stop(t + dur + 0.05);
}
export const sfx = {
  wake: () => ready(),
  tick: () => tone(700, 900, 0.05, 0.07),
  start: () => hiss(900, 0.7, 0.18, 0.12),
  /** 下で見ている人が、字を読む。 */
  read: (good) => {
    const f = [300, 380, 250];
    f.forEach((v, i) => voice(v, v * (good ? 1.12 : 1.4), good ? 0.2 : 0.34, 0.1, [620, 1500], i * 0.035));
  },
  hana: () => [6, 8, 10, 12].forEach((j, i) => pluck(j, 0.22, 0.12 + i * 0.07)),
  maru: () => [6, 8].forEach((j, i) => pluck(j, 0.2, 0.12 + i * 0.09)),
  kami: () => hiss(2600, 0.7, 0.16, 0.07),
  gather: () => Array.from({ length: STRINGS }, (_, j) => pluck(j, 0.13, j * 0.045)),
  don: () => (tone(118, 52, 0.7, 0.5, 'sine', 0, 0.3), hiss(300, 0.7, 0.12, 0.3, 'lowpass')),
  kaa: () => [0, 0.34].forEach((d) => voice(520, 430, 0.24, 0.09, [900, 1700], d)),
  sniff: () => hiss(1800, 1.2, 0.35, 0.08),
  sneeze: () => (voice(330, 520, 0.16, 0.16, [700, 1200]), hiss(1700, 0.5, 0.6, 0.4, 'bandpass', 0.14, 0.4), voice(480, 190, 0.4, 0.2, [600, 1000], 0.14), tone(110, 48, 0.5, 0.4, 'sine', 0.14)),
  mee: () => {
    for (let i = 0; i < 9; i++) voice(360 + (i % 2) * 26, 352 + (i % 2) * 20, 0.085, 0.13, [700, 1900], i * 0.07);
  },
  spout: () => (hiss(1400, 0.4, 1.3, 0.3, 'highpass', 0, 0.3), tone(170, 330, 0.7, 0.14, 'sine')),
  splash: () => hiss(700, 0.5, 0.6, 0.22, 'lowpass'),
  sprout: () => (tone(180, 620, 0.3, 0.22, 'triangle'), pluck(9, 0.2, 0.28)),
  roar: () => (voice(170, 120, 1.1, 0.3, [500, 900]), hiss(400, 0.6, 1, 0.2, 'lowpass')),
  nya: () => voice(520, 700, 0.35, 0.1, [900, 1800]),
};
export function hush(on) {
  if (!ac) return;
  if (on) ac.suspend();
  else if (sound.on) ac.resume();
}
