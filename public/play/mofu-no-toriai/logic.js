// 毛布の取り合い: one blanket, two sleepers. Pure rules and the opponents' thinking.
// pos[i] is how far row i of the blanket lies towards the left sleeper (-2..2); 0 = half each.
export const ROWS = 7;
export const PARTS = ['かた', 'むね', 'おなか', 'こし', 'ひざ', 'すね', 'あし'];
export const WORTH = [2, 1, 1, 1, 1, 1, 2];
export const REACH = 2;
export const HOURS = 6;
export const PULLS = 4; // pulls in an hour, two each
export const TOTAL = HOURS * PULLS;
export const ROLL = 9; // the move 「寝返り」: the whole blanket, one step, once a night
const PULL = 2;
const GIVE = 1; // cloth: neighbouring rows are never more than one step apart

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where the cat sleeps in each hour. Never the same place twice running. */
export function catRoute(rand) {
  const route = [Math.floor(rand() * ROWS)];
  while (route.length < HOURS) {
    const n = Math.floor(rand() * ROWS);
    if (n !== route.at(-1)) route.push(n);
  }
  return route;
}

/** ねことの夜: 相手はねこ。引かずに、乗る。乗った所はねこの側へ沈んで、つぎに動くまで そこを押さえている。 */
export function catNight() {
  return { ...newNight([]), cat: -1, neko: true, roll: [true, false] };
}
export function newNight(route) {
  return { pos: Array(ROWS).fill(0), grip: [-1, -1], roll: [true, true], score: [0, 0], t: 0, cat: route[0], route, bells: [] };
}
export const isOver = (g) => g.t >= TOTAL;
export const hourOf = (g) => Math.floor(g.t / PULLS);
/** 0 = left, 1 = right. Who pulls first changes every hour, so nobody always has the last word. */
export const turnAt = (t) => ((t % PULLS) + Math.floor(t / PULLS)) % 2;
export const turnOf = (g) => turnAt(g.t);

/** Row i has moved: the rows beside it follow. null when that would move the row under the cat. */
function follow(pos, i, cat) {
  for (const d of [-1, 1]) {
    for (let j = i + d; j >= 0 && j < ROWS; j += d) {
      const n = clamp(pos[j], pos[j - d] - GIVE, pos[j - d] + GIVE);
      if (n === pos[j]) break;
      if (j === cat) return null;
      pos[j] = n;
    }
  }
  return pos;
}

/** The blanket after the move, or the reason it cannot be made: 'cat' | 'grip' | 'end' | 'used' */
export function tryMove(g, m, who = turnOf(g)) {
  const s = who ? -1 : 1;
  if (g.neko && who) {
    if (m === ROLL) return 'used';
    if (m === g.cat) return 'cat';
    if (g.grip[0] === m) return 'grip';
    const pos = g.pos.slice();
    // 丸くなって寝るので、両どなりも沈む
    for (let i = Math.max(0, m - 1); i <= Math.min(ROWS - 1, m + 1); i++) pos[i] = Math.max(-REACH, pos[i] - 1);
    for (const d of [-1, 1]) for (let j = m + 2 * d; j >= 0 && j < ROWS; j += d) pos[j] = clamp(pos[j], pos[j - d] - GIVE, pos[j - d] + GIVE);
    return pos;
  }
  if (m === ROLL) {
    if (!g.roll[who]) return 'used';
    const pos = g.pos.map((v, i) => (i === g.cat ? v : clamp(v + s, -REACH, REACH)));
    if (g.cat >= 0) for (const d of [-1, 1]) for (let j = g.cat + d; j >= 0 && j < ROWS; j += d) pos[j] = clamp(pos[j], pos[j - d] - GIVE, pos[j - d] + GIVE);
    return pos.some((v, i) => v !== g.pos[i]) ? pos : 'end';
  }
  if (m === g.cat) return 'cat';
  if (g.grip[1 - who] === m) return 'grip';
  if (g.pos[m] * s >= REACH) return 'end';
  for (let k = PULL; k > 0; k--) {
    const v = g.pos[m] + s * k;
    if (Math.abs(v) > REACH) continue;
    const pos = g.pos.slice();
    pos[m] = v;
    if (follow(pos, m, g.cat)) return pos;
  }
  return 'cat';
}

export function pointsOf(pos) {
  const p = [0, 0];
  pos.forEach((v, i) => {
    if (v > 0) p[0] += WORTH[i];
    if (v < 0) p[1] += WORTH[i];
  });
  return p;
}

/** Why the night ended as it did: the row that gave `side` most over the other one. { row, times it was theirs at a bell, points } */
export function because(bells, side) {
  const s = side ? -1 : 1;
  const rows = WORTH.map((worth, row) => {
    const times = bells.filter((pos) => pos[row] * s > 0).length;
    const lost = bells.filter((pos) => pos[row] * s < 0).length;
    return { row, times, points: times * worth, over: (times - lost) * worth };
  });
  return rows.reduce((a, b) => (b.over > a.over ? b : a));
}

function after(g, m, pos) {
  const who = turnOf(g);
  const n = { ...g, pos, grip: g.grip.slice(), roll: g.roll.slice(), score: g.score.slice(), t: g.t + 1 };
  if (g.neko && who) {
    if (m !== null && m >= 0) n.cat = m;
  } else n.grip[who] = m < ROWS ? m : -1;
  if (m === ROLL) n.roll[who] = false;
  if (n.t % PULLS === 0) {
    const p = pointsOf(pos);
    n.score = [n.score[0] + p[0], n.score[1] + p[1]];
    n.bells = [...g.bells, pos];
    if (!g.neko) n.cat = g.route[n.t / PULLS] ?? -1;
  }
  return n;
}

/** m: a row, ROLL, or null to let the turn go by. Returns the next state (g is not changed). */
export function play(g, m) {
  if (m === null) return after(g, -1, g.pos);
  const pos = tryMove(g, m);
  return Array.isArray(pos) ? after(g, m, pos) : null;
}

export function moves(g) {
  const list = [];
  for (const m of [0, 1, 2, 3, 4, 5, 6, ROLL]) {
    const pos = tryMove(g, m);
    if (Array.isArray(pos)) list.push(m);
  }
  return list;
}

// ---------- the opponents ----------
function worth(g, w) {
  if (isOver(g)) return (g.score[0] - g.score[1]) * 100;
  let e = (g.score[0] - g.score[1]) * 10 + (g.roll[0] - g.roll[1]) * 6;
  for (let i = 0; i < ROWS; i++) e += (g.pos[i] + Math.sign(g.pos[i]) * 2) * w[i];
  return e;
}
function search(g, depth, w, a = -1e9, b = 1e9) {
  if (depth === 0 || isOver(g)) return worth(g, w);
  const list = moves(g);
  if (!list.length) return search(play(g, null), depth - 1, w, a, b);
  const right = turnOf(g) === 1;
  let best = right ? 1e9 : -1e9;
  for (const m of list) {
    const v = search(play(g, m), depth - 1, w, a, b);
    if (right) {
      best = Math.min(best, v);
      b = Math.min(b, v);
    } else {
      best = Math.max(best, v);
      a = Math.max(a, v);
    }
    if (a >= b) break;
  }
  return best;
}

/** depth: how many pulls ahead they look; slip: how often they pull without looking;
 *  love: what they think each row is worth; snore: every n-th turn of theirs they sleep through. */
export const RIVALS = [
  { id: 'souta', name: 'おとうと', note: 'ねぼけて引く', depth: 1, slip: 0.7, love: WORTH },
  { id: 'misaki', name: 'おねえちゃん', note: '足ばかり取りにくる', depth: 2, slip: 0.1, love: [0, 0, 0, 1, 2, 4, 6] },
  { id: 'papa', name: 'お父さん', note: '強いけど、いびきの間は引かない', depth: 3, slip: 0, love: WORTH, snore: 7 },
  { id: 'baba', name: 'おばあちゃん', note: '60年、毛布を取られていない', depth: 3, slip: 0.12, love: WORTH },
  { id: 'bucho', name: 'カメの部長', note: 'いつ引いたのか、だれも見ていない', depth: 5, slip: 0, love: WORTH },
  { id: 'neko', name: 'ねこ', note: '引かない。のるだけ', depth: 1, slip: 0, love: WORTH },
];

/** The move for whoever's turn it is; null when nothing can be pulled or they are snoring. */
export function choose(g, rival, rand) {
  const list = moves(g);
  if (!list.length) return null;
  const mine = [];
  for (let t = 0; t <= g.t; t++) if (turnAt(t) === turnOf(g)) mine.push(t);
  if (rival.snore && mine.length % rival.snore === 0) return null;
  if (rand() < rival.slip) {
    const rows = list.filter((m) => m !== ROLL);
    return (rows.length ? rows : list)[Math.floor(rand() * (rows.length || list.length))];
  }
  const s = turnOf(g) ? -1 : 1;
  let best = null;
  let top = -Infinity;
  for (const m of list) {
    const v = s * search(play(g, m), rival.depth - 1, rival.love) + rand() * 0.5;
    if (v > top) {
      top = v;
      best = m;
    }
  }
  return best;
}
