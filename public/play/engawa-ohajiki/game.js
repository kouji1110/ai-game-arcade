import { said } from './diary.js';
import { CREAM, DARK, SANS, YELLOW, at, bead, canvasOf, chalk, dirFrom, dirTo, eyelid, fingertip, from, hand as drawHand, ring, room, scratch, shade, sling, tray, trayAt, word } from './draw.js';
import { COUNT, DT, FINGER, GOAL, H, PEOPLE, R, VMAX, W, aimFor, blocker, chance, chooser, dist, faceFor, flick, gapOf, habit, hand, judge, liftPick, live, newGame, pairs, pressPick, reachPick, readYou, rng, settle, speedFor, step, thread, threadTo, watch } from './logic.js';
import { SLEEVE, TALK, portrait } from './people.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'engawa-ohajiki';
const KEY = `${SLUG}:people`;
const KIDS = new URLSearchParams(location.search).get('kodomo') === '1';
const app = $('app');
const cv = $('floor');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/* ---- 記録 ---- */
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 記録なしで遊べる */
  }
};
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(KEY) ?? {};
  return {
    who: PEOPLE.map((_, i) => ({ won: num(d.who?.[i]?.won), lost: num(d.who?.[i]?.lost), best: num(d.who?.[i]?.best) })),
    run: num(d.run),
    top: num(d.top),
    rules: d.rules === true,
    pulled: d.pulled === true,
    faced: d.faced === true,
    passed: num(d.passed),
  };
})();
const before = read(`${SLUG}:best`) ?? {}; // 前の「縁側おはじき」（ひとりで場を進む形）の記録。消さない
const isOpen = (i) => i === 0 || save.who[i].won > 0 || save.who[i - 1].won > 0 || save.who[i - 1].lost >= 3;
const beaten = () => save.who.filter((q) => q.won).length;
function keep() {
  if (KIDS) return;
  write(KEY, save);
  if (!beaten()) return;
  const label = beaten() < PEOPLE.length ? `${PEOPLE.length}人のうち ${beaten()}人に勝った` : `${PEOPLE.length}人ぜんぶに勝った・${Math.max(1, save.top)}連勝`;
  write(`arcade:record:${SLUG}`, { label, updatedAt: Date.now() });
}
sound.on = KIDS || read(`${SLUG}:muted`) !== true;

/* ---- いまの勝負 ---- */
let mode = KIDS ? 'kids' : 'vs'; // vs / futari / kids
let no = 0;
let man = PEOPLE[0];
let g = newGame(1, []);
let seed = 1;
let phase = 'idle';
let pt = 0; // この場面になってからの秒
let clock = 0;
let pair = null; // { a, b }
let s = null; // いま、はじいている1回
let acc = 0;
let trails = new Map();
let past = []; // これまでの跡（終わりの絵に使う）
let mood = 1;
let words = [];
let flying = []; // 皿へ飛んでいくおはじき
let sparks = [];
let pull = null; // 引いている { dx, dy, len }
let pick = null; // 線を引いている { a, b, bad, x, y, drag }
let shot = null; // 相手のはじきかた
let idea = null; // 相手の考えごと
let lid = 0;
let slowmo = 0;
let ended = null;
let cut = null; // 2枚のあいだを通している指 { q, pts, kind, auto, swing }
let keyed = false; // キーボードではじいた
let kidsGot = [];
let kidsBest = 0; // 1回で、いちばん多く当てた数
const talk = (k) => {
  const q = TALK[man.id][k];
  return Array.isArray(q) ? q[Math.floor(Math.random() * q.length)] : q;
};
const say = (t) => {
  if ($('say').textContent !== t) $('say').textContent = t;
  $('say').hidden = !t;
};
const status = (t, mine = false) => {
  $('where').textContent = t;
  $('where').classList.toggle('mine', mine);
};
const go = (p) => {
  phase = p;
  pt = 0;
};
const call = () => man.call ?? man.name;
const nameOf = (who) => (mode === 'futari' ? ['ひとりめ', 'ふたりめ'][who] : who ? man.name : 'あなた');

function start(i, sd = Math.floor(Math.random() * 1e6) + 1) {
  no = i;
  man = PEOPLE[i];
  seed = sd;
  g = newGame(seed, mode === 'futari' ? ['cup'] : KIDS ? [] : man.items, mode === 'vs' ? man.count : mode === 'futari' ? 14 : COUNT);
  if (KIDS) g.w.fence = true;
  g.turn = 0;
  trails = new Map();
  past = [];
  words = [];
  flying = [];
  sparks = [];
  kidsGot = [];
  kidsBest = 0;
  pair = pick = pull = s = shot = ended = cut = null;
  lid = 0;
  mood = 1;
  app.dataset.screen = 'play';
  app.classList.toggle('two', mode === 'futari');
  layout();
  $('ok').hidden = true;
  say(mode === 'vs' ? talk('hello') : '');
  status(mode === 'vs' ? `${call()}と しょうぶ。先に${GOAL}枚` : mode === 'futari' ? `ふたりで しょうぶ。先に${GOAL}枚` : '');
  go('scatter');
  sfx.scatter();
}
const starts = () => g.w.pieces.map((p) => ({ x: W / 2 + Math.sin(p.id * 2.4) * 26, y: -14 + Math.cos(p.id * 2.4) * 8 }));

/** 次の1回。 */
function next() {
  pair = pick = pull = s = shot = cut = null;
  $('ok').hidden = true;
  if (KIDS) return kidsNext();
  if (g.over) return finish();
  if (mode === 'vs') man = watch(PEOPLE[no], g.shots);
  if (mode === 'vs' && g.turn === 0) {
    idea = chooser(man, g.w, readYou(g.shots.filter((q) => q.who === 0)), seed + g.shots.length);
    mood = 1;
    status(`${call()}が線を引く`);
    go('mull');
  } else {
    mood = 1;
    pick = { a: null, b: null, bad: false };
    const shooter = nameOf(g.turn);
    status(mode === 'futari' ? `${nameOf(1 - g.turn)}が線を引く番` : 'あなたが線を引く番', true);
    say(mode === 'futari' || !save.faced ? `${shooter}にはじかせる2枚を選ぶ` : '');
    go('choose');
  }
}
/** 相手が、どの2枚にするか考える。画面が止まらないように、1コマに少しずつ。 */
function mull() {
  const t = performance.now();
  let q = idea.next();
  while (!q.done && performance.now() - t < 7) q = idea.next();
  if (!q.done) return;
  pair = { a: q.value[0], b: q.value[1] };
  say(talk('draw'));
  if (man.id === 'bucho') lid = 1;
  go('draw');
  sfx.line();
}
function aimNow() {
  pull = null;
  status(mode === 'futari' ? `${nameOf(g.turn)}がはじく番` : KIDS ? '' : save.pulled ? 'あなたがはじく番' : 'うしろへ引いてはなす', true);
  go('aim');
}
function kidsNext() {
  if (live(g.w).length < 2) return finish();
  const all = pairs(g.w).map(([a, b]) => ({ a, b, d: dist(a, b) })).sort((x, y) => x.d - y.d);
  pair = all[Math.floor(Math.random() * Math.min(4, all.length))];
  mood = 0;
  aimNow();
}

/* ---- はじく ---- */
function shoot(dx, dy, v) {
  trails = new Map();
  s = flick(g.w, pair.a, pair.b, dx, dy, v);
  acc = 0;
  slowmo = 0;
  sfx.flick(v / VMAX);
  $('ok').hidden = true;
  status('');
  go('roll');
}
function track() {
  for (const p of g.w.pieces) {
    if (!p.on && !trails.has(p)) continue;
    const l = trails.get(p);
    if (!l) {
      if (p.vx || p.vy) trails.set(p, [[p.x, p.y]]);
      continue;
    }
    const q = l[l.length - 1];
    if (Math.abs(q[0] - p.x) + Math.abs(q[1] - p.y) > 2.5) l.push([p.x, p.y]);
  }
}
function hear() {
  for (const e of s.events.splice(0)) {
    if (e.k === 'hit') {
      sfx.clink(clamp(e.v / 320, 0.08, 1));
      if (e.v > 24) for (let i = 0; i < 7; i++) sparks.push({ x: e.x, y: e.y, a: i * 0.9 + e.x, v: 40 + e.v * 0.22, t: 0 });
    } else if (e.k === 'wall') sfx.wall(clamp(e.v / 300, 0.1, 1));
    else if (e.k === 'cup') sfx.cup(clamp(e.v / 300, 0.1, 1));
    else if (e.k === 'fall') {
      sfx.fall();
      pop(e.p.x, H + 2, 'とさっ', 17, '#ffffff', DARK);
    }
  }
  if (s.third && !s.told) {
    s.told = true;
    slowmo = 0.34;
  }
}
const pop = (x, y, text, size, color = '#ffffff', back = DARK, life = 1.2) => words.push({ x, y, text, size, color, back, life, t: 0 });

const WHY = { short: 'とどかない', wide: 'それた', other: 'ほかに当たった', fall: '庭に落ちた', tight: '指が通らない', touch: 'さわった' };
/** みんな止まった。当たっていたら、2枚のあいだに指を通す。 */
function stopped() {
  if (KIDS) return kidsAfter();
  const mine = mode === 'futari' || g.turn === 0;
  const kind = judge(s, mine ? FINGER : man.finger);
  if (kind !== 'ok') return after(kind);
  cut = { q: thread(s.a, s.b), pts: [], kind: 'ok', auto: !mine, swing: mine && keyed };
  if (cut.auto) {
    // 相手の指は、まんなかをまっすぐ通る
    const d = dist(s.a, s.b);
    const m = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
    const flip = s.b.x < s.a.x ? -1 : 1;
    const [x, y] = [((s.b.y - s.a.y) / d) * -34 * flip, ((s.b.x - s.a.x) / d) * 34 * flip];
    cut.line = [{ x: m.x - x, y: m.y - y }, { x: m.x + x, y: m.y + y }];
    cut.at = cut.line[0];
    status('');
  } else {
    sfx.touch();
    status(cut.swing ? 'あいだに来たらスペース' : mode === 'futari' ? `${nameOf(g.turn)}が、あいだに指を通す` : '2枚のあいだに指を通す', true);
    say(save.passed ? '' : mode === 'vs' ? '当たり！ さわらずに通せたら、もらえる' : '');
  }
  go('pass');
}
/** 指先が、板の p まで来た。 */
function passTo(p) {
  threadTo(cut.q, p);
  const l = cut.pts[cut.pts.length - 1];
  const now = cut.q.last ?? p;
  if (!l || dist(l, now) > 1.5) cut.pts.push({ x: now.x, y: now.y });
  if (cut.q.touch && !save.passed && !cut.again && !cut.swing) {
    // はじめての1回は、線が指の上に出ると知らない。負けにしないで、教える
    sfx.clink(0.35);
    Object.assign(cut, { again: true, held: true, at: null, pts: [], q: thread(s.a, s.b) });
    pop(clamp((s.a.x + s.b.x) / 2, 70, W - 70), (s.a.y + s.b.y) / 2 - 34, 'もう1回', 27, YELLOW, DARK, 1.6);
    status(finger?.lift ? '線は、指の少し上に出る' : 'さわらずに、まんなかを', true);
  } else if (cut.q.touch) {
    sfx.clink(0.35);
    cut.kind = 'touch';
    after('touch');
  } else if (cut.q.done) {
    sfx.pass();
    save.passed++;
    keep();
    after('ok');
  }
}
function after(how) {
  const shooter = g.turn;
  const { a, b } = pair;
  const spot = { x: b.x, y: clamp(b.y, 20, H - 10) };
  const falls = s.fell.filter((p) => p !== b);
  const { kind, to } = settle(g, s, shooter, how);
  status('');
  const first = trails.get(a);
  s.kind = kind;
  past.push({ who: shooter, kind, lines: [first, ...[...trails.values()].filter((l) => l !== first)].filter(Boolean) });
  const mine = mode === 'futari' || shooter === 0;
  const good = mode === 'futari' || to === 0;
  if (kind === 'ok') pop(spot.x, spot.y - 26, mine && mode !== 'futari' ? 'もらった' : `${nameOf(to)}のもの`, 25, good ? YELLOW : '#ffffff');
  else {
    const q = kind === 'other' ? { x: s.third.x, y: s.third.y } : kind === 'touch' ? cut.q.touch : kind === 'fall' ? { x: s.fell[0].x, y: H - 22 } : { x: a.x, y: a.y };
    pop(clamp(q.x, 60, W - 60), q.y - 27, WHY[kind], 29, '#ffffff', DARK, 2.4);
  }
  if (good) sfx.get(g.got[to].length);
  else sfx.lost();
  const n = g.got[to].length - 1;
  flying.push({ x: spot.x, y: spot.y, color: b.color, to, i: n - (kind === 'ok' ? 0 : falls.length), t: -0.45 });
  const other = 1 - shooter;
  falls.forEach((p, i) => flying.push({ x: clamp(p.x, 10, W - 10), y: H + 6, color: p.color, to: other, i: g.got[other].length - falls.length + i, t: -0.6 - i * 0.1 }));
  if (mode === 'vs') {
    if (shooter === 0) {
      mood = kind === 'ok' ? 6 : 5;
      say(talk(kind === 'ok' ? 'yok' : 'ybad'));
    } else {
      mood = kind === 'ok' ? 5 : man.id === 'okusan' ? 0 : 6;
      say(kind === 'ok' ? talk('ok') : TALK[man.id].bad[kind]);
    }
    if (man.id === 'baa') mood = 0;
  } else say('');
  $('live').textContent = `${kind === 'ok' ? '当たり' : WHY[kind]}。${nameOf(to)}のもの。${nameOf(0)}${g.got[0].length}、${nameOf(1)}${g.got[1].length}`;
  go('after');
}
function kidsAfter() {
  const hits = new Set(s.all ?? []);
  hits.delete(s.a);
  [...hits].filter((p) => p.on).forEach((p, i) => {
    p.on = false;
    kidsGot.push(p.color);
    flying.push({ x: p.x, y: p.y, color: p.color, to: 0, i: kidsGot.length - 1, t: -0.3 - i * 0.15 });
  });
  kidsBest = Math.max(kidsBest, hits.size);
  if (hits.size) {
    sfx.get(Math.min(6, kidsGot.length));
    mood = 5;
  }
  go('after');
}

/* ---- 線を引いてわたす ---- */
const faces = new Map();
function faceNow() {
  if (!pick?.a || !pick.b || pick.bad) return 1;
  const k = `${seed}:${g.shots.length}:${pick.a.id}:${pick.b.id}`;
  if (!faces.has(k)) faces.set(k, chance(man, g.w, pick.a, pick.b, seed));
  return faceFor(man, faces.get(k));
}
const BORED = 14; // これだけ考えこむと、相手はみかんを食べはじめて、顔が読めなくなる
function preview() {
  if (!pick?.a || !pick.b) return;
  const x = blocker(g.w, pick.a, pick.b);
  pick.bad = !!x && pairs(g.w).every(([a, b]) => a !== pick.a || b !== pick.b);
  pick.wall = pick.bad ? x : null;
  if (mode !== 'vs') return say(pick.bad ? 'あいだに、じゃまなものがある' : 'これでよければ、下の緑のボタン');
  mood = pt > BORED && man.id !== 'bucho' ? 4 : faceNow();
  if (pick.bad) say('あいだに、じゃまなものがある');
  else if (mood === 4) say(talk('eat'));
  else if (man.id === 'bucho') say('（顔がまったく変わらない）');
  else if (!save.faced) say(mood >= 2 ? 'こまった顔。これにしようか' : 'へいきな顔。ほかの2枚もためしてみよう');
  else say('');
}
function giveIt() {
  if (phase !== 'choose' || !pick?.a || !pick.b || pick.bad) return;
  pair = { a: pick.a, b: pick.b };
  pick = null;
  $('ok').hidden = true;
  sfx.tick();
  if (mode === 'futari') {
    say('');
    return aimNow();
  }
  if (!save.faced && g.shots.length > 2) save.faced = true;
  keep();
  const r = rng(seed * 3 + g.shots.length);
  const aim = aimFor(man, g.w, pair.a, pair.b, r);
  shot = hand(man, aim, dist(pair.a, pair.b), r);
  mood = 1;
  say('');
  status(`${call()}がはじく`);
  go('think');
}

/* ---- 指 ---- */
let finger = null;
const board = (e) => {
  const q = cv.getBoundingClientRect();
  return from(V, (e.clientX - q.left) * V.px, (e.clientY - q.top) * V.px);
};
function nearest(p, wide, not) {
  let best = null;
  for (const q of live(g.w)) {
    if (q === not) continue;
    const d = dist(q, p);
    if (d < wide && (!best || d < best.d)) best = { q, d };
  }
  return best?.q ?? null;
}
const FULL = () => clamp(Math.min(innerWidth, innerHeight) * 0.36, 110, 170); // いっぱいに引く長さ（px）
function pullOf(e) {
  const X = finger.x - e.clientX;
  const Y = finger.y - e.clientY;
  const d = Math.sqrt(X * X + Y * Y);
  const q = dirFrom(V, X / (d || 1), Y / (d || 1));
  return { dx: q.x, dy: q.y, len: Math.min(1, d / FULL()) };
}
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (finger || app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  if (phase !== 'aim' && phase !== 'choose' && phase !== 'pass') return;
  if (phase === 'pass' && cut.auto) return;
  finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
  if (phase === 'aim') {
    pull = { dx: 0, dy: -1, len: 0 };
    keyed = false;
    return;
  }
  if (phase === 'pass') {
    // 指で見えなくならないように、タッチのときは、少し上に指先を出す
    finger.lift = e.pointerType !== 'mouse';
    cut.held = false;
    cut.swing = false;
    cut.q = thread(s.a, s.b);
    cut.pts = [];
    passBy(e);
    return;
  }
  const hit = nearest(board(e), 32);
  if (!hit) return;
  const had = pick;
  pick = { bad: pick.bad, wall: pick.wall, ...pressPick(pick, hit) };
  if (pick.b && !had.b) {
    // 1枚めを押してから、2枚めを押した
    finger.set = true;
    sfx.touch();
    preview();
  } else sfx.tick();
});
cv.addEventListener('pointermove', (e) => {
  if (!finger || e.pointerId !== finger.id) return;
  if (phase === 'aim' && pull) pull = pullOf(e);
  if (phase === 'pass' && cut && !cut.auto) return cut.held ? undefined : passBy(e);
  if (phase !== 'choose' || !pick?.a || finger.set) return;
  const p = board(e);
  pick.x = p.x;
  pick.y = p.y;
  pick.drag = Math.abs(e.clientX - finger.x) + Math.abs(e.clientY - finger.y) > 12;
  const b = nearest(p, 26, pick.held ?? pick.a);
  // 2枚そろったあとは、はなした所にあるおはじきだけ。引くとちゅうで通ったものに、入れかわらない
  finger.over = b;
  const now = b && !pick.held ? reachPick(pick, b) : pick;
  if (now === pick) return;
  pick = { ...pick, ...now };
  sfx.touch();
  preview();
});
/** 画面のいちばん下でも、とどくように、下へ行くほど指先は指に近づく。 */
function passBy(e) {
  const up = finger.lift ? 52 * clamp((innerHeight - e.clientY) / 100, 0, 1) : 0;
  const p = board({ clientX: e.clientX, clientY: e.clientY - up });
  cut.at = p;
  cut.from = up ? board(e) : null;
  passTo(p);
}
function lift(e) {
  if (!finger || e.pointerId !== finger.id) return;
  if (phase === 'pass') {
    // とちゅうで、はなした。さわっていなければ、もう1回。なぜ通らなかったかも言う（黙っていて、何度もなぞった人がいた）
    if (cut.pts.length > 1) status(cut.q.inside ? 'もう少し向こうまで' : cut.q.side ? '2枚のあいだを、向こうがわまで' : '2枚の手前から、なぞりはじめる', true);
    finger = null;
    cut.at = null;
    cut.pts = [];
    cut.q = thread(s.a, s.b);
    pt = 1.2;
    return;
  }
  const q = phase === 'aim' && pull && e.type === 'pointerup' ? pullOf(e) : null;
  const { over } = finger;
  finger = null;
  if (phase === 'aim') {
    pull = null;
    if (q) flickBy(q);
  } else if (phase === 'choose' && pick) {
    const before = pick;
    const [now, pulled] = liftPick(over && pick.held ? reachPick(pick, over) : pick, pick.drag);
    pick = { ...pick, ...now, drag: false };
    if (pick.b && (pick.a !== before.a || pick.b !== before.b)) {
      sfx.touch();
      preview();
    }
    $('ok').hidden = !(pick.a && pick.b && !pick.bad);
    if (pulled && !$('ok').hidden) {
      // はじくつもりで引いた: 先に、ボタン
      say('さきに緑のボタンを押してね');
      $('ok').classList.remove('look');
      void $('ok').offsetWidth;
      $('ok').classList.add('look');
    }
  }
}
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
const speedOf = (len) => 60 + len * (VMAX - 60);
function flickBy(q) {
  if (phase !== 'aim') return;
  if (KIDS) return kidsFlick(q);
  if (q.len < 0.07) return;
  // はじめての人が、当てたいほうへなぞったとき。負けにしないで、向きだけ言う
  const { a, b } = pair;
  if (!save.pulled && mode === 'vs' && (q.dx * (b.x - a.x) + q.dy * (b.y - a.y)) / dist(a, b) < -0.2) {
    sfx.tick();
    return status('反対へ。うしろへ引いてはなす', true);
  }
  if (!save.pulled) {
    save.pulled = true;
    keep();
  }
  shoot(q.dx, q.dy, speedOf(q.len));
}
/** こども向け: 向きも強さも、だいたいでよい。さわるだけでも当たる。 */
function kidsFlick(q) {
  const { a, b } = pair;
  const d = dist(a, b);
  let dx = (b.x - a.x) / d;
  let dy = (b.y - a.y) / d;
  if (q.len > 0.15 && q.dx * dx + q.dy * dy < 0.2) [dx, dy] = [q.dx, q.dy];
  shoot(dx, dy, Math.max(speedFor(d - 2 * R + 40), speedOf(q.len) * 0.8));
}

/* ---- キーボード ---- */
let keyAt = -1;
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !KIDS) {
    if (!$('sheet').hidden) closeSheet();
    else if (app.dataset.screen === 'play') goHome();
    return;
  }
  if ((e.key === 'm' || e.key === 'M') && !KIDS) return toggleSound();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const fire = e.key === ' ' || e.key === 'Enter';
  if (phase === 'pass' && !cut.auto && (fire || e.key.startsWith('Arrow')) && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault();
    if (e.repeat || finger) return;
    if (cut.swing && fire) passAcross();
    else if (!cut.swing) {
      cut.swing = true;
      status('あいだに来たらスペース', true);
    }
    return;
  }
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (!arrow && !(fire && document.activeElement?.tagName !== 'BUTTON')) return;
  e.preventDefault();
  if (phase === 'aim') {
    if (!pull) {
      // はじめは、線のとおりの向き
      const d = dist(pair.a, pair.b);
      pull = { dx: (pair.b.x - pair.a.x) / d, dy: (pair.b.y - pair.a.y) / d, len: 0.35 };
    }
    if (arrow) {
      const t = arrow[0] * (e.shiftKey ? 0.004 : 0.016);
      const k = 1 + t * t;
      const [c, z] = [(1 - t * t) / k, (2 * t) / k];
      pull = { dx: pull.dx * c - pull.dy * z, dy: pull.dx * z + pull.dy * c, len: clamp(pull.len + arrow[1] * (e.shiftKey ? 0.01 : 0.03), 0.08, 1) };
    } else if (!e.repeat) {
      const q = pull;
      pull = null;
      keyed = true;
      flickBy(q);
    }
  } else if (phase === 'choose') {
    if (arrow) {
      const all = pairs(g.w);
      keyAt = (keyAt + (arrow[0] || arrow[1]) + all.length) % all.length;
      pick = { a: all[keyAt][0], b: all[keyAt][1], bad: false };
      preview();
      $('ok').hidden = false;
    } else giveIt();
  }
});

/** キーボードのとき: 指が2枚の上を行ったり来たりする。押した所で、まっすぐ通す。 */
function swingAt() {
  const d = dist(s.a, s.b);
  const n = 30 + d; // 両はしの外まで
  const u = ((pt * Math.min(150, 40 + d * 1.1)) / n) % 2;
  const w = ((u < 1 ? u : 2 - u) * n - 15) / d;
  const o = { x: s.a.x + (s.b.x - s.a.x) * w, y: s.a.y + (s.b.y - s.a.y) * w };
  const [x, y] = [(-(s.b.y - s.a.y) / d) * 26, ((s.b.x - s.a.x) / d) * 26];
  return { x: o.x + x, y: o.y + y, to: { x: o.x - x, y: o.y - y } };
}
function passAcross() {
  const p = swingAt();
  cut.q = thread(s.a, s.b);
  cut.pts = [];
  passTo(p);
  if (phase === 'pass') passTo(p.to);
}

/* ---- 画面の大きさ ---- */
let V = {};
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  const sw = vw > vh * 1.05;
  const bar = KIDS ? 0 : 52;
  const v = { sw, px, w: cv.width, h: cv.height, vw, vh };
  if (sw) {
    const gw = 60;
    const k = Math.min(vh / W, (vw - gw - (KIDS ? 130 : clamp(vw * 0.31, 236, 360))) / H);
    const left = vw - gw - H * k;
    v.s = k * px;
    v.ox = left * px;
    v.oy = ((vh - W * k) / 2) * px;
    v.panel = { x: 0, y: 0, w: (left - 7 * k) * px, h: v.h };
    v.garden = { x: (left + H * k) * px, y: 0, w: gw * px, h: v.h };
    v.u = px * clamp(vh / 390, 1, 1.6);
    const cell = clamp((vh - 40) / GOAL, 30, 46);
    v.mine = { x: (vw - gw / 2 - cell / 2 + 3) * px, y: ((vh - cell * GOAL) / 2) * px, cell: cell * px, up: true };
    const tc = Math.min(38, (left - 34) / GOAL);
    v.his = { x: ((left - tc * GOAL) / 2) * px, y: (vh - tc - 14) * px, cell: tc * px, up: false };
    const size = Math.min(left - 30, vh - bar - 74 - tc - 26, 270);
    v.face = { x: ((left - size) / 2) * px, y: (vh - tc - 24 - size) * px, size: size * px };
    if (KIDS) Object.assign(v.face, { x: ((left - Math.min(left - 14, 250)) / 2) * px, y: (vh - Math.min(left - 14, 250)) * px, size: Math.min(left - 14, 250) * px });
    v.say = { left: 12, bottom: tc + 24 + size + 8, width: left - 30 };
  } else {
    const foot = 58;
    const k = Math.min(vw / W, (vh - bar - clamp(vh * 0.155, 98, 170) - foot) / H);
    const spare = vh - bar - foot - H * k;
    const ph = clamp(spare, 90, 190);
    const extra = Math.max(0, spare - ph);
    const top = bar + ph;
    v.s = k * px;
    v.ox = ((vw - W * k) / 2) * px;
    v.oy = (top + 5) * px;
    v.panel = { x: 0, y: 0, w: v.w, h: top * px };
    v.garden = { x: 0, y: (top + 5 + H * k) * px, w: v.w, h: v.h - (top + H * k) * px };
    v.u = px * clamp(vw / 390, 1, 1.6);
    const cell = 40;
    v.mine = { x: Math.max((vw - cell * GOAL) / 2, mode === 'futari' ? 74 : 0) * px, y: (top + H * k + 5 + 9 + extra / 2) * px, cell: cell * px, up: false };
    const size = Math.min(ph + (KIDS ? 0 : 2), 176);
    v.face = { x: (KIDS ? (vw - size) / 2 : 6) * px, y: (top - size) * px, size: size * px };
    const tc = Math.min(34, (vw - size - 30) / GOAL);
    v.his = { x: (vw - 10 - tc * GOAL) * px, y: (top - tc - 9) * px, cell: tc * px, up: false };
    v.say = mode === 'futari' ? { left: 12, bottom: vh - top + tc + 36, width: vw - 24 } : { left: size + 16, bottom: vh - top + tc + (mode === 'futari' ? 34 : 20), width: vw - size - 26 };
  }
  if (KIDS) {
    const n = 11;
    const cell = Math.min(40, ((sw ? vh : vw) - 16) / n);
    if (sw) Object.assign(v.mine, { x: (vw - 30 - cell / 2 + 3) * px, y: ((vh - cell * n) / 2) * px, cell: cell * px });
    else Object.assign(v.mine, { x: ((vw - cell * n) / 2) * px, y: v.mine.y + ((40 - cell) / 2) * px, cell: cell * px });
  }
  V = v;
  app.classList.toggle('side', sw);
  app.style.setProperty('--left', `${v.panel.w / px}px`);
  // 板のある所（終わりの言葉を書く所）
  const box = sw ? { l: v.ox, t: 0, r: v.w - v.garden.x, b: 0 } : { l: 0, t: v.oy, r: 0, b: v.h - v.garden.y };
  for (const k in box) app.style.setProperty(`--b${k}`, `${box[k] / px}px`);
  $('say').style.left = `${v.say.left}px`;
  $('say').style.bottom = `${v.say.bottom}px`;
  $('say').style.maxWidth = `${v.say.width}px`;
  V.layer = canvasOf(v.w, v.h);
  room(V.layer.getContext('2d'), V, g.w);
}
addEventListener('resize', () => {
  if (app.dataset.screen === 'play') layout();
});

/* ---- 1コマ ---- */
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (app.dataset.screen !== 'play') return;
  clock += dt;
  if ($('sheet').hidden) tick(dt);
  paint(cx, V);
}
function tick(dt) {
  pt += dt;
  for (const l of [words, flying, sparks]) for (const q of l) q.t += dt;
  words = words.filter((q) => q.t < q.life);
  flying = flying.filter((q) => q.t < 0.55);
  sparks = sparks.filter((q) => q.t < 0.32);
  if (phase === 'scatter' && pt > 1.25) next();
  else if (phase === 'mull') mull();
  else if (phase === 'draw') {
    const quiet = man.id === 'bucho';
    lid = quiet ? clamp(1 - pt / 0.4, 0, 1) : 0;
    if (pt > (quiet ? 0.8 : 1.15)) aimNow();
  } else if (phase === 'think') {
    if (man.id === 'bucho') {
      // だれも見ていないうちに
      lid = pt < 0.7 ? clamp((pt - 0.25) / 0.3, 0, 1) : clamp(1 - (pt - 1.15) / 0.35, 0, 1);
      if (pt > 0.62 && !s) {
        trails = new Map();
        s = flick(g.w, pair.a, pair.b, shot.x, shot.y, shot.v);
        track();
        while (!s.done) {
          step(g.w, s);
          track();
        }
        s.events.length = 0;
        sfx.clink(0.25);
      }
      if (pt > 1.5) {
        const kind = judge(s, man.finger);
        if (kind === 'ok') {
          // もう通してある
          const d = dist(s.a, s.b);
          const m = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
          const [x, y] = [((s.b.y - s.a.y) / d) * 26, (-(s.b.x - s.a.x) / d) * 26];
          cut = { auto: true, pts: [{ x: m.x + x, y: m.y + y }, { x: m.x - x, y: m.y - y }] };
        }
        after(kind);
      }
    } else if (pt > 1.15) shoot(shot.x, shot.y, shot.v);
  } else if (phase === 'roll') {
    slowmo = Math.max(0, slowmo - dt);
    acc += dt * (slowmo > 0 && !calm.matches ? 0.22 : 1);
    while (acc >= DT && !s.done) {
      acc -= DT;
      step(g.w, s);
      if (KIDS) for (const e of s.events) if (e.k === 'hit') (s.all ??= []).push(e.p, e.q);
      track();
    }
    hear();
    if (s.done) stopped();
  } else if (phase === 'pass' && cut.auto) {
    const e = clamp((pt - 0.3) / 0.42, 0, 1);
    const [p, q] = cut.line;
    cut.at = { x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e };
    if (e > 0) cut.pts = [p, cut.at];
    if (e > 0 && !cut.heard) {
      cut.heard = true;
      sfx.pass();
    }
    if (pt > 0.85) after('ok');
  } else if (phase === 'after' && pt > (KIDS ? 0.8 : s.kind === 'ok' ? 1.25 : 1.6)) next();
  else if (phase === 'choose' && mode === 'vs' && pt > BORED && mood !== 4 && man.id !== 'bucho') {
    mood = 4;
    say(talk('eat'));
  }
}

function paint(c, v) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(v.layer, 0, 0);
  const base = { img: v.layer, k: 1, x: 0, y: 0 };
  // 相手
  if (mode !== 'futari') portrait(c, man.id, v.face.x, v.face.y, v.face.size, mood, clock);
  if (!v.sw) {
    c.fillStyle = '#5a3218';
    c.fillRect(0, v.panel.h, v.w, 5 * v.px);
  }
  const shown = (list, who) => list.slice(0, Math.max(0, list.length - flying.filter((q) => q.to === who).length));
  if (KIDS) tray(c, v.mine.x, v.mine.y, v.mine.cell, shown(kidsGot, 0), 11, v.mine.up, true);
  else {
    tray(c, v.his.x, v.his.y, v.his.cell, shown(g.got[1], 1).slice(0, GOAL), GOAL, v.his.up, false);
    tray(c, v.mine.x, v.mine.y, v.mine.cell, shown(g.got[0], 0).slice(0, GOAL), GOAL, v.mine.up, true);
    tag(c, v, v.mine, nameOf(0), v.sw);
    if (mode === 'futari') tag(c, v, v.his, nameOf(1), true);
  }
  // 跡
  if (s && (phase === 'roll' || phase === 'pass' || phase === 'after' || phase === 'think'))
    for (const [p, l] of trails) scratch(c, v, l, s && p === s.a ? 'rgba(255,250,235,0.8)' : 'rgba(255,229,120,0.6)', s && p === s.a ? 2.6 : 2.2);
  if (phase === 'over') for (const q of past) q.lines.forEach((l, i) => scratch(c, v, l, i ? 'rgba(255,240,215,0.34)' : q.who ? 'rgba(255,229,120,0.8)' : 'rgba(255,255,255,0.85)', i ? 1.4 : 2.1));
  // 線
  const lined = pair && (phase === 'draw' || phase === 'aim' || (phase === 'think' && !s));
  let tip = null;
  if (pull && pull.len > 0.04) c.globalAlpha = 0.4;
  if (lined) tip = chalk(c, v, pair.a, pair.b, phase === 'draw' && man.id !== 'bucho' ? ease((pt - 0.25) / 0.7) : 1);
  c.globalAlpha = 1;
  if (pick?.a) {
    if (pick.b) chalk(c, v, pick.a, pick.b, 1, pick.bad ? '#ff9a86' : YELLOW, pick.bad);
    else if (pick.drag && !pick.held) {
      c.strokeStyle = YELLOW;
      c.lineWidth = 3 * v.s;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(...at(v, pick.a.x, pick.a.y));
      c.lineTo(...at(v, pick.x, pick.y));
      c.stroke();
    }
  }
  // おはじき
  const home = phase === 'scatter' ? starts() : null;
  const spots = live(g.w).map((p) => {
    let q = p;
    if (home) {
      const e = ease((pt - 0.12 - (p.id % 5) * 0.05) / 0.85);
      q = { x: home[p.id].x + (p.x - home[p.id].x) * e, y: home[p.id].y + (p.y - home[p.id].y) * e };
    }
    const [X, Y] = at(v, q.x, q.y);
    return { p, X, Y };
  });
  for (const q of spots) shade(c, q.X, q.Y, R * v.s, q.p.color);
  for (const q of spots) bead(c, q.X, q.Y, R * v.s, q.p.color, base);
  if (lined) {
    if (phase !== 'draw' || pt > 0.2) ring(c, v, pair.a, clock, '#ffffff');
    if (phase !== 'draw' || pt > 0.9) ring(c, v, pair.b, clock, CREAM, true);
  }
  if (pick?.a) {
    ring(c, v, pick.a, clock, '#ffffff');
    if (pick.b) ring(c, v, pick.b, clock, YELLOW, true);
    if (pick.wall && pick.wall !== 'cup') ring(c, v, pick.wall, clock, '#ff6a4d');
  }
  if ((phase === 'roll' || phase === 'after') && s?.third && !KIDS) ring(c, v, s.third.p, clock * 2.4, '#ff6a4d');
  if (phase === 'aim' && pull && pull.len > 0.04) sling(c, v, pair.a, pull.dx, pull.dy, pull.len, mode === 'vs' ? man.see : 7);
  if (phase === 'aim' && !pull && (KIDS ? kidsGot.length < 3 : !save.pulled || (mode === 'futari' && g.shots.length < 2))) teachPull(c, v);
  if (phase === 'choose' && !pick?.a && (!save.faced || mode === 'futari') && g.shots.length < 4 && pt > 0.7) teachLine(c, v);
  // 相手の手
  if (mode === 'vs' && man.id !== 'bucho') {
    const skin = man.id === 'jii' || man.id === 'baa' ? '#efc498' : '#f6cfa4';
    if (phase === 'draw' && tip && pt < 1.05) {
      const q = pt < 0.25 ? at(v, pair.a.x, pair.a.y - (0.25 - pt) * 400) : tip;
      const [hx, hy] = dirTo(v, 0, 1);
      drawHand(c, q[0], q[1], v.s * 0.92, Math.atan2(hy, hx), SLEEVE[man.id], skin, 0);
    } else if (phase === 'think' || (phase === 'roll' && pt < 0.22 && g.turn === 1)) {
      const ready = phase === 'think';
      const [ux, uy] = dirTo(v, shot.x, shot.y);
      const [X, Y] = at(v, ready ? pair.a.x : s.from.x, ready ? pair.a.y : s.from.y);
      const back = (R + 5 + (ready ? (1 - ease(pt / 0.35)) * 90 : pt * 200 - 10)) * v.s;
      const wind = ready ? ease((pt - 0.3) / 0.7) : 0;
      c.globalAlpha = ready ? clamp(pt / 0.2, 0, 1) : 1 - pt / 0.22;
      drawHand(c, X - ux * back, Y - uy * back, v.s * 0.92, Math.atan2(uy, ux), SLEEVE[man.id], skin, wind + (man.full ? Math.sin(clock * 50) * 0.08 * wind : 0));
      c.globalAlpha = 1;
    }
  }
  for (const q of sparks) {
    const [x, y] = at(v, q.x, q.y);
    const r = q.t * q.v * v.s;
    c.strokeStyle = `rgba(255,250,225,${1 - q.t / 0.32})`;
    c.lineWidth = 2 * v.s;
    c.beginPath();
    c.moveTo(x + Math.cos(q.a) * r, y + Math.sin(q.a) * r);
    c.lineTo(x + Math.cos(q.a) * r * 1.5, y + Math.sin(q.a) * r * 1.5);
    c.stroke();
  }
  if (cut) {
    // 通した指の跡
    if (cut.pts.length > 1) scratch(c, v, cut.pts.map((q) => [q.x, q.y]), cut.kind === 'touch' ? '#ff9a86' : CREAM, 3.6);
    if (phase === 'pass') paintPass(c, v);
    if (phase === 'after' && cut.kind === 'touch') ring(c, v, cut.q.touch, clock, '#ff6a4d');
  }
  if (phase === 'after' && s?.kind === 'tight') narrow(c, v);
  // 皿へ
  for (const q of flying) {
    const to = q.to ? v.his : v.mine;
    const u = clamp(q.t / 0.55, 0, 1);
    const e = u * u * (3 - 2 * u);
    const [x0, y0] = at(v, q.x, q.y);
    const [x1, y1] = trayAt(to.x, to.y, to.cell, Math.min(q.i, KIDS ? 10 : GOAL - 1), to.up);
    const hop = Math.sin(e * Math.PI);
    bead(c, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - hop * 40 * v.s, (R * v.s * (1 - e) + to.cell * 0.36 * e) * (1 + hop * 0.35), q.color, null);
  }
  for (const q of words) {
    const [x, y] = at(v, q.x, q.y);
    const u = q.t / q.life;
    const grow = u < 0.12 ? 0.6 + (u / 0.12) * 0.55 : u < 0.2 ? 1.15 - ((u - 0.12) / 0.08) * 0.15 : 1;
    const size = q.size * v.px * clamp(v.s / v.px / 1.3, 0.9, 1.6) * grow;
    const half = (q.text.length * size) / 2 + 6 * v.px;
    word(c, clamp(x, half + (v.sw ? v.panel.w : 0), v.w - half), clamp(y - u * 12 * v.s, size, v.h - size * 0.7), q.text, size, q.color, q.back, u > 0.8 ? (1 - u) * 5 : 1, -0.03);
  }
  eyelid(c, v, lid);
}
/** だれの皿か。 */
function tag(c, v, q, text, above) {
  c.font = `900 ${13 * v.px}px ${SANS}`;
  c.textBaseline = 'middle';
  c.fillStyle = DARK;
  c.textAlign = above ? 'center' : 'right';
  if (above) c.fillText(text, q.x + (q.up ? q.cell / 2 : (q.cell * GOAL) / 2), q.y - 16 * v.px);
  else c.fillText(text, q.x - 10 * v.px, q.y + q.cell / 2);
}
/** はじめての人に、指の動かしかたを見せる。 */
function tapping(c, v, x, y, down) {
  c.save();
  c.translate(x, y);
  c.scale(v.s * 1.15, v.s * 1.15);
  if (down) {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 2, 11, 0, 7);
    c.stroke();
  }
  c.fillStyle = '#fff4e2';
  c.strokeStyle = DARK;
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(-4, -2, 8, 20, 4);
  c.roundRect(-9, 11, 18, 15, 6);
  c.stroke();
  c.fill();
  c.restore();
}
/** 2枚のあいだに指を通すところ。 */
function paintPass(c, v) {
  if (cut.auto) {
    const [p, q] = cut.line;
    const d = dist(p, q);
    const [ux, uy] = dirTo(v, (q.x - p.x) / d, (q.y - p.y) / d);
    c.globalAlpha = clamp(pt / 0.2, 0, 1);
    drawHand(c, ...at(v, cut.at.x, cut.at.y), v.s * 0.92, Math.atan2(uy, ux), SLEEVE[man.id], man.id === 'jii' || man.id === 'baa' ? '#efc498' : '#f6cfa4', 0);
    c.globalAlpha = 1;
    return;
  }
  if (!cut.at) {
    // なぞっているあいだは、輪で、すき間をせまく見せない
    ring(c, v, s.a, clock, '#ffffff');
    ring(c, v, s.b, clock, YELLOW);
  }
  if (cut.swing) {
    const p = swingAt();
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = 2 * v.s;
    c.setLineDash([4 * v.s, 5 * v.s]);
    c.beginPath();
    c.moveTo(...at(v, p.x, p.y));
    c.lineTo(...at(v, p.to.x, p.to.y));
    c.stroke();
    c.setLineDash([]);
    fingertip(c, v, p, null);
  } else if (cut.at) fingertip(c, v, cut.at, cut.from);
  else if (save.passed < 2 || pt > 2.5) {
    // お手本: まんなかを、まっすぐ
    const u = (clock % 1.8) / 1.8;
    const e = ease(clamp((u - 0.15) / 0.5, 0, 1));
    const d = dist(s.a, s.b);
    const m = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
    const k = v.sw === s.b.y > s.a.y ? 1 : -1;
    const [x, y] = [((s.b.y - s.a.y) / d) * 36 * k, (-(s.b.x - s.a.x) / d) * 36 * k];
    if (u > 0.9) return;
    const p = { x: m.x + x * (1 - 2 * e), y: m.y + y * (1 - 2 * e) };
    scratch(c, v, [[m.x + x, m.y + y], [p.x, p.y]], 'rgba(255,229,0,0.8)', 3);
    if (!coarse.matches) return tapping(c, v, ...at(v, p.x, p.y), u > 0.1);
    // タッチでは、指先より下に指がある
    const [X, Y] = at(v, p.x, p.y);
    const below = Y + 52 * v.px;
    fingertip(c, v, p, from(v, X, below));
    tapping(c, v, X, below, u > 0.1);
  }
}
/** 指が通らなかったすき間。 */
function narrow(c, v) {
  const d = dist(s.a, s.b) || 1;
  const m = at(v, (s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2);
  const [ux, uy] = dirTo(v, -(s.b.y - s.a.y) / d, (s.b.x - s.a.x) / d);
  c.strokeStyle = '#ff9a86';
  c.lineWidth = 3 * v.s;
  c.lineCap = 'round';
  for (const q of [-1, 1]) {
    c.beginPath();
    c.moveTo(m[0] + ux * q * 34 * v.s, m[1] + uy * q * 34 * v.s);
    c.lineTo(m[0] + ux * q * 13 * v.s, m[1] + uy * q * 13 * v.s);
    c.stroke();
  }
}
function teachPull(c, v) {
  const u = (clock % 2.3) / 2.3;
  const k = clamp((u - 0.16) / 0.42, 0, 1);
  if (u > 0.84) return;
  const { a, b } = pair;
  const d = dist(a, b);
  const dx = (b.x - a.x) / d;
  const dy = (b.y - a.y) / d;
  if (k > 0.06 && u < 0.72) sling(c, v, a, dx, dy, k * 0.5);
  const [ux, uy] = dirTo(v, dx, dy);
  const [X, Y] = at(v, a.x, a.y);
  tapping(c, v, clamp(X - ux * k * 74 * v.s, 20 * v.px, v.w - 20 * v.px), clamp(Y - uy * k * 74 * v.s, 20 * v.px, v.h - 34 * v.px), u < 0.72);
}
let lesson = null;
function teachLine(c, v) {
  if (!lesson || lesson.n !== g.shots.length || lesson.seed !== seed) {
    const all = pairs(g.w).filter(([a, b]) => dist(a, b) > 90);
    const [a, b] = all[Math.floor(all.length / 2)] ?? pairs(g.w)[0];
    lesson = { a, b, n: g.shots.length, seed };
  }
  const u = (clock % 2.2) / 2.2;
  const tip = chalk(c, v, lesson.a, lesson.b, ease((u - 0.18) / 0.5), 'rgba(255,229,0,0.75)');
  tapping(c, v, tip[0], tip[1], u > 0.1 && u < 0.8);
}

/* ---- 札 ---- */
let then = null;
function sheet(html, cls = '') {
  $('card').className = cls;
  $('card').innerHTML = html;
  for (const q of $('card').querySelectorAll('canvas[data-face]')) portrait(q.getContext('2d'), q.dataset.face, 0, 0, q.width, Number(q.dataset.mood ?? 1), 0.3);
  $('sheet').hidden = false;
  $('card').querySelector('.main, .btn')?.focus({ preventScroll: true });
}
function rules(f) {
  then = f ?? null;
  save.rules = true;
  keep();
  sheet(`<h2 id="cardTitle">遊び方</h2>
    <ol class="how">
      <li>あいてが引いた線のとおりにはじいて、その1枚だけに当てる。画面のどこで引いてもよい</li>
      <li>止まった2枚のあいだに指を通す。さわらずに通せたら、もらえる。弱く当てると、すき間がせまい</li>
      <li>しくじったら、その1枚は線を引いた人のもの</li>
      <li>次はこうたい。こんどは自分が線を引いて、あいてがはずしそうな2枚をはじかせる</li>
    </ol>
    <p class="note">さきに${GOAL}枚もらった人の勝ち。キーボードでは、指が行ったり来たりするので、あいだに来たときにスペース。</p>
    <button class="btn main" data-do="ok">${then ? 'はじめる' : 'とじる'}</button>`);
}
function list() {
  then = null;
  const rows = PEOPLE.map((m, i) => {
    const q = save.who[i];
    const state = q.won ? `${q.won}勝${q.lost}敗` : q.lost ? `${q.lost}敗` : isOpen(i) ? 'まだ' : '';
    return `<li><button data-man="${i}" class="${q.won ? 'full' : ''}" ${isOpen(i) ? '' : 'disabled'}><canvas data-face="${m.id}" width="168" height="168" aria-hidden="true"></canvas><b>${m.name}</b><span>${state}</span></button></li>`;
  });
  const old = num(before.score) ? `<p class="note">前の「縁側おはじき」（ひとりで進む形）の記録: ${num(before.score).toLocaleString('ja-JP')}点・${num(before.stage)}場め</p>` : '';
  sheet(`<h2 id="cardTitle">だれと やる？</h2><ul class="list">${rows.join('')}</ul>${old}<button class="btn" data-do="ok">とじる</button>`, 'wide');
}
function closeSheet() {
  if (ended) return;
  $('sheet').hidden = true;
  const f = then;
  then = null;
  if (f) f();
}

/* ---- 終わったとき ---- */
/** はじいた記録から、かぞえたことだけ。 */
function counted() {
  const mine = g.shots.filter((q) => q.who === 0);
  const h = habit(mine);
  const n = (k) => mine.filter((q) => q.kind === k).length;
  const ok = mine.filter((q) => q.kind === 'ok').length;
  const miss = mine.length - ok;
  if (!miss) return `${mine.length}回はじいてぜんぶもらった。`;
  const why = h.strong > h.weak && h.strong > 1 ? `${h.strong}回は強すぎた。` : h.weak > h.strong && h.weak > 1 ? `${h.weak}回はとどかなかった。` : '';
  const thin = n('tight') ? `当てたのに、指が通らなかったのが${n('tight')}回。` : n('touch') ? `通すときにさわったのが${n('touch')}回。` : '';
  return `${mine.length}回はじいて${ok}枚もらった。${thin || why}`;
}
/** わたした2枚で、相手が何回失敗したか。 */
function gave() {
  const his = g.shots.filter((q) => q.who === 1);
  const n = his.filter((q) => q.kind !== 'ok').length;
  if (!his.length) return '';
  return n ? `${call()}には${his.length}回のうち${n}回はずさせた。` : `${call()}は${his.length}回ともはずさなかった。`;
}
function finish() {
  go('over');
  words = [];
  if (KIDS) {
    ended = {};
    sfx.win();
    mood = 5;
    $('sheet').hidden = false;
    $('card').className = 'kids';
    $('card').innerHTML = `<button class="btn main" data-do="again"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.1" /><path d="M17.4 2.8v4.6h-4.6" /></svg>もういちど</button>`;
    return toDiary(said({ got: kidsGot, left: live(g.w).map((p) => p.color), best: kidsBest }), kidsPicture);
  }
  const [me, he] = g.got.map((q) => Math.min(GOAL, q.length));
  const won = g.winner === 0;
  const q = save.who[no];
  if (mode === 'vs') {
    if (won) {
      q.won++;
      q.best = Math.max(q.best, me - he);
      save.run++;
      save.top = Math.max(save.top, save.run);
    } else {
      q.lost++;
      save.run = 0;
    }
    if (g.shots.some((z) => z.who === 1)) save.faced = true;
    keep();
  }
  ended = { me, he, won, mode, line: mode === 'vs' ? talk(won ? 'lose' : 'win') : '', told: mode === 'vs' ? [counted(), gave()].filter(Boolean) : [], kuse: mode === 'vs' && (won || q.lost + q.won > 1) ? man.kuse : '' };
  if (won || mode === 'futari') sfx.win();
  else sfx.lose();
  mood = man.id === 'okusan' && won ? 3 : man.id === 'baa' ? (won ? 2 : 0) : won ? 6 : 5;
  result();
  send();
}
/** 終わりは、はじいた跡がぜんぶ残った板の上に、線を引いたのと同じチョークで。相手は、ふきだしで言う。 */
function result() {
  const { me, he, won, line, told, kuse } = ended;
  const two = ended.mode === 'futari';
  const more = !two && no + 1 < PEOPLE.length && isOpen(no + 1);
  const any = !two && won && no + 1 === PEOPLE.length;
  status('');
  say(two ? '' : line);
  sheet(`<h2 id="cardTitle">${two ? `${nameOf(g.winner)}の勝ち` : won ? '勝ち' : '負け'}<b>${two ? Math.max(me, he) : me}<i>対</i>${two ? Math.min(me, he) : he}</b></h2>
    ${told.map((q) => `<p>${q}</p>`).join('')}
    ${kuse ? `<p class="kuse">${man.name}のくせ: ${kuse}</p>` : ''}
    <div class="row">${more ? `<button class="btn ${won ? 'main' : ''}" data-do="next">${PEOPLE[no + 1].call ?? PEOPLE[no + 1].name}と やる</button>` : any ? '<button class="btn main" data-do="any">ほかの人と</button>' : ''}<button class="btn ${(more && won) || any ? '' : 'main'}" data-do="again">もう一度</button></div>`, 'result');
}
/** この勝負の絵。はじいた跡がぜんぶ残った板と、相手の顔。 */
function picture(c, w, h) {
  const k = Math.min(h / W, (w * 0.7) / (H + 10));
  const v = { sw: true, s: k, ox: w - H * k - 10 * k, oy: (h - W * k) / 2, w, h, px: k / 1.3, u: k / 1.3 };
  v.panel = { x: 0, y: 0, w: v.ox - 7 * k, h };
  v.garden = { x: v.ox + H * k, y: 0, w: 60 * k, h };
  v.layer = canvasOf(w, h);
  room(v.layer.getContext('2d'), v, g.w);
  c.drawImage(v.layer, 0, 0);
  for (const q of past) q.lines.forEach((l, i) => scratch(c, v, l, i ? 'rgba(255,240,215,0.34)' : q.who ? 'rgba(255,229,120,0.8)' : 'rgba(255,255,255,0.85)', i ? 1.4 : 2.1));
  const base = { img: v.layer, k: 1, x: 0, y: 0 };
  const on = live(g.w);
  for (const p of on) shade(c, ...at(v, p.x, p.y), R * k, p.color);
  for (const p of on) bead(c, ...at(v, p.x, p.y), R * k, p.color, base);
  const pw = v.panel.w;
  const cell = Math.min(pw * 0.152, h * 0.1);
  tray(c, (pw - cell * GOAL) / 2, cell * 0.4, cell, g.got[1].slice(0, GOAL), GOAL, false, false);
  tray(c, (pw - cell * GOAL) / 2, h - cell * 1.4, cell, g.got[0].slice(0, GOAL), GOAL, false, true);
  if (ended.mode === 'vs') {
    const size = Math.min(pw * 0.98, h - cell * 3.4);
    portrait(c, man.id, (pw - size) / 2, h - cell * 1.7 - size, size, mood, 0.4);
  } else word(c, pw / 2, h / 2, `${ended.me}対${ended.he}`, pw * 0.26, '#ffffff', DARK);
}
function photo() {
  const cv2 = canvasOf(1280, 800);
  const c = cv2.getContext('2d');
  picture(c, 1280, 800);
  const { me, he, won } = ended;
  word(c, 800, 734, ended.mode === 'vs' ? `${man.name}に${me}対${he}で${won ? '勝ち' : '負け'}` : `${nameOf(g.winner)}の勝ち`, 56, YELLOW, DARK);
  return cv2.toDataURL('image/jpeg', 0.88);
}
/** とったおはじきを、ともだちの前に、花の形にならべたところ。 */
function kidsPicture(c, w, h) {
  const k = (h * 1.12) / W;
  const v = { sw: true, s: k, ox: w * 0.3, oy: (h - W * k) / 2, w, h, px: k / 1.3, u: k / 1.3 };
  v.panel = { x: 0, y: 0, w: v.ox - 7 * k, h };
  v.garden = { x: w + 40, y: 0, w: 60 * k, h };
  v.layer = canvasOf(w, h);
  room(v.layer.getContext('2d'), v, g.w);
  c.drawImage(v.layer, 0, 0);
  portrait(c, man.id, 0, h - v.panel.w * 1.02, v.panel.w, 5, 0.4);
  const base = { img: v.layer, k: 1, x: 0, y: 0 };
  const [x, y, r] = [w * 0.65, h * 0.5, h * 0.076];
  const n = kidsGot.length - 1;
  const spots = kidsGot.map((color, i) => ({ color, x: x + (i ? Math.cos((i / n) * 6.283 - 1.57) * h * 0.31 : 0), y: y + (i ? Math.sin((i / n) * 6.283 - 1.57) * h * 0.31 : 0) }));
  for (const q of spots) shade(c, q.x, q.y, r, q.color);
  for (const q of spots) bead(c, q.x, q.y, r, q.color, base);
}
/** こどもの えにっき（/kodomo/）へ: この1回の絵と、1文。 */
function toDiary(kids, paint) {
  if (parent === window) return;
  let image;
  try {
    const q = canvasOf(960, 720);
    paint(q.getContext('2d'), 960, 720);
    image = q.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: kids, kids, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
function send() {
  if (parent === window) return;
  const { me, he, won } = ended;
  const text = ended.mode === 'vs' ? `縁側おはじき\n${man.name}に${me}対${he}で${won ? '勝ち' : '負け'}\n${man.name}「${ended.line}」` : `縁側おはじき（ふたりで）\n${nameOf(g.winner)}が${Math.max(me, he)}対${Math.min(me, he)}で勝ち`;
  let image;
  try {
    image = photo();
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}

/* ---- 画面の切りかえ ---- */
const anyone = () => Math.floor(Math.random() * PEOPLE.length);
let upNext = 0;
function refresh() {
  const i = PEOPLE.findIndex((_, k) => isOpen(k) && !save.who[k].won);
  upNext = i < 0 ? anyone() : i;
  $('goNote').textContent = i < 0 ? (save.run > 1 ? `${save.run}連勝中` : 'だれが来るかな') : `あいては${PEOPLE[i].name}`;
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const b of ['titleSound', 'sound']) $(b).setAttribute('aria-pressed', String(sound.on));
}
function goHome() {
  $('sheet').hidden = true;
  then = null;
  ended = null;
  go('idle');
  app.dataset.screen = 'title';
  refresh();
}
function begin(m, i) {
  sfx.wake();
  sfx.tick();
  mode = m;
  // はじめての人も、すぐ1枚めから。言うことは、相手の言葉とその場の1行で。
  save.rules = true;
  start(i);
}
function toggleSound() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  hush(!sound.on);
  refresh();
  if (sound.on) sfx.tick();
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  const what = b?.dataset.do;
  if (b?.dataset.man) {
    $('sheet').hidden = true;
    begin('vs', Number(b.dataset.man));
  } else if (what === 'next' || what === 'again' || what === 'any') {
    $('sheet').hidden = true;
    start(what === 'next' ? no + 1 : what === 'any' ? anyone() : no);
  } else if (b || (e.target === $('sheet') && !ended)) closeSheet();
});
$('go').addEventListener('click', () => begin('vs', upNext));
$('goTwo').addEventListener('click', () => begin('futari', 0));
$('goList').addEventListener('click', list);
$('goHelp').addEventListener('click', () => rules());
$('titleSound').addEventListener('click', toggleSound);
$('sound').addEventListener('click', toggleSound);
$('home').addEventListener('click', goHome);
$('ok').addEventListener('click', giveIt);
document.addEventListener('visibilitychange', () => {
  prev = performance.now();
  hush(document.hidden || !sound.on);
});

if (KIDS) {
  app.classList.add('kids');
  start(0);
} else refresh();
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.ohajiki = {
  state: () => ({ g, phase, pt, pair, pick, V, man, ended, mood, kidsGot }),
  start: (i, sd, m = 'vs') => ((mode = m), (save.rules = true), start(i, sd)),
  seen: () => (save.faced = save.pulled = true),
  fire: shoot,
  stop: () => ({ cut, s, gap: s && gapOf(s) }),
  pass: passTo,
  look: (a, b) => ((pick = { a, b, bad: false }), preview(), ($('ok').hidden = pick.bad)),
  give: giveIt,
  tick: (sec) => {
    for (let i = 0; i < sec * 60; i++) tick(1 / 60);
  },
  photo,
};
