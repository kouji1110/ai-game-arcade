/* 音はぜんぶ、その場で作る。声は、のこぎり波を口の形のフィルターに通したもの。音がなくても遊べる */
let ac = null;
let out = null;
export const sound = { on: true };
export function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.7;
      out.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    return null;
  }
  return ac;
}
export function hush(off) {
  sound.on = !off;
  if (off && ac) ac.suspend().catch(() => {});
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
const VOICE = { baa: [215, 1.08], kouchou: [112, 1], uso: [135, 0.9], kuku: [330, 1.12], shitsumon: [365, 1.25], kame: [84, 0.9], machi: [190, 1], kushami: [240, 1.3] };
const VOWEL = [[760, 1200], [320, 2300], [360, 1050], [520, 1900], [480, 850]];
/** ひと文字ずつ「あいうえお」のどれかの音にする。言葉には聞こえないが、しゃべっているのは分かる */
function talk(who, text, slow) {
  if (!ready()) return;
  const [base, bend] = VOICE[who];
  const n = Math.max(1, Math.min(9, [...text].length));
  const each = slow ? 0.7 : 0.105;
  for (const [k, tune] of (who === 'machi' ? [1, 1.26, 0.79] : [1]).entries()) {
    const t0 = ac.currentTime + k * 0.03;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sawtooth';
    g.gain.setValueAtTime(0.0001, t0);
    const fs = [0, 1].map((i) => {
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 7;
      f.frequency.value = VOWEL[0][i];
      o.connect(f).connect(g);
      return f;
    });
    for (let i = 0; i < n; i += 1) {
      const t = t0 + i * each;
      const v = VOWEL[(text.codePointAt(Math.min(i, text.length - 1)) + i * 3) % 5];
      fs.forEach((f, j) => f.frequency.setTargetAtTime(v[j], t, 0.02));
      o.frequency.setTargetAtTime(base * tune * (i === n - 1 ? bend : 1 + 0.06 * Math.sin(i * 2.1)), t, 0.03);
      g.gain.setTargetAtTime(who === 'machi' ? 0.2 : 0.42, t, 0.012);
      g.gain.setTargetAtTime(0.03, t + each * 0.62, 0.02);
    }
    g.gain.setTargetAtTime(0.0001, t0 + n * each, 0.03);
    g.connect(out);
    o.start(t0);
    o.stop(t0 + n * each + 0.25);
  }
}
export function speak(who, text) {
  if (who === 'tokei') return void (tone(1500, 900, 0.05, 0.3, 'square'), tone(240, 160, 0.09, 0.3, 'triangle'));
  if (who === 'neko') return void (text === 'にゃ' ? tone(620, 420, 0.32, 0.16, 'triangle') : tone(58, 52, 1.2, 0.3, 'sawtooth'));
  if (who === 'densha') return void (tone(95, 60, 0.13, 0.5, 'triangle'), tone(95, 60, 0.13, 0.5, 'triangle', 0.17));
  if (who === 'jihou') return void (text === 'ピッ' ? tone(880, 880, 0.1, 0.2, 'sine') : text === 'ポーン' ? tone(1760, 1750, 0.9, 0.2, 'sine') : tone(70, 190, 0.35, 0.12, 'sawtooth'));
  if (VOICE[who]) talk(who, text, who === 'kame');
}
export const sfx = {
  start: () => tone(520, 520, 0.09, 0.2, 'triangle'),
  stop: () => (tone(700, 700, 0.08, 0.22, 'triangle'), tone(1050, 1050, 0.16, 0.18, 'triangle', 0.08)),
  pet: () => tone(300, 380, 0.12, 0.12),
  yes: () => tone(880, 1170, 0.13, 0.16, 'triangle'),
  no: () => tone(210, 170, 0.2, 0.18, 'triangle'),
  near: () => [784, 988, 1175].forEach((f, i) => tone(f, f, 0.22, 0.13, 'triangle', 0.1 + i * 0.08)),
  end: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.35, 0.12, 'triangle', i * 0.11)),
};
