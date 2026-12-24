import { HALT, LEG, MINE, SEATS, STOPS, WEEK, begin, go, makeWeek, peek, points, rest, step, taken, telling } from './logic.js';
import { DAYS, HAS, MORNING, OTHER, satLine } from './words.js';
import { LOOKS, person } from './people.js';
import { at, draw, fit } from './train.js';
import { run, sfx, sound } from './sound.js';
import { makeFinale } from './saturday.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'oriru-eki';
const app = $('app');
const canvas = $('car');
const g = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const query = new URLSearchParams(location.search);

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
const ok = (list) => (Array.isArray(list) ? list.filter((n) => Number.isInteger(n) && n >= 0 && n <= 6).slice(0, 5) : []);
const save = (() => {
  const d = read(`${SLUG}:save`) ?? {};
  return {
    pts: ok(d.pts), // はじめの1週間。これまでの日の点
    seen: Array.isArray(d.seen) ? d.seen.slice(0, 5) : [],
    end: d.end === true,
    best: Number.isInteger(d.best) ? d.best : 0, // はじめの1週間
    other: d.other && Number.isInteger(d.other.seed) ? { seed: d.other.seed, pts: ok(d.other.pts), seen: Array.isArray(d.other.seen) ? d.other.seen.slice(0, 5) : [] } : null,
    top: Number.isInteger(d.top) ? d.top : 0, // 別の車両
  };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const sum = (l) => l.reduce((a, b) => a + b, 0);
function keep() {
  write(`${SLUG}:save`, save);
  const best = Math.max(save.top, save.best);
  if (best) write(`arcade:record:${SLUG}`, { label: `1週間で${best}駅すわった`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { other: false, day: 0 };
let s = null;
let look = null;
let last = 0;
let raf = 0;
let first = 0; // はじめの日の、教える順番
let finale = null;
let held = false; // 紙が出ているあいだ、止まる
let joint = 0;
let ending = 0;
let told = false;

const week = () => (mode.other ? makeWeek(save.other.seed).days : WEEK);
function newLook(day) {
  return { day, leg: 1, stop: 0, far: 0, clock: 0, speed: 0, home: 0, sway: 0, door: 0, rise: [], enter: Array(SEATS).fill(1), told: Array(SEATS).fill(0), leaving: [], label: true };
}
function start(other, day) {
  sfx.start();
  closeSheet();
  mode = { other, day };
  finale = null;
  app.dataset.screen = 'play';
  s = begin(week()[day]);
  look = newLook(day);
  if (memoOn) Object.assign(look, { memo: known(other, day), odd: (p) => !!p.has && (other || USUAL[p.id] !== p.has) });
  first = !other && day === 0 && !read(`${SLUG}:rules`) ? 1 : 0;
  ending = 0;
  told = false;
  hurry(false);
  $('fast').hidden = first > 0;
  $('where').textContent = other ? `別の車両 ${day + 1}日め` : DAYS[day];
  say((other ? OTHER : MORNING)[day]);
  $('spots').hidden = false;
  resize();
  route();
  spots();
  held = false;
  last = 0;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}
/** おぼえ書き: 前の日までに、自分で見た駅。物を持っていた日は、数えない */
let memoOn = read(`${SLUG}:memo`) === true;
function known(other, day) {
  const seen = (other ? save.other.seen : save.seen) ?? [];
  return Object.fromEntries(seen.slice(0, day).flatMap((d) => Object.entries(d ?? {})).map(([id, at]) => [id, STOPS[at]]).filter(([, t]) => t));
}
function say(text, talk = false) {
  $('say').classList.toggle('talk', talk);
  $('say').textContent = text;
  $('say').style.visibility = text ? '' : 'hidden';
}
function route() {
  const leg = finale ? finale.leg : s.leg;
  $('line').replaceChildren(...STOPS.map((name, i) => {
    const li = document.createElement('li');
    li.textContent = i ? name : 'となり';
    if (i < leg) li.className = 'past';
    if (i === leg) li.className = 'next';
    if (i === MINE) li.classList.add('goal');
    return li;
  }));
}
function spots() {
  const box = $('spots');
  if (box.children.length !== SEATS) {
    box.replaceChildren(...Array.from({ length: SEATS }, (_, i) => {
      const b = document.createElement('button');
      b.onclick = () => press(i);
      return b;
    }));
  }
  const S = stage.s;
  [...box.children].forEach((b, i) => {
    b.style.cssText = `left:${(at(i) - 50) * S}px;width:${100 * S}px;top:${(stage.pole - 10) * S}px;height:${(stage.floor + 60 - stage.pole) * S}px`;
    const p = s.seats[i];
    const who = !p ? 'あいた席' : `${LOOKS[p.id]?.say || 'ねている人'}${p.has && HAS[p.has] ? `（${HAS[p.has]}）` : ''}`;
    const state = s.me.to === i ? '。いまここ' : taken(s, i) ? '。人が立っている' : '';
    if (b.getAttribute('aria-label') !== `${who}の前${state}`) b.setAttribute('aria-label', `${who}の前${state}`);
  });
}
function press(i) {
  if (finale) return finale.press(i);
  if (!s || s.over || s.sat || held) return;
  if (s.me.to === i) return;
  if (!go(s, i)) {
    sfx.no();
    const b = $('spots').children[i];
    b.classList.remove('no');
    void b.offsetWidth;
    b.classList.add('no');
    return say('そこは、もう人が立っている。');
  }
  sfx.step();
  if (first === 1 && s.seats[i]?.id === 'gaku') first = 3;
  if (first === 2) {
    first = 3;
    FirstHand.hide();
    say(`つぎは、${STOPS[s.leg]}。`);
  }
  spots();
}

let stage = null;
function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const d = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  g.setTransform(d, 0, 0, d, 0, 0);
  const line = $('line').getBoundingClientRect();
  const below = $('say').getBoundingClientRect();
  stage = fit(w, h, line.bottom + 6, Math.max(74, h - below.top + 8));
}

function frame(now) {
  raf = requestAnimationFrame(frame);
  if (app.dataset.screen !== 'play' || !s) return;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  if (finale) finale.tick(dt);
  else if (!held) tick(dt);
  paint(dt);
}
/** 「次の駅まで」の早送り。着いたら、ふつうにもどる */
let fast = false;
function hurry(on) {
  fast = on;
  $('fast').setAttribute('aria-pressed', String(on));
}
$('fast').onclick = () => {
  if (s && !finale && !held && !s.sat && !s.over && s.phase === 'ride') hurry(!fast);
};
function tick(dt) {
  look.clock += dt;
  // はじめの日の2駅めは、だれの前に立つかを見せて、待つ
  if (first === 2 && s.phase === 'ride' && s.t > 2.2) return;
  if (fast && s.phase !== 'ride') hurry(false);
  // すわってから見ているあいだと、「次の駅まで」を押したあとは、早送り
  for (let k = s.peek || fast ? 4 : 1; k > 0; k--) {
    const events = s.over ? [] : step(s, dt);
    for (const e of events) on(e);
    motion(dt);
    if (held) return;
  }
  if (first === 1 && s.leg === 1 && s.phase === 'ride' && s.t > 3 && !told) {
    told = true;
    say('手前の背中は、ほかに立っている人。みんな、席をねらっている。');
  }
  if (ending && look.clock > ending) {
    ending = 0;
    summary();
  }
}
function motion(dt) {
  const ride = s.phase === 'ride' && !s.over;
  const t = s.t;
  const speed = ride ? Math.min(1, t / 1.8, Math.max(0, (LEG - t) / 1.8)) : s.over ? Math.min(1, look.speed + dt * 0.5) : 0;
  const jolt = (speed - look.speed) / Math.max(dt, 0.001);
  look.sway += ((still ? 0 : -jolt * 0.5 + Math.sin(look.clock * 2.1) * 0.16 * speed) - look.sway) * Math.min(1, dt * 5);
  look.speed = speed;
  look.far += speed * dt * 260;
  look.leg = s.leg;
  if (s.phase === 'halt' && !s.over) { look.home = 0; look.stop = s.leg; }
  else if (s.over) look.home = look.home === null ? null : look.home - dt * look.speed * 1.4 < -1.1 ? null : look.home - dt * look.speed * 1.4;
  else if (t < 2.4) { look.home = -((t / 2.4) ** 2) * 1.1; look.stop = s.leg - 1; }
  else if (t > LEG - 1.7) { look.home = ((LEG - t) / 1.7) ** 2 * 1.1; look.stop = s.leg; }
  else look.home = null;
  joint += speed * dt;
  if (joint > 1.05) { joint = 0; sfx.joint(); }
  look.door = s.phase === 'halt' && !s.over ? Math.max(0, Math.min(1, t / 0.3, (HALT - t) / 0.4)) : Math.max(0, look.door - dt * 2);
  s.seats.forEach((p, i) => {
    look.told[i] = telling(s, p) ? look.told[i] + dt : 0;
    look.rise[i] = s.phase === 'halt' && s.up?.[i] ? Math.max(0, Math.min(1, (t - 0.12) / 0.5)) : 0;
    look.enter[i] = Math.min(1, (look.enter[i] ?? 1) + dt * 2.6);
  });
  for (const a of look.leaving) a.k += dt / 1.5;
  look.leaving = look.leaving.filter((a) => a.k < 1);
}
const nameOf = (p) => LOOKS[p.id]?.say || '';
function on(e) {
  if (e.what === 'arrive') { sfx.door(); say(`${STOPS[e.at]}に着いた。`); }
  if (e.what === 'left') {
    look.leaving.push({ id: e.who.id, has: e.who.has, seat: e.seat, dir: e.seat < 3 ? -1 : 1, k: 0 });
    const gone = s.seen.filter((x) => x.at === s.leg).map(nameOf).filter(Boolean);
    say(`${gone.join('と')}が、${STOPS[s.leg]}で降りた。`);
  }
  if (e.what === 'sit') {
    look.enter[e.seat] = 0;
    if (first === 1 && e.stood) say('前に立っていた人が、すわった。');
  }
  if (e.what === 'mine') {
    sfx.sit();
    choose(MINE - e.at);
    write(`${SLUG}:rules`, 1);
    FirstHand.hide();
  }
  if (e.what === 'go') {
    sfx.chime();
    route();
    say(`つぎは、${STOPS[s.leg]}。`);
    if (first === 1) {
      first = 2;
      say(`つぎは、${STOPS[s.leg]}。制服の人が、降りそう。`);
      const i = s.seats.findIndex((p) => p?.id === 'gaku');
      FirstHand.show({ at: () => $('spots').children[i], text: 'この人の前へ', y: 0.4, key: 1 });
    }
  }
  if (e.what === 'end' && s.peek) ending = look.clock + 1;
  else if (e.what === 'end') {
    route();
    say(`つぎは、中央。もう着く。`);
    ending = look.clock + 2.2;
    write(`${SLUG}:rules`, 1);
  }
  spots();
}
/** すわれた。ねむるか、うす目で見ているか */
function choose(n) {
  if (!n || n < 2) {
    say(`すわれた。あと${n}駅、ねむれる。`);
    ending = look.clock + 2.2;
    return;
  }
  held = true;
  say('すわれた！');
  const row = document.createElement('span');
  row.className = 'pick';
  $('say').append(row);
  const end = (fn) => () => { held = false; last = 0; fn(); };
  button(row, `ねむる（${n}駅ぶん）`, 'main', end(() => {
    say(`あと${n}駅、おやすみなさい。`);
    ending = look.clock + 1.8;
  }));
  button(row, `うす目で見ている（${rest(n, true)}駅ぶん）`, '', end(() => {
    peek(s);
    say('だれが、どこで降りるかな。');
  }));
}
function paint() {
  if (!stage) return;
  g.save();
  if (finale?.paint) finale.paint();
  else draw(g, s, look);
  g.restore();
  run(held ? 0 : look.speed);
}

/* ---- 1日のおわり ---- */
function face(p, opt = {}) {
  const c = document.createElement('canvas');
  c.width = 168;
  c.height = 300;
  const k = c.getContext('2d');
  k.scale(1.62, 1.62);
  k.translate(52, 170);
  k.scale(0.68, 0.68);
  person(k, LOOKS[p.id] ? p.id : 'new0', p.has, { up: 1, pack: p.has && p.has !== 'hon' ? 0.4 : 0, t: 1, ...opt });
  return c;
}
function figure(p, text, cls = '') {
  const f = document.createElement('figure');
  f.className = cls;
  f.append(face(p));
  const cap = document.createElement('figcaption');
  cap.textContent = text;
  f.append(cap);
  f.setAttribute('aria-label', `${nameOf(p)}${p.has && HAS[p.has] ? `（${HAS[p.has]}）` : ''} ${text}`);
  return f;
}
/** いつもの持ちもの */
const USUAL = { ichiba: 'kago', tsuri: 'sao' };
function summary() {
  const n = points(s);
  const pts = mode.other ? save.other.pts : save.pts;
  pts[mode.day] = n;
  pts.length = mode.day + 1;
  const lastDay = mode.day === 4;
  const total = sum(pts);
  if (lastDay) mode.other ? (save.top = Math.max(save.top, total)) : (save.best = Math.max(save.best, total));
  held = true;
  const plan = week()[mode.day];
  const box = mode.other ? save.other : save;
  box.seen ??= [];
  box.seen[mode.day] = Object.fromEntries(s.seen.filter((x) => !(x.has && (mode.other || !USUAL[x.id] || USUAL[x.id] !== x.has))).map((x) => [x.id, x.at]));
  box.seen.length = mode.day + 1;
  keep();
  const seen = plan.seats.filter((p) => s.seen.some((x) => x.id === p.id));
  const not = plan.seats.filter((p) => !seen.includes(p));
  const next = lastDay
    ? mode.other ? ['もう1週間、別の車両', () => fresh()] : save.end ? ['1週間の記録', record] : ['土曜日へ', saturday]
    : [mode.other ? `${mode.day + 2}日めへ` : `${DAYS[mode.day + 1]}へ`, () => start(mode.other, mode.day + 1)];
  sheet(n ? (s.peek ? `見ながら、${n}駅ぶん休めた` : `${n}駅ぶん、すわれた`) : '中央まで、立っていた', '', [next, mode.other ? ['ここまでにする', title] : [`${DAYS[mode.day]}をもう一度`, () => start(false, mode.day)], ...(mode.other ? [] : [['ここまでにする', title]])]);
  const card = $('card');
  const mid = document.createElement('div');
  mid.innerHTML = `<div class="pts" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i class="${i >= 6 - n ? 'on' : ''}"></i>`).join('')}</div><p>${satLine(n)}${mode.day || lastDay ? ` 今週は、合わせて${total}駅。` : ''}</p>`;
  const row = (title, list) => {
    if (!list.length) return;
    const h = document.createElement('h3');
    h.textContent = title;
    const box = document.createElement('div');
    box.className = 'faces';
    box.append(...list);
    mid.append(h, box);
  };
  const order = seen.map((p) => [p, s.seen.find((x) => x.id === p.id).at]).sort((a, b) => a[1] - b[1]);
  row(lastDay ? '降りるのを見た人' : '降りるのを見た人（同じ持ちものの日は、いつもここ）', order.map(([p, k]) => figure(p, STOPS[k])));
  row(n && !s.peek ? '見ていない人' : '中央では、まだ乗っていた人', not.map((p) => figure(p, '？', 'unseen')));
  card.insertBefore(mid, card.lastElementChild);
  send(n, total, lastDay);
}
function send(n, total, lastDay) {
  try {
    const where = mode.other ? `別の車両 ${mode.day + 1}日め` : DAYS[mode.day];
    const image = photo();
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: lastDay ? `降りる駅だけ知っている\n1週間で${total}駅、すわれた（いちばん多くて${best()}駅）` : `降りる駅だけ知っている\n${where}は、${n ? `${n}駅ぶん、すわれた` : 'ずっと立っていた'}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
const best = () => sum(week().map((d) => MINE - Math.min(...d.seats.filter((p, i) => !d.others.some((o) => o.at === i)).map((p) => p.to))));
/** 送る絵: その朝の車内 */
function photo() {
  try {
    const k = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const c = k.getContext('2d');
    fit(1280, 800, 20, 30);
    draw(c, s, { ...look, label: false, leaving: [], home: null });
    resize();
    return k.toDataURL('image/jpeg', 0.84);
  } catch {
    resize();
    return '';
  }
}
function record() {
  const ids = ['ichiba', 'gaku', 'kouba', 'obaa', 'tsuri', 'kencho', 'hon'];
  sheet('みんなの1週間', '<table class="week"><thead><tr><th scope="col">月</th><th scope="col">火</th><th scope="col">水</th><th scope="col">木</th><th scope="col">金</th></tr></thead><tbody></tbody></table>');
  const body = $('card').querySelector('tbody');
  for (const id of ids) {
    const tr = document.createElement('tr');
    for (const day of WEEK) {
      const td = document.createElement('td');
      const p = day.seats.find((q) => q.id === id);
      if (p) td.append(figure(p, p.to >= MINE ? (id === 'hon' ? '？' : '中央') : STOPS[p.to]));
      tr.append(td);
    }
    body.append(tr);
  }
}

/* ---- 土曜日 ---- */
function saturday() {
  mode = { other: false, day: 5 };
  app.dataset.screen = 'play';
  held = false;
  ending = 0;
  first = 0;
  s = begin({ seats: [], others: [], me: 4 });
  s.seats = [null, { id: 'kencho', to: 9, way: 'stay', has: 'hon' }, { id: 'hon', to: 9, way: 'stay' }, null, null, null];
  look = newLook(5);
  $('where').textContent = DAYS[5];
  $('spots').hidden = false;
  $('fast').hidden = true;
  finale = makeFinale({
    s, look, g, sfx, route, say, stage: () => stage,
    ask(text, label, fn) {
      say(text, true);
      button($('say'), label, 'main', fn).focus({ preventScroll: true });
    },
    alone: () => { $('spots').hidden = true; },
    done() {
      save.end = true;
      keep();
      title();
      record();
    },
  });
  resize();
  route();
  spots();
  last = 0;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}

/* ---- ボタンと紙 ---- */
function button(box, text, cls, fn) {
  const b = document.createElement('button');
  b.className = `btn ${cls}`;
  b.textContent = text;
  b.onclick = fn;
  box.append(b);
  return b;
}
function sheet(head, html, acts = [['とじる', null]]) {
  $('card').innerHTML = `<h2 id="cardTitle">${head}</h2>${html}<div class="acts"></div>`;
  for (const [t, fn] of acts) button($('card').lastElementChild, t, t === acts[0][0] ? 'main' : '', () => { closeSheet(); fn?.(); });
  $('sheet').hidden = false;
  $('card').scrollTop = 0;
  $('card').querySelector('.acts button').focus({ preventScroll: true });
}
function closeSheet() {
  $('sheet').hidden = true;
}
$('sheet').onclick = (ev) => { if (ev.target === $('sheet') && app.dataset.screen === 'title') closeSheet(); };
function help() {
  sheet('遊び方', `<ul class="help"><li>つり革を押すと、その席の前へ行く。前の人が降りたら、すわれる。早くすわるほど、点が多い。</li><li>降りる駅は、人ごとに決まっている。きのう見た人は、きょうも同じ駅で降りる。</li><li>いつもとちがう物を持っている人は、ちがう駅で降りる。花たばなら病院、つりざおなら港、旅行かばんなら、遠くまで。</li><li>降りる人は、少し前に、かばんを持つ。顔を上げるだけの人は、降りないかもしれない。</li><li>ほかの人も、席をねらっている。すわってねむると、そのあとに降りた人は見られない。うす目で見ていると、点は半分。</li><li>立つ所を決めたら、右上の「≫」で、次の駅まで早く進む。</li></ul><p class="keys">キーボード: ← → で動く（1〜6 でも）／Esc はじめの画面へ／M 音</p>`);
}
function fresh() {
  save.other = { seed: 1 + Math.floor(Math.random() * 1e6), pts: [], seen: [] };
  keep();
  start(true, 0);
}
function title() {
  app.dataset.screen = 'title';
  FirstHand.hide();
  finale = null;
  s = null;
  cancelAnimationFrame(raf);
  run(0);
  const n = save.pts.length;
  $('go').firstElementChild.textContent = !n ? 'はじめる' : save.end ? 'もう一度、月曜日から' : 'つづき';
  $('goNote').textContent = !n || save.end ? '' : DAYS[n];
  const o = save.other?.pts.length ?? 0;
  $('otherNote').textContent = o && o < 5 ? `つづき ${o + 1}日め` : save.top ? `さいこう ${save.top}駅` : '降りる駅が、みんなちがう';
  $('goWeek').hidden = !save.end;
}
function memoShown() {
  $('memo').textContent = memoOn ? 'おぼえ書き 入' : 'おぼえ書き 切';
  $('memo').setAttribute('aria-pressed', String(memoOn));
}
$('memo').onclick = () => {
  memoOn = !memoOn;
  write(`${SLUG}:memo`, memoOn);
  memoShown();
};
memoShown();
function mute() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  shown();
}
function shown() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
$('go').onclick = () => {
  if (save.end) { save.pts = []; start(false, 0); } else if (save.pts.length >= 5) saturday();
  else start(false, save.pts.length);
};
$('goOther').onclick = () => (save.other && save.other.pts.length < 5 ? start(true, save.other.pts.length) : fresh());
$('goWeek').onclick = record;
$('goHelp').onclick = help;
$('home').onclick = () => { closeSheet(); title(); };
$('sound').onclick = mute;
$('titleSound').onclick = mute;
addEventListener('keydown', (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (ev.key === 'm' || ev.key === 'M') return mute();
  if (ev.key === 'Escape') return app.dataset.screen === 'title' ? closeSheet() : (closeSheet(), title());
  if (!$('sheet').hidden || app.dataset.screen !== 'play' || !s) return;
  const n = Number(ev.key) - 1;
  if (n >= 0 && n < SEATS) return press(n);
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
    ev.preventDefault();
    const d = ev.key === 'ArrowLeft' ? -1 : 1;
    // 人がいるつり革は、とばす
    for (let i = s.me.to + d; i >= 0 && i < SEATS; i += d) if (!taken(s, i)) return press(i);
  }
  if (/^Arrow|^ $/.test(ev.key) && ev.target === document.body) ev.preventDefault();
});
new ResizeObserver(() => { if (app.dataset.screen === 'play' && s) { resize(); spots(); } }).observe(canvas);
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) run(0); });
shown();
title();
if (query.has('look')) window.look = { start, saturday, state: () => s, record, skip: (n) => { for (let i = 0; i < n * 20; i++) tick(0.05); } };
if (query.has('day')) start(false, Number(query.get('day')) - 1);
