/*
 * 「おやすみ団地」の計算。画面のことは何も知らない。
 * あくびは、うつる。うつるのは、そのとき「ねむそう」にしている、となり（上下左右）の人だけ。
 * ねむけは波になって団地を通りすぎ、1時間ごとに、同じ波がまた来る。屋上の時計の長い針が、その目もりになる。
 * だからどの夜にも、1回のあくびで団地がまるごとねむる「窓と時刻」が、かならずある（つくるときに、そう決めている）。
 * 起きている人の窓や、ねた人の窓をたたくと、目がさめる。その人は、つぎの波が来ても、ねむくならない。
 * だから、かたっぱしから押す人には朝が来て、見て待つ人だけが寝かせられる。
 */
export const DT = 1 / 30;
export const HOUR = 8; // 団地の1時間は、8秒
export const HOURS = 9; // 夜9時から、朝6時まで
export const DAWN = HOUR * HOURS;
export const PASS = 0.6; // あくびをはじめてから、となりに届くまで
export const LINGER = 0.45; // 届いてから、消えるまで。このあいだにねむくなれば、うつる
export const YAWN = 1.15; // あくびの長さ。終わると、明かりが消える
const KIDS_DOZE = 0.4; // こども向けは、そのぶん長くねむい
const LATE = 0.18; // だいだいが消えたすぐあとに押した指は、まだ間に合う
const NAP = HOUR; // 赤ちゃんは、寝て1時間で泣く
const CRY = 1.4;

/** doze: 1時間のうち、ねむそうにしている秒 */
export const PEOPLE = {
  kodomo: { name: 'こども', why: 'まだ、あそぶ', doze: 2 },
  jii: { name: 'おじいさん', why: 'すもうのビデオ', doze: 3 },
  baa: { name: 'おばあさん', why: 'あとすこしだけ、あむ', doze: 2.6 },
  juken: { name: 'テスト前の人', why: 'あと、1問', doze: 1.3 },
  haha: { name: 'お母さん', why: 'あしたの、おべんとう', doze: 1.8 },
  neko: { name: 'ねこ', why: 'いつでも、ねむい', doze: HOUR },
  baby: { name: '赤ちゃん', why: 'ねて1時間で、泣く。となりも起きる', doze: 2.2 },
  denwa: { name: '長電話のふたり', why: '電話ごしにも、うつる', doze: 2 },
  yakin: { name: '夜にはたらく人', why: '帰ってくるまで、部屋はからっぽ', doze: 3 },
  eiga: { name: 'こわいテレビの人', why: '1回めは、がまんする。2回めで、うつる', doze: 3 },
};
const USUAL = ['kodomo', 'jii', 'baa', 'juken', 'haha'];

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mod = (v, m) => ((v % m) + m) % m;
export function beside(i, cols, rows) {
  const c = i % cols;
  const out = [];
  if (c > 0) out.push(i - 1);
  if (c < cols - 1) out.push(i + 1);
  if (i >= cols) out.push(i - cols);
  if (i < cols * (rows - 1)) out.push(i + cols);
  return out;
}
/**
 * 1つの夜の、部屋の割りふり。まず「この窓から、この時刻に」と答えを決めて、あくびが届く時にちょうどねむくなるように、
 * 1人ずつの調子を決めていく。tight: ねむそうな時間の短さ（1がふつう、小さいほどむずかしい）
 */
function settle({ cols, rows, cast = {}, tight = 1 }, r) {
  const n = cols * rows;
  const list = Object.entries(cast).flatMap(([k, m]) => Array(m).fill(k));
  while (list.length < n) list.push(USUAL[Math.floor(r() * USUAL.length)]);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const out = list.map((who, i) => ({ i, who, doze: who === 'neko' ? HOUR : PEOPLE[who].doze * tight * (0.92 + r() * 0.16), from: 0, home: who === 'yakin' ? HOUR * (1 + r() * 0.8) : 0, link: -1, look: Math.floor(r() * 1000) }));
  const phones = out.filter((q) => q.who === 'denwa');
  for (let k = 0; k + 1 < phones.length; k += 2) {
    phones[k].link = phones[k + 1].i;
    phones[k + 1].link = phones[k].i;
    // 電話のふたりは、はなれた部屋に
    const [a, b] = [phones[k].i, phones[k + 1].i];
    if (Math.abs((a % cols) - (b % cols)) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) < 3) return null;
  }
  const seeds = out.filter((q) => USUAL.includes(q.who));
  const start = seeds[Math.floor(r() * seeds.length)].i;
  const at = 2.4 + r() * (HOUR - 3); // 毎時、この秒に
  // あくびの波を先に走らせて、届く時を決める
  const when = new Array(n).fill(-1);
  const first = new Array(n).fill(-1);
  const queue = [{ i: start, t: at }];
  while (queue.length) {
    queue.sort((a, b) => a.t - b.t);
    const e = queue.shift();
    if (when[e.i] >= 0) continue;
    const q = out[e.i];
    if (q.who === 'eiga' && first[e.i] < 0) {
      first[e.i] = e.t;
      continue;
    }
    when[e.i] = e.t;
    // ねむくなりはじめる時。届いたとき、もうねむいか、届いてすぐねむくなるか
    const late = e.i !== start && q.who !== 'eiga' && r() < 0.3;
    if (late) when[e.i] += LINGER * (0.15 + r() * 0.6);
    const early = first[e.i] >= 0 ? first[e.i] : e.t;
    const spare = q.doze - (e.t - early) - 0.24;
    if (spare < 0) return null;
    q.from = mod(late ? when[e.i] : early - 0.12 - spare * (0.1 + r() * 0.75), HOUR);
    for (const j of [...beside(e.i, cols, rows), ...(q.link >= 0 ? [q.link] : [])]) if (when[j] < 0) queue.push({ i: j, t: when[e.i] + PASS });
  }
  if (when.some((w) => w < 0)) return null;
  return { rooms: out, start, at };
}
export function rooms(night) {
  for (let k = 0; ; k++) {
    const made = settle(night, rng(night.seed + k * 7919));
    if (!made) continue;
    const c = chain(made.rooms, night.cols, night.rows, made.start, made.at + HOUR * (night.cast?.yakin ? 2 : 1));
    if (c && c.n === made.rooms.length) return made;
  }
}
/** ねむくなりはじめてからの秒 */
const phase = (q, t) => mod(t - q.from, HOUR);
export const drowsy = (q, t) => t >= q.home && (q.who === 'neko' || phase(q, t) < q.doze);
/** t から先で、はじめてねむくなる時。 */
export function nextDrowsy(q, t) {
  const from = Math.max(t, q.home);
  return drowsy(q, from) ? from : from + HOUR - phase(q, from);
}

/**
 * まだだれもねていない団地で、時刻 t に部屋 i が最初のあくびをしたら、だれがいつあくびをするか。
 * 1人ずつの調子が決まっているので、早送りせずに分かる。
 */
export function chain(list, cols, rows, i, t) {
  if (!drowsy(list[i], t)) return null;
  const at = new Array(list.length).fill(Infinity);
  const by = new Array(list.length).fill(-1);
  const held = new Array(list.length).fill(false); // 映画の人が、1回がまんした
  held[i] = true;
  const queue = [{ t, i, by: -1 }];
  let n = 0;
  while (queue.length) {
    let m = 0;
    for (let q = 1; q < queue.length; q++) if (queue[q].t < queue[m].t) m = q;
    const e = queue.splice(m, 1)[0];
    const q = list[e.i];
    if (at[e.i] < Infinity) continue;
    if (q.who === 'eiga' && !held[e.i]) {
      held[e.i] = true;
      continue;
    }
    at[e.i] = e.t;
    by[e.i] = e.by;
    n++;
    for (const j of q.link >= 0 ? [...beside(e.i, cols, rows), q.link] : beside(e.i, cols, rows)) {
      if (at[j] < Infinity) continue;
      const w = nextDrowsy(list[j], e.t + PASS);
      if (w <= e.t + PASS + LINGER) queue.push({ t: w, i: j, by: e.i });
    }
  }
  return { n, at, by };
}

/** 縦と横を入れかえた、同じ団地（横長の画面のため）。となりどうしは変わらないので、夜の進み方も同じ。 */
function turned({ rooms: list, start, at }, { cols, rows }) {
  const to = (i) => (i % cols) * rows + Math.floor(i / cols);
  const out = [];
  for (const q of list) out[to(q.i)] = { ...q, i: to(q.i), link: q.link < 0 ? -1 : to(q.link) };
  return { rooms: out, start: to(start), at };
}

/* ---- 遊び ---- */
/** kids: だれでも、いつでもうつる。夜明けも来ない */
export function open(night, { kids = false, turn = false } = {}) {
  const made = turn ? turned(rooms(night), night) : rooms(night);
  const { rooms: list, start, at } = made;
  if (kids) {
    // 波をばらして、何回か押せるようにする
    const r = rng(night.seed + 31);
    for (const q of list) q.from = r() * HOUR;
  }
  return {
    night,
    start, // ひとあくびの答え: この窓から
    at, // 毎時、この秒に
    kids,
    cols: turn ? night.rows : night.cols,
    rows: turn ? night.cols : night.rows,
    t: 0,
    rooms: list.map((q) => ({ ...q, state: q.home > 0 && !kids ? 'away' : 'up', t0: 0, held: false, slept: -1, cry: false, alert: -1 })),
    puffs: [], // 部屋から部屋へ、うつりに行くあくび { i, by, at, end, root }
    yawns: [], // 押した記録 { t, i, n, last }
    knocks: 0, // 起きている人や、ねた人を、たたいて起こした回数
    order: [], // 眠った順 { i, by, t, root }
    events: [],
    over: false,
    won: false,
  };
}
/** はじめての人のための、3部屋だけの夜。端から順にねむくなる。早く押すと、となりはまだ起きている。 */
export function first() {
  const who = ['jii', 'kodomo', 'baa'];
  const from = [1, 3.4, 4.4];
  const doze = [5.7, 3.5, 3.1];
  const g = open({ cols: 3, rows: 1, seed: 1 });
  g.rooms = g.rooms.map((q, i) => ({ ...q, who: who[i], from: from[i], doze: doze[i], home: 0, link: -1, state: 'up', look: [40, 77, 12][i] }));
  return Object.assign(g, { tiny: true, tries: 0, rest: 0, start: 0, at: 4 });
}
export const isDozy = (g, i) => {
  const q = g.rooms[i];
  if (q.state !== 'up' || g.t < q.alert) return false;
  return g.kids ? kidsDozy(q, g.t) : drowsy(q, g.t);
};
/** こども向けは、ねむそうな時間が長い。 */
const kidsDozy = (q, t) => q.who === 'neko' || phase(q, t) < q.doze + KIDS_DOZE;
/** いまの、ねむさ。dozy: ねむそう（left: はっとするまでの残り 1〜0）、でなければ near: ねむくなるまでの進みぐあい 0〜1 */
export function drowse(g, i) {
  const q = g.rooms[i];
  if (q.who === 'neko') return { dozy: true, left: 1, near: 1 };
  if (g.t < q.alert) return { dozy: false, left: 0, near: 0, alert: true };
  const p = phase(q, g.t);
  const doze = g.kids ? q.doze + KIDS_DOZE : q.doze;
  return p < doze ? { dozy: true, left: 1 - p / doze, near: 1 } : { dozy: false, left: 0, near: (p - doze) / (HOUR - doze) };
}
function yawn(g, i, by, root) {
  const q = g.rooms[i];
  q.state = 'yawn';
  q.t0 = g.t;
  q.by = by;
  root.n++;
  root.last = g.t;
  q.root = root;
  g.order.push({ i, by, t: g.t, root: root.k });
  g.events.push({ k: 'yawn', i, by, n: root.n });
  const to = beside(i, g.cols, g.rows);
  if (q.link >= 0) to.push(q.link);
  for (const j of to) {
    const s = g.rooms[j].state;
    if (s === 'up' || s === 'away') g.puffs.push({ i: j, by: i, from: g.t, at: g.t + PASS, end: g.t + PASS + (g.kids ? 0.5 : LINGER), root, phone: j === q.link });
  }
}
/** 目がさめた。つぎの波が通りすぎるまで、ねむくならない。 */
function startle(g, q) {
  q.alert = g.t + HOUR - phase(q, g.t) + q.doze;
  g.knocks++;
}
/** 窓を押す。ねむそうな人だけが、あくびをはじめる。ほかの人は、たたかれて目がさめる。 */
export function press(g, i) {
  const q = g.rooms[i];
  if (g.over || !q) return null;
  const late = q.state === 'up' && g.t >= q.alert && phase(q, g.t) < q.doze + LATE;
  if (q.state === 'up' && (g.kids || isDozy(g, i) || late)) {
    const root = { t: g.t, i, n: 0, last: g.t, k: g.yawns.length };
    g.yawns.push(root);
    q.held = true; // 自分から出たあくびは、がまんできない
    yawn(g, i, -1, root);
    return 'yawn';
  }
  if (!g.kids && q.state === 'sleep' && q.who !== 'neko') {
    startle(g, q);
    rouse(g, i, 'knock');
  } else {
    if (q.state === 'up') startle(g, q);
    g.events.push({ k: q.state === 'up' ? 'no' : q.state === 'away' ? 'empty' : 'sh', i });
  }
  return null;
}
function rouse(g, i, why) {
  const q = g.rooms[i];
  q.state = 'up'; // 調子は変わらない。次の波で、またねむくなる
  q.cry = false;
  q.held = false;
  g.order = g.order.filter((o) => o.i !== i);
  g.events.push({ k: 'wake', i, why });
}
export const asleep = (g) => g.rooms.filter((q) => q.state === 'sleep').length;
export function step(g, dt = DT) {
  if (g.over) return;
  g.t += dt;
  for (const q of g.rooms) {
    if (q.state === 'away' && g.t >= q.home) {
      q.state = 'up';
      g.events.push({ k: 'home', i: q.i });
    } else if (q.state === 'yawn' && g.t >= q.t0 + YAWN) {
      q.state = 'sleep';
      q.slept = g.t;
      g.events.push({ k: 'off', i: q.i });
    } else if (q.who === 'baby' && !g.kids && q.state === 'sleep') {
      if (!q.cry && g.t > q.slept + NAP) {
        q.cry = true;
        q.slept = g.t; // 泣きはじめた時
        g.events.push({ k: 'cry', i: q.i });
      } else if (q.cry && g.t > q.slept + CRY) {
        rouse(g, q.i, 'baby');
        for (const j of beside(q.i, g.cols, g.rows)) if (g.rooms[j].state === 'sleep') rouse(g, j, 'cry');
      }
    }
  }
  for (const p of g.puffs) {
    if (g.t < p.at || p.done) continue;
    const q = g.rooms[p.i];
    if (q.state !== 'up') {
      if (q.state !== 'away' || g.t > p.end) p.done = true;
      continue;
    }
    if (isDozy(g, p.i)) {
      p.done = true;
      if (q.who === 'eiga' && !q.held && !g.kids) {
        q.held = true;
        g.events.push({ k: 'gaman', i: p.i });
      } else yawn(g, p.i, p.by, p.root);
    } else if (g.t > p.end) {
      p.done = true;
      g.events.push({ k: 'miss', i: p.i, by: p.by });
    }
  }
  g.puffs = g.puffs.filter((p) => !p.done);
  if (g.rooms.every((q) => q.state === 'sleep')) finish(g, true);
  else if (g.tiny) retry(g, dt);
  else if (!g.kids && g.t >= DAWN) finish(g, false);
}
/** 3部屋の夜は、1回で全部ねむるまで、みんなが起きてやり直しになる。朝は来ない。 */
function retry(g, dt) {
  const quiet = !g.puffs.length && !g.rooms.some((q) => q.state === 'yawn') && g.rooms.some((q) => q.state === 'sleep');
  g.rest = quiet ? g.rest + dt : 0;
  if (g.rest < 0.9) return;
  g.rest = 0;
  g.tries++;
  g.yawns = [];
  for (const q of g.rooms) if (q.state === 'sleep') rouse(g, q.i, 'again');
}
function finish(g, won) {
  g.over = true;
  g.won = won;
  g.events.push({ k: 'over', won });
}
/** 時計。夜9時から、朝6時まで。 */
export function clockOf(t) {
  const m = Math.floor(((Math.min(DAWN, Math.max(0, t)) / HOUR) * 60) / 5) * 5;
  return `${(21 + Math.floor(m / 60)) % 24}:${String(m % 60).padStart(2, '0')}`;
}
/** 毎時何分か（5分きざみ）。 */
export const minuteOf = (s) => (Math.round(((mod(s, HOUR) / HOUR) * 60) / 5) * 5) % 60;

/**
 * 月曜から日曜までの7晩。fresh: その晩に、はじめて出る人。
 * seed は、答えの「窓と時刻」のはば（だいたい何秒×何部屋か）を測って選んだ
 */
export const NIGHTS = [
  { cols: 3, rows: 3, cast: {}, seed: 218, tight: 1.15, fresh: [] },
  { cols: 4, rows: 3, cast: { neko: 1 }, seed: 77, tight: 1, fresh: ['neko'] },
  { cols: 4, rows: 3, cast: { neko: 1, baby: 1 }, seed: 163, tight: 1, fresh: ['baby'] },
  { cols: 4, rows: 4, cast: { neko: 1, denwa: 2 }, seed: 102, tight: 1, fresh: ['denwa'] },
  { cols: 4, rows: 4, cast: { neko: 1, yakin: 2 }, seed: 256, tight: 1, fresh: ['yakin'] },
  { cols: 4, rows: 4, cast: { neko: 1, eiga: 1 }, seed: 225, tight: 1, fresh: ['eiga'] },
  { cols: 4, rows: 5, cast: { neko: 1, baby: 1, denwa: 2, yakin: 1, eiga: 1 }, seed: 260, tight: 1, fresh: [] },
];
const MIX = [
  { neko: 1, baby: 2 },
  { neko: 1, denwa: 4 },
  { neko: 2, yakin: 3 },
  { neko: 1, eiga: 2, denwa: 2 },
  { neko: 1, baby: 1, yakin: 2 },
  { baby: 1, eiga: 2 },
  { neko: 1, baby: 1, denwa: 2, yakin: 2, eiga: 1 },
];
/** 2週めからは、部屋が20。ねむそうな時間が、少しずつ短くなる。 */
export function nightOf(i) {
  if (i < NIGHTS.length) return NIGHTS[i];
  const k = i - NIGHTS.length;
  return { cols: 4, rows: 5, cast: MIX[k % 7], seed: 100 + k * 13, tight: Math.max(0.74, 0.98 - k * 0.012), fresh: [] };
}
const DAYS = '月火水木金土日';
export const dayOf = (i) => `${i >= 7 ? `${Math.floor(i / 7) + 1}週めの` : ''}${DAYS[i % 7]}曜`;
/** 部屋の番号。いちばん下が1階。 */
export const roomNo = (g, i) => `${g.rows - Math.floor(i / g.cols)}0${(i % g.cols) + 1}`;

/**
 * その夜の糸。あくび1回が1本で、うつった人の数だけ結び目ができる。1回で全部ねむると、とぎれない1本になる。
 * { at: '21:45', room: '203', n: 9, t }。赤ちゃんに起こされてほどけた分も、そのまま残る
 */
export function threads(g) {
  return g.yawns.map((y) => ({ at: clockOf(y.t), room: roomNo(g, y.i), n: y.n }));
}
