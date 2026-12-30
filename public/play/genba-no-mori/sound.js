/* 音はぜんぶ、その場で作る。返事は「ごにょごにょ」という声のまね */
let ac = null;
let out = null;
export const sound = { on: true };
function ready() {
  if (!sound.on) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(ac.destination);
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
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export const play = {
  send: () => tone(880, 1180, 0.09, 0.14, 'square'),
  reply(far) {
    for (const [i, f] of [330, 420, 390, 470].entries()) tone(f * (far ? 0.7 : 1), f * (far ? 0.6 : 0.92), 0.075, far ? 0.07 : 0.16, 'triangle', i * 0.085);
  },
  fall: () => tone(620, 70, 0.75, 0.2, 'triangle'),
  bump: () => tone(160, 60, 0.18, 0.4, 'square'),
  off: () => tone(1000, 1000, 0.5, 0.06),
  ring() {
    for (let i = 0; i < 10; i += 1) tone(i % 2 ? 1320 : 1580, i % 2 ? 1320 : 1580, 0.05, 0.09, 'square', i * 0.055);
  },
  knock() {
    for (const d of [0, 0.24, 0.48]) tone(190, 90, 0.09, 0.5, 'triangle', d);
  },
  done() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.2, 0.14, 'triangle', i * 0.11));
  },
};
