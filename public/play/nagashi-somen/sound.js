// 流しそうめんの音。音のファイルは使わず、WebAudio でその場で作る。
// 樋を流れる水（流れている樋が多いほど大きく、明るく）、分かれ目の竹の「コン」、
// お椀に落ちる「ぽちゃ」、ほしい本数になったときの小さな音、そろったときの3つの音。
// 音を出す・出さないは 'nagashi-somen:sound' に残す（'off' のときだけ出さない）。

const KEY = 'nagashi-somen:sound';

function load() {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch (e) {
    return true;
  }
}

let on = load();
let ctx = null;
let master = null;
let waterGain = null;
let waterTone = null;
let flowLevel = 0;

export function soundOn() {
  return on;
}

export function setSound(value) {
  on = !!value;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch (e) {}
  if (!on) {
    if (ctx) ctx.suspend().catch(() => {});
  } else {
    wake();
    setFlow(flowLevel);
  }
}

function noiseBuffer(c, seconds) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  // 少しだけ低い音の多い雑音（白い雑音よりやわらかい）
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.6 + (Math.random() * 2 - 1) * 0.4;
    d[i] = last;
  }
  return buf;
}

function build() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    ctx = new AC();
  } catch (e) {
    ctx = null;
    return false;
  }
  master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);

  // 水: 雑音を帯域で絞り、ゆっくり揺らして「さらさら」にする
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 2.5);
  src.loop = true;
  waterTone = ctx.createBiquadFilter();
  waterTone.type = 'bandpass';
  waterTone.frequency.value = 900;
  waterTone.Q.value = 0.9;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.35;
  const lfoAmt = ctx.createGain();
  lfoAmt.gain.value = 260;
  lfo.connect(lfoAmt).connect(waterTone.frequency);
  const ripple = ctx.createOscillator();
  ripple.frequency.value = 5.3;
  const rippleAmt = ctx.createGain();
  rippleAmt.gain.value = 120;
  ripple.connect(rippleAmt).connect(waterTone.frequency);
  waterGain = ctx.createGain();
  waterGain.gain.value = 0;
  src.connect(waterTone).connect(waterGain).connect(master);
  src.start();
  lfo.start();
  ripple.start();
  return true;
}

/** 押したときに呼ぶ（ブラウザは、押されるまで音を出させない）。 */
export function wake() {
  if (!on) return null;
  if (!ctx && !build()) return null;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** 流れている量（0〜1）。0 で水の音が消える。 */
export function setFlow(level) {
  flowLevel = Math.max(0, Math.min(1, level || 0));
  if (!ctx || !on) return;
  const t = ctx.currentTime;
  waterGain.gain.cancelScheduledValues(t);
  waterGain.gain.setTargetAtTime(flowLevel > 0 ? 0.05 + 0.13 * flowLevel : 0, t, 0.25);
  waterTone.frequency.setTargetAtTime(700 + 700 * flowLevel, t, 0.4);
}

/** 画面がかくれたら止め、もどったら続ける。 */
export function pause(hidden) {
  if (!ctx || !on) return;
  if (hidden) ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
}

function tone(freq, start, dur, gain, type) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(master);
  o.start(start);
  o.stop(start + dur + 0.02);
}

/** 分かれ目を切りかえた竹の「コン」。 */
export function knock() {
  if (!wake()) return;
  const t = ctx.currentTime + 0.005;
  tone(520, t, 0.11, 0.22);
  tone(1370, t, 0.05, 0.08);
  // 切りかえた直後、水が少し強くなる
  if (flowLevel > 0) {
    waterGain.gain.setTargetAtTime(0.09 + 0.16 * flowLevel, t, 0.03);
    waterGain.gain.setTargetAtTime(0.05 + 0.13 * flowLevel, t + 0.18, 0.3);
  }
}

/** お椀にそうめんが落ちる「ぽちゃ」。k は何番目か（少しずつ遅らせる）、up は増えたか減ったか。 */
export function plop(k, up) {
  if (!wake()) return;
  const t = ctx.currentTime + 0.22 + k * 0.11;
  const base = up ? 380 + ((k * 53) % 90) : 300;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(base * (up ? 2.4 : 1.2), t);
  o.frequency.exponentialRampToValueAtTime(base * (up ? 1 : 0.7), t + 0.07);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(up ? 0.3 : 0.12, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.2);
}

/** ほしい本数ちょうどになったお椀の、小さく澄んだ音。 */
export function fit(k) {
  if (!wake()) return;
  const t = ctx.currentTime + 0.32 + k * 0.11;
  tone(1046, t, 0.35, 0.07);
  tone(1568, t + 0.02, 0.25, 0.03);
}

/** 全部そろったときの3つの音（木琴のように）。 */
export function chime() {
  if (!wake()) return;
  const t = ctx.currentTime + 0.45;
  [587, 659, 880].forEach((f, i) => {
    tone(f, t + i * 0.13, 0.5, 0.18);
    tone(f * 4, t + i * 0.13, 0.08, 0.04);
  });
}
