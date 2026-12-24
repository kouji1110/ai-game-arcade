/** The night a crystal fell through: temperature and dampness at every height, and what the sum is told there. No screen in it. */
(() => {
  'use strict';
  const random = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (v) => v * v * (3 - 2 * v);
  const round6 = (v) => Math.round(v * 1e6) / 1e6;
  const LAPSE = 6.5; // degrees colder for every kilometre up
  const SLICES = 64;

  /**
   * Sorts of night. top: how cold it is where the crystal is born. ground: at the ground. wet: dampness from the cloud
   * (0 dry … 1 as wet as cloud) as [part of the fall, value]. They only choose the sky; the crystal is left to the sum.
   */
  const NIGHTS = [
    { name: 'fern', top: [-16, -14.5], ground: [-12, -9], wet: [[0, 0.95], [1, 1]] },
    { name: 'star', top: [-17, -15], ground: [-10, -7], wet: [[0, 0.8], [0.35, 0.86], [1, 0.82]] },
    { name: 'lace', top: [-19, -17], ground: [-9, -6], wet: [[0, 0.62], [0.25, 0.9], [0.55, 0.7], [1, 0.95]] },
    { name: 'plate-arms', top: [-20, -18], ground: [-12, -10], wet: [[0, 0.42], [0.42, 0.45], [0.54, 0.92], [1, 0.95]] },
    { name: 'arms-plates', top: [-17, -15], ground: [-7, -4], wet: [[0, 0.95], [0.52, 0.92], [0.66, 0.62], [1, 0.58]] },
    { name: 'sectors', top: [-21, -18], ground: [-8, -5], wet: [[0, 0.55], [0.4, 0.68], [1, 0.6]] },
    { name: 'plate', top: [-13, -10], ground: [-3, -0.5], wet: [[0, 0.42], [0.5, 0.5], [1, 0.4]] },
    { name: 'rings', top: [-18, -16], ground: [-7, -4], wet: [[0, 0.35], [0.16, 0.85], [0.3, 0.38], [0.46, 0.95], [0.64, 0.4], [0.8, 0.9], [1, 0.45]] },
    { name: 'broad', top: [-19, -16], ground: [-11, -8], wet: [[0, 0.85], [0.3, 0.45], [0.55, 0.6], [0.7, 0.9], [1, 0.72]] },
  ];
  const TONES = [
    { name: 'slate', top: [34, 46, 62], low: [78, 94, 112] },
    { name: 'plum', top: [46, 38, 54], low: [104, 88, 104] },
    { name: 'bottle', top: [22, 46, 44], low: [66, 98, 90] },
    { name: 'dawn', top: [62, 58, 66], low: [140, 118, 108] },
    { name: 'ink', top: [20, 28, 50], low: [58, 72, 104] },
    { name: 'moss', top: [40, 44, 36], low: [96, 102, 84] },
  ];

  function make(seed) {
    const r = random(seed * 6151 + 977);
    for (let i = 0; i < 4; i++) r();
    const night = NIGHTS[Math.floor(r() * NIGHTS.length)];
    const between = ([a, b]) => a + r() * (b - a);
    const cold = between(night.top), ground = between(night.ground);
    // a warm layer lies over the ground on some nights
    const warm = r() < 0.34 ? { at: 300 + r() * 500, by: 1.2 + r() * 2.2, wide: 180 + r() * 220 } : null;
    const bump = (h) => (warm ? warm.by * Math.exp(-(((h - warm.at) / warm.wide) ** 2)) : 0);
    // part of the way down the air often keeps one temperature for a while: the fall is longer for it
    const fall = ((ground - cold) * 1000) / LAPSE;
    const calm = { from: fall * (0.15 + r() * 0.6), deep: 150 + r() * r() * 2100 };
    const top = Math.round((fall + calm.deep) / 10) * 10;
    const speed = Math.round((0.32 + r() * 0.24) * 100) / 100; // metres a second
    const seconds = top / speed, minutes = seconds / 60;
    // thinner and thicker cloud on the way down: the rings in the crystal come from here
    const waves = Array.from({ length: 3 }, () => [4 + r() * 11, r() * 6.283, 0.025 + r() * 0.055]);
    const jitter = night.wet.map(() => (r() - 0.5) * 0.14);
    const temp = (h) => ground - (LAPSE * (h - clamp(h - calm.from, 0, calm.deep))) / 1000 + bump(h);
    // small patches of thicker and thinner vapour: the crystal takes a ring from each
    const patch = [[23 + r() * 14, r() * 6.283], [47 + r() * 30, r() * 6.283]];
    const flutter = (f) => Math.sin(f * patch[0][0] + patch[0][1]) * 0.65 + Math.sin(f * patch[1][0] + patch[1][1]) * 0.35;
    function wet(h) {
      const f = clamp(1 - h / top), w = night.wet;
      let i = 0; while (i < w.length - 2 && f > w[i + 1][0]) i++;
      const [a, va] = w[i], [b, vb] = w[i + 1], u = smooth(clamp((f - a) / (b - a)));
      let v = va + jitter[i] + (vb + jitter[i + 1] - va - jitter[i]) * u;
      for (const [n, at, by] of waves) v += Math.sin(f * n + at) * by;
      return clamp(v + flutter(f) * 0.035, 0.15, 1);
    }
    const tone = TONES[Math.floor(r() * TONES.length)];
    const month = r() < 0.4 ? 12 : r() < 0.6 ? 1 : 2;
    const sky = { seed, flutter, night: night.name, ground, top, speed, minutes, warm, temp, wet, tone, month };

    /** The fall cut into equal times, the first at the top: what the sum is given in each. */
    sky.slices = Array.from({ length: SLICES }, (_, k) => {
      const h = top * (1 - (k + 0.5) / SLICES), t = temp(h), w = wet(h);
      return { h, t, w, ...rule(t, w) };
    });
    return sky;
  }

  /**
   * Nakaya's finding, roughly: branches grow near minus fifteen in damp air, plates elsewhere or in drier air.
   * branch 0…1 → gamma (vapour that sticks where ice already is) falls, beta (vapour in the air) follows the dampness.
   * gain: how much farther the edge gets in the same time.
   */
  function rule(t, w) {
    const near = Math.exp(-(((t + 14.6) / 5) ** 2)), damp = smooth(clamp((w - 0.42) / 0.46));
    const branch = near * damp;
    const g = Math.exp(Math.log(0.06) + (Math.log(0.00012) - Math.log(0.06)) * branch ** 0.6);
    const b = 0.32 + 0.17 * w;
    const gain = 0.18 + 1.25 * branch + 0.45 * w * clamp((-t - 3) / 8);
    return { a: 1, b: round6(b), g: round6(g), branch, gain };
  }

  /** What is growing at this temperature and dampness, in plain words. */
  function grows(t, w) {
    const { branch } = rule(t, w);
    if (branch > 0.55) return '枝がのびる';
    if (branch > 0.26) return '扇の形にひろがる';
    if (t > -10 && t < -3.5 && w > 0.55) return '本物なら針か柱の温度';
    return '板がひろがる';
  }

  (typeof window !== 'undefined' ? window : globalThis).SKY = { make, rule, grows, random, NIGHTS, SLICES, LAPSE };
})();
