/* 麻雀のきまり。牌は 0〜33（萬子9・筒子9・索子9・東南西北白發中）、手牌は34この数の並び。鳴きと赤牌はない。 */
export const MAN = 0, PIN = 9, SOU = 18, EAST = 27, HAKU = 31, HATSU = 32, CHUN = 33;
export const suitOf = (t) => (t < 9 ? 0 : t < 18 ? 1 : t < 27 ? 2 : 3);
export const isYao = (t) => t >= 27 || t % 9 === 0 || t % 9 === 8;
const KAN = '一二三四五六七八九', JI = '東南西北白發中';
export const nameOf = (t) => (t >= 27 ? JI[t - 27] : KAN[t % 9] + '萬筒索'[suitOf(t)]);
/** 表示牌の次がドラ */
export const doraOf = (i) => (i < 27 ? (i % 9 === 8 ? i - 8 : i + 1) : i < 31 ? 27 + ((i - 26) % 4) : 31 + ((i - 30) % 3));
/** 「234m55p」→ 牌の並び */
export function read(text) {
  const out = [];
  let hold = [];
  for (const ch of text.replace(/\s/g, '')) {
    if (/\d/.test(ch)) hold.push(Number(ch));
    else { for (const d of hold) out.push('mpsz'.indexOf(ch) * 9 + d - 1); hold = []; }
  }
  return out;
}
export const write = (tiles) => ['m', 'p', 's', 'z'].map((s, i) => { const d = tiles.filter((t) => suitOf(t) === i).map((t) => (t % 9) + 1).join(''); return d && d + s; }).join('');
export const count = (tiles) => { const c = new Array(34).fill(0); for (const t of tiles) c[t]++; return c; };
export const spread = (c) => c.flatMap((n, t) => new Array(n).fill(t));

/* ---- あと何枚で上がりか ---- */
const memo = [new Map(), new Map()];
/** 1つの色で、面子 k こ（と頭）を作るのに足りない枚数。[頭なし0〜4, 頭あり0〜4] */
function need(c, from, honor) {
  let key = 0;
  const len = honor ? 7 : 9;
  for (let i = 0; i < len; i++) key = key * 5 + c[from + i];
  const m = memo[honor ? 1 : 0], had = m.get(key);
  if (had) return had;
  // 状態: 2つ前と1つ前から始まる順子の数, 面子の数, 頭
  let now = new Map([[0, 0]]);
  for (let i = 0; i < len; i++) {
    const next = new Map();
    for (const [s, cost] of now) {
      const a = s % 5, b = Math.floor(s / 5) % 5, k = Math.floor(s / 25) % 5, p = Math.floor(s / 125);
      for (let run = 0; run <= (honor || i > 6 ? 0 : 4 - k); run++) for (let tri = 0; tri <= (k + run < 4 ? 1 : 0); tri++) for (let pair = 0; pair <= 1 - p; pair++) {
        const want = a + b + run + tri * 3 + pair * 2;
        if (want > 4) continue;
        const to = b + run * 5 + (k + run + tri) * 25 + (p + pair) * 125, sum = cost + Math.max(0, want - c[from + i]);
        if (!(next.get(to) <= sum)) next.set(to, sum);
      }
    }
    now = next;
  }
  const out = new Array(10).fill(99);
  for (const [s, cost] of now) if (s % 25 === 0) { const at = (Math.floor(s / 25) % 5) + Math.floor(s / 125) * 5; out[at] = Math.min(out[at], cost); }
  m.set(key, out);
  return out;
}
function join(x, y) {
  const out = new Array(10).fill(99);
  for (let k = 0; k < 5; k++) for (let j = 0; j + k < 5; j++) {
    const at = j + k;
    out[at] = Math.min(out[at], x[j] + y[k]);
    out[at + 5] = Math.min(out[at + 5], x[j + 5] + y[k], x[j] + y[k + 5]);
  }
  return out;
}
/** 0 = 聴牌、-1 = 上がり */
export function shanten(c) {
  const four = join(join(need(c, 0), need(c, 9)), join(need(c, 18), need(c, 27, true)))[9] - 1;
  let pairs = 0, kinds = 0, yao = 0, head = 0;
  for (let t = 0; t < 34; t++) {
    if (!c[t]) continue;
    kinds++;
    if (c[t] > 1) pairs++;
    if (isYao(t)) { yao++; if (c[t] > 1) head = 1; }
  }
  return Math.min(four, 6 - pairs + Math.max(0, 7 - kinds), 13 - yao - head);
}
/** 13枚の手が、引くと進む牌 */
export function accepts(c, now = shanten(c)) {
  const out = [];
  for (let t = 0; t < 34; t++) {
    if (c[t] > 3) continue;
    c[t]++;
    if (shanten(c) < now) out.push(t);
    c[t]--;
  }
  return out;
}

/* ---- 点 ---- */
function splits(c) {
  const out = [];
  const go = (at, sets, pair) => {
    while (at < 34 && !c[at]) at++;
    if (at === 34) { if (sets.length === 4 && pair >= 0) out.push({ sets: [...sets], pair }); return; }
    if (c[at] >= 3) { c[at] -= 3; go(at, [...sets, { t: at, run: false }], pair); c[at] += 3; }
    if (c[at] >= 2 && pair < 0) { c[at] -= 2; go(at, sets, at); c[at] += 2; }
    if (at < 27 && at % 9 < 7 && c[at + 1] && c[at + 2]) { c[at]--; c[at + 1]--; c[at + 2]--; go(at, [...sets, { t: at, run: true }], pair); c[at]++; c[at + 1]++; c[at + 2]++; }
  };
  go(0, [], -1);
  return out;
}
/** 子の基本点 → 満貫など */
function base(han, fu) {
  if (han >= 13) return 8000;
  if (han >= 11) return 6000;
  if (han >= 8) return 4000;
  if (han >= 6) return 3000;
  return Math.min(2000, fu * 2 ** (2 + han));
}
const up = (n) => Math.ceil(n / 100) * 100;
/**
 * 上がった14枚の点。how: { win, tsumo, riichi, ippatsu, last, seat(0=東), round(0=東), dora:[牌], ura:[牌] }。
 * 役がなければ null。pay: ロンなら { ron }、ツモなら { dealer, other }（親の上がりは other だけ）。
 */
export function score(c, how) {
  const kinds = c.filter(Boolean).length, all = [];
  const both = [];
  if (how.riichi) both.push(['リーチ', 1]);
  if (how.riichi && how.ippatsu) both.push(['一発', 1]);
  if (how.tsumo) both.push(['ツモ', 1]);
  if (how.last) both.push([how.tsumo ? 'ハイテイ' : 'ホウテイ', 1]);
  const suits = [0, 1, 2].filter((s) => c.slice(s * 9, s * 9 + 9).some(Boolean)), honors = c.slice(27).some(Boolean);
  if (c.every((n, t) => !n || !isYao(t))) both.push(['タンヤオ', 1]);
  if (suits.length === 1) both.push(honors ? ['ホンイツ', 3] : ['チンイツ', 6]);
  const yaku13 = (name) => all.push({ list: [[name, 13]], fu: 0 });
  if (kinds === 13 && c.every((n, t) => !n || isYao(t))) yaku13('国士無双');
  if (!suits.length) yaku13('字一色');
  if (kinds === 7 && c.every((n) => !n || n === 2)) {
    const l = [...both, ['チートイツ', 2]];
    if (c.every((n, t) => !n || isYao(t))) l.push(['ホンロウトウ', 2]);
    all.push({ list: l, fu: 25 });
  }
  const winds = [27 + how.seat, 27 + how.round];
  for (const { sets, pair } of splits([...c])) {
    const runs = sets.filter((s) => s.run), tris = sets.filter((s) => !s.run);
    // 最後の牌が、どこに入ったか
    const spots = [];
    if (pair === how.win) spots.push({ fu: 2, tri: -1 });
    for (const s of sets) {
      if (s.run && how.win >= s.t && how.win <= s.t + 2) {
        const at = how.win - s.t, open = (at === 0 && s.t % 9 !== 6) || (at === 2 && s.t % 9 !== 0);
        spots.push({ fu: open ? 0 : 2, tri: -1, open });
      }
      if (!s.run && s.t === how.win) spots.push({ fu: 0, tri: s.t });
    }
    const pairFu = (pair >= 31 ? 2 : 0) + winds.filter((w) => w === pair).length * 2;
    for (const spot of spots) {
      const l = [...both];
      const pinfu = runs.length === 4 && !pairFu && spot.open;
      if (pinfu) l.push(['ピンフ', 1]);
      const seen = new Map();
      for (const r of runs) seen.set(r.t, (seen.get(r.t) ?? 0) + 1);
      const twice = [...seen.values()].reduce((n, v) => n + Math.floor(v / 2), 0);
      if (twice === 2) l.push(['リャンペーコー', 3]); else if (twice === 1) l.push(['イーペーコー', 1]);
      for (const s of tris) {
        if (s.t >= 31) l.push([JI[s.t - 27], 1]);
        for (const [i, w] of winds.entries()) if (w === s.t) l.push([`${i ? '場風' : '自風'}の${JI[w - 27]}`, 1]);
      }
      const has = (t) => runs.some((r) => r.t === t);
      if ([0, 1, 2, 3, 4, 5, 6].some((k) => has(k) && has(9 + k) && has(18 + k))) l.push(['三色', 2]);
      if ([0, 9, 18].some((k) => has(k) && has(k + 3) && has(k + 6))) l.push(['一気通貫', 2]);
      if ([0, 1, 2, 3, 4, 5, 6, 7, 8].some((k) => [0, 9, 18].every((s) => tris.some((x) => x.t === s + k)))) l.push(['三色同刻', 2]);
      const dark = tris.filter((s) => how.tsumo || s.t !== spot.tri).length;
      if (dark === 4) yaku13('四暗刻'); else if (dark === 3) l.push(['三暗刻', 2]);
      if (tris.length === 4 && dark < 4) l.push(['トイトイ', 2]);
      const dragons = tris.filter((s) => s.t >= 31).length;
      if (dragons === 3) yaku13('大三元'); else if (dragons === 2 && pair >= 31) l.push(['小三元', 2]);
      const edge = isYao(pair) && sets.every((s) => (s.run ? s.t % 9 === 0 || s.t % 9 === 6 : isYao(s.t)));
      if (edge && runs.length) l.push(honors ? ['チャンタ', 2] : ['ジュンチャン', 3]);
      else if (edge) l.push(['ホンロウトウ', 2]);
      let fu = 20 + spot.fu + pairFu + (how.tsumo ? (pinfu ? 0 : 2) : 10);
      for (const s of tris) fu += (isYao(s.t) ? 4 : 2) * (how.tsumo || s.t !== spot.tri ? 2 : 1);
      all.push({ list: l, fu: Math.ceil(fu / 10) * 10 });
    }
  }
  let best = null;
  for (const { list, fu } of all) {
    if (!list.length) continue;
    const yakuman = list[0][1] === 13, dora = (from) => (from ?? []).reduce((n, d) => n + c[d], 0);
    const extra = yakuman ? [] : [['ドラ', dora(how.dora)], ['裏ドラ', how.riichi ? dora(how.ura) : 0]].filter(([, n]) => n);
    const full = [...list, ...extra], han = full.reduce((n, [, h]) => n + h, 0), b = base(han, fu);
    const pay = how.seat === 0 ? (how.tsumo ? { other: up(b * 2) } : { ron: up(b * 6) }) : how.tsumo ? { dealer: up(b * 2), other: up(b) } : { ron: up(b * 4) };
    const total = pay.ron ?? (pay.dealer ?? pay.other) + pay.other * 2;
    if (!best || total > best.total) best = { han, fu, yaku: full, pay, total };
  }
  return best;
}
