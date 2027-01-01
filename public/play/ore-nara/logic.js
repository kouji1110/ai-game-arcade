/*
 * 「俺ならこうする」の、会場の計算。画面のことは何も知らない。
 * 客は1人ずつ、来て、ならんで、待ちきれなくなると帰る。同じ番号の客は、だれが運営しても同じ時刻に同じ気持ちで来る。
 * 案（plan）は、stages.js の plans。よいことと、裏目が、どちらも数字で書いてある。
 */
import { dress } from './dress.js';
export const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const CLOSE = 60;
export const STEP = 0.1;
/** 係が別の持ち場に着くまで */
export const RUN = 2.5;
const WALK = 2.2;

/** 客。ここで引いたさいころは、案によって変わらない */
function crowd(stage) {
  const r = rng(stage.seed);
  const wave = stage.wave;
  return Array.from({ length: stage.guests }, (_, id) => {
    // 波: [何秒から, 何秒まで, 重さ]
    let u = r() * wave.reduce((n, w) => n + w[2], 0);
    const w = wave.find((v) => (u -= v[2]) <= 0) ?? wave[wave.length - 1];
    return { id, at: w[0] + r() * (w[1] - w[0]), wait: stage.patience[0] + r() * (stage.patience[1] - stage.patience[0]), luck: [r(), r(), r(), r(), r(), r()], pace: 0.8 + r() * 0.4, look: r() };
  }).sort((p, q) => p.at - q.at);
}

/** 案を通したあとの、持ち場ごとの係の数（運営の置き方） */
export function posts(stage, picks = []) {
  const plans = picks.map((id) => stage.plans.find((p) => p.id === id));
  return Object.fromEntries(stage.spots.map((s) => [s.id, Math.max(0, (s.staff ?? 0) + plans.reduce((n, p) => n + (p.does.staff?.[s.id] ?? 0), 0))]));
}
/**
 * その日の事件を2つ引く。まだ見ていないもの（met にないもの）が先。時刻も少し動く。
 * 運営にも同じ2つが起きるので、くらべかたは変わらない。
 */
export function deal(stage, r, met = []) {
  const pool = [...stage.troubles, ...stage.more].map((v) => ({ v, k: r() + (met.includes(v.id) ? 1 : 0) })).sort((p, q) => p.k - q.k).slice(0, 2);
  if (r() < 0.5) pool.reverse();
  return pool.map(({ v }, i) => ({ ...v, t: Math.round(stage.troubles[i].t + r() * 6 - 3) }));
}
/** 答えのつづきが起きるまで */
const LATER = 12;
/** troubles: その日の事件（なければ、客として見た2つ）, place: 係の置き方, answers: 事件での答え（順番どおり）, by: 事件の名前ごとの答え。どれもなければ、運営と同じ */
export function open(stage, picks = [], { place = null, answers = null, by = null, ask = false, troubles = stage.troubles } = {}) {
  const plans = picks.map((id) => stage.plans.find((p) => p.id === id));
  const all = (key) => plans.flatMap((p) => (p.does[key] ? [p.does[key]] : []));
  const spots = {};
  for (const s of stage.spots) {
    const staff = (place ?? posts(stage, picks))[s.id];
    spots[s.id] = {
      id: s.id, staff: Math.max(0, staff), fixed: (s.fixed ?? 0) + all('fixed').reduce((n, v) => n + (v[s.id] ?? 0), 0), time: s.time * all('time').reduce((n, v) => n * (v[s.id] ?? 1), 1),
      room: s.room + all('room').reduce((n, v) => n + (v[s.id] ?? 0), 0), blocks: s.blocks, helps: s.helps, queue: [], at: [], worst: 0,
    };
  }
  const guests = crowd(stage).map((g) => ({ ...g, state: 'coming', step: 0, left: g.wait * all('patience').reduce((n, v) => n * v, 1), waited: 0, sour: null, why: null, spot: null, until: 0, route: null }));
  const later = all('later')[0];
  if (later) for (const g of guests) if (g.luck[5] < later.share) g.at += later.by;
  if (later) guests.sort((p, q) => p.at - q.at);
  // 店の品が変わる案なら、看板と事件の言葉も
  const look = dress(stage, picks);
  return { stage: look.stage, word: look.word, dressed: look.trouble, plans, picks, spots, guests, t: 0, running: [], done: 0, happy: 0, gone: 0, cries: [], over: false, moves: 0, troubles: (troubles ?? []).map(look.trouble), answers: [...(answers ?? [])], by, hit: null, ask, waiting: null, slow: [], away: [], told: 0, turned: 0, all };
}

const say = (day, g, why) => { day.cries.push({ t: day.t, g: g.id, why, spot: g.spot }); if (day.cries.length > 400) day.cries.shift(); };
function leave(day, g, why) {
  g.state = 'angry';
  g.why = why;
  g.until = day.t;
  day.gone++;
  say(day, g, why);
}
function finish(day, g) {
  g.until = day.t;
  if (g.sour) { g.why = g.sour; g.state = 'angry'; day.gone++; say(day, g, g.sour); } else { g.state = 'happy'; day.happy++; }
}
function routeOf(day, g) {
  const base = day.all('route')[0] ?? day.stage.route;
  return base.filter((s) => !(day.stage.some?.[s] !== undefined && g.luck[4] > day.stage.some[s]));
}
function next(day, g) {
  g.step++;
  if (g.step >= g.route.length) return finish(day, g);
  // お金はあと、の日に、払わずに帰る人
  for (const v of day.all('skip')) if (v.spot === g.route[g.step] && g.luck[1] < v.p) return leave(day, g, v.why);
  g.state = 'walk';
  g.from = g.spot;
  g.spot = g.route[g.step];
  g.until = day.t + WALK;
}

/** 混みぐあい: 1人の係が、何人の列を持っているか */
export const load = (s) => (s.staff + s.fixed ? s.queue.length / (s.staff + s.fixed) : s.queue.length ? 99 : 0);
/** 呼ばれたら走る人は、いちばんひまな持ち場から出る */
export function spare(day, to) {
  const from = Object.values(day.spots).filter((s) => s.id !== to && s.staff > 0 && !(s.staff + s.fixed === 1 && s.queue.length));
  return from.sort((p, q) => load(p) - load(q) || q.staff - p.staff)[0]?.id ?? null;
}
export function call(day, to) {
  const from = spare(day, to);
  if (!from || day.over) return null;
  day.spots[from].staff--;
  day.running.push({ from, to, at: day.t, until: day.t + RUN });
  day.moves++;
  return from;
}

/** 事件への答え。すぐに効く */
export function answer(day, i) {
  const trouble = day.troubles[day.told], { does, then } = trouble.choices[i];
  day.answers[day.told] = i;
  day.told++;
  day.waiting = null;
  if (then) { const at = day.t + LATER, k = day.troubles.findIndex((v, j) => j >= day.told && v.t > at); day.troubles.splice(k < 0 ? day.troubles.length : k, 0, { ...day.dressed(day.stage.after[then]), t: at, mine: true }); }
  const spot = (id) => day.spots[id], here = (g) => !['happy', 'angry'].includes(g.state);
  // 画面で見せるための記録: いつ、だれに、どう効いたか
  const hit = (day.hit = { t: day.t, calm: does.calm ?? 0, hurt: 0, soon: 0, left: 0 });
  for (const v of does.slow ?? []) day.slow.push({ spot: v.spot, by: v.by, at: day.t, until: day.t + v.for });
  if (does.away) {
    // 頼んだ持ち場にいなければ、いちばん多い所から
    let left = does.away.n;
    for (const s of [spot(does.away.from), ...Object.values(day.spots).sort((p, q) => q.staff - p.staff)]) while (left > 0 && s?.staff > 0) { s.staff--; left--; day.away.push({ to: s.id, until: day.t + does.away.for }); }
  }
  if (does.calm) for (const g of day.guests) if (here(g)) g.left += does.calm;
  if (does.leave) for (const id of spot(does.leave.spot).queue.slice()) { const g = day.guests.find((v) => v.id === id); if (g.luck[3] < does.leave.p) { spot(does.leave.spot).queue.splice(spot(does.leave.spot).queue.indexOf(id), 1); hit.left++; leave(day, g, does.leave.why); } }
  if (does.sour) for (const g of day.guests) if (!g.sour && here(g) && g.luck[2] < does.sour.p) { g.sour = does.sour.why; g.hurt = true; hit[g.state === 'coming' ? 'soon' : 'hurt']++; }
}
export function tick(day) {
  if (day.over || day.waiting) return;
  const trouble = day.troubles[day.told];
  if (trouble && day.t >= trouble.t) {
    if (day.ask && day.answers[day.told] === undefined) { day.waiting = trouble; return; }
    answer(day, day.answers[day.told] ?? day.by?.[trouble.id] ?? trouble.usual);
  }
  day.t = Math.round((day.t + STEP) * 10) / 10;
  const { spots } = day;
  day.running = day.running.filter((m) => (day.t < m.until ? true : (spots[m.to].staff++, false)));
  day.away = day.away.filter((m) => (day.t < m.until ? true : (spots[m.to].staff++, false)));
  day.slow = day.slow.filter((m) => day.t < m.until);
  const blocked = new Set(Object.values(spots).filter((s) => s.blocks && s.queue.length > s.room).map((s) => s.blocks));
  for (const g of day.guests) {
    if (g.state === 'coming') {
      if (day.t < g.at) continue;
      g.route = routeOf(day, g);
      const cap = day.all('cap')[0];
      const no = day.all('refuse').find((v, i) => g.luck[i % 2 ? 3 : 0] < v.p);
      g.spot = g.route[0];
      if (cap && day.turned >= cap.n) { leave(day, g, cap.why); continue; }
      day.turned++;
      if (no) { leave(day, g, no.why); continue; }
      for (const [i, v] of day.all('sour').entries()) if (!g.sour && g.luck[2 - (i % 2)] < v.p) g.sour = v.why;
      g.state = 'walk';
      g.until = day.t + WALK;
    } else if (g.state === 'walk' && day.t >= g.until) {
      g.state = 'queue';
      spots[g.spot].queue.push(g.id);
    } else if (g.state === 'served' && day.t >= g.until) {
      const s = spots[g.spot];
      s.at.splice(s.at.indexOf(g.id), 1);
      next(day, g);
    }
  }
  const byId = (day.byId ??= new Map(day.guests.map((g) => [g.id, g])));
  for (const s of Object.values(spots)) {
    s.blocked = blocked.has(s.id);
    s.worst = Math.max(s.worst, s.queue.length);
    let hands = s.staff + s.fixed;
    // 手伝いの持ち場（はがす係）は、客を持たず、となりを速くする
    const help = Object.values(spots).filter((v) => v.helps === s.id).reduce((n, v) => n * 0.78 ** v.staff, 1);
    for (hands -= s.at.length; hands > 0 && s.queue.length; hands--) {
      const g = byId.get(s.queue.shift());
      g.state = 'served';
      g.until = day.t + s.time * help * day.slow.reduce((n, m) => (m.spot === s.id ? n * m.by : n), 1) * g.pace * (s.blocked ? 1.7 : 1);
      s.at.push(g.id);
    }
    for (const id of [...s.queue]) {
      const g = byId.get(id);
      g.left -= STEP;
      g.waited += STEP;
      if (g.left > 0) continue;
      s.queue.splice(s.queue.indexOf(id), 1);
      leave(day, g, `wait:${s.id}`);
    }
  }
  const busy = day.guests.some((g) => g.state === 'served' || g.state === 'walk' || g.state === 'queue' || g.state === 'coming');
  if (day.t >= CLOSE + 12 || !busy) {
    for (const g of day.guests) if (!['happy', 'angry'].includes(g.state)) leave(day, g, 'close');
    day.over = true;
  }
}
/** 何番めの客まで、同じ時刻にどうだったか、をくらべるための記録 */
/** @param {any} stage @param {string[]} [picks] @param {((day: any) => void) | null} [hand] @param {any} [how] */
export function run(stage, picks = [], hand = null, how = {}) {
  const day = open(stage, picks, how);
  const line = [];
  while (!day.over) {
    if (hand) hand(day);
    tick(day);
    if (Math.round(day.t * 10) % 10 === 0) line.push(day.happy);
  }
  return { day, line, happy: day.happy };
}
/**
 * その日の事件と、自分の答え。by は、運営と同じ答えにしたときより何人多くよろこんだか（係を走らせない同じ日どうしでくらべる）。
 * 答えは順番ではなく名前で引く: 答えが変わると、つづきの事件がなくなって、順番がずれるため。
 */
export function effects(stage, picks, { place = null, troubles, day }) {
  const mine = Object.fromEntries(day.answers.map((a, i) => [day.troubles[i].id, a]));
  const of = (by) => run(stage, picks, null, { place, troubles, by }).happy;
  const plain = of(mine);
  return day.answers.map((a, i) => { const t = day.troubles[i]; return { t, mine: t.choices[a], theirs: t.choices[t.usual], same: a === t.usual, by: a === t.usual ? 0 : plain - of({ ...mine, [t.id]: t.usual }) }; });
}
/** 見て動かす人のまね: ときどき、いちばん混んだ所へ1人よぶ */
export const careful = (every = 3) => {
  let at = 1;
  return (day) => {
    if (day.t < at) return;
    at = day.t + every;
    const worst = Object.values(day.spots).filter((s) => !s.helps && !day.running.some((m) => m.to === s.id)).sort((p, q) => load(q) - load(p))[0];
    const from = spare(day, worst.id);
    if (from && load(worst) > load(day.spots[from]) * 2 + 2 && !(day.stage.spots.find((s) => s.id === worst.id).alone)) call(day, worst.id);
  };
};
/** 怒って帰った人の、わけの多い順 */
export function reasons(day) {
  const n = {};
  for (const g of day.guests) if (g.state === 'angry') n[g.why] = (n[g.why] ?? 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1]);
}
