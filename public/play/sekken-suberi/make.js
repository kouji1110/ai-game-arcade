/*
 * 「今日の銭湯」の間取りを、番号から作る。同じ番号なら、どの端末でも同じ銭湯になる。
 * どの番号を使うかは daily.js（scripts/sekken-best.mjs が、石けん1個でも全員すべらせられると確かめたものだけ）。
 */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function make(seed) {
  const r = rng(seed * 7919 + 13);
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const taken = [[150, 424, 60]];
  const free = (x, y, q) => taken.every(([a, b, c]) => (a - x) * (a - x) + (b - y) * (b - y) > (c + q) * (c + q));
  const spot = (q, y0 = 92, y1 = 346) => {
    for (let i = 0; i < 90; i++) {
      const x = int(24 + Math.max(0, q - 13), 276 - Math.max(0, q - 13));
      const y = int(y0, y1);
      if (free(x, y, q)) {
        taken.push([x, y, q]);
        return [x, y];
      }
    }
    return null;
  };
  const bath = { name: '', line: '', start: [150, 424], tubs: [[0, 0, 300, 64]], people: [] };
  const has = (p) => r() < p;
  if (has(0.42)) bath.piles = [spot(24, 150, 320), has(0.35) ? spot(24, 150, 330) : null].filter(Boolean).map(([x, y]) => [x, y, int(5, 8)]);
  if (has(0.34)) bath.awa = [spot(26, 140, 300)].filter(Boolean).map(([x, y]) => [x, y, int(32, 42)]);
  if (has(0.26)) bath.posts = [spot(20, 130, 320)].filter(Boolean).map(([x, y]) => [x, y, 13]);
  if (has(0.22)) bath.mats = [spot(24, 130, 300)].filter(Boolean).map(([x, y]) => [x - 26, y - 26, 52, 52]);
  if (has(0.3)) bath.kame = [spot(18, 150, 330), spot(18, 120, 320), spot(18, 110, 300)].filter(Boolean);
  if (has(0.4)) {
    const at = spot(27, 130, 310);
    if (at) bath.people.push({ kind: 'sumo', at, look: 10 });
  }
  const lanes = [];
  const lane = () => {
    for (let i = 0; i < 30; i++) {
      const y = int(100, 340);
      if (lanes.every((q) => Math.abs(q - y) > 34)) {
        lanes.push(y);
        return y;
      }
    }
    return 100;
  };
  const kids = int(0, 2);
  for (let i = 0; i < kids; i++) {
    const y = lane();
    const y1 = has(0.4) ? Math.max(96, Math.min(345, y + int(-70, 70))) : y;
    const route = [[34, y], [266, y1]];
    if (i % 2) route.reverse();
    bath.people.push({ kind: 'kodomo', route, speed: int(68, 96), look: 8 + (i % 2) });
  }
  if (has(0.36)) {
    const y = lane();
    bath.people.push({ kind: 'oke', route: [[36, y], [264, y]], speed: int(26, 42), look: 11 });
  }
  if (has(0.5)) {
    const y = lane();
    bath.people.push({ kind: 'otona', route: [[264, y], [36, y]], speed: int(26, 40), look: int(0, 1) });
  }
  const looks = [0, 1, 3, 4, 6, 7, 12, 13];
  const size = int(9, 15);
  let i = int(0, 7);
  while (bath.people.length < size) {
    const at = spot(17);
    if (!at) break;
    if (has(0.24)) bath.people.push({ kind: 'toshiyori', at, look: has(0.5) ? 2 : 5 });
    else bath.people.push({ kind: 'otona', at, look: looks[i++ % looks.length] });
  }
  return bath;
}

/** 日本の日付（YYYY-MM-DD）から、何番めの銭湯か。はじまりは 2026-12-24。 */
export function dailyNo(ymd, size) {
  const n = Math.round((Date.parse(`${ymd}T00:00:00Z`) - Date.parse('2026-12-24T00:00:00Z')) / 86400e3);
  return ((n % size) + size) % size;
}
