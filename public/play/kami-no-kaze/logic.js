/**
 * 坂の参道の1回ぶん。画面のことは何も知らない。くじは使わない: 同じ時に同じ所を吹けば、かならず同じことが起きる。
 *
 * 3段の道（tier 0 が上の社、2 が下の通り）。上と中は右のはし、中と下は左のはしの石段でつながる。
 * 風は GUST の長さだけ、なでた向きに吹く。軽い物は FLY だけ飛んで、道のはしをこえると下の段へ落ちる。上へは飛ばない。
 */
export const W = 390;
export const DT = 1 / 30;
export const GUST = 120;
const BACK = 22;
export const FLY = { hat: 120, wool: 120, cap: 120, paper: 165, news: 165, scarf: 120 };
const FLIGHT = 1.1;
const STEPS = 1.5;
const RUN = 82;
const ON_HEAD = 24;
export const SMELL = 215;
export const stairX = (tier) => (tier === 0 ? W - 22 : 22);

const say = (g, id, text, x, tier) => g.log.push({ t: g.t, id, text, x, tier });
const note = (g, kind, more = {}) => g.log.push({ t: g.t, kind, ...more });

export function begin(stage) {
  const g = { stage, t: 0, winds: [], log: [], over: false, sold: 0, smells: [], met: new Set(), bells: 0 };
  g.people = stage.people.map((p) => ({
    speed: 40, face: 1, ...p, todo: (p.todo ?? []).map((o) => [...o]), mode: p.asleep ? { kind: 'sleep' } : null, step: 0, stair: null, has: null, snowed: false, gone: false, ate: false, went: false, bumped: {},
  }));
  g.items = stage.people.flatMap((p) => (p.item ? [{ id: `${p.id}-${p.item.kind}`, owner: p.id, on: p.id, x: p.x, tier: p.tier, fly: null, burnt: false, ...p.item }] : []));
  g.things = (stage.things ?? []).map((o) => ({ ...o, used: 0 }));
  for (const it of g.items) g.people.find((p) => p.id === it.owner).has = it.id;
  return g;
}
export const who = (g, id) => g.people.find((p) => p.id === id);
export const item = (g, id) => g.items.find((i) => i.id === id);
export const thing = (g, kind) => g.things.find((o) => o.kind === kind);
const holder = (g, it) => (it.on ? who(g, it.on) : null);
const placeOf = (g, it) => holder(g, it) ?? it;

/** What a gust from x in this direction would move at this moment. */
export function reach(g, tier, x, dir) {
  const a = Math.min(x - dir * BACK, x + dir * GUST);
  const b = Math.max(x - dir * BACK, x + dir * GUST);
  // 手に持った紙は、体の前にある
  const inside = (q, i) => {
    const at = q.x + (i?.on && (i.kind === 'paper' || i.kind === 'news') ? q.face * 15 : 0);
    return q.tier === tier && at >= a && at <= b;
  };
  return {
    items: g.items.filter((i) => !i.fly && !i.burnt && !holder(g, i)?.gone && !holder(g, i)?.stair && !holder(g, i)?.boarded && inside(placeOf(g, i), i)),
    things: g.things.filter((o) => inside(o) && (o.kind === 'stall' || o.kind === 'bell' || (o.kind === 'pine' && !o.used))),
  };
}

/** One gust. False when there is no wind left. */
export function blow(g, tier, x, dir, free = false) {
  if (g.over || (!free && g.winds.length >= g.stage.winds)) return false;
  g.winds.push([Math.round(g.t * 1000) / 1000, tier, Math.round(x), dir]);
  const hit = reach(g, tier, x, dir);
  note(g, 'wind', { tier, x, dir, n: hit.items.length + hit.things.length });
  for (const it of hit.items) {
    const from = placeOf(g, it);
    const h = holder(g, it);
    if (h) h.has = null;
    it.on = null;
    loft(g, it, from.x, tier, dir);
    const own = who(g, it.owner);
    if (own && !own.gone && !own.stair && own.mode?.kind !== 'snow') chase(g, own, it.kind);
    if (h && h !== own) say(g, h.id, 'あっ', h.x, h.tier);
  }
  for (const o of hit.things) {
    o.used++;
    o.at = g.t;
    if (o.kind === 'stall') g.smells.push({ t: g.t, x: o.x, tier, dir, done: new Set() });
    if (o.kind === 'bell') {
      g.bells++;
      note(g, 'bell', { x: o.x, tier });
      for (const p of g.people) if (p.mode?.kind === 'sleep') wake(g, p);
    }
    if (o.kind === 'pine') o.falls = g.t + 0.35;
  }
  return true;
}
function wake(g, p) {
  p.mode = null;
  p.asleep = false;
  say(g, p.id, 'んあ？', p.x, p.tier);
}
/** Where a light thing comes down when it is blown from here. */
export function landing(kind, x, tier, dir) {
  const to = x + dir * FLY[kind];
  const open = tier === 0 ? 1 : tier === 1 ? -1 : 0; // どちらのはしから下へ落ちるか
  if (open === dir && (dir > 0 ? to > W - 16 : to < 16)) return { tier: tier + 1, x: dir > 0 ? W - 48 : 48 };
  return { tier, x: Math.max(16, Math.min(W - 16, to)) };
}
function loft(g, it, x, tier, dir) {
  const { tier: t2, x: to } = landing(it.kind, x, tier, dir);
  it.tier = t2;
  it.x = to;
  it.fly = { x0: x, tier0: tier, t0: g.t, long: FLIGHT + (t2 !== tier ? 0.7 : 0) };
  // いぬは、飛んだ物を追う
  for (const d of g.people)
    if (d.dog && !d.stair && !d.gone && d.tier === tier && Math.abs(d.x - x) < 190) {
      d.mode = { kind: 'fetch', item: it.id };
      say(g, d.id, 'ワン！', d.x, d.tier);
    }
}
function chase(g, p, kind) {
  if (p.mode?.kind === 'chase') return;
  if (p.mode?.kind === 'sleep') p.asleep = false;
  if (!p.back) p.back = home(p);
  p.mode = { kind: 'chase', what: kind };
  say(g, p.id, p.cry ?? 'まって！', p.x, p.tier);
}
/** Where somebody was standing, if standing is what they were doing. */
const home = (p) => (!p.todo.length || p.todo[0][0] !== 'go' ? [p.tier, p.x] : null);

/** Walks towards a place, over the steps if need be. True on arrival. */
function walk(g, p, tier, x, speed) {
  if (p.stair) {
    p.stair.k += DT / (STEPS * (speed > 60 ? 0.75 : 1));
    if (p.stair.k >= 1) {
      p.tier = p.stair.to;
      p.x = stairX(Math.min(p.stair.to, p.stair.from));
      p.stair = null;
    }
    return false;
  }
  p.step += speed * DT;
  const goal = p.tier === tier ? x : stairX(p.tier < tier ? p.tier : p.tier - 1);
  const d = goal - p.x;
  if (Math.abs(d) > 0.5) p.face = Math.sign(d);
  if (Math.abs(d) <= speed * DT) {
    p.x = goal;
    if (p.tier === tier) return true;
    p.stair = { from: p.tier, to: p.tier + (p.tier < tier ? 1 : -1), k: 0 };
    return false;
  }
  p.x += Math.sign(d) * speed * DT;
  return false;
}

/** 走っている人は、人にぶつかる。ぶつかったふたりは、立ちどまって話す */
function bump(g, p) {
  for (const q of g.people) {
    if (q === p || q.dog || q.gone || q.stair || q.boarded || q.tier !== p.tier || p.bumped[q.id] || q.mode?.kind === 'talk' || q.mode?.kind === 'chase' || q.mode?.kind === 'snow') continue;
    if (Math.abs(q.x - p.x) > 15) continue;
    p.bumped[q.id] = q.bumped[p.id] = true;
    if (q.mode?.kind === 'sleep') wake(g, q);
    g.met.add([p.id, q.id].sort().join('+'));
    if (!q.back) q.back = home(q);
    const talk = (z, y) => (z.mode = { kind: 'talk', until: g.t + 2.6, then: z.mode, to: y.id });
    talk(p, q);
    talk(q, p);
    p.face = q.x >= p.x ? 1 : -1;
    q.face = -p.face;
    say(g, p.id, 'あっ、すみません', p.x, p.tier);
    note(g, 'bump', { x: (p.x + q.x) / 2, tier: p.tier, a: p.id, b: q.id });
    return true;
  }
  return false;
}

function onMode(g, p) {
  const m = p.mode;
  if (m.kind === 'sleep') return;
  if (m.kind === 'talk' || m.kind === 'snow' || m.kind === 'blind') {
    if (g.t >= m.until) p.mode = m.then ?? null;
    return;
  }
  if (m.kind === 'buy') {
    if (!m.until) {
      if (walk(g, p, m.tier, m.x, 52)) m.until = g.t + 1.2;
    } else if (g.t >= m.until) {
      p.ate = true;
      p.mode = null;
      g.sold++;
      note(g, 'sold', { x: p.x, tier: p.tier, id: p.id });
      say(g, p.id, 'たい焼き、ひとつ', p.x, p.tier);
    }
    return;
  }
  if (m.kind === 'fetch') {
    const it = item(g, m.item);
    // 石段のとちゅうでは、やめない（止まったまま動かなくなる）
    if (!p.stair && (it.burnt || (it.on && it.on !== p.id))) {
      p.mode = null;
      return;
    }
    if (walk(g, p, it.tier, it.x, RUN * 1.25) && !it.fly) m.near = true;
    return;
  }
  // chase: にた物なら、先に着いたほうを自分のだと思ってひろう
  const mine = item(g, `${p.id}-${m.what}`);
  const lying = g.items.filter((i) => i.kind === m.what && !i.on && !i.burnt);
  if (!lying.length || mine.burnt || (mine.on && mine.on !== p.id && !lying.some((i) => i.tier === p.tier))) {
    // もう、だれかの頭の上
    const h = mine.on && mine.on !== p.id ? who(g, mine.on) : null;
    if (h && (h.tier !== p.tier || Math.abs(h.x - p.x) > 30) && !h.gone) {
      walk(g, p, h.tier, h.x, RUN);
      return;
    }
    p.mode = null;
    say(g, p.id, mine.burnt ? '……もえた' : h ? '……にあう' : '……まあ、いいか', p.x, p.tier);
    return;
  }
  const far = (i) => Math.abs(i.x - p.x) + (i.tier !== p.tier ? 1000 : 0);
  const to = lying.reduce((a, b) => (far(b) < far(a) ? b : a));
  if (bump(g, p)) return;
  if (walk(g, p, to.tier, to.x, p.run ?? RUN) && !to.fly) {
    to.on = p.id;
    p.has = to.id;
    p.mode = null;
    note(g, 'pick', { x: p.x, tier: p.tier });
  }
}

function onPlan(g, p) {
  if (p.back) {
    if (walk(g, p, p.back[0], p.back[1], Math.max(56, p.speed))) p.back = null;
    return;
  }
  const o = p.todo[0];
  if (!o) return;
  const [op, a, b] = o;
  let done = true;
  if (op === 'go') {
    if (p.hurry && bump(g, p)) return;
    done = walk(g, p, a, b, p.speed);
  } else if (op === 'wait') done = (o[3] = (o[3] ?? 0) + DT) >= a;
  else if (op === 'until') done = g.t >= a;
  else if (op === 'face') p.face = a;
  else if (op === 'say') say(g, p.id, a, p.x, p.tier);
  else if (op === 'pray') {
    p.praying = (p.praying ?? 0) + DT;
    done = p.praying >= a;
    if (done) p.praying = 0;
  } else if (op === 'offer') {
    p.offered = p.ate;
    note(g, 'offer', { id: p.id, x: p.x, tier: p.tier, cake: p.ate });
  } else if (op === 'home') p.gone = true;
  else if (op === 'board') {
    const bus = thing(g, 'bus');
    if (bus.left) {
      p.missed = true;
      say(g, p.id, 'ああ……', p.x, p.tier);
    } else p.boarded = true;
  } else if (op === 'drive') {
    const bus = thing(g, 'bus');
    bus.left = g.t;
    p.boarded = true;
    note(g, 'bus');
  }
  if (done) p.todo.shift();
}

function land(g, it) {
  it.fly = null;
  note(g, 'land', { x: it.x, tier: it.tier });
  const fire = g.things.find((o) => o.kind === 'fire' && o.tier === it.tier && Math.abs(o.x - it.x) < 22);
  if (fire) {
    it.burnt = true;
    fire.at = g.t;
    note(g, 'burn', { x: fire.x, tier: fire.tier });
    return;
  }
  const near = g.people.filter((p) => !p.dog && !p.gone && !p.boarded && !p.stair && p.tier === it.tier && p.id !== it.owner && !p.has && Math.abs(p.x - it.x) < ON_HEAD && (p.mode?.kind !== 'chase' || p.mode.what === it.kind));
  if (!near.length) return;
  const p = near.reduce((a, b) => (Math.abs(b.x - it.x) < Math.abs(a.x - it.x) ? b : a));
  it.on = p.id;
  p.has = it.id;
  note(g, 'worn', { id: p.id, item: it.id, x: p.x, tier: p.tier });
  if (p.mode?.kind === 'sleep') wake(g, p);
  if (p.mode?.kind === 'chase') {
    // にた物をさがしていた人の所へ、にた物が落ちてきた
    p.mode = null;
    return;
  }
  if (it.kind === 'paper' || it.kind === 'news') {
    if (!p.back) p.back = home(p);
    p.mode = { kind: 'blind', until: g.t + 1.8, then: p.mode };
    say(g, p.id, p.read ?? '前が見えない', p.x, p.tier);
  } else say(g, p.id, p.wear ?? 'お？', p.x, p.tier);
}

export function tick(g) {
  if (g.over) return;
  g.t += DT;
  for (const it of g.items) if (it.fly && g.t - it.fly.t0 >= it.fly.long) land(g, it);
  for (const o of g.things)
    if (o.kind === 'pine' && o.falls && g.t >= o.falls) {
      o.falls = 0;
      note(g, 'snow', { x: o.x, tier: o.tier });
      for (const p of g.people)
        if (p.tier === o.tier && !p.stair && !p.gone && !p.dog && Math.abs(p.x - o.x) < 26) {
          if (!p.back) p.back = home(p);
          p.asleep = false;
          p.snowed = true;
          p.mode = { kind: 'snow', until: g.t + 4, then: p.mode?.kind === 'sleep' ? null : p.mode };
        }
    }
  for (const s of g.smells) {
    const k = (g.t - s.t) / 1.6;
    if (k > 1) continue;
    const edge = s.x + s.dir * SMELL * k;
    for (const p of g.people) {
      if (p.dog || p.gone || p.stair || p.boarded || p.ate || p.numb || s.done.has(p.id) || p.tier !== s.tier || (p.mode && p.mode.kind !== 'talk')) continue;
      const d = (p.x - s.x) * s.dir;
      if (d < 4 || p.x * s.dir > edge * s.dir) continue;
      s.done.add(p.id);
      if (!p.back) p.back = home(p);
      p.mode = { kind: 'buy', tier: s.tier, x: s.x + s.dir * (24 + 16 * (s.done.size - 1)) };
      say(g, p.id, 'いいにおい', p.x, p.tier);
    }
  }
  for (const p of g.people) {
    if (p.gone || p.boarded) continue;
    if (p.mode) onMode(g, p);
    else onPlan(g, p);
  }
  g.stage.each?.(g);
  const st = states(g);
  g.states = st;
  if (st.every((s) => s === true)) g.sure = (g.sure ?? 0) + DT;
  else g.sure = 0;
  if (g.t >= g.stage.long || (!g.stage.keep && g.sure > 2.4)) g.over = true;
}
/** For every wish: true, false (cannot come true any more) or null (not yet). */
export const states = (g) => g.stage.wishes.map((w) => (w.ok(g) ? true : w.no?.(g) ? false : null));
export const won = (g) => g.stage.wishes.every((w) => w.ok(g));

/** The same morning with these gusts, up to a moment. */
export function replay(stage, winds, until = Infinity) {
  const g = begin(stage);
  const rest = [...winds];
  while (!g.over && g.t < until) {
    while (rest.length && g.t >= rest[0][0] - 1e-6) {
      const [, tier, x, dir] = rest.shift();
      blow(g, tier, x, dir, true);
    }
    tick(g);
  }
  return g;
}
