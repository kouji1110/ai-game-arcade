/* 音はぜんぶ、その場で作る。町の人には、声の代わりに、1人ずつちがう鳴りものがある。 */
let ac = null;
let out = null;
let noise = null;
export const sound = { on: true };

function ready() {
  if (!sound.on) return false;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createDynamicsCompressor();
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  } catch {
    return false;
  }
}
/** 1つの音。cut があれば、角をけずる。 */
function tone(f, { at = 0, len = 0.3, vol = 0.2, type = 'sine', to = f, up = 0.006, cut = 0 } = {}) {
  const t = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len * 0.8);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + up);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  let last = o;
  if (cut) {
    const b = ac.createBiquadFilter();
    b.type = 'lowpass';
    b.frequency.value = cut;
    last = o.connect(b);
  }
  last.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}
function hiss(f, { at = 0, len = 0.04, vol = 0.3, q = 1, type = 'bandpass', to = f } = {}) {
  const t = ac.currentTime + at;
  const s = ac.createBufferSource();
  const b = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = noise;
  s.loop = true;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + len + 0.02);
}
const pluck = (f, at, vol = 0.16) => (tone(f * 1.03, { at, to: f, len: 0.34, vol, type: 'sawtooth', cut: f * 5 }), hiss(3200, { at, len: 0.02, vol: 0.2 }));
const wood = (f, at, vol = 0.3) => (tone(f, { at, to: f * 0.8, len: 0.09, vol, type: 'triangle' }), hiss(f * 2.4, { at, len: 0.03, vol: vol * 0.8, q: 3 }));
const brass = (f, at, len, vol = 0.12) => tone(f, { at, len, vol, type: 'sawtooth', cut: f * 4.5, up: 0.03 });
const bell = (f, at, len = 0.9, vol = 0.14) => (tone(f, { at, len, vol }), tone(f * 2.76, { at, len: len * 0.4, vol: vol * 0.3 }));

const VOICES = {
  // 三味線
  soba: () => (pluck(293.7, 0), pluck(440, 0.1), pluck(392, 0.2)),
  // かなづち。右と左
  kutsu: () => (wood(820, 0), wood(560, 0.13), wood(820, 0.26, 0.16)),
  // 拍子木と、たいこ
  sakana: () => (wood(1250, 0, 0.4), wood(1250, 0.11, 0.4), tone(140, { at: 0.11, to: 62, len: 0.22, vol: 0.4 })),
  // 琴
  sankai: () => [1318.5, 1108.7, 880, 659.3].forEach((f, i) => tone(f, { at: i * 0.055, len: 0.8, vol: 0.09, type: 'triangle' })),
  // ラッパ
  shinbun: () => (brass(523.3, 0, 0.09), brass(523.3, 0.1, 0.09), brass(784, 0.2, 0.34, 0.15)),
  // 駅のチャイム
  ekichou: () => (bell(784, 0), bell(659.3, 0.17), bell(523.3, 0.34)),
  // 低い、のんびりしたチューバ
  bucho: () => (brass(98, 0, 0.5, 0.26), brass(92.5, 0.34, 0.5, 0.2)),
  // ドアのブザーと、空気のぬける音
  unten: () => (tone(415, { len: 0.2, vol: 0.09, type: 'square', cut: 1400 }), hiss(2600, { at: 0.2, len: 0.36, vol: 0.16, to: 700, q: 0.6 })),
};
const FX = {
  pata: () => (hiss(2100, { len: 0.028, vol: 0.4, q: 1.4 }), tone(210, { to: 120, len: 0.05, vol: 0.13, type: 'triangle' })),
  no: () => (tone(180, { len: 0.12, vol: 0.12, type: 'triangle' }), tone(150, { at: 0.12, len: 0.2, vol: 0.12, type: 'triangle' })),
  back: () => (wood(420, 0, 0.16), wood(620, 0.07, 0.16)),
  same: () => [523.3, 659.3, 784, 1046.5].forEach((f, i) => bell(f, i * 0.09, 0.7, 0.13)),
  tooth: () => (wood(1500, 0, 0.3), bell(2093, 0.03, 0.8, 0.07)),
  gold: () => (wood(1500, 0, 0.3), [1568, 2093, 2637, 3136].forEach((f, i) => bell(f, 0.04 + i * 0.06, 0.9, 0.06))),
  // 「言ってなーい！」。のどの形をまねた、大声
  shout: () => {
    for (const [f, q, v] of [[820, 5, 0.9], [1250, 7, 0.6], [2700, 8, 0.25]]) {
      const t = ac.currentTime;
      const o = ac.createOscillator();
      const b = ac.createBiquadFilter();
      const g = ac.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(190, t);
      o.frequency.exponentialRampToValueAtTime(430, t + 0.16);
      for (let i = 0; i < 9; i++) o.frequency.linearRampToValueAtTime(430 + (i % 2 ? -16 : 16) - i * 6, t + 0.22 + i * 0.07);
      o.frequency.exponentialRampToValueAtTime(240, t + 1.05);
      b.type = 'bandpass';
      b.frequency.setValueAtTime(f * 0.6, t);
      b.frequency.exponentialRampToValueAtTime(f, t + 0.14);
      b.Q.value = q;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v * 0.5, t + 0.07);
      g.gain.setValueAtTime(v * 0.5, t + 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.08);
      o.connect(b).connect(g).connect(out);
      o.start(t);
      o.stop(t + 1.1);
    }
    hiss(1100, { len: 0.7, vol: 0.12, q: 0.7 });
  },
};
export function play(name) {
  if (!ready()) return;
  try {
    (VOICES[name] ?? FX[name])?.();
  } catch {
    /* 音が出なくても、遊べる */
  }
}
