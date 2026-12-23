/** A creature with only what a name looks at (public/play/ichiman-nen/names.js). */
export function cleanSpecies(i: number, rnd: () => number) {
  const line = { pts: [[0, 0], [0, 90]] };
  const ring = { pts: Array.from({ length: 13 }, (_, k) => [40 * Math.cos((k / 12) * 6.283185), 40 * Math.sin((k / 12) * 6.283185)]) };
  ring.pts[12] = ring.pts[0]!;
  const homes = ['umi', 'hara', 'mori', 'ana', 'iwa', 'tani'];
  return {
    home: homes[i % 6], tone: { h: rnd() * 360, s: rnd(), l: rnd() }, fang: rnd(), h: 40 + rnd() * 400, w: 40 + rnd() * 400, mass: rnd() * 12, v: rnd() * 2, loft: rnd(),
    strokes: [...Array.from({ length: Math.floor(rnd() * 5) }, () => ring), ...Array.from({ length: 1 + Math.floor(rnd() * 9) }, () => line)],
  };
}
