import { JOBS, GUEST, rollFor, titleOf } from './rolls.js';
import { K, KEY, TURN, copy, cutOff, foldEnd, fromHash, goal, grab, lengthOf, mod, pull, rub, scratch, tipNear, toCode, unfold, usable } from './roll.js';
import * as IE from './ie.js';
import { SHINE_AT, angleAt, colAt, draw, layout, xOf, yOf } from './draw.js';
import { scene } from './scene.js';
import { hush, sfx, sound } from './sound.js';

const SLUG = 'tape-no-hashi';
const $ = (id) => document.getElementById(id);
const app = $('app');
const cv = $('roll');
const ctx = cv.getContext('2d');
const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(`${SLUG}:${key}`));
  } catch {
    return null;
  }
};
const save = (key, v) => {
  try {
    localStorage.setItem(`${SLUG}:${key}`, JSON.stringify(v));
  } catch {
    /* 覚えられなくても遊べる */
  }
};
const HINT = 10; // はしを光らせると足される秒
const WAIT = 8; // 2本めからは、これだけさがしてから光らせられる
const FOLD = 3; // はしを折る手間
const one = (n) => (Math.round(n * 10) / 10).toFixed(1);
/** あとから足した用事の番号。前に8本を終えた人には、ここだけも出す */
const ADDED = JOBS.flatMap((j, i) => (j.added ? [i] : []));
const FIRST_COUNT = JOBS.length - ADDED.length;

let job = JOBS[0];
let at = 0; // 何本め。-1 = とどいたテープ、-2 = わたす前
let run = null; // { sec, waste, first（1本めの使ったあと）, folded, hands }
let roll = rollFor(job);
let rot = 0;
let spin = 0;
let strip = null;
let peel = 0;
let dx = 0;
let phase = 'title'; // sagasu / after / done / watasu
let sec = 0;
let ticking = false;
let stage = 0; // 何回待たせたか
let glow = 0;
let nail = null;
let last = null; // 切ったあとのはし（折る場所）
let g = layout(300, 400);
let dpr = 1;
let dirty = true;
let got = null; // とどいたリンク
let ie = null; // 家に1本: { day, cast, jobs, i, log }
let show = null; // 家族が使っているところ

/* ---- ことば ---- */
const say = (t) => ($('say').textContent = t);
const tip = (t) => $('tip').textContent !== t && ($('tip').textContent = t);
const speak = (t) => say(`${job.who}「${t}」`);
function guide() {
  if (phase === 'watasu') return tip(strip ? '好きな長さまで引いて「切る」。ななめに引くと、さけます。' : '次の人が使う前に好きな形にしておけます。');
  if (phase !== 'sagasu') return;
  if (strip) {
    const w = strip.b - strip.a;
    if (strip.short) tip(`${strip.short}がまだ貼りついたまま。切って、${strip.short}のはじまでこする。`);
    else if (w >= K * 0.8) tip(usable(strip) > job.need + 3 ? 'もう足りてる。あまりは捨てることになる。' : usable(strip) >= job.need ? 'いい長さ。切ろう。' : 'まっすぐ下へそのまま。');
    else if (roll.e.some((e, k) => e >= goal(roll) && e < strip.s - 2 && (k < strip.a - 1 || k > strip.b + 1))) tip('ほかにもっと取りのこされた所がある。切って、そっちからでも。');
    else if (roll.e.some((e, k) => e > strip.s && (k < strip.a || k > strip.b))) tip('いまは細い。でも、となりに追いつけば、つながるかも。');
    else tip('細くなってきた。広げたいほうへ少しだけ寄せながら。');
  } else if (roll.fold) tip('はしが折ってある！ 持って下へ引く。');
  else if (tipNear(roll, K / 2)) {
    const t = tipNear(roll, K / 2);
    const all = roll.e.filter((e) => Math.abs(e - t.s) <= 0.5).length;
    tip(t.b - t.a < all * 0.85 ? `${unlifted(t)}が起きていない。${unlifted(t)}のはじまでこする。` : '起きた！ そこを持って下へ引く。');
  }
  else if (roll.lift.some((v) => v > 0)) tip('かかった！ もう1回、横にこする。');
  else if (at === 0 || (ie && !ie.i && sec > 0)) tip(inSight() ? 'その線が、はし。線の上を左から右まで横にこする。' : '上下になぞると回る。光の所で線をさがす。');
  else if (ie && !ie.i) tip('家のテープは、これ1本。たてになぞると回る。横になぞると、つめでこする。');
  else if (ie && !roll.fold && Math.max(...roll.e) - Math.min(...roll.e) > 2) tip('段になってる。取りのこされたほうを起こして引くと、となりとつながる。');
  else if (at === 2) tip('はしは、2つある。どっちを引く？');
  else tip('たてになぞると回る。横になぞると、つめでこする。');
}
/** 同じ線の上で、まだ貼りついている側 */
function unlifted(t) {
  const same = (k) => k >= 0 && k < K && Math.abs(roll.e[k] - t.s) <= 0.5 && roll.lift[k] < 1;
  return same(t.a - 1) && (t.a > K - t.b || !same(t.b)) ? '左' : same(t.b) ? '右' : '';
}
/** はしが、こちらから見える所にあるか */
const inSight = () => Math.abs(angle(Math.min(...roll.e))) < 0.85;
function keys() {
  if (ie && phase === 'after' && ie.i < 4) {
    const b3 = (id, text, small) => `<button class="btn light" data-do="${id}">${text}<small>${small}</small></button>`;
    return void ($('keys').innerHTML = b3('all', '折る', 'はば全部'), $('keys').insertAdjacentHTML('beforeend', b3('half', '左だけ折る', '引けるのは半分') + b3('none', '折らない', '見えなくなる')), $('len').classList.add('is-off'));
  }
  if (phase === 'kazoku') return void ($('keys').innerHTML = `<button class="btn main" data-do="tsugi">${show.over ? 'つぎへ' : 'とばす'}</button>`);
  const b = (id, text, cls = '', small = '') => `<button class="btn ${cls}" data-do="${id}">${text}${small ? `<small>${small}</small>` : ''}</button>`;
  $('keys').innerHTML =
    phase === 'after' ? b('fold', 'はしを折る', 'light', `次に使う人のために +${FOLD}秒`) + b('leave', 'そのまま', 'light', 'はしは見えなくなる')
    : phase === 'watasu' ? (strip ? b('cut', '切る', 'main') : `${last ? b('fold', roll.fold ? '折るのをやめる' : 'はしを折る', 'light') : ''}${b('hand', 'これでわたす', 'main')}`)
    : phase === 'sagasu' && ie && failed && !strip && IE.leftOf(roll) >= job.need + IE.TRIM ? b('hint', 'はしを光らせる') + b('even', '切りそろえる', 'light', `あと${IE.TRIM}cmへる`)
    : phase === 'sagasu' ? (strip ? b('cut', '切る', usable(strip) >= job.need ? 'main' : 'light') : b('hint', 'はしを光らせる', at === 0 || sec > WAIT ? '' : 'is-wait', at === 0 || sec > WAIT ? (ie ? 'どこか分からないとき' : `+${HINT}秒`) : 'もう少しさがしてから'))
    : '';
  const bar = $('len');
  const off = !strip || phase !== 'sagasu';
  bar.classList.toggle('is-off', off);
  if (!off) meter();
}
let enough = false;
let failed = false; // この番で、いちど切りなおした
function meter() {
  const u = Math.min(usable(strip), 99);
  $('len').firstElementChild.style.width = `${Math.min(100, (u / job.need) * 100)}%`;
  $('len').lastElementChild.textContent = `はばいっぱいの長さ ${one(u)} / ${job.need}cm`;
  $('len').classList.toggle('is-enough', u >= job.need);
  if (enough !== u >= job.need) {
    enough = u >= job.need;
    keys();
  }
}
function clock() {
  $('sec').textContent = ie ? `はば全部で、あと${Math.floor(IE.leftOf(roll))}cm` : `${Math.floor((run?.sec ?? 0) + sec)}秒`;
}
function paintScene(done = false) {
  $('scene').innerHTML = scene(job, stage, done);
}

/* ---- 1本ずつ ---- */
function begin(j, i, r) {
  job = j;
  at = i;
  roll = r;
  rot = mod(Math.min(...r.e) + 7 + Math.random() * 10); // はしは、はじめは見えない所
  if (unfold(r)) rot = r.e[r.fold[0]] - 1;
  spin = sec = stage = glow = dx = 0;
  strip = nail = last = null;
  ticking = enough = failed = false;
  phase = i === -2 ? 'watasu' : 'sagasu';
  app.dataset.screen = 'play';
  app.dataset.night = !!j.night;
  $('no').textContent = ie ? IE.HOURS[ie.i * 2] : i >= 0 ? `${i + 1}/${JOBS.length}本め` : i === -1 ? `${run.hands + 1}人めの手` : 'わたす前';
  $('sec').hidden = i === -2;
  $('before').innerHTML = i === -2 || (ie && !ie.i) ? '' : ie ? `<b>${ie.log.at(-1).who}が使ったあと</b>`  : `<b>前に使った人: ${j.before}</b>${j.told}`;
  if (i === -2) say('次の人へ。このテープをどうしておきますか。');
  else speak(ie ? `${j.ask}${j.need}センチ。` : j.ask);
  paintScene();
  $('desk').classList.remove('is-pull');
  keys();
  guide();
  clock();
  resize();
  cv.focus({ preventScroll: true });
}
function next(i) {
  const j = JOBS[i];
  let r = rollFor(j);
  if (j.mine && run.first) {
    r = copy(run.first);
    r.soft = j.soft;
  }
  begin(j, i, r);
}
function newRun(hands = 0) {
  ie = show = null;
  run = { sec: 0, waste: 0, first: null, folded: 0, hands };
}
function keep() {
  if (at >= 0 && !run.extra) save('tochuu', { at: at + 1, sec: run.sec, waste: run.waste, folded: run.folded, first: run.first && toCode(run.first, 1) });
}

/* ---- 切る、折る ---- */
const LAUGH = { short: ['みじかい！', '足りない！', 'もうちょっと！'], thin: ['ほそい！', 'それは糸だ！', 'ほそすぎる！'] };
function cut() {
  if (!strip) return;
  const u = usable(strip);
  const good = phase === 'sagasu' && u >= job.need && !strip.gone;
  const w = strip.b - strip.a;
  last = cutOff(roll, strip);
  if (last[1] - last[0] < 3) last = null;
  if (phase === 'sagasu') run.waste += good ? Math.max(0, lengthOf(strip) - job.need - 1) : lengthOf(strip);
  if (good) {
    sfx.cut();
    sfx.stick();
    strip = null;
    phase = 'after';
    ticking = false;
    paintScene(true);
    speak(job.done);
    if (ie) return afterMine();
    tip(at === 0 ? 'テープを置く。はしはどうする？' : `${one(sec)}秒。はしはどうする？`);
  } else {
    (strip.gone ? sfx.snap : sfx.cut)();
    sfx.crumple();
    const list = LAUGH[w < K * 0.5 || strip.gone ? 'thin' : 'short'];
    if (phase === 'sagasu') {
      failed = true;
      speak(job.id === 'hari' ? 'だいじょうぶ。待てます。' : list[Math.floor(Math.random() * 3)]);
      tip(strip.gone ? 'プツッ。細くなって切れました。残った所からもう1回。' : Math.max(...roll.e) - Math.min(...roll.e) > 2 ? '捨てました。つぎは取りのこされたほうから引くと、となりとつながる。' : '丸めて捨てました。切った所からもう1回。');
    } else tip(strip.gone ? 'プツッ。いいかんじに、ひどくなりました。' : '切りました。もっと引いてもいいし、わたしてもいい。');
    strip = null;
    if (ie && IE.leftOf(roll) < job.need) return outOfTape();
  }
  $('desk').classList.remove('is-pull');
  enough = false;
  dirty = true;
  if (ie) clock();
  keys();
}
function choose(folded) {
  if (ie) return;
  if (phase === 'watasu') {
    if (roll.fold) (roll.fold = null), roll.lift.fill(0);
    else foldEnd(roll, last);
    if (unfold(roll)) sfx.fold();
    tip(roll.fold ? '折りました。次の人はすぐ見つけられます。' : 'ぴったり貼りつけました。どこか、分からない。');
    dirty = true;
    return keys();
  }
  if (phase !== 'after') return;
  if (folded) {
    foldEnd(roll, last);
    sfx.fold();
    sec += FOLD;
    run.folded++;
  }
  run.sec += sec;
  sec = 0;
  if (at === 0) run.first = copy(roll);
  clock();
  dirty = true;
  if (at === -1 || at === JOBS.length - 1 || (run.extra && at === ADDED.at(-1))) return finish();
  keep();
  phase = 'done';
  keys();
  const n = at + 1;
  setTimeout(() => phase === 'done' && next(n), folded ? 650 : 250);
}

/* ---- 家に1本 ---- */
function startDay(day, cast = IE.castOf(day)) {
  newRun();
  ie = { day, cast, jobs: IE.jobsOf(day), i: 0, log: [], before: [], long: IE.longFor(cast) };
  myTurn(IE.fresh(ie.long));
}
/** あなたの番 */
function myTurn(r) {
  r.soft = IE.MINE;
  begin(ie.jobs[ie.i], -3, r);
  const kept = load('ie') ?? {};
  save('ie', { ...kept, now: { day: ie.day, cast: ie.cast, i: ie.i, log: ie.log, long: r.long, e: r.e, fold: r.fold, marks: r.marks } });
}
/** とちゅうでやめた日 */
function backToDay(v) {
  newRun();
  ie = { day: v.day, cast: v.cast, jobs: IE.jobsOf(v.day), i: v.i, log: v.log, before: [] };
  myTurn(Object.assign(IE.fresh(), { long: v.long, e: v.e, fold: v.fold, marks: v.marks }));
}
function afterMine() {
  $('desk').classList.remove('is-pull');
  enough = false;
  dirty = true;
  run.sec += sec;
  sec = 0;
  clock();
  $('len').classList.add('is-off');
  if (ie.i === 4) {
    phase = 'done';
    keys();
    return void setTimeout(() => ie && phase === 'done' && ieFinish(false), 1300);
  }
  $('keys').innerHTML = '';
  tip('');
  setTimeout(() => ie && phase === 'after' && ask(), 1100);
}
function ask() {
  const f = IE.FAMILY[ie.cast[ie.i]];
  say(`つぎに使うのは${f.who}。${f.thing}。`);
  tip(f.kuse);
  $('no').textContent = `${IE.HOURS[ie.i * 2 + 1]}の前`;
  keys();
}
/** 置きかたをまちがえた所から。引きなおさなくていい */
function backTo(i) {
  const v = ie.before[i];
  shut();
  ie.i = i;
  ie.log.length = i;
  roll = copy(v.roll);
  last = v.last;
  sec = stage = 0;
  spin = 0;
  strip = nail = null;
  phase = 'after';
  job = ie.jobs[i];
  app.dataset.night = false;
  $('before').innerHTML = '';
  rot = Math.min(...roll.e) - SHINE_AT * g.px0;
  dirty = true;
  paintScene(true);
  clock();
  ask();
}
/** やり直すなら、だれの前から: 用事がすまなかった人。芯が出た日は、いちばん使った人 */
function wrongAt(out) {
  const at = out ? ie.log.reduce((m, v, i, a) => ((v.used ?? 0) > (a[m].used ?? 0) ? i : m), 0) : ie.log.findIndex((v) => !v.ok);
  return ie.before[at] ? at : -1;
}
function leave(how) {
  if (!ie || phase !== 'after') return;
  const id = ie.cast[ie.i];
  const f = IE.FAMILY[id];
  roll.soft = IE.THEIRS;
  ie.before[ie.i] = { roll: copy(roll), last, left: IE.leftOf(roll) };
  IE.put(roll, last, how);
  if (how !== 'none') sfx.fold();
  const plan = IE.plan(id, roll, last);
  ie.log.push({ id, who: f.who, how, ok: IE.isOk(id, how), end: IE.endOf(id, how) });
  job = { ...job, who: f.who, item: f.item, need: Math.max(f.need, 4), night: false };
  app.dataset.night = false;
  stage = 0;
  show = { id, how, plan, marks: plan.marks, n: 0, t: -0.9, one: null, over: false };
  phase = 'kazoku';
  nail = null;
  $('no').textContent = IE.HOURS[ie.i * 2 + 1];
  $('before').innerHTML = '';
  paintScene();
  say(`${f.who}${IE.lineOf(id, how).startsWith('（') ? IE.lineOf(id, how) : `「${IE.lineOf(id, how)}」`}`);
  tip('');
  keys();
  rot = Math.min(...roll.e) - 0.8;
  dirty = true;
}
/** 家族の番を、dt 秒だけ進める。みんな同じ細かさで引くので、画面なしの計算（ie.js の act）と同じ形になる */
function family(dt) {
  if (show.over) return;
  show.t += dt;
  if (show.t < 0) return;
  dirty = true;
  if (show.n < show.marks) {
    const n = Math.min(show.marks, Math.floor(show.t / 0.17) + 1);
    if (n > show.n) {
      const all = { e: roll.e, marks: [] };
      IE.claw(all, show.marks);
      roll.marks.push(...all.marks.slice(show.n, n));
      show.n = n;
      rot = all.marks[n - 1].p - SHINE_AT * g.px0;
      nail = { ...handOf(show.id), x: xOf(g, all.marks[n - 1].b, SHINE_AT), y: yOf(g, SHINE_AT), rub: true };
      sfx.catch();
    }
    return;
  }
  if (!show.one) {
    show.one = show.plan.pulls.shift();
    if (!show.one) return familyDone();
    strip = IE.hold(roll, show.one);
    rot = strip.s - 0.35 * g.px0;
    peel = 0.35;
    show.rate = Math.max(6, Math.min(46, show.one.speed));
    show.owe = 0;
    $('desk').classList.add('is-pull');
  }
  show.owe += dt * show.rate;
  while (show.owe >= 0.2 && !IE.ended(roll, show.one, strip)) {
    show.owe -= 0.2;
    const ev = pull(roll, strip, 0.2, show.one.steer, show.one.speed);
    rot += 0.2;
    if (ev.has('tear')) sfx.tear();
    if ((peeled += 0.2) > 0.6) (peeled = 0), sfx.peel(show.one.speed);
  }
  dx = show.one.steer * g.W * 0.4;
  const y = Math.min(yOf(g, peel) + lengthOf(strip) * g.px, g.h - 46);
  nail = { ...handOf(show.id), x: xOf(g, (strip.a + strip.b) / 2, peel) + dx * 0.8, y, rub: true };
  clock();
  if (IE.ended(roll, show.one, strip)) {
    if (strip.gone) sfx.snap();
    else sfx.cut();
    last = IE.release(roll, strip, show.plan.folds);
    strip = null;
    nail = null;
    dx = 0;
    show.one = null;
    show.t = -0.35;
  }
}
const HANDS = { neko: ['#f3a55a', '#fff6dc'], buchou: ['#58a55c', '#d9e8b0'], otouto: ['#f7c9a0', '#fbe3cd'], chichi: ['#e2ac80', '#f5d5bb'], ani: ['#eab088', '#f8dcc6'], haha: ['#f5c6a5', '#d8405f'], baba: ['#f3cdb0', '#fbe3cd'], jiji: ['#dda27a', '#f0cfb4'] };
const handOf = (id) => ({ skin: HANDS[id][0], tip: HANDS[id][1] });
function familyDone() {
  const e = ie.log.at(-1);
  show.over = true;
  strip = nail = null;
  e.used = Math.max(0, Math.round(ie.before[ie.i].left - IE.leftOf(roll)));
  if (roll.fold) sfx.fold();
  $('desk').classList.remove('is-pull');
  clock();
  if (e.ok && e.id !== 'neko') sfx.stick(), paintScene(true);
  tip(e.used ? `${e.end}。${e.used}cm使った。` : `${e.end}。`);
  dirty = true;
  keys();
  $('keys').querySelector('button').focus({ preventScroll: true });
}
function onward() {
  if (phase !== 'kazoku') return;
  if (!show.over) {
    for (let i = 0; i < 4000 && !show.over; i++) family(0.1);
    return;
  }
  ie.i++;
  myTurn(roll);
  if (IE.leftOf(roll) < job.need) outOfTape();
}
function outOfTape() {
  strip = null;
  phase = 'done';
  ticking = false;
  $('desk').classList.remove('is-pull');
  sfx.crumple();
  roll.lift.fill(0);
  dirty = true;
  clock();
  keys();
  say('テープが、足りません。');
  tip(`${job.need}cmいるのに、はばいっぱいで使えるのは、あと${Math.floor(IE.leftOf(roll))}cm。`);
  setTimeout(() => ie && phase === 'done' && ieFinish(true), 1800);
}
const HOW = { all: '折っておいた', half: '左だけ折っておいた', none: '折らなかった' };
function ieFinish(out) {
  run.sec += sec;
  sec = 0;
  const ok = ie.log.filter((v) => v.ok).length;
  const left = Math.floor(IE.leftOf(roll));
  const rest = ie.cast.slice(ie.log.length).map((id) => IE.FAMILY[id]);
  const good = !out && ok === 4;
  const seen = load('ie') ?? {};
  if (ie.day < 3) seen[ie.day] = Math.max(seen[ie.day] ?? 0, out ? 0 : ok);
  if (!out) seen.next = Math.max(seen.next ?? 0, Math.min(3, ie.day + 1));
  delete seen.now;
  save('ie', seen);
  const rows = ie.log.map((v) => `<li class="${v.ok ? 'is-ok' : ''}"><b>${v.who}</b><span>${v.end}<small>${HOW[v.how]}${v.used ? `・${v.used}cm使った` : ''}</small></span></li>`).concat(rest.map((f) => `<li><b>${f.who}</b><span>テープがなかった<small>順番が来なかった</small></span></li>`)).join('');
  const wrong = good ? -1 : wrongAt(out);
  ie.wrong = wrong;
  const line = good ? `テープは、あと${left}cmのこりました。` : out ? '使いすぎた人のくせを思い出すと、置きかたが変わります。' : '4人ともすむ置きかたが、あります。';
  card(`<h2 id="cardTitle">${IE.praise(ok, out)}</h2><ul class="uchi">${rows}</ul><p>${line}</p><div class="row"><button class="btn main" data-do="${good ? 'nextDay' : wrong < 0 ? 'sameDay' : 'backTo'}">${good ? 'つぎの日へ' : wrong < 0 ? '同じ日をもう一度' : `${ie.log[wrong].who}の前からやり直す`}</button>${good ? '<button class="btn" data-do="sameDay">同じ日をもう一度</button>' : out ? '' : '<button class="btn" data-do="nextDay">つぎの日へ</button>'}<button class="btn" data-do="home">おわる</button></div>`);
  const bad = ie.log.find((v) => !v.ok) ?? ie.log[0];
  const text = out ? `1本のテープを家族と使ったら、夜になる前に芯が出ました。
さいごにたくさん引いたのは、${ie.log.at(-1)?.who ?? 'わたし'}です。` : `1本のテープを家族と使って、4人のうち${ok}人の用事がすみました。
${bad.end}。`;
  const msg = { type: 'arcade:result', slug: SLUG, text };
  try {
    msg.image = photo(out ? '芯が出ました' : `${bad.end}`);
  } catch {
    /* 絵が作れなくても、文は送れる */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 1人で開いているとき */
  }
}

/* ---- 終わり ---- */
let from = null;
function card(html) {
  from = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').querySelector('.main, button')?.focus({ preventScroll: true });
}
const shut = () => (($('over').hidden = true), from?.focus?.({ preventScroll: true }));
function finish() {
  phase = 'done';
  keys();
  const solo = at >= 0 && !run.extra;
  const t = Math.round(run.sec * 10) / 10;
  const hash = KEY + toCode(roll, run.hands + 1);
  if (solo) {
    save('tochuu', null);
    const best = load('saikou');
    // 本数のちがう記録とは、くらべない
    if (!best || best.n !== JOBS.length || t < best.sec) {
      save('saikou', { sec: t, n: JOBS.length });
      try {
        localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `テープ${JOBS.length}本 ${one(t)}秒`, updatedAt: Date.now() }));
      } catch {
        /* 覚えられなくても遊べる */
      }
    }
    const kind = run.first?.fold ? '1本めのはしを折っておいたのは、あなたです。さいごのあなたが助かりました。' : '1本めのはしを折らなかったのは、あなたです。さいごに困ったのも、あなたです。';
    card(`<h2 id="cardTitle">${titleOf(t)}</h2><dl><dt>${JOBS.length}本ぶんの時間</dt><dd>${one(t)}秒</dd><dt>丸めて捨てたテープ</dt><dd>${Math.round(run.waste)}cm</dd><dt>はしを折ってあげた</dt><dd>${run.folded}回</dd></dl><p>${kind}</p><div class="row"><button class="btn main" data-do="give">このテープを次の人にわたす</button><button class="btn" data-do="again">もう一度</button><button class="btn" data-do="home">おわる</button></div>`);
  } else if (run.extra) {
    save('fueta', true);
    card(`<h2 id="cardTitle">ふえた${ADDED.length}本、${one(t)}秒</h2><p>丸めて捨てたテープは${Math.round(run.waste)}cm。はしを折ってあげたのは${run.folded}回です。</p><div class="row"><button class="btn main" data-do="give">このテープを次の人にわたす</button><button class="btn" data-do="again">テープ${JOBS.length}本で遊ぶ</button><button class="btn" data-do="home">おわる</button></div>`);
  } else {
    card(`<h2 id="cardTitle">${one(t)}秒で、見つけました</h2><p>${run.hadFold ? '前の人は、はしを折っておいてくれました。' : '前の人は、はしを折っておいてくれませんでした。'}あなたは、${roll.fold ? '折りました。' : '折りませんでした。'}</p><p>このテープは、ここまで${run.hands + 1}人の手をまわっています。</p><div class="row"><button class="btn main" data-do="give">次の人にわたす</button><button class="btn" data-do="again">テープ${JOBS.length}本で遊ぶ</button><button class="btn" data-do="home">おわる</button></div>`);
  }
  const text = solo || run.extra ? `テープのはしを${solo ? JOBS.length : ADDED.length}本ぶん、${one(t)}秒で見つけました。捨てたテープは${Math.round(run.waste)}cm。\nわたしが使ったあとのテープをつけておきます。はしは、どこかにあります。` : `とどいたテープのはしを${one(t)}秒で見つけました。\nわたしが使ったあとのテープをつけておきます。はしは、どこかにあります。`;
  const msg = { type: 'arcade:result', slug: SLUG, text, hash };
  try {
    msg.image = photo();
  } catch {
    /* 絵が作れなくても、文は送れる */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 1人で開いているとき */
  }
}
/** 1280×800。使ったあとのテープ。はしの場所は、光らせない */
function photo(words = roll.fold ? 'はしは折っておきました' : 'はしは、どこかにあります') {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const x = c.getContext('2d');
  const p = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const big = { w: 1280, h: 800, R: 300, W: 660, rx: 60, cx: 610, cy: 345, px: 300 / (TURN / (2 * Math.PI)) };
  draw(p.getContext('2d'), big, { roll, rot: Math.min(...roll.e) + 2, strip: null, look: job.look, night: false, shine: 0.75, glow: 0 }, 1);
  dirty = true;
  x.fillStyle = '#2446a8';
  x.fillRect(0, 0, 1280, 800);
  x.drawImage(p, 0, 0);
  x.fillStyle = '#fff6dc';
  x.textAlign = 'center';
  x.font = '54px Hashi, sans-serif';
  x.fillText(words, 640, 745, 1200);
  return c.toDataURL('image/jpeg', 0.86);
}
function give() {
  shut();
  const r = copy(roll);
  begin({ ...GUEST, look: job.look, night: false }, -2, r);
  last = r.fold ?? null;
  if (!last) {
    // さいごに切った所は、まだ折れる
    const low = Math.min(...r.e);
    const ks = r.e.map((e, k) => (Math.abs(e - low) < 0.3 ? k : -1)).filter((k) => k >= 0);
    last = ks.length > 2 && ks.at(-1) - ks[0] === ks.length - 1 ? [ks[0], ks.at(-1) + 1] : null;
  }
  rot = Math.min(...r.e) - 1;
  keys();
}
async function hand() {
  const url = new URL(`../../games/${SLUG}/`, location.href).href.replace(/[?#].*$/, '') + KEY + toCode(roll, run.hands + 1);
  const all = `わたしが使ったあとのテープです。はしは、どこかにあります。\n${url}`;
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      await navigator.share({ text: all });
      return tip('わたしました。');
    }
  } catch (err) {
    if (err?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(all);
    tip('リンクをコピーしました。開いた人には、いまの形のままのテープが出ます。');
  } catch {
    card(`<h2 id="cardTitle">この文を送ってください</h2><textarea rows="5" readonly>${all}</textarea><div class="row"><button class="btn main" data-do="shut">とじる</button></div>`);
    $('card').querySelector('textarea').select();
  }
}

/* ---- 指 ---- */
let ptr = null;
const spot = (e) => {
  const r = cv.getBoundingClientRect();
  // 本体が拡大して表示していても合うように
  return { x: ((e.clientX - r.left) / r.width) * g.w, y: ((e.clientY - r.top) / r.height) * g.h, t: performance.now() };
};
const free = () => (phase === 'sagasu' || phase === 'watasu') && $('over').hidden;
/** 起きたはしの、画面での場所 */
function flap(x) {
  const t = tipNear(roll, colAt(g, x, 0));
  if (!t) return null;
  const th = angle(t.s);
  return Math.abs(th) < 1.5 ? { ...t, th, y: yOf(g, th), x0: xOf(g, t.a, th), x1: xOf(g, t.b, th) } : null;
}
const angle = (p) => (mod(p - rot + TURN / 2) - TURN / 2) / (TURN / (2 * Math.PI));
function lift(f) {
  nail = null;
  const short = unlifted(f);
  strip = grab(f);
  strip.short = short;
  peel = f.th;
  dx = 0;
  if (phase === 'watasu') last = null;
  $('desk').classList.add('is-pull');
  keys();
}
function scrape(p0, p1) {
  const th = angleAt(g, p1.y);
  if (th === null) return;
  const [c0, c1] = [colAt(g, p0.x, th), colAt(g, p1.x, th)];
  if (Math.max(c0, c1) < 0 || Math.min(c0, c1) > K) return;
  const n = rub(roll, rot + th * g.px0, c0, c1, ie?.i ? 1 : 0.5);
  ptr.caught += n;
  if (n) sfx.catch();
  else if (Math.random() < 0.5) sfx.slip();
  if (n) buzz(8);
  dirty = true;
}
const buzz = (ms) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* ふるえない端末 */
  }
};
let peeled = 0;
function tug(cm, speed) {
  const steer = Math.max(-1, Math.min(1, dx / (g.W * 0.5)));
  const ev = pull(roll, strip, cm, Math.abs(steer) < 0.06 ? 0 : steer, speed);
  rot += cm; // はがれる場所は動かず、筒が回る
  peeled += cm;
  if (peeled > 0.45) {
    peeled = 0;
    sfx.peel(speed);
    if (speed > 14) buzz(5);
  }
  if (!ev.size && strip.worn > 0.3) tip(strip.why === 'fast' ? 'さけそう！ もっとゆっくり。' : 'さけそう！ まっすぐ下へ。');
  if (ev.has('join')) (strip.short = ''), sfx.join(), tip('つながった！');
  if (ev.has('tear')) sfx.tear(), buzz(20), tip(strip.why === 'fast' ? 'ビリッ。はやすぎた。' : 'ビリッ。ななめに引いた。');
  if (ie) clock();
  if (ie && !ev.has('snap') && strip.s >= roll.long) return usable(strip) >= job.need ? cut() : outOfTape();
  if (ev.has('snap')) cut();
  else if (phase === 'sagasu') meter();
  if (!ev.size && strip.worn <= 0.3 && Math.random() < 0.15) guide();
  dirty = true;
}
cv.addEventListener('pointerdown', (e) => {
  if (!free() || ptr) return;
  const p = spot(e);
  ptr = { id: e.pointerId, a: p, p, mode: '', x0: p.x, caught: 0, path: [p.x, p.x], v: 0, mouse: e.pointerType === 'mouse' };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* つかめなくても動く */
  }
  spin = 0;
  ticking = true;
  if (strip) ptr.mode = 'pull', (ptr.dx0 = dx);
});
cv.addEventListener('pointermove', (e) => {
  const p = spot(e);
  if (!ptr) {
    if (e.pointerType === 'mouse' && free()) (nail = strip ? null : { x: p.x, y: p.y }), cv.classList.toggle('is-nail', !!nail), (dirty = true);
    return;
  }
  if (e.pointerId !== ptr.id) return;
  if (!ptr.mode) {
    const [mx, my] = [p.x - ptr.a.x, p.y - ptr.a.y];
    if (Math.hypot(mx, my) < 7) return;
    const f = flap(ptr.a.x);
    if (Math.abs(mx) > Math.abs(my) * 0.9) ptr.mode = 'rub';
    else if (my > 0 && f && ptr.a.y > f.y - 46 && ptr.a.y < f.y + 90 && ptr.a.x > f.x0 - 40 && ptr.a.x < f.x1 + 40) lift(f), (ptr.mode = 'pull'), (ptr.dx0 = 0), (ptr.a = p);
    else ptr.mode = 'turn';
    if (ptr.mode === 'rub') ptr.p = ptr.a;
  }
  const dt = Math.max(0.004, (p.t - ptr.p.t) / 1000);
  // 引く速さは、この0.12秒に動いた長さで見る。指の知らせはまとめて届くことがあり、1つずつの間で割ると、ゆっくりでも「はやい」になる
  const way = (ptr.way = (ptr.way ?? []).filter((w) => p.t - w.t < 120));
  const dy = p.y - ptr.p.y;
  if (ptr.mode === 'rub') {
    scrape(ptr.p, p);
    ptr.path = [Math.min(ptr.path[0], p.x), Math.max(ptr.path[1], p.x)];
  } else if (ptr.mode === 'turn') {
    rot += dy / g.px;
    ptr.v = ptr.v * 0.6 + (dy / g.px / dt) * 0.4;
    if (at === 0 || (ie && !ie.i)) guide();
    dirty = true;
  } else if (ptr.mode === 'pull' && strip) {
    dx = Math.max(-g.W * 0.6, Math.min(g.W * 0.6, ptr.dx0 + p.x - ptr.a.x));
    dirty = true;
    if (dy > 0) {
      way.push({ t: p.t, d: dy });
      ptr.v = way.reduce((n, w) => n + w.d, 0) / g.px / 0.12;
      tug(dy / g.px, ptr.v);
    }
  }
  if (ptr.mouse && nail) nail = ptr.mode === 'pull' ? null : { x: p.x, y: p.y, rub: ptr.mode === 'rub' };
  ptr.p = p;
});
function drop(e) {
  if (!ptr || e.pointerId !== ptr.id) return;
  if (ptr.mode === 'turn' && performance.now() - ptr.p.t < 60) spin = Math.max(-40, Math.min(40, ptr.v));
  if (!ptr.mode && phase === 'sagasu' && !strip) tip(tipNear(roll, K / 2) ? '押すのではなく、そこから下へなぞる。' : '押すだけでは起きない。線の上を横になぞる。');
  if (ptr.mode === 'rub') {
    const th = angleAt(g, ptr.p.y);
    if (!ptr.caught && th !== null) scratch(roll, rot + th * g.px0, colAt(g, ptr.path[0], th), colAt(g, ptr.path[1], th));
    dirty = true;
    guide();
  }
  ptr = null;
}
cv.addEventListener('pointerup', drop);
cv.addEventListener('pointercancel', drop);
cv.addEventListener('pointerleave', () => {
  if (nail && !ptr) (nail = null), (dirty = true);
});

/* ---- キーボード ---- */
let col = K / 2;
const held = new Set();
addEventListener('keyup', (e) => held.delete(e.key));
addEventListener('keydown', (e) => {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('over').hidden) {
    if (e.key === 'Escape' && $('card').querySelector('[data-do="shut"]')) shut();
    return;
  }
  if (app.dataset.screen !== 'play') return;
  if (e.key === 'Escape') return home();
  if (e.key === 'm' || e.key === 'M') return toggleSound();
  const arrow = e.key.startsWith('Arrow');
  if (!arrow && e.key !== ' ' && e.key !== 'Enter') return;
  if (!arrow && e.target.closest('button')) return;
  e.preventDefault();
  held.add(e.key);
  if (e.key === 'Enter') return $('keys').querySelector('.main')?.click();
  if (!free() || ptr) return;
  ticking = true;
  spin = 0;
  const side = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
  if (strip) {
    dx = side * g.W * 0.2;
    if (e.key === 'ArrowDown') tug(0.4, 8);
    dirty = true;
    return;
  }
  if (e.key === 'ArrowDown' && !e.repeat) {
    const f = flap(xOf(g, col, 0));
    if (f) {
      lift(f);
      return tug(0.4, 8);
    }
  }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') rot += e.key === 'ArrowDown' ? 0.45 : -0.45;
  else if (side) col = Math.max(2, Math.min(K - 2, col + side * 3));
  else if (e.key === ' ') {
    const y = yOf(g, SHINE_AT);
    ptr = { caught: 0 };
    scrape({ x: xOf(g, col - 6, SHINE_AT), y }, { x: xOf(g, col + 6, SHINE_AT), y });
    if (!ptr.caught) scratch(roll, rot + SHINE_AT * g.px0, col - 6, col + 6);
    ptr = null;
    guide();
  }
  nail = { x: xOf(g, col, SHINE_AT), y: yOf(g, SHINE_AT), rub: e.key === ' ' };
  dirty = true;
});

/* ---- 時計と絵 ---- */
let was = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - was) / 1000);
  was = now;
  if (app.dataset.screen !== 'play') return;
  if (phase === 'sagasu' && ticking && $('over').hidden && !document.hidden) {
    const before = sec;
    sec += dt;
    if (before <= WAIT && sec > WAIT && !strip) keys();
    clock();
    const w = job.wait[stage];
    if (w && sec > w[0]) {
      stage++;
      speak(w[1]);
      paintScene();
    }
  }
  if (spin) {
    rot += spin * dt;
    spin *= Math.exp(-dt * 3.2);
    if (Math.abs(spin) < 0.4) spin = 0;
    dirty = true;
  }
  if (phase === 'kazoku' && !document.hidden) family(dt);
  if (glow) (glow = Math.max(0, glow - dt / 6)), (dirty = true);
  if (!ptr && strip && dx && !held.size) (dx *= Math.exp(-dt * 7)), Math.abs(dx) < 0.5 && (dx = 0), (dirty = true);
  if (!dirty) return;
  dirty = false;
  draw(ctx, g, { roll, rot, strip, peel, dx, look: job.look, night: !!job.night, shine: job.shine, glow: Math.min(1, glow * 1.6), nail }, dpr);
}
function resize() {
  const [w, h] = [cv.clientWidth, cv.clientHeight];
  if (!w || !h) return;
  dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) (cv.width = Math.round(w * dpr)), (cv.height = Math.round(h * dpr));
  g = layout(w, h);
  g.px0 = TURN / (2 * Math.PI); // 角度を cm に
  dirty = true;
}
new ResizeObserver(resize).observe(cv);

/* ---- ボタン ---- */
function hint() {
  if (at !== 0 && sec <= WAIT) return;
  sec += HINT;
  ticking = true;
  glow = 1;
  spin = 0;
  // いちばん長くのびている所を、光の下へ
  rot = goal(roll) - SHINE_AT * g.px0;
  tip('ここです。光っている線の上を横にこする。');
}
function help() {
  card(`<h2 id="cardTitle">遊び方</h2><p><b>回す</b>　たてになぞる。光の帯をはしの線が通ります。</p><p><b>起こす</b>　はしの上を横に2回こする。何もない所をこすると、にせものの線がつきます。</p><p><b>引く</b>　起きた所を持って下へ。急ぐとさけます。細くなったら、広げたいほうへ寄せる。</p><p><b>家に1本</b>　使ったら、つぎの人のくせを読んで、はしの置きかたをえらぶ。夜までテープがもてば勝ち。</p><p><b>段になっているとき</b>　取りのこされたほうを引いていくと、となりに追いついてつながります。</p><div class="row"><button class="btn main" data-do="shut">わかった</button></div>`);
}
function solo() {
  newRun();
  next(0);
}
/** 前に8本を終えた人の、ふえたぶんだけ */
function extra() {
  newRun();
  run.extra = true;
  next(ADDED[0]);
}
function resume() {
  const v = load('tochuu');
  newRun();
  run.sec = v.sec;
  run.waste = v.waste;
  run.folded = v.folded;
  run.first = fromHash(KEY + v.first)?.roll ?? null;
  next(v.at);
}
function openGift() {
  newRun(got.hands);
  run.hadFold = !!got.roll.fold;
  begin(GUEST, -1, copy(got.roll));
}
const DO = { backTo: () => backTo(ie.wrong), even: () => {
    IE.even(roll);
    sfx.cut();
    failed = false;
    rot = Math.min(...roll.e) - SHINE_AT * g.px0;
    dirty = true;
    tip('まっすぐに切りそろえた。はしは、光の所。');
    clock();
    keys();
  }, all: () => leave('all'), half: () => leave('half'), none: () => leave('none'), tsugi: onward, sameDay: () => (shut(), startDay(ie.day, ie.cast)), nextDay: () => (shut(), startDay(ie.day + 1)), cut, hint, shut, give, hand, home: () => (shut(), home()), again: () => (shut(), solo()), fold: () => choose(true), leave: () => choose(false) };
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.do) DO[b.dataset.do]();
});

/* ---- はじめの画面 ---- */
const front = (id) => ['go', 'goIe'].forEach((v) => $(v).classList.toggle('main', v === id));
function title() {
  const u = load('ie');
  const now = u?.now && Array.isArray(u.now.e) && u.now.e.length === K && Array.isArray(u.now.log) && u.now.cast?.every((id) => IE.FAMILY[id]) ? u.now : null;
  $('goIe').onclick = () => (now ? backToDay(now) : startDay(u?.next ?? 0));
  $('goIe').lastElementChild.textContent = now ? `${IE.HOURS[now.i * 2]}から` : u?.next ? `${u.next + 1}日め` : '1本を家族と使う';
  const v = load('tochuu');
  const best = load('saikou');
  const more = v && v.at > 0 && v.at < JOBS.length && Number.isFinite(v.sec) && Number.isFinite(v.waste);
  const other = $('goOther');
  if (got) {
    $('go').firstElementChild.textContent = 'とどいたテープを使う';
    $('goNote').textContent = `${got.hands}人が使ったあと`;
    $('go').onclick = openGift;
    front('go');
    $('goIe').hidden = true;
    other.hidden = false;
    other.firstElementChild.textContent = 'はしを探す';
    other.lastElementChild.textContent = `テープ${JOBS.length}本`;
    other.onclick = solo;
    return;
  }
  front(more && !now ? 'go' : 'goIe');
  $('go').firstElementChild.textContent = more ? 'つづきから' : 'はしを探す';
  // n のない記録は、8本だったころのもの
  const same = best && (best.n ?? FIRST_COUNT) === JOBS.length;
  const added = !more && best && !same && !load('fueta');
  $('goNote').textContent = more ? `${v.at + 1}本め` : same ? `いちばん ${one(best.sec)}秒` : `テープ${JOBS.length}本`;
  $('go').onclick = more ? resume : solo;
  other.hidden = !more && !added;
  other.firstElementChild.textContent = added ? `ふえた${ADDED.length}本` : 'はじめから';
  other.lastElementChild.textContent = added ? 'そこだけ遊ぶ' : '';
  other.onclick = added ? extra : solo;
}
function home() {
  phase = 'title';
  strip = ie = show = null;
  app.dataset.screen = 'title';
  title();
  $('title').querySelector('.main').focus({ preventScroll: true });
}
function toggleSound() {
  hush(sound.on);
  save('oto', sound.on);
  showSound();
}
function showSound() {
  for (const b of [$('sound'), $('titleSound')]) b.setAttribute('aria-pressed', sound.on);
  $('titleSound').textContent = `音 ${sound.on ? '入' : '切'}`;
}
if (load('oto') === false) hush(true);
showSound();
try {
  got = fromHash(location.hash) || fromHash(parent.location.hash);
} catch {
  /* 別の所に埋めこまれているとき */
}
title();
$('goHelp').onclick = help;
$('home').onclick = home;
$('sound').onclick = $('titleSound').onclick = toggleSound;
requestAnimationFrame(frame);
