/**
 * この足、だれの？ — the whole rule, with no screen in it.
 *
 * Everybody sleeps with their feet in the kotatsu; nobody can see whose feet are whose. One stroke tickles any feet one likes at
 * once, then everybody who feels it twitches. A foot's history is a row of 0 and 1 (tickled in the 1st, 2nd … stroke), and so is
 * what a person did. Who tickles one pair after another runs out of strokes; who gives every pair of feet a history of its own does not.
 *
 * How somebody sleeps (`way`) turns the first row into the second:
 *   futsu  twitches whenever tickled
 *   okure  twitches one stroke late
 *   nibui  does not notice the first time
 *   ichido twitches the first time, then sleeps on
 *   ugokanai never twitches (the tortoise)
 *   gyaku  the tail is always moving, except while tickled (the cat)
 *   tsurare twitches when tickled, and also whenever `with` twitches
 */
export function twitches(people, histories, stroke) {
  const own = people.map((p, i) => {
    const h = histories[i];
    const now = h[stroke] === 1;
    const before = h.slice(0, stroke).filter((v) => v === 1).length;
    switch (p.way) {
      case 'okure': return stroke > 0 && h[stroke - 1] === 1;
      case 'nibui': return now && before > 0;
      case 'ichido': return now && before === 0;
      case 'ugokanai': return false;
      case 'gyaku': return !now;
      default: return now;
    }
  });
  return people.map((p, i) => own[i] || (p.way === 'tsurare' && own[people.findIndex((q) => q.id === p.with)] === true));
}

/** All strokes at once: a row for every person. */
export function rows(people, histories) {
  const k = histories[0]?.length ?? 0;
  const at = Array.from({ length: k }, (_, s) => twitches(people, histories, s));
  return people.map((_, i) => at.map((r) => (r[i] ? 1 : 0)));
}

const key = (h) => h.join('');
/** How many places somebody's feet take: 1 when they lie side by side, 2 when they lie apart. */
export const places = (person) => (person.apart ? 2 : 1);
export const allPlaces = (people) => people.reduce((sum, p) => sum + places(p), 0);
/** What a person has felt, from the histories of their feet: tickled is tickled, whichever foot it was. */
export const felt = (feet) => feet[0].map((_, s) => (feet.some((h) => h[s] === 1) ? 1 : 0));

/** Feet with the same history cannot be told apart: only how many there are of each kind matters. */
export function kinds(feet) {
  const m = new Map();
  for (const h of feet) m.set(key(h), (m.get(key(h)) ?? 0) + 1);
  return [...m].map(([k, count]) => ({ key: k, count }));
}

/** A world: for every person the kinds of their feet, 'kind' or 'kind|kind' in order. */
const feltIn = (world) => world.map((w) => felt(w.split('|').map((k) => [...k].map(Number))));

/** Every way in which the people can be spread over kinds of feet. */
function spread(people, list) {
  const out = [];
  const left = list.map((c) => c.count);
  const world = [];
  const go = (i) => {
    if (i === people.length) return void out.push([...world]);
    list.forEach((c, j) => {
      if (!left[j]) return;
      left[j]--;
      if (!people[i].apart) { world.push(c.key); go(i + 1); world.pop(); }
      else {
        for (let l = j; l < list.length; l++) {
          if (!left[l]) continue;
          left[l]--; world.push(`${c.key}|${list[l].key}`); go(i + 1); world.pop(); left[l]++;
        }
      }
      left[j]++;
    });
  };
  go(0);
  return out;
}

/** The worlds that agree with everything seen so far. `seen[s][i]` = did person i twitch in stroke s. */
export function possible(people, feet, seen) {
  return spread(people, kinds(feet)).filter((w) => {
    const hs = feltIn(w);
    return seen.every((row, s) => twitches(people, hs, s).every((v, i) => v === row[i]));
  });
}

/**
 * What is certain: for every person the feet it must be, or null. Two feet of one kind are certain when nobody else can have either.
 */
export function certain(people, feet, seen) {
  const worlds = possible(people, feet, seen);
  const count = new Map(kinds(feet).map((c) => [c.key, c.count]));
  return people.map((_, i) => {
    const mine = worlds[0]?.[i];
    if (mine === undefined || worlds.some((w) => w[i] !== mine)) return null;
    const ks = mine.split('|');
    if (ks.some((k) => count.get(k) !== ks.filter((q) => q === k).length)) return null;
    return feet.flatMap((h, f) => (ks.includes(key(h)) ? [f] : []));
  });
}

/** Ways to choose how many of each kind to tickle. */
function choices(list, most) {
  let out = [[]];
  for (const c of list) out = out.flatMap((pre) => Array.from({ length: c.count + 1 }, (_, t) => [...pre, t]));
  return out.filter((t) => { const sum = t.reduce((a, b) => a + b, 0); return sum > 0 && sum <= most; });
}

/** The worlds after a stroke, sorted by what one would see. */
function after(people, list, worlds, take, stroke) {
  const groups = new Map();
  const world = [];
  const go = (w, i, left) => {
    if (i === w.length) {
      const seen = twitches(people, feltIn(world), stroke).map(Number).join('');
      if (!groups.has(seen)) groups.set(seen, []);
      groups.get(seen).push([...world]);
      return;
    }
    const [a, b] = w[i].split('|');
    const la = left.get(a);
    for (const t of [1, 0]) {
      if (!la[t]) continue;
      la[t]--;
      if (b === undefined) { world.push(a + t); go(w, i + 1, left); world.pop(); }
      else {
        const lb = left.get(b);
        for (const u of [1, 0]) {
          if (!lb[u] || (a === b && u > t)) continue;
          lb[u]--; world.push(`${a}${t}|${b}${u}`); go(w, i + 1, left); world.pop(); lb[u]++;
        }
      }
      la[t]++;
    }
  };
  for (const w of worlds) go(w, 0, new Map(list.map((c, j) => [c.key, [c.count - take[j], take[j]]])));
  const next = list.flatMap((c, j) => [{ key: `${c.key}1`, count: take[j] }, { key: `${c.key}0`, count: c.count - take[j] }]).filter((c) => c.count > 0);
  return { list: next, groups };
}

/** Can everybody be told apart for certain with `left` more strokes, whatever happens? Gives the strokes that do it. */
function good(people, list, worlds, left, most, all) {
  if (left === 0) return worlds.length === 1 && list.every((c) => c.count === 1 || c.count === 2 && worlds[0].includes(`${c.key}|${c.key}`)) ? [[]] : [];
  const stroke = list[0].key.length;
  const out = [];
  for (const take of choices(list, most)) {
    const { list: next, groups } = after(people, list, worlds, take, stroke);
    let ok = true;
    // The largest group is the likeliest to fail.
    for (const g of [...groups.values()].toSorted((a, b) => b.length - a.length)) {
      if (!good(people, next, g, left - 1, most, false).length) { ok = false; break; }
    }
    if (ok) { out.push(take); if (!all) return out; }
  }
  return out;
}

/** The strokes (how many feet of each kind) after which everybody can still be told for certain; empty when it is too late. */
export function safeStrokes(people, feet, seen, strokes, most = feet.length, all = false) {
  const list = kinds(feet);
  const left = strokes - seen.length;
  return good(people, list, possible(people, feet, seen), left, most, all).map((take) => list.map((c, j) => ({ key: c.key, take: take[j] })));
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(n, random) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Who lies where: `owner[f]` is the person foot f belongs to. */
export function lay(people, random) {
  const all = people.flatMap((p, i) => Array(places(p)).fill(i));
  return shuffle(all.length, random).map((j) => all[j]);
}
