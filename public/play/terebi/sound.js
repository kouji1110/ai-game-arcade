/* 音はぜんぶ、その場で作る */
let ac = null;
let out = null;
let hiss = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
      out.connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function air(f0, f1, dur, vol, delay = 0, q = 0.8) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  const b = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  s.loop = true;
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(f0, t);
  b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(out);
  s.start(t);
  s.stop(t + dur + 0.03);
}
const many = (n, gap, f) => { for (let i = 0; i < n; i += 1) f(i * gap); };
export const sfx = {
  wake: () => ready(),
  /** スイッチ。つけるとき、ブラウン管がわずかに鳴る */
  on: () => (air(1800, 900, 0.04, 0.5), tone(60, 140, 0.16, 0.12, 'triangle', 0.02), tone(7800, 8200, 0.3, 0.008, 'sine', 0.03)),
  off: () => (air(1100, 500, 0.05, 0.5), tone(200, 45, 0.22, 0.12, 'triangle')),
  /** 見つかった */
  caught: () => (tone(520, 880, 0.09, 0.12, 'square'), tone(880, 860, 0.24, 0.07, 'square', 0.1)),
  nothing: () => tone(300, 240, 0.16, 0.07, 'triangle'),
  /** 番組のはじまりの3つの音 */
  theme: (n) => [[523, 659, 784], [440, 554, 659], [392, 523, 587], [587, 740, 880], [294, 440, 587]][n].forEach((f, i) => tone(f, f, 0.26, 0.08, 'triangle', 0.12 + i * 0.15)),
  /** 除夜の鐘 */
  bell: () => [[131, 5, 0.3], [262, 3.4, 0.12], [359, 2.6, 0.08]].forEach(([f, d, v]) => tone(f, f * 0.995, d, v)),
  done: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.5, 0.09, 'triangle', i * 0.13)),
};
/** 切れたテレビの中から、きこえてくる音 */
export const noise = {
  もぐもぐ: () => many(5, 0.32, (d) => air(500, 260, 0.09, 0.4, d)),
  べりっ: () => (air(900, 3200, 0.35, 0.4), air(3000, 1500, 0.12, 0.35, 0.36)),
  チン: () => (tone(2093, 2090, 1.4, 0.14), tone(4186, 4180, 0.7, 0.04)),
  ぐう: () => many(2, 1.3, (d) => (air(160, 300, 0.6, 0.6, d, 3), air(700, 420, 0.5, 0.12, d + 0.66))),
  ごろごろ: () => (air(120, 220, 1.2, 0.9, 0, 2), many(4, 0.05, (d) => air(1400, 700, 0.06, 0.4, 1.25 + d))),
  カラン: () => many(4, 0.19, (d) => tone(980 - d * 300, 760, 0.12, 0.13, 'triangle', d)),
  パチッ: () => many(2, 0.9, (d) => (air(2600, 1400, 0.04, 0.6, d), tone(900, 700, 0.05, 0.1, 'triangle', d))),
  しゃー: () => air(3400, 2400, 1.7, 0.22),
  すう: () => many(2, 1.3, (d) => (air(900, 1900, 0.55, 0.12, d), air(1500, 700, 0.6, 0.1, d + 0.6))),
  もしもし: () => many(4, 0.24, (d) => tone(d > 0.4 ? 300 : 360, d > 0.4 ? 270 : 330, 0.15, 0.1, 'sawtooth', d)),
  ふう: () => air(1200, 380, 0.9, 0.26),
  ぬくぬく: () => many(3, 0.6, (d) => tone(180, 230, 0.4, 0.1, 'triangle', d)),
  ぴょんぴょん: () => many(4, 0.5, (d) => (tone(240, 620, 0.16, 0.09, 'sine', d), air(300, 180, 0.07, 0.6, d + 0.3))),
  ぬりぬり: () => many(5, 0.36, (d) => air(1500, 2300, 0.24, 0.12, d)),
  ひそひそ: () => many(7, 0.2, (d) => air(2600, 3300, 0.12, 0.12, d)),
  ばたん: () => many(3, 0.26, (d) => (air(260, 90, 0.16, 1, d), tone(120, 50, 0.16, 0.2, 'sine', d))),
  ぽりぽり: () => many(6, 0.24, (d) => air(2600, 1700, 0.04, 0.4, d)),
  とんとん: () => many(8, 0.2, (d) => tone(170, 100, 0.07, 0.18, 'triangle', d)),
  'ジーッ': () => (tone(150, 420, 0.8, 0.05, 'sawtooth'), air(1800, 3600, 0.8, 0.14)),
  ぱちぱち: () => many(9, 0.15, (d) => air(1700, 1000, 0.05, 0.4, d)),
  ぐつぐつ: () => many(8, 0.18, (d) => tone(150 + ((d * 700) % 90), 260, 0.08, 0.1, 'sine', d)),
  ざあざあ: () => air(1300, 1200, 1.6, 0.2, 0, 0.4),
  カサカサ: () => many(3, 0.4, (d) => air(4200, 2800, 0.16, 0.2, d)),
  ポロン: () => [523, 659, 784, 988].forEach((f, i) => tone(f, f, 0.8, 0.09, 'triangle', i * 0.09)),
  ひゅう: () => (air(500, 1500, 0.8, 0.5, 0, 7), air(1500, 600, 0.8, 0.4, 0.7, 7)),
  ぱかっ: () => (tone(520, 240, 0.09, 0.18, 'triangle'), air(900, 2400, 0.08, 0.5, 0.05), many(2, 0.22, (d) => tone(760, 500, 0.06, 0.12, 'triangle', 0.7 + d))),
  さらさら: () => many(5, 0.33, (d) => air(5200, 3800, 0.24, 0.09, d)),
  むくっ: () => (tone(90, 270, 0.4, 0.16, 'triangle'), air(300, 800, 0.4, 0.2)),
  しょりしょり: () => many(4, 0.42, (d) => (air(3000, 4600, 0.16, 0.2, d, 2), air(4200, 2600, 0.14, 0.15, d + 0.2, 2))),
  カポッ: () => (air(1600, 700, 0.04, 0.6), tone(190, 560, 0.11, 0.22, 'sine', 0.04)),
  カチッ: () => air(1800, 900, 0.04, 0.5),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
