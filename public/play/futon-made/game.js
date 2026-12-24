import { C, home as drawHome, road as drawRoad, scene, whole } from './draw.js';
import { GUIDE } from './guide.js';
import { DT, IN, LIVES, OUT, breathe, falling, guideRoad, keepsake, open, press, rising, step, timetable } from './logic.js';
import { hush, sfx, sound } from './sound.js';
import { AFTER, CAUGHT, DOUBT, HUSH, NIGHTS, SECRETS } from './words.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'futon-made';
const app = $('app');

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
const breathOf = (a) => (Array.isArray(a) && a.length > 60 && a.length < 200 && a.every((v) => v >= 0 && v <= 1) ? a : null);
const save = (() => {
  const d = read(`${SLUG}:nights`) ?? {};
  return {
    nights: NIGHTS.map((n, i) => {
      const q = d.nights?.[i];
      return { home: q?.home === true, tries: q?.tries > 0 ? Math.floor(q.tries) : 0, heard: Array.isArray(q?.heard) ? [...new Set(q.heard.filter((h) => n.lines[h]?.[2]?.s))] : [] };
    }),
    keep: { un: breathOf(d.keep?.un), fu: breathOf(d.keep?.fu) },
    taught: d.taught === true,
    after: d.after === true,
  };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const heardAll = () => save.nights.reduce((n, q) => n + q.heard.length, 0);
const isOpen = (i) => i === 0 || save.nights[i - 1]?.home || save.nights[i - 1]?.tries >= 4;
const next = () => {
  const i = save.nights.findIndex((q) => !q.home);
  return i < 0 ? NIGHTS.length : i;
};
function keep() {
  write(`${SLUG}:nights`, save);
  const done = save.nights.filter((q) => q.home).length;
  if (done) write(`arcade:record:${SLUG}`, { label: `${NIGHTS[save.nights.findLastIndex((q) => q.home)].age}さいの夜まで・聞けた話 ${heardAll()}`, updatedAt: Date.now() });
}

/* ---- いまの夜 ---- */
let mode = ''; // teach / night / home / caught / after
let no = 0;
let w = null;
let clock = 0;
let acc = 0;
let look = 0;
let lookFor = 0;
let mouth = '';
let mouthFor = 0;
let jolt = 0;
let script = null; // さいごの場面と、そのあとの夜
let teach = null;
let guide = null; // 点線の手本 { road, see }
const lostRun = NIGHTS.map(() => 0);
/** 5さいの夜は先まで、6さいの夜は少し先だけ。あとの夜は、2回つづけてばれたら、また出る */
function guideFor(i) {
  const see = lostRun[i] >= 2 || i === 0 ? 9 : i === 1 ? 2.6 : 0;
  return see ? { road: guideRoad(GUIDE[i], timetable(NIGHTS[i].lines).end), see } : null;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const WHO = { f: 'お父さん', m: 'お母さん' };
let lastTalk = '';
function talk(who, text, cls = '') {
  const el = $('talk');
  const old = mode === 'after';
  const name = who === 'y' ? 'わたし' : old && who === 'm' ? 'おばあちゃんになった、お母さん' : WHO[who];
  const key = `${who}${text}${cls}`;
  if (key === lastTalk) return;
  lastTalk = key;
  el.className = cls;
  el.innerHTML = '';
  if (name) el.append(Object.assign(document.createElement('b'), { textContent: name }));
  el.append(Object.assign(document.createElement('span'), { textContent: text }));
  void el.offsetWidth;
  el.classList.add('in');
  $('live').textContent = name ? `${name}「${text}」` : text;
}
const EYE = '<svg viewBox="0 0 30 20" aria-hidden="true"><path class="lash" d="M4 8q11 9 22 0M8 12l-2 4M15 14v4M22 12l2 4"/><path class="lid" d="M3 10q12-13 24 0-12 13-24 0z"/><circle cx="15" cy="10" r="4"/></svg>';
function doubts() {
  const el = $('doubt');
  const lives = w?.lives ?? LIVES;
  if (el.childElementCount !== lives) el.innerHTML = EYE.repeat(lives);
  el.hidden = mode === 'after' || mode === 'teach';
  const n = w?.slips ?? 0;
  [...el.children].forEach((q, i) => q.classList.toggle('open', i < n));
  el.dataset.left = n && n < lives ? `あと${lives - n}つで、ばれる` : '';
  el.setAttribute('aria-label', `うたがわれた回数 ${n}、${lives}回でばれる`);
}

/* ---- 画面の大きさ ---- */
let V = {};
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  const flat = vh < 460;
  // 上から: 帯48、声、車の中、道
  const roadH = Math.round(flat ? vh * 0.44 : Math.min(vh * 0.38, 330));
  const talkH = flat ? 0 : Math.round(Math.min(96, vh * 0.115)); // 声は、道のすぐ上。目を大きく動かさずに読める
  const top = flat ? 0 : 48;
  const carH = vh - roadH - top - talkH;
  // 車の中は、高さに合わせる。幅が足りないときは、幅に合わせる
  V = { vw, vh, px, roadH, top, carH, s: Math.min(carH / 300, vw / 335) };
  const set = (el, x, y, a, b) => {
    el.width = Math.round(a * px);
    el.height = Math.round(b * px);
    el.style.cssText = `left:${x}px;top:${y}px;width:${a}px;height:${b}px`;
  };
  set($('car'), 0, top, vw, carH);
  set($('road'), 0, vh - roadH, vw, roadH);
  $('play').style.setProperty('--talk', flat ? '6px' : `${vh - roadH - talkH + (talkH - 76) / 2}px`);
  $('play').style.setProperty('--say', `${flat ? 18 : Math.round(Math.min(30, Math.max(20, vh * 0.028)))}px`);
}
addEventListener('resize', () => {
  if (app.dataset.screen === 'play') layout();
});

/* ---- はじめる ---- */
function start(i) {
  no = i;
  closeSheet();
  app.dataset.screen = 'play';
  layout();
  look = lookFor = mouthFor = jolt = acc = 0;
  mouth = '';
  lastTalk = '';
  script = null;
  $('choose').hidden = true;
  if (i >= NIGHTS.length) return startAfter();
  $('where').textContent = `${NIGHTS[i].age}さいの夜`;
  if (i === 0 && !save.taught) return startTeach();
  mode = 'night';
  w = open(timetable(NIGHTS[i].lines), i === 0);
  guide = guideFor(i);
  talk('', guide?.see === 9 ? '点線をなぞると、帯をうまく通れる' : ['', '1年たった', '2年たった', 'また2年たった', '3年たった'][i]);
  doubts();
}

/* ---- はじめての人の、息のしかた ---- */
function startTeach() {
  mode = 'teach';
  guide = null;
  teach = { at: 0, t: 0 };
  w = open({ says: [], marks: [], end: 1e9 }, true);
  w.b = 0.08;
  talk('', touchy ? '画面を押したまま、息をすう' : 'マウスかスペースを押したまま、息をすう');
  doubts();
}
const touchy = matchMedia('(pointer: coarse)').matches;
function teachStep() {
  const T = teach;
  T.t += DT;
  w.slips = 0;
  w.over = '';
  const go = (at, text) => {
    T.at = at;
    T.t = 0;
    talk('', text);
  };
  const send = (k, l) => w.marks.push({ t: w.t + 4.4, k, l, w: 0.5, good: 0, all: 0, r: 0 });
  if (T.at === 0 && w.b > 0.8) go(1, 'はなすと、息をはく');
  else if (T.at === 1 && w.b < 0.2 && !w.hold) go(2, 'そう。ゆっくり、もう1回');
  else if (T.at === 2 && w.b > 0.75) T.at = 3;
  else if (T.at === 3 && w.b < 0.3) {
    go(4, '声は、はくときに出る。すって、のみこむ');
    send('un', 'うん！');
  } else if (T.at === 4 && w.marks.at(-1).r) {
    if (w.marks.at(-1).r > 0) {
      go(5, '笑いは、はく息にまぜて、にがす');
      send('fu', 'ふふっ');
    } else {
      go(4, 'おしい。のぼり坂で、帯を通る');
      send('un', 'うん！');
    }
  } else if (T.at === 5 && w.marks.at(-1).r) {
    if (w.marks.at(-1).r > 0) go(6, 'うまい。もう、寝ているようにしか見えない');
    else {
      go(5, 'おしい。くだり坂で、帯を通る');
      send('fu', 'ふふっ');
    }
  } else if (T.at === 6 && T.t > 2.6) {
    save.taught = true;
    keep();
    const b = w.b;
    const hold = w.hold;
    mode = 'night';
    w = open(timetable(NIGHTS[0].lines), true);
    w.b = b;
    w.hold = hold;
    w.road = [b];
    guide = guideFor(0);
    talk('', '点線をなぞると、帯をうまく通れる');
    doubts();
  }
}

/* ---- 起きたこと ---- */
function hear(e) {
  if (e.k === 'say') {
    const { who, text, s, told } = e.say;
    if (told < 0) return talk('', HUSH[Math.floor(w.t) % HUSH.length], 'hush');
    sfx.talk(who);
    talk(who, text, s ? 'secret' : '');
    if (s) {
      const at = NIGHTS[no].lines.findIndex((l) => l[1] === text);
      if (!save.nights[no].heard.includes(at)) {
        save.nights[no].heard.push(at);
        keep();
      }
    }
  } else if (e.k === 'pass') {
    sfx.pass(e.mark.k === 'un');
    mouth = 'hold';
    mouthFor = 0.7;
  } else if (e.k === 'slip') {
    if (mode === 'teach') {
      if (e.mark) sfx.slip();
      return;
    }
    sfx.slip();
    mouth = e.mark ? 'burst' : 'hold';
    mouthFor = 1;
    jolt = 1;
    lookFor = 2.4;
    const what = e.mark ? e.mark.l : e.why === 'stuck' ? '（息が止まっている）' : '（はあはあ）';
    talk('m', w.over ? CAUGHT[1] : e.mark ? DOUBT[w.slips - 1] : e.why === 'stuck' ? '……息、してる？' : '……走ってる夢？', 'lost');
    $('live').textContent = `${what}。うたがわれた ${w.slips}回`;
    doubts();
  } else if (e.k === 'calm') doubts();
  else if (e.k === 'over') ending();
}
function ending() {
  const n = save.nights[no];
  n.tries += 1;
  const ok = w.over === 'home';
  lostRun[no] = ok ? 0 : lostRun[no] + 1;
  if (ok) {
    n.home = true;
    if (no === 0 || !save.keep.un) {
      save.keep.un = keepsake(w, 'un') ?? save.keep.un;
      save.keep.fu = keepsake(w, 'fu') ?? save.keep.fu;
    }
  }
  keep();
  sfx.quiet();
  sfx.click();
  script = { t: 0, ok, said: 0 };
  mode = 'wait';
}
function endStep(dt) {
  const S = script;
  S.t += dt;
  const N = NIGHTS[no];
  if (mode === 'wait' && S.t > (S.ok ? 1.7 : 2.6)) {
    mode = 'home';
    S.t = 0;
    sfx.door();
    if (S.ok) {
      sfx.home();
      if (!N.walk) talk('', '（ふわっと、持ちあがった）');
      else talk('f', '着いたぞ。起きろー');
    } else talk('', '（自分の足で、ふとんまで歩いた）');
  }
  if (mode !== 'home') return;
  if (S.ok && !S.said && S.t > 2.4) {
    S.said = 1;
    if (N.walk) talk('', '（自分で、歩いた）');
    else {
      talk(...N.home);
      sfx.talk('f');
    }
  }
  if (S.t > (S.ok ? 6.2 : 3.4)) {
    mode = '';
    if (S.ok) result();
    else lost();
  }
}

/* ---- そのあとの夜 ---- */
/** 記録がない人のための、ふつうの息 */
const plain = (k) => Array.from({ length: 88 }, (_, i) => {
  const x = (i - 44) / 20;
  return 0.5 + 0.42 * Math.sin((k === 'un' ? 1 : -1) * x * 1.35);
});
function startAfter() {
  mode = 'after';
  guide = null;
  $('where').textContent = '30年たった夜';
  w = open({ says: [], marks: [], end: 1e9 });
  script = { t: 0, line: 0, stage: 'start', queue: AFTER.start.slice(), wait: 1.2, used: 0, tape: null };
  talk('', '運転しているのは、わたし');
  doubts();
}
function afterStep(dt) {
  const S = script;
  // うしろの子の息: ふだんは静かな寝息。話しかけられると、あなたの息
  if (S.tape) {
    const T = S.tape;
    T.i += dt * 20;
    const i = Math.min(T.cut.length - 1, T.i);
    const a = T.cut[Math.floor(i)];
    const b = T.cut[Math.min(T.cut.length - 1, Math.floor(i) + 1)];
    const goal = a + (b - a) * (i % 1);
    const mix = Math.min(1, T.i / 10);
    const y = w.b + (goal - w.b) * mix;
    w.v = (y - w.b) / dt;
    w.b = y;
    if (T.i >= T.cut.length - 1) {
      S.tape = null;
      S.dir = w.v > 0 ? 1 : -1;
    }
  } else {
    S.dir ??= 1;
    if (w.b > 0.8) S.dir = -1;
    if (w.b < 0.2) S.dir = 1;
    const to = S.dir > 0 ? 0.62 / IN : -0.62 / OUT;
    w.v += (to - w.v) * Math.min(1, dt * 7);
    w.b = Math.min(1, Math.max(0, w.b + w.v * dt));
  }
  w.t += dt;
  while (w.road.length < w.t * 20) w.road.push(Math.round(w.b * 100) / 100);
  for (const m of w.marks) if (!m.r && w.t > m.t + m.w / 2) {
    m.r = 1;
    mouth = 'hold';
    mouthFor = 0.8;
  }
  // 会話
  S.wait -= dt;
  if (S.wait > 0) return;
  if (S.queue.length) {
    const [who, text] = S.queue.shift();
    sfx.talk(who);
    talk(who, text);
    S.wait = Math.max(2.6, 1.6 + text.length * 0.15);
    if (S.stage === 'end' && S.queue.length === 0) S.wait = 2.6;
    return;
  }
  if (S.stage === 'start' || S.stage === 'ask') {
    if (S.used >= AFTER.tests.length) {
      S.stage = 'end';
      S.queue = AFTER.end.slice();
    } else if ($('choose').hidden) choices();
  } else if (S.stage === 'end') {
    S.stage = 'door';
    sfx.click();
    buttons([
      ['だっこで運ぶ', () => arrive('carry'), true],
      ['起こす', () => arrive('side')],
    ]);
  }
}
function buttons(list) {
  const el = $('choose');
  el.innerHTML = '';
  for (const [text, go, main] of list) {
    const b = Object.assign(document.createElement('button'), { className: `btn${main ? ' main' : ''}`, textContent: text });
    b.addEventListener('click', () => {
      el.hidden = true;
      go();
    });
    el.append(b);
  }
  el.hidden = false;
}
function choices() {
  buttons(AFTER.tests.filter((t) => !script.done?.includes(t.k)).map((t) => [t.b, () => {
    const S = script;
    S.done = [...(S.done ?? []), t.k];
    S.used += 1;
    S.stage = 'ask';
    sfx.talk('y');
    talk('y', t.y);
    S.tape = { cut: save.keep[t.k] ?? plain(t.k), i: 0 };
    // 切りとった息の、まん中が、その瞬間
    w.marks.push({ t: w.t + 44 / 20, k: t.k, l: t.l, w: 0.5, r: 0, good: 1, all: 1 });
    S.wait = 5;
    S.queue = [AFTER.between[S.used - 1]];
  }]));
}
function arrive(kind) {
  mode = 'arrive';
  sfx.quiet();
  sfx.door();
  sfx.home();
  script = { t: 0, kind, said: 0 };
  talk('', kind === 'carry' ? '（うしろのドアを、そっとあけた）' : '着いたよ。起きてー');
}
function arriveStep(dt) {
  const S = script;
  S.t += dt;
  if (!S.said && S.t > 2.6) {
    S.said = 1;
    if (S.kind === 'carry') talk('y', 'よいしょ。……重くなったなあ');
    else talk('', '「……寝てたもん」');
  }
  if (S.t < 6.6) return;
  mode = '';
  save.after = true;
  keep();
  theEnd();
}

/* ---- 押す ---- */
const can = () => app.dataset.screen === 'play' && (mode === 'night' || mode === 'teach') && $('sheet').hidden;
let finger = null;
$('press').addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (!can() || finger !== null) return;
  finger = e.pointerId;
  press(w, true);
  try {
    $('press').setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
});
const up = (e) => {
  if (finger !== e.pointerId) return;
  finger = null;
  if (w) press(w, false);
};
$('press').addEventListener('pointerup', up);
$('press').addEventListener('pointercancel', up);
$('press').addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (app.dataset.screen === 'play') goHome();
    else closeSheet();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return toggleSound();
  if (e.key !== ' ' && e.key !== 'ArrowUp') return;
  if (!can()) return;
  e.preventDefault();
  if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur();
  sfx.wake();
  if (!e.repeat) press(w, true);
});
addEventListener('keyup', (e) => {
  if ((e.key === ' ' || e.key === 'ArrowUp') && w && can()) press(w, false);
});
addEventListener('blur', () => {
  finger = null;
  if (w && can()) press(w, false);
});
document.addEventListener('visibilitychange', () => hush(document.hidden));

/* ---- 1コマ ---- */
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (app.dataset.screen !== 'play' || !$('sheet').hidden || !mode) return;
  clock += dt;
  if (mode === 'night' || mode === 'teach') {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      step(w);
      for (const e of w.events.splice(0)) hear(e);
      if (mode === 'teach') teachStep();
      if (mode === 'wait') break;
    }
  } else if (mode === 'wait' || mode === 'home') {
    if (mode === 'wait') breathe(w);
    endStep(dt);
  } else if (mode === 'after') afterStep(dt);
  else if (mode === 'arrive') arriveStep(dt);
  lookFor -= dt;
  look += ((lookFor > 0 ? 1 : 0) - look) * Math.min(1, dt * 9);
  jolt = Math.max(0, jolt - dt * 2.5);
  mouthFor -= dt;
  if (mouthFor <= 0) mouth = '';
  if (mode) paint();
  if (mode === 'night' || mode === 'teach' || mode === 'after') sfx.breath(w.v, mode !== 'teach');
}
function paint() {
  const { px, vw, vh, roadH, carH, s } = V;
  const c = $('car').getContext('2d');
  c.setTransform(px, 0, 0, px, 0, 0);
  if (mode === 'home' || mode === 'arrive') {
    const after = mode === 'arrive';
    const N = after ? { age: 5 } : NIGHTS[no];
    const kind = after ? script.kind : !script.ok ? 'alone' : N.walk ? 'side' : 'carry';
    $('road').style.visibility = 'hidden';
    $('car').style.height = '';
    fullCar(true);
    const g = $('car').getContext('2d');
    g.setTransform(px, 0, 0, px, 0, 0);
    drawHome(g, vw, vh - V.top, script.t, { kind, age: N.age, small: N.small, after });
    return;
  }
  fullCar(false);
  $('road').style.visibility = '';
  c.fillStyle = C.night;
  c.fillRect(0, 0, vw, carH);
  c.save();
  c.translate(Math.min(0, (vw - 390 * s) / 2) * 0.5, carH - 300 * s);
  c.scale(s, s);
  const A = mode === 'after';
  const t = calm ? clock * 0.5 : clock;
  scene(c, Math.max(390, vw / s), t, { age: A ? 5 : NIGHTS[no].age, small: A ? false : NIGHTS[no].small, b: w.b, mouth, look: A ? 0 : look, doubt: w.slips, jolt: calm ? 0 : jolt, after: A, hair: A ? '#4a2c2b' : undefined });
  c.restore();
  const r = $('road').getContext('2d');
  r.setTransform(px, 0, 0, px, 0, 0);
  drawRoad(r, vw, roadH, w, { rising: rising(w), falling: falling(w), gasp: w.stuck > 0.3 ? w.stuck : 0, why: mode === 'after' ? null : w.why, guide: mode === 'night' ? guide : null, rails: mode !== 'after' });
}
let full = null;
function fullCar(on) {
  if (full === on && $('car').height === Math.round((on ? V.vh - V.top : V.carH) * V.px)) return;
  full = on;
  const h = on ? V.vh - V.top : V.carH;
  $('car').height = Math.round(h * V.px);
  $('car').style.height = `${h}px`;
}

/* ---- 紙 ---- */
function sheet(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelector('button.main, button')?.focus({ preventScroll: true });
}
function closeSheet() {
  $('sheet').hidden = true;
}
const on = (id, f) => $(id)?.addEventListener('click', f);
function heardList(i) {
  const got = save.nights[i].heard;
  return `<ul class="heard">${NIGHTS[i].lines.map((l, k) => (l[2]?.s ? (got.includes(k) ? `<li>${l[1]}</li>` : '<li class="no">（聞けなかった）</li>') : '')).join('')}</ul>`;
}
function roadPic(id, h, data = w.road) {
  const cv = $(id);
  const wide = cv.clientWidth || 340;
  cv.width = wide * 2;
  cv.height = h * 2;
  const c = cv.getContext('2d');
  c.scale(2, 2);
  whole(c, wide, h, data, { rows: data !== w.road ? 1 : h > 220 ? 3 : 2 });
}
function result() {
  const n = save.nights[no];
  const last = no === NIGHTS.length - 1;
  const total = NIGHTS[no].lines.filter((l) => l[2]?.s).length;
  const h = innerHeight < 460 ? 110 : innerHeight < 700 ? 116 : Math.round(innerHeight * 0.3);
  sheet(`<h2 id="cardTitle">${last ? '歩いて帰った' : 'ふとんに着いた'}</h2>
    <canvas id="map" style="height:${h}px" role="img" aria-label="今夜の息でできた道"></canvas>
    <p class="mini">あなたの息でできた、帰り道</p>
    <div><p class="cap">寝たふりで聞けた、黄色い字の話 ${n.heard.length}/${total}</p>${heardList(no)}</div>
    <div class="foot"><button class="btn main" id="on">${last ? 'つづき' : `${NIGHTS[no + 1].age}さいの夜へ`}</button>
    <div class="two"><button class="btn quiet" id="again">この夜をもう1回</button><button class="btn quiet" id="menu">夜をえらぶ</button></div></div>`);
  roadPic('map', h);
  on('on', () => start(no + 1));
  on('again', () => start(no));
  on('menu', list);
  send(`${NIGHTS[no].age}さいの夜、ふとんまで寝たふりをした\n聞けた話 ${n.heard.length}/${total}`);
}
function lost() {
  const why = w.why?.mark;
  const flat = why && why.flat > why.all / 2;
  const skip = save.nights[no].tries >= 4 && !save.nights[no].home;
  const tip = !why ? (w.why?.why === 'hasty' ? '息が、はやすぎた。寝ている人は、ゆっくり。' : (w.b > 0.5 ? '息が、とまった。いっぱいになる前に、はなす。' : '息が、とまった。からっぽになる前に、押す。')) : flat ? `「${why.l}」のところで、道が平らだった。先に息の向きを変えて、坂を残しておく。` : why.k === 'un' ? `「${why.l}」が、声に出た。返事は、のぼり坂で通ると、のみこめる。` : `「${why.l}」が、もれた。くだり坂で通ると、寝息にまぎれる。`;
  sheet(`<h2 id="cardTitle">起きているのが、ばれた</h2><p>${tip}</p>
    <canvas id="map" style="height:130px" role="img" aria-label="今夜の息でできた道"></canvas>
    <div><p class="cap">寝たふりで聞けた、黄色い字の話</p>${heardList(no)}</div>
    <div class="foot"><button class="btn main" id="again">もう1回、寝たふり</button>
    ${skip ? '<button class="btn quiet" id="skip">つぎの夜へ</button>' : ''}<button class="btn quiet" id="menu">夜をえらぶ</button></div>`);
  roadPic('map', 130);
  on('again', () => start(no));
  on('skip', () => start(no + 1));
  on('menu', list);
}
function theEnd() {
  const mine = save.keep.un && save.keep.fu;
  sheet(`<h2 id="cardTitle">おやすみなさい</h2>
    <canvas id="map" style="height:150px" role="img" aria-label="うしろの席の息でできた道"></canvas>
    <p>${mine ? 'うしろの席の子が、返事をのみこんだときの息は、あなたが5さいの夜にした息です。' : 'うしろの席の子も、寝息がじょうずでした。'}</p>
    <p>寝ているあいだに聞いた話 ${heardAll()}/${SECRETS}</p>
    <div class="foot"><button class="btn main" id="menu">夜をえらぶ</button><button class="btn quiet" id="top">はじめの画面へ</button></div>`);
  // うしろの席の子が、返事と笑いをがまんした、2つの息だけ
  roadPic('map', 150, [...(save.keep.un ?? plain('un')), ...(save.keep.fu ?? plain('fu'))]);
  on('menu', list);
  on('top', goHome);
  send(`5さいから13さいまで、寝たふりで帰った\n聞けた話 ${heardAll()}/${SECRETS}`);
}
function list() {
  sheet(`<h2 id="cardTitle">夜をえらぶ</h2><div class="nights">${NIGHTS.map((n, i) => {
    const q = save.nights[i];
    const total = n.lines.filter((l) => l[2]?.s).length;
    return `<button data-n="${i}" ${isOpen(i) ? '' : 'disabled'}><b>${n.age}さい</b><span>${q.tries ? `聞けた話 ${q.heard.length}/${total}` : isOpen(i) ? 'まだ' : ''}</span></button>`;
  }).join('')}${isOpen(5) ? '<button data-n="5"><b>30年たった夜</b><span></span></button>' : ''}</div>
    <div class="foot"><button class="btn quiet" id="top">はじめの画面へ</button></div>`);
  for (const b of $('card').querySelectorAll('[data-n]')) b.addEventListener('click', () => start(Number(b.dataset.n)));
  on('top', goHome);
}
function help() {
  const slope = (a, b, color) => `<svg viewBox="0 0 84 50" aria-hidden="true"><rect x="28" y="0" width="28" height="50" rx="8" fill="${color}" opacity=".35"/><path d="M4 ${a}L80 ${b}" stroke="#f7ecd2" stroke-width="4" stroke-linecap="round"/></svg>`;
  sheet(`<h2 id="cardTitle">遊び方</h2><div class="how">
    <p>押しているあいだ、息をすう。はなすと、はく。ゆっくりくりかえすと、寝息に聞こえます。いっぱいか、からっぽのままだと、息がとまります。</p>
    <div>${slope(42, 8, C.lamp)}<p>返事は、すいながら通る。声は、はくときにしか出ません。</p></div>
    <div>${slope(8, 42, C.coral)}<p>笑いとなみだは、はきながら通る。寝息にまぎれます。</p></div>
    <p>目が3つあくと、ばれます（5さいの夜は4つ）。4つつづけてうまくいくと、うたがいが1つ消えます。</p>
    <p>寝ていると思われているときだけ、聞ける話があります。黄色い字で出ます。</p></div>
    <div class="foot"><button class="btn main" id="top">とじる</button>${save.taught ? '<button class="btn quiet" id="re">息のしかたを、もう1回ためす</button>' : ''}</div>`);
  on('top', goHome);
  on('re', () => {
    save.taught = false;
    start(0);
  });
}
function send(text) {
  try {
    const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    whole(cv.getContext('2d'), 1280, 800, w.road, { rows: 3 });
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image: cv.toDataURL('image/jpeg', 0.85) }, location.origin);
  } catch {
    /* 1人で開いているときは、送る相手がいない */
  }
}

/* ---- はじめの画面 ---- */
function goHome() {
  closeSheet();
  mode = '';
  sfx.quiet();
  finger = null;
  app.dataset.screen = 'title';
  const i = next();
  const fresh = !save.nights.some((q) => q.tries);
  $('go').firstElementChild.textContent = fresh ? 'はじめる' : i < NIGHTS.length ? 'つづき' : save.after ? 'もう一度、30年たった夜' : 'つづき';
  $('goNote').textContent = fresh ? '5さいの夜' : i < NIGHTS.length ? `${NIGHTS[i].age}さいの夜` : save.after ? '' : '30年たった';
}
function toggleSound() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  hush(!sound.on);
  showSound();
}
function showSound() {
  $('sound').setAttribute('aria-pressed', sound.on);
  $('titleSound').setAttribute('aria-pressed', sound.on);
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
on('go', () => {
  sfx.wake();
  start(next());
});
on('goList', list);
on('goHelp', help);
on('home', goHome);
on('sound', toggleSound);
on('titleSound', toggleSound);
showSound();
goHome();
requestAnimationFrame(frame);
