// この床はすべることにします: 床の決まりと、歩く人。画面のことは何も知らない。
// 長さの単位は床1マス。y は下むきで、足のうら。1歩は 1/60 秒。
export const DT = 1 / 60;
export const N = 6;
export const H = 2;
export const SLAB = 0.2;
export const TALL = 0.82;
export const BOX = 0.62;
export const WORDS = ['suberu', 'hayai', 'haneru', 'omoi', 'karui'];
const G = 5;
const RUN = 1.9; // これより速いと、穴の前で止まらずにとぶ
const HOP = 3.1;
const LEAP = 1.6;
const SMASH = 2.8;
export const PEOPLE = {
  hito: { v: 1.2, m: 1 },
  baba: { v: 0.8, m: 1, cane: true },
  sumo: { v: 1, m: 3 },
  ko: { v: 2.2, m: 0.6 },
  doro: { v: 1.2, m: 1, bad: true },
};

/** rows: '=' 床 / ' ' 穴 / '~' ひび / '#' 看板を置けない床。signs: { '階:列': [言葉…] } */
export function start(level, signs = {}) {
  return {
    level,
    rows: level.rows.map((r) => [...r]),
    things: (level.things ?? []).map((t) => ({ ...t })),
    signs,
    who: 0,
    p: enter(level, 0),
    ends: [],
    t: 0,
    over: null,
    log: [],
  };
}
function enter(level, i) {
  const k = level.guests[i];
  const [f, c, dir] = level.from;
  return { k, ...PEOPLE[k], x: c + 0.5, y: (f + 1) * H, vx: 0, vy: 0, dir, air: false, sit: false, wait: 0.35, t: 0, been: new Set() };
}
export const cellOf = (x) => Math.max(0, Math.min(N - 1, Math.floor(x)));
/** その場所に書いてある言葉 */
export const wordsAt = (s, f, c) => (s.rows[f]?.[c] && s.rows[f][c] !== ' ' ? (s.signs[`${f}:${c}`] ?? []) : []);
/** その場所での、その人 */
export function here(p, words) {
  const has = (w) => words.includes(w);
  const pull = (has('omoi') ? 3 : 1) * (has('karui') ? 0.35 : 1);
  return {
    m: p.m * (has('omoi') && has('karui') ? 1 : pull),
    slip: has('suberu') && !p.cane,
    fast: has('hayai'),
    hop: has('haneru'),
    walk: p.v * (has('hayai') ? 2.2 : 1) * (has('omoi') && !has('karui') ? 0.6 : 1),
  };
}
const solid = (s, f, c) => c >= 0 && c < N && s.rows[f]?.[c] !== undefined && s.rows[f][c] !== ' ';

/** 1/60 秒。起きたことの名前をかえす */
export function step(s) {
  const out = [];
  if (s.over) return out;
  s.t += DT;
  const p = s.p;
  p.t += DT;
  const say = (k) => out.push(k);
  if (p.wait > 0) {
    p.wait -= DT;
    if (p.wait <= 0 && p.turn) {
      p.dir = -p.dir;
      p.turn = false;
    }
    return out;
  }
  const c = cellOf(p.x);
  const f = Math.max(0, Math.min(s.rows.length, Math.ceil(p.y / H - 0.001) - 1)); // いまいる階
  const z = here(p, wordsAt(s, f, c));
  const ground = (f + 1) * H;
  if (!p.air) {
    if (!solid(s, f, c)) {
      p.air = true;
    } else {
      p.sit = z.slip;
      if (z.slip) {
        // ふんばれない。速さはそのまま。「はやい」も書いてあると、どこまでも速くなる
        const top = PEOPLE.hito.v * 3.6;
        if (z.fast && Math.abs(p.vx) < top) p.vx += p.dir * 9 * DT;
      } else {
        const want = z.walk * p.dir;
        const d = 14 * DT;
        p.vx += Math.max(-d, Math.min(d, want - p.vx));
      }
      // ひびの入った床は、重い人でぬける
      if (s.rows[f][c] === '~' && z.m >= 2 && Math.abs(p.x - c - 0.5) < 0.3) {
        s.rows[f][c] = ' ';
        p.air = true;
        p.vx *= 0.3;
        say('crack');
        return out;
      }
      const into = p.dir > 0 ? p.x - c : 1 - (p.x - c); // このマスに入ってどれだけ進んだか
      if (z.hop && into > 0.85) {
        p.air = true;
        p.vy = -HOP / Math.sqrt(z.m);
        say('hop');
      } else if (into > 0.76 && !z.slip && !z.hop) {
        const next = c + p.dir;
        const edge = next >= 0 && next < N && !solid(s, f, next);
        if (edge && Math.abs(p.vx) > RUN) {
          if (into > 0.86) {
            p.air = true;
            p.vy = -LEAP / Math.sqrt(z.m);
            say('leap');
          }
        } else if (edge) {
          turn(p, say, 'edge');
        }
      }
    }
  }
  if (p.air) p.vy += G * DT;
  let nx = p.x + p.vx * DT;
  let ny = p.y + (p.air ? p.vy * DT : 0);
  // 両がわの壁
  if (nx < 0.22 || nx > N - 0.22) {
    nx = Math.max(0.22, Math.min(N - 0.22, nx));
    if (p.air) p.vx = -p.vx * 0.5;
    else if (p.sit) {
      p.vx = -p.vx * 0.7;
      say('bump');
    } else turn(p, say, 'wall');
    if (p.air || p.sit) p.dir = -p.dir;
  }
  // 箱とガラスの戸
  for (const t of s.things) {
    if (t.gone || t.f !== f) continue;
    const at = t.c + 0.5;
    const near = 0.3;
    if (t.k === 'box' && ground - ny > BOX) continue;
    if ((p.x - at) * p.vx < 0 && Math.abs(nx - at) < near && Math.abs(p.x - at) >= Math.abs(nx - at)) {
      if (z.m * Math.abs(p.vx) >= SMASH) {
        t.gone = true;
        t.at = s.t;
        t.dir = Math.sign(p.vx);
        p.vx *= 0.85;
        say('smash');
      } else {
        nx = p.x;
        if (p.air || p.sit) {
          p.vx = -p.vx * 0.6;
          p.dir = -p.dir;
          say('bump');
        } else turn(p, say, 'wall');
      }
    }
  }
  if (p.air) {
    // 天井
    const roof = f * H;
    if (p.vy < 0 && ny - TALL < roof + SLAB && ny > roof + SLAB && (f === 0 || solid(s, f - 1, cellOf(nx)))) {
      ny = roof + SLAB + TALL;
      p.vy = 0;
      say('bonk');
    }
    // 床の厚みの横にぶつかる。ほんの少し下がっただけなら、乗りうつれる
    const nc = cellOf(nx);
    const under = Math.ceil(ny / H - 0.001) - 1;
    const slabTop = under * H; // 1つ上の階の床の面
    if (under > 0 && ny - slabTop < SLAB + TALL * 0.9 && ny > slabTop && solid(s, under - 1, nc)) {
      if (ny - slabTop < 0.3 && nc !== c && p.vy >= 0) {
        ny = slabTop;
        p.y = ny;
        p.x = nx;
        land(s, p, under - 1, nc, say);
        return out;
      }
      if (nc !== c) nx = p.dir > 0 ? c + 0.97 : c + 0.03;
      if (nc !== c) p.vx = 0;
    }
    // 着地
    if (p.vy >= 0) {
      const was = Math.ceil(p.y / H - 0.001) - 1;
      if (ny >= (was + 1) * H && solid(s, was, cellOf(nx))) {
        p.x = nx;
        p.y = (was + 1) * H;
        land(s, p, was, cellOf(nx), say);
        return out;
      }
    }
    if (ny >= s.rows.length * H + 1.05) {
      p.x = nx;
      p.y = ny;
      leave(s, p.bad ? 'caught' : 'fell', say);
      return out;
    }
  }
  p.x = nx;
  p.y = ny;
  const [ef, ec] = s.level.to;
  if (!p.air && f === ef && Math.abs(p.x - ec - 0.5) < 0.16) leave(s, p.bad ? 'away' : 'out', say);
  else if (p.t > 32 || (out.length && round(s, f))) leave(s, 'lost', say);
  return out;
}
/** 前とまったく同じ所で、同じように向きを変えた。もう出られない */
function round(s, f) {
  if (!s.p.turn) return false;
  const key = `${f} ${s.p.x.toFixed(1)} ${s.p.dir} ${s.rows.join()} ${s.things.map((t) => (t.gone ? 1 : 0))}`;
  if (s.p.been.has(key)) return true;
  s.p.been.add(key);
  return false;
}
function turn(p, say, why) {
  p.vx = 0;
  p.wait = 0.4;
  p.turn = true;
  say(why);
}
function land(s, p, f, c, say) {
  const z = here(p, wordsAt(s, f, c));
  const hard = z.m * p.vy;
  p.air = false;
  p.vy = 0;
  if (s.rows[f][c] === '~' && z.m >= 2) {
    s.rows[f][c] = ' ';
    p.air = true;
    say('crack');
    return;
  }
  say(hard > 6 ? 'thud' : 'land');
}
function leave(s, how, say) {
  s.ends.push(how);
  say(how);
  if (how !== 'out' && how !== 'caught') {
    s.over = how;
    return;
  }
  s.who += 1;
  if (s.who >= s.level.guests.length) s.over = 'ok';
  else s.p = enter(s.level, s.who);
}
/** さいごまで動かす */
export function run(level, signs) {
  const s = start(level, signs);
  let n = 0;
  while (!s.over && n++ < 60 * 140) step(s);
  return s;
}
/** 看板を置ける場所 */
export function places(level) {
  const list = [];
  level.rows.forEach((r, f) => [...r].forEach((ch, c) => {
    if ((ch === '=' || ch === '~') && !(level.to[0] === f && level.to[1] === c)) list.push(`${f}:${c}`);
  }));
  return list;
}
/** 持っている言葉（一部でもよい）の置きかたを、ぜんぶためす。1か所に2つまで */
export function solve(level, most = Infinity) {
  const spots = places(level);
  const found = [];
  const seen = new Set();
  const words = [...level.words].sort();
  const go = (i, signs, used) => {
    if (found.length >= most) return;
    if (i === words.length) {
      const key = Object.entries(signs).map(([k, v]) => k + [...v].sort().join('+')).sort().join('|');
      if (seen.has(key)) return;
      seen.add(key);
      if (run(level, signs).over === 'ok') found.push({ signs: Object.fromEntries(Object.entries(signs).map(([k, v]) => [k, [...v]])), used });
      return;
    }
    go(i + 1, signs, used);
    for (const k of spots) {
      const at = signs[k] ?? [];
      if (at.length >= 2 || at.includes(words[i])) continue;
      go(i + 1, { ...signs, [k]: [...at, words[i]] }, used + 1);
    }
  };
  go(0, {}, 0);
  return found.sort((a, b) => a.used - b.used);
}
