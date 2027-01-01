/*
 * 通勤電車の、7駅ぶん。画面のことは何も知らない。
 * すわっている人は、自分の駅の少し前に、したくを始める（しない人も、まちがえてする人もいる）。
 * 立っている人は、だれかが降りると、その前にいた人がすわる。だれもいなければ、早く着いた人。
 */
export const STOPS = ['となり町', '市場', '学園', '工場', '病院', '県庁', '港', '中央'];
export const MINE = 7; // わたしが降りる駅
export const SEATS = 6;
export const LEG = 7.4; // 駅から駅まで（秒）
export const HALT = 3.8; // 止まっている時間
const RISE = 0.3; // ドアがあいてから、立つまで
const FREE = 0.65; // 席があくまで
const BOARD = 2.5; // 乗ってきた人が席を見つけるまで
const WALK = 2.6; // 1秒につり革いくつぶん
const THEIRS = 3.2;

/** 自分の駅の何秒前に、したくを始めるか。sleep はしない。fidget は、駅のたびに（本当の時は、かばんも持つ） */
export const TELL = { sign: 2.2, early: 3.4, late: 0.8, fidget: 2.2, sleep: 0, stay: 0 };

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** plan: { seats: [人], others: [{ id, at, wait }], me, board: { 駅: [人] }, stand: { 駅: [{ id, wait }] } }。人は { id, to, way, has } */
export function begin(plan) {
  return {
    leg: 1,
    phase: 'ride',
    t: 0,
    seats: plan.seats.map((p) => ({ ...p })),
    others: plan.others.map((o) => ({ id: o.id, x: o.at, to: o.at, wait: o.wait, calm: o.calm })),
    me: { x: plan.me, to: plan.me },
    plan,
    sat: 0, // すわれた駅。0 はまだ
    seat: -1,
    peek: false, // すわってから、うす目で見ている
    over: false,
    seen: [], // 見た: { id, has, at }
    log: [],
  };
}

/** したくをしているか。0 していない、1 顔を上げてしまうだけ、2 かばんも持つ */
export function telling(s, p) {
  if (s.nap || !p || s.phase !== 'ride') return 0;
  const left = LEG - s.t;
  if (left > TELL[p.way]) return 0;
  if (p.to === s.leg) return 2;
  return p.way === 'fidget' ? 1 : 0;
}
const near = (a, b) => Math.abs(a - b) < 0.3;
/** そのつり革に、ほかの人がいるか、向かっているか */
export const taken = (s, at) => s.others.some((o) => o.to === at || near(o.x, at));

/** そこへ行く。だめなら false */
export function go(s, at) {
  if (s.over || s.sat || at < 0 || at >= SEATS || taken(s, at)) return false;
  s.me.to = at;
  return true;
}
const walk = (o, dt, speed) => {
  const d = o.to - o.x;
  o.x = Math.abs(d) <= speed * dt ? o.to : o.x + Math.sign(d) * speed * dt;
};

/** dt 秒すすめる。起きたことを返す */
export function step(s, dt) {
  const out = [];
  if (s.over) return out;
  const before = s.t;
  s.t += dt;
  const passed = (at) => before < at && s.t >= at;
  walk(s.me, dt, WALK);
  for (const o of s.others) walk(o, dt, THEIRS);

  if (s.phase === 'ride') {
    s.seats.forEach((p, i) => {
      if (!p) return;
      const from = LEG - TELL[p.way];
      if (TELL[p.way] && passed(from) && telling(s, p)) out.push({ what: 'tell', seat: i, real: p.to === s.leg });
      if (!telling(s, p)) return;
      // ほかの人も見ている。気づくのは、その人の wait 秒あと。だれかの前にもう立っていれば動かない
      for (const o of s.others) {
        if (!passed(from + o.wait) || o.to === i || telling(s, s.seats[o.to])) continue;
        if (Math.abs(o.x - i) > 3.2 || taken(s, i) || (!s.sat && near(s.me.to, i))) continue;
        o.to = i;
      }
    });
    if (s.t >= LEG) {
      s.phase = 'halt';
      s.t = 0;
      s.up = s.seats.map((p) => !!p && p.to === s.leg);
      out.push({ what: 'arrive', at: s.leg });
    }
    return out;
  }

  if (passed(RISE)) s.up.forEach((u, i) => u && out.push({ what: 'rise', seat: i }));
  if (passed(FREE)) {
    s.up.forEach((u, i) => {
      if (!u) return;
      const p = s.seats[i];
      s.seen.push({ id: p.id, has: p.has, at: s.leg });
      s.seats[i] = null;
      out.push({ what: 'left', seat: i, who: p });
    });
  }
  if (s.t >= FREE) {
    // すわる: 前にいる人が、いつも先
    s.seats.forEach((p, i) => {
      if (p) return;
      if (!s.sat && near(s.me.x, i) && s.me.to === i) {
        s.sat = s.leg;
        s.seat = i;
        s.over = !s.peek;
        s.seats[i] = { id: 'me', to: MINE, way: 'stay' };
        out.push({ what: 'mine', seat: i, at: s.leg });
        return;
      }
      const o = s.others.find((v) => near(v.x, i));
      if (o) sit(i, { id: o.id, to: MINE, way: 'stay' }, out, o);
    });
    // 空いた席へ、急ぐ
    if (!s.over && passed(FREE + 0.3)) {
      for (const o of s.others) {
        if (o.calm) continue;
        const i = s.seats.map((p, k) => (p ? 99 : Math.abs(k - o.x))).reduce((m, d, k, a) => (d < a[m] ? k : m), 0);
        if (!s.seats[i] && Math.abs(i - o.x) <= 3.2 && !s.others.some((v) => v !== o && v.to === i)) o.to = i;
      }
    }
    if (!s.over && passed(BOARD)) {
      const on = [...(s.plan.board?.[s.leg] ?? [])];
      s.seats.forEach((p, i) => {
        if (!p && on.length) sit(i, { ...on.shift() }, out);
      });
      for (const o of s.plan.stand?.[s.leg] ?? []) {
        const free = [0, 5, 1, 4, 2, 3].find((i) => !taken(s, i) && (s.sat || (!near(s.me.to, i) && !near(s.me.x, i))));
        if (free !== undefined && s.others.length < 3) s.others.push({ id: o.id, x: free, to: free, wait: o.wait });
      }
      out.push({ what: 'board' });
    }
  }
  function sit(i, p, list, o) {
    s.seats[i] = p;
    if (o) s.others.splice(s.others.indexOf(o), 1);
    list.push({ what: 'sit', seat: i, who: p, stood: !!o });
  }
  if (!s.over && s.t >= HALT) {
    s.leg++;
    s.phase = 'ride';
    s.t = 0;
    if (s.leg > MINE) s.over = true;
    out.push({ what: s.over ? 'end' : 'go' });
  }
  if (!s.over && s.phase === 'ride' && s.leg === MINE && s.t === 0) {
    // 次は自分の駅。もう、すわっても同じ
    s.over = true;
    out.push({ what: 'end' });
  }
  return out;
}
/** その日の点: すわって乗った駅の数。うす目で見ていると、半分しか休めない */
export const rest = (stops, peek) => (peek ? Math.ceil(stops / 2) : stops);
export const points = (s) => (s.sat ? rest(MINE - s.sat, s.peek) : 0);
/** すわったあと、ねむらずに見ている。時間は、また動きだす */
export function peek(s) {
  s.peek = true;
  s.over = false;
}

/* ---- 持ちものが、行き先を言う ---- */
export const THINGS = {
  kago: 1, pan: 1, randoseru: 2, helmet: 3, hana: 4, omutsu: 4, fuutou: 5, sao: 6, trunk: 7,
};

/** 別の車両の5日間。降りる駅は人ごとに決まっていて、いつもとちがう物を持つ日だけ、その物の駅で降りる */
export const POOL = ['ichiba', 'gaku', 'kouba', 'kango', 'kencho', 'tsuri', 'obaa', 'cello', 'kid', 'sara', 'aka', 'megane'];
export function makeWeek(seed) {
  const r = mulberry(seed * 2654435761 + 17);
  const mix = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const who = mix(POOL).slice(0, 10);
  const stops = [1, 2, 2, 3, 3, 4, 5, 6, 8, 8];
  // 早く降りる人ほど、したくが見えない。見ていて分かるのは、遠くまで乗る人
  const ways = [...mix(['sleep', 'sleep', 'late', 'late', 'sign']), ...mix(['sign', 'early', 'fidget']), 'stay', 'stay'];
  const cast = who.map((id, i) => ({ id, to: stops[i], way: ways[i] }));
  const days = [];
  for (let d = 0; d < 5; d++) {
    let seats;
    do {
      const early = mix(cast.filter((p) => p.to <= 3)).slice(0, 3);
      const rest = mix(cast.filter((p) => !early.includes(p))).slice(0, 3);
      seats = mix([...early, ...rest]).map((p) => ({ ...p }));
      if (d > 0 && r() < 0.7) {
        const p = seats[Math.floor(r() * SEATS)];
        const has = mix(Object.keys(THINGS))[0];
        if (THINGS[has] !== p.to) Object.assign(p, { has, to: THINGS[has] === 7 ? 8 : THINGS[has], way: p.way === 'fidget' || p.way === 'stay' ? 'late' : p.way });
      }
    } while (Math.min(...seats.map((p) => p.to)) > 2 || seats.filter((p) => p.to <= 3).length < 3);
    const first = seats.map((p, i) => [p.to, i]).sort((a, b) => a[0] - b[0]);
    // 立っている2人も、日がたつと覚える
    const smart = d >= 1 ? first[0][1] : Math.floor(r() * SEATS);
    // 日がたつと、2ばんめに早い人の前にも、もう人がいることがある
    const second = d >= 2 && r() < 0.6 ? first[1][1] : -1;
    const keep = second < 0 ? first[1][1] : first[2][1];
    const other = second >= 0 ? second : mix([0, 1, 2, 3, 4, 5].filter((i) => i !== smart && i !== keep))[0];
    const third = mix([0, 1, 2, 3, 4, 5].filter((i) => i !== smart && i !== other && i !== keep))[0];
    const me = mix([0, 1, 2, 3, 4, 5].filter((i) => i !== smart && i !== other && i !== third && i !== keep))[0];
    days.push({
      seats, me,
      others: [{ id: 'r1', at: smart, wait: 0.5 }, { id: 'r2', at: other, wait: 0.8 }, ...(d >= 2 ? [{ id: 'r4', at: third, wait: 0.7 }] : [])],
      board: { 1: [ON(8)], 2: [ON(8)], 3: [ON(8), ON(8)], 4: [ON(8)], 5: [ON(8)] },
      stand: { 1: [{ id: 'r3', wait: 0.7 }], 2: [{ id: 'r4', wait: 0.7 }], 3: [{ id: 'r3', wait: 0.7 }] },
    });
  }
  return { cast, days };
}
const ON = (to) => ({ id: 'new', to, way: 'stay' });

/* ---- はじめの1週間 ---- */
const P = (id, to, way, has) => ({ id, to, way, ...(has ? { has } : {}) });
const more = {
  board: { 1: [ON(8)], 2: [ON(8)], 3: [ON(8)], 4: [ON(8)], 5: [ON(8)] },
  stand: { 1: [{ id: 'r3', wait: 0.8 }], 2: [{ id: 'r4', wait: 0.8 }] },
};
const r1 = (at) => ({ id: 'r1', at, wait: 0.7 });
const r2 = (at) => ({ id: 'r2', at, wait: 1 });
export const WEEK = [
  { seats: [P('hon', 8, 'stay'), P('kouba', 3, 'late'), P('ichiba', 1, 'sign', 'kago'), P('gaku', 2, 'sleep'), P('tsuri', 6, 'sign', 'sao'), P('kencho', 5, 'fidget')], others: [r1(2)], me: 5, ...more },
  { seats: [P('kencho', 5, 'fidget'), P('obaa', 4, 'early'), P('hon', 8, 'stay'), P('cello', 5, 'sleep'), P('ichiba', 1, 'sign', 'kago'), P('sara', 3, 'sign')], others: [r1(4), r2(0)], me: 2, ...more },
  { seats: [P('kouba', 5, 'late', 'fuutou'), P('gaku', 2, 'sleep'), P('hon', 8, 'stay'), P('sara', 3, 'sign'), P('kencho', 5, 'fidget'), P('tsuri', 4, 'sign', 'hana')], others: [r1(1), r2(4)], me: 2, ...more },
  { seats: [P('ichiba', 8, 'stay', 'trunk'), P('gaku', 5, 'sign', 'fuutou'), P('hon', 8, 'stay'), P('aka', 1, 'late', 'pan'), P('kencho', 5, 'fidget'), P('tsuri', 4, 'sign', 'hana')], others: [r1(0), r2(1)], me: 5, ...more },
  { seats: [P('gaku', 2, 'sleep'), P('kouba', 4, 'late', 'omutsu'), P('hon', 8, 'stay'), P('kencho', 5, 'sign', 'hon'), P('tsuri', 6, 'sign', 'sao'), P('obaa', 6, 'early', 'sao')], others: [r1(0), r2(3)], me: 2, ...more },
];
/** その日、いちばん早くすわれる駅（あいているつり革のうち） */
export const earliest = (day) => Math.min(...day.seats.filter((p, i) => !day.others.some((o) => o.at === i)).map((p) => p.to), MINE);
