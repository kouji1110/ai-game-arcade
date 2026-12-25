/*
 * 合唱の声。録音はなく、のこぎり波を、口の形（母音ごとの響き）に通して作る。3つの声部に、それぞれ3人ぶんの波。
 * 息の音（か・さ・た・は行）と、口を閉じる間（ま・な・ば行）で、言葉に聞こえるようにする。
 */
const ROWS = ['あかさたなはまやらわがざだばぱゃ', 'いきしちにひみりぎじぢびぴ', 'うくすつぬふむゆるぐずづぶぷゅ', 'えけせてねへめれげぜでべぺ', 'おこそとのほもよろをごぞどぼぽょ'];
/** かな1つ（しょ など2字も）の口: a i u e o n。「っ」は、前の口のまま（null） */
export function vowelOf(kana) {
  const last = [...kana].at(-1);
  const c = last >= 'ァ' && last <= 'ヶ' ? String.fromCharCode(last.charCodeAt(0) - 0x60) : last;
  if (c === 'ん') return 'n';
  const i = ROWS.findIndex((r) => r.includes(c));
  return i < 0 ? null : 'aiueo'[i];
}
const kindOf = (kana) => {
  const c = kana[0] >= 'ァ' && kana[0] <= 'ヶ' ? String.fromCharCode(kana.charCodeAt(0) - 0x60) : kana[0];
  if ('さしすせそざじずぜぞ'.includes(c)) return 's';
  if ('かきくけこたちつてとはひふへほぱぴぷぺぽ'.includes(c)) return 'k';
  if ('まみむめもなにぬねのばびぶべぼがぎぐげごだぢづでど'.includes(c)) return 'm';
  return '';
};
/** 響きの山: [高さ, 強さ] を3つずつ */
const MOUTH = {
  a: [[850, 1], [1250, 0.6], [2850, 0.18]],
  i: [[320, 1], [2400, 0.34], [3100, 0.2]],
  u: [[360, 1], [1250, 0.3], [2500, 0.1]],
  e: [[520, 1], [2050, 0.42], [2850, 0.18]],
  o: [[500, 1], [900, 0.7], [2750, 0.1]],
  n: [[270, 0.8], [1050, 0.1], [2300, 0.05]],
};
/** 母音と声部で変わる大きさを、そろえる倍率（1人ずつ鳴らして測った） */
export const EVEN = { a: [2.45, 2, 2.05], i: [0.68, 0.92, 1.3], u: [0.68, 1, 1.36], e: [1.07, 1.58, 1.5], o: [0.92, 1.26, 1.2], n: [0.5, 0.6, 0.95] };
/** 声部: 響きの高さの倍率と、大きさ */
const PARTS = [{ size: 1.14, gain: 0.5 }, { size: 1.04, gain: 0.42 }, { size: 0.9, gain: 0.6 }];
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function choir(ac) {
  const out = ac.createGain();
  out.gain.value = 1.15;
  const press = ac.createDynamicsCompressor();
  press.threshold.value = -16;
  press.ratio.value = 4;
  out.connect(press).connect(ac.destination);
  // 公民館の響き
  const noise = ac.createBuffer(2, ac.sampleRate * 1.7, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = noise.getChannelData(ch);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.4;
  }
  const hall = ac.createConvolver();
  hall.buffer = noise;
  const wet = ac.createGain();
  wet.gain.value = 0.3;
  hall.connect(wet).connect(out);
  const bus = ac.createGain();
  bus.connect(out);
  bus.connect(hall);

  const parts = PARTS.map((p, n) => {
    const level = ac.createGain();
    level.gain.value = 0;
    const pan = ac.createStereoPanner?.() ?? ac.createGain();
    if (pan.pan) pan.pan.value = (n - 1) * 0.45;
    level.connect(pan).connect(bus);
    const bands = MOUTH.a.map(([f, g]) => {
      const b = ac.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = f * p.size;
      b.Q.value = 6;
      const v = ac.createGain();
      v.gain.value = g;
      b.connect(v).connect(level);
      return { b, v };
    });
    const oscs = [-7, 1, 8].map((cents, i) => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = cents;
      // 声のゆれは、1人ずつ速さがちがう
      const shake = ac.createOscillator();
      shake.frequency.value = 4.7 + i * 0.5 + n * 0.21;
      const deep = ac.createGain();
      deep.gain.value = 9;
      shake.connect(deep).connect(o.detune);
      const g = ac.createGain();
      g.gain.value = 0.33;
      o.connect(g);
      for (const { b } of bands) g.connect(b);
      o.start();
      shake.start();
      return o;
    });
    return { ...p, level, bands, oscs, loud: 0 };
  });

  const puff = (t, vol, freq, dur) => {
    const src = ac.createBufferSource();
    src.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.9;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, 0, dur + 0.05);
  };
  const tone = (t, midi, vol, dur, type = 'triangle') => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = hz(midi);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  };

  return {
    /** 声部 n が midi を歌う。kana があれば言いなおし、なければ音だけ移る。loud は 0〜1 */
    sing(n, midi, kana, loud) {
      const p = parts[n];
      const t = ac.currentTime;
      const vowel = kana ? vowelOf(kana) : null;
      for (const o of p.oscs) o.frequency.setTargetAtTime(hz(midi), t, 0.012);
      const g = p.level.gain;
      const to = p.gain * loud;
      g.cancelScheduledValues(t);
      if (kana && p.loud > 0.01 && loud > 0) {
        const kind = kindOf(kana);
        g.setTargetAtTime(to * (kind ? 0.12 : 0.5), t, 0.008);
        g.setTargetAtTime(to, t + (kind ? 0.055 : 0.03), 0.028);
        if (kind === 's') puff(t, 0.1 * loud, 5200, 0.09);
        if (kind === 'k') puff(t, 0.13 * loud, 2100, 0.04);
      } else g.setTargetAtTime(to, t, loud ? 0.03 : 0.09);
      p.loud = loud;
      if (vowel) {
        MOUTH[vowel].forEach(([f, v], i) => {
          const freq = f * p.size;
          p.bands[i].b.frequency.setTargetAtTime(Math.max(freq, i ? 0 : hz(midi) * 0.98), t, 0.02);
          p.bands[i].b.Q.setTargetAtTime(Math.max(3.5, freq / 130), t, 0.02);
          p.bands[i].v.gain.setTargetAtTime(v * EVEN[vowel][n] * (i ? 1.5 : 1), t, 0.02);
        });
      }
    },
    loud(n, loud) {
      parts[n].loud = loud;
      parts[n].level.gain.setTargetAtTime(parts[n].gain * loud, ac.currentTime, 0.12);
    },
    hush() { for (const p of parts) { p.loud = 0; p.level.gain.cancelScheduledValues(ac.currentTime); p.level.gain.setTargetAtTime(0, ac.currentTime, 0.05); } },
    /** ピアノの伴奏。1拍に1回 */
    piano(midis, vol) { midis.forEach((m, i) => { tone(ac.currentTime, m, vol * (i ? 0.1 : 0.17), 0.9); tone(ac.currentTime, m + 12, vol * 0.03, 0.35, 'sine'); }); },
    breath() { puff(ac.currentTime, 0.16, 1500, 0.4); },
    /** 起きた・もどった */
    ah() { tone(ac.currentTime, 84, 0.1, 0.14, 'sine'); tone(ac.currentTime + 0.07, 91, 0.1, 0.2, 'sine'); },
    me() { tone(ac.currentTime, 55, 0.12, 0.12, 'square'); },
    blow() { puff(ac.currentTime, 0.3, 700, 0.5); },
    yawn() { const t = ac.currentTime; const o = ac.createOscillator(); const g = ac.createGain(); o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(190, t + 0.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.7); },
    /** 拍手。強さ 0〜1 */
    clap(k) { const t = ac.currentTime; for (let i = 0; i < 40 + k * 260; i++) puff(t + 0.15 + Math.random() ** 0.8 * (1.2 + k * 2), 0.35 + Math.random() * 0.5, 900 + Math.random() * 1500, 0.035); },
  };
}
