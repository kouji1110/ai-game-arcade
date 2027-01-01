import { answer, call, deal, effects, load, open, posts, reasons, run, spare, tick } from './logic.js';
import { dress } from './dress.js';
import { STAGES, WHY } from './stages.js';
import { AFTER } from './troubles.js';
import { H, W, band, makeView } from './draw.js';
import { play, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'ore-nara';
const app = $('app');
const Hand = window.FirstHand;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GROUND = { amazake: ['#e6ddc8', '#d6cbb0'], sign: ['#d9e4dc', '#c3d3c8'], fes: ['#e8eff3', '#fff'], hanabi: ['#b9c0d8', '#a7afca'], ore: ['#f0d9b4', '#e2c698'] };

/* ---- 記録 ---- */
const KEY = `${SLUG}:save`;
const save = (() => {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* はじめから */ }
  const num = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
  return { best: Object.fromEntries(STAGES.map((s) => [s.id, num(d.best?.[s.id])])), tries: Object.fromEntries(STAGES.map((s) => [s.id, num(d.tries?.[s.id])])), seen: Array.isArray(d.seen) ? d.seen.filter((v) => typeof v === 'string') : [], mute: d.mute === true, won: Array.isArray(d.won) ? d.won.filter((v) => typeof v === 'string') : [], met: Array.isArray(d.met) ? d.met.filter((v) => typeof v === 'string') : [] };
})();
/** 運営がやった、1回めの日。客は同じ */
const usual = STAGES.map((s) => run(s));
const beat = (i) => save.won.includes(STAGES[i].id) || save.best[STAGES[i].id] > usual[i].happy;
/** 見たことのある事件。名前は「現場.事件」 */
const TROUBLES = STAGES.reduce((k, s) => k + s.troubles.length + s.more.length, 0) + Object.keys(AFTER).length;
const metAt = (s) => save.met.filter((v) => v.startsWith(`${s.id}.`)).map((v) => v.slice(s.id.length + 1));
const won = () => STAGES.filter((_, i) => beat(i)).length;
const opened = (i) => i === 0 || beat(i - 1) || save.tries[STAGES[i - 1].id] >= 3 || save.tries[STAGES[i].id] > 0;
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    if (Object.values(save.tries).some(Boolean)) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: won() ? `${won()}つの現場で、運営に勝った` : 'まだ、口だけ', updatedAt: Date.now() }));
  } catch { /* 記録なしで遊べる */ }
}
sound.on = !save.mute;

/* ---- いま ---- */
let n = 0, stage = STAGES[0], day = null, view = null, mine = false, picks = [], fast = false, raf = 0, last = 0, bank = 0, clock = 0, note = '', noteUntil = 0, called = 0, ended = 0, place = null, told = 0;
/** その日の事件と、同じ日を運営がやったとき */
let troubles = STAGES[0].troubles, them = usual[0];
function another() { troubles = save.tries[stage.id] ? deal(stage, Math.random, metAt(stage)) : stage.troubles; them = save.tries[stage.id] ? run(stage, [], null, { troubles }) : usual[n]; }
const canvas = $('c'), c = canvas.getContext('2d');

function screen(name) { cancelAnimationFrame(raf); Hand.hide(); app.dataset.screen = name; }
function size() {
  const box = $('ground').getBoundingClientRect(), r = Math.min(2, devicePixelRatio || 1), k = Math.max(0.1, Math.min(box.width / W, box.height / H));
  const [w, h] = [Math.max(1, Math.round(W * k * r)), Math.max(1, Math.round(H * k * r))];
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; canvas.style.width = `${w / r}px`; canvas.style.height = `${h / r}px`; }
  c.setTransform(k * r, 0, 0, k * r, 0, 0);
}
function start(asMe) {
  mine = asMe;
  day = open(stage, asMe ? picks : [], asMe ? { place, ask: true, troubles } : { troubles });
  told = 0;
  view = makeView(day, GROUND[stage.id]);
  bank = 0; note = ''; called = 0; ended = 0; noteUntil = 0;
  screen('field');
  $('where').textContent = stage.name;
  $('ground').style.setProperty('--ground', GROUND[stage.id][0]);
  buttons();
  hud();
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; clock += dt;
  if (!$('sheet').hidden) { raf = requestAnimationFrame(frame); return; }
  bank += dt * (fast ? 4 : mine ? 1.35 : 2.4);
  const before = day.gone;
  if (day.waiting) bank = 0;
  while (bank >= 0.1 && !day.over && !day.waiting) { bank -= 0.1; tick(day); }
  if (day.waiting && !document.querySelector('.trouble')) trouble();
  if (!mine && day.told > told) { const t = day.troubles[told++]; note = `${t.say}。<br>運営：<b>${quote(t.choices[t.usual].say)}</b>`; noteUntil = day.t + 9; }
  if (day.gone > before && day.gone % 3 === 0) play.grumble();
  size();
  view(c, clock, calm);
  hud();
  // おわったら、最後の人が帰るまで一拍おく
  if (day.over) { if (!ended) { ended = now; note = '<b>おしまい。</b>'; noteUntil = Infinity; } else if (now - ended > 1700) return mine ? result() : ask(); }
  raf = requestAnimationFrame(frame);
}
let wasHud = '';
function hud() {
  const at = Math.max(0, Math.min(them.line.length, Math.floor(day.t)) - 1), other = day.over ? them.happy : day.t < 1 ? 0 : them.line[at]; // こちらが先に終わっても、運営のその日の数まで出す
  const html = mine
    ? `<div class="me${day.happy > other ? ' up' : ''}">よろこんだ人<b>${day.happy}</b></div><div><span>同じころの運営<small>おわりは${them.happy}人</small></span><b>${other}</b></div>`
    : `<div>よろこんだ人<b>${day.happy}</b></div><div class="bad">怒って帰った人<b>${day.gone}</b></div>`;
  if (html !== wasHud) $('score').innerHTML = wasHud = html;
  const text = day.waiting ? `<b>${day.waiting.say}</b>` : day.t < noteUntil && note ? note : mine ? (called ? '混んだ所を押すと、<b>いちばんひまな係</b>が走ります。' : '下の<b>持ち場を押す</b>と、ひまな係が1人、そこへ走ります。') : stage.start;
  if ($('msg').dataset.t !== text) { $('msg').dataset.t = text; $('msg').innerHTML = `<span>${text}</span>`; }
  if (!mine) return;
  const free = spare(day, null); // つぎに走る係のいる所
  for (const s of day.stage.spots) {
    const b = document.querySelector(`.post[data-id="${s.id}"]`), v = day.spots[s.id];
    if (!b) continue;
    const coming = day.running.filter((m) => m.to === s.id).length;
    const off = day.away.filter((m) => m.to === s.id).length;
    const key = `${v.staff}.${coming}.${off}.${v.queue.length}.${load(v) > 5}.${free === s.id}`;
    if (b.dataset.k === key) continue;
    b.dataset.k = key;
    b.classList.toggle('hot', !s.helps && !s.alone && load(v) > 5);
    b.innerHTML = `<b>${s.name}</b><span>${'<i></i>'.repeat(v.staff)}${'<i class="on"></i>'.repeat(coming)}${'<i class="off"></i>'.repeat(off)}</span><small>${s.helps ? (free === s.id ? 'ひま' : '次の人をよぶ') : `待ち ${v.queue.length}人${free === s.id ? '・ひま' : ''}`}</small>`;
    b.setAttribute('aria-label', `${s.name}へ1人よぶ。係${v.staff}人、待ち${v.queue.length}人`);
  }
}
/** かぎかっこで始まる言葉には、もう1つ付けない */
const quote = (v) => (v.startsWith('「') ? v : `「${v}」`);
/** 答えが、人の気持ちにどう効いたか。持ち場の速さと、いない係は、絵のほうに出る */
const MARK = '<svg class="mark" viewBox="-8 -8 16 16" aria-hidden="true"><path d="M1.8-6Q1.8-1.8 6-1.8M6 1.8Q1.8 1.8 1.8 6M-1.8 6Q-1.8 1.8-6 1.8M-6-1.8Q-1.8-1.8-1.8-6"/></svg>';
const felt = (h, back) => [h.hurt ? `${MARK}${h.hurt}人が、むっとした` : h.soon && `${MARK}これから来る${h.soon}人が、むっとする`, h.left && `${h.left}人が帰った`, h.calm >= 1 && !back.includes('待て') ? 'みんな、もう少し待てる' : h.calm < 0 && 'みんな、いらいらした'].filter(Boolean).join('。');
/** とちゅうの事件。時間は止まっている。答えると、すぐに効く */
function trouble() {
  Hand.hide();
  play.no();
  const now = day.waiting, name = `${stage.id}.${now.id}`;
  if (!save.met.includes(name)) { save.met.push(name); keep(); }
  $('hands').innerHTML = `<div class="trouble">${now.choices.map((v, i) => `<button class="btn" data-a="${i}">${v.say}</button>`).join('')}</div>`;
  for (const b of document.querySelectorAll('.trouble .btn')) b.addEventListener('click', () => {
    const i = Number(b.dataset.a);
    play.shout();
    answer(day, i);
    const how = felt(day.hit, now.choices[i].back); note = now.choices[i].back + (how && `<br><b>${how}</b>`); noteUntil = day.t + 7;
    buttons();
    wasHud = ''; hud();
    document.querySelector('.post')?.focus({ preventScroll: true });
  });
}
function buttons() {
  $('fast').hidden = false;
  $('fast').setAttribute('aria-pressed', String(fast));
  document.querySelector('.sound').setAttribute('aria-pressed', String(sound.on));
  $('hands').innerHTML = mine ? stage.spots.map((s) => `<button class="post" data-id="${s.id}"></button>`).join('') : '<button class="btn main" id="ore">俺ならこうする！</button>';
  if (!mine) {
    $('ore').addEventListener('click', () => { play.shout(); ask(); });
    if (!save.tries[stage.id] && n === 0) setTimeout(() => app.dataset.screen === 'field' && !mine && day.t > 4 && Hand.show({ at: () => $('ore'), text: 'がまんできなくなったら' }), 4500);
  } else for (const b of document.querySelectorAll('.post')) b.addEventListener('click', () => send(b.dataset.id));
}
function send(id) {
  if (day.over || day.waiting) return;
  const s = stage.spots.find((v) => v.id === id);
  const tell = (t) => { note = t; noteUntil = day.t + 3; };
  if (s.alone) { play.no(); return tell('サインを書けるのは部長だけ。<b>次の人をよぶ係</b>がふえると、すこし速くなります。'); }
  const from = spare(day, id);
  if (!from) { play.no(); return tell('いま手のあいている係は、いません。'); }
  call(day, id);
  called++;
  play.run();
  tell(`<b>${day.stage.spots.find((v) => v.id === from).name}</b>から1人、走っています。`);
}

/* ---- 案 ---- */
function ask() {
  Hand.hide();
  // 勝った現場では、案をいくつでも通せる
  const free = beat(n), most = free ? stage.plans.length : stage.picks;
  picks = picks.filter((id) => stage.plans.some((p) => p.id === id)).slice(0, most);
  screen('plan');
  const first = !save.tries[stage.id];
  const paint = () => {
    $('plan').innerHTML = `<div class="top"><div><h2>${first ? 'じゃあ、お願いします' : 'もう一度、お願いします'}</h2></div>${band}</div>
      <p class="lead">${first ? '客も係の人数も、さっきと同じ。' : '客も係も同じ。<b>起きる事件だけ、毎回変わります。</b>'}<br>${first ? '' : '同じ事件で、'}客${stage.guests}人のうち、運営は${them.happy}人をよろこばせました。<b>${them.happy + 1}人からが勝ち。</b></p>
      <p style="font-weight:800">${free ? '勝ったので、案をいくつでもえらべます' : `やってみる案を、${stage.picks}つえらぶ`}</p>
      <div class="says">${stage.plans.map((p) => `<button class="say" data-id="${p.id}" aria-pressed="${picks.includes(p.id)}"><b>${p.say}</b>${save.seen.includes(`${stage.id}.${p.id}`) ? `<small class="back">${p.back}</small>` : `<small>${p.note}</small>`}</button>`).join('')}</div>
      <div class="row"><button class="btn" id="back">もう一度見る</button><button class="btn main" id="do"${(free ? picks.length : picks.length === stage.picks) ? '' : ' disabled'}>この案でやる</button></div>`;
    for (const b of document.querySelectorAll('.say')) b.addEventListener('click', () => {
      const id = b.dataset.id;
      picks = picks.includes(id) ? picks.filter((v) => v !== id) : [...picks, id].slice(-most);
      play.pick(); paint();
      document.querySelector(`.say[data-id="${id}"]`).focus({ preventScroll: true });
    });
    $('back').addEventListener('click', () => start(false));
    $('do').addEventListener('click', () => { play.shout(); stand(); });
  };
  paint();
}
/** 係を置く。人数は、案を通したあとの数。はじめは、運営と同じ置き方 */
function stand() {
  const usual = posts(stage, picks), total = Object.values(usual).reduce((a, b) => a + b, 0);
  place = { ...usual };
  const can = dress(stage, picks).stage.spots.filter((s) => !s.alone);
  const paint = (focus) => {
    const left = total - Object.values(place).reduce((a, b) => a + b, 0);
    $('plan').innerHTML = `<h2>係を、どこに置く？</h2><p class="lead">係は${total}人。はじめは、運営と同じ置き方です。${left ? `<b>あと${left}人</b>` : '−でへらすと、ほかの所へ回せます。'}</p>
      <div class="stands">${can.map((s) => `<div><b>${s.name}${s.job === s.name ? '' : `<small>${s.job}</small>`}</b><span class="men" role="img" aria-label="${place[s.id]}人">${'<i></i>'.repeat(place[s.id])}</span><button class="step" data-s="${s.id}" data-d="-1" aria-label="${s.name}を1人へらす"${place[s.id] ? '' : ' disabled'}>−</button><strong>${place[s.id]}</strong><button class="step" data-s="${s.id}" data-d="1" aria-label="${s.name}を1人ふやす"${left ? '' : ' disabled'}>＋</button></div>`).join('')}</div>
      <div class="row"><button class="btn" id="back">案にもどる</button><button class="btn main" id="do"${left ? ' disabled' : ''}>はじめる</button></div>`;
    for (const b of document.querySelectorAll('.step')) b.addEventListener('click', () => { place[b.dataset.s] += Number(b.dataset.d); play.pick(); paint(`.step[data-s="${b.dataset.s}"][data-d="${b.dataset.d}"]`); });
    $('back').addEventListener('click', ask);
    $('do').addEventListener('click', () => { play.shout(); start(true); });
    const to = focus && document.querySelector(focus);
    (to && !to.disabled ? to : $('do').disabled ? document.querySelector('.step:not(:disabled)') : $('do')).focus({ preventScroll: true });
  };
  paint();
}

/* ---- 結果 ---- */
const whyOf = (k) => (k.startsWith('wait:') ? `「${day.stage.spots.find((s) => s.id === k.slice(5)).name}」で待ちきれなかった` : day.word(WHY[k][0]));
function result() {
  const [me, org] = [day.happy, them.happy], win = me > org, id = stage.id;
  if (win && !save.won.includes(id)) save.won.push(id);
  save.tries[id]++;
  save.best[id] = Math.max(save.best[id], me);
  for (const p of picks) if (!save.seen.includes(`${id}.${p}`)) save.seen.push(`${id}.${p}`);
  keep();
  const list = reasons(day).slice(0, 3), more = n + 1 < STAGES.length && opened(n + 1);
  const head = win ? (me - org >= stage.guests * 0.2 ? '言うだけのことはあった' : '口だけではなかった') : me === org ? '運営と、同じだった' : me < org * 0.6 ? '運営に、腕章を返した' : '運営のほうが、うまかった';
  // 同じ案で、係を走らせなかった日とくらべる
  const saved = me - run(stage, picks, null, { place, troubles, answers: day.answers }).happy;
  const ran = !called ? '' : saved > 0 ? `係を${called}回走らせて、<b>${saved}人</b>が帰らずにすみました。` : saved < 0 ? `係を${called}回走らせました。走らせないほうが、<b>${-saved}人</b>多く残りました。` : `係を${called}回走らせました。人数は変わりませんでした。`;
  // 事件の答えが効いたかどうか。数は開いたまま見せ、話は奥に
  const hits = effects(stage, picks, { place, troubles, day });
  const sum = hits.map((h) => `<li class="${h.by > 0 ? 'up' : h.by < 0 ? 'down' : ''}"><b>${h.by > 0 ? `+${h.by}` : h.by < 0 ? `−${-h.by}` : '±0'}<small>人</small></b><span>${quote(h.mine.say)}${h.same ? '<small>運営も同じ</small>' : ''}</span></li>`).join('');
  const day2 = hits.map((h) => `<li><b>${h.t.say}</b><span>俺${h.same ? 'も運営も' : ''}${quote(h.mine.say)}</span><small>${h.mine.back}</small>${h.same ? '' : `<span>運営${quote(h.theirs.say)}</span><small>${h.by > 0 ? `俺のほうが、${h.by}人多く残った。` : h.by < 0 ? `運営のやり方なら、あと${-h.by}人残っていた。` : 'どちらでも、人数は同じだった。'}</small>`}</li>`).join('');
  screen('end');
  $('end').innerHTML = `<h2>${head}</h2>
    <div class="versus"><div${win ? ' class="won"' : ''}>あなたがやった日<b>${me}<small>人</small></b></div><div${!win && me !== org ? ' class="won"' : ''}>運営がやった日<b>${org}<small>人</small></b></div></div>
    ${sum ? `<div class="did"><h3>事件での一言（運営とくらべて）</h3><ul>${sum}</ul></div>` : ''}
    <div class="backs">${picks.slice(0, 3).map((p) => `<p>${day.word(stage.plans.find((v) => v.id === p).back)}</p>`).join('')}</div>
    <ul class="why" aria-label="怒って帰った人のわけ">${list.map(([k, v]) => `<li><b>${v}人</b><span>${whyOf(k)}</span></li>`).join('')}</ul>
    ${ran ? `<p class="runs">${ran}</p>` : ''}
    ${day2 ? `<details class="diary"><summary>きょうの話を読みかえす<small>見た事件 ${save.met.length} / ${TROUBLES}</small></summary><ol>${day2}</ol></details>` : ''}
    ${win || save.tries[id] >= 3 ? `<p class="memo"><b>運営のメモ</b>${stage.memo}</p>` : ''}
    <div class="row"><button class="btn${win && more ? '' : ' main'}" id="again">${win ? '別の案でも' : '俺なら、次はこうする'}</button>${more ? `<button class="btn${win ? ' main' : ''}" id="next">次の現場へ</button>` : win ? '<button class="btn" id="home">おしまい</button>' : ''}</div>`;
  (win ? play.win : play.lose)();
  another();
  $('again').addEventListener('click', () => { if (win) picks = []; ask(); });
  $('next')?.addEventListener('click', () => visit(n + 1));
  $('home')?.addEventListener('click', title);
  send2(me, org, head);
}
function send2(me, them, head) {
  const last = day.troubles[day.answers.length - 1], said = last && `「${last.say}」→${quote(last.choices[day.answers.at(-1)].say)}`;
  const text = `俺ならこうする「${stage.name}」\n${picks.slice(0, 2).map((p) => `「${stage.plans.find((v) => v.id === p).say}」`).join('')}\n${said ? `${said}\n` : ''}運営 ${them}人、俺 ${me}人。${head}`;
  let image;
  try { image = photo(me, them, head); } catch { /* 文だけ送る */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text.slice(0, 200), ...(image && { image }) }, location.origin); } catch { /* 1人で遊べる */ }
}
/** その回だけの写真: その人の言ったことと、2つの日の人数 */
function photo(me, them, head) {
  const k = document.createElement('canvas'); k.width = 1280; k.height = 800;
  const g = k.getContext('2d'), F = (s) => `400 ${s}px OreNum, Ore, sans-serif`;
  g.fillStyle = '#e2482a'; g.fillRect(0, 0, 1280, 800); g.fillStyle = '#1b2547'; g.fillRect(0, 520, 1280, 280);
  picks.slice(0, 2).forEach((p, i) => { const say = stage.plans.find((v) => v.id === p).say, s = Math.min(68, 980 / say.length), y = picks.length > 1 ? 70 + i * 180 : 150; g.font = F(s); const w = g.measureText(say).width; g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(70 + i * 90, y, w + 90, 140, 40); g.fill(); g.beginPath(); g.moveTo(150 + i * 90, y + 136); g.lineTo(130 + i * 90, y + 176); g.lineTo(210 + i * 90, y + 136); g.fill(); g.fillStyle = '#1b2547'; g.textBaseline = 'middle'; g.fillText(say, 115 + i * 90, y + 72); });
  const COL = ['#e2482a', '#2f6fb0', '#2f8f6b', '#f08a24', '#c94f7c'];
  for (const [row, num, name] of [[0, me, '俺'], [1, them, '運営']]) { const y = 585 + row * 82; g.fillStyle = '#fff'; g.font = F(40); g.fillText(name, 60, y); g.fillText(`${num}人`, 1110, y); const gap = Math.min(18, 900 / stage.guests); for (let i = 0; i < num; i++) { g.fillStyle = COL[i % 5]; g.beginPath(); g.moveTo(180 + i * gap, y + 24); g.lineTo(187 + i * gap, y - 12); g.lineTo(195 + i * gap, y + 24); g.fill(); g.fillStyle = '#f0c49a'; g.beginPath(); g.arc(187.5 + i * gap, y - 16, 7, 0, 7); g.fill(); } }
  g.fillStyle = '#ffd21e'; g.font = F(44); g.fillText(head, 60, 750);
  return k.toDataURL('image/jpeg', 0.86);
}

/* ---- はじめの画面 ---- */
function visit(i) { n = i; stage = STAGES[i]; picks = []; another(); start(false); }
function title() {
  screen('title');
  const i = STAGES.findIndex((_, k) => opened(k) && !beat(k));
  $('goName').textContent = won() === STAGES.length ? 'もう一度行く' : '客として行く';
  $('goNote').textContent = STAGES[i < 0 ? 0 : i].name;
  $('go').onclick = () => visit(i < 0 ? 0 : i);
}
let back = null;
function sheet(html) { back = document.activeElement; $('card').innerHTML = html; $('sheet').hidden = false; $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); $('shut').addEventListener('click', shut); }
function shut() { $('sheet').hidden = true; last = performance.now(); back?.focus?.({ preventScroll: true }); }
$('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) shut(); });
$('goHow').addEventListener('click', () => sheet('<h2 id="cardTitle">遊び方</h2><ol><li>まず、客として会場を見ます。文句を言いたくなったら<b>「俺ならこうする！」</b></li><li>運営の腕章をわたされるので、案をえらびます。どの案にも、いい所と裏目があります。係の置き方も決めます。</li><li>本当にやってみます。混んだ持ち場を押すと、いちばんひまな係が走ります。とちゅうで事件が起きたら、その場で一言。2回めからは、事件が毎回変わります。</li><li>よろこんで帰った人が、運営より多ければ勝ち。勝った現場では、案をいくつでも通せます。</li></ol><button class="btn main" id="shut">とじる</button>'));
$('goList').addEventListener('click', () => {
  sheet(`<h2 id="cardTitle">現場の一覧</h2><div class="sites">${STAGES.map((s, i) => `<button data-i="${i}" class="${beat(i) ? 'ok' : ''}"${opened(i) ? '' : ' disabled'}>${opened(i) ? s.name : 'まだ行けません'}<span>${save.best[s.id] ? `いちばんは${save.best[s.id]}人` : ''}</span></button>`).join('')}</div><p class="runs">見た事件 <b>${save.met.length}</b> / ${TROUBLES}</p><button class="btn main" id="shut">とじる</button>`);
  for (const b of document.querySelectorAll('.sites button')) b.addEventListener('click', () => { shut(); visit(Number(b.dataset.i)); });
});
document.querySelector('.home').addEventListener('click', title);
$('fast').addEventListener('click', () => { fast = !fast; $('fast').setAttribute('aria-pressed', String(fast)); });
document.querySelector('.sound').addEventListener('click', () => { sound.on = !sound.on; save.mute = !sound.on; keep(); if (day?.waiting) document.querySelector('.sound').setAttribute('aria-pressed', String(sound.on)); else buttons(); wasHud = ''; for (const b of document.querySelectorAll('.post')) b.dataset.k = ''; });
canvas.addEventListener('pointerdown', (e) => {
  if (!mine || !day || day.over) return;
  const r = canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
  const s = [...stage.spots].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
  send(s.id);
});
addEventListener('keydown', (e) => {
  if (!$('sheet').hidden) { if (e.key === 'Escape') shut(); return; }
  if (e.key === 'Escape' && app.dataset.screen !== 'title') return title();
  if (e.repeat) return;
  if (app.dataset.screen === 'field' && mine && /^[1-3]$/.test(e.key)) {
    if (day.waiting) document.querySelector(`.trouble [data-a="${e.key - 1}"]`)?.click();
    else if (stage.spots[e.key - 1]) send(stage.spots[e.key - 1].id);
  }
  if (e.key === 'f' && app.dataset.screen === 'field') $('fast').click();
  if (e.key === 'm') document.querySelector('.sound').click();
});
addEventListener('visibilitychange', () => { last = performance.now(); });
title();
