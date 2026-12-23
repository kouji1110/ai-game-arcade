/*
 * 「下足番」の計算。画面のことは何も知らない。
 * 靴をどの箱に入れるかは、遊ぶ人が決める。箱の決め方が、そのまま覚え方になる。
 */
export const COLS = 4;
export const TICKETS = 5;
/** 服・かぶりもの・持ちもの。6番めの服（旅館の浴衣）は、団体さんだけ。 */
export const COATS = ['青い服', '緑の服', '黄色い服', '赤い服', '紫の服', '灰色の服', '旅館の浴衣'];
export const HEADS = ['なにもかぶらない人', '毛糸の帽子', 'ハンチング', 'おだんごの髪', '手ぬぐい', 'フード'];
export const ITEMS = ['手ぶらの人', 'かさ', 'マフラー', 'かばん', 'めがね'];
export const FEATURES = { coat: '服の色', head: 'かぶりもの', item: '持ちもの' };
export const SHOES = ['geta', 'boots', 'sneakR', 'sneakB', 'leather', 'sandal', 'kids'];
const KASA = 1;
const YUKATA = 6;

export const EVENTS = {
  ame: { name: '雨', note: '雨がふる。|全員が、かさを持ってくる。' },
  dantai: { name: '団体さん', note: '旅館の団体さんが来る。|6人とも、同じ浴衣。' },
  teiden: { name: '停電', note: 'とちゅうで、停電する。|人が、影だけになる。' },
  bonen: { name: '忘年会', note: '忘年会の5人が来る。|いっぺんに来て、いっぺんに帰る。' },
  yuge: { name: '湯気', note: '湯気がひどい。|帰る人の、頭が見えない。' },
};

/** boxes: 箱の数、n: 客の数、gap: 次の客までの秒、bath: 風呂の長さ（秒） */
export const NIGHTS = [
  { name: '月曜日', boxes: 12, n: 10, gap: 3.8, bath: [9, 17], events: [] },
  { name: '火曜日', boxes: 12, n: 14, gap: 3.5, bath: [10, 19], events: ['ame'] },
  { name: '水曜日', boxes: 12, n: 16, gap: 3.4, bath: [10, 19], events: ['dantai'] },
  { name: '木曜日', boxes: 16, n: 18, gap: 3.2, bath: [11, 21], events: ['teiden'] },
  { name: '金曜日', boxes: 16, n: 20, gap: 3.1, bath: [11, 22], events: ['bonen'] },
  { name: '土曜日', boxes: 16, n: 21, gap: 3.1, bath: [12, 22], events: ['yuge', 'bonen'] },
  { name: '日曜日', boxes: 16, n: 24, gap: 3.0, bath: [12, 24], events: ['dantai', 'teiden'] },
];
const MIX = [['ame', 'bonen'], ['teiden'], ['yuge'], ['dantai', 'bonen'], ['teiden', 'bonen'], ['ame'], ['dantai', 'teiden'], ['yuge', 'bonen']];
/** 7晩のあとは、毎晩ちがう取り合わせで続く。 */
export function nightOf(i) {
  if (i < NIGHTS.length) return NIGHTS[i];
  const k = i - NIGHTS.length;
  return { name: `${i + 1}晩め`, boxes: 16, n: Math.min(32, 24 + k), gap: Math.max(2.2, 2.9 - k * 0.05), bath: [13, 25], events: MIX[k % MIX.length] };
}

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** その夜に、見ても役に立たない所（かくれるか、みんな同じ）。 */
export function hiddenIn(events) {
  const h = [];
  if (events.includes('teiden')) h.push('coat');
  if (events.includes('yuge')) h.push('head');
  return h;
}

/** その晩の客を、来る順に作る。いっしょに入っている人どうしは、見えるところだけでかならず見分けがつく。 */
export function guests(night, seed) {
  const r = rng(seed);
  const int = (n) => Math.floor(r() * n);
  const has = (e) => night.events.includes(e);
  const list = [];
  const dant = has('dantai') ? Math.floor(night.n * 0.34) : -1;
  const bon = has('bonen') ? Math.floor(night.n * (has('dantai') ? 0.7 : 0.5)) : -1;
  const hide = hiddenIn(night.events);
  const keys = ['coat', 'head', 'item'].filter((k) => !hide.includes(k));
  const near = 15; // 前後これだけの人とは、かぶらない
  let last = 0;
  for (let i = 0; i < night.n; i++) {
    const inDant = dant >= 0 && i >= dant && i < dant + 6;
    const inBon = bon >= 0 && i >= bon && i < bon + 5;
    const recent = list.slice(-near);
    let g = null;
    for (let tries = 0; tries < 400; tries++) {
      const t = { coat: inDant ? YUKATA : int(6), head: int(HEADS.length), item: has('ame') ? KASA : int(ITEMS.length) };
      // 似た人を、わざとまぜる（2つめまで同じ）
      if (recent.length && r() < 0.35 && tries < 60) {
        const b = recent[int(recent.length)];
        const keep = keys[int(keys.length)];
        if (!(keep === 'coat' && b.coat === YUKATA)) t[keep] = inDant && keep === 'coat' ? YUKATA : b[keep];
      }
      if (recent.every((q) => keys.some((k) => q[k] !== t[k]))) {
        g = t;
        break;
      }
    }
    if (!g) {
      // 組み合わせが足りないとき: のこっているものから、はじめの1つ
      outer: for (let c = 0; c < 6; c++)
        for (let h = 0; h < HEADS.length; h++)
          for (let m = 0; m < ITEMS.length; m++) {
            const t = { coat: inDant ? YUKATA : c, head: h, item: has('ame') ? KASA : m };
            if (recent.every((q) => keys.some((k) => q[k] !== t[k]))) {
              g = t;
              break outer;
            }
          }
    }
    if (!g) throw new Error('見分けのつかない客ができた');
    const gap = i === 0 ? 0.8 : (inBon && i > bon) || (inDant && i > dant) ? night.gap * 0.62 : night.gap * (0.8 + r() * 0.4);
    last += gap;
    const bath = inBon ? 15 + (bon + 5 - i) * night.gap * 0.62 : night.bath[0] + r() * (night.bath[1] - night.bath[0]);
    // はじめの2人は、早く上がる（返すところを、すぐ見せる）
    list.push({ id: i, ...g, shoe: SHOES[int(SHOES.length)], at: last, bath: i < 2 ? bath * 0.6 : bath, bon: inBon });
  }
  return list;
}

/** 停電は、3人に1人が帰ったころから、7人ぶん。 */
export const darkSpan = (n) => [Math.floor(n * 0.36), Math.floor(n * 0.36) + 7];

export function open(night, seed) {
  return {
    night,
    seed,
    t: 0,
    list: guests(night, seed),
    next: 0,
    boxes: Array.from({ length: night.boxes }, (_, i) => ({ n: i + 1, col: i % COLS, row: Math.floor(i / COLS), who: null })),
    arrival: null, // { g, t, left } いま、靴をあずけようとしている人
    bath: [], // { g, box, left }
    queue: [], // { g, box, left, max } 上がってきた人（前から）
    tickets: TICKETS,
    done: 0,
    misses: 0,
    late: 0,
    score: 0,
    log: [], // しまった記録。{ g, box, chosen }
    back: [], // 返した記録。{ g, ok, dark, sec, others }
    events: [],
    over: false,
    rand: rng(seed + 77),
  };
}
export const ARRIVE_WAIT = 7;
export const dark = (w) => w.night.events.includes('teiden') && w.done >= darkSpan(w.night.n)[0] && w.done < darkSpan(w.night.n)[1];
export const empties = (w) => w.boxes.filter((b) => !b.who);
export const left = (w) => w.night.n - w.done;
const waitOf = (w) => 13 - 3.5 * (w.done / w.night.n);

function store(w, box, chosen) {
  const { g } = w.arrival;
  const first = empties(w)[0] === box; // あいている箱の、いちばんはじめ
  g.inDark = dark(w);
  box.who = g;
  w.log.push({ g, box, chosen, first });
  w.bath.push({ g, box, left: g.bath });
  w.arrival = null;
  w.lastIn = w.t;
  w.events.push({ k: 'in', g, box, chosen });
}
function lose(w) {
  w.tickets--;
  if (w.tickets <= 0) {
    w.over = true;
    w.won = false;
    w.events.push({ k: 'over', won: false });
  }
}
function leave(w) {
  w.done++;
  if (w.done >= w.night.n && !w.over) {
    w.over = true;
    w.won = true;
    w.events.push({ k: 'over', won: true });
  }
}

/** 箱を押した。札のある箱（空き）ならしまう、ない箱なら返す。 */
export function press(w, box) {
  if (w.over) return 'no';
  if (!box.who) {
    if (!w.arrival) return 'no';
    store(w, box, true);
    return 'in';
  }
  const q = w.queue[0];
  if (!q) return 'no';
  // だれと迷う場面だったか（いま箱に入っている靴の持ち主たち）
  const others = w.boxes.filter((b) => b.who && b !== q.box).map((b) => b.who);
  if (q.box === box) {
    const pts = 100 + Math.round(100 * (q.left / q.max));
    w.score += pts;
    w.queue.shift();
    box.who = null;
    w.back.push({ g: q.g, ok: true, dark: dark(w), sec: q.max - q.left, others });
    w.events.push({ k: 'ok', g: q.g, box, pts });
    leave(w);
    return 'ok';
  }
  w.misses++;
  w.back.push({ g: q.g, ok: false, dark: dark(w), sec: q.max - q.left, others });
  w.events.push({ k: 'miss', g: q.g, box, shoe: box.who.shoe });
  lose(w);
  return 'miss';
}

export function step(w, dt) {
  if (w.over) return;
  // だれも待っていないあいだは、時間を早く進める（手の早い人を待たせない）
  const flow = !w.arrival && !w.queue.length ? 2.4 : 1;
  w.t += dt * flow;
  // 来る人
  if (!w.arrival && w.next < w.list.length && w.t >= w.list[w.next].at && w.t - (w.lastIn ?? -9) > 0.35 && empties(w).length) {
    const g = w.list[w.next++];
    w.arrival = { g, t: 0, left: ARRIVE_WAIT };
    w.events.push({ k: 'come', g });
  } else if (w.arrival) {
    w.arrival.t += dt;
    w.arrival.left -= dt;
    if (w.arrival.left <= 0) {
      // 待ちきれず、自分で空いている箱に入れる
      const e = empties(w);
      store(w, e[Math.floor(w.rand() * e.length)], false);
    }
  }
  // 上がってくる人
  for (const b of w.bath) b.left -= dt * flow;
  while (w.queue.length < 3) {
    const i = w.bath.findIndex((b) => b.left <= 0);
    if (i < 0) break;
    const b = w.bath.splice(i, 1)[0];
    const max = waitOf(w);
    w.queue.push({ g: b.g, box: b.box, left: max, max });
    w.events.push({ k: 'up', g: b.g });
  }
  // だれもいなくて、つぎの客もまだのときは、早めに上がってもらう
  if (!w.arrival && !w.queue.length && w.bath.length && (w.next >= w.list.length || w.list[w.next].at - w.t > 1.6)) {
    const b = w.bath.reduce((a, c) => (c.left < a.left ? c : a));
    b.left -= dt * 3;
  }
  w.queue.forEach((q, i) => (q.left -= dt * (i ? 0.45 : 1)));
  const q = w.queue[0];
  if (q && q.left <= 0) {
    w.queue.shift();
    q.box.who = null;
    w.late++;
    w.back.push({ g: q.g, ok: false, dark: dark(w), sec: q.max, others: [] });
    w.events.push({ k: 'late', g: q.g, box: q.box });
    lose(w);
    leave(w);
  }
}

/* ---- しまい方に、決まりがあったか ---- */
export const ROWS_OF = (boxes) => boxes / COLS;
const AXES = {
  row: (b) => b.row,
  col: (b) => b.col,
  half: (b) => (b.col < COLS / 2 ? 0 : 1),
};
/** 2つの並びの、結びつきの強さ（ビット）。 */
export function mutual(xs, ys) {
  const n = xs.length;
  const px = new Map();
  const py = new Map();
  const pxy = new Map();
  for (let i = 0; i < n; i++) {
    px.set(xs[i], (px.get(xs[i]) || 0) + 1);
    py.set(ys[i], (py.get(ys[i]) || 0) + 1);
    const k = `${xs[i]}|${ys[i]}`;
    pxy.set(k, (pxy.get(k) || 0) + 1);
  }
  let s = 0;
  for (const [k, c] of pxy) {
    const [a, b] = k.split('|').map(Number);
    s += (c / n) * Math.log2((c * n) / (px.get(a) * py.get(b)));
  }
  return s;
}
/** 場所をまぜなおした200回とくらべて、どれだけ飛びぬけているか。 */
function strength(xs, ys, r) {
  const real = mutual(xs, ys);
  const y = ys.slice();
  let sum = 0;
  let sq = 0;
  const N = 200;
  for (let k = 0; k < N; k++) {
    for (let i = y.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [y[i], y[j]] = [y[j], y[i]];
    }
    const m = mutual(xs, y);
    sum += m;
    sq += m * m;
  }
  const mean = sum / N;
  const sd = Math.sqrt(Math.max(1e-9, sq / N - mean * mean));
  return (real - mean) / sd;
}

const NAMES = { coat: COATS, head: HEADS, item: ITEMS };
const placeName = (axis, v, rows) => {
  if (axis === 'row') return v === 0 ? 'いちばん上の段' : v === rows - 1 ? 'いちばん下の段' : `${v + 1}段め`;
  if (axis === 'col') return ['左はしの列', '左から2列め', '右から2列め', '右はしの列'][v];
  return v ? '右の半分' : '左の半分';
};
export const AXIS_NAME = { row: '段', col: '列', half: '左右' };

/**
 * しまった記録から、その人の決まりをさがす。
 * { kind: 'rule', rules: [{ feature, axis, z, ex }] } / { kind: 'order' }（はしから順）/ { kind: 'none' }
 */
export function habit(log, boxes) {
  const mine = log.filter((l) => l.chosen);
  const rows = ROWS_OF(boxes);
  if (mine.length < 6) return { kind: 'few', rules: [] };
  const r = rng(9);
  const all = [];
  for (const f of Object.keys(FEATURES)) {
    const xs = mine.map((l) => l.g[f]);
    if (new Set(xs).size < 2) continue;
    for (const a of Object.keys(AXES)) {
      const ys = mine.map((l) => AXES[a](l.box));
      if (new Set(ys).size < 2) continue;
      all.push({ feature: f, axis: a, z: strength(xs, ys, r) - (a === 'half' ? 0.5 : 0) });
    }
  }
  all.sort((a, b) => b.z - a.z);
  const top = all[0];
  if (top && top.z >= 2.6) {
    const rules = [top];
    const second = all.find((q) => q.feature !== top.feature && (q.axis === 'row') !== (top.axis === 'row') && q.z >= 2.6);
    if (second) rules.push(second);
    return { kind: 'rule', rules: rules.map((q) => ({ ...q, ex: example(mine, q, rows) })) };
  }
  // 空いている箱を、はしから順に使ったか
  if (mine.filter((l) => l.first).length / mine.length >= 0.7) return { kind: 'order', rules: [] };
  return { kind: 'none', rules: [] };
}
/** 「赤い服は、いちばん上の段」のような例を1つ。 */
function example(mine, rule, rows) {
  const count = new Map();
  const total = new Map();
  for (const l of mine) {
    const v = l.g[rule.feature];
    const p = AXES[rule.axis](l.box);
    count.set(`${v}|${p}`, (count.get(`${v}|${p}`) || 0) + 1);
    total.set(v, (total.get(v) || 0) + 1);
  }
  let best = null;
  for (const [k, c] of count) {
    const [v, p] = k.split('|').map(Number);
    const share = c / total.get(v);
    const s = share * Math.sqrt(c);
    if (c >= 2 && (!best || s > best.s)) best = { s, v, p, c, of: total.get(v) };
  }
  return best ? `${NAMES[rule.feature][best.v]}は、${placeName(rule.axis, best.p, rows)}（${best.of}人のうち${best.c}人）` : '';
}

/**
 * この晩、どこを見れば迷いが少なかったか。返すたびに、いっしょに預かっていた人のうち「同じに見えた人」を数える。
 * 影だけのときは服の色が見えないので、全員が同じに見える。
 */
export function bestLook(back, night) {
  const seen = back.filter((b) => b.others.length);
  if (!seen.length) return null;
  const rows = Object.keys(FEATURES).map((f) => {
    let same = 0;
    for (const b of seen) {
      const blind = (f === 'coat' && (b.dark || b.g.inDark)) || (f === 'head' && night.events.includes('yuge'));
      same += blind ? b.others.length : b.others.filter((o) => o[f] === b.g[f]).length;
    }
    return { feature: f, same: same / seen.length };
  });
  rows.sort((a, b) => a.same - b.same);
  return rows;
}
