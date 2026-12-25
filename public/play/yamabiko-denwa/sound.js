/* 音はぜんぶ、その場で作る。声は、のこぎりの波を口の形（母音ごとの2つのふくらみ）に通したもの。録音はない */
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
      hiss = ac.createBuffer(1, ac.sampleRate / 4, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
const MOUTH = { a: [800, 1250], i: [320, 2500], u: [360, 1300], e: [500, 2050], o: [500, 880], n: [260, 1100] };
const ROWS = { a: 'あかさたなはまやらわがざだばぱ', i: 'いきしちにひみりぎじぢびぴ', u: 'うくすつぬふむゆるぐずづぶぷ', e: 'えけせてねへめれげぜでべぺ', o: 'おこそとのほもよろをごぞどぼぽ' };
const BIG = { っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' };
const vowel = (ch) => Object.keys(ROWS).find((k) => ROWS[k].includes(ch)) ?? 'n';
/** 1字を声にする。pitch は高さ、vol は大きさ（山から返る声は小さく、少しこもる） */
function voice(ch, pitch, vol, dull = 6000) {
  if (!ready()) return;
  const t = ac.currentTime;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
  g.gain.setValueAtTime(vol, t + 0.16);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
  const low = ac.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = dull;
  g.connect(low).connect(out);
  const o = ac.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(pitch * 0.94, t);
  o.frequency.linearRampToValueAtTime(pitch * 1.05, t + 0.08);
  o.frequency.linearRampToValueAtTime(pitch * 0.92, t + 0.34);
  for (const [f, k] of MOUTH[vowel(ch)].map((f, i) => [f, i ? 0.7 : 1])) {
    const b = ac.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = 7;
    const v = ac.createGain();
    v.gain.value = k * 3;
    o.connect(b).connect(v).connect(g);
  }
  if ('かきくけこさしすせそたちつてとはひふへほがぎぐげござじずぜぞだでど'.includes(ch)) {
    const s = ac.createBufferSource();
    s.buffer = hiss;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 'さしすせそざじずぜぞちつ'.includes(ch) ? 5200 : 2200;
    const q = ac.createGain();
    q.gain.setValueAtTime(vol * 0.7, t);
    q.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    s.connect(f).connect(q).connect(low);
    s.start(t);
    s.stop(t + 0.08);
  }
  o.start(t);
  o.stop(t + 0.36);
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export const sfx = {
  wake: () => ready(),
  pick: () => tone(520, 620, 0.07, 0.1, 'triangle'),
  shout: (ch) => voice(ch, 330, 0.5),
  echo: (ch, d, of) => voice(ch === 'ー' ? of : (BIG[ch] ?? ch), 330 - d * 14, Math.max(0.12, 0.42 - d * 0.04), 3200 - d * 260),
  gran: (ch) => voice(ch, 235, 0.3, 2400),
  goat: () => [0, 0.09, 0.18, 0.27].forEach((d) => tone(430, 390, 0.1, 0.12, 'sawtooth', d)),
  bell: () => (tone(130, 128, 2.4, 0.4, 'sine'), tone(262, 258, 1.5, 0.14, 'triangle')),
  snow: () => (tone(120, 45, 0.7, 0.5, 'triangle'), tone(300, 80, 0.4, 0.12, 'sawtooth')),
  tick: () => tone(300, 290, 0.04, 0.05, 'triangle'),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 0.14, 'triangle', i * 0.1)),
  miss: () => (tone(330, 311, 0.2, 0.12, 'triangle'), tone(262, 208, 0.4, 0.12, 'triangle', 0.18)),
};
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
}
