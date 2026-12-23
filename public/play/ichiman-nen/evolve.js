/*
 * 島の1万年。1世代を100年とする。
 * どの子が生き残るかは、本物の体の計算ではかった速さ・背の高さと、食べもの・寒さ・きば・色だけで決まる。
 * 目ざす形は、どこにもない。
 */
import { bodyOf, boxOf, found, gaitLength, inherit, miscopy, random, toneOf, thickOf, varyGait } from './genome.js';
import { trial } from './sim.js';
import { FINDS } from './finds.js';
import { nameFor } from './names.js';
import { HOMES, LAND, START, newIsland, placeOf } from './world.js';

export const YEARS = 100;
export const AGES = 100; // 100世代で1万年
const CAP = 80;
/** 進化した子のたまごは、この世代に着く（1000年）。 */
export const LATE = 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hueGap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/** guest は、いっしょに放す、もう1ぴき（なくてもよい）。late なら、1000年あとに着く。 */
export function createIsland(ancestor, seed = 1, guest = null) {
  const rnd = random(seed);
  const isle = newIsland();
  const world = {
    isle, gen: 0, folk: [], kinds: [], book: new Map(), news: [], history: [], next: 1, births: 0, finds: {}, kills: 0, gone: [],
    deaths: { ue: 0, tabe: 0, toshi: 0, samusa: 0, jiko: 0, tori: 0 },
  };
  const say = (type, more = {}) => world.news.push({ gen: world.gen, type, ...more });

  /** 体の計算ではかる。k とおり試して、いちばんよかった動きを身につける（親に、ならう）。 */
  function grow(child, momRig, momGait, k, own = null) {
    const rig = bodyOf(child.strokes, child.face);
    if (!rig) return null;
    const place = placeOf(child.home, isle);
    let gait = own && own.length === gaitLength(rig) ? own.slice() : inherit(rig, momRig, momGait, rnd);
    if (gait.length !== gaitLength(rig)) return null;
    const worth = (q) => q.v + q.reach / 2000 + q.loft * 1.5;
    let best = null;
    for (let i = 0; i < k; i++) {
      const g = i ? varyGait(best ? best.g : gait, i > 3 ? 0.4 : 0.3, rnd) : gait;
      const r = trial(rig, g, place, 4, START[child.home]);
      if (!r.bad && (!best || worth(r) > worth(best))) best = { g, ...r };
    }
    if (!best) return null;
    const box = boxOf(child.strokes);
    child.gait = best.g;
    child.v = best.v;
    child.reach = best.reach;
    child.loft = best.loft;
    child.mass = rig.nodes.reduce((s, p) => s + p.m, 0);
    child.joints = rig.hinges.length;
    child.w = box.w;
    child.h = box.h;
    child.tone = toneOf(child.strokes);
    child.thick = thickOf(child.strokes);
    child.rig = rig;
    return child;
  }

  /** 種のちがい: 形・色・すみか・きば。1.5 をこえたら、もう別の子。 */
  function gap(a, b) {
    return Math.abs(Math.log(a.h / b.h)) * 1.3 + Math.abs(Math.log(a.w / b.w)) + Math.abs(a.strokes.length - b.strokes.length) * 0.34
      + (hueGap(a.tone.h, b.tone.h) / 180) * 1.5 * Math.min(1, (a.tone.s + b.tone.s) * 0.8) + Math.abs(a.tone.l - b.tone.l) * 1.2
      + Math.abs(Math.log((a.thick ?? 1) / (b.thick ?? 1))) * 0.7
      + (a.home === b.home ? 0 : 0.45) + (a.fang > 0.35 === b.fang > 0.35 ? 0 : 0.8);
  }
  const blank = (id) => ({ id, from: null, root: id, born: world.gen, died: null, known: false, alive: 0, peak: 0, type: null, home: 'hara', ends: { ue: 0, tabe: 0, toshi: 0, samusa: 0, jiko: 0, tori: 0 }, homes: {} });
  function kindFor(child, mom) {
    const own = mom && world.kinds[mom.kind];
    if (own && gap(child, own.type) < 1.5) return own.id;
    // 親とちがっても、いま生きている近い親類の種に入ることがある（同じ形に戻った）
    if (own) {
      const near = [own.from, ...world.kinds.filter((q) => q.from === own.id && q.alive).map((q) => q.id)].filter((q) => q !== null).map((q) => world.kinds[q]).filter((q) => q.alive).find((q) => gap(child, q.type) < 1.0);
      if (near) return near.id;
    }
    const kind = { ...blank(world.kinds.length), from: own ? own.id : null, root: own ? own.root : world.kinds.length, home: child.home };
    world.kinds.push(kind);
    return kind.id;
  }
  const slim = (c) => ({ id: c.id, mom: c.mom, gen: c.gen, kind: c.kind, home: c.home, strokes: c.strokes, gait: c.gait, fang: c.fang, face: c.face, v: c.v, reach: c.reach, loft: c.loft, mass: c.mass, w: c.w, h: c.h, tone: c.tone, thick: c.thick });
  function enter(child, mom, slot = null) {
    child.id = world.next++;
    child.mom = mom ? mom.id : null;
    child.gen = world.gen;
    child.age = 0;
    child.e = 0.9;
    child.kind = slot ?? kindFor(child, mom);
    const kind = world.kinds[child.kind];
    kind.type ??= slim(child);
    world.folk.push(child);
    world.book.set(child.id, slim(child));
    world.births++;
  }
  function leave(c, why) {
    c.gone = why;
    world.gone.push({ id: c.id, why });
    world.deaths[why]++;
    world.kinds[c.kind].ends[why]++;
  }

  /**
   * 1ぴきと、その仲間を上陸させる。十分に練習させてから。slot は、先に席をとってある種（あとから着くたまご）。
   */
  function land(one, home, n, slot = null) {
    const base = { strokes: one.strokes, face: !!one.face, home, fang: 0 };
    const first = grow({ ...base }, null, null, one.gait ? 24 : 60, one.gait);
    if (!first) return null;
    enter(first, null, slot);
    const kind = world.kinds[first.kind];
    Object.assign(kind, { known: true, found: world.gen, born: world.gen, home, name: one.name || 'はじめのこ', root: kind.id });
    for (let i = 1; i < n; i++) {
      const c = grow({ ...base }, first.rig, first.gait, 3);
      if (c) enter(c, first);
    }
    return first;
  }
  /**
   * はじめの子を、草原に12ひき放す。もう1ぴきいるときは8ひきずつで、着く場所か、着く時がちがう:
   * かいたばかりの子なら、同じ年に、林へ。もう進化した子（たまご）は、1000年あとに、草原へ。
   * （同じ年の同じ草原に放すと、はじめに少し速いほうだけが食べて、数百年で片方がいなくなった。12の絵のうち11で。）
   */
  function begin() {
    if (!land(ancestor, 'hara', guest ? 8 : 12)) return false;
    if (guest?.late) {
      world.due = { gen: LATE, one: { strokes: guest.strokes, gait: guest.gait || null, face: !!guest.face, name: guest.name } };
      world.kinds.push({ ...blank(world.kinds.length), root: world.kinds.length, name: guest.name });
    } else if (guest && !land(guest, 'mori', 8)) return false;
    names();
    say('start', { kind: 0, guest: guest ? 1 : null });
    return true;
  }
  /** 海のむこうから、たまごが流れつく。 */
  function arrive() {
    const { one } = world.due;
    world.due = null;
    const first = land(one, 'hara', 8, 1);
    if (first) say('arrive', { kind: 1, id: first.id });
  }
  function count() {
    for (const k of world.kinds) k.alive = 0;
    for (const c of world.folk) {
      const k = world.kinds[c.kind];
      k.alive++;
      k.homes[c.home] = (k.homes[c.home] || 0) + 1;
    }
  }

  const shown = (c) => {
    // 地面の色に近いほど、見つかりにくい
    const d = hueGap(c.tone.h, LAND[c.home].hue) / 180;
    return 0.35 + 0.65 * Math.min(1, d * 1.6) * (0.4 + c.tone.s * 0.6);
  };
  /** 食べものの取りやすさ。 */
  function skill(c) {
    const speed = c.v + 0.06;
    // 谷の虫は、空にいる
    if (c.home === 'tani') return (0.1 + c.loft * 1.5) * (0.5 + Math.min(1.5, speed));
    if (c.home !== 'mori') return speed;
    const get = clamp((c.reach - isle.fruit * 0.6) / (isle.fruit * 0.5), 0, 1.3);
    return (0.12 + get) * (0.5 + Math.min(1.5, speed));
  }
  /** 手足が多いほど、いちどにたくさん食べられる（そのぶん重い）。 */
  const limbs = (c) => 1 + 0.11 * Math.min(9, c.strokes.length);
  const cost = (c) => 0.24 + 0.045 * Math.pow(c.mass, 0.75) + 0.004 * c.joints + isle.cold * 0.16 * Math.pow(9 / c.mass, 0.6) + (c.fang > 0.35 ? 0.05 : 0);

  function eat() {
    for (const home of HOMES) {
      const here = world.folk.filter((c) => c.home === home);
      if (!here.length) continue;
      const food = LAND[home].food * isle.food[home];
      const pull = here.map((c) => Math.pow(skill(c), 1.4) * Math.pow(c.mass, 0.2) * limbs(c) * (1 - c.fang * 0.95));
      const all = pull.reduce((a, b) => a + b, 0) + 0.8;
      here.forEach((c, i) => (c.e += Math.min(1.3, (food * pull[i]) / all) - cost(c)));
      // きばのある子は、おそくて目立つ子から
      for (const p of here.filter((c) => c.fang > 0.35).sort(() => rnd() - 0.5)) {
        for (let t = 0; t < 3; t++) {
          const prey = rnd.pick(here);
          if (prey === p || prey.gone || prey.kind === p.kind) continue;
          const chance = shown(prey) / (1 + Math.exp((prey.v - p.v) * 2.2 + (prey.mass / p.mass - 1.6) * 1.4));
          if (rnd() < chance * 0.7) {
            leave(prey, 'tabe');
            world.gone[world.gone.length - 1].by = p.id;
            p.ate = (p.ate || 0) + 1;
            world.kills++;
            p.e += 0.5 + 0.5 * p.fang * Math.min(1.4, prey.mass / p.mass);
            break;
          }
        }
      }
    }
  }
  function die() {
    for (const c of world.folk) {
      if (c.gone) continue;
      // 空の鳥は、目立つ子から連れていく（洞くつには来ない）
      if (c.home !== 'ana' && rnd() < 0.2 * (shown(c) - 0.35)) {
        leave(c, 'tori');
        continue;
      }
      c.age++;
      c.e = Math.min(c.e, 2.6);
      if (c.e < 0) leave(c, isle.cold > 0 && c.mass < 7 ? 'samusa' : 'ue');
      else if (c.age > 5 && rnd() < 0.3 + (c.age - 5) * 0.12) leave(c, 'toshi');
    }
    world.folk = world.folk.filter((c) => !c.gone);
  }
  /** 子どもを1ぴき。引っ越すこともある。 */
  function birth(mom) {
    const child = { strokes: miscopy(mom.strokes, rnd), face: mom.face, fang: clamp(mom.fang > 0 ? mom.fang + rnd.bell() * 0.12 : rnd() < 0.006 && world.gen > 15 ? 0.45 : 0, 0, 1), home: mom.home };
    const at = HOMES.indexOf(mom.home);
    if (rnd() < 0.1) child.home = world.float ? rnd.pick(HOMES) : HOMES[clamp(at + (rnd() < 0.5 ? -1 : 1), 0, HOMES.length - 1)];
    const moved = child.home !== mom.home;
    const ok = grow(child, mom.rig, mom.gait, moved ? 5 : 3);
    if (!ok) return;
    enter(ok, mom);
    mom.e -= 0.62;
    if (moved && !world.folk.some((c) => c !== ok && c.home === ok.home) && !world.seen?.[ok.home]) {
      (world.seen ??= {})[ok.home] = true;
      say('land', { kind: ok.kind, home: ok.home, id: ok.id });
    }
  }
  function breed() {
    const ready = world.folk.filter((c) => c.e > 0.95 && c.age > 0).sort((a, b) => b.e - a.e);
    for (const m of ready) {
      if (world.folk.length >= CAP) break;
      birth(m);
      if (m.e > 1.5 && world.folk.length < CAP) birth(m);
    }
    // 残りがわずかなら、とにかく生む（1万年の途中で、だれもいなくならないように）
    for (let i = 0; world.folk.length && world.folk.length < 5 && i < 8; i++) birth(rnd.pick(world.folk));
  }
  function names() {
    count();
    for (const k of world.kinds) {
      k.peak = Math.max(k.peak, k.alive);
      if (!k.known && k.alive >= 4 && world.gen - k.born >= 1) {
        // 見つかった時点で、いちばん元気な子を、その種の見本にする
        const best = world.folk.filter((c) => c.kind === k.id).sort((a, b) => b.e - a.e)[0];
        Object.assign(k, { known: true, found: world.gen, type: slim(best), home: best.home });
        const mean = { v: world.folk.reduce((sum, c) => sum + c.v, 0) / world.folk.length, mass: world.folk.reduce((sum, c) => sum + c.mass, 0) / world.folk.length };
        k.name = nameFor(best, mean, new Set(world.kinds.map((q) => q.name).filter(Boolean)), rnd);
        say('kind', { kind: k.id, from: k.from, id: best.id });
      }
      if (k.type && !k.alive && k.died === null) {
        k.died = world.gen;
        if (k.known && world.gen > 0) say('lost', { kind: k.id });
        // その家系の、さいごの1ぴきだったとき
        if (guest || world.kinds[1]?.root === 1) if (!world.kinds.some((q) => q.root === k.root && q.alive)) say('end', { kind: k.root });
      }
      if (k.alive && k.died !== null) k.died = null;
    }
    // 知られていない種の子は、親の種として数える
    world.history.push({ gen: world.gen, n: world.folk.length, by: Object.fromEntries(world.kinds.filter((k) => k.alive).map((k) => [k.id, k.alive])), homes: Object.fromEntries(HOMES.map((q) => [q, world.folk.filter((c) => c.home === q).length])) });
  }
  /** 子孫のいない子の記録は、ときどき捨てる。 */
  function tidy() {
    const need = new Set(world.kinds.map((k) => k.type?.id));
    for (const c of world.folk) need.add(c.id);
    for (const id of [...need]) for (let q = world.book.get(id); q && q.mom && !need.has(q.mom); q = world.book.get(q.mom)) need.add(q.mom);
    for (const id of world.book.keys()) if (!need.has(id)) world.book.delete(id);
  }

  function age() {
    world.gen++;
    if (world.due?.gen === world.gen) arrive();
    eat();
    die();
    breed();
    names();
    search();
    if (world.gen % 10 === 0) tidy();
    return world;
  }
  /** はじめて見つかったこと（図鑑のます）。 */
  function search() {
    for (const f of FINDS) {
      if (world.finds[f.id] !== undefined) continue;
      const got = f.test(world, isle);
      if (!got) continue;
      world.finds[f.id] = world.gen;
      say('find', { find: f.id, id: got.id ?? null, kind: got.kind ?? null });
    }
  }
  /** 途中で保存する・つづきから始める。 */
  const dump = () => ({ v: 1, ancestor, seed: rnd.mark(), world: { ...world, folk: world.folk.map(({ rig, ...c }) => c), book: [...world.book.values()], news: [] } });
  /** できごとを起こす。 */
  function happen(event) {
    event.do?.(isle);
    say('event', { event: event.id });
    if (event.fang) {
      const best = world.folk.slice().sort((a, b) => b.v - a.v)[0];
      if (best) {
        for (const c of world.folk.filter((q) => q.kind === best.kind).sort((a, b) => b.v - a.v).slice(0, 3)) c.fang = 0.6;
        const c = grow({ strokes: miscopy(best.strokes, rnd), face: best.face, fang: 0.75, home: best.home }, best.rig, best.gait, 6);
        if (c) enter(c, best);
      }
    }
    if (event.crash) for (const c of world.folk) if (rnd() < event.crash) leave(c, 'jiko');
    if (event.plague) {
      count();
      for (const c of world.folk) if (rnd() < Math.min(0.9, world.kinds[c.kind].alive / 22)) leave(c, 'jiko');
    }
    if (event.move) world.float = true;
    // だれもいなくなりそうなら、いちばん若い2ひきは助かる
    const left = world.folk.filter((c) => !c.gone);
    if (left.length < 2) for (const c of world.folk.slice(-2)) {
      delete c.gone;
      world.gone = world.gone.filter((g) => g.id !== c.id);
    }
    world.folk = world.folk.filter((c) => !c.gone);
    // 場所が変わったので、みんなはかりなおす
    for (const c of world.folk) {
      const r = trial(c.rig, c.gait, placeOf(c.home, isle), 4, START[c.home]);
      if (!r.bad) Object.assign(c, { v: r.v, reach: r.reach, loft: r.loft });
    }
    count();
  }
  function restore(data) {
    Object.assign(world, data.world, { book: new Map(data.world.book.map((c) => [c.id, c])) });
    Object.assign(isle, data.world.isle);
    world.isle = isle;
    for (const c of world.folk) c.rig = bodyOf(c.strokes, c.face);
    world.folk = world.folk.filter((c) => c.rig && c.gait.length === gaitLength(c.rig));
    rnd.mark(data.seed);
  }
  return { world, begin, age, happen, rnd, dump, restore };
}
export { found };
