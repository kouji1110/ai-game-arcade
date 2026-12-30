/* 画面と指。計算は rules.js、人は walks.js、絵は draw.js */
import { CHILD, HIGH, ME, MOTHER, LETTERS, DRY, SOAKED, TOP, begin, beginLast, marks, partnerAt, step, stepLast, windAt } from './rules.js';
import { ORDER, WALKS, after, pct } from './walks.js';
import { crowd, layout, makeRain, rainStep, rowOf, scene, shiftOf, LOOKS } from './draw.js';
import { gather, here, hurry, lookAt, stepKaeri } from './kaeri.js';
import { hush, pour, sfx, sound } from './sound.js';

const SLUG = 'aiaigasa';
const LINK = '#aiaigasa-aite=';
const $ = (id) => document.getElementById(id);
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
const app = $('app');
const view = $('view');
const ctx = view.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** done[id] = { you, me, seen, kept, hid } いちばん良かった回 */
const done = load('done') ?? {};
const LAST = WALKS.findIndex((w) => w.last);
const open = (i) => i === 0 || !!done[WALKS[i].id] || !!done[WALKS[ORDER[ORDER.indexOf(i) - 1]].id];

let v = layout(390, 700);
let at = 0;
let stage = null;
let st = null;
let rain = makeRain();
let want = 0;
let lift = TOP; // 傘を持ちたい高さ。背の高い人にだけ使う
let running = false;
let all = null; // 10人がむかえに来る場面
const everybody = () => WALKS.every((w) => done[w.id]);
let guest = -1; // リンクでとどいた相手
let said = { text: '', from: 0, mine: false, shown: -1, until: 0, look: false };
let teach = 0;
let quotes = 0;
let sorry = 0;
let from = null;

/** 背の高い人の道は、上まで入るように少し小さく描く。 */
const upOf = (s) => (s?.eyes === 'tall' ? 256 : 232);
const wide = (W, H, deck) => ({ ...layout(W, H, deck), s: Math.min(W / 330, ((H - deck) * 0.72) / 262) });
function fit() {
  const box = view.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (!box.width) return;
  view.width = Math.round(box.width * dpr);
  view.height = Math.round(box.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  v = all ? wide(box.width, box.height, $('deck').offsetHeight) : layout(box.width, box.height, $('deck').offsetHeight, stage ? shiftOf(stage) : 0, upOf(stage));
}
new ResizeObserver(() => (fit(), st && paint())).observe(view);

/* ---- 歩く ---- */
function start(i) {
  all = null;
  at = i;
  stage = { ...WALKS[i], me: ME, mother: MOTHER, child: CHILD };
  st = stage.last ? beginLast() : begin(stage);
  want = stage.last ? null : st.u;
  lift = TOP;
  rain = makeRain(calm ? 90 : 190);
  said = { text: '', from: 0, mine: false, shown: -1, until: 0, look: false };
  quotes = sorry = 0;
  held.clear();
  look = false;
  teach = i === 0 && !done.imouto ? 1 : 0;
  app.dataset.screen = 'play';
  $('over').hidden = true;
  $('who').textContent = `${stage.who}と`;
  $('talk').hidden = true;
  const you = $('wetYou');
  you.querySelector('b').textContent = stage.last ? 'お母さん' : stage.who;
  you.classList.toggle('likes', !!stage.likes);
  you.style.setProperty('--line', stage.last ? '-9px' : pct(stage.likes ? SOAKED : DRY));
  you.classList.remove('is-over');
  $('wetMe').hidden = $('wetYou').hidden = !!stage.last;
  tip(stage.lead);
  view.setAttribute('aria-label', stage.last ? 'お母さんの傘。スペースを押しているあいだ、お母さんのほうを見る' : `${stage.who}との相合傘。左右の矢印で傘を動かす${stage.eyes === 'tall' ? '。上下の矢印で高さを変える' : ''}`);
  fit();
  view.focus({ preventScroll: true });
  running = true;
  prev = 0;
  pour(0.32);
}
/** 10人と歩いたあとの、傘をわすれた日。 */
function startAll() {
  all = gather();
  stage = { id: 'kaeri', len: 1 };
  st = { t: 0 };
  rain = makeRain(calm ? 110 : 260);
  said = { text: '', from: 0, mine: false, shown: -1, until: 0, look: false };
  held.clear();
  app.dataset.screen = 'play';
  $('over').hidden = true;
  $('who').textContent = '傘をわすれた日';
  $('talk').hidden = $('wetMe').hidden = $('wetYou').hidden = true;
  $('road').firstElementChild.style.width = '0';
  tip('きょうは、傘をわすれた。');
  view.setAttribute('aria-label', '雨やどり。みんなが来たら、左右の矢印でひとりずつ見る');
  fit();
  view.focus({ preventScroll: true });
  running = true;
  pour(0.32);
}
function frameAll(dt) {
  st.t += dt;
  rainStep(rain, dt, 0.08, 9999, [], v.W / v.s / 2, (v.gy + 20) / v.s);
  for (const [what, i] of stepKaeri(all, dt)) {
    if (what === 'come') say(all.all[i].come, { mine: all.all[i].x < 0, stay: 1.1 }), sfx.soon(), tip('');
    if (what === 'here') tip('みんなの肩を見る。押すと、その人を見る');
    if (what === 'end') return endAll();
  }
  bubble();
  drawAll(ctx, v);
}
const drawAll = (c, q) => crowd(c, q, all.all, { ...ME, wet: all.wet, turn: all.turn, drip: all.drip }, rain, st.t);
function see(i) {
  if (!lookAt(all, i)) return;
  sfx.look();
  say(all.all[i].dry, { mine: all.all[i].x < 0, stay: 1.6, isLook: true });
  const seen = all.all.filter((p) => p.seen).length;
  $('road').firstElementChild.style.width = pct(seen / all.all.length);
  if (here(all)) tip(seen < all.all.length ? `見ると、傘をまん中にもどす。あと${all.all.length - seen}人` : 'だれも、ぬれているとは言わない');
}
/** 押した所にいちばん近い人。 */
function pressAll(x, y) {
  if (!here(all)) return hurry(all);
  let best = [Infinity, -1];
  all.all.forEach((p, i) => {
    const q = rowOf(v, p.row);
    const d = Math.hypot(q.cx + p.x * q.s - x, (q.gy - p.h * (p.row ? 0.95 : 0.6) * q.s - y) * 0.7);
    if (d < best[0]) best = [d, i];
  });
  if (best[0] < 60 * v.s) see(best[1]);
}
function endAll() {
  running = false;
  pour(0);
  sfx.arrive();
  tip('');
  $('talk').hidden = true;
  save('kaeri', true);
  card('<h2 id="cardTitle">左の肩だけ、ぬれている</h2><dl><dt>来てくれた人</dt><dd>10人</dd><dt>肩がぬれた人</dt><dd>11人</dd></dl><p>ひらいた傘は9本。すきまのしずくが、あなたの左の肩にだけ当たる。</p><p class="habit">だれも「ぬれている」とは言わなかった。</p><div class="row"><button class="btn main" data-do="pick">いっしょに歩く人をえらぶ</button><button class="btn" data-do="all">もう一度</button><button class="btn" data-do="home">おわる</button></div>', 'end');
}
const tip = (t) => $('tip').textContent !== t && ($('tip').textContent = t);
function say(text, { mine = false, stay = 1.4, isLook = false } = {}) {
  said = { text, from: st.t, mine, shown: 0, until: st.t + text.length / LETTERS + stay, look: isLook };
  $('talk').classList.toggle('mine', mine);
}
function bubble() {
  const el = $('talk');
  const on = !!said.text && st.t < said.until;
  el.hidden = !on;
  if (!on) return;
  const n = Math.min(said.text.length, Math.ceil((st.t - said.from) * LETTERS));
  if (n !== said.shown) {
    said.shown = n;
    el.textContent = said.text.slice(0, n);
    if (n % 2) sfx.word();
  }
  el.classList.toggle('is-look', !!st.looking || said.look);
}
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!running) return (prev = now);
  let dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (all) return frameAll(dt);
  // はじめての「？」だけ、ゆっくり
  if (teach === 2 && !st.looking && Math.abs(st.u) > 12) dt *= 0.25;
  keys(dt);
  const was = st.t;
  const happened = stage.last ? stepLast(stage, st, dt, look, want) : step(stage, st, dt, want ?? 0, lift);
  const wind = windAt(stage, st.t);
  const you = stage.last ? CHILD : partnerAt(stage, st);
  const half = v.W / v.s / 2;
  const drops = rainStep(rain, dt, wind, st.u, stage.last ? [MOTHER, CHILD] : [ME, you], half, (v.gy + 20) / v.s, st.rim);
  if (drops && Math.random() < 0.55) sfx.drop();
  for (const [t, words] of stage.talk) if (was < t && st.t >= t && !(st.made > 0)) say(words, { mine: !!stage.last });
  for (const e of happened) react(e);
  if (!stage.last) guide(was, you);
  else lastGuide();
  bubble();
  meters();
  app.classList.toggle('is-window', !!stage.last && st.found !== null && st.t < st.found + 2.8);
  scene(ctx, v, stage, st, rain, wind, { you });
  if (teach === 2) middle();
  if (happened.includes('end')) finish();
}
requestAnimationFrame(frame);
function paint() {
  if (app.dataset.screen !== 'play' || running) return;
  if (all) return drawAll(ctx, v);
  scene(ctx, v, stage, st, rain, windAt(stage, st.t), { you: stage.last ? CHILD : partnerAt(stage, st) });
}
function react(e) {
  if (e === 'look') {
    sfx.look();
    if (stage.eyes === 'car') say(stage.afterCar[Math.min(3, st.splashed - 1)], { stay: 1.2 });
    if (stage.last && st.found === null && !(stage.window[0] - 1 < st.t && st.t < stage.window[1])) say(stage.asked[Math.min(stage.asked.length - 1, quotes++)], { mine: true });
  }
  if (e === 'caught') {
    sfx.caught();
    say(stage.caught[Math.min(stage.caught.length - 1, st.seen - 1)], { stay: 1.6, isLook: true });
    if (stage.eyes !== 'quarrel') tip('気づかれた。傘を押しもどされた');
  }
  if (e === 'bonk') say(stage.ouch[Math.min(stage.ouch.length - 1, st.seen - 1)], { stay: 1.6, isLook: true }), tip('傘が頭に当たった');
  if (e === 'snag') say(stage.snag[st.seen % stage.snag.length], { stay: 1.6, isLook: true }), tip('傘が看板に当たった');
  if (e === 'soon') sfx.soon();
  if (e === 'splash') sfx.splash(), tip('水がかかった。傘を右いっぱいに出す');
  if (e === 'shield') sfx.shield(), tip('傘で水をよけた');
  if (e === 'found') {
    sfx.look();
    say(stage.found[0], { mine: true, stay: 2 });
  }
}
/** そのつど、画面の下で言うこと。 */
function guide(was, you) {
  const t = st.t;
  const passed = (x) => was < x && t >= x;
  if (st.made !== null) {
    const i = Math.floor((t - st.made - 1.9) / 2.6);
    if (i >= 0 && i + 1 < stage.sorry.length && sorry <= i) (sorry = i + 1), say(stage.sorry[sorry], { stay: 1.5 });
    if (passed(st.made + 0.1)) tip('');
    return;
  }
  if (teach) {
    if (passed(0.05)) tip(matchMedia('(pointer: coarse)').matches ? '画面を右へなぞると、傘が右へ動く' : 'マウスか → で、傘を右へ');
    if (teach === 1 && st.u > 14 && t > 0.6) tip('そのまま。妹の上に傘を');
    const l = st.looks[0];
    if (teach === 1 && t > l.at - 0.75) (teach = 2), tip('「？」で妹がこっちを見る。まん中にもどして！');
    if (teach === 2 && t > l.to) (teach = 3), tip(st.seen ? '傘がよっていると、自分がぬれているのに気づかれる' : '気づいていない。また妹の上へ');
    if (teach === 3 && passed(11.4)) tip('雨が来るほうへ傘を少しずらす');
    if (teach === 3 && passed(15)) (teach = 0), tip('妹のぬれが、下の白い線をこえないうちに、うちまで');
    return;
  }
  if (stage.eyes === 'tall') {
    const touch = matchMedia('(pointer: coarse)').matches;
    if (passed(0.05)) tip(touch ? '指を右上へなぞると、傘が高く右へ動く' : 'マウスで傘を上へ右へ（↑と→でも）');
    if (passed(stage.signs[0] - 2.4)) tip('看板が来る。いとこの頭を見て');
    if (passed(stage.signs[0] + 3.5)) tip('');
    if (st.pushed === 0 && /^(気づかれた|傘が)/.test($('tip').textContent)) tip('');
    return;
  }
  // 友だちのリンクから、いきなりこの人と歩く人。妹の道で教えることを、短く言う
  if (!Object.keys(done).length) {
    if (passed(0.05)) tip(matchMedia('(pointer: coarse)').matches ? '画面を左右になぞると、傘が動く' : 'マウスか ← → で、傘を左右へ');
    if (passed(3.2)) tip('傘を右の人の上に。下の白い線までぬらさない');
    if (passed(6.4)) tip('右の人がこっちを見るときは、傘をまん中へ');
    if (passed(10.5)) tip('');
  } else if (passed(5)) tip('');
  if (stage.id === 'senpai') {
    if (passed(8.4)) tip('雨はななめ。来るほうへ傘を少しずらす');
    if (passed(13)) tip('');
  }
  if (passed(20)) tip('');
  for (const c of stage.cars ?? []) if (passed(c - (c === stage.cars[0] ? 2.8 : 1.9))) tip(c === stage.cars[0] ? '車が来る。傘を右いっぱいに' : '車が来る'); else if (passed(c + 2.4)) tip('');
  if (st.pushed === 0 && $('tip').textContent.startsWith('気づかれた')) tip('');
}
function lastGuide() {
  if (st.found === null) {
    if (st.t > 5 && st.t < 5.2) tip(matchMedia('(pointer: coarse)').matches ? '画面を押しているあいだ、お母さんのほうを見る' : '押しているあいだ（スペースでも）、お母さんのほうを見る');
    if (st.t > 14 && st.t < 14.2) tip('');
    if (st.t > stage.window[0] + 1.4 && st.t < stage.window[1]) tip(matchMedia('(pointer: coarse)').matches ? '画面を押したまま、窓を見る' : '押したまま（スペースでも）、窓を見る');
    if (st.t > stage.window[1] && st.t < stage.window[1] + 0.2) tip('');
  } else if (st.t > st.found + 2.9 && !st.asked) {
    st.asked = true;
    want = null;
    tip(matchMedia('(pointer: coarse)').matches ? '画面を左へなぞって、傘をお母さんのほうへ' : 'マウスか ← で、傘をお母さんのほうへ');
  } else if (st.asked && want !== null && st.u < 0 && !st.told) {
    st.told = true;
    say(stage.found[1], { mine: true, stay: 2 });
    tip('');
  }
}
/** はじめての「？」のとき、傘をもどす所を矢印で。 */
function middle() {
  // 吹き出しの下にかくれない高さに
  const talk = $('talk');
  const [x, y] = [v.cx, Math.max(v.gy - 246 * v.s, talk.hidden ? 0 : talk.offsetTop + talk.offsetHeight + 20)];
  ctx.fillStyle = '#c9362c';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 14), ctx.lineTo(x + 13, y - 14), ctx.lineTo(x, y + 8);
  ctx.fill();
}
let shown = '';
function meters() {
  const key = `${pct(st.me)}/${pct(st.you)}/${Math.round((st.t / stage.len) * 200)}`;
  if (key === shown) return;
  shown = key;
  for (const [id, n] of [['wetMe', st.me], ['wetYou', st.you]]) {
    $(id).querySelector('u').style.width = pct(n);
    $(id).querySelector('span').textContent = pct(n);
  }
  $('wetYou').classList.toggle('is-over', stage.likes ? st.you >= SOAKED : Math.round(st.you * 100) > DRY * 100);
  $('road').firstElementChild.style.width = pct(Math.min(1, st.t / stage.len));
}

/* ---- 指 ---- */
let grip = null;
let look = false;
const held = new Set();
const reach = (x) => Math.max(-60, Math.min(98, x));
const raise = (y) => Math.max(TOP, Math.min(HIGH, y));
/** マウスの高さを、傘の高さに。指している所が、傘のまん中あたりになる。 */
const pointed = (e) => raise((v.gy - (e.clientY - view.getBoundingClientRect().top)) / v.s - 18);
view.addEventListener('pointerdown', (e) => {
  document.body.classList.remove('is-keys');
  e.preventDefault();
  view.focus({ preventScroll: true });
  try {
    view.setPointerCapture(e.pointerId);
  } catch {
    /* つかまえられなくても動く */
  }
  if (!running) return;
  if (all) return pressAll(e.clientX - view.getBoundingClientRect().left, e.clientY - view.getBoundingClientRect().top);
  if (stage.last && !st.asked) return void (look = true);
  grip = { id: e.pointerId, x: e.clientX, y: e.clientY, u: st.u, rim: st.rim, touch: e.pointerType !== 'mouse' };
  if (!grip.touch) {
    want = reach((e.clientX - view.getBoundingClientRect().left - v.cx) / v.s);
    lift = pointed(e);
  }
});
view.addEventListener('pointermove', (e) => {
  if (!running || all || (stage.last && !st.asked)) return;
  if (e.pointerType === 'mouse') {
    want = reach((e.clientX - view.getBoundingClientRect().left - v.cx) / v.s);
    lift = pointed(e);
  } else if (grip?.id === e.pointerId) {
    want = reach(grip.u + ((e.clientX - grip.x) / v.s) * 1.15);
    lift = raise(grip.rim + ((grip.y - e.clientY) / v.s) * 1.4);
  }
});
const free = (e) => {
  look = false;
  if (grip && e.pointerId === grip.id) {
    grip = null;
    if (stage?.last) want = null;
  }
};
view.addEventListener('pointerup', free);
view.addEventListener('pointercancel', free);
view.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  document.body.classList.add('is-keys');
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') return !$('over').hidden && $('card').dataset.kind !== 'end' ? shut() : home();
  if (app.dataset.screen !== 'play' || !running || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key) || e.target.closest?.('button')) return;
  e.preventDefault();
  if (all) {
    if (!here(all)) return hurry(all);
    const row = all.all.map((p, i) => [p.x, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    turnTo = turnTo < 0 ? (d > 0 ? 0 : row.length - 1) : (turnTo + d + row.length) % row.length;
    return see(row[turnTo]);
  }
  held.add(e.key);
});
addEventListener('keyup', (e) => {
  held.delete(e.key);
  if (stage?.last && st?.asked && !held.size && !grip) want = null;
});
addEventListener('blur', () => (held.clear(), (look = false)));
let turnTo = -1;
let spaced = false;
function keys(dt) {
  if (stage.last && !st.asked) {
    if (held.has(' ')) look = spaced = true;
    else if (spaced) look = spaced = false;
    return;
  }
  const up = (held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0);
  if (up) lift = raise(lift + up * 150 * dt);
  const d = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
  if (!d) return;
  want = reach((stage.last ? st.u : (want ?? st.u)) + d * (stage.last ? 40 : 105 * dt));
}

/* ---- 着いた ---- */
function card(html, kind = '') {
  from = document.activeElement;
  $('card').className = kind;
  $('card').dataset.kind = kind;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').querySelector('.main, button:not(:disabled)')?.focus({ preventScroll: true });
}
const shut = () => (($('over').hidden = true), from?.focus?.({ preventScroll: true }));
const count = () => WALKS.filter((w) => !w.last && done[w.id]?.kept && done[w.id]?.hid).length;
function finish() {
  running = false;
  pour(0);
  sfx.arrive();
  $('talk').hidden = true;
  tip('');
  const r = { you: st.you, me: st.me, seen: st.seen ?? 0 };
  // もう先まで歩いた人と、つぎがお母さんの人には、うまくいかなくても「つぎ」を先に出す
  const ahead = ORDER.slice(ORDER.indexOf(at) + 1).some((i) => done[WALKS[i].id]);
  const next = after(at);
  if (stage.last) {
    const found = st.found !== null;
    done[stage.id] = { ...r, found: found || !!done[stage.id]?.found };
    save('done', done);
    card(`<h2 id="cardTitle">うちに着いた</h2><dl><dt>あなた（6さい）</dt><dd>${pct(st.you)}</dd><dt>お母さん</dt><dd>${pct(st.me)}</dd></dl><p>${found ? '「ぬれてるよ」「ぬれてないよ」' : 'お母さんは玄関で先にあなたの頭をふいた。'}</p>${found ? '' : '<p class="habit">ケーキ屋の窓に、2人がうつる。</p>'}<div class="row">${done[WALKS[next].id] ? '<button class="btn main" data-do="pick">いっしょに歩く人をえらぶ</button>' : `<button class="btn main" data-do="next">つぎは、${WALKS[next].who}</button><button class="btn" data-do="pick">えらぶ</button>`}<button class="btn" data-do="again">もう一度</button><button class="btn" data-do="home">おわる</button></div>`, 'end');
  } else {
    const m = marks(stage, r);
    const old = done[stage.id];
    const better = !old || m.kept + m.hid > old.kept + old.hid || (m.kept + m.hid === old.kept + old.hid && (stage.likes ? r.you > old.you : r.you < old.you));
    if (better) done[stage.id] = { ...r, ...m };
    save('done', done);
    const full = m.kept && m.hid;
    const quarrel = stage.eyes === 'quarrel';
    const title = full ? (stage.likes ? '部長はごきげんです' : quarrel ? '仲なおりした' : '気づかれずに着いた') : m.kept ? (quarrel ? 'しゃべらないまま、着いた' : stage.likes ? 'ぬれた。でも、気をつかわせた' : 'ぬらさなかった。でも、気づかれた') : stage.likes ? '部長がかわいている' : `${stage.who}がぬれた`;
    const hint = quarrel && !m.hid ? 'この人にだけは、気づかれたほうがいいのかもしれない。' : `くせ：${stage.habit}`;
    const onward = next >= 0;
    const fetched = everybody() && !load('kaeri');
    card(`<h2 id="cardTitle">${title}</h2><dl><dt>${stage.who}</dt><dd>${pct(r.you)}</dd><dt>あなた</dt><dd>${pct(r.me)}</dd>${stage.blind ? '' : `<dt>気づかれた</dt><dd>${r.seen}回</dd>`}</dl><p>${m.kept && (m.hid || !quarrel) ? (!m.hid && stage.known) || stage.good : stage.bad}</p><p class="habit">${hint}</p><div class="row">${fetched ? '<button class="btn main" data-do="all">つぎは、傘をわすれた日</button><button class="btn" data-do="again">もう一度</button>' : !onward ? '<button class="btn main" data-do="again">もう一度</button>' : full || ahead || next === LAST ? `<button class="btn main" data-do="next">つぎは${next === LAST ? '……' : `、${WALKS[next].who}`}</button><button class="btn" data-do="again">もう一度</button>` : `<button class="btn main" data-do="again">もう一度、歩く</button><button class="btn" data-do="next">つぎの人へ</button>`}<button class="btn" data-do="pick">えらぶ</button></div>`, 'end');
  }
  try {
    const n = count();
    localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: n ? `気づかれずに歩いた人 ${n}人` : `いっしょに歩いた人 ${Object.keys(done).length}人`, updatedAt: Date.now() }));
  } catch {
    /* 覚えられなくても遊べる */
  }
  send(r);
}
function send(r) {
  const text = stage.last
    ? `相合傘で${Object.keys(done).length - 1}人を送りました。\nつぎの1人は、送る人ではありませんでした。だれだったかは歩いてみてください。`
    : stage.likes
      ? `カメの部長と相合傘。部長は${pct(r.you)}ぬれて、ごきげんです。\nぬれたいのに、そうは言わない人です。気づいてあげられる？`
      : `${stage.who}と相合傘。相手は${pct(r.you)}、わたしは左の肩から${pct(r.me)}ぬれました。${stage.blind ? '相手はなんとも思っていません。' : r.seen ? `${r.seen}回、気づかれました。` : '気づかれていません。'}\nこの人を気づかれずに送れる？`;
  // さいごの人が待っていることは言わないので、リンクは1人めから
  const msg = { type: 'arcade:result', slug: SLUG, text, hash: `${LINK}000${stage.last ? 1 : at + 1}` };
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
/** 1280×800。着いたときの2人。さいごの人は、絵でも言わない。 */
function photo() {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const x = c.getContext('2d');
  const q = layout(1280, 800, 60, shiftOf(stage), upOf(stage));
  const wind = 0.24;
  const r = makeRain(420);
  for (const d of r.drops) d.x *= 1.6;
  const [s, state] = stage.last ? [{ ...WALKS[0], me: ME }, begin(WALKS[0])] : [stage, { ...st, warn: 0, turn: 0, looking: false }];
  if (stage.last) (state.me = st.me), (state.you = 0);
  const you = partnerAt(s, state);
  state.u = Math.min(s.likes ? -26 : you.x + 4, 44);
  if (s.eyes === 'tall') [state.rim, state.duck, state.t] = [HIGH, 0, 2];
  for (let i = 0; i < 30; i++) rainStep(r, 1 / 60, wind, state.u, [ME, you], 330, 330, state.rim);
  scene(x, q, s, state, r, wind, { you });
  x.fillStyle = LOOKS[s.id].road;
  x.fillRect(0, 724, 1280, 76);
  x.fillStyle = '#ffffff';
  x.textAlign = 'center';
  x.font = '700 40px Kasa, serif';
  x.fillText(stage.last ? '左の肩だけ、ぬれている' : `${stage.who} ${pct(st.you)}　わたし ${pct(st.me)}`, 640, 777, 1200);
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- ボタン ---- */
function home() {
  running = false;
  all = null;
  pour(0);
  $('over').hidden = true;
  app.dataset.screen = 'title';
  title();
  $('go').focus({ preventScroll: true });
}
const firstNew = () => {
  return ORDER.find((i) => !done[WALKS[i].id]) ?? 0;
};
function title() {
  const n = Object.keys(done).length;
  const i = guest >= 0 ? guest : firstNew();
  $('goNote').textContent = i === LAST ? '4人め' : `${WALKS[i].who}と。${WALKS[i].from}`;
  $('goPick').hidden = n === 0;
  $('goPick').querySelector('span').textContent = `気づかれずに歩いた人 ${count()}人`;
}
function pick() {
  const li = ORDER.map((i) => {
    const w = WALKS[i];
    const d = done[w.id];
    const name = w.last && !d ? '？' : w.who;
    const note = !open(i) && i !== guest ? 'まだ' : !d ? w.last ? '4人め' : w.from : w.last ? (d.found ? 'ぬれてないよ' : '着いた') : d.kept && d.hid ? (w.likes ? 'ごきげん' : w.eyes === 'quarrel' ? '仲なおり' : '気づかれずに歩いた') : d.kept ? (w.eyes === 'quarrel' ? 'けんか中のまま' : '気づかれた') : w.likes ? 'かわいていた' : 'ぬらした';
    return `<li><button data-walk="${i}" class="${d && (w.last || (d.kept && d.hid)) ? 'is-done' : ''}" ${open(i) || i === guest ? '' : 'disabled'}>${name}<small>${note}</small></button></li>`;
  }).join('');
  const day = everybody() ? '<li><button data-do="all">傘をわすれた日<small>10人と歩いたあと</small></button></li>' : '';
  card(`<h2 id="cardTitle">いっしょに歩く人</h2><ol>${li}${day}</ol><div class="row"><button class="btn" data-do="${app.dataset.screen === 'play' ? 'home' : 'shut'}">とじる</button></div>`, 'pick');
}
function help() {
  card(`<h2 id="cardTitle">遊び方</h2><p>右の人がぬれないように傘を左右に動かします。雨がななめのときは、傘も風の来るほうへ。</p><p>ときどき相手がこっちを見ます。そのとき傘がまん中になければ、あなたの肩がぬれているのに気づかれて、傘を押しかえされます。</p><p>いつ見るかは人によってちがいます。せりふと、しぐさを見てください。</p><p>相手のぬれが、白い線をこえないうちに着けば上出来です。</p><div class="row"><button class="btn main" data-do="shut">とじる</button></div>`);
}
function toggle() {
  hush(sound.on);
  save('oto', sound.on);
  labels();
  if (sound.on && running) pour(0.32);
}
function labels() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('go').addEventListener('click', () => {
  const i = guest >= 0 ? guest : firstNew();
  guest = -1;
  start(i);
});
$('goPick').addEventListener('click', pick);
$('goHelp').addEventListener('click', help);
$('home').addEventListener('click', home);
$('sound').addEventListener('click', toggle);
$('titleSound').addEventListener('click', toggle);
$('card').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.walk) return start(+b.dataset.walk);
  ({ again: () => start(at), next: () => start(Math.max(0, after(at))), pick, home, shut, all: startAll })[b.dataset.do]?.();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pour(0);
  else if (running) pour(0.32);
});
if (load('oto') === false) hush(true);
labels();
/** 友だちが送った相手から始める。#aiaigasa-aite=0003 */
function arrive() {
  const hash = location.hash;
  const n = hash.startsWith(LINK) ? Number(hash.slice(LINK.length)) : 0;
  if (n >= 1 && n <= WALKS.length && !WALKS[n - 1].last) guest = n - 1;
  title();
}
arrive();
addEventListener('hashchange', arrive);
