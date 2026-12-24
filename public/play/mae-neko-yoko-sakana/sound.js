// Wood and paper, made on the spot: no files.
let ctx = null;
let on = true;
export function setSound(v) {
  on = v;
  return on;
}
export function wake() {
  if (!on) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null;
  }
}
function tone(f, at, len, vol, type = 'sine', to = f) {
  const o = ctx.createOscillator();
  const v = ctx.createGain();
  const t = ctx.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(v).connect(ctx.destination);
  o.start(t);
  o.stop(t + len);
}
function noise(at, len, vol, f) {
  const n = Math.floor(ctx.sampleRate * len);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ctx.createBufferSource();
  const b = ctx.createBiquadFilter();
  const v = ctx.createGain();
  s.buffer = buf;
  b.type = 'bandpass';
  b.frequency.value = f;
  v.gain.value = vol;
  s.connect(b).connect(v).connect(ctx.destination);
  s.start(ctx.currentTime + at);
}
const SOUNDS = {
  chip() {
    const f = 620 + Math.random() * 180;
    tone(f, 0, 0.07, 0.16, 'triangle', f * 0.7);
    noise(0, 0.05, 0.35, 2600);
  },
  thud(n) {
    const v = Math.min(0.4, 0.16 + n * 0.012);
    tone(120, 0, 0.2, v, 'sine', 55);
    noise(0, 0.12, v, 420);
    if (n > 3) tone(150, 0.09, 0.14, v * 0.6, 'sine', 70);
  },
  hole() {
    tone(392, 0, 0.3, 0.1, 'triangle', 370);
    tone(277, 0.12, 0.4, 0.1, 'triangle', 262);
  },
  pick: () => tone(520, 0, 0.05, 0.09, 'triangle', 500),
  glue: () => tone(300, 0, 0.09, 0.16, 'triangle', 420),
  undo: () => tone(420, 0, 0.09, 0.09, 'triangle', 520),
  no: () => tone(170, 0, 0.12, 0.14, 'triangle', 130),
  turn: () => noise(0, 0.14, 0.12, 700),
  done: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.11, 0.5, 0.1, 'triangle')),
  great: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.8, 0.1, 'triangle')),
};
export function play(name, arg) {
  if (!on || !ctx) return;
  try {
    SOUNDS[name]?.(arg);
  } catch {
    /* 音が出なくても遊べる */
  }
}
