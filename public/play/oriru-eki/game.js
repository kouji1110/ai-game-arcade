import { HALT, LEG, MINE, SEATS, STOPS, WEEK, begin, go, makeWeek, peek, points, rest, step, taken, telling } from './logic.js';
import { DAYS, HAS, MORNING, NAP, OTHER, THANKS, napLine, satLine } from './words.js';
import { LOOKS, person } from './people.js';
import { at, draw, fit, headTop } from './train.js';
import { NAP_HALT, NEED, beginNap, makeNaps, napPoints, rouse, stepNap } from './nap.js';
import { run, sfx, sound } from './sound.js';
import { LESSON, reasonOf } from './netafuri.js';
import { ENDS, GUEST, makeGift, tellGuest } from './gift.js';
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
const naps = (list) => (Array.isArray(list) ? list.filter((n) => Number.isInteger(n) && n >= 0 && n <= 12).slice(0, 5) : []);
const save = (() => {
  const d = read(`${SLUG}:save`) ?? {};
  return {
    pts: ok(d.pts), // はじめの1週間。これまでの日の点
    seen: Array.isArray(d.seen) ? d.seen.slice(0, 5) : [],
    end: d.end === true,
    best: Number.isInteger(d.best) ? d.best : 0, // はじめの1週間
    other: d.other && Number.isInteger(d.other.seed) ? { seed: d.other.seed, pts: ok(d.other.pts), seen: Array.isArray(d.other.seen) ? d.other.seen.slice(0, 5) : [], gift: d.other.gift === true } : null,
    top: Number.isInteger(d.top) ? d.top : 0, // 別の車両
    // みんなを起こす。seed 0 は、いつもの電車の人たち
    nap: d.nap && Number.isInteger(d.nap.seed) ? { seed: d.nap.seed, pts: naps(d.nap.pts), late: Array.isArray(d.nap.late) ? d.nap.late.filter((x) => typeof x === 'string').slice(0, 12) : [], top: Number.isInteger(d.nap.top) ? d.nap.top : 0 } : null,
  };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const sum = (l) => l.reduce((a, b) => a + b, 0);
function keep() {
  write(`${SLUG}:save`, save);
  const best = Math.max(save.top, save.best);
  const label = best ? `1週間で${best}駅すわった` : save.nap?.top ? `5日で${save.nap.top}人起こした` : '';
  if (label) write(`arcade:record:${SLUG}`, { label, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { other: false, day: 0 };
let s = null;
let look = null;
let last = 0;
let raf = 0;
let first = 0; // はじめの日の、教える順番
let idle = 0; // だれの前に立つか、考えている時間
let finale = null;
let held = false; // 紙が出ているあいだ、止まる
let joint = 0;
let ending = 0;
let told = false;

const week = () => (mode.other ? makeWeek(save.other.seed).days : WEEK);
function newLook(day) {
  return { day, leg: 1, stop: 0, far: 0, clock: 0, speed: 0, home: 0, sway: 0, door: 0, rise: [], enter: Array(SEATS).fill(1), told: Array(SEATS).fill(0), leaving: [], label: true };
}
function start(other, day, six = null) {
  sfx.start();
  closeSheet();
  mode = { other, day };
  finale = null;
  app.dataset.screen = 'play';
  gift = six;
  s = begin(six ? six.plan : week()[day]);
  if (six) s.leg = six.leg;
  look = newLook(day);
  if (six) look.stop = six.leg - 1;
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
/* ---- 別の車両の6日め（gift.js） ---- */
let gift = null; // { a, b, leg, plan, ask: 'who' | 'seat' | '', end }
function sixth() {
  const { cast } = makeWeek(save.other.seed);
  const seen = Object.assign({}, ...save.other.seen.map((d) => d ?? {}));
  start(true, 5, { ...makeGift(cast, seen, save.other.seed), ask: '', end: '' });
}
const inGift = (id) => LOOKS[id]?.say ?? '';
function askGift() {
  gift.ask = gift.end ? 'seat' : 'who';
  if (gift.ask === 'who') return say('「つぎに降りるのは、どの人ですか」\n押して、教える。', true);
  say(gift.end === 'right' ? `「お礼に。つぎは${inGift(gift.b)}です」` : `「いいんですよ。つぎは${inGift(gift.b)}。どうぞ」`, true);
}
function pressGift(i) {
  if (gift.ask === 'who') {
    const end = tellGuest(s, gift, i);
    if (!end) return sfx.no();
    gift.end = end;
    say(`${inGift(s.seats[i].id) || 'その人'}を教えた。`);
  } else if (gift.ask === 'seat') {
    if (s.seats[i]?.id !== gift.b) return sfx.no();
    go(s, i);
    say('');
  } else return;
  gift.ask = '';
  sfx.step();
  spots();
  $('fast').hidden = false;
}
function onGift(e) {
  if (e.what === 'arrive') { sfx.door(); say(`${STOPS[e.at]}に着いた。`); }
  if (e.what === 'left') {
    look.leaving.push({ id: e.who.id, has: e.who.has, seat: e.seat, dir: e.seat < 3 ? -1 : 1, k: 0 });
    say(`${nameOf(e.who)}が${STOPS[s.leg]}で降りた。`);
  }
  if (e.what === 'sit') {
    look.enter[e.seat] = 0;
    if (e.who.id === GUEST) {
      sfx.sit();
      say('「すわれました」', true);
      if (gift.end === 'early') ending = look.clock + 2.8;
    }
  }
  if (e.what === 'mine') {
    sfx.sit();
    say('すわれた。');
    ending = look.clock + 2.2;
  }
  if (e.what === 'go') {
    sfx.chime();
    route();
    if (gift.end === 'early') say('「1駅くらい、待ちますよ」', true);
    else say(`つぎは${STOPS[s.leg]}。`);
  }
  spots();
}
function giftEnd() {
  held = true;
  save.other.gift = true;
  keep();
  const [head, text] = ENDS[gift.end];
  sheet(head, '', [['もう1週間、別の車両', () => fresh()], ...(gift.end === 'right' ? [] : [['6日めをもう一度', sixth]]), ['ここまでにする', title]]);
  const mid = document.createElement('div');
  const p = document.createElement('p');
  p.textContent = text;
  const faces = document.createElement('div');
  faces.className = 'faces';
  faces.append(figure({ id: gift.a }, STOPS[gift.leg]), figure({ id: gift.b }, STOPS[gift.leg + 1]), figure({ id: GUEST }, '中央', gift.end === 'wrong' ? 'unseen' : ''));
  mid.append(p, faces);
  $('card').insertBefore(mid, $('card').lastElementChild);
}
/** おぼえ書き: 前の日までに、自分で見た駅。物を持っていた日は、数えない */
let memoOn = read(`${SLUG}:memo`) === true;
function known(other, day) {
  const seen = (other ? save.other.seen : save.seen) ?? [];
  return Object.fromEntries(seen.slice(0, day).flatMap((d) => Object.entries(d ?? {})).map(([id, at]) => [id, STOPS[at]]).filter(([, t]) => t));
}
/* ---- みんなを起こす ---- */
function startNap() {
  if (!save.nap || save.nap.pts.length >= 5) save.nap = { seed: save.nap ? 1 + Math.floor(Math.random() * 1e6) : 0, pts: [], late: [], top: save.nap?.top ?? 0 };
  const day = save.nap.pts.length;
  sfx.start();
  closeSheet();
  mode = { nap: true, day };
  finale = null;
  app.dataset.screen = 'play';
  gift = null;
  s = beginNap(makeNaps(save.nap.seed).days[day], day, save.nap.late);
  look = newLook(day);
  first = day === 0 && !read(`${SLUG}:naprules`) ? 10 : 0;
  ending = 0;
  told = false;
  hurry(false);
  $('fast').hidden = first > 0;
  $('where').textContent = `${day + 1}日め`;
  say(NAP[day]);
  $('spots').hidden = false;
  resize();
  route();
  spots();
  held = false;
  last = 0;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}
/** ふきだし。返事があれば、寝言より先 */
const bubbles = [...document.querySelectorAll('.mumble')];
function talks() {
  bubbles.forEach((b, k) => {
    let show = null;
    if (s?.nap && app.dataset.screen === 'play' && $('sheet').hidden) {
      const t = s.talk[k];
      // 起こしている人の寝言は、輪にゆずる
      if (t && s.seats[t.seat] === t.who && !(s.aim && s.me.to === t.seat)) show = { seat: t.seat, text: `……${t.text}`, cls: '' };
      let when = 2.6;
      for (const i of [0, 1, 2].map((n) => n + k * 3)) {
        const p = s.seats[i];
        if (!p || p.state === 'zzz' || p.since > when) continue;
        when = p.since;
        const text = p.pretend ? (p.state === 'huh' ? reasonOf(p.pretend).caught : reasonOf(p.pretend).out) : p.state === 'huh' ? (p.id === 'hon' ? 'まだです。おはようございます' : `まだです。${STOPS[Math.min(7, p.to)]}まで`) : p.state === 'oh' ? `えっ、${STOPS[p.to]}は？` : THANKS[(i + s.leg) % THANKS.length];
        show = { seat: i, text, cls: p.state === 'huh' ? 'sorry' : 'awake' };
      }
    }
    b.hidden = !show;
    if (!show) return;
    if (b.textContent !== show.text) b.textContent = show.text;
    b.className = `mumble ${show.cls}`;
    const W = canvas.clientWidth;
    const half = Math.min(W / 2, 320 * stage.s + 60);
    b.style.maxWidth = `${half - 14}px`;
    const x = at(show.seat) * stage.s;
    const w = b.offsetWidth / 2;
    const lo = W / 2 - half + 7 + w + k * half;
    const cx = Math.max(lo, Math.min(lo + half - 14 - w * 2, x));
    b.style.left = `${cx}px`;
    b.style.top = `${headTop() * stage.s - 15}px`;
    b.style.setProperty('--tail', `${Math.max(-w + 16, Math.min(w - 16, x - cx))}px`);
  });
}
function pressNap(i) {
  if (first === 11 && i !== 3) return;
  if (!rouse(s, i)) return s.sorry > 0 ? sfx.no() : undefined;
  if (first === 11) {
    first = 12;
    FirstHand.hide();
    write(`${SLUG}:naprules`, 1);
    $('fast').hidden = false;
    say('');
  }
  hurry(false);
  sfx.step();
  spots();
}
function onNap(e) {
  if (e.what === 'arrive') { sfx.door(); say(`${STOPS[e.at]}に着いた。`); }
  if (e.what === 'woke') { sfx.sit(); say(`${nameOf(e.who)}が起きた。`); }
  if (e.what === 'wrong') { sfx.no(); say(e.who.pretend ? 'ねたふりの人だった。起こして、すみません。' : '人ちがい。すみません……。'); }
  // 2日めは、はじめの1人。ぼろが出たときに教える
  if (e.what === 'act' && s.day === 1 && !s.wrong.length) say(LESSON[e.kind]);
  if (e.what === 'oh') say(`${nameOf(e.who)}は寝すごした。`);
  if (e.what === 'left') look.leaving.push({ id: e.who.id, has: e.who.has, seat: e.seat, dir: e.seat < 3 ? -1 : 1, k: 0 });
  if (e.what === 'self') say(`${nameOf(e.who)}は、自分で起きた。`);
  if (e.what === 'sit') look.enter[e.seat] = 0;
  if (e.what === 'go') {
    sfx.chime();
    route();
    say(first === 12 && s.leg === 2 ? `つぎは${STOPS[s.leg]}。学校の寝言を言う人は？` : s.leg === MINE ? 'つぎは中央。ここは、みんな自分で起きる。' : `つぎは${STOPS[s.leg]}。`);
  }
  if (e.what === 'end') ending = look.clock + 1.6;
  spots();
}
function summaryNap() {
  held = true;
  const { day } = mode;
  const n = napPoints(s);
  const box = save.nap;
  const all = s.good.length + s.missed.length;
  box.pts[day] = n;
  box.late = s.missed.filter((p) => !p.errand).map((p) => p.id);
  const total = sum(box.pts);
  const lastDay = day === 4;
  const full = sum(NEED);
  if (lastDay) box.top = Math.max(box.top, total);
  keep();
  sheet(`${s.good.length}人、起こせた`, '', [[lastDay ? 'もう5日、別の電車' : `${day + 2}日めへ`, startNap], ['ここまでにする', title]]);
  const mid = document.createElement('div');
  mid.innerHTML = `<div class="pts" aria-hidden="true">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><p>${napLine(s.good.length, all)}${s.wrong.length ? ` 人ちがいが${s.wrong.length}回で、${n}点。` : ''}${day ? ` 合わせて${total}点${lastDay ? `（いちばん多くて${full}点）` : ''}。` : ''}</p>`;
  const row = (title, list) => {
    if (!list.length) return;
    const h = document.createElement('h3');
    h.textContent = title;
    const faces = document.createElement('div');
    faces.className = 'faces';
    faces.append(...list);
    mid.append(h, faces);
  };
  row('寝すごした人（降りる駅）', s.missed.map((p) => figure(p, STOPS[p.at], 'unseen')));
  row('起こせた人（同じ持ちものの日は、いつもここ）', s.good.map((p) => figure(p, STOPS[p.at])));
  if (s.fakes.length) {
    const h = document.createElement('h3');
    h.textContent = 'ねたふりをしていた人';
    const list = document.createElement('ul');
    list.className = 'fakes';
    list.append(...s.fakes.map((p) => {
      const li = document.createElement('li');
      const why = document.createElement('p');
      const who = document.createElement('b');
      who.textContent = `${nameOf(p)}（${STOPS[p.to]}）`;
      why.append(who, reasonOf(p.pretend).why);
      li.append(face(p), why);
      return li;
    }));
    mid.append(h, list);
  }
  $('card').insertBefore(mid, $('card').lastElementChild);
  try {
    const image = photo();
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: lastDay ? `降りる駅だけ知っている\nねている人を5日間起こして、${full}点のうち${total}点` : `降りる駅だけ知っている\n寝言をたよりに、${all}人のうち${s.good.length}人を起こせた`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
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
    const state = s.nap ? (p?.state === 'zzz' ? '。ねている' : '') : s.me.to === i ? '。いまここ' : taken(s, i) ? '。人が立っている' : '';
    if (b.getAttribute('aria-label') !== `${who}の前${state}`) b.setAttribute('aria-label', `${who}の前${state}`);
  });
}
function press(i) {
  if (finale) return finale.press(i);
  if (!s || s.over || s.sat || held) return;
  if (s.nap) return pressNap(i);
  if (gift) return pressGift(i);
  const here = s.me.to === i;
  if (here && first === 1) return;
  if (here && first !== 2) return $('fast').onclick(); // もういる所をまた押したら、次の駅まで早送り
  if (!here && !go(s, i)) {
    sfx.no();
    const b = $('spots').children[i];
    b.classList.remove('no');
    void b.offsetWidth;
    b.classList.add('no');
    return say('そこはもう人が立っている。');
  }
  sfx.step();
  if (first === 2) {
    // 当たりかどうかは、言わない。着けば分かる
    first = 3;
    FirstHand.hide();
    $('fast').hidden = false;
    $('fast').classList.add('look');
    say(`つぎは${STOPS[s.leg]}。\n右上の ≫ で、早く着く。`);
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
  if (on) $('fast').classList.remove('look');
  $('fast').setAttribute('aria-pressed', String(on));
}
$('fast').onclick = () => {
  if (s && !finale && !held && !s.sat && !s.over && s.phase === 'ride') hurry(!fast);
};
function tick(dt) {
  look.clock += dt;
  // はじめの日の2駅めは、だれの前に立つかを見せて、待つ
  if (first === 10 && s.talk[1]?.t > 0.5) {
    first = 11;
    say('市場の夢を見ている。つぎの駅で降りる人だ。');
    FirstHand.show({ at: () => $('spots').children[3], text: '押して起こす', y: 0.62, key: 4 });
  }
  if (first === 11) return;
  if (first === 2 && s.phase === 'ride' && s.t > 2.2) {
    // だれが降りるかは自分で考える。手が止まったままのときだけ、助ける
    idle += dt;
    if (idle > 9 && idle - dt <= 9) say(`${STOPS[s.leg]}は学校のある駅。\nだれが降りそう？`);
    if (idle > 20 && idle - dt <= 20) FirstHand.show({ at: () => $('spots').children[s.seats.findIndex((p) => p?.id === 'gaku')], text: 'この人の前へ', y: 0.4, key: 1 });
    return;
  }
  if (gift?.ask) return;
  if (gift && s.phase === 'ride' && s.t > 2.2 && !s.sat && (!gift.end || (gift.end !== 'early' && s.leg === gift.leg + 1 && s.seats[s.me.to]?.id !== gift.b))) return askGift();
  if (fast && s.phase !== 'ride') hurry(false);
  // すわってから見ているあいだと、「次の駅まで」を押したあとは、早送り
  for (let k = s.peek || fast ? 4 : 1; k > 0; k--) {
    const events = s.over ? [] : (s.nap ? stepNap : step)(s, dt);
    for (const e of events) (s.nap ? onNap : gift ? onGift : on)(e);
    motion(dt);
    if (held) return;
  }
  if (first === 1 && s.leg === 1 && s.phase === 'ride' && s.t > 3 && !told) {
    told = true;
    say('手前の背中は、ほかに立っている人。\nみんな、席をねらっている。');
  }
  if (ending && look.clock > ending) {
    ending = 0;
    s.nap ? summaryNap() : gift ? giftEnd() : summary();
  }
}
function motion(dt) {
  const ride = s.phase === 'ride' && !s.over;
  const t = s.t;
  const LEN = s.long ?? LEG;
  const STAY = s.nap ? NAP_HALT : HALT;
  const speed = ride ? Math.min(1, t / 1.8, Math.max(0, (LEN - t) / 1.8)) : s.over ? Math.min(1, look.speed + dt * 0.5) : 0;
  const jolt = (speed - look.speed) / Math.max(dt, 0.001);
  look.sway += ((still ? 0 : -jolt * 0.5 + Math.sin(look.clock * 2.1) * 0.16 * speed) - look.sway) * Math.min(1, dt * 5);
  look.speed = speed;
  look.far += speed * dt * 260;
  look.leg = s.leg;
  if (s.phase === 'halt' && !s.over) { look.home = 0; look.stop = s.leg; }
  else if (s.over) look.home = look.home === null ? null : look.home - dt * look.speed * 1.4 < -1.1 ? null : look.home - dt * look.speed * 1.4;
  else if (t < 2.4) { look.home = -((t / 2.4) ** 2) * 1.1; look.stop = s.leg - 1; }
  else if (t > LEN - 1.7) { look.home = ((LEN - t) / 1.7) ** 2 * 1.1; look.stop = s.leg; }
  else look.home = null;
  joint += speed * dt;
  if (joint > 1.05) { joint = 0; sfx.joint(); }
  look.door = s.phase === 'halt' && !s.over ? Math.max(0, Math.min(1, t / 0.3, (STAY - t) / 0.4)) : Math.max(0, look.door - dt * 2);
  s.seats.forEach((p, i) => {
    look.told[i] = telling(s, p) ? look.told[i] + dt : 0;
    look.rise[i] = s.phase === 'halt' && s.up?.[i] ? Math.max(0, Math.min(1, ((p?.out ?? t) - 0.12) / 0.5)) : 0;
    look.enter[i] = Math.min(1, (look.enter[i] ?? 1) + dt * 2.6);
  });
  for (const a of look.leaving) a.k += dt / 1.5;
  look.leaving = look.leaving.filter((a) => a.k < 1);
}
const nameOf = (p) => LOOKS[p.id]?.say || '';
function on(e) {
  if (e.what === 'arrive') { sfx.door(); say(`${STOPS[e.at]}に着いた。`); }
  if (e.what === 'left') {
    // 立って待っていた所の人が降りた。読みが当たった
    if ((!s.sat || s.seat === e.seat) && s.me.to === e.seat) look.hit = e.who;
    look.leaving.push({ id: e.who.id, has: e.who.has, seat: e.seat, dir: e.seat < 3 ? -1 : 1, k: 0 });
    const gone = s.seen.filter((x) => x.at === s.leg).map(nameOf).filter(Boolean);
    say(`${gone.join('と')}が${STOPS[s.leg]}で降りた。`);
  }
  if (e.what === 'sit') {
    look.enter[e.seat] = 0;
    if (first === 1 && e.stood) say('前に立っていた人がすわった。');
  }
  if (e.what === 'mine') {
    sfx.sit();
    choose(MINE - e.at, why(look.hit));
    write(`${SLUG}:rules`, 1);
    FirstHand.hide();
  }
  if (e.what === 'go') {
    sfx.chime();
    route();
    say(`つぎは${STOPS[s.leg]}。`);
    if (first === 1) {
      first = 2;
      idle = 0;
      say(`つぎは${STOPS[s.leg]}。だれが降りそう？\n押すと、その人の前に立つ。`);
    } else if (first === 3 && s.leg === 3 && !s.sat) say(`つぎは${STOPS[s.leg]}。こんどはだれ？`);
  }
  if (e.what === 'end' && s.peek) ending = look.clock + 1;
  else if (e.what === 'end') {
    route();
    say(`つぎは中央。もう着く。`);
    ending = look.clock + 2.2;
    write(`${SLUG}:rules`, 1);
  }
  spots();
}
const odd = (p) => !!p.has && (mode.other || USUAL[p.id] !== p.has);
/** 前の日までに、その人の降りる駅を見た日。見ていなければ -1 */
const sawOn = (p) => (odd(p) ? -1 : ((mode.other ? save.other.seen : save.seen) ?? []).slice(0, mode.day).findLastIndex((d) => d?.[p.id] !== undefined));
/** なぜ、すわれたか。覚えていた日と、物から読んだ日は、そう言う */
function why(p) {
  if (!p) return '';
  const d = sawOn(p);
  if (d >= 0) return `${mode.other ? `${d + 1}日め` : DAYS[d]}に見た人。`;
  return p.has && HAS[p.has] && p.has !== 'hon' ? `${HAS[p.has]}は${STOPS[p.to] ?? '中央'}。` : '読みどおり。';
}
/** すわれた。ねむるか、うす目で見ているか */
function choose(n, because = '') {
  if (!n || n < 2) {
    say(`${because}すわれた。\nあと${n}駅、ねむれる。`);
    ending = look.clock + 2.2;
    return;
  }
  held = true;
  say(`${because}すわれた！`);
  const row = document.createElement('span');
  row.className = 'pick';
  $('say').append(row);
  const end = (fn) => () => { held = false; last = 0; fn(); };
  button(row, `ねむる（${n}駅ぶん）`, 'main', end(() => {
    say(`あと${n}駅、おやすみなさい。`);
    ending = look.clock + 1.8;
  }));
  button(row, `うす目で見て、覚える（${rest(n, true)}駅ぶん）`, '', end(() => {
    peek(s);
    say('だれがどこで降りるかな。');
  }));
}
function paint() {
  if (!stage) return;
  g.save();
  if (finale?.paint) finale.paint();
  else draw(g, s, look);
  g.restore();
  talks();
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
    ? mode.other ? ['6日めへ', sixth] : save.end ? ['1週間の記録', record] : ['土曜日へ', saturday]
    : [mode.other ? `${mode.day + 2}日めへ` : `${DAYS[mode.day + 1]}へ`, () => start(mode.other, mode.day + 1)];
  sheet(n ? (s.peek ? `見ながら、${n}駅ぶん休めた` : `${n}駅ぶん、すわれた`) : '中央まで立っていた', '', [next, mode.other ? ['ここまでにする', title] : [`${DAYS[mode.day]}をもう一度`, () => start(false, mode.day)], ...(mode.other ? [] : [['ここまでにする', title]])]);
  const card = $('card');
  const mid = document.createElement('div');
  mid.innerHTML = `<div class="pts" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i class="${i >= 6 - n ? 'on' : ''}"></i>`).join('')}</div><p>${satLine(n)}${mode.day || lastDay ? ` 今週は合わせて${total}駅。` : ''}</p>`;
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
  // きょうは見ていなくても、前の日に見た人の駅は出す
  const before = known(mode.other, mode.day);
  row(n && !s.peek ? 'きょうは見ていない人' : '中央ではまだ乗っていた人', not.map((p) => figure(p, (!odd(p) && before[p.id]) || '？', 'unseen')));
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
  gift = null;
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
  sheet('遊び方', `<ul class="help"><li>つり革を押すと、その席の前へ行く。前の人が降りたら、すわれる。早くすわるほど点が多い。</li><li>降りる駅は人ごとに決まっている。きのう見た人はきょうも同じ駅で降りる。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul class="help"><li>いつもとちがう物を持っている人は、ちがう駅で降りる。花たばなら病院、つりざおなら港、旅行かばんなら、遠くまで。</li><li>降りる人は少し前にかばんを持つ。顔を上げるだけの人は、降りないかもしれない。</li><li>ほかの人も席をねらっている。すわってねむると、そのあとに降りた人は見られない。うす目で見ていると、点は半分。</li><li>立つ所を決めたら、右上の「≫」か、自分をもう一度押すと、次の駅まで早く進む。</li></ul></details><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">みんなを起こす</summary><ul class="help"><li>みんなねている。つぎの駅で降りる人を、着く前に押して起こす。</li><li>寝言が、その人の降りる駅の手がかり。いつもとちがう物を持っていたら、その用事の駅。</li><li>人ちがいは1点ひく。どこの人か分からない寝言は、中央まで行く人。</li><li>2日めからは、ねたふりの人もいる。目をあける、足をよける、返事をする、寝言がきれいすぎる。起こさなくても、自分で降りる。起こすと1点ひく。</li></ul></details><p class="keys">キーボード: ← → で動く（1〜6 でも）／Esc はじめの画面へ／M 音</p>`);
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
  $('otherNote').textContent = o && (o < 5 || !save.other.gift) ? `つづき ${o + 1}日め` : save.top ? `さいこう ${save.top}駅` : '降りる駅がみんなちがう';
  $('goWeek').hidden = !save.end;
  const w = save.nap?.pts.length ?? 0;
  $('napNote').textContent = w && w < 5 ? `つづき ${w + 1}日め` : save.nap?.top ? `さいこう ${save.nap.top}点` : '寝言で駅をあてる';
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
$('goOther').onclick = () => (!save.other ? fresh() : save.other.pts.length < 5 ? start(true, save.other.pts.length) : save.other.gift ? fresh() : sixth());
$('goNap').onclick = startNap;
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
if (query.has('look')) window.look = { sixth, startNap, start, saturday, state: () => s, record, skip: (n) => { for (let i = 0; i < n * 20; i++) tick(0.05); } };
if (query.has('day')) start(false, Number(query.get('day')) - 1);
