// おつりぴったり: 音（Web Audio でその場で作る。小さめ。オン・オフは記録に残す）。
(function (root) {
  'use strict';
  const Store = root.OtsuriStore;
  let on = Store.load('sound', true) !== false;
  let ctx = null;
  let master = null;

  function ensure() {
    if (!on) return null;
    try {
      if (!ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.16;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function tone(freq, dur, type, vol, delay) {
    const c = ensure();
    if (!c) return;
    try {
      const t = c.currentTime + (delay || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(master);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) {}
  }

  // 硬貨の「チン」: 高い音を2つ重ねる。大きい硬貨ほど低い
  function clink(denom, delay) {
    const base = { 1: 2300, 5: 2050, 10: 1800, 50: 1650, 100: 1500, 500: 1250 }[denom];
    if (!base) {
      tone(420, 0.07, 'triangle', 0.25, delay); // お札は紙の音のかわりに低く短く
      return;
    }
    tone(base, 0.12, 'sine', 0.45, delay);
    tone(base * 1.48, 0.09, 'sine', 0.2, delay);
  }

  const api = {
    isOn: () => on,
    toggle() {
      on = !on;
      Store.save('sound', on);
      if (on) clink(100);
      return on;
    },
    put: (denom) => clink(denom),
    back: () => tone(520, 0.07, 'triangle', 0.3),
    nope() {
      tone(170, 0.09, 'square', 0.18);
      tone(150, 0.11, 'square', 0.18, 0.1);
    },
    pay() {
      tone(990, 0.09, 'triangle', 0.4);
      tone(1480, 0.22, 'triangle', 0.4, 0.09);
    },
    change: (denom, delay) => clink(denom, delay),
    perfect() {
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.42, i * 0.085));
    },
    near() {
      tone(784, 0.16, 'triangle', 0.36);
      tone(880, 0.22, 'triangle', 0.36, 0.11);
    },
    miss() {
      tone(392, 0.18, 'triangle', 0.36);
      tone(311, 0.28, 'triangle', 0.36, 0.14);
    },
    levelUp() {
      [660, 880, 1320].forEach((f, i) => tone(f, 0.16, 'sine', 0.4, i * 0.07));
    },
  };
  root.OtsuriSound = api;
})(window);
