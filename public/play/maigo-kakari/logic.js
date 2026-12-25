/*
 * まいごの係。画面のことは何も知らない。
 * 参道は W×H の1枚（奥が y=0、鳥居が y=H）。人ごみは、ひとりずつ行き先を持って歩き、ぶつかると押す。
 * つないだ手は、のびる。HOLD より長いと はりつめ、SNAP まで のびると はなれる。はなれた子は、列のまま その場に残る。
 */
export const W = 20;
export const H = 32;
export const REST = 1.15; // 手と手のふつうの間
export const HOLD = 1.7;
export const SNAP = 2.45;
const YOU = 4.1; // 係の いちばん速い足
const KID = 4.5; // 引かれている子の いちばん速い足
export const HATS = ['#ffc21a', '#5cc8c0', '#ff9db8', '#9fd45a', '#ffffff', '#f58a3c'];

/** 子どもの くせ。どれも、いつも同じ。 */
export const KINDS = {
  futsu: { r: 0.42, name: 'ふつうの子' },
  ame: { r: 0.42, name: '屋台で 止まる子' }, // 屋台の前で1回だけ足が止まる
  naku: { r: 0.42, name: '泣く子' }, // まわりの人がよける
  hashiru: { r: 0.42, name: '走る子' }, // 右へ左へひっぱる
  futago: { r: 0.42, name: 'ふたご' }, // いつも2人で、手をつないで待っている
  nemui: { r: 0.42, name: 'ねむい子' }, // 立ち止まっていると、ねてしまう
  otona: { r: 0.62, name: '大人' }, // 押されない。おそい
};

/** 夕方から0時まで。flow は人の流れ、crowd は人の数、need は めあての人数。 */
export const STAGES = [
  { name: '屋台のしたく', time: 75, from: 17 * 60, to: 17 * 60 + 30, crowd: 46, need: 6, flow: 'sparse', kinds: ['futsu'] },
  { name: '行く人、帰る人', time: 80, from: 19 * 60, to: 19 * 60 + 40, crowd: 96, need: 9, flow: 'two', kinds: ['futsu', 'futsu', 'ame'] },
  { name: '横から甘酒', time: 80, from: 20 * 60 + 30, to: 21 * 60, crowd: 98, need: 8, flow: 'cross', kinds: ['futsu', 'ame', 'naku'] },
  { name: 'たいこが鳴ると', time: 85, from: 21 * 60 + 40, to: 22 * 60 + 10, crowd: 118, need: 9, flow: 'drum', kinds: ['futago', 'naku', 'futsu', 'hashiru', 'ame'] },
  { name: '終電の人たち', time: 85, from: 22 * 60 + 50, to: 23 * 60 + 20, crowd: 128, need: 10, flow: 'rush', kinds: ['otona', 'nemui', 'hashiru', 'futago', 'naku', 'ame'] },
  { name: '0時まで', time: 90, from: 23 * 60 + 45, to: 24 * 60, crowd: 150, need: 11, flow: 'midnight', kinds: ['futsu', 'hashiru', 'futago', 'naku', 'nemui', 'ame', 'otona'] },
];
/** 0時の鐘のあと、みんなが空を見あげて止まる秒 */
export const STILL = 12;
export const TENT = { x: 10, y: 27.4, r: 2.1 };
/** 屋台: 左右の はしに、3つずつ。x は道のほうの はし */
export const STALLS = [5.5, 12.5, 19.5].flatMap((y) => [{ x: 2.2, y, side: -1 }, { x: W - 2.2, y, side: 1 }]);
const TREES = { cross: [{ x: 10, y: 9, r: 1.1 }], drum: [{ x: 10, y: 5, r: 1.5 }], midnight: [{ x: 10, y: 10.5, r: 1.1 }] };
export const LEFT = 2.6; // 歩ける はば

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lengthOf = (st) => st.time + (st.flow === 'midnight' ? STILL : 0);

export function begin(n, seed = 1) {
  const st = STAGES[n];
  const g = {
    n, st, t: 0, over: false, random: rng(seed * 97 + n * 13 + 5), home: 0, most: 0, made: 0, came: 0, broke: 0, met: false,
    you: { x: TENT.x, y: TENT.y - 3.4, vx: 0, vy: 0, r: 0.5, step: 0, face: 1 },
    line: [], // 係のすぐ後ろから順に
    lost: [], // 手のはなれた列。[[子, 子], [子]]
    folk: [], going: [], safe: [], events: [], posts: TREES[st.flow] ?? [], beat: 0, drum: 0,
  };
  for (let i = 0; i < st.crowd; i++) g.folk.push(person(g, true));
  // 係とおなじ色の えりまきの人が、どの時刻にも ひとり。だれのことも言わない
  g.folk.push(Object.assign(person(g, true), { mother: true, look: 0, x: 4.4 + g.random() * 2, y: 3 + g.random() * 4 }));
  for (let i = 0; i < 3; i++) arrive(g);
  return g;
}

/** 人をひとり。行く人は左、帰る人は右を歩く（日本の歩道のくせ）。 */
function person(g, anywhere) {
  const q = g.random;
  const st = g.st;
  let way = q() < 0.55 ? 'go' : 'back';
  if (st.flow === 'cross' && q() < 0.34) way = q() < 0.5 ? 'east' : 'west';
  if (st.flow === 'rush') way = q() < 0.72 ? 'back' : 'go';
  if (st.flow === 'midnight') way = q() < 0.72 ? 'go' : 'back';
  const mid = st.flow === 'rush' ? 8 : st.flow === 'midnight' ? 12 : 10;
  const p = { way, r: 0.44 + q() * 0.1, pace: 1.25 + q() * 0.75, look: Math.floor(q() * 12), vx: 0, vy: 0, step: q() * 6, stuck: 0, lane: 0, face: 1 };
  if (st.flow === 'rush' && way === 'back') p.pace += 0.9;
  if (way === 'go' || way === 'back') {
    p.lane = way === 'go' ? 3.4 + q() * (mid - 3.9) : mid + 0.5 + q() * (W - 3.9 - mid);
    if (st.flow === 'sparse') p.lane = 3.6 + q() * (W - 7.2);
    p.x = p.lane;
    p.y = anywhere ? 1 + q() * (H - 2) : way === 'go' ? H + 0.8 : -0.8;
  } else {
    p.lane = 13.5 + q() * 6; // 甘酒の行き来はまんなかを横ぎる
    p.y = p.lane;
    p.x = anywhere ? 3 + q() * (W - 6) : way === 'east' ? LEFT : W - LEFT;
  }
  return p;
}

/** まいごがひとり。人の少ないすきまではなく、道のどこにでも。 */
function arrive(g) {
  const q = g.random;
  const id = g.made++;
  const kind = g.st.kinds[g.came++ % g.st.kinds.length];
  let spot = { x: 10, y: 8 };
  for (let k = 0; k < 12; k++) {
    spot = { x: 3.6 + q() * (W - 7.2), y: 2.4 + q() * 15 };
    const near = [g.you, ...g.line, ...g.lost.flat(), ...g.posts].some((o) => Math.hypot(o.x - spot.x, o.y - spot.y) < 4);
    if (!near) break;
  }
  const kid = { id, kind, hat: id % HATS.length, ...spot, vx: 0, vy: 0, r: KINDS[kind].r, grace: 0, pull: 0, wait: 0, seen: [], step: q() * 6, since: g.t, face: 1, phase: q() * 6 };
  g.lost.push(kind === 'futago' ? [kid, { ...kid, id: g.made++, seen: [], x: spot.x + (spot.x > 10 ? -REST : REST), face: -1 }] : [kid]);
  g.events.push({ type: 'cry', ...spot });
}

const clampX = (p) => {
  if (p.x < LEFT + p.r) (p.x = LEFT + p.r), (p.vx = Math.max(0, p.vx));
  if (p.x > W - LEFT - p.r) (p.x = W - LEFT - p.r), (p.vx = Math.min(0, p.vx));
};

/** 1こま。want は 係の行きたい向き（長さ 0〜1）。 */
export function tick(g, dt, want) {
  if (g.over) return;
  g.t += dt;
  const st = g.st;
  const frozen = st.flow === 'midnight' && g.t >= st.time;
  if (frozen && !g.frozen) {
    g.frozen = true;
    g.events.push({ type: 'midnight' });
  }
  // たいこ: 8秒ごとに鳴り、2.6秒のあいだ、みんなが奥へ かけよる
  if (st.flow === 'drum') {
    const k = (g.t + 3) % 8;
    if (k < dt) g.events.push({ type: 'drum' });
    g.drum = k < 2.6 ? 1 : 0;
    if (k > 6.8 && k - dt <= 6.8) g.events.push({ type: 'ready' });
  }

  const you = g.you;
  const m = Math.hypot(want.x, want.y);
  const s = m > 1 ? 1 / m : 1;
  // 後ろの子に ひっぱられるぶん、係も おそくなる
  const drag = g.line[0] ? Math.max(0, (g.line[0].pull - HOLD) / (SNAP - HOLD)) * 0.35 : 0;
  steer(you, want.x * s * YOU * (1 - drag), want.y * s * YOU * (1 - drag), 14, dt);

  // つないだ列
  let ahead = you;
  for (const kid of g.line) {
    follow(g, kid, ahead, dt);
    ahead = kid;
  }
  // はなれた列: 先頭は立ちすくむ。後ろは手をつないだまま
  for (const group of g.lost) {
    group.forEach((kid, i) => {
      if (i === 0) steer(kid, 0, 0, 5, dt);
      else follow(g, kid, group[i - 1], dt);
    });
  }
  // テントへ かけこむ子
  for (const kid of g.going) {
    kid.wait -= dt;
    if (kid.wait > 0) continue;
    const dx = TENT.x - kid.x;
    const dy = TENT.y + 0.4 - kid.y;
    const d = Math.hypot(dx, dy);
    steer(kid, (dx / d) * 7, (dy / d) * 7, 20, dt);
    if (d < 0.7) {
      kid.gone = true;
      g.home++;
      g.safe.push({ kind: kid.kind, hat: kid.hat });
      g.events.push({ type: 'home', kind: kid.kind, n: g.home, x: kid.x, y: kid.y });
    }
  }
  g.going = g.going.filter((k) => !k.gone);

  // 人ごみ
  const pals = [...g.line, ...g.lost.flat()];
  const criers = pals.filter((k) => k.kind === 'naku');
  for (const p of g.folk) {
    let vx = 0;
    let vy = 0;
    if (!frozen) {
      const dir = p.way === 'go' ? -1 : p.way === 'back' ? 1 : 0;
      if (dir) {
        vy = dir * p.pace;
        vx = Math.max(-0.7, Math.min(0.7, (p.lane - p.x) * 0.5));
        if (g.drum && p.way === 'go') (vy *= 2.5), (vx += (10 - p.x) * 0.32);
        if (st.flow === 'midnight' && st.time - g.t < 12 && p.way === 'back') vy *= 0.4;
      } else {
        vx = (p.way === 'east' ? 1 : -1) * p.pace * 1.1;
        vy = (p.lane - p.y) * 0.5;
      }
      if (p.mother) (vx *= 0.8), (vy *= 0.55);
    }
    for (const k of criers) {
      const dx = p.x - k.x;
      const dy = p.y - k.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 2.7 && d > 0.01) (vx += (dx / d) * (2.7 - d) * 3), (vy += (dy / d) * (2.7 - d) * 3);
    }
    steer(p, vx, vy, 6, dt);
  }

  const all = [you, ...pals, ...g.folk];
  shove(g, all);
  for (const p of g.folk) links(g, p, dt);
  for (const p of all) {
    for (const o of g.posts) {
      const dx = p.x - o.x;
      const dy = p.y - o.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const gap = o.r + p.r - d;
      if (gap > 0) {
        p.x += (dx / d) * gap;
        p.y += (dy / d) * gap;
        // まるい物を、よけて回る
        if (p.way) p.x += (dx >= 0 ? 1 : -1) * dt * 0.9;
        else if (p !== you) {
          // 手を引かれている子は、近いほうから まわりこむ。引っかかったままにしない
          const side = (p.vy * dx - p.vx * dy >= 0 ? 1 : -1) * Math.min(3.4, Math.hypot(p.vx, p.vy)) * dt;
          p.x -= (dy / d) * side;
          p.y += (dx / d) * side;
        }
      }
    }
  }
  // テントには、人ごみは入らない
  for (const p of g.folk) {
    const dx = p.x - TENT.x;
    const dy = (p.y - TENT.y) * 1.25;
    const d = Math.hypot(dx, dy) || 0.01;
    if (d < 2.5) (p.x += (dx / d) * (2.5 - d)), (p.y += (dy / d) * (2.5 - d) * 0.6), (p.x += (dx >= 0 ? 1 : -1) * dt);
  }
  you.y = Math.max(1.2, Math.min(H - 1, you.y));
  clampX(you);
  for (const k of pals) {
    k.y = Math.max(1, Math.min(H - 0.8, k.y));
    clampX(k);
  }
  for (const p of g.folk) {
    clampX(p);
    p.step += Math.hypot(p.vx, p.vy) * dt;
    if (Math.abs(p.vx) > 0.4) p.face = Math.sign(p.vx);
    const out = p.y < -1 || p.y > H + 1 || (p.way === 'east' && p.x > W - LEFT - 0.8) || (p.way === 'west' && p.x < LEFT + 0.8);
    if (out && p.mother) p.way = p.way === 'go' ? 'back' : 'go', (p.y = Math.max(-0.9, Math.min(H + 0.9, p.y)));
    else if (out && !frozen) Object.assign(p, person(g, false));
  }
  for (const p of [you, ...pals]) {
    p.step += Math.hypot(p.vx, p.vy) * dt;
    if (Math.abs(p.vx) > 0.5) p.face = Math.sign(p.vx);
  }

  snap(g, dt);
  pick(g);
  const mum = g.folk.at(-1);
  if (!g.met && mum.mother && Math.hypot(mum.x - you.x, mum.y - you.y) < 1.5) {
    g.met = true;
    g.events.push({ type: 'mother', x: mum.x, y: mum.y });
  }

  // 列の だれかが 輪に入れば、つながっている全員が 着く
  if ([you, ...g.line].some((p) => Math.hypot(p.x - TENT.x, p.y - TENT.y) < TENT.r) && g.line.length) {
    g.line.forEach((k, i) => (k.wait = i * 0.13));
    g.events.push({ type: 'tent', n: g.line.length });
    g.going.push(...g.line);
    g.line = [];
  }

  // つぎの まいご。いつも3人か4人は、どこかにいる
  const loose = g.lost.reduce((n, a) => n + a.length, 0);
  g.beat += dt;
  if (!frozen && ((loose < 3 && g.beat > 2.5) || (loose < 5 && g.beat > 7)) && loose + g.line.length < 14) {
    g.beat = 0;
    arrive(g);
  }
  if (g.t >= lengthOf(st)) {
    g.over = true;
    // テントに かけこんでいる さいちゅうの子は、着いたことにする
    for (const k of g.going) g.home++, g.safe.push({ kind: k.kind, hat: k.hat });
  }
}

function steer(p, vx, vy, grip, dt) {
  const k = Math.min(1, grip * dt);
  p.vx += (vx - p.vx) * k;
  p.vy += (vy - p.vy) * k;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

/** 前の人に、手をひかれて歩く。 */
function follow(g, kid, ahead, dt) {
  const dx = ahead.x - kid.x;
  const dy = ahead.y - kid.y;
  const d = Math.hypot(dx, dy) || 0.01;
  kid.pull = d;
  let top = kid.kind === 'otona' ? 3.5 : KID;
  // 屋台の前で、1つの屋台につき1回だけ止まる
  if (kid.kind === 'ame') {
    const i = STALLS.findIndex((s, n) => !kid.seen.includes(n) && Math.abs(s.y - kid.y) < 1.2 && Math.abs(s.x - kid.x) < 5.2);
    if (i >= 0) {
      kid.seen.push(i);
      kid.wait = 1.1;
      g.events.push({ type: 'want', x: kid.x, y: kid.y });
    }
    if (kid.wait > 0) (kid.wait -= dt), (top = 0.9);
  }
  // ねむい子は、1.6秒 止まっていると ねる。ねたまま、引きずられるように歩く
  if (kid.kind === 'nemui' && g.line.includes(kid)) {
    if (kid.nap > 0) (kid.nap -= dt), (top = 1.5);
    else {
      kid.still = Math.hypot(kid.vx, kid.vy) < 0.8 ? (kid.still ?? 0) + dt : 0;
      if (kid.still > 1.6) (kid.still = 0), (kid.nap = 2.8), g.events.push({ type: 'nap', x: kid.x, y: kid.y });
    }
  }
  const need = Math.max(0, d - REST);
  const v = Math.min(top, need * 7);
  let vx = (dx / d) * v;
  let vy = (dy / d) * v;
  if (kid.kind === 'hashiru') {
    const s = Math.sin(g.t * 2.3 + kid.phase) * 2.6;
    vx += (-dy / d) * s;
    vy += (dx / d) * s;
  }
  steer(kid, vx, vy, 16, dt);
}

/** からだと からだが、ぶつかる。 */
const CELL = 1.25; // いちばん大きい2人が ふれる間より、大きい
const COLS = Math.ceil(W / CELL) + 2;
const ROWS = Math.ceil((H + 4) / CELL) + 2;
const heads = new Int16Array(COLS * ROWS);
function shove(g, all) {
  heads.fill(-1);
  const n = all.length;
  const nexts = new Int16Array(n);
  const cells = new Int16Array(n);
  const mass = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = all[i];
    mass[i] = p === g.you ? 3 : p.kind === 'otona' ? 9 : p.kind ? 0.55 : p.mother ? 0.5 : 1;
    const cx = Math.max(1, Math.min(COLS - 2, Math.floor(p.x / CELL) + 1));
    const cy = Math.max(1, Math.min(ROWS - 2, Math.floor((p.y + 2) / CELL) + 1));
    cells[i] = cy * COLS + cx;
    nexts[i] = heads[cells[i]];
    heads[cells[i]] = i;
  }
  for (let i = 0; i < n; i++) {
    const p = all[i];
    for (let row = -1; row <= 1; row++)
      for (let col = -1; col <= 1; col++) {
        for (let k = heads[cells[i] + row * COLS + col]; k >= 0; k = nexts[k]) {
          if (k <= i) continue;
          const o = all[k];
          const dx = p.x - o.x;
          const dy = p.y - o.y;
          const near = p.r + o.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= near * near) continue;
          const d = Math.sqrt(d2) || 0.01;
          const gap = (near - d) / (d * (mass[i] + mass[k]));
          p.x += dx * gap * mass[k];
          p.y += dy * gap * mass[k];
          o.x -= dx * gap * mass[i];
          o.y -= dy * gap * mass[i];
          // 向かいあった人は、右と左へ よける
          if (p.way && o.way) (p.x += dx >= 0 ? 0.006 : -0.006), (o.x += dx >= 0 ? -0.006 : 0.006);
        }
      }
  }
}

/** つないだ手のところを、人が通ろうとする。手を押しながら、しばらくすると くぐる。 */
function links(g, p, dt) {
  let hit = false;
  const test = (a, b) => {
    if (Math.abs(p.x - a.x) > 3.6 || Math.abs(p.y - a.y) > 3.6) return;
    const lx = b.x - a.x;
    const ly = b.y - a.y;
    const l2 = lx * lx + ly * ly || 0.01;
    const t = ((p.x - a.x) * lx + (p.y - a.y) * ly) / l2;
    if (t < 0.12 || t > 0.88) return;
    const dx = p.x - (a.x + lx * t);
    const dy = p.y - (a.y + ly * t);
    const d = Math.hypot(dx, dy) || 0.01;
    if (d > p.r + 0.1) return;
    hit = true;
    if (p.stuck > 0.55) return; // くぐっている
    const back = (p.r + 0.1 - d) * 0.6;
    p.x += (dx / d) * back;
    p.y += (dy / d) * back;
    // 押された手は、両どなりを 人の行くほうへ はこぶ
    const f = 4.5 * dt;
    if (a !== g.you) (a.x += p.vx * f * (1 - t) * 0.6), (a.y += p.vy * f * (1 - t) * 0.6);
    (b.x += p.vx * f * t * 0.6), (b.y += p.vy * f * t * 0.6);
  };
  let a = g.you;
  for (const b of g.line) test(a, b), (a = b);
  for (const group of g.lost) for (let i = 1; i < group.length; i++) test(group[i - 1], group[i]);
  p.stuck = hit ? p.stuck + dt : Math.max(0, p.stuck - dt * 0.7);
}

/** のびすぎた手は、はなれる。 */
function snap(g, dt) {
  let a = g.you;
  for (let i = 0; i < g.line.length; i++) {
    const k = g.line[i];
    k.grace = Math.max(0, k.grace - dt);
    k.pull = Math.hypot(k.x - a.x, k.y - a.y);
    if (k.pull > SNAP && k.grace <= 0) {
      const rest = g.line.splice(i);
      rest[0].pull = 0;
      rest[0].free = 0.7; // はなれた すぐあとは、つなげない
      rest[0].since = g.t;
      rest[0].torn = true; // いま はなれた列。画面で赤く知らせる
      g.lost.push(rest);
      g.broke++;
      g.events.push({ type: 'snap', x: (k.x + a.x) / 2, y: (k.y + a.y) / 2, n: rest.length, at: i });
      return;
    }
    a = k;
  }
  for (const group of g.lost) {
    group[0].free = Math.max(0, (group[0].free ?? 0) - dt);
    for (let i = 1; i < group.length; i++) {
      const k = group[i];
      k.grace = Math.max(0, k.grace - dt);
      if (Math.hypot(k.x - group[i - 1].x, k.y - group[i - 1].y) > SNAP * 1.15 && k.grace <= 0) {
        const rest = group.splice(i);
        rest[0].free = 0.5;
        rest[0].since = g.t;
        g.lost.push(rest);
        return;
      }
    }
  }
}

/** 列の うしろの子の、あいた手か、係の手が とどいたら、つなぐ。 */
function pick(g) {
  const tail = g.line.at(-1) ?? g.you;
  for (let n = 0; n < g.lost.length; n++) {
    const group = g.lost[n];
    if (group[0].free > 0) continue;
    const head = group[0];
    const byTail = Math.hypot(head.x - tail.x, head.y - tail.y) < 1.55;
    const byYou = group.some((k) => Math.hypot(k.x - g.you.x, k.y - g.you.y) < 1.5);
    if (!byTail && !byYou) continue;
    g.lost.splice(n, 1);
    if (byTail) g.line.push(...group);
    else {
      // 係のすぐ後ろに入る。前からいた列は、その後ろへ。手がとどくまで、少し待つ
      if (g.line[0]) g.line[0].grace = 2.2;
      g.line.unshift(...group);
    }
    for (const k of group) (k.grace = Math.max(k.grace, 1.6)), (k.torn = false);
    g.most = Math.max(g.most, g.line.length);
    g.events.push({ type: 'join', x: head.x, y: head.y, kind: head.kind, n: g.line.length });
    return;
  }
}

/** いちばん はりつめた手（0 = ゆるい、1 = はなれる）。 */
export const strain = (g) => g.line.reduce((m, k) => (k.grace > 0 ? m : Math.max(m, (k.pull - HOLD) / (SNAP - HOLD))), 0);
export const passed = (g) => g.home >= g.st.need;
export const clock = (g) => g.st.from + (g.st.to - g.st.from) * Math.min(1, g.t / g.st.time);
export const hhmm = (min) => `${Math.floor(min / 60) % 24}:${String(Math.floor(min % 60)).padStart(2, '0')}`;

/** 0時の鐘まで、たいこまで、など。負けた回に言う、本当のこと。 */
export function why(g) {
  const out = g.lost.flat().length + g.line.length;
  // 「あと少し」は、本当にテントのそばまで来ていたときだけ
  if (g.line.length) return Math.hypot(g.you.x - TENT.x, g.you.y - TENT.y) < TENT.r + 5 ? `あと少しで、${g.line.length}人が着くところだった。` : `手をつないだ${g.line.length}人は、まだ参道にいる。`;
  if (g.broke >= 3) return `手が${g.broke}回、はなれた。赤い手は止まって待つと、もどる。`;
  return out ? `参道にまだ${out}人。` : '';
}
