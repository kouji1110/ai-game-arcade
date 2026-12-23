/* 音。ぜんぶ、その場で作る。 */
let ctx = null;
let out = null;
let hush = false;
let noise = null;
export const mute = (on) => {
  hush = on;
};
export function wake() {
  if (hush) return;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain();
      out.gain.value = 0.5;
      out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null;
  }
}
/** 木琴のような1音。 */
function tone(f, { at = 0, len = 0.5, vol = 0.3, type = 'sine', to = f } = {}) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const v = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(vol, t + 0.006);
  v.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(v).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}
/** ざらざらした音。風、雷、火の消える音。 */
function hiss(f, { at = 0, len = 1, vol = 0.3, q = 0.8, type = 'bandpass', to = f, up = 0.02 } = {}) {
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource();
  const b = ctx.createBiquadFilter();
  const v = ctx.createGain();
  s.buffer = noise;
  s.loop = true;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(vol, t + up);
  v.gain.exponentialRampToValueAtTime(0.0008, t + len);
  s.connect(b).connect(v).connect(out);
  s.start(t, Math.random());
  s.stop(t + len + 0.02);
}
const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880];
const wood = (f, at = 0, vol = 0.3) => {
  tone(f, { at, vol, len: 0.42 });
  tone(f * 3.9, { at, vol: vol * 0.25, len: 0.08 });
};
const SOUNDS = {
  put: () => wood(330, 0, 0.22),
  land: (o) => tone(150 / (o?.size ?? 1), { to: 52, len: 0.16, vol: 0.4 }),
  join: () => (wood(523.25), wood(783.99, 0.09)),
  found: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => wood(f, 0.16 + i * 0.075, 0.24)),
  more: () => [392, 523.25, 659.25].forEach((f, i) => wood(f, i * 0.1, 0.24)),
  apart: () => (wood(659.25, 0, 0.22), wood(440, 0.08, 0.22)),
  no: () => (tone(170, { type: 'triangle', len: 0.16, vol: 0.3 }), tone(150, { type: 'triangle', at: 0.18, len: 0.26, vol: 0.3 })),
  thunder: () => (hiss(1800, { len: 0.18, vol: 0.5, type: 'highpass' }), hiss(420, { at: 0.06, len: 2, to: 60, vol: 0.9, type: 'lowpass' })),
  wind: () => hiss(300, { len: 2.2, to: 760, vol: 0.4, q: 2.4, up: 0.8 }),
  rumble: () => hiss(90, { len: 1.6, to: 60, vol: 1, type: 'lowpass', up: 0.2 }),
  hiss: () => hiss(5200, { len: 0.7, to: 2200, vol: 0.24, q: 0.5 }),
  burn: () => [0, 0.07, 0.16, 0.21, 0.34].forEach((at) => hiss(1400, { at, len: 0.05, vol: 0.4, q: 2 })),
  chirp: () => [0, 0.12].forEach((at) => tone(2300, { at, to: 3100, len: 0.08, vol: 0.1 })),
  bark: () => tone(330, { to: 190, len: 0.13, vol: 0.2, type: 'sawtooth' }),
  note: () => wood(SCALE[Math.floor(Math.random() * SCALE.length)], 0, 0.14),
};
export function play(name, thing) {
  if (hush || !ctx || ctx.state !== 'running') return;
  try {
    SOUNDS[name]?.(thing);
  } catch {
    /* 音が出なくても、庭は動く */
  }
}
