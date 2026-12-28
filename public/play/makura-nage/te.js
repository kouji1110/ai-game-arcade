/*
 * 1手ずつのまくら投げの決まり。画面のことは何も知らない。
 * みんなが同時に1手ずつ動く。場所は横に5つ（0〜4）。
 * 相手は考えない。前の部屋であなたが押した手を、同じ順番で押すだけ。
 *   L R 動く／P まくら（正面に1）／F ふとん（かついで、次の手で3列に2）／Z 寝る（1つ元気になる。寝ている人には2倍）／D 電気（次の手、相手は動けない。1部屋に1回）
 * 当たった相手は、ころんで次の1手を休む。だから、そのあとの手がみんな1つずれる。
 */
export const LANES = 5;
export const HEARTS = 3;
/** ふとんは、あなたには1部屋に2枚しかない。まねする人は何枚でも投げる */
export const FUTONS = 2;
/** 先生が見る手。寝ていない人は1へる。3回めに来たら、おしまい */
export const TEACHER = [5, 10, 15];
export const LAST = 15;
export const KEYS = ['L', 'R', 'P', 'F', 'Z', 'D'];

export function start(foes) {
  return {
    t: 0,
    me: { lane: 2, hp: HEARTS, lift: false, lamp: false, dark: false, futons: FUTONS },
    foes: foes.map((f) => ({ who: f.who, from: f.from, hp: f.hp, full: f.hp, lane: f.lane ?? 2, list: f.list, at: f.at ?? 0, lift: false, lamp: false, down: false, dark: false })),
    mine: [],
    done: '',
  };
}
const copy = (s) => ({ ...s, me: { ...s.me }, foes: s.foes.map((f) => ({ ...f })), mine: s.mine });

/** その人が次にすること。'-' は動けない（ころんだ・暗い）、'T' はかついだふとんを投げる */
export function nextOf(f) {
  if (f.hp <= 0) return '';
  if (f.down || f.dark) return '-';
  return f.lift ? 'T' : f.list[f.at % f.list.length];
}
/** あなたがいま押せる手。ふとんをかついだら投げるだけ、暗いときは寝るだけ */
export function can(s, k) {
  if (s.done) return false;
  if (s.me.lift) return k === 'T';
  if (s.me.dark) return k === 'Z';
  if (k === 'L') return s.me.lane > 0;
  if (k === 'R') return s.me.lane < LANES - 1;
  // 1手めから全員を止めると、それだけで勝ててしまう
  if (k === 'D') return !s.me.lamp && s.t > 0;
  if (k === 'F') return s.me.futons > 0;
  return k === 'P' || k === 'Z';
}
const reach = (k) => (k === 'T' ? 1 : 0);
const hurt = (k) => (k === 'T' ? 2 : 1);

/** 1手。新しい局面と、起きたことを返す: moves（だれが何を）, shots（だれの何がどうなったか）, seen（しかられた人）, hits */
export function play(old, k) {
  const s = copy(old);
  const ev = { k, acts: [], shots: [], hits: [], seen: [], heal: [], out: [], look: false, dark: false };
  if (!can(old, k)) return { s: old, ev: null };
  s.t += 1;
  if (k !== 'T') s.mine = [...s.mine, k];
  const { me } = s;
  const wasDark = me.dark || s.foes.some((f) => f.dark);
  ev.dark = wasDark;
  const act = [k, ...s.foes.map(nextOf)];
  ev.acts = act;
  me.dark = false;
  if (k === 'L') me.lane -= 1;
  if (k === 'F') me.futons -= 1;
  if (k === 'R') me.lane += 1;
  s.foes.forEach((f, i) => {
    const a = act[i + 1];
    if (!a) return;
    if (a === '-') {
      f.down = false;
      f.dark = false;
      return;
    }
    if (a !== 'T') f.at += 1;
    if (a === 'L') f.lane = Math.max(0, f.lane - 1);
    if (a === 'R') f.lane = Math.min(LANES - 1, f.lane + 1);
  });
  // 投げたもの
  const shots = [];
  if (k === 'P' || k === 'T') shots.push({ by: -1, k, lane: me.lane });
  s.foes.forEach((f, i) => (act[i + 1] === 'P' || act[i + 1] === 'T') && shots.push({ by: i, k: act[i + 1], lane: f.lane }));
  const mine = shots[0]?.by === -1 ? shots[0] : null;
  if (mine) {
    for (const b of shots.slice(1)) {
      if (mine.fell && mine.k === 'P') break;
      if (Math.abs(mine.lane - b.lane) > Math.max(reach(mine.k), reach(b.k))) continue;
      if (mine.k === b.k) {
        if (mine.fell) continue;
        mine.fell = b.fell = true;
      } else if (mine.k === 'T') b.fell = true;
      else mine.fell = true;
    }
  }
  ev.shots = shots;
  me.lift = false;
  s.foes.forEach((f) => (f.lift = false));
  const strike = (i, by, a, who = -1) => {
    const b = i < 0 ? me : s.foes[i];
    const n = hurt(by) * (a === 'Z' ? 2 : 1);
    b.hp = Math.max(0, b.hp - n);
    // nth: その人の台本の、何番めの手か（あなたが前の部屋で何番めに押したか）
    ev.hits.push({ i, n, k: by, asleep: a === 'Z', by: who, nth: who < 0 ? 0 : ((s.foes[who].at - 1) % s.foes[who].list.length) + 1 });
    if (i >= 0) {
      b.down = true;
      b.lift = false;
      if (!b.hp) ev.out.push(i);
    }
  };
  if (mine && !mine.fell) {
    const open = s.foes.map((f, i) => i).filter((i) => s.foes[i].hp > 0 && act[i + 1] !== '-' && Math.abs(s.foes[i].lane - mine.lane) <= reach(mine.k));
    const got = mine.k === 'P' ? open.slice(0, 1) : open;
    got.forEach((i) => strike(i, mine.k, act[i + 1]));
    mine.hit = got.length > 0;
  }
  const comes = shots.filter((b) => b.by >= 0 && !b.fell && Math.abs(b.lane - me.lane) <= reach(b.k));
  if (comes.length) {
    const b = comes.find((x) => x.k === 'T') ?? comes[0];
    b.hit = true;
    strike(-1, b.k, k, b.by);
  }
  // 先生。ころんでいる人は、寝ているように見える。暗ければ、だれも見えない
  if (TEACHER.includes(s.t)) {
    ev.look = true;
    if (!wasDark) {
      const see = (i, a) => a && a !== 'Z' && a !== '-' && !ev.hits.some((h) => h.i === i);
      [-1, ...s.foes.keys()].forEach((i) => {
        const b = i < 0 ? me : s.foes[i];
        if (b.hp > 0 && see(i, act[i + 1])) {
          b.hp -= 1;
          ev.seen.push(i);
          if (!b.hp && i >= 0) ev.out.push(i);
        }
      });
    }
  }
  // 寝た人は元気になる（当たらなかったとき）
  const up = (i, b, a, full) => {
    if (a === 'Z' && b.hp > 0 && b.hp < full && !ev.hits.some((h) => h.i === i)) {
      b.hp += 1;
      ev.heal.push(i);
    }
  };
  up(-1, me, k, HEARTS);
  s.foes.forEach((f, i) => up(i, f, act[i + 1], f.full));
  // 次の手のしたく
  if (k === 'F') me.lift = !ev.hits.some((h) => h.i === -1);
  s.foes.forEach((f, i) => act[i + 1] === 'F' && !f.down && (f.lift = true));
  if (k === 'D') {
    me.lamp = true;
    s.foes.forEach((f) => (f.dark = f.hp > 0));
  }
  if (s.foes.some((f, i) => act[i + 1] === 'D' && f.hp > 0)) {
    me.dark = true;
    me.lift = false;
  }
  if (!me.hp) s.done = 'lose';
  else if (s.foes.every((f) => !f.hp)) s.done = 'win';
  else if (s.t >= LAST) s.done = 'late';
  return { s, ev };
}

/** 楽譜の1段: このままなら、その人がこれから何手めに何をするか。[手の番号, 何を] */
export function sheet(f, t) {
  if (f.hp <= 0) return [];
  const g = { ...f };
  const out = [];
  for (let n = t + 1; n <= LAST; n++) {
    const a = nextOf(g);
    out.push([n, a]);
    // 休むと、かついでいたふとんも落とす
    if (a === '-') g.down = g.dark = g.lift = false;
    else if (a === 'T') g.lift = false;
    else {
      g.at += 1;
      g.lift = a === 'F';
    }
  }
  return out;
}

/** 同じ手を、とちゅうから始める人。2体がいっぺんに同じことをしないように */
const half = (list) => Math.ceil(list.length / 2) % list.length;
/** 予定表で、まっくらになる手。だれかが電気を消した、その次の手 */
export function darkAt(s) {
  const out = new Set(s.me.dark || s.foes.some((f) => f.dark && f.hp > 0) ? [s.t + 1] : []);
  for (const f of s.foes) for (const [n, a] of sheet(f, s.t)) if (a === 'D') out.add(n + 1);
  return out;
}
/** 部屋。p[i] は、i 番めの部屋で勝ったときの、あなたの手。last は、ゆうべの大広間（2泊めから） */
export const ROOMS = [
  { name: '梅の間', foes: (p, last) => [last ? { who: 5, hp: 4, from: 4, list: last } : { who: 0, hp: 4, list: ['R', 'L', 'L', 'R', 'Z'] }] },
  { name: '竹の間', foes: (p) => [{ who: 1, hp: 2, lane: 1, from: 0, list: p[0] }, { who: 2, hp: 2, lane: 4, from: 0, list: p[0], at: half(p[0]) }] },
  { name: '松の間', foes: (p) => [{ who: 3, hp: 3, lane: 1, from: 1, list: p[1] }, { who: 4, hp: 2, lane: 3, from: 0, list: p[0] }] },
  { name: '鶴の間', foes: (p) => [{ who: 1, hp: 2, lane: 2, from: 2, list: p[2] }, { who: 2, hp: 2, lane: 0, from: 1, list: p[1] }, { who: 0, hp: 2, lane: 4, from: 0, list: p[0] }] },
  { name: '大広間', foes: (p) => [3, 2, 1, 0].map((i, n) => ({ who: 5 + n, hp: 2, lane: [1, 3, 0, 4][n], from: i, list: p[i] })) },
];
export const tally = (list) => Object.fromEntries(KEYS.map((k) => [k, list.filter((x) => x === k).length]));

/** 寝なくてもよいときに寝た数。まねする人も、そこで寝る */
export function naps(list) {
  let t = 0;
  let n = 0;
  for (const k of list) {
    t += 1;
    if (k === 'Z' && !TEACHER.includes(t)) n += 1;
    if (k === 'F') t += 1;
  }
  return n;
}
const WORD = { L: '左へ動く', R: '右へ動く', P: 'まくら', F: 'ふとん', Z: '寝る', D: '電気を消す' };
/** こけしが見つけた、あなたのくせ。本当の手を数えたものだけを言う。多くて2つ */
export function habits(lists) {
  const all = lists.flat();
  const out = [];
  const most = (l) => Object.entries(l.reduce((a, k) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  const after = lists.flatMap((l) => l.slice(1).filter((_, i) => l[i] === 'P' || l[i] === 'F'));
  const [k, n] = most(after);
  if (after.length >= 4 && n / after.length >= 0.55) out.push(`投げたあと、${after.length}回のうち${n}回は「${WORD[k]}」。`);
  const [f, m] = most(lists.map((l) => l[0]));
  if (lists.length >= 4 && m >= 3) out.push(`${lists.length}部屋のうち${m}部屋で、最初の手が「${WORD[f]}」。`);
  const c = tally(all);
  const [a, b] = c.L > c.R ? ['左', '右'] : ['右', '左'];
  const [hi, lo] = [Math.max(c.L, c.R), Math.min(c.L, c.R)];
  if (hi >= 5 && hi >= lo * 2) out.push(`${a}へ${hi}回動いて、${b}へは${lo ? `${lo}回だけ` : '1回も行かない'}。`);
  const z = lists.reduce((x, l) => x + naps(l), 0);
  if (z >= 3) out.push(`先生が来ないのに、${z}回寝ている。`);
  if (!c.F) out.push('ふとんは、1回も投げていない。');
  if (!c.D) out.push('電気は、つけたまま。');
  return out.length ? out.slice(0, 2) : ['くせが見つからない。こけしも困っている。'];
}
