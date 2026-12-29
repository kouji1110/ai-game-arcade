import { doraOf, nameOf, spread } from './tiles.js';
import { choose, danger, discard, moves, seen, takeTsumo, top, tsumo } from './table.js';
import { STAGES, broadcast, forTop, keyOf, kind, options } from './stages.js';
import { SECOND, call, isSecond } from './second.js';
import { answer, near, proKey, ranking, run, temper, verdict, worthOf } from './sums.js';
import { THOUSAND } from './thousand.js';
import { face } from './face.js';
import { play, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'ore-nara-mahjong';
const app = $('app');
const Hand = window.FirstHand;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SEAT = ['自分', '右の人', '向かいの人', '左の人'];
const pts = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-US')}`;

/* ---- 記録 ---- */
const KEY = `${SLUG}:save`;
const save = (() => {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* はじめから */ }
  const did = {};
  for (const s of STAGES) { const l = d.did?.[s.id]; did[s.id] = Array.isArray(l) ? l.filter((k) => typeof k === 'string' && THOUSAND[s.id].all[k]).slice(0, 40) : []; }
  // 二日め: 局ごとに、さいごにした返事 [自分の一打, 言うとおりにしたか]
  const two = {};
  for (const s of SECOND) { const a = d.two?.[s.id]; if (Array.isArray(a) && typeof a[0] === 'string' && THOUSAND[s.id].all[a[0]]) two[s.id] = [a[0], a[1] === true]; }
  return { did, two, mute: d.mute === true };
})();
const bestOf = (s) => save.did[s.id].map((k) => verdict(s, k, false)).sort((a, b) => Number(b.win) - Number(a.win) || b.me - a.me)[0];
const right = () => STAGES.filter((s) => bestOf(s)?.win).length;
const tried = () => STAGES.filter((s) => save.did[s.id].length).length;
/** 二日めは、3局 文句を言ったら呼ばれる */
const invited = () => tried() >= 3 || Object.keys(save.two).length > 0;
const answerOf = (s) => save.two[s.id] && answer(s, ...save.two[s.id]);
const nextCall = () => SECOND.findIndex((s) => !save.two[s.id]);
const opened = (i) => i === 0 || save.did[STAGES[i - 1].id].length > 0 || save.did[STAGES[i].id].length > 0;
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    if (STAGES.some((s) => save.did[s.id].length)) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `${right() ? `${STAGES.length}局のうち${right()}局で正しかった` : 'まだ口だけ'}${nextCall() < 0 ? `・電話${SECOND.length}本のうち${SECOND.filter((s) => answerOf(s).win).length}本に正しく返事` : ''}`, updatedAt: Date.now() }));
  } catch { /* 記録なしで遊べる */ }
}
sound.on = !save.mute;

/* ---- いま ---- */
let n = 0, stage = STAGES[0], s = null, mode = 'tv', turnId = 0, picked = null, mine = null, won = null, hear = false, timer = 0;
/** 画面を移ったら、前の画面の「待って次」は、ぜんぶ取り消し */
const fresh = () => { clearTimeout(timer); delete app.dataset.call; Hand.hide(); return ++turnId; };
const pause = (ms, id) => new Promise((ok) => { timer = setTimeout(() => { if (id === turnId) ok(); }, calm ? Math.min(ms, 120) : ms); });
function screen(name) { app.dataset.screen = name; }
function part(k) { app.dataset.part = String(k); }
function setMode(m) { mode = m; app.dataset.mode = m; }

/* ---- 卓 ---- */
const tile = (t, cls = '') => `<i class="t ${cls}">${face(t)}</i>`;
function mat(hot) {
  const wind = (o) => '東南西北'[(o - s.dealer + 4) % 4];
  const river = (o) => `<div class="side s${o}"><div class="river">${s.rivers[o].map((d, i) => tile(d.t, `${d.riichi ? 'turn' : ''}${hot && hot[0] === o && i === s.rivers[o].length - 1 ? ' hot' : ''}${i === s.rivers[o].length - 1 && s.last === o ? ' new' : ''}`)).join('')}</div><div class="seat${s.riichi[o] >= 0 ? ' stick' : ''}${s.turn === o && !s.end ? ' now' : ''}"><b>${wind(o)}</b>${stage.points ? `<small>${s.points[o].toLocaleString('en-US')}</small>` : ''}</div></div>`;
  $('mat').innerHTML = [2, 1, 3, 0].map(river).join('') + `<div class="mid"><span>ドラ</span>${tile(doraOf(s.ind))}<small>山 ${s.wall.length}</small></div>`;
  $('mat').setAttribute('aria-label', `卓。ドラは${nameOf(doraOf(s.ind))}。${[1, 2, 3].filter((o) => s.riichi[o] >= 0).map((o) => `${SEAT[o]}がリーチ。`).join('')}${SEAT[s.last ?? 3]}が切ったのは${s.last === undefined ? '' : nameOf(s.rivers[s.last].at(-1)?.t ?? 0)}`);
}
/** 手牌。引いた牌は、右はしに離して置く */
function hand(canTap, marks = canTap) {
  const list = spread(s.hands[0]), drawn = s.turn === 0 && !s.end && list.length === 14 ? s.drawn : null;
  if (drawn !== null) { list.splice(list.indexOf(drawn), 1); list.push(drawn); }
  const foe = s.riichi.some((r, o) => o && r >= 0), vis = foe && marks ? seen(s, 0) : null;
  $('tiles').innerHTML = list.map((t, i) => { const ok = foe && marks && danger(s, 0, t, vis) === 0; return `<button class="p${drawn !== null && i === list.length - 1 ? ' drawn' : ''}${ok ? ' ok' : ''}" data-t="${t}" data-i="${i}"${canTap ? '' : ' disabled'} aria-label="${nameOf(t)}${ok ? '（通っている）' : ''}">${face(t)}</button>`; }).join('');
  if (canTap) for (const b of $('tiles').children) b.addEventListener('click', () => tap(Number(b.dataset.t), Number(b.dataset.i)));
}
function draw(hot, canTap = false) { mat(hot); hand(canTap); }
/** 文の中に置く、小さい牌 */
const small = (t) => `<i class="t in">${face(t)}</i>`;
const say = (html) => { $('msg').innerHTML = `<span>${html}</span>`; };
function buttons(list) {
  $('hands').innerHTML = list.map((b) => `<button class="btn ${b.cls ?? ''}" id="${b.id}">${b.text}</button>`).join('');
  for (const b of list) $(b.id).addEventListener('click', b.on);
}
const oreButton = { id: 'ore', cls: 'main big', text: '俺ならこうする！', on: () => { play.shout(); swap(); } };

/* ---- テレビで見る ---- */
function watch(i) {
  const id = fresh();
  n = i; stage = STAGES[i]; mine = null; won = null; picked = null;
  s = broadcast(stage, THOUSAND[stage.id].day);
  part(1); setMode('tv'); screen('room');
  $('where').textContent = `${i + 1}局目　${stage.name}`;
  $('show').hidden = true;
  draw();
  say(stage.said[0]);
  buttons([{ id: 'on', cls: 'main', text: 'プロの一打を見る', on: async () => {
    if (id !== turnId) return;
    buttons([]);
    const t = kind(stage.pro.t);
    say(stage.said[1]);
    const b = [...$('tiles').children].findLast((x) => Number(x.dataset.t) === t);
    b?.classList.add('up');
    await pause(900, id);
    hit({ t, riichi: stage.pro.riichi });
    buttons([oreButton]);
    await pause(2200, id);
    if (!s.end) { await pause(1500, id); say(`プロが切ったのは、${small(kind(stage.pro.t))}<b>${nameOf(kind(stage.pro.t))}</b>でした。`); }
    await rest(id, 330);
    await over(id);
  } }]);
  $('on').focus({ preventScroll: true });
}
/** 牌を切って、描きなおす */
function hit(o) {
  s.last = s.turn;
  const who = s.turn;
  discard(s, o);
  o.riichi ? play.riichi() : play.put();
  draw(s.end?.how === 'ron' ? [who] : null);
  if (o.riichi) shout(who, 'リーチ');
}
function shout(who, text) {
  const e = document.createElement('div');
  e.className = `call c${who}`; e.textContent = text;
  $('mat').append(e);
}
/** 4人とも、コンピューターが終わりまで打つ */
async function rest(id, ms, deep = { deep: true, mode: 'wait' }) {
  while (!s.end) {
    const v = tsumo(s);
    if (v && !(s.turn === 0 && s.pass?.(s, { how: 'tsumo', who: 0, t: s.drawn, v }))) { takeTsumo(s); draw(); break; }
    if (s.turn === 0) draw();
    await pause(ms, id);
    hit(choose(s, s.turn, s.turn === 0 ? deep : {}));
  }
}
/** 局の終わりを見せる */
async function over(id) {
  const e = s.end, gain = moves(s)[0];
  if (e.how !== 'draw') { shout(e.who, e.how === 'ron' ? 'ロン' : 'ツモ'); (e.who === 0 ? play.win : play.lose)(); }
  await pause(1100, id);
  const score = stage.points ? (top(s) ? '優勝' : '優勝できず') : `${pts(gain)}点`;
  // 上がった人は、ほかの人がリーチで出した1000点ももらう
  const sticks = e.how === 'draw' ? 0 : Math.max(0, moves(s)[e.who] - e.v.total) / 1000;
  let html;
  if (e.how === 'draw') html = `<h2>だれも上がらず、おしまい<b>${score}</b></h2><p class="yaku">あと1枚の形だった人が点をもらいます。</p>`;
  else {
    const h = [...s.hands[e.who]];
    h[e.t]--;
    if (e.how === 'ron') h[e.t]++;
    html = `<h2>${e.who === 0 ? (mode === 'tv' ? 'プロ' : '俺') : SEAT[e.who]}の上がり<b>${score}</b></h2><div class="line">${spread(h).map((t) => tile(t)).join('')}${tile(e.t, 'last')}</div><p class="yaku">${e.v.yaku.map(([y, k]) => (y === '裏ドラ' ? `${y}${k}（${nameOf(doraOf(s.ura))}）` : y === 'ドラ' ? `${y}${k}` : y)).join('・')}　<b>${e.v.total.toLocaleString('en-US')}点</b>${sticks ? `と、リーチの人が出した${(sticks * 1000).toLocaleString('en-US')}点` : ''}${e.from === 0 ? `（${mode === 'tv' ? 'プロ' : '俺'}が切った${nameOf(e.t)}で）` : ''}</p>`;
  }
  $('show').innerHTML = html;
  $('show').hidden = false;
  if (mode === 'tv') {
    say(`${stage.ended}<br><q>${stage.grumble}</q>`);
    buttons([{ id: 'again', text: 'もう一度見る', on: () => watch(n) }, oreButton]);
    if (n === 0 && !save.did[stage.id].length && innerHeight > 700) setTimeout(() => id === turnId && Hand.show({ at: () => $('ore'), text: '言ってやる' }), 900);
  } else if (isSecond(stage)) {
    won = stage.points ? Number(top(s)) : gain;
    play.riichi();
    say(`${stage.points ? (won ? '優勝しました。' : '優勝をのがしました。') : won > 0 ? '点がふえました。' : won < 0 ? '点がへりました。' : '点は動きませんでした。'}<br><b>テレビ局の電話が鳴っています。</b>`);
    buttons([{ id: 'phone', cls: 'main', text: '電話に出る', on: phone }]);
    $('phone').focus({ preventScroll: true });
  } else {
    won = stage.points ? Number(top(s)) : gain;
    const them = proDay(), better = won > them;
    say(stage.points ? (won ? 'この1局では<b>俺が優勝。</b>' : 'この1局では俺も優勝できませんでした。') : `この1局は<b>俺 ${pts(won)}点、プロ ${pts(them)}点。</b>${better ? '勝った！' : won === them ? '同じ。' : 'あれ？'}`);
    buttons([{ id: 'thousand', cls: 'main', text: 'でも、それは運かも。1000回やる', on: race }]);
  }
}
/** 中継の日の、プロの結果 */
function proDay() {
  const keepS = s, t = broadcast(stage, THOUSAND[stage.id].day);
  s = t;
  discard(t, { t: kind(stage.pro.t), riichi: stage.pro.riichi });
  while (!t.end) { const v = tsumo(t); if (v && !(t.turn === 0 && t.pass?.(t, { how: 'tsumo', who: 0, t: t.drawn, v }))) takeTsumo(t); else discard(t, choose(t, t.turn, t.turn === 0 ? { deep: true, mode: 'wait' } : {})); }
  s = keepS;
  return stage.points ? Number(top(t)) : moves(t)[0];
}

/* ---- 二日め: 自分がテレビに出る ---- */
const SUIT = () => { part(2); setMode('me'); screen('room'); $('show').hidden = true; $('where').textContent = `二日め・${n + 1}　${stage.name}`; };
function take(i) {
  fresh();
  n = i; stage = SECOND[i]; mine = null; won = null; picked = null;
  s = broadcast(stage, THOUSAND[stage.id].day);
  SUIT();
  ask(`${stage.said}${s.riichi.some((r, o) => o && r >= 0) ? '<br><span class="legend"><i>通</i>はリーチの人にぜったい当たらない牌</span>' : ''}`);
}
const nameKey = (k) => `${nameOf(parseInt(k, 10))}${k.endsWith('r') ? 'でリーチ' : ''}`;
/** 電話の人の文句。卓を、切る前にもどして見せる */
function phone() {
  const id = fresh(), c = call(stage, mine), at = (k) => [...$('tiles').children].findLast((b) => Number(b.dataset.t) === parseInt(k, 10));
  s = broadcast(stage, THOUSAND[stage.id].day);
  SUIT();
  app.dataset.call = '1';
  mat(); hand(false, true);
  const a = at(mine), b = at(c.key);
  a?.classList.add('up', 'mine'); b?.classList.add('up', 'theirs');
  say(`<b class="who">${stage.caller.who}</b><span class="voice">「${c.why}」</span>`);
  const quiet = parseInt(mine, 10) === parseInt(c.key, 10);
  const reply = (yes) => () => { if (id !== turnId) return; hear = yes; save.two[stage.id] = [mine, yes]; keep(); race(); };
  buttons([
    { id: 'no', text: `<small>いや、これでいい</small>${quiet && !mine.endsWith('r') ? 'だまって' : ''}${nameKey(mine)}`, on: reply(false) },
    { id: 'yes', text: `<small>……たしかに</small>${quiet && !c.key.endsWith('r') ? 'だまって' : ''}${nameKey(c.key)}`, on: reply(true) },
  ]);
  play.shout();
}
function invite() {
  sheet('<h2 id="cardTitle">テレビ局から電話が来た</h2><p class="lead">「そんなに言うなら、出てください」</p><p class="lead">二日めは、あなたがテレビのプロ。こんどは<b>あなたの一打に、家で見ている人が文句を言ってきます。</b></p><p class="lead">言うとおりにするか、しないか。どちらが正しいかは、1000回で決まります。電話は' + SECOND.length + '本。</p><button class="btn main" id="studio">スタジオへ行く</button><button class="btn" id="shut">あとで</button>');
  $('studio').addEventListener('click', () => { shut(); const k = nextCall(); take(k < 0 ? 0 : k); });
}
function ending() {
  const list = SECOND.map(answerOf);
  if (list.some((v) => !v)) return title();
  const t = temper(list);
  title();
  sheet(`<h2 id="cardTitle">${t.name}</h2><p class="lead">電話${SECOND.length}本のうち、正しい返事は<b>${t.good}本</b>。言うとおりにしたのは${t.heard}本。</p>${calls()}<button class="btn main" id="shut">とじる</button>`);
  for (const b of document.querySelectorAll('.sites button')) b.addEventListener('click', () => { shut(); take(Number(b.dataset.i)); });
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `俺ならこうする 麻雀プロ編・二日め\n${t.name}\n電話${SECOND.length}本のうち、正しい返事は${t.good}本` }, location.origin); } catch { /* 1人で遊べる */ }
}
const calls = () => `<div class="sites">${SECOND.map((x, i) => { const v = answerOf(x), ok = v || i === 0 || save.two[SECOND[i - 1].id]; return `<button data-i="${i}" class="${v?.win ? 'ok' : ''}"${ok ? '' : ' disabled'}>${ok ? `${i + 1}　${x.name}` : 'まだ見られません'}<span>${v ? v.head : ''}</span></button>`; }).join('')}</div>`;

/* ---- 席をかわる ---- */
function swap() {
  fresh();
  s = broadcast(stage, THOUSAND[stage.id].day);
  mine = null; picked = null;
  part(1); setMode('me'); screen('room');
  $('show').hidden = true;
  $('where').textContent = `${n + 1}局目　${stage.name}`;
  const pro = kind(stage.pro.t), safe = [1, 2, 3].some((o) => s.riichi[o] >= 0) ? '<br><span class="legend"><i>通</i>はリーチの人にぜったい当たらない牌</span>' : '';
  ask(`${save.did[stage.id].length || n ? '' : '<q>じゃあ、あんたが打ちなさいよ。</q><br>'}プロは${small(pro)}<b>${nameOf(pro)}</b>を切って${stage.pro.riichi ? 'リーチ' : 'いました'}。俺なら？${safe}`);
}
/** 自分の番 */
function ask(text) {
  picked = null;
  draw(null, true);
  say(text);
  const v = tsumo(s), list = [];
  if (v) list.push({ id: 'win', cls: 'main', text: `上がる（${v.total.toLocaleString('en-US')}点）`, on: () => win() });
  if (mine) list.push({ id: 'auto', text: 'あとはまかせる', on: auto });
  else if (!v) list.push({ id: 'none', cls: 'idle', text: '切る牌をえらぶ', on: () => {} });
  buttons(list);
  if ($('none')) $('none').disabled = true;
  if (!mine && !v && n === 0 && !isSecond(stage) && !save.did[stage.id].length) { const id = turnId; setTimeout(() => id === turnId && !picked && Hand.show({ at: () => $('tiles').children[5], text: 'どれでも押せる' }), 1200); }
}
function tap(t, i) {
  Hand.hide();
  if (s.turn !== 0 || s.end) return;
  if (picked && picked.i === i && !picked.ready) return cut(false);
  const o = options(s).find((x) => x.t === t && !x.riichi), can = options(s).some((x) => x.t === t && x.riichi);
  picked = { t, i, ready: can };
  play.pick();
  for (const b of $('tiles').children) { b.classList.toggle('up', Number(b.dataset.i) === i); b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i)); }
  say(about(o));
  const v = tsumo(s), same = (r) => !mine && stage.pro && t === kind(stage.pro.t) && r === stage.pro.riichi;
  const list = [];
  if (v) list.push({ id: 'win', text: '上がる', on: () => win() });
  if (can) list.push({ id: 'cut', text: same(false) ? '俺でもそうする' : 'だまって切る', on: () => cut(false) }, { id: 'reach', cls: 'main', text: same(true) ? '俺でもリーチ' : '切って、リーチ', on: () => cut(true) });
  else list.push({ id: 'cut', cls: 'main', text: same(false) ? '俺でもそうする' : mine || isSecond(stage) ? `${nameOf(t)}を切る` : `俺なら、${nameOf(t)}を切る`, on: () => cut(false) });
  buttons(list);
}
/** 切ったらどうなるか、麻雀を知らない人にも分かる言葉で */
function about(o) {
  const more = `引くと近づく牌は${o.waits.length}種類・${o.live}枚`;
  const far = o.n === 0 ? `<b>あと1枚で上がり。</b>待つのは${o.waits.map(nameOf).join('・')}${o.live ? `（のこり${o.live}枚まで）` : '。<b>でも、もう1枚ものこっていない</b>'}${o.live && o.waits.some((t) => t === o.t || s.rivers[0].some((d) => d.t === t)) ? '。自分で切る牌も当たり牌なので、<b>自分で引いたときだけ</b>上がれる' : ''}` : o.n === 1 ? `<b>上がりまであと2枚。</b>${more}` : `<b>上がりまであと${o.n + 1}枚。</b>${o.n > 2 ? 'かなり遠い' : more}`;
  const foes = [1, 2, 3].filter((k) => s.riichi[k] >= 0);
  if (!foes.length) return `${small(o.t)}${nameOf(o.t)}を切ると、${far}。`;
  const p = danger(s, 0, o.t);
  return `${small(o.t)}${nameOf(o.t)}を切ると、${far}。<br>リーチの人には、${p === 0 ? '<b>ぜったいに当たらない。</b>' : p < 4 ? 'まず当たらない。' : p < 10 ? `当たるかも（${Math.round(p)}%くらい）。` : `<b>あぶない（${Math.round(p)}%くらい）。</b>`}`;
}
async function cut(riichi) {
  if (!picked) return;
  const id = fresh(), o = { t: picked.t, riichi };
  mine ??= keyOf(o);
  picked = null;
  buttons([]);
  hit(o);
  if (isSecond(stage)) {
    // 二日めにえらぶのは、はじめの一打だけ。あとは1000回と同じ打ち方で、すぐ終わりまで
    say('さて、どうなるでしょう。');
    await rest(id, 110, { deep: true, mode: riichi ? '' : mine && options(broadcast(stage, THOUSAND[stage.id].day)).some((x) => keyOf(x) === mine && x.n === 0) ? 'dama' : 'wait' });
    return over(id);
  }
  say(riichi ? 'リーチしたら、もう手は変えられません。' : '');
  await around(id);
}
/** ほかの3人が打って、また自分の番 */
async function around(id) {
  while (!s.end && s.turn !== 0) {
    await pause(300, id);
    if (tsumo(s)) { takeTsumo(s); break; }
    hit(choose(s, s.turn));
  }
  if (s.end) return over(id);
  if (s.riichi[0] >= 0) {
    draw();
    const v = tsumo(s);
    if (v) { say(`<b>${nameOf(s.drawn)}が来た！</b>`); buttons([{ id: 'win', cls: 'main', text: 'ツモ！　上がる', on: () => win() }]); return; }
    await pause(420, id);
    hit({ t: s.drawn, riichi: false });
    return around(id);
  }
  ask(tsumo(s) ? `<b>${nameOf(s.drawn)}が来た。上がれます。</b>` : `${nameOf(s.drawn)}を引きました。何を切る？`);
}
function win() {
  const id = fresh();
  mine ??= keyOf({ win: true });
  buttons([]);
  takeTsumo(s);
  draw();
  over(id);
}
async function auto() {
  const id = fresh();
  buttons([]);
  say('あとはコンピューターが打ちます。');
  await rest(id, 170);
  await over(id);
}

/* ---- 1000回 ---- */
function race() {
  const id = fresh(), two = isSecond(stage), v = two ? answer(stage, mine, hear) : verdict(stage, mine, won > proDay()), a = run(stage, mine), b = run(stage, v.rival);
  if (!two && !save.did[stage.id].includes(mine)) save.did[stage.id].push(mine);
  keep();
  setMode('me'); screen('race');
  const say1 = (k) => (k === 'win' ? '上がる' : `${nameOf(parseInt(k, 10))}${k.endsWith('r') ? 'でリーチ' : ''}`);
  const them = two ? '電話の人' : v.same ? 'ほかの一打' : 'プロ', unit = forTop(stage) ? '回' : '点';
  $('race').innerHTML = `<h2 id="head">${two ? 'どっちが正しいか、1000回' : 'その一打を、1000回'}</h2>
    <div class="versus"><div class="me"><span>${v.same ? '俺とプロ' : '俺'}　${say1(mine)}</span><b id="na">0</b></div><div class="pro"><span>${them}　${v.same && !v.win ? '？' : say1(v.rival)}</span><b id="nb">0</b></div></div>
    <div id="graph"><canvas id="c" role="img" aria-label="1000回分の${forTop(stage) ? '優勝の数' : '点の合計'}の線"></canvas><span id="count">0回</span></div>
    <div id="after"></div>`;
  const A = [0], B = [0];
  a.forEach((x, i) => { A.push(A[i] + x); B.push(B[i] + b[i]); });
  const c = $('c').getContext('2d'), all = [...A, ...B], hi = Math.max(...all), lo = Math.min(...all);
  const paint = (k) => {
    const r = Math.min(2, devicePixelRatio || 1), box = $('graph').getBoundingClientRect(), [w, h] = [Math.round(box.width * r), Math.round(box.height * r)];
    if ($('c').width !== w || $('c').height !== h) { $('c').width = w; $('c').height = h; }
    c.clearRect(0, 0, w, h);
    // はじめは寄って見る。回が進むと、引いていく
    const far = Math.max(40, k), top1 = k >= 1000 ? hi : Math.max(1, ...A.slice(0, k + 1), ...B.slice(0, k + 1)), low = k >= 1000 ? lo : Math.min(0, ...A.slice(0, k + 1), ...B.slice(0, k + 1));
    const X = (i) => 10 * r + (i / far) * (w - 20 * r), Y = (y) => h - 14 * r - ((y - low) / (top1 - low || 1)) * (h - 74 * r);
    c.strokeStyle = 'rgba(255,248,230,.35)'; c.lineWidth = r; c.setLineDash([4 * r, 5 * r]); c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(w, Y(0)); c.stroke(); c.setLineDash([]);
    for (const [L, col, wide] of [[B, '#9fd0c0', 3], [A, '#ffb52e', 5]]) {
      c.strokeStyle = col; c.lineWidth = wide * r; c.lineJoin = 'round'; c.beginPath();
      const step = Math.max(1, Math.floor(k / 500));
      for (let i = 0; i < k; i += step) c.lineTo(X(i), Y(L[i]));
      c.lineTo(X(k), Y(L[k])); c.stroke();
      c.fillStyle = col; c.beginPath(); c.arc(X(k), Y(L[k]), wide * 1.5 * r, 0, 7); c.fill();
    }
    $('na').textContent = forTop(stage) ? `${A[k]}回` : pts(A[k]); $('nb').textContent = forTop(stage) ? `${B[k]}回` : pts(B[k]); $('count').textContent = `${k}回`;
  };
  let ended = false;
  const end = () => { if (id !== turnId || ended) return; ended = true; paint(1000); result(v, unit, say1); };
  if (calm) return end();
  const from = performance.now();
  let tick = 0;
  const step = (now) => {
    if (id !== turnId || ended) return;
    const u = Math.min(1, (now - from) / 5200), k = Math.round(1000 * u ** 2.4);
    paint(k);
    if (k - tick > 12 + k / 12) { tick = k; play.tick(u); }
    if (u < 1) requestAnimationFrame(step); else end();
  };
  requestAnimationFrame(step);
  $('graph').addEventListener('click', () => { if (id === turnId && !$('after').children.length) end(); }, { once: true });
}
function result(v, unit, say1) {
  if ($('after').children.length) return;
  const two = isSecond(stage), seenAll = two || v.win || save.did[stage.id].length >= 3, more = n + 1 < (two ? SECOND : STAGES).length, per = (x) => (forTop(stage) ? `${x}回 優勝` : `1局 ${pts(Math.round(x / 10) * 10)}点`);
  const pro = v.same ? worthOf(stage, v.rival) : v.them;
  const one = !two && won > proDay(), luck = two ? `<p class="luck">${v.hear ? '言うとおりにした' : '言うことを聞かなかった'}。${v.even ? 'でも、差はほとんどないので、どちらの返事でも正解。' : v.top ? `俺の一打は、${v.of}とおりの中でいちばん得。` : v.them > v.me ? '得だったのは、電話の人の一打。' : '電話の人よりは、俺の一打のほうが得。'}</p>` : !v.same && one && v.me < v.them - near(stage) ? '<p class="luck">さっきの1局は俺の勝ち。1000回やると、プロの勝ち。</p>' : !v.same && !one && v.win ? '<p class="luck">さっきの1局では分からなかったけれど、1000回やると、俺の勝ち。</p>' : '';
  $('head').textContent = v.head;
  $('na').textContent = per(v.me); $('nb').textContent = per(pro);
  $('race').querySelector(v.me >= pro ? '.me' : '.pro').classList.add('won');
  const list = ranking(stage), span = list[0].mean - list.at(-1).mean || 1;
  $('after').innerHTML = `${luck}
    ${seenAll ? `<p class="memo"><b>${two ? 'テレビの解説' : 'プロのメモ'}</b>${stage.why}</p>` : `<p class="luck">${v.of}とおりの中で${v.place}番目に得。${v.top ? '' : `<br><b>ヒント</b>　${stage.hint}`}</p>`}
    ${seenAll ? `<details><summary>${v.of}とおり、ぜんぶの1000回</summary><ol>${list.map((o) => `<li class="${o.key === mine ? 'is-me' : ''}">${o.win ? '<i class="t none"></i>' : tile(o.t)}<span>${say1(o.key)}${two ? (o.key === v.rival ? '（電話）' : '') : o.key === proKey(stage) ? '（プロ）' : ''}</span><em style="--w:${Math.round(((o.mean - list.at(-1).mean) / span) * 100)}%"></em><b>${forTop(stage) ? `${o.mean}回` : pts(o.mean)}</b></li>`).join('')}</ol></details>` : ''}
    <div class="row"><button class="btn${v.win || two ? '' : ' main'}" id="again">${two ? 'もう一度' : v.win ? '別の牌でも' : '俺なら、次はこうする'}</button>${more ? `<button class="btn${v.win || two ? ' main' : ''}" id="next">${two ? '次の電話へ' : '次の局へ'}</button>` : two ? '<button class="btn main" id="home">おしまい</button>' : `<button class="btn${v.win ? ' main' : ''}" id="home">テレビ局から電話が来た</button>`}</div>`;
  (v.win ? play.win : play.lose)();
  $('again').addEventListener('click', () => { if (two) return take(n); play.shout(); swap(); });
  $('next')?.addEventListener('click', () => (two ? take : watch)(n + 1));
  $('home')?.addEventListener('click', () => { if (two) return ending(); title(); invite(); });
  $(two || v.win ? (more ? 'next' : 'home') : 'again').focus({ preventScroll: true });
  tell(v, say1, per, pro, unit);
}
function tell(v, say1, per, pro) {
  const two = isSecond(stage), text = two ? `俺ならこうする 麻雀プロ編・二日め「${stage.name}」\n${stage.caller.who}から電話。${v.hear ? '言うとおりにした' : 'ことわった'}\n1000回で、俺 ${per(v.me)}、電話の人 ${per(pro)}\n${v.head}` : `俺ならこうする 麻雀プロ編「${stage.name}」\n${v.same ? '俺でもそうする' : `俺なら、${say1(mine)}`}\n1000回で、${v.same ? '俺とプロ' : '俺'} ${per(v.me)}、${v.same ? 'ほかの一打' : 'プロ'} ${per(pro)}\n${v.head}`;
  let image;
  try { image = photo(v, per, pro); } catch { /* 文だけ送る */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text.slice(0, 200), ...(image && { image }) }, location.origin); } catch { /* 1人で遊べる */ }
}
/** その回だけの写真: 言いきった見出しと、1000回の2本の線 */
function photo(v, per, pro) {
  const k = document.createElement('canvas'); k.width = 1280; k.height = 800;
  const g = k.getContext('2d'), F = (x) => `800 ${x}px Hai, serif`;
  g.fillStyle = '#0d6b57'; g.fillRect(0, 0, 1280, 800);
  g.drawImage($('c'), 60, 230, 1160, 380);
  g.fillStyle = '#fff8e6'; g.font = F(Math.min(76, 1130 / v.head.length)); g.fillText(v.head, 66, 150);
  g.font = F(44); g.fillStyle = '#ffb52e'; g.fillText(`${v.same ? '俺とプロ' : '俺'}　${per(v.me)}`, 66, 690); g.fillStyle = '#9fd0c0'; g.fillText(`${isSecond(stage) ? '電話の人' : v.same ? 'ほかの一打' : 'プロ'}　${per(pro)}`, 66, 756);
  return k.toDataURL('image/jpeg', 0.86);
}

/* ---- はじめの画面 ---- */
function title() {
  fresh();
  screen('title');
  const i = STAGES.findIndex((x, k) => opened(k) && !save.did[x.id].length), j = i >= 0 ? i : STAGES.findIndex((x) => !bestOf(x)?.win);
  const k = nextCall();
  if (i < 0 && k >= 0) { $('goName').textContent = 'スタジオへ行く'; $('goNote').textContent = `二日め・${k + 1}　${SECOND[k].name}`; $('go').onclick = () => (k ? take(k) : invite()); return; }
  $('goName').textContent = i < 0 ? 'もう一度見る' : 'テレビを見る';
  $('goNote').textContent = `${(j < 0 ? 0 : j) + 1}局目　${STAGES[j < 0 ? 0 : j].name}`;
  $('go').onclick = () => watch(j < 0 ? 0 : j);
}
let back = null;
function sheet(html) { back = document.activeElement; $('card').innerHTML = html; $('sheet').hidden = false; $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); $('shut').addEventListener('click', shut); }
function shut() { $('sheet').hidden = true; back?.focus?.({ preventScroll: true }); }
$('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) shut(); });
$('goHow').addEventListener('click', () => sheet('<h2 id="cardTitle">遊び方</h2><ol><li>テレビで麻雀のプロの一打を見ます。だいたいひどい目にあいます。</li><li><b>「俺ならこうする！」</b>と言うと、席をかわれます。山も、ほかの3人の手も、プロのときと同じ。</li><li>牌を押すと、切ったらどうなるかが出ます。麻雀を知らなくても、それを読めばえらべます。</li></ol><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul><li>1局だけでは運かもしれません。同じ一打を1000回ためして、プロとくらべます。プロが正しいことも、まちがっていることもあります。</li><li>3局 文句を言うと、テレビに呼ばれます。二日めは、文句を言われる側です。</li></ul><p class="fine">打つのは4人ともコンピューター。東場で、鳴き（ポン・チー・カン）と赤い牌はなし。まん中に出ているのは、ドラの表示牌ではなく、ドラそのものです。</p></details><button class="btn main" id="shut">とじる</button>'));
function listing() {
  sheet(`<h2 id="cardTitle">${tried() === STAGES.length ? `${STAGES.length}局のうち、${right()}局で正しかった` : '局の一覧'}</h2><div class="sites">${STAGES.map((x, i) => { const v = bestOf(x); return `<button data-i="${i}" class="${v?.win ? 'ok' : ''}"${opened(i) ? '' : ' disabled'}>${opened(i) ? `${i + 1}　${x.name}` : 'まだ見られません'}<span>${v ? (v.win ? (v.same ? '俺でもそうする' : '俺が正しい') : v.even ? '同じ' : '口だけ') : ''}</span></button>`; }).join('')}</div>${invited() ? '<button class="btn" id="two">二日めへ（こんどは自分がプロ）</button>' : '<p class="fine">3局 文句を言うと、二日めが始まります。</p>'}<button class="btn main" id="shut">とじる</button>`);
  for (const b of document.querySelectorAll('.sites button')) b.addEventListener('click', () => { shut(); watch(Number(b.dataset.i)); });
  $('two')?.addEventListener('click', () => { if (!Object.keys(save.two).length) return invite(); if (nextCall() < 0) return ending(); sheet(`<h2 id="cardTitle">二日め</h2>${calls()}<button class="btn main" id="shut">とじる</button>`); for (const b of document.querySelectorAll('.sites button')) b.addEventListener('click', () => { shut(); take(Number(b.dataset.i)); }); });
}
$('goList').addEventListener('click', listing);
document.querySelector('.home').addEventListener('click', title);
const showSound = () => document.querySelector('.sound').setAttribute('aria-pressed', String(sound.on));
document.querySelector('.sound').addEventListener('click', () => { sound.on = !sound.on; save.mute = !sound.on; keep(); showSound(); });
addEventListener('keydown', (e) => {
  if (!$('sheet').hidden) { if (e.key === 'Escape') shut(); return; }
  if (e.key === 'Escape' && app.dataset.screen !== 'title') return title();
  if (e.repeat) return;
  if (e.key === 'm') document.querySelector('.sound').click();
  if (app.dataset.screen !== 'room' || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  const l = [...$('tiles').children].filter((b) => !b.disabled);
  if (!l.length) return;
  e.preventDefault();
  const at = l.indexOf(document.activeElement);
  l[at < 0 ? 0 : (at + (e.key === 'ArrowLeft' ? l.length - 1 : 1)) % l.length].focus();
});
showSound();
title();
