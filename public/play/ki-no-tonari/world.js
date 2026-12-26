/*
 * 庭。字が、その意味のとおりに動き、ぶつかると別の字になる。画面のことは書かない。
 * 長さは「字いくつぶん」。y は下向き、地面は garden.ground。1つの字の場所 (x, y) は、まん中。
 */
import { PACE, PAIRS, WAYS, apart, fits, meet, recipeOf, sizeOf } from './kanji.js';

export const MOST = 26; // 庭に置ける数
/** となりの字に気づく広さ。手に持っているあいだは、遠くからでも気づく。 */
const SEE = 1.7;
const SEE_HELD = 3;
/** 組になる字がそばに無いまま、この秒数がたつと、風が字を1つはこんでくる。さわられなければ、また飛んでいく。 */
const LONELY = 15;
const STAY = 40;
export const DAY = 46; // 日がのぼってから、しずむまで（秒）
const NIGHT = 16;
/** 自分から出会ってできる字。しばらくすると、もとの2つにもどる。 */
const MEETS = { 休: 9, 梟: 9, 東: 4, 杲: 5, 杳: 5, 凩: 2.6, 嵐: 4, 雷: 3, 閃: 3, 伏: 6, 鳴: 5, 吠: 4, 明: 5, 旦: 3, 闖: 3, 暗: 5, 闇: 8 };
/**
 * 縦に長い庭は、字を見つけると段々になる（4字で2段、9字で3段）。1段しかないと、スマホでは字が1列に重なって読めなかった。
 * 段の間は STEP。いちばん上には、日のわたる空を残す。
 */
const STEP = 2.7;
/** 庭の中で、ほうっておいても起きる出会い。 */
const ALONE = new Set(['休', '梟', '東', '杳', '凩', '嵐', '雷', '閃', '伏', '鳴', '吠', '明', '闖']);
const PLANTS = new Set('木林森杏李杜楓椿榎楸柊桂相杣柏果'.split(''));
const FIRES = new Set('火炎焱'.split(''));
/** だれが、だれのほうへ行きたがるか。 */
const LIKES = { 犬: '人男女子童', 人: '木', 子: '女男人', 虫: '火炎月', 鳥: '木林森', 男: '田畑', 女: '子', 牛: '田', 狸: '里田畑', 羊: '羊', 馬: '門', 蛙: '水泉' };

/** bag: 下の列にある字（風がはこんでくるのは、この中から）。 */
export function createGarden({ w, h, rnd = Math.random, had = [], bag = () => [], steps = false }) {
  const g = {
    w, h, ground: h - 0.5, t: 0, clock: 0, things: [], drops: [], notes: [], found: new Set(had), wind: 0, shake: 0, flash: 0, rain: 0, next: 1, shy: false, floors: [h - 0.5], foot, // shy のあいだは、字どうしが勝手にくっつかない
    add, step, drop, over, split, remove, resize, at, light, save, load,
    /** 新しく見つけた字が出たとき。 */
    onFound: (_ch, _thing) => {},
    onSound: (_name, _thing) => {},
  };
  /** その字の足もとの段（まん中より下で、いちばん近い段）。 */
  function foot(o) {
    return g.floors.findLast((y) => y > o.y + 0.1) ?? g.ground;
  }
  const floor = (o) => foot(o) - o.size / 2;
  function terrace() {
    const room = steps && !g.shy ? Math.floor((g.h - 2.4) / STEP) : 1;
    const n = Math.max(1, Math.min(room, g.found.size >= 9 ? 3 : g.found.size >= 4 ? 2 : 1));
    if (n !== g.floors.length || g.floors[0] !== g.ground) g.floors = Array.from({ length: n }, (_, i) => g.ground - i * STEP);
  }
  terrace();
  const stands = (o) => ['stand', 'walk', 'hop'].includes(o.way) && o.blown == null;
  /** 段がいっぱいのとき、上の段へ分ける（しまっておいた庭をひらくとき）。 */
  function spread() {
    g.floors.forEach((y, i) => {
      if (i + 1 === g.floors.length) return;
      const here = g.things.filter((o) => stands(o) && foot(o) === y);
      for (let wide = here.reduce((n, o) => n + o.size, 0); wide > g.w * 0.95 && here.length > 1; ) {
        const o = here.pop();
        wide -= o.size;
        o.y = g.floors[i + 1] - o.size / 2;
      }
    });
  }
  /** どの段もいっぱいなら、しばらくさわられていない字から、風が1つずつはこび出す。下の列にある字が先。 */
  let packed = 0;
  function tidy(dt) {
    packed += dt;
    if (packed < 2.5 || g.shy) return;
    packed = 0;
    const all = g.things.filter(stands);
    if (all.reduce((n, o) => n + o.size, 0) < g.w * g.floors.length * 1.05) return;
    const o = all.filter((q) => !q.held && !q.near && !q.until && !q.fake && q.age > 15 && q !== g.kept).sort((a, b) => !!recipeOf(a.ch) - !!recipeOf(b.ch) || a.id - b.id)[0];
    if (!o) return;
    say('またね', o.x, o.y - o.size * 0.5);
    o.leave = true;
    o.blown = o.x < g.w / 2 ? -2 : g.w + 2;
    g.wind = Math.sign(o.blown) * 3;
    g.onSound('wind', o);
  }

  function make(ch, x, y, extra = {}) {
    const way = PAIRS.has(ch) ? (WAYS[ch] ?? 'stand') : (WAYS[ch] ?? 'stand');
    const o = { id: g.next++, ch, x, y, vx: 0, vy: 0, size: sizeOf(ch), way, dir: rnd() < 0.5 ? -1 : 1, age: 0, cool: 1.2, seed: rnd() * 100, rest: 0, until: 0, held: false, parts: null, born: 0, near: null, pull: 0, lean: 0, reach: 0, bored: 0, blown: null, leave: false, ...extra };
    if (way === 'sun') o.day = (Math.min(Math.max(x / g.w, 0), 1) * DAY) || 0;
    return o;
  }
  function add(ch, x, y, extra) {
    if (g.things.length >= MOST) return null;
    const o = make(ch, x, y, extra);
    g.things.push(o);
    return o;
  }
  function remove(o) {
    g.things = g.things.filter((q) => q !== o);
  }
  function resize(nw, nh) {
    const steps0 = g.things.map((o) => g.floors.indexOf(foot(o)));
    const k = nw / g.w;
    for (const o of g.things) {
      o.x *= k;
      o.y += nh - g.h;
    }
    Object.assign(g, { w: nw, h: nh, ground: nh - 0.5 });
    terrace();
    // 段がへったら、いちばん上の段へ
    g.things.forEach((o, i) => {
      if (steps0[i] >= g.floors.length && stands(o)) o.y += (steps0[i] - g.floors.length + 1) * STEP;
    });
  }
  /** 庭を、しまっておける形に。字にならない組は、もとの2つで。 */
  function save() {
    const pack = (p) => (p.parts ? [p.ch, p.parts.map(pack)] : [p.ch]);
    return g.things.filter((o) => !o.leave).flatMap((o) => (o.fake ? o.parts.map((p) => ({ ...p, x: o.x, y: o.y })) : [o])).map((o) => [Math.round((o.x / g.w) * 1000), Math.round((g.h - o.y) * 100), ...pack(o)]);
  }
  function load(list) {
    const open = ([ch, parts]) => ({ ch, parts: parts?.map(open) ?? null });
    for (const [x, up, ...rest] of list) {
      const { ch, parts } = open(rest);
      add(ch, (x / 1000) * g.w, Math.max(0.5, g.h - up / 100), { parts, age: 1, until: MEETS[ch] ?? 0 });
    }
    spread();
  }
  /** その場所の、いちばん前の字。 */
  function at(x, y, reach = 0.15) {
    return g.things.findLast((o) => Math.abs(o.x - x) < o.size / 2 + reach && Math.abs(o.y - y) < o.size / 2 + reach) ?? null;
  }
  /** 0（夜）〜1（昼）。日が1つも無いときは、昼。 */
  function light() {
    if (g.things.some((o) => o.ch === '闇' && !o.held)) return 0;
    const suns = g.things.filter((o) => '日昌晶明'.includes(o.ch) && !o.held);
    if (!suns.length) return g.things.some((o) => '月朋'.includes(o.ch)) ? 0.12 : 1;
    return Math.max(...suns.map((o) => (o.way === 'sky' ? 1 : o.day > DAY ? 0 : Math.min(1, Math.sin((o.day / DAY) * Math.PI) * 2.2))));
  }
  /** a と b をくっつけると、まだ見たことのない字になる。 */
  const fresh = (a, b) => !a.fake && !b.fake && fits(a.ch, b.ch).some((ch) => !g.found.has(ch));
  const under = (o) => o.y > g.ground + 1; // しずんだ日と月
  let glance = 0;
  /**
   * 組になる字がそばに来ると、字は気づいて、そちらへ身をのりだす（o.near、かたむきは o.lean と o.reach）。
   * 手に持っている字があれば、みんなは、まずそれを見る。
   */
  function notice(dt) {
    glance -= dt;
    if (glance <= 0) {
      glance = 0.12;
      for (const o of g.things) (o.near = null), (o.pull = 0);
      const see = (o, q, k) => {
        if (o.near && (o.near.held || (!q.held && k <= o.pull))) return;
        o.near = q;
        o.pull = Math.min(1, k);
      };
      for (let i = 0; i < g.things.length; i++)
        for (let j = i + 1; j < g.things.length; j++) {
          const a = g.things[i];
          const b = g.things[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const edge = (a.size + b.size) * 0.4;
          const sees = a.held || b.held ? SEE_HELD : SEE;
          if (dx * dx + dy * dy > (sees + edge) ** 2) continue;
          const k = 1 - (Math.sqrt(dx * dx + dy * dy) - edge) / sees;
          if (k <= 0 || under(a) || under(b) || !fresh(a, b)) continue;
          see(a, b, k);
          see(b, a, k);
        }
    }
    for (const o of g.things) {
      if (o.near && !g.things.includes(o.near)) o.near = null;
      if (!o.near && !o.lean && !o.reach) continue;
      let x = 0;
      let y = 0;
      if (o.near) {
        x = o.near.x - o.x;
        y = o.y - o.near.y;
        const k = (0.45 + 0.55 * o.pull) / (Math.sqrt(x * x + y * y) || 1);
        x *= k;
        y *= k;
      } else if (Math.abs(o.lean) + Math.abs(o.reach) < 0.004) {
        o.lean = o.reach = 0;
        continue;
      }
      o.lean += (x - o.lean) * Math.min(1, dt * 7);
      o.reach += (y - o.reach) * Math.min(1, dt * 7);
    }
  }
  /** 組になる字が、そばに1つも無いまま、しばらくたつと、相手のある字が1つ、風にのってくる。 */
  let lonely = 0;
  let guest = null;
  function visit(dt) {
    if (guest && (!g.things.includes(guest) || guest.held)) {
      guest.blown = null; // くっついたか、だれかがさわった。もう飛んでいかない
      guest = null;
    }
    if (guest) {
      guest.stay -= dt;
      if (guest.stay <= 0) {
        // さわられなかった字は、また風にのって、出ていく
        guest.blown = guest.x < g.w / 2 ? -2 : g.w + 2;
        guest.leave = true;
        guest = null;
        g.wind = 3;
      }
      return;
    }
    if (g.shy || g.things.length > MOST - 8 || g.things.some((o) => o.held || (o.near && !under(o)))) return void (lonely = Math.min(lonely, LONELY / 2));
    lonely += dt;
    if (lonely < LONELY) return;
    lonely = 0;
    const hosts = g.things.filter((o) => !['sun', 'sky', 'rain', 'wind', 'fake'].includes(o.way) && !o.until);
    const pairs = bag().filter((ch) => !['sun', 'rain', 'wind'].includes(WAYS[ch])).flatMap((ch) => hosts.filter((o) => fresh({ ch }, o)).map((o) => [ch, o]));
    if (!pairs.length) return;
    const [ch, host] = pairs[Math.floor(rnd() * pairs.length)];
    const side = host.x < g.w / 2 ? 1 : -1; // 相手の、広いほうの側へ
    guest = add(ch, side > 0 ? g.w + 1 : -1, g.floors.length > 1 ? foot(host) - 2 : g.h * 0.3);
    if (!guest) return;
    guest.stay = STAY;
    guest.blown = Math.min(Math.max(host.x + side * (host.size + guest.size) * 0.62, guest.size / 2), g.w - guest.size / 2);
    guest.dir = -side;
    g.wind = -side * 5;
    g.onSound('wind', guest);
  }
  /** 風にのっているあいだ。着いたら、落ちる。 */
  function blow(o, dt) {
    const left = o.blown - o.x;
    o.x += Math.sign(left) * Math.min(Math.abs(left), (o.leave ? 3.6 : 1.2 + Math.min(2.4, Math.abs(left))) * dt);
    if (o.leave) o.y += (g.h * 0.25 - o.y) * dt * 1.5;
    else o.y += Math.sin(g.t * 5) * dt * 0.7;
    if (Math.abs(o.blown - o.x) > 0.02) return;
    o.blown = null;
    if (o.leave) remove(o);
  }
  const say = (text, x, y, life = 1.4, size = 0.34) => g.notes.some((n) => n.text === text && n.life > n.all * 0.4) || g.notes.push({ text, x, y, life, all: life, size });

  function discover(ch, o) {
    if (!recipeOf(ch) || g.found.has(ch)) return;
    g.found.add(ch);
    g.onFound(ch, o);
  }
  /** a と b をくっつける。できた字を返す。alone は、だれも手を出していないとき。 */
  function join(a, b, alone) {
    const out = meet(a.ch, b.ch, b.x - a.x, b.y - a.y);
    if (!out || (alone && !ALONE.has(out))) return null;
    const heavy = a.way === 'stand' ? a : b.way === 'stand' ? b : a;
    const o = make(out, heavy.x, heavy.y, { parts: [slim(a), slim(b)], cool: 2.5 });
    if (WAYS[out] === undefined || out === '杲') o.y = Math.min(foot(heavy) - o.size / 2, heavy.y);
    if (out in MEETS) o.until = MEETS[out];
    g.things = g.things.filter((q) => q !== a && q !== b);
    g.things.push(o);
    act(o);
    discover(out, o);
    lonely = 0;
    g.onSound('join', o);
    return o;
  }
  const slim = (o) => ({ ch: o.ch, dx: 0, parts: o.parts, day: o.day });
  /** ばらす。もとの2つが、左右に分かれる。 */
  function split(o) {
    const parts = o.parts?.map((p) => p) ?? apart(o.ch)?.map((ch) => ({ ch }));
    if (!parts) return [];
    remove(o);
    const list = parts.map((p, i) => {
      const side = parts.length === 1 ? 0 : i ? 1 : -1;
      const q = make(p.ch, Math.min(Math.max(o.x + side * o.size * 0.42, 0.5), g.w - 0.5), o.y - 0.1, { parts: p.parts ?? null, cool: 5, dir: side || 1 });
      if (p.day !== undefined && q.way === 'sun') q.day = p.day;
      q.vx = side * 1.2;
      q.vy = -1.5;
      return q;
    });
    g.things.push(...list);
    return list;
  }
  const around = (o) =>
    g.things
      .filter((q) => q !== o && !q.held)
      .map((q) => ({ q, d: Math.max(Math.abs(q.x - o.x) / ((q.size + o.size) * 0.5), Math.abs(q.y - o.y) / ((q.size + o.size) * 0.62)) }))
      .filter((c) => c.d < 1)
      .sort((p, r) => p.d - r.d);
  /** いま手をはなしたら、くっつく相手。 */
  function over(o) {
    return around(o).find(({ q }) => meet(o.ch, q.ch, q.x - o.x, q.y - o.y))?.q ?? null;
  }
  /** 手をはなした。下に字があれば、くっつく。 */
  function drop(o) {
    o.held = false;
    o.blown = null;
    o.leave = false;
    o.cool = 0.4;
    o.vx = o.vy = 0;
    if (o.way === 'sun') o.day = Math.min(Math.max(o.x / g.w, 0.02), 0.98) * DAY;
    const near = around(o);
    for (const { q } of near) {
      const made = join(o, q, false);
      if (made) return made;
    }
    if (near.length && near[0].d < 0.62 && !near[0].q.fake && !o.fake && near[0].q.ch.length === 1 && o.ch.length === 1) return refuse(o, near[0].q);
    return null;
  }
  /** 字にならない組。いちど、くっついてみて、だめだとわかって、はなれる。 */
  function refuse(o, q) {
    const flat = Math.abs(o.x - q.x) >= Math.abs(o.y - q.y);
    const [a, b] = (flat ? o.x <= q.x : o.y <= q.y) ? [o, q] : [q, o];
    const f = make(a.ch + b.ch, q.x, q.y, { size: Math.max(a.size, b.size, 1.1), way: 'fake', fake: flat ? 'L' : 'T', parts: [slim(a), slim(b)], until: 1.15, cool: 9 });
    g.things = g.things.filter((r) => r !== a && r !== b);
    g.things.push(f);
    say('そんな字はない', f.x, f.y - f.size * 0.5 - 0.25, 1.7, 0.36);
    g.onSound('no', f);
    return f;
  }

  /** できた字の、はじめのひと動き。 */
  function act(o) {
    const { ch } = o;
    if (ch === '雷') {
      g.flash = 1;
      g.onSound('thunder', o);
      const tree = g.things.find((q) => PLANTS.has(q.ch));
      if (tree) add('火', tree.x + 0.5, tree.y);
    } else if ('嵐凩'.includes(ch)) {
      g.wind = 6 * (rnd() < 0.5 ? -1 : 1);
      g.shake = ch === '嵐' ? 1 : 0.2;
      g.onSound('wind', o);
    } else if ('岩磊'.includes(ch)) g.shake = 0.7;
    else if ('轟驫犇'.includes(ch)) {
      g.shake = 1;
      g.onSound('rumble', o);
    } else if (ch === '凪') g.wind = 0;
    else if (ch === '霖') g.rain = 14;
  }

  function step(dt) {
    g.t += dt;
    terrace();
    g.wind *= 1 - dt * 0.7;
    g.shake = Math.max(0, g.shake - dt * 1.6);
    g.flash = Math.max(0, g.flash - dt * 2.4);
    for (const o of g.things.slice()) if (!o.held) move(o, dt);
    for (const o of g.things.slice()) {
      o.age += dt;
      o.cool = Math.max(0, o.cool - dt);
      if (o.until && !o.held) {
        o.until -= dt;
        if (o.until <= 0) split(o);
      }
    }
    meetings(dt);
    room(dt);
    notice(dt);
    visit(dt);
    tidy(dt);
    weather(dt);
    for (const n of g.notes) {
      n.life -= dt;
      n.y -= dt * 0.5;
    }
    g.notes = g.notes.filter((n) => n.life > 0);
  }

  function fall(o, dt) {
    const y = floor(o);
    if (o.y < y - 0.01) {
      o.vy += 14 * dt;
      o.y += o.vy * dt;
      if (o.y >= y) {
        if (o.vy > 5) {
          g.shake = Math.max(g.shake, o.size * 0.12);
          g.onSound('land', o);
        }
        o.y = y;
        o.vy = 0;
      }
      return false;
    }
    o.y = y;
    o.vy = 0;
    return true;
  }
  /** 歩くものは、同じ段の相手のところへしか行けない。 */
  const reachable = (o, q) => o.way === 'fly' || foot(o) === foot(q);
  /** 歩くもの、飛ぶものは、いちばん行きたい所へ。まだ見たことのない字になれる相手がいれば、そのそばへ。 */
  const wish = (o) => {
    let best = null;
    if (o.bored > 0) return null;
    for (const q of g.things) if (q !== o && reachable(o, q) && !['sun', 'sky', 'rain', 'wind'].includes(q.way) && fresh(o, q) && (!best || Math.abs(q.x - o.x) < Math.abs(best.x - o.x))) best = q;
    return best;
  };
  const liked = (o) => {
    const want = LIKES[o.ch];
    if (!want) return null;
    let best = null;
    for (const q of g.things) if (q !== o && !q.held && reachable(o, q) && want.includes(q.ch) && (!best || Math.abs(q.x - o.x) < Math.abs(best.x - o.x))) best = q;
    return best;
  };
  function edges(o) {
    const pad = o.size / 2;
    if (o.x < pad) (o.x = pad), (o.dir = 1), (o.vx = Math.abs(o.vx));
    if (o.x > g.w - pad) (o.x = g.w - pad), (o.dir = -1), (o.vx = -Math.abs(o.vx));
  }

  function move(o, dt) {
    const pace = PACE[o.ch] ?? 0.5;
    if (o.way === 'fake') return;
    if (o.blown != null) return blow(o, dt);
    if (o.way === 'sun') return sail(o, dt);
    if (o.way === 'sky' || o.way === 'rain') {
      const y = o.way === 'rain' ? 1.1 : Math.min(o.y, g.h * 0.36);
      o.y += (y - o.y) * dt * 1.4 + Math.sin(g.t * 0.9 + o.seed) * dt * 0.08;
      o.x += (o.way === 'rain' ? 0.16 : 0.04) * o.dir * dt + g.wind * dt * 0.1;
      if (o.way === 'rain') g.rain = Math.max(g.rain, 0.4);
      return edges(o);
    }
    if (o.way === 'wind') {
      // 風は、右から左、左から右へ、休みながら通りぬける
      if (o.rest > 0) {
        o.rest -= dt;
        o.vx *= 1 - dt * 3;
      } else {
        o.vx += o.dir * 5 * dt;
        o.vx = Math.max(-3.4, Math.min(3.4, o.vx));
        g.wind += (o.vx * 0.9 - g.wind) * dt * 2;
      }
      o.x += o.vx * dt;
      o.y += (g.ground - 1.1 - Math.sin(g.t * 1.7 + o.seed) * 0.5 - o.y) * dt * 1.6;
      if (o.x < 0.4 || o.x > g.w - 0.4) {
        o.dir = o.x < 0.4 ? 1 : -1;
        o.rest = 3 + rnd() * 5;
        o.vx = 0;
      }
      return edges(o);
    }
    if (o.way === 'fly') {
      o.wish = (o.think = (o.think ?? 0) - dt) > 0 ? o.wish : ((o.think = 0.5), wish(o));
      const want = o.rest > 0 ? null : g.things.includes(o.wish) ? o.wish : liked(o);
      o.rest -= dt;
      if (o.rest < -6) o.rest = 5 + rnd() * 4; // ときどき行きたい所をわすれる
      const [tx, ty] = want ? [want.x, want.y - want.size * 0.5] : [o.x + o.dir * 2, g.h * 0.42 + Math.sin(g.t * 0.7 + o.seed) * g.h * 0.16];
      const d = Math.hypot(tx - o.x, ty - o.y) || 1;
      o.vx += ((tx - o.x) / d) * pace * 2.4 * dt;
      o.vy += ((ty - o.y) / d) * pace * 2.4 * dt + Math.sin(g.t * 8 + o.seed) * dt * 1.4;
      const v = Math.hypot(o.vx, o.vy);
      if (v > pace) (o.vx *= pace / v), (o.vy *= pace / v);
      o.x += (o.vx + g.wind * 0.12) * dt;
      o.y = Math.min(g.ground - o.size / 2, Math.max(o.size / 2, o.y + o.vy * dt));
      if (Math.abs(o.vx) > 0.1) o.dir = Math.sign(o.vx);
      return edges(o);
    }
    if (o.way === 'float') {
      o.y += (g.h * 0.4 + Math.sin(g.t * 0.8 + o.seed) * 0.4 - o.y) * dt * 0.6;
      o.x += o.dir * 0.12 * dt + g.wind * dt * 0.06;
      return edges(o);
    }
    if (o.vx && o.way !== 'walk') {
      o.x += o.vx * dt;
      o.vx *= 1 - dt * 5;
      if (Math.abs(o.vx) < 0.05) o.vx = 0;
      edges(o);
    }
    const down = fall(o, dt);
    if (!down) return;
    if (o.way === 'walk') {
      if (o.rest > 0) {
        o.rest -= dt;
        return;
      }
      if (rnd() < dt * 0.16) o.rest = 0.6 + rnd() * 1.6;
      o.bored = Math.max(0, o.bored - dt);
      const dear = o.near && !o.near.held && !o.bored && !o.cool ? o.near : null;
      if (dear) {
        // 組になる相手のとなりに来たら、立ちどまって、そちらを向いている
        o.dir = Math.sign(dear.x - o.x) || 1;
        if (Math.abs(dear.x - o.x) < (dear.size + o.size) * 0.5 && !fits(o.ch, dear.ch).some((ch) => ALONE.has(ch))) {
          o.rest = 3 + rnd() * 3;
          o.bored = o.rest + 6 + rnd() * 6;
          return;
        }
      } else if (rnd() < dt * 0.5) {
        const want = o.cool > 0 ? null : (wish(o) ?? liked(o));
        o.dir = want && rnd() < 0.8 ? Math.sign(want.x - o.x) || 1 : rnd() < 0.3 ? -o.dir : o.dir;
      }
      o.x += (o.dir * pace + g.wind * 0.05) * dt;
      return edges(o);
    }
    if (o.way === 'hop') {
      const wet = g.things.some((q) => '水泉淼池'.includes(q.ch) && Math.abs(q.x - o.x) < 1.5);
      if (rnd() < dt * (wet ? 1.6 : 0.9)) {
        o.vy = -(wet ? 6.5 : 4.4);
        o.y -= 0.02;
        o.vx = o.dir * (0.5 + rnd() * 0.8);
        if (rnd() < 0.3) o.dir = -o.dir;
      }
      return edges(o);
    }
    if (o.ch === '水') o.x += o.dir * 0.07 * dt;
    edges(o);
  }
  /** 日と月は、弓なりに空をわたる。しずんだら、しばらくして、また左から。 */
  function sail(o, dt) {
    o.day += dt;
    if (o.day > DAY + NIGHT) o.day = 0;
    const p = Math.min(o.day / DAY, 1);
    const x = p * g.w;
    const y = g.ground + 0.4 - Math.sin(p * Math.PI) * (g.ground - 1.3);
    const pull = Math.min(1, dt * 2.2);
    o.x += o.day < dt * 2 ? x - o.x : (x - o.x) * pull;
    o.y += o.day < dt * 2 ? y - o.y : (y - o.y) * pull;
    if (o.day > DAY) o.y = g.ground + 2;
    // 地面から出るところ。旦
    if (o.ch === '日' && o.day > 1.2 && o.day < 2 && !o.dawn) {
      o.dawn = true;
      const q = make('旦', Math.max(0.9, o.x), g.ground - 0.6, { parts: [slim(o)], until: MEETS.旦, way: 'stand' });
      g.things = g.things.filter((r) => r !== o);
      g.things.push(q);
      discover('旦', q);
      g.onSound('join', q);
    } else if (o.day > 6) o.dawn = false;
  }

  function meetings(dt) {
    for (let i = 0; i < g.things.length; i++) {
      for (let k = i + 1; k < g.things.length; k++) {
        const [a, b] = [g.things[i], g.things[k]];
        if (a.held || b.held) continue;
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const reach = (a.size + b.size) * 0.5;
        if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
        const close = Math.max(Math.abs(dx), Math.abs(dy)) / reach;
        if (!g.shy && !a.cool && !b.cool && close < 0.72 && join(a, b, true)) return;
        burn(a, b, dt);
        burn(b, a, dt);
        if (douse(a, b) || douse(b, a)) return;
        // 重なったままにならないように、置物どうしは、そっと離れる。歩くものは、重なった所では休まない
        const still = a.way === 'stand' && b.way === 'stand';
        const legs = (o) => o.way === 'walk' || o.way === 'hop';
        if (!still && close < 0.8) for (const o of [a, b]) if (legs(o) && !o.near) o.rest = 0;
        if ((still || legs(a) || legs(b)) && [a, b].every((o) => legs(o) || o.way === 'stand') && close < 0.8 && Math.abs(dy) < reach * 0.6) {
          const push = (0.8 - close) * dt * 0.9 * (Math.sign(dx) || (a.id < b.id ? 1 : -1));
          a.x -= push;
          b.x += push;
          edges(a);
          edges(b);
        }
      }
    }
  }
  /** 置物は、段ごとに順に押しあって、字が読める間をあける。はしで止まったぶんは、反対がわへ送る。 */
  function room(dt) {
    if (g.shy) return;
    for (const y of g.floors) {
      const row = g.things.filter((o) => o.way === 'stand' && !o.held && !o.fake && !o.until && o.blown == null && o.cool < 2 && foot(o) === y && Math.abs(o.y + o.size / 2 - y) < 0.1).sort((a, b) => a.x - b.x || a.id - b.id);
      const want = row.map((o) => o.x);
      const need = (i) => (row[i].size + row[i - 1].size) * 0.49;
      for (let i = 0; i < row.length; i++) want[i] = Math.max(want[i], i ? want[i - 1] + need(i) : row[i].size / 2);
      for (let i = row.length - 1; i >= 0; i--) want[i] = Math.min(want[i], i < row.length - 1 ? want[i + 1] - need(i + 1) : g.w - row[i].size / 2);
      row.forEach((o, i) => {
        o.x += Math.max(-1.6 * dt, Math.min(1.6 * dt, want[i] - o.x));
        edges(o);
      });
    }
  }
  /** 火のそばの木は、燃えて、灰になる。 */
  function burn(fire, tree, dt) {
    if (!FIRES.has(fire.ch) || !PLANTS.has(tree.ch) || tree.cool) return;
    tree.hot = (tree.hot ?? 0) + dt * (fire.ch === '火' ? 1 : 2);
    if (tree.hot < 3.2) return;
    remove(tree);
    g.things.push(make('灰', tree.x, foot(tree) - 0.5, { cool: 3 }));
    g.onSound('burn', tree);
    say('もえた', tree.x, tree.y - 0.6);
  }
  function douse(water, fire) {
    if (!'水泉淼'.includes(water.ch) || !FIRES.has(fire.ch) || fire.cool) return false;
    remove(fire);
    say('じゅっ', fire.x, fire.y - 0.4);
    g.onSound('hiss', fire);
    return true;
  }
  function weather(dt) {
    g.rain = Math.max(0, g.rain - dt);
    if (g.rain > 0 && g.drops.length < 40 && rnd() < dt * 26) {
      const cloud = g.things.filter((o) => o.way === 'rain');
      const from = cloud.length ? cloud[Math.floor(rnd() * cloud.length)] : null;
      g.drops.push({ x: from ? from.x + (rnd() - 0.5) * from.size * 3.4 : rnd() * g.w, y: from ? from.y + 0.4 : 0, v: 4 + rnd() * 3 });
    }
    for (const d of g.drops) {
      d.y += d.v * dt;
      d.x += g.wind * dt * 0.3;
    }
    g.drops = g.drops.filter((d) => d.y < g.ground);
    if (g.rain > 0) {
      const fire = g.things.find((o) => FIRES.has(o.ch) && !o.held && o.age > 2);
      if (fire && rnd() < dt * 0.6) {
        remove(fire);
        say('じゅっ', fire.x, fire.y - 0.4);
        g.onSound('hiss', fire);
      }
    }
    // 声や音は、字で出る
    for (const o of g.things) {
      if (o.held) continue;
      if (o.ch === '休' && rnd() < dt * 0.7) say('ぐう', o.x + o.size * 0.4, o.y - o.size * 0.5, 1.8);
      if (o.ch === '梟' && rnd() < dt * 0.4) say('ほう', o.x + 0.4, o.y - 0.7, 1.8);
      if (o.ch === '鳴' && rnd() < dt * 0.8) (say('ピ', o.x + 0.3, o.y - 0.5), g.onSound('chirp', o));
      if (o.ch === '吠' && rnd() < dt * 1.4) (say('ワン', o.x, o.y - 0.6), g.onSound('bark', o));
      if (o.ch === '唱' && rnd() < dt * 0.7) say('ラー', o.x, o.y - 0.6);
      if (o.ch === '音' && rnd() < dt * 0.9) (say('♪', o.x + (rnd() - 0.5), o.y - 0.5), g.onSound('note', o));
      if (o.ch === '聶' && rnd() < dt * 0.6) say('ひそひそ', o.x, o.y - 0.7);
      if ('泣泪'.includes(o.ch) && rnd() < dt * 0.6) say('ぽろ', o.x + 0.3, o.y - 0.1);
      if (o.ch === '談' && rnd() < dt * 0.5) say('なるほど', o.x, o.y - 0.7, 1.8);
      if (o.ch === '問' && rnd() < dt * 0.2) say('どなた？', o.x, o.y - 0.9, 2);
      if (o.ch === '件' && rnd() < dt * 0.12) say('雨がふる', o.x, o.y - 0.8, 2.2), (g.rain = Math.max(g.rain, 5));
    }
  }
  return g;
}
