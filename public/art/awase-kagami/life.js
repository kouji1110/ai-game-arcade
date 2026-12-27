/* 合わせ鏡の床屋: 1人のお客と床屋の、年ごとのようす。絵は描かない。 */
(function (root) {
  'use strict';
  const NOW = 2026;
  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  function lifeOf(seed) {
    const r = rng(seed), int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = (l) => l[Math.floor(r() * l.length)];
    const woman = r() < 0.36, first = int(3, 6), N = 2 * int(21, 34), ageNow = first + N, open = NOW - N;
    const face = () => ({ jaw: r(), nose: r(), brow: r(), eye: int(0, 2), ear: r(), skin: int(0, 3), mole: r() < 0.25 ? (r() < 0.5 ? -1 : 1) : 0, glass: 0 });
    const me = { woman, face: { ...face(), glass: r() < 0.55 ? int(14, 50) : 99 }, thinAt: r() < 0.7 ? int(33, 50) : 99, grayAt: int(43, 58), buzz: r() < 0.62, wild: pick(['long', 'long', 'punch', 'mohawk']), wildAt: int(18, 22), old: pick(woman ? ['perm', 'short', 'okappa'] : ['side', 'short', 'side']), violetAt: woman && r() < 0.6 ? int(60, 68) : 0 };
    const away = new Set(), awayAt = int(24, 30); for (let i = 0; i < int(1, 3); i++) away.add(awayAt + i);
    const aAge = int(27, 38), aWoman = r() < 0.4, a = { woman: aWoman, face: { ...face(), glass: int(45, 60) }, was: aAge, hair: aWoman ? pick(['okappa', 'short', 'bun']) : pick(['side', 'short', 'back']) };
    // 床屋の子。6歳から待合にいて、24歳で白衣を着て、親が70歳になるころ店をつぐ
    const bBorn = open + int(-3, 4), bWoman = r() < 0.55, b = { woman: bWoman, born: bBorn, face: { ...a.face, eye: face().eye, jaw: r(), glass: 99 }, hair: bWoman ? pick(['bun', 'short', 'okappa']) : pick(['short', 'side']) };
    const hand = Math.min(NOW - 3, open + (int(66, 71) - aAge)), retired = hand + int(9, 14);
    const kidBorn = r() < 0.72 ? open + int(28, 35) - first : 0, kid = { woman: r() < 0.5, face: { ...me.face, eye: face().eye, glass: 99, mole: 0 }, born: kidBorn };
    const catBorn = open + int(6, 30), cat = { born: catBorn, coat: pick(['#e8963e', '#3a3636', '#f3ead9', '#8f8a86']) };
    const re = [open + int(17, 24), open + int(38, 46)], look = [0, 1, 2].map(() => ({ wall: int(0, 5), floor: int(0, 3), cape: int(0, 4) }));
    for (let i = 1; i < 3; i++) if (look[i].wall === look[i - 1].wall) look[i].wall = (look[i].wall + 1) % 6;
    const chair = int(0, 3), tree = { born: open + int(-4, 6), cut: r() < 0.35 ? open + int(30, 44) : 9999 }, tower = open + int(12, 40), first2 = [int(1, 12), r() * 100];

    function hairOf(age) {
      const t = clamp((age - me.thinAt) / 24), g = clamp((age - me.grayAt) / 19);
      let style;
      if (woman) style = age < 13 ? 'okappa' : age < 18 ? 'short' : age < me.wildAt + 9 ? 'long' : age < 58 ? pickBy(age, ['okappa', 'short', 'okappa']) : me.old;
      else style = age < 12 ? 'bowl' : age < 15 ? (me.buzz ? 'buzz' : 'bowl') : age < 18 ? 'short' : age === me.wildAt || age === me.wildAt + 1 ? me.wild : age < 24 ? 'short' : t > 0.82 ? 'buzz' : age < 30 ? 'side' : me.old;
      return { style, thin: woman ? 0 : t, gray: g, violet: me.violetAt && age >= me.violetAt && age < me.violetAt + 4 };
    }
    const pickBy = (age, l) => l[Math.floor(age / 7) % l.length];

    /** k: 鏡の何枚め（0 がいま）。1枚で1年 */
    function at(k) {
      const year = NOW - k, age = ageNow - k, q = rng(seed * 131 + year), here = !away.has(age), era = year < re[0] ? 0 : year < re[1] ? 1 : 2;
      const aNow = aAge + (year - open), bNow = year - b.born, mine = year >= hand;
      const barber = mine ? { ...b, age: bNow } : { ...a, age: aNow };
      const sofa = [];
      if (mine && year < retired) sofa.push({ ...a, age: aNow, does: 'news' });
      if (!mine && bNow >= 4 && bNow < 19) sofa.push({ ...b, age: bNow, does: bNow < 7 ? 'sit' : 'book' });
      const c = kidBorn ? year - kidBorn : -1;
      if (here && c >= 2 && c < 13) sofa.push({ ...kid, age: c, does: c < 6 ? 'sit' : 'game', hair: kid.woman ? 'okappa' : 'bowl' });
      if (!here && !mine) sofa.unshift({ ...a, age: aNow, does: 'news' });
      if (!here && mine && sofa.length === 0) sofa.push({ ...b, age: bNow, does: 'news' });
      const cat1 = year >= cat.born && year < cat.born + 17 ? { coat: cat.coat, big: clamp((year - cat.born + 2) / 4, 0.55) } : null;
      const helper = !mine && bNow >= 23 ? { ...b, age: bNow } : null;
      return {
        k, year, age, here, back: k % 2 === 1, era, ...look[era], chair, month: k === N ? 4 : 1 + Math.floor(q() * 12),
        me: { woman, face: me.face, age, ...hairOf(age), mood: k === N ? 'cry' : age < 9 ? pickQ(q, ['pout', 'calm']) : q() < 0.2 ? 'sleep' : q() < 0.3 ? 'smile' : 'calm' },
        barber: here ? barber : null, sofa: sofa.slice(0, 2), cat: cat1, helper,
        tree: year >= tree.born && year < tree.cut ? clamp((year - tree.born) / 34, 0.08) : 0, stump: year >= tree.cut, tower: year >= tower,
        last: k === N, opening: k === N, tv: year < 1964 ? 0 : year < 2009 ? 1 : 2, q: q(),
      };
    }
    const pickQ = (q, l) => l[Math.floor(q() * l.length)];
    return { seed, N, open, ageNow, first, hand, retired, away, at };
  }
  root.TOKOYA = { NOW, rng, lifeOf };
})(globalThis);
