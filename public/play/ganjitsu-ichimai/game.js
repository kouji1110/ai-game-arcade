import { ICE, LIMIT, NAME, TIMER, VOICE, YEARS, comment, lastComment, lastPose, makeYear, myPose, newRun, pose, step } from './logic.js';
import { bookPages, keep, makeReal, realComment, realStamp, realTurn, records, shutEyes } from './real.js';
import { develop, faceAt, scene, yearName } from './draw.js';

const SLUG = 'ganjitsu-ichimai';
const $ = (id) => document.getElementById(id);
const app = $('app'), pic = $('pic'), ctx = pic.getContext('2d');
const PHOTO = 640;
const HAND = 'Te, "Hiragino Sans", sans-serif', DATE = 'Hizuke, monospace';
const stamp = (n) => `'${18 + n} 1 1`;

/* ---------- 紙 ---------- */
/** A paper's edge, cut by hand: points along the four sides, each a little out of line. */
function trim(seed, amp) {
  let z = seed * 9301 + 49297;
  const wob = () => { z = (z * 9301 + 49297) % 233280; return `${((z / 233280 - 0.5) * 2 * amp).toFixed(1)}px`; };
  const side = (n, at) => Array.from({ length: n }, (_, k) => { const [x, y] = at((k / n) * 100); return `calc(${x.toFixed(1)}% + ${wob()}) calc(${y.toFixed(1)}% + ${wob()})`; });
  return `polygon(${[...side(17, (v) => [v, 0]), ...side(17, (v) => [100, v]), ...side(17, (v) => [100 - v, 100]), ...side(17, (v) => [0, 100 - v])].join(',')})`;
}
document.querySelectorAll('.cut').forEach((el, n) => { const amp = el.matches('.sheet') ? 1.8 : 1.5; el.style.setProperty('--cut', trim(n + 3, amp)); el.style.setProperty('--cut2', trim(n + 40, amp)); });
/** The shutter: the first sunrise of the poster, じいちゃん's head. Its ten rays are the time that is left. */
const RAYS = 10;
for (const el of document.querySelectorAll('.sun')) {
  const ray = (k) => `<path class="ray" d="M-8 -103L8 -101 7 -${k % 2 ? 122 : 134} -8 -${k % 2 ? 123 : 132}Z" transform="translate(140 156) rotate(${-81 + k * 18})"/>`;
  el.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 280 176" aria-hidden="true">${Array.from({ length: RAYS }, (_, k) => ray(k)).join('')}<path d="M48 178C41 116 78 64 139 63 200 62 240 114 233 178Z" fill="#1a1a2b"/><path d="M52 178C46 118 82 68 139 67 198 67 235 116 229 178Z" fill="#cf2118"/><g fill="none" stroke-linecap="round"><path d="M127 66Q130 52 122 42M139 64Q143 52 140 38M151 66Q156 54 166 47" stroke="#1a1a2b" stroke-width="4.5"/><path d="M88 96Q102 85 116 94M162 94Q176 85 190 96" stroke="#fffaf0" stroke-width="9"/><path class="shut" d="M91 108Q102 118 114 108M164 108Q176 118 187 108" stroke="#1a1a2b" stroke-width="6"/><path class="open" d="M102 109v1M176 109v1" stroke="#1a1a2b" stroke-width="16"/></g></svg>`);
}
function rays(el, left) {
  const on = Math.ceil(left * RAYS);
  if (el.dataset.on === String(on)) return;
  el.dataset.on = String(on);
  el.querySelectorAll('.ray').forEach((r, k) => { r.classList.toggle('off', k >= on); r.classList.toggle('late', on <= 3); });
}
function caption(text, n, mark) {
  const w = $('words');
  w.textContent = text;
  w.classList.toggle('long', text.length > 30);
  $('stamp').textContent = mark ?? (n === undefined ? '' : stamp(n));
}

function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; /* private window */ } }

/* ---------- 音 ---------- */
let ac = null, sound = read(`${SLUG}:sound`) !== false;
function wake() {
  if (!sound) return;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; }
}
function tone(f, at, len, vol, type = 'sine', to = f) {
  if (!ac || !sound) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(v).connect(ac.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}
const click = () => { tone(1800, 0, 0.03, 0.16, 'square', 300); tone(900, 0.07, 0.05, 0.12, 'square', 160); };
const voice = () => { tone(420, 0, 0.13, 0.12, 'triangle', 560); tone(560, 0.15, 0.2, 0.13, 'triangle', 700); };
const beep = (hi) => tone(hi ? 1760 : 1175, 0, 0.07, 0.07);

/* ---------- 10年 ---------- */
let screen = 'title', seed = 1, i = 0, year = null, t = 0, calls = [], run = null, held = false, going = false, beeped = 0;
let photos = [], past = {}, view = 9;
let close = null; // アルバムで近づいて見ている所（0から1）
let lesson = read(`${SLUG}:rules`) ? 0 : 1; // はじめての年だけ手で教える

function show(name) {
  screen = name;
  app.dataset.screen = name;
  if (name === 'title') front();
  app.dataset.years = String(real || name === 'book' ? 0 : Math.min(3, name === 'play' ? i : photos.length - 1));
  size();
  teach();
}
function begin() {
  wake();
  real = null;
  seed = 1 + Math.floor(Math.random() * 1e6);
  photos = [];
  past = {};
  open(0);
  setTimeout(() => develop(Object.assign(document.createElement('canvas'), { width: PHOTO, height: PHOTO })), 400); // the wobble, before it is needed
}
/** The last year asks for something new: it is said beside the button until somebody has really run. */
let coach = false;
function open(n) {
  i = n;
  year = makeYear(seed, n);
  app.classList.remove('real');
  t = 0;
  calls = [];
  going = false;
  held = false;
  beeped = 0;
  const last = !!year.def.last;
  run = last ? newRun() : null;
  $('play').classList.toggle('last', last);
  app.classList.toggle('run', last);
  caption(year.def.note, n);
  if (last) label('タイマー', '押しているあいだ走る');
  paint();
  show('play');
  coach = last;
  if (last) window.FirstHand.show({ at: () => $('hold'), text: innerHeight > 720 ? '押しつづけて走る。青い氷の前ではなす' : '', y: 0.8 });
  $(last ? 'hold' : 'shutter').focus({ preventScroll: true });
}
function label(a, b) {
  const el = $('hold').lastElementChild;
  if (el.dataset.text === a + b) return;
  el.dataset.text = a + b;
  el.replaceChildren(a, ...(b ? [Object.assign(document.createElement('small'), { textContent: b })] : []));
}
/** The first year: call, then wait for the eyes. Nothing is said before it is needed. */
function teach() {
  if (!lesson || screen !== 'play') return window.FirstHand.hide();
  if (lesson === 1) window.FirstHand.show({ at: () => $('call').firstElementChild, text: 'よぶと、みんなが見る', y: 0.9 });
  else window.FirstHand.show({ at: () => $('shutter'), text: '全員の目があいたら', y: 0.8, label: () => { const c = $('call').getBoundingClientRect(), s = $('shutter').getBoundingClientRect(); return { x: s.left + s.width / 2, y: Math.max(c.bottom > s.top ? s.top + 20 : c.bottom + 24, s.top) }; } });
}
function paint() {
  const all = run ? TIMER : LIMIT;
  const left = Math.max(0, all - t);
  rays($(run ? 'hold' : 'shutter'), left / all);
  const cold = run ? (going ? `あと${Math.ceil(left)}秒` : '青い所は氷。その前で指をはなす') : left < 5 ? `寒い。あと${Math.ceil(left)}秒で、カメラがかってに撮る` : i < 2 && !lesson ? '太陽の光が全部消えるまでに、1枚だけ' : '';
  if ($('cold').textContent !== cold) $('cold').textContent = cold;
  if (!run) {
    const n = VOICE - calls.length;
    $('voice').textContent = n ? `あと${n}回` : '声がかれた';
    $('call').disabled = !n;
  } else if (going) {
    const [a, b] = run.phase === 'run' ? (ICE.some(([p, q]) => run.p > p - 0.1 && run.p < q) ? ['指をはなす！', '氷は歩いてわたる'] : ['走る', '押しているあいだ']) : run.phase === 'slip' ? ['ころんだ！', ''] : run.phase === 'turn' ? ['ふり向く', ''] : [run.lid ? '目をあけている' : '押すと、目があく', '長くはもたない'];
    label(a, b);
  }
  if (coach && (!run || screen !== 'play' || run.p > 0.07)) { coach = false; window.FirstHand.hide(); }
  if (run) $('track').lastElementChild.style.left = `calc(13px + ${run.p} * (100% - 26px))`;
}
for (const [k, el] of [...document.querySelectorAll('#track .ice')].entries()) Object.assign(el.style, { left: `calc(13px + ${ICE[k][0]} * (100% - 26px))`, width: `calc(${ICE[k][1] - ICE[k][0]} * (100% - 26px))` });

const CRY = ['こっち見て！', 'こっち、こっち！', 'はい、見て！', 'ねえ、見てってば！', '早く撮りたいの！', '…………みて'];
function call() {
  if (screen !== 'play' || run || calls.length >= VOICE || t < 0.05) return;
  wake();
  voice();
  const say = $('say');
  say.textContent = CRY[calls.length];
  say.classList.remove('on');
  void say.offsetWidth;
  say.classList.add('on');
  calls.push(t);
  if (lesson === 1) { lesson = 2; teach(); }
  paint();
}
function shoot(auto = false) {
  // The one a year is not to be taken by the second tap of the finger that opened it
  if (screen !== 'play' || t < (real ? 1.2 : 0.3)) return;
  if (real) return shootReal(auto);
  click();
  const who = year.def.who;
  const result = who.map((w) => ({ who: w, ...(run ? lastPose(year, w, t, run) : pose(year, w, t, calls)) })).map(({ who: w, ok, why }) => ({ who: w, ok, why }));
  let said;
  if (run) {
    const mine = myPose(run);
    result.push({ who: 'me', ok: mine.ok, why: mine.why });
    said = lastComment(mine);
  } else said = comment(result, past, auto);
  for (const r of result) if (!r.ok) past[`${r.who}:${r.why}`] = (past[`${r.who}:${r.why}`] ?? 0) + 1;
  const cv = document.createElement('canvas');
  cv.width = cv.height = PHOTO;
  scene(cv.getContext('2d'), PHOTO, year, t, calls, run);
  photos.push({ i, cv: develop(cv), result, said });
  caption(said, i);
  taken(result, i === YEARS - 1 ? 'アルバムを見る' : `${yearName(i + 1)}へ`);
}
/** The flash, the count, and the button to go on. */
function taken(result, on) {
  if (lesson) { lesson = 0; write(`${SLUG}:rules`, true); }
  $('say').classList.remove('on');
  const f = $('flash');
  f.classList.remove('on');
  void f.offsetWidth;
  f.classList.add('on');
  $('count').innerHTML = `いい顔<b>${result.filter((r) => r.ok).length}/${result.length}</b>`;
  const next = $('next');
  next.textContent = on;
  next.disabled = true; // the finger that took the picture must not turn the page
  show('shot');
  shotAt = performance.now();
  setTimeout(() => { next.disabled = false; if (screen === 'shot') next.focus({ preventScroll: true }); }, 700);
}
let shotAt = 0;

function album() {
  const all = photos.flatMap((p) => p.result);
  const good = all.filter((r) => r.ok).length;
  $('total').innerHTML = `10年で、いい顔は<b>${good}/${all.length}</b>`;
  const most = Object.entries(past).filter(([k]) => !k.startsWith('me:') && !/:(見てる|トラック|鳥|犬)$/.test(k)).sort((a, b) => b[1] - a[1])[0];
  const habit = most && most[1] > 1 ? `${NAME[most[0].split(':')[0]]}の「${most[0].split(':')[1]}」が${most[1]}回。` : '';
  $('sum').textContent = `${habit}写真を押すと大きくなります。ほかの9枚のガラス戸も見てみてください。`;
  const grid = $('grid');
  grid.replaceChildren(...photos.map((p, k) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `${yearName(k)}の写真。${p.said}`);
    const s = document.createElement('canvas');
    s.width = s.height = 160;
    s.getContext('2d').drawImage(p.cv, 0, 0, 160, 160);
    b.append(s);
    b.addEventListener('click', () => look(k));
    return b;
  }));
  const best = Math.max(good, read(`${SLUG}:best`) ?? 0);
  write(`${SLUG}:best`, best);
  write(`arcade:record:${SLUG}`, { label: `10年で いい顔 ${best}/${all.length}`, updatedAt: Date.now() });
  look(YEARS - 1);
  show('album');
  send(good, all.length, habit);
}
function look(k) {
  view = Math.max(0, Math.min(YEARS - 1, k));
  close = null;
  pic.classList.remove('close');
  [...$('grid').children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === view)));
  caption(photos[view].said, view);
  draw();
}
/** The nine pictures of this round. The tenth is for those who play. */
function send(good, of, habit) {
  let image;
  try {
    const cv = document.createElement('canvas');
    cv.width = 1280;
    cv.height = 800;
    const c = cv.getContext('2d');
    c.fillStyle = '#52703f';
    c.fillRect(0, 0, 1280, 800);
    const s = 214;
    for (let k = 0; k < 10; k++) {
      c.save();
      c.translate(140 + (k % 5) * 250, 218 + Math.floor(k / 5) * 306);
      c.rotate([-0.05, 0.03, -0.02, 0.05, -0.035, 0.04, -0.03, 0.025, -0.05, 0.03][k]);
      c.fillStyle = k < 9 ? '#fffaf0' : '#f3e7cc';
      c.strokeStyle = '#1a1a2b';
      c.lineWidth = 4;
      c.beginPath(); c.rect(-s / 2 - 12, -s / 2 - 12, s + 24, s + 58); c.fill(); c.stroke();
      c.textAlign = 'center';
      if (k < 9) {
        c.drawImage(photos[k].cv, -s / 2, -s / 2, s, s);
        c.fillStyle = '#c43c14';
        c.font = `26px ${DATE}`;
        c.textAlign = 'right';
        c.fillText(stamp(k), s / 2, s / 2 + 32);
      } else { c.fillStyle = '#1a1a2b'; c.font = `30px ${HAND}`; ['10枚目は、', '遊んだ人だけ'].forEach((v, n) => { c.fillText(v, 0, n * 44); c.strokeStyle = '#1a1a2b'; c.lineWidth = 0.9; c.strokeText(v, 0, n * 44); }); }
      c.restore();
    }
    c.fillStyle = '#fffaf0';
    c.textAlign = 'center';
    c.font = `40px ${HAND}`;
    c.fillText('いい顔', 520, 62);
    c.font = `62px ${DATE}`;
    c.fillText(`${good}/${of}`, 710, 66);
    image = cv.toDataURL('image/jpeg', 0.86);
  } catch { /* the words still go */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: `年に1枚だけの家族写真を、10年分。\nいい顔は ${good} / ${of}${habit ? `\n${habit}` : ''}` }, location.origin); } catch { /* not in a frame */ }
}

/* ---------- 本当の元日 ---------- */

/** The visitor's own clock. Tests hand the browser another one; no address can. */
const today = () => new Date();
const REAL = `${SLUG}:real`;
const kept = () => records(read(REAL));
let real = null; // while the year's one picture is being taken, and until the album is opened
let book = { pages: [], n: 0, ask: false, cv: null };

/** The first screen says what is true today. Called again whenever it is looked at. */
function front() {
  const all = kept(), turn = realTurn(today(), all), open_ = turn.state === 'open', had = Object.keys(all).length;
  $('realGo').hidden = !open_;
  $('realGo').classList.toggle('main', open_);
  $('start').classList.toggle('main', !open_);
  if (open_) $('realGo').lastElementChild.textContent = turn.day === 1 ? '今日は1月1日。今年はこの1回だけ' : `今日は1月${turn.day}日。3日まで撮れます`;
  const note = $('realNote');
  note.hidden = open_ && !had;
  const [a, b] = had ? ['本当の元日の写真', ''] : ['本当の元日にも、1枚だけ', `あと${turn.days}日`];
  if (note.textContent !== a + b) note.replaceChildren(a, ...(b ? [Object.assign(document.createElement('b'), { textContent: b })] : []));
}
/** One page a real year. `ask`: the last word before this year's picture is taken. */
function openBook(year, ask = false) {
  const all = kept(), turn = realTurn(today(), all);
  real = null;
  app.classList.remove('real', 'run');
  const pages = bookPages(all, turn);
  book = { pages, n: Math.max(0, pages.indexOf(year ?? pages[0])), ask: ask && turn.state === 'open', cv: null };
  page(0);
  $($('bookGo').hidden ? 'bookBack' : 'bookGo').focus({ preventScroll: true });
}
function page(by) {
  const all = kept(), turn = realTurn(today(), all);
  book.n = Math.max(0, Math.min(book.pages.length - 1, book.n + by));
  if (by) book.ask = false;
  const year = book.pages[book.n], rec = all[year];
  const open_ = turn.state === 'open' && turn.year === year;
  book.cv = rec ? picture(rec) : null;
  if (rec) caption(rec.said, undefined, realStamp(rec));
  else caption(open_ ? 'まだ白いまま。' : year < turn.year ? 'この年は撮らなかった。' : '');
  let text, sub_ = '';
  if (rec) {
    text = `いい顔は${rec.who.filter((w) => rec.snap.poses[w].ok).length}/${rec.who.length}。${rec.at[1]}月${rec.at[2]}日に撮りました。`;
    sub_ = `次の1枚は${turn.year}年の元日です。`;
    if (turn.state === 'open') sub_ = '今年の1枚はまだです。';
    send_real(rec, book.cv);
  } else if (book.ask) {
    text = '本当の元日の1枚は、今年これ1回だけです。';
    sub_ = 'シャッターを押したら撮りなおせません。';
  } else if (open_) {
    text = '今年の1枚はまだ撮っていません。';
  } else if (Object.keys(all).length || year !== turn.year) {
    text = year <= turn.year ? `次の1枚は${turn.year}年の元日です。` : `${year}年の元日まで白いままです。`;
  } else {
    text = '本当の元日にこの家族の写真を1枚だけ撮れます。';
    sub_ = '撮れた写真はこのブラウザに残り、次の1枚は1年後です。';
  }
  $('bookText').textContent = text;
  $('bookSub').textContent = sub_;
  $('bookDays').hidden = !(turn.state === 'wait' && year === turn.year);
  $('bookDays').innerHTML = `あと<b>${turn.days}</b>日`;
  $('bookYear').textContent = `${year}年`;
  $('bookPrev').disabled = book.n === 0;
  $('bookNext').disabled = book.n === book.pages.length - 1;
  $('bookGo').hidden = !open_;
  $('bookGo').textContent = book.ask ? '撮りに行く' : `${year}年の1枚を撮る`;
  pic.setAttribute('aria-label', rec ? `${year}年の元日の写真。${rec.said}` : `${year}年の、まだ何も写っていない枠`);
  show('book');
}
function picture(rec) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = PHOTO;
  if (rec.v === 1) scene(cv.getContext('2d'), PHOTO, { i: rec.i, def: { who: rec.who }, events: [] }, rec.t, rec.calls, null, rec.snap);
  return develop(cv);
}
/** The empty frame of a year that has no picture. */
function blank(px, year) {
  const u = px / 100;
  ctx.fillStyle = '#f3e7cc';
  ctx.fillRect(0, 0, px, px);
  ctx.strokeStyle = '#1a1a2b';
  ctx.lineWidth = 0.7 * u;
  ctx.setLineDash([3 * u, 2.4 * u]);
  ctx.strokeRect(6 * u, 6 * u, 88 * u, 88 * u);
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1a1a2b';
  ctx.font = `${22 * u}px ${DATE}`;
  ctx.fillText(String(year), px / 2, px * 0.45);
  ctx.font = `${8 * u}px ${HAND}`;
  ctx.fillText('1月1日', px / 2, px * 0.66);
}
function openReal() {
  const turn = realTurn(today(), kept());
  if (turn.state !== 'open') return openBook(turn.year);
  wake();
  real = { year: turn.year, seed: 1 + Math.floor(Math.random() * 1e6) };
  year = makeReal(real.seed);
  i = year.i;
  t = 0;
  calls = [];
  run = null;
  going = false;
  held = false;
  coach = false;
  $('play').classList.remove('last');
  app.classList.remove('run');
  app.classList.add('real');
  caption(`${turn.year}年の本当の元日。`, undefined, '');
  paint();
  show('play');
  $('shutter').focus({ preventScroll: true });
}
/** The turn is used here and nowhere else: when the shutter goes. */
function shootReal(auto) {
  // Nobody has called: nobody is at the camera. The sun sets and the year is still there to take.
  if (auto && !calls.length) { real = null; app.classList.remove('real'); window.FirstHand.hide(); return show('title'); }
  const all = kept();
  if (all[real.year]) return openBook(real.year); // taken in another tab
  click();
  const now = today();
  const snap = keep(year, t, calls);
  const result = year.def.who.map((w) => ({ who: w, ok: snap.poses[w].ok, why: snap.poses[w].why }));
  const rec = { v: 1, year: real.year, at: [now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes()], i: year.i, seed: real.seed, t, calls: [...calls], who: [...year.def.who], snap, said: realComment(result, snap, auto) };
  const saved = write(REAL, { ...all, [real.year]: rec });
  const cv = picture(rec);
  real.photo = { i: year.i, cv, result };
  caption(rec.said, undefined, realStamp(rec));
  taken(result, saved ? 'アルバムに残す' : 'はじめの画面へ');
  if (!saved) { real.lost = true; $('count').append(Object.assign(document.createElement('small'), { textContent: 'このブラウザには残せませんでした' })); }
  send_real(rec, cv);
}
function send_real(rec, photo) {
  const n = rec.who.length, shut = shutEyes(rec);
  let image;
  try {
    const cv = document.createElement('canvas');
    cv.width = 1280;
    cv.height = 800;
    const c = cv.getContext('2d');
    c.fillStyle = '#52703f';
    c.fillRect(0, 0, 1280, 800);
    c.fillStyle = '#fffaf0';
    c.strokeStyle = '#1a1a2b';
    c.lineWidth = 5;
    c.beginPath(); c.rect(70, 46, 672, 718); c.fill(); c.stroke();
    c.drawImage(photo, 86, 62, 640, 640);
    c.fillStyle = '#c43c14';
    c.font = `34px ${DATE}`;
    c.textAlign = 'right';
    c.fillText(realStamp(rec), 724, 746);
    c.fillStyle = '#fffaf0';
    c.textAlign = 'center';
    c.font = `54px ${HAND}`;
    c.fillText('本当の元日の', 1010, 270);
    c.fillText('1枚', 1010, 345);
    c.font = `38px ${HAND}`;
    c.fillText(`${rec.year}年はこれだけ`, 1010, 440);
    c.fillText('いい顔', 1010, 560);
    c.font = `76px ${DATE}`;
    c.fillText(`${rec.who.filter((w) => rec.snap.poses[w].ok).length}/${n}`, 1010, 660);
    image = cv.toDataURL('image/jpeg', 0.86);
  } catch { /* the words still go */ }
  const eyes_ = shut ? `${shut}人が目をつぶりました。` : 'だれも目をつぶりませんでした。';
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: `本当の元日に1枚だけ撮った家族写真、${eyes_}\nそちらの元日は、目をつぶった人がいましたか？` }, location.origin); } catch { /* not in a frame */ }
}

/* ---------- 絵 ---------- */
function size() {
  const w = Math.round($('frame').clientWidth * Math.min(2, devicePixelRatio || 1));
  if (w && pic.width !== w) pic.width = pic.height = w;
  draw();
}
function draw() {
  const px = pic.width;
  if (screen === 'title') return;
  if (screen === 'play') return scene(ctx, px, year, t, calls, run);
  if (screen === 'book') return book.cv ? ctx.drawImage(book.cv, 0, 0, px, px) : blank(px, book.pages[book.n]);
  const p = real ? real.photo : photos[screen === 'album' ? view : photos.length - 1];
  if (!p) return;
  if (screen === 'album' && close) {
    const s = PHOTO / 2.3;
    const from = (v) => Math.max(0, Math.min(PHOTO - s, v * PHOTO - s / 2));
    return ctx.drawImage(p.cv, from(close[0]), from(close[1]), s, s, 0, 0, px, px);
  }
  ctx.drawImage(p.cv, 0, 0, px, px);
  if (screen === 'shot') marks(p, px, (performance.now() - shotAt) / 1000);
}
/** Where the words of those who missed it hang: under their chin, and never one over another. */
function tags(p, px, dpr) {
  ctx.font = `${17 * dpr}px ${HAND}`;
  const all = p.result.map((r) => {
    if (r.ok) return null;
    const [fx, fy] = faceAt(r.who, p.i);
    return { x: (fx / 1000) * px, y: (fy / 1000) * px + 30 * dpr, w: ctx.measureText(r.why).width + 14 * dpr, h: 26 * dpr };
  });
  const list = all.filter(Boolean);
  const inside = (q) => {
    q.x = Math.max(q.w / 2 + 3 * dpr, Math.min(px - q.w / 2 - 3 * dpr, q.x));
    q.y = Math.max(q.h, Math.min(px - q.h, q.y));
  };
  list.forEach(inside);
  for (let turn = 0; turn < 80; turn++) {
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
      const [q, r] = [list[a], list[b]];
      const ox = (q.w + r.w) / 2 + 3 * dpr - Math.abs(q.x - r.x);
      const oy = (q.h + r.h) / 2 + 4 * dpr - Math.abs(q.y - r.y);
      if (ox <= 0 || oy <= 0) continue;
      const key = ox < oy * 0.6 ? 'x' : 'y';
      const by = (Math.min(ox, oy) / 2) * (q[key] < r[key] || (q[key] === r[key] && a % 2) ? -1 : 1);
      q[key] += by;
      r[key] -= by;
      inside(q);
      inside(r);
    }
  }
  return all;
}
function marks(p, px, s) {
  const dpr = Math.max(px / $('frame').clientWidth, px / 390); // 大きな画面ではしるしも大きく
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const spots = tags(p, px, dpr);
  p.result.forEach((r, k) => {
    const a = Math.min(1, Math.max(0, (s - 0.45 - k * 0.09) / 0.15));
    if (!a) return;
    const [fx, fy] = faceAt(r.who, p.i);
    const font = 17 * dpr;
    ctx.globalAlpha = a;
    ctx.font = `${font}px ${HAND}`;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (r.ok) {
      // 赤えんぴつの、まる
      const [x, y, R] = [Math.min(px - 16 * dpr, (fx / 1000) * px + 24 * dpr), (fy / 1000) * px - 27 * dpr, 11.5 * dpr];
      ctx.beginPath(); ctx.arc(x, y, R + 4 * dpr, 0, 7); ctx.fillStyle = '#fffaf0'; ctx.fill();
      ctx.strokeStyle = '#1a1a2b'; ctx.lineWidth = 1.6 * dpr; ctx.stroke();
      ctx.strokeStyle = '#cf2118'; ctx.lineWidth = 2.8 * dpr;
      ctx.beginPath();
      for (let q = 0; q <= 40 * a; q++) { const [w, v] = [-1.9 + q * 0.18, R * (0.78 + (q > 34 ? 0.16 : 0) + 0.05 * Math.sin(q * 0.7 + k))]; ctx.lineTo(x + Math.cos(w) * v, y + Math.sin(w) * v); }
      ctx.stroke();
    } else {
      const { x, y, w, h } = spots[k];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((k % 2 ? 1 : -1) * 0.035);
      ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#1a1a2b'; ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a1a2b';
      ctx.fillText(r.why, 0, dpr);
      ctx.lineWidth = 0.5 * dpr;
      ctx.strokeText(r.why, 0, dpr);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  });
}
let was = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - was) / 1000 || 0);
  was = now;
  if (screen === 'play') {
    if (!run || (going && !coach)) t += dt;
    if (run && going) {
      const before = run.phase;
      run = step(run, dt, t, held);
      if (before !== run.phase && run.phase === 'slip') { tone(300, 0, 0.35, 0.16, 'sawtooth', 70); held = false; }
      const n = Math.floor(t * (t > 7 ? 4 : 1));
      if (n !== beeped) { beeped = n; beep(t > 7); }
      if (t >= TIMER) return shoot();
    } else if (!run && t >= LIMIT) return shoot(true);
    paint();
    draw();
  } else if (screen === 'shot' && now - shotAt < 3000) draw();
}

/* ---------- 指とキー ---------- */
$('start').addEventListener('click', begin);
const help = (on) => { $('rules').hidden = !on; $('title').inert = on; $(on ? 'rulesGo' : 'goHelp').focus({ preventScroll: true }); };
$('goHelp').addEventListener('click', () => help(true));
$('rulesGo').addEventListener('click', () => help(false));
$('rules').addEventListener('click', (e) => { if (e.target === $('rules')) help(false); });
$('again').addEventListener('click', begin);
pic.addEventListener('click', (e) => {
  if (screen !== 'album') return;
  const r = pic.getBoundingClientRect();
  close = close ? null : [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  pic.classList.toggle('close', !!close);
  draw();
});
$('call').addEventListener('click', call);
$('shutter').addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); shoot(); });
$('shutter').addEventListener('click', () => shoot());
$('next').addEventListener('click', () => {
  if (real?.lost) { real = null; return show('title'); }
  if (real) return openBook(real.year);
  if (i === YEARS - 1) album(); else open(i + 1);
});
$('realGo').addEventListener('click', () => openBook(today().getFullYear(), true));
$('realNote').addEventListener('click', () => openBook(Object.keys(kept()).map(Number).sort().at(-1)));
$('bookGo').addEventListener('click', () => { if (book.ask) return openReal(); book.ask = true; page(0); });
$('bookPrev').addEventListener('click', () => page(-1));
$('bookNext').addEventListener('click', () => page(1));
$('bookBack').addEventListener('click', () => { show('title'); $($('realGo').hidden ? 'realNote' : 'realGo').focus({ preventScroll: true }); });
// The day may turn while the tab lies open.
const look_ = () => { if (screen === 'title') front(); else if (screen === 'book') page(0); };
for (const ev of ['focus', 'pageshow']) addEventListener(ev, look_);
document.addEventListener('visibilitychange', () => { if (!document.hidden) look_(); });
setInterval(() => { if (screen === 'title') front(); }, 15000);
const press = () => {
  if (screen !== 'play' || !run) return;
  wake();
  if (!going) { going = true; t = 0; beep(true); } else if (coach) t = 0; // whoever only tapped has not begun yet
  held = true;
};
const release = () => { held = false; };
$('hold').addEventListener('pointerdown', (e) => { e.preventDefault(); try { $('hold').setPointerCapture(e.pointerId); } catch { /* gone already */ } press(); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('hold').addEventListener(ev, release);
addEventListener('blur', release);
addEventListener('contextmenu', (e) => e.preventDefault());
$('sound').addEventListener('click', () => {
  sound = !sound;
  write(`${SLUG}:sound`, sound);
  $('sound').setAttribute('aria-pressed', String(sound));
  wake();
});
$('sound').setAttribute('aria-pressed', String(sound));
addEventListener('keydown', (e) => {
  const space = e.key === ' ' || e.key === 'Enter';
  if (e.repeat && e.key === 'Enter') e.preventDefault(); // a key held down must not walk past the last warning
  if (e.key === 'Escape' && !$('rules').hidden) return help(false);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (screen === 'album' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return look(view + (e.key === 'ArrowLeft' ? -1 : 1));
  if (screen === 'book' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return page(e.key === 'ArrowLeft' ? -1 : 1);
  if (screen !== 'play') { if (e.key === ' ' && !e.repeat && document.activeElement?.tagName === 'BUTTON' && !document.activeElement.disabled) document.activeElement.click(); return; }
  if (e.target.id === 'sound' && space) { if (e.key === ' ' && !e.repeat) $('sound').click(); return; }
  if (run) { if (space) { e.preventDefault(); if (!e.repeat) press(); } return; }
  if (e.key === 'c' || e.key === 'C' || e.key === 'ArrowLeft' || (space && e.target.id === 'call')) { e.preventDefault(); if (!e.repeat) call(); } else if (space) { e.preventDefault(); if (!e.repeat) shoot(); }
});
addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { if (run) release(); if (screen === 'play') e.preventDefault(); } });
new ResizeObserver(size).observe($('frame'));

front();
const best = read(`${SLUG}:best`);
if (best) $('best').textContent = `いい顔 ${best}`;
size();
requestAnimationFrame(frame);
document.fonts?.load(`20px ${HAND}`, '月日').then(draw, () => {});
document.fonts?.load(`20px ${DATE}`, '0123456789').then(draw, () => {});
