/* 音はぜんぶ、その場で作る。あくびがうつるたびに、子守唄が1音ずつ進む。 */
let ac = null;
let out = null;
let wet = null;
let noise = null;
export const sound = { on: true };

function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.9;
      out.connect(ac.destination);
      const n = Math.floor(ac.sampleRate * 1.6);
      const buf = ac.createBuffer(2, n, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.4;
      }
      const rev = ac.createConvolver();
      rev.buffer = buf;
      wet = ac.createGain();
      wet.gain.value = 0.32;
      wet.connect(rev);
      rev.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0, echo = true) {
  if (!ready()) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out);
  if (echo) g.connect(wet);
  o.start(t);
  o.stop(t + dur + 0.03);
}
/** 息の音。声の高さで、のどの形をまねる。 */
function breath(f0, f1, f2, dur, vol) {
  if (!ready()) return;
  const t = ac.currentTime;
  const s = ac.createBufferSource();
  s.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 3.2;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.45);
  f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random());
  s.stop(t + dur + 0.03);
}
/** オルゴール。 */
function box(f, vol, delay = 0) {
  tone(f, 0, 1.5, vol, 'sine', delay);
  tone(f * 2.005, 0, 0.9, vol * 0.34, 'sine', delay);
  tone(f * 4.01, 0, 0.24, vol * 0.2, 'triangle', delay);
}
const hz = (n) => 349.23 * 2 ** (n / 12); // ファから数えて半音いくつか
/** この団地の子守唄（この作品のために作った節）。 */
const SONG = [16, 14, 12, 9, 12, 14, 16, 19, 16, 14, 12, 14, 9, 7, 9, 12, 14, 12, 9, 7, 5, 7, 9, 12];
const last = {};
const gate = (k, gap) => {
  const now = performance.now();
  if (now - (last[k] || 0) < gap) return false;
  last[k] = now;
  return true;
};

export const sfx = {
  wake: () => ready(),
  tick: () => tone(700, 900, 0.05, 0.07),
  /** ふぁ〜。n: つながりの何人めか */
  yawn: (n) => {
    box(hz(SONG[(n - 1) % SONG.length]), 0.15);
    if (gate('ha', 120)) breath(420 + n * 14, 900 + n * 12, 360, 0.85, 0.2);
  },
  /** 明かりが消える */
  off: () => gate('off', 60) && tone(1400, 700, 0.035, 0.05, 'square', 0, false),
  /** 窓を、コンコン */
  knock: () => gate('knock', 60) && [0, 0.1].forEach((d) => tone(980 - d * 900, 420, 0.06, 0.16, 'triangle', d, false)),
  sh: () => breath(500, 700, 420, 0.7, 0.09),
  gaman: () => [0, 0.09, 0.18].forEach((d) => tone(233, 220, 0.07, 0.11, 'sawtooth', d)),
  home: () => (tone(1100, 1050, 0.05, 0.12, 'triangle'), tone(1500, 1400, 0.06, 0.1, 'triangle', 0.1), tone(392, 494, 0.24, 0.08, 'triangle', 0.24)),
  cry: () => [0, 0.46, 0.92].forEach((d) => tone(620, 440, 0.4, 0.12, 'sawtooth', d)),
  up: () => gate('up', 90) && tone(440, 660, 0.1, 0.07, 'triangle'),
  /** 毎時、遠くの鐘 */
  hour: () => (tone(131, 0, 1.6, 0.05), tone(262, 0, 0.9, 0.02)),
  /** one: ひとあくびで全部、good: 少ないあくび。たくさんかかった夜は、短く低い */
  win: (one, good = true) => {
    const chord = one ? [0, 4, 7, 12, 16, 19, 24] : good ? [0, 4, 7, 12, 16] : [0, -5];
    chord.forEach((n, i) => box(hz(n), 0.1, 0.5 + i * (one ? 0.13 : 0.17)));
    breath(300, 520, 240, 1.9, 0.12);
  },
  dawn: () => [0, 0.3, 0.42, 1, 1.12, 1.6].forEach((d, i) => tone(2300 + (i % 3) * 420, 3100 + (i % 2) * 300, 0.09, 0.05, 'sine', d)),
};
export function hush(on) {
  if (!ac) return;
  if (on) ac.suspend();
  else if (sound.on) ac.resume();
}
