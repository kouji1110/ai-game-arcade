import { CHORES, ERRANDS, PAIRS, RIVALS, STOP, TELL, TOGETHER, WAIT, comes, makeNight, plan, ranking, settle, stakes, stay, tipAt } from './logic.js';
import { LESSONS, hint, planned } from './first.js';
import { PEOPLE, hand, head, kotatsu, layout, scene } from './draw.js';

const SLUG = 'kotatsu-kara';
const $ = (id) => document.getElementById(id);
const app = $('app'), room = $('room'), ctx = room.getContext('2d');
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
const rng = Math.random;
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 音 ---------- */
let ac = null, sound = read(`${SLUG}:sound`) !== false;
function wake() {
  if (!sound) return;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; }
}
function tone(f, at, len, vol = 0.12, type = 'sine', to = f) {
  if (!ac || !sound) return;
  const t0 = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + len);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  o.connect(g).connect(ac.destination);
  o.start(t0);
  o.stop(t0 + len + 0.02);
}
const sfx = {
  bell: () => { tone(1320, 0, 0.7, 0.16, 'triangle'); tone(1046, 0.28, 0.9, 0.16, 'triangle'); },
  ring: () => { for (let i = 0; i < 8; i++) tone(i % 2 ? 860 : 690, i * 0.055, 0.06, 0.08, 'square'); },
  kettle: (k) => tone(900 + 900 * k, 0, 0.3, 0.05 + 0.05 * k, 'sine', 960 + 950 * k),
  call: () => { tone(520, 0, 0.12, 0.12, 'triangle'); tone(700, 0.12, 0.2, 0.12, 'triangle'); },
  up: () => tone(260, 0, 0.2, 0.18, 'triangle', 620),
  good: () => { [660, 880, 1100].forEach((f, i) => tone(f, i * 0.08, 0.2, 0.11, 'triangle')); },
  bad: () => { tone(220, 0, 0.35, 0.13, 'sawtooth', 110); },
  step: (v) => { tone(92, 0, 0.13, 0.5 * v, 'sine', 46); tone(180, 0, 0.05, 0.16 * v, 'triangle', 80); },
  door: () => { tone(130, 0, 0.3, 0.3, 'sawtooth', 60); tone(700, 0.05, 0.4, 0.14, 'square', 420); },
  meow: () => tone(620, 0, 0.42, 0.1, 'sawtooth', 430),
  down: () => tone(420, 0, 0.09, 0.08, 'triangle', 300),
};

/* ---------- 状態 ---------- */
const KEYS = ['Z', 'M', 'Q', 'P', 'T'];
const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
let count = Math.min(5, Math.max(2, Number(read(`${SLUG}:people`)) || 3));
let S = null, L = null, shot = null;
const pointers = new Map(), held = new Set();
let by = hover ? 'mouse' : 'touch', told = ''; // どうやって押しているか、いま出している1行

/** lesson: はじめて1人で遊ぶ人。さいしょの2つの用事で教える（first.js）。 */
function newGame(solo, lesson = false) {
  const who = solo ? ['ani', ...RIVALS] : ['ani', 'mio', 'chichi', 'jii', 'baa'].slice(0, count);
  const n = who.length, zero = () => who.map(() => 0);
  S = {
    solo, lesson, slipped: false, who, n, score: who.map(() => 10), went: zero(), idx: 0, rounds: makeNight(rng, n, solo ? 0 : -1),
    phase: 'wait', at: 0, clock: 0, lifts: [], plans: [], done: false, beat: 0, how: '',
    down: who.map((_, i) => solo && i > 0), out: who.map(() => false), going: who.map(() => false), walk: who.map(() => null),
    item: who.map(() => null), wiggle: zero(), word: who.map(() => ''), wordFor: zero(), pops: who.map(() => null),
    catK: 0, mikans: 3, mother: 0, hist: [], door: null,
  };
  if (lesson) S.rounds[0].limit = 11; // 読んでまよう時間
  shot = null;
  pointers.clear();
  held.clear();
  app.dataset.screen = 'play';
  resize();
  phase('wait');
  room.focus?.();
}

function phase(name) {
  stake([]);
  S.phase = name;
  S.at = 0;
  S.beat = 0;
  if (name === 'wait') {
    S.door = null;
    if (S.lesson && !S.idx) say('さむい、さむい', 'こたつに入ろう');
    else if (S.solo) say(hover ? 'スペースキーを押したまま' : 'ここに指を置いたまま', hover ? 'マウスで押したままでも' : '指のあいだは、こたつの中');
    else say('全員、指を置いて', '黄色くなったら、こたつの中');
  } else if (name === 'calm') {
    const r = S.rounds[S.idx];
    S.calm = S.lesson && !S.idx ? 1.4 : 0.9 + rng() * 1.5;
    if (r.cat >= 0) { S.calm += 1.2; S.catK = 0; sfx.meow(); }
    say(S.idx ? 'ぬくぬく' : 'ああ、あったかい', r.cat >= 0 ? `${label(r.cat)}にねこが乗った。起こすと−3点` : `${S.idx + 1} / ${S.rounds.length}`);
  } else if (name === 'call') begin();
}
const label = (i) => (S.solo && i === 0 ? 'あなた' : PEOPLE[S.who[i]].name);

/** 用事がくる。 */
function begin() {
  const r = S.rounds[S.idx];
  S.lifts = [];
  S.plans = S.who.map((id, i) => (S.solo && i ? (S.lesson ? planned(id, S.idx) : plan(id, r, S.went[i], rng)) : null));
  S.motherHeard = false;
  const easy = S.lesson && !S.idx;
  stake(stakes(r, false, 0, S.n));
  if (r.kind === 'pair') {
    const e = PAIRS[r.id];
    say(e.say, e.ask, true);
    sfx.call();
  } else if (r.kind === 'need') {
    const e = ERRANDS[r.id];
    say(e.say, easy ? '待つほど行く人の点が上がる' : e.ask, true);
    if (r.id === 'mikan') S.mikans = 0;
    if (r.id === 'denwa') sfx.ring(); else sfx.call();
  } else if (r.kind === 'bell') { say('ピンポーン', '……'); sfx.bell(); }
  else if (r.kind === 'otoshi') { say('お年玉', '……'); sfx.call(); }
  else { say('母さんが見まわりにくる', '見つかる前に出て。ねばるほど点', true); sfx.call(); }
}

function lift(p) {
  if (S.lifts.some((l) => l.p === p)) return;
  const r = S.rounds[S.idx];
  S.lifts.push({ p, t: S.at });
  S.out[p] = true;
  S.going[p] = true;
  S.walk[p] = 0;
  sfx.up();
  if (r.kind === 'pair') {
    // みんな、先に出た人の戸口へ
    S.door ??= { side: L.seats[p].side, who: [] };
    S.door.who.push(p);
    S.word[p] = '';
    if (S.door.who.length === 1) { say('あと1人！', `${label(p)}が戸口で待ってる`, true); stake(stakes(r, true, 0, S.n)); }
  }
  if (r.kind === 'last') { S.score[p] += stay(S.at); S.pops[p] = { n: stay(S.at), age: 0 }; }
}

const WORDS = { jii: 'どっこい……', chichi: 'もぞもぞ', mio: '' };

function tickCall(dt) {
  const r = S.rounds[S.idx], first = S.lifts.length ? Math.min(...S.lifts.map((l) => l.t)) : null;
  // 音と、つづきの言葉
  const every = r.kind === 'need' ? { yakan: 0.24, denwa: 1.3 }[r.id] : 0;
  if (every && S.at - S.beat * every > every) { S.beat++; if (r.id === 'yakan') sfx.kettle(Math.min(1, S.at / r.limit)); else sfx.ring(); }
  if (r.kind === 'bell' && !S.beat && S.at >= TELL.bell) {
    S.beat = 1;
    stake(stakes(r, true));
    if (r.rings === 2) { sfx.bell(); say('ピンポーン、ピンポーン', '', true); } else say('ピンポーン', '1回だけ');
  }
  if (r.kind === 'otoshi' && !S.beat && S.at >= TELL.otoshi) {
    S.beat = 1;
    stake(stakes(r, true));
    if (r.real) { sfx.good(); say('お年玉だよ！', '', true); } else say('お年玉はまだ先でしょ', '');
  }
  // 1人用の3人
  if (r.kind === 'pair') return tickPair(r, dt);
  if (r.kind === 'need' && first === null) raise(tipAt(r, S.at));
  S.plans.forEach((pl, i) => {
    if (!pl) return;
    for (const m of pl.moves) if (S.at >= m && S.at - dt < m) { S.wiggle[i] = 0.75; S.word[i] = pl.say ?? WORDS[S.who[i]]; S.wordFor[i] = 1; }
    if (pl.go === null || S.out[i] || S.at < pl.go) return;
    if (r.kind === 'need' && first !== null && pl.go > first + STOP) { pl.go = null; return; }
    lift(i);
  });
  if (r.kind === 'last') return tickLast();
  const useful = S.lifts.filter((l) => l.p !== r.cat);
  if (useful.length) {
    const t = Math.min(...useful.map((l) => l.t));
    if (S.at >= Math.max(t + TOGETHER, r.kind === 'need' ? 0 : TELL[r.kind] + 0.5)) resolve();
  } else if (S.at >= r.limit) resolve();
}

function tickPair(r, dt) {
  S.plans.forEach((pl, i) => {
    if (!pl) return;
    for (const m of pl.moves) if (S.at >= m && S.at - dt < m && !S.out[i]) { S.wiggle[i] = 0.75; S.word[i] = pl.say ?? ''; S.wordFor[i] = 6; }
    if (S.out[i]) return;
    const t = comes(pl, S.lifts, S.who);
    if (t !== null && S.at >= t) lift(i);
  });
  const [first, second] = S.lifts;
  if (second ? S.at >= second.t + TOGETHER : S.at >= (first ? first.t + WAIT : r.limit)) resolve();
}

function tickLast() {
  const r = S.rounds[S.idx], real = r.comes - 1.7;
  raise(stay(S.at));
  const steps = (from, vols) => vols.forEach((v, k) => {
    const t = from + k * 0.42;
    if (S.at >= t && S.at - S.dt < t) { sfx.step(v); say('トン、'.repeat(k + 1).slice(0, -1), '', v > 0.6); }
  });
  if (r.feint >= 0) {
    steps(r.feint, [0.6, 0.42, 0.24]);
    if (S.at >= r.feint + 1.7 && S.at - S.dt < r.feint + 1.7) say('……通りすぎた', '');
  }
  steps(real, [0.45, 0.65, 0.85, 1]);
  const heard = (from) => S.at >= from && S.at - S.dt < from;
  if (S.solo && (heard(real) || (r.feint >= 0 && heard(r.feint)))) {
    S.plans.forEach((pl, i) => {
      if (!pl || S.out[i]) return;
      if (S.at < real && rng() < 0.55) return;
      pl.go = Math.min(pl.go ?? 99, S.at + pl.flee);
    });
  }
  if (S.at >= r.comes) { S.mother = 0.01; sfx.door(); return resolve(); }
  if (S.lifts.length === S.n) resolve();
}

function resolve() {
  const r = S.rounds[S.idx], res = settle(r, S.lifts, S.n);
  S.how = res.how;
  stake([]);
  S.word.fill('');
  S.phase = 'out';
  S.at = 0;
  res.delta.forEach((d, i) => {
    // 見まわりの点は、出たときにもう入っている
    if (r.kind === 'last' && res.out.includes(i)) return;
    S.score[i] += d;
    if (d) S.pops[i] = { n: d, age: 0 };
  });
  S.who.forEach((_, i) => { S.went[i] = res.out.includes(i) ? 0 : S.went[i] + (r.kind === 'need' ? 1 : 0); });
  const names = res.out.map(label), first = names[0];
  const ok = { pair: 1, one: 1, parcel: 1, money: 1, calm: 1, clean: 1, quiet: 1 }[res.how];
  (ok ? sfx.good : sfx.bad)();
  if (r.kind === 'pair') {
    const e = PAIRS[r.id];
    if (res.how === 'pair') say(e.done, `${names[0]}と${names[1]}が＋\u20603点${names[2] ? `。${names.slice(2).join('と')}は−\u20601点` : ''}`);
    else if (res.how === 'alone') say(`${first}はひとりで戻った`, S.n === 2 ? 'だれも来なかった。2人とも−2点' : 'だれも来なかった。待った人は−2点');
    else {
      // 合図が本当だったことを、終わったあとに言う
      const truth = S.solo ? { chichi: '父はだれかを待っていた。', mio: 'ミオはあなたを待っていた。', none: '父の、言ったとおり。' }[r.lead] ?? '' : '';
      say('だれも行かなかった', `${truth}全員−\u20601点`);
    }
    if (S.solo) write(`${SLUG}:pair`, true);
  } else if (r.kind === 'need') {
    const e = ERRANDS[r.id], did = names.filter((_, k) => res.out[k] !== r.cat);
    if (res.how === 'one') say(`行ったの\u2060は${did[0]}`, `${e.back ? `${e.back}。` : ''}お駄賃は${res.delta[res.out[0]]}点。残った人は＋2点`);
    else if (res.how === 'both') say(did.length > 2 ? `${did.length}人で行った` : `${did.join('と')}がいっしょに行った`, '1人でよかった。出た人は−1点');
    else if (res.how === 'none') say('だれも行かなかった', `${e.none}。全員−2点`);
    else say('ねこが起きた', did.length ? `用事は${did[0]}がすませた` : 'しかも、用事はそのまま');
    if (res.how === 'one' || res.how === 'both' || did.length) { if (r.id === 'mikan') { S.mikans = 3; S.item[res.out[0]] = '#e0892a'; } else S.item[res.out[0]] = { touyu: '#c23a2e' }[r.id] ?? null; } else if (r.id === 'mikan') S.mikans = 1;
  } else if (res.how === 'parcel') { say(`${first}がいちばん`, '2回鳴らすのは宅配便。カニが来た'); S.item[res.out[0]] = '#c79a5b'; }
  else if (res.how === 'duty') say('町内会の当番だった', `1回だけは町内会。${first}は話が長びいた`);
  else if (res.how === 'quiet') say('町内会だったらしい', '1回だけ鳴らすのは町内会。宅配便は2回');
  else if (res.how === 'missed') say(r.kind === 'bell' ? '宅配便、帰っちゃった' : 'だれも、いらないの？', r.kind === 'bell' ? '2回鳴らすのは宅配便。カニだった' : 'お年玉はしまわれました');
  else if (res.how === 'money') { say(`${first}がもらった`, '早い者勝ち'); S.item[res.out[0]] = '#ffffff'; }
  else if (res.how === 'fooled') say(`${names.join('と')}が飛びだした`, 'まだ12月です');
  else if (res.how === 'calm') say('だれも、だまされない', '全員に＋1点');
  else if (res.how === 'clean') say('こたつは、からっぽ', '母さんは何も言わずに帰った');
  else say('「まだ入ってるの！」', '全員、かたづけ。残った人は−4点');
  S.hist.push(res.how);
  if (r.kind === 'last') { S.done = true; shot = picture(); }
}

function tick(dt) {
  S.dt = dt;
  S.clock += dt;
  S.at += dt;
  S.who.forEach((_, i) => {
    S.wiggle[i] = Math.max(0, S.wiggle[i] - dt);
    if (S.wordFor[i] > 0 && (S.wordFor[i] -= dt) <= 0) S.word[i] = '';
    if (S.pops[i] && (S.pops[i].age += dt) > 2.4) S.pops[i] = null;
    if (S.walk[i] === null) return;
    if (S.going[i]) S.walk[i] = Math.min(1, S.walk[i] + dt / 0.9);
    else if ((S.walk[i] -= dt / 0.8) <= 0) { S.walk[i] = null; S.out[i] = false; S.item[i] = null; if (S.solo && i) S.down[i] = true; }
  });
  const r = S.rounds[S.idx];
  if (S.mother > 0) S.mother = Math.min(1, S.mother + dt / 0.35);
  const catWants = r?.cat >= 0 && (S.phase === 'calm' || S.phase === 'call' || (S.phase === 'out' && S.how !== 'cat')) ? 1 : 0;
  S.catK += Math.max(-dt * 2.4, Math.min(dt * 1.1, catWants - S.catK));
  if (S.phase === 'wait') { if (S.down.every(Boolean) && S.out.every((o) => !o)) phase('calm'); }
  else if (S.phase === 'calm') {
    if (!S.down.every(Boolean)) { S.slipped = true; phase('wait'); }
    else if (S.at > S.calm) phase('call');
  } else if (S.phase === 'call') tickCall(dt);
  else if (S.phase === 'out') {
    if (S.done) { if (S.at > 3.4) finish(); return; }
    if (S.at > 1.5) S.going.fill(false);
    if (S.at > 2.5 && S.out.every((o) => !o)) {
      S.idx++;
      if (S.lesson && S.idx >= LESSONS) { S.lesson = false; write(`${SLUG}:solo`, true); }
      phase('wait');
    }
  }
}

/* ---------- 絵 ---------- */
function mood(i) {
  if (S.out[i]) return 'cold';
  const r = S.rounds[S.idx];
  if (S.phase === 'out') { const p = S.pops[i]; return p?.n > 0 ? 'joy' : p?.n < 0 ? 'sad' : 'warm'; }
  if (S.phase === 'call') return S.wiggle[i] > 0 ? 'shifty' : r.cat === i ? 'joy' : r.kind === 'last' || S.at < 0.9 ? 'alert' : S.who[i] === 'mio' && r.kind === 'need' && r.id !== 'aisu' ? 'doze' : S.at > r.limit * 0.62 ? 'shifty' : 'alert';
  return S.who[i] === 'jii' ? 'doze' : 'warm';
}
/** 天板のふちに出る、のこりの時間。2人の用事で待っている人がいれば、その人が待てる間。 */
function timeLeft() {
  const r = S.rounds[S.idx];
  if (S.phase !== 'call' || (r.kind !== 'need' && r.kind !== 'pair')) return null;
  if (r.kind === 'pair' && S.lifts.length) return Math.max(0, 1 - (S.at - S.lifts[0].t) / WAIT);
  return Math.max(0, 1 - S.at / r.limit);
}
/** はじめて2人の用事で、だれかが待っているときの1行。 */
function pairHint() {
  if (!S.solo || S.phase !== 'call' || S.rounds[S.idx].kind !== 'pair' || S.lifts.length !== 1 || !S.down[0] || read(`${SLUG}:pair`)) return null;
  return { text: by === 'key' ? 'はなすと、2人になる' : '指をはなすと、2人になる', seat: 0, hand: by === 'key' ? undefined : 'lift' };
}
const view = () => ({
  t: S.clock, down: S.down, out: S.out, going: S.going, walk: S.walk, item: S.item, wiggle: calmMotion ? S.wiggle.map(() => 0) : S.wiggle, word: S.word, score: S.score, pops: S.pops,
  mood: S.who.map((_, i) => mood(i)), cat: S.rounds[S.idx]?.cat >= 0 ? S.rounds[S.idx].cat : -1, catK: S.catK, mikans: S.mikans, mother: S.mother,
  pic: S.phase === 'call' || S.phase === 'out' ? (S.rounds[S.idx].id ?? S.rounds[S.idx].kind) : null,
  left: timeLeft(),
  door: S.door, waiting: S.phase === 'call' && S.door?.who.length === 1,
  done: S.phase === 'out' && S.how === 'pair' ? Math.min(1, S.at / 0.9) : 0,
  helpers: S.phase === 'out' && S.how === 'pair' ? S.door.who.slice(0, 2).map((i) => S.who[i]) : null,
  call: S.phase === 'wait' || (S.phase === 'out' && !S.done && S.at > 1.7),
  labels: S.who.map((_, i) => (hover ? (S.solo ? 'Space' : KEYS[i]) : '')),
});
function paint() {
  const d = room.width / L.w;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  scene(ctx, L, view());
  tell(S.lesson ? hint(S, by) : pairHint());
}
/** はじめての人への1行と、手。自分の席なら、ふとんのはしに。ほかの人なら、名前の下に。横長のスマホでは、自分の座ぶとんの横に。 */
function tell(q) {
  const el = $('tag'), text = q?.text ?? '';
  if (text !== told) {
    told = text;
    el.textContent = text;
    if (text) $('live').textContent = `${$('sayA').querySelector('b').textContent} ${$('sayA').querySelector('span').textContent} ${text}`;
  }
  if (!q) return;
  const low = L.h < 480, s = L.seats[low ? 0 : q.seat], half = el.offsetWidth / 2 + 8;
  const x = low ? s.x - L.P - half : Math.max(half, Math.min(L.w - half, s.x));
  const y = low ? s.padY - el.offsetHeight / 2 : s.up ? L.futon.y + L.pill + 12 : L.futon.y + L.futon.h - el.offsetHeight - 4;
  el.classList.toggle('under', s.up);
  el.classList.toggle('beside', low);
  el.style.setProperty('--tail', `${s.x - x}px`);
  el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translateX(-50%)`;
  if (q.hand) hand(ctx, s.x, s.padY, q.hand, calmMotion ? 0.5 : S.clock);
}
function resize() {
  const d = Math.min(2, devicePixelRatio || 1), w = app.clientWidth, h = app.clientHeight;
  if (S && app.dataset.screen === 'play') {
    room.width = Math.round(w * d);
    room.height = Math.round(h * d);
    L = layout(w, h, S.who, S.solo);
    const b = L.table, q = L.pic, two = !S.solo;
    const box = (el, x, y, bw, bh) => { Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${bw}px`, height: `${bh}px` }); const k = Math.min(bw / 9.4, bh / 3.2, w > 1000 ? 50 : 34); el.style.setProperty('--big', `${Math.max(16, k)}px`); el.style.setProperty('--small', `${Math.max(13, k * 0.58)}px`); };
    $('sayB').hidden = !two;
    const under = q.y + q.r * 1.16, beside = q.x + q.r * 1.16;
    if (!two && L.wide) box($('sayA'), beside + 4, b.y + 8, b.x + b.w - beside - 12, b.h - 16);
    else if (!two) box($('sayA'), b.x + 8, under, b.w - 16, Math.min(190, b.y + b.h - 8 - under));
    else if (L.wide) { const bw = b.x + b.w - beside - 10; box($('sayB'), b.x + 8, b.y + 6, bw, b.h - 12); box($('sayA'), beside + 2, b.y + 6, bw, b.h - 12); }
    else { const bh = b.y + b.h - under - 8; box($('sayB'), b.x + 8, b.y + 8, b.w - 16, bh); box($('sayA'), b.x + 8, under, b.w - 16, bh); }
    const y = b.y + b.h / 2 - 22;
    Object.assign($('home').style, { left: `${b.x - 51}px`, top: `${y}px` });
    Object.assign($('sound').style, { left: `${b.x + b.w + 7}px`, top: `${y}px` });
  }
}
/** 何点になるかの札。入りきらないときは、上のひとことを引っこめ、言いかたを短くし、さいごに3つめをはずす。 */
const TIGHT = ['tight', 'tiny', 'least'];
function stake(list) {
  for (const id of ['sayA', 'sayB']) {
    const el = $(id);
    el.querySelector('p').innerHTML = list.map(([word, n, short]) => `<i><s>${word}</s><em>${short}</em><u class="${n < 0 ? 'minus' : ''}">${n >= 0 ? `＋${n}` : `−${-n}`}</u></i>`).join('');
    el.classList.remove(...TIGHT);
    if (list.length) requestAnimationFrame(() => { for (const k of TIGHT) if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) el.classList.add(k); });
  }
}
/** 1つめの点（お駄賃・いま出たときの点）が上がったら、そこだけ書きかえる。 */
function raise(n) {
  for (const u of document.querySelectorAll('.say p i:first-child u')) if (u.textContent !== `＋${n}`) {
    if (n) { u.classList.remove('up'); void u.offsetWidth; u.classList.add('up'); if (u.closest('#sayA')) tone(560 + n * 90, 0, 0.09, 0.07, 'triangle'); }
    u.textContent = `＋${n}`;
  }
}
function say(big, small, hot = false) {
  for (const id of ['sayA', 'sayB']) {
    $(id).querySelector('b').textContent = big;
    $(id).querySelector('span').textContent = small;
    $(id).classList.toggle('hot', hot);
  }
  $('live').textContent = `${big} ${small}`;
}

/** 送る絵: いまの部屋を、横長に。 */
function picture() {
  try {
    const cv = document.createElement('canvas');
    cv.width = 1280;
    cv.height = 800;
    const c = cv.getContext('2d');
    c.scale(2, 2);
    const v = view();
    scene(c, layout(640, 400, S.who, S.solo), { ...v, pops: S.pops.map(() => null), labels: S.who.map(() => ''), left: null, call: false });
    c.fillStyle = '#fffaf0';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 22px "Hiragino Sans","Noto Sans JP",sans-serif';
    c.fillText(S.how === 'clean' ? 'こたつは、からっぽ' : '「まだ入ってるの！」', 320, 200);
    return cv.toDataURL('image/jpeg', 0.86);
  } catch { return undefined; }
}

/* ---------- おわり ---------- */
function finish() {
  const rank = ranking(S.score), order = S.who.map((_, i) => i).sort((a, b) => S.score[b] - S.score[a]);
  const n = S.n, low = Math.min(...S.score), losers = order.filter((i) => S.score[i] === low);
  app.dataset.screen = 'result';
  const mine = rank[0];
  const none = S.hist.filter((h) => h === 'none').length;
  if (S.solo) {
    const tied = order.filter((i) => i && S.score[i] === S.score[0]).map(label);
    $('rHead').textContent = mine === 1 && tied.length ? `${tied.join('と')}と同点でいちばん` : ['いちばん、ぬくぬく', '2番めにぬくぬく', 'すこし足が寒い', 'いちばん、寒い席'][mine - 1];
    const best = read(`${SLUG}:best`);
    const better = typeof best !== 'number' || S.score[0] > best;
    if (better) write(`${SLUG}:best`, S.score[0]);
    try { localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `こたつの点 さいこう ${better ? S.score[0] : best}点`, updatedAt: Date.now() })); } catch { /* fine */ }
    const wentOut = S.score[0];
    $('rText').textContent = none > 1 ? `だれも行かなかった用事が${none}つ。待つほどお駄賃は上がります。上がったら、だれかより先に。` : better && typeof best === 'number' ? `これまでの最高、${best}点をこえました。` : `これまでの最高は${better ? wentOut : best}点。`;
  } else {
    $('rHead').textContent = `${order.filter((i) => rank[i] === 1).map(label).join('と')}がいちばんぬくぬく`;
    const all = losers.length === n;
    $('rText').textContent = all ? 'ぜんいん同じ点。ほんとうの用事はじゃんけんで。' : `${losers.map(label).join("と")}の席の人はほんとうに${CHORES[Math.floor(rng() * CHORES.length)]}。`;
  }
  $('rank').replaceChildren(...order.map((i) => {
    const li = document.createElement('li'), cv = document.createElement('canvas'), name = document.createElement('span'), pt = document.createElement('b');
    if (S.solo && i === 0) li.className = 'me';
    cv.width = cv.height = 132;
    const c = cv.getContext('2d');
    c.translate(66, 74);
    c.scale(43, 43);
    head(c, S.who[i], { mood: rank[i] === 1 ? 'joy' : S.score[i] === low ? 'cold' : 'warm' });
    name.textContent = label(i);
    pt.textContent = String(S.score[i]);
    li.append(cv, name, pt);
    return li;
  }));
  const text = S.solo
    ? `こたつを出るのはだれ？\nわたしは4人中${mine}番め（${S.score[0]}点）`
    : `こたつを出るのはだれ？\n${n}人で遊んで、最後の用事は${losers.length === n ? 'じゃんけん' : losers.map(label).join('と')}`;
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, image: shot ?? undefined, text }, location.origin); } catch { /* not in a frame */ }
}

/* ---------- 指とキー ---------- */
function press(p) {
  wake();
  if (S.down[p] || S.out[p]) return;
  S.down[p] = true;
  sfx.down();
}
function release(p) {
  if (!S || !S.down[p]) return;
  if ([...pointers.values()].includes(p) || held.has(p)) return;
  S.down[p] = false;
  if (S.phase === 'call') lift(p);
}
/** 指が、どの席のものか。1人用は、画面のどこでも自分。 */
function seatAt(x, y) {
  if (S.solo) return 0;
  let best = -1, near = L.P * 2.1;
  L.seats.forEach((s, i) => { const d = Math.hypot(x - s.x, y - s.padY); if (d < near) { near = d; best = i; } });
  return best;
}
// 外に出ているあいだに指を置いた人も、もどってきたら、そのまま入れる
const settleDown = () => { for (const p of [...pointers.values(), ...held]) if (!S.down[p] && !S.out[p]) press(p); };
room.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!S) return;
  by = e.pointerType === 'touch' ? 'touch' : 'mouse';
  const p = seatAt(e.clientX, e.clientY);
  if (p < 0) return;
  try { room.setPointerCapture(e.pointerId); } catch { /* gone already */ }
  pointers.set(e.pointerId, p);
  press(p);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) room.addEventListener(ev, (e) => {
  const p = pointers.get(e.pointerId);
  if (p === undefined) return;
  pointers.delete(e.pointerId);
  release(p);
});
for (const ev of ['touchstart', 'touchmove']) room.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
addEventListener('contextmenu', (e) => e.preventDefault());
const keySeat = (e) => (S.solo ? (e.code === 'Space' ? 0 : -1) : KEYS.slice(0, S.n).indexOf(e.code.replace('Key', '')));
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) { if (e.key === ' ' && !e.repeat && document.activeElement?.tagName === 'BUTTON') document.activeElement.click(); return; }
  if (e.key === 'Escape') return title();
  const p = keySeat(e);
  if (p < 0) return;
  e.preventDefault();
  if (e.repeat) return;
  by = 'key';
  held.add(p);
  press(p);
});
addEventListener('keyup', (e) => {
  if (!S || app.dataset.screen !== 'play') return;
  const p = keySeat(e);
  if (p < 0) return;
  e.preventDefault();
  held.delete(p);
  release(p);
});
/** 画面をはなれたら、その回をやりなおす。 */
function away() {
  if (!S || app.dataset.screen !== 'play') return;
  pointers.clear();
  held.clear();
  S.down = S.who.map((_, i) => S.solo && i > 0);
  if (S.phase === 'call' || S.phase === 'calm') {
    S.lifts = [];
    if (S.rounds[S.idx].kind === 'last') S.who.forEach((_, i) => { if (S.out[i]) S.score[i] -= S.pops[i]?.n ?? 0; });
    S.out.fill(false);
    S.walk.fill(null);
    S.mikans = 3;
    phase('wait');
  }
}
addEventListener('blur', away);
document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });

/* ---------- 画面 ---------- */
function title() {
  app.dataset.screen = 'title';
  S = null;
  pick(count);
}
function pick(n) {
  count = n;
  write(`${SLUG}:people`, n);
  $('count').textContent = n;
  for (const b of document.querySelectorAll('[data-n]')) b.setAttribute('aria-pressed', String(Number(b.dataset.n) === n));
}
let after = null;
function rules(then) {
  after = then;
  $('hKeys').textContent = hover ? `1人のときはスペースキーを押したまま。みんなのときは、1人1つずつキーを押したまま（${KEYS.join('・')}）。` : '';
  $('hClose').textContent = then ? 'こたつに入る' : 'とじる';
  $('sheet').hidden = false;
  $('sheet').querySelector('details').open = false;
  $('hClose').focus({ preventScroll: true });
}
// 1人なら、読まずにこたつへ。みんなで遊ぶときだけは、だれかが声に出して読む札から
const start = (solo) => (e) => {
  wake();
  document.activeElement?.blur();
  if (solo && hover && !e.detail) by = 'key';
  if (solo) return newGame(true, !read(`${SLUG}:rules`) && !read(`${SLUG}:solo`));
  if (read(`${SLUG}:rules`)) return newGame(false);
  rules(() => newGame(false));
};
$('hClose').addEventListener('click', () => {
  wake();
  $('sheet').hidden = true;
  if (after) { write(`${SLUG}:rules`, true); after(); }
  after = null;
});
$('solo').addEventListener('click', start(true));
$('group').addEventListener('click', start(false));
$('help').addEventListener('click', () => rules(null));
$('home').addEventListener('click', title);
$('rHome').addEventListener('click', title);
$('rAgain').addEventListener('click', () => { wake(); newGame(S.solo); });
for (const b of document.querySelectorAll('[data-n]')) b.addEventListener('click', () => pick(Number(b.dataset.n)));
const showSound = () => $('sound').setAttribute('aria-pressed', String(sound));
$('sound').addEventListener('click', () => { sound = !sound; write(`${SLUG}:sound`, sound); showSound(); wake(); });
showSound();

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!S || app.dataset.screen !== 'play') return;
  settleDown();
  tick(dt);
  if (S && app.dataset.screen === 'play') paint();
}
new ResizeObserver(resize).observe(app);
title();
requestAnimationFrame(frame);
