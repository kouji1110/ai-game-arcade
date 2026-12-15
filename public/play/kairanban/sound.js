// 回覧板: 音（Web Audio で作る。小さめ。オン・オフは kairanban:sound に残す）
(function (root) {
  'use strict';

  const KEY = 'kairanban:sound';
  let soundOn = true;
  try {
    soundOn = localStorage.getItem(KEY) !== 'false';
  } catch (e) {}

  let actx = null;
  function tone(freq, dur, type, vol, delay) {
    if (!soundOn) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t0 = actx.currentTime + (delay || 0);
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.05, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(actx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  const SCALE = [0, 2, 4, 7, 9];
  // 届けるたびに少しずつ高くなる
  function step(i, total) {
    const k = Math.round((i / Math.max(1, total)) * 12);
    const semi = SCALE[k % 5] + 12 * Math.floor(k / 5);
    tone(330 * Math.pow(2, semi / 12), 0.12, 'triangle', 0.05);
  }

  const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4z"/>';
  function icon() {
    return SPEAKER + (soundOn ? '<path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5"/><path d="M21 9.5l-5 5"/>') + '</svg>';
  }
  function toggle() {
    soundOn = !soundOn;
    try {
      localStorage.setItem(KEY, String(soundOn));
    } catch (e) {}
    if (soundOn) tone(660, 0.1, 'triangle', 0.05);
    return soundOn;
  }

  root.KairanSound = {
    isOn: () => soundOn,
    toggle,
    icon,
    step,
    undo: () => tone(220, 0.08, 'sine', 0.04),
    no: () => tone(120, 0.11, 'square', 0.025),
    hint: () => tone(880, 0.1, 'sine', 0.04),
    half: () => (tone(660, 0.12, 'triangle', 0.045), tone(990, 0.16, 'triangle', 0.045, 0.09)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.05, i * 0.09)),
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
