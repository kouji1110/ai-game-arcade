/*
 * 「下足番」の計算。画面のことは何も知らない。
 * 靴をどの箱に入れるかは、遊ぶ人が決める。箱の決め方が、そのまま覚え方になる。
 */
export const COLS = 4;
/** 箱の番号。とびらの札と同じ字 */
export const NUMS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六'];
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
  { name: '火曜日', boxes: 12, n: 12, gap: 3.6, bath: [10, 19], events: ['ame'] },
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
export const EYE = 2.9; // 待ちきれない客が、入れる箱を見つめはじめてから、入れるまで
export const dark = (w) => w.night.events.includes('teiden') && w.done >= darkSpan(w.night.n)[0] && w.done < darkSpan(w.night.n)[1];
export const empties = (w) => w.boxes.filter((b) => !b.who);
export const left = (w) => w.night.n - w.done;
const waitOf = (w) => 13 - 3.5 * (w.done / w.night.n);

function store(w, box, chosen) {
  const { g } = w.arrival;
  // 空いている箱のうち、どれだったか（はしから・うしろから・列ごと・前の人のとなり）。習慣をさがすときに使う
  const e = empties(w);
  const down = e.reduce((a, b) => (b.col - a.col || b.row - a.row) < 0 ? b : a);
  const prev = w.log.at(-1)?.box;
  const first = e[0] === box;
  const way = { first, last: e.at(-1) === box, down: down === box, next: !!prev && Math.abs(prev.row - box.row) + Math.abs(prev.col - box.col) === 1, open: e.length };
  g.inDark = dark(w);
  box.who = g;
  w.log.push({ g, box, chosen, way });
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
    if (w.arrival.left <= EYE && !w.arrival.eye) {
      // 待ちきれず、自分で入れる箱を決めた。まだ、ほかの箱を押せば間に合う
      const e = empties(w);
      w.arrival.eye = e[Math.floor(w.rand() * e.length)];
      w.events.push({ k: 'eye', g: w.arrival.g, box: w.arrival.eye });
    }
    if (w.arrival.left <= 0) store(w, w.arrival.eye, false);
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
  tall: (b, rows) => (b.row < rows / 2 ? 0 : 1),
};
export const AXIS_NAME = { row: '段', col: '列', half: '左右', tall: '上下' };
/** 目印にできるもの。服・かぶりもの・持ちもののほかに、「あるか、ないか」と、靴（あずかるときしか見えない）も */
const MARKS = {
  coat: { name: '服の色', of: (g) => g.coat, say: (v) => COATS[v] },
  head: { name: 'かぶりもの', of: (g) => g.head, say: (v) => HEADS[v] },
  item: { name: '持ちもの', of: (g) => g.item, say: (v) => ITEMS[v] },
  hat: { name: 'かぶりもののあるなし', of: (g) => (g.head ? 1 : 0), say: (v) => (v ? 'なにかかぶっている人' : HEADS[0]) },
  bag: { name: '持ちもののあるなし', of: (g) => (g.item ? 1 : 0), say: (v) => (v ? 'なにか持っている人' : ITEMS[0]) },
  shoe: { name: '靴の種類', of: (g) => SHOES.indexOf(g.shoe), say: (v) => ['下駄', '長靴', '赤い運動靴', '青い運動靴', '革靴', 'サンダル', '子どもの靴'][v] },
};
export const MARK_NAME = Object.fromEntries(Object.entries(MARKS).map(([k, m]) => [k, m.name]));

/** 2つの並びの、結びつきの強さ（ビット）。 */
export function mutual(xs, ys) {
  const n = xs.length;
  const px = new Int16Array(16);
  const py = new Int16Array(16);
  const pxy = new Int16Array(256);
  for (let i = 0; i < n; i++) {
    px[xs[i]]++;
    py[ys[i]]++;
    pxy[xs[i] * 16 + ys[i]]++;
  }
  let s = 0;
  for (let i = 0; i < 256; i++) if (pxy[i]) s += (pxy[i] / n) * Math.log2((pxy[i] * n) / (px[i >> 4] * py[i & 15]));
  return s;
}
/** 1つの目印（赤い服だけ、など）が、1つの場所にどれだけ片よっているか。 */
function lump(xs, ys, v, p) {
  let both = 0;
  let mine = 0;
  let there = 0;
  for (let i = 0; i < xs.length; i++) {
    const a = xs[i] === v;
    const b = ys[i] === p;
    mine += a;
    there += b;
    both += a && b;
  }
  const want = (mine * there) / xs.length;
  return { both, mine, there, z: (both - want) / Math.sqrt(Math.max(0.2, want * (1 - there / xs.length))) };
}
/** 同じ目印の人どうしの箱が、どれだけ近いか（となりなら1）。 */
function near(xs, boxes) {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < xs.length; i++)
    for (let j = i + 1; j < xs.length; j++) {
      if (xs[i] !== xs[j]) continue;
      sum += 1 / Math.max(1, Math.abs(boxes[i].row - boxes[j].row) + Math.abs(boxes[i].col - boxes[j].col));
      n++;
    }
  return n ? sum / n : 0;
}
const placeName = (axis, v, rows) => {
  if (axis === 'row') return v === 0 ? 'いちばん上の段' : v === rows - 1 ? 'いちばん下の段' : `${v + 1}段め`;
  if (axis === 'col') return ['左はしの列', '左から2列め', '右から2列め', '右はしの列'][v];
  if (axis === 'tall') return v ? '下の半分' : '上の半分';
  return v ? '右の半分' : '左の半分';
};

/** 考えられる決まりを、ぜんぶ1つずつ測る道具にする。measure(boxes) は、箱のならびを受けとって強さを返す。 */
function suspects(mine, rows) {
  const out = [];
  for (const [mark, m] of Object.entries(MARKS)) {
    const xs = mine.map((l) => m.of(l.g));
    const kinds = [...new Set(xs)];
    if (kinds.length < 2) continue;
    for (const [axis, at] of Object.entries(AXES)) out.push({ kind: 'rule', feature: mark, axis, xs, measure: (bs) => mutual(xs, bs.map((b) => at(b, rows))) });
    if (mark === 'hat' || mark === 'bag') continue;
    // 同じものどうしを、近くに集めた
    if (kinds.length < xs.length * 0.7) out.push({ kind: 'near', feature: mark, xs, measure: (bs) => near(xs, bs) });
  }
  return out;
}
const shuffled = (list, r) => {
  const y = list.slice();
  for (let i = y.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [y[i], y[j]] = [y[j], y[i]];
  }
  return y;
};

/**
 * しまった記録から、その人の決まりをさがす。
 * 決まりのない人にも、偶然それらしいものは見つかる。そこで、箱をまぜなおした240回でも同じだけさがしてみて、
 * そこでもめったに出ないほど（20回に1回くらいまで）はっきりしているときだけ、「決まりがあった」と言う。
 * { kind, rules: [{ feature, axis, z, ex }] }。kind は
 *   rule（服の色で段を分けた）/ near（同じ色をとなりに集めた）/ one（赤い服だけは上）
 *   order・back・down・next（来た順に、はしから・うしろから・列ごと・となりへ）/ empty（一度も使わなかった場所）/ none / few
 */
export function habit(log, boxes) {
  const mine = log.filter((l) => l.chosen);
  const rows = ROWS_OF(boxes);
  const n = mine.length;
  if (n < 6) return { kind: 'few', rules: [] };
  const bs = mine.map((l) => l.box);
  const share = (k) => mine.filter((l) => l.way[k]).length / n;
  // 空いている箱を順に使ったか。たまたま当たる割合は、空きの数で決まる
  const luck = mine.reduce((a, l) => a + 1 / l.way.open, 0) / n;
  const order = [['order', share('first')], ['down', share('down')], ['back', share('last')]].sort((a, b) => b[1] - a[1])[0];
  const inOrder = order[1] >= Math.max(0.6, luck + 0.3);
  if (inOrder && order[1] >= 0.85) return { kind: order[0], rules: [] };

  const list = suspects(mine, rows);
  const r = rng(9);
  const mixes = Array.from({ length: 240 }, () => shuffled(bs, r));
  // まぜなおしたときの、それぞれのふつうの強さ
  for (const q of list) {
    const all = mixes.map(q.measure);
    const mean = all.reduce((a, b) => a + b, 0) / all.length;
    const sd = Math.sqrt(Math.max(1e-6, all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length));
    q.z = (q.measure(bs) - mean) / sd;
    q.rolls = all.map((v) => (v - mean) / sd);
  }
  list.sort((a, b) => b.z - a.z);
  // いちばん強いものが、まぜなおしの中の「いちばん強いもの」より、どれだけまれか。まず、よくある決まりだけで見る
  const clear = (group, limit) => {
    if (!group.length) return null;
    const tops = mixes.map((_, i) => Math.max(...group.map((q) => q.rolls[i])));
    return tops.filter((t) => t >= group[0].z).length / tops.length <= limit ? group[0] : null;
  };
  const plain = (q) => q.kind === 'rule' && ['coat', 'head', 'item'].includes(q.feature);
  const found = clear(list.filter(plain), 0.06) ?? clear(list.filter((q) => !plain(q)), 0.04);
  if (found) {
    // 「帽子の種類」より「かぶっているか、いないか」のほうがよく合うなら、そちら
    const main = list.find((q) => q.kind === 'rule' && q.feature === { head: 'hat', item: 'bag' }[found.feature] && q.axis === found.axis && q.z > found.z) ?? found;
    if (main.kind === 'near') return { kind: 'near', rules: [{ feature: main.feature, axis: null, z: main.z, ex: together(mine, main) }] };
    const rules = [main];
    const flat = (a) => a === 'row' || a === 'tall';
    const kin = { hat: 'head', head: 'hat', bag: 'item', item: 'bag' };
    const second = list.find((q) => q.kind === 'rule' && q.feature !== main.feature && q.feature !== kin[main.feature] && flat(q.axis) !== flat(main.axis) && q.rolls.filter((v) => v >= q.z).length / q.rolls.length <= 0.02);
    if (second) rules.push(second);
    return { kind: 'rule', rules: rules.map((q) => ({ feature: q.feature, axis: q.axis, z: q.z, ex: example(mine, q, rows) })) };
  }
  if (inOrder) return { kind: order[0], rules: [] };
  // 1つの目印だけは、決まった場所に
  const one = only(mine, rows, mixes);
  if (one) return { kind: 'one', rules: [one] };
  const beside = mine.slice(1).filter((l) => l.way.next).length / (n - 1);
  if (beside >= 0.6) return { kind: 'next', rules: [] };
  // 一度も使わなかった段や列
  if (n >= 12)
    for (const axis of ['row', 'col'])
      for (let v = 0; v < (axis === 'row' ? rows : COLS); v++)
        if (log.every((l) => !l.chosen || AXES[axis](l.box) !== v)) return { kind: 'empty', rules: [{ feature: null, axis, z: 0, ex: placeName(axis, v, rows) }] };
  return { kind: 'none', rules: [] };
}
/** 「赤い服だけは、いつも上の段」。3人より多く来て、ほとんどがそこに入り、まぜなおしではめったに起きないもの */
function only(mine, rows, mixes) {
  let best = null;
  const tests = [];
  for (const mark of ['coat', 'head', 'item']) {
    const xs = mine.map((l) => MARKS[mark].of(l.g));
    for (const v of new Set(xs)) {
      if (xs.filter((x) => x === v).length < 3) continue;
      for (const axis of ['row', 'col']) for (let p = 0; p < (axis === 'row' ? rows : COLS); p++) tests.push({ mark, xs, v, axis, p });
    }
  }
  const score = (t, bs) => {
    const q = lump(t.xs, bs.map((b) => AXES[t.axis](b, rows)), t.v, t.p);
    return q.both / q.mine >= 0.75 ? q.z : 0;
  };
  const bs = mine.map((l) => l.box);
  for (const t of tests) {
    const z = score(t, bs);
    if (z && (!best || z > best.z)) best = { ...t, z };
  }
  if (!best) return null;
  const luck = mixes.filter((m) => tests.some((t) => score(t, m) >= best.z)).length / mixes.length;
  if (luck > 0.04) return null;
  return { feature: best.mark, axis: best.axis, z: best.z, ex: `${MARKS[best.mark].say(best.v)}は、${placeName(best.axis, best.p, rows)}` };
}
/** 「緑の服の3人は、五・六・十番」のような例を1つ。 */
function together(mine, q) {
  const by = new Map();
  mine.forEach((l, i) => by.set(q.xs[i], [...(by.get(q.xs[i]) ?? []), l.box]));
  const [v, list] = [...by].filter(([, l]) => l.length > 1).sort((a, b) => near(b[1].map(() => 0), b[1]) * Math.sqrt(b[1].length) - near(a[1].map(() => 0), a[1]) * Math.sqrt(a[1].length))[0];
  return `${MARKS[q.feature].say(v)}の${list.length}人は、${[...new Set(list.map((b) => b.n))].sort((a, b) => a - b).map((k) => NUMS[k]).join('・')}番`;
}
/** 「赤い服は、いちばん上の段（5人のうち4人）」のような例を1つ。 */
function example(mine, rule, rows) {
  const count = new Map();
  const total = new Map();
  mine.forEach((l, i) => {
    const v = rule.xs[i];
    const p = AXES[rule.axis](l.box, rows);
    count.set(`${v}|${p}`, (count.get(`${v}|${p}`) || 0) + 1);
    total.set(v, (total.get(v) || 0) + 1);
  });
  let best = null;
  for (const [k, c] of count) {
    const [v, p] = k.split('|').map(Number);
    const share = c / total.get(v);
    const s = share * Math.sqrt(c);
    if (c >= 2 && (!best || s > best.s)) best = { s, v, p, c, of: total.get(v) };
  }
  return best ? `${MARKS[rule.feature].say(best.v)}は、${placeName(rule.axis, best.p, rows)}（${best.of}人のうち${best.c}人）` : '';
}
/** 見つかった決まりを、ひとことで。 */
export function sayHabit(h) {
  const [q, q2] = h.rules;
  const cut = (r) => `${MARK_NAME[r.feature]}で${AXIS_NAME[r.axis]}`;
  switch (h.kind) {
    case 'rule':
      return `${cut(q)}${q2 ? `、${cut(q2)}` : ''}を分けていた`;
    case 'near':
      return `同じ${{ coat: '色の服', head: 'かぶりもの', item: '持ちもの', shoe: '種類の靴' }[q.feature]}を、近くに集めていた`;
    case 'one':
      return `${q.ex}に決めていた`;
    case 'order':
      return '来た順に、左上から入れていた';
    case 'down':
      return '来た順に、左の列から入れていた';
    case 'back':
      return '来た順に、右下から入れていた';
    case 'next':
      return '前の人のとなりへ、となりへと入れていた';
    case 'empty':
      return `${q.ex}を、一度も使わなかった`;
    case 'few':
      return 'まだ、分からない';
    default:
      return '決まりは、読みとれなかった';
  }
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
