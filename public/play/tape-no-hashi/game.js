import { JOBS, GUEST, rollFor, titleOf } from './rolls.js';
import { K, KEY, TURN, copy, cutOff, foldEnd, fromHash, goal, grab, lengthOf, mod, pull, rub, scratch, tipNear, toCode, unfold, usable } from './roll.js';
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

/* ---- ことば ---- */
const say = (t) => ($('say').textContent = t);
const tip = (t) => $('tip').textContent !== t && ($('tip').textContent = t);
const speak = (t) => say(`${job.who}「${t}」`);
function guide() {
  if (phase === 'watasu') return tip(strip ? '好きな長さまで引いて「切る」。ななめに引くと、さけます。' : '次の人が使う前に好きな形にしておけます。');
  if (phase !== 'sagasu') return;
  if (strip) {
    const w = strip.b - strip.a;
    if (w >= K * 0.8) tip(usable(strip) > job.need + 3 ? 'もう足りてる。あまりは捨てることになる。' : usable(strip) >= job.need ? 'いい長さ。切ろう。' : 'まっすぐ下へそのまま。');
    else if (roll.e.some((e, k) => e >= goal(roll) && e < strip.s - 2 && (k < strip.a - 1 || k > strip.b + 1))) tip('ほかにもっと取りのこされた所がある。切って、そっちからでも。');
    else if (roll.e.some((e, k) => e > strip.s && (k < strip.a || k > strip.b))) tip('いまは細い。でも、となりに追いつけば、つながるかも。');
    else tip('細くなってきた。広げたいほうへ少しだけ寄せながら。');
  } else if (roll.fold) tip('はしが折ってある！ 持って下へ引く。');
  else if (tipNear(roll, K / 2)) {
    const t = tipNear(roll, K / 2);
    const all = roll.e.filter((e) => Math.abs(e - t.s) <= 0.5).length;
    tip(t.b - t.a < all * 0.85 ? '起きたのは、とちゅうまで。このまま引くと細くなる。はしからはしまでこする。' : '起きた！ そこを持って下へ引く。');
  }
  else if (roll.lift.some((v) => v > 0)) tip('かかった！ もう1回、横にこする。');
  else if (at === 0) tip(inSight() ? 'その線が、はし。線の上を左から右まで横にこする。' : '上下になぞると回る。光の所で線をさがす。');
  else if (at === 2) tip('はしは、2つある。どっちを引く？');
  else tip('たてになぞると回る。横になぞると、つめでこする。');
}
/** はしが、こちらから見える所にあるか */
const inSight = () => Math.abs(angle(Math.min(...roll.e))) < 1.1;
function keys() {
  const b = (id, text, cls = '', small = '') => `<button class="btn ${cls}" data-do="${id}">${text}${small ? `<small>${small}</small>` : ''}</button>`;
  $('keys').innerHTML =
    phase === 'after' ? b('fold', 'はしを折る', 'light', `次に使う人のために +${FOLD}秒`) + b('leave', 'そのまま', 'light', 'はしは見えなくなる')
    : phase === 'watasu' ? (strip ? b('cut', '切る', 'main') : `${last ? b('fold', roll.fold ? '折るのをやめる' : 'はしを折る', 'light') : ''}${b('hand', 'これでわたす', 'main')}`)
    : phase === 'sagasu' ? (strip ? b('cut', '切る', usable(strip) >= job.need ? 'main' : 'light') : b('hint', 'はしを光らせる', at === 0 || sec > WAIT ? '' : 'is-wait', at === 0 || sec > WAIT ? `+${HINT}秒` : 'もう少しさがしてから'))
    : '';
  const bar = $('len');
  const off = !strip || phase !== 'sagasu';
  bar.classList.toggle('is-off', off);
  if (!off) meter();
}
let enough = false;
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
  $('sec').textContent = `${Math.floor((run?.sec ?? 0) + sec)}秒`;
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
  ticking = enough = false;
  phase = i === -2 ? 'watasu' : 'sagasu';
  app.dataset.screen = 'play';
  app.dataset.night = !!j.night;
  $('no').textContent = i >= 0 ? `${i + 1}/${JOBS.length}本め` : i === -1 ? `${run.hands + 1}人めの手` : 'わたす前';
  $('sec').hidden = i === -2;
  $('before').innerHTML = i === -2 ? '' : `<b>前に使った人: ${j.before}</b>${j.told}`;
  if (i === -2) say('次の人へ。このテープをどうしておきますか。');
  else speak(j.ask);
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
    tip(at === 0 ? 'テープを置く。はしはどうする？' : `${one(sec)}秒。はしはどうする？`);
  } else {
    (strip.gone ? sfx.snap : sfx.cut)();
    sfx.crumple();
    const list = LAUGH[w < K * 0.5 || strip.gone ? 'thin' : 'short'];
    if (phase === 'sagasu') {
      speak(job.id === 'hari' ? 'だいじょうぶ。待てます。' : list[Math.floor(Math.random() * 3)]);
      tip(strip.gone ? 'プツッ。細くなって切れました。残った所からもう1回。' : '丸めて捨てました。切った所からもう1回。');
    } else tip(strip.gone ? 'プツッ。いいかんじに、ひどくなりました。' : '切りました。もっと引いてもいいし、わたしてもいい。');
    strip = null;
  }
  $('desk').classList.remove('is-pull');
  enough = false;
  dirty = true;
  keys();
}
function choose(folded) {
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
function photo() {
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
  x.fillText(roll.fold ? 'はしは折っておきました' : 'はしは、どこかにあります', 640, 745, 1200);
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
  strip = grab(f);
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
  const n = rub(roll, rot + th * g.px0, c0, c1);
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
  if (ev.has('join')) sfx.join(), tip('つながった！');
  if (ev.has('tear')) sfx.tear(), buzz(20), tip('ビリッ。はやすぎるか、ななめです。');
  if (ev.has('snap')) cut();
  else if (phase === 'sagasu') meter();
  if (!ev.size && Math.random() < 0.15) guide();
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
  const dy = p.y - ptr.p.y;
  if (ptr.mode === 'rub') {
    scrape(ptr.p, p);
    ptr.path = [Math.min(ptr.path[0], p.x), Math.max(ptr.path[1], p.x)];
  } else if (ptr.mode === 'turn') {
    rot += dy / g.px;
    ptr.v = ptr.v * 0.6 + (dy / g.px / dt) * 0.4;
    if (at === 0) guide();
    dirty = true;
  } else if (ptr.mode === 'pull' && strip) {
    dx = Math.max(-g.W * 0.6, Math.min(g.W * 0.6, ptr.dx0 + p.x - ptr.a.x));
    dirty = true;
    if (dy > 0) {
      ptr.v = ptr.v * 0.7 + (dy / g.px / dt) * 0.3;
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
  if (glow) (glow = Math.max(0, glow - dt / 2.4)), (dirty = true);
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
  card(`<h2 id="cardTitle">遊び方</h2><p><b>回す</b>　たてになぞる。光の帯をはしの線が通ります。</p><p><b>起こす</b>　はしの上を横に2回こする。何もない所をこすると、にせものの線がつきます。</p><p><b>引く</b>　起きた所を持って下へ。急ぐとさけます。細くなったら、広げたいほうへ寄せる。</p><p><b>段になっているとき</b>　取りのこされたほうを引いていくと、となりに追いついてつながります。</p><div class="row"><button class="btn main" data-do="shut">わかった</button></div>`);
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
const DO = { cut, hint, shut, give, hand, home: () => (shut(), home()), again: () => (shut(), solo()), fold: () => choose(true), leave: () => choose(false) };
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.do) DO[b.dataset.do]();
});

/* ---- はじめの画面 ---- */
function title() {
  const v = load('tochuu');
  const best = load('saikou');
  const more = v && v.at > 0 && v.at < JOBS.length && Number.isFinite(v.sec) && Number.isFinite(v.waste);
  const other = $('goOther');
  if (got) {
    $('go').firstElementChild.textContent = 'とどいたテープを使う';
    $('goNote').textContent = `${got.hands}人が使ったあと`;
    $('go').onclick = openGift;
    other.hidden = false;
    other.firstElementChild.textContent = 'はしを探す';
    other.lastElementChild.textContent = `テープ${JOBS.length}本`;
    other.onclick = solo;
    return;
  }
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
  strip = null;
  app.dataset.screen = 'title';
  title();
  $('go').focus({ preventScroll: true });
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
