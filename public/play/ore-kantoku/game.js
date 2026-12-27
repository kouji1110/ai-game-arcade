import { LENGTH, PH, PW, STEP, TIMES, many, open, shout, tick } from './logic.js';
import { ALL, BENCH, GAMES, USUAL, good, lineup, mirror, setup, who } from './teams.js';
import { THEIRS } from './theirs.js';
import { MARK, ball, fit, font, key, marks, pitch } from './draw.js';
import { play, sound } from './sound.js';
import { ODD, TIP, foeLine } from './aite.js';
import { HASH, TOMO, even, fromHash, headline, inside, toHash, tomoLine } from './tomo.js';
import { BROKEN, INVITE, TAKE, words } from './tomo-bun.js';
import { CLEAR, record, recordHtml } from './kiroku.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'ore-kantoku', app = $('app'), canvas = $('c'), c = canvas.getContext('2d');

/* ---- 記録 ---- */
const KEY = `${SLUG}:save`;
const okBoard = (b) => b && typeof b === 'object' && Object.keys(b).length >= 10 && Object.keys(b).length <= 11 && '湯' in b && Object.entries(b).every(([k, v]) => who(k) && Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && n >= 0 && n <= 100));
const save = (() => {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* はじめから */ }
  const by = (k, f) => Object.fromEntries(GAMES.map((g) => [g.id, f(d[k]?.[g.id])]));
  const num = (v) => (Number.isInteger(v) && v > 0 && v < 1e6 ? v : 0);
  return { best: by('best', num), tries: by('tries', num), ok: by('ok', (v) => v === true), board: { ...by('board', (v) => (okBoard(v) ? v : null)), tomo: okBoard(d.board?.tomo) ? d.board.tomo : null }, rival: okBoard(d.rival) ? d.rival : null, mute: d.mute === true };
})();
const won = () => GAMES.filter((g) => save.ok[g.id]).length;
const opened = (i) => i === 0 || save.ok[GAMES[i - 1].id] || save.tries[GAMES[i - 1].id] >= 3 || save.tries[GAMES[i].id] > 0;
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    if (Object.values(save.tries).some(Boolean)) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: won() ? `${won()}試合で、監督より上` : 'まだ、口だけ', updatedAt: Date.now() }));
  } catch { /* 記録なしで遊べる */ }
}
sound.on = !save.mute;

/* ---- いま ---- */
let n = 0, game = GAMES[0], mode = 'tv', m = null, v = null, board = {}, sel = null, sub = null, fast = false, raf = 0, last = 0, bank = 0, note = '', noteUntil = 0, seen = 0, flash = null, cheer = { until: 0 }, drag = null, count = null, live = null, calls = 0, look = null;
/** 友だちと勝負: 相手の11人（null なら、これから送る11人を作っている） */
let rival = null;
const foes = () => (game.tomo ? mirror(rival ?? USUAL) : game.mirror ? mirror(save.board[game.mirror] ?? USUAL) : game.them);
const show = (name) => { app.dataset.screen = name; };
const aim = (g) => (g.aim === 'win' ? (g.score[0] > g.score[1] ? 'にげきった' : '勝った') : g.score[0] < g.score[1] ? '追いついた' : '負けなかった');
let said = '';
const say = (html) => { if (said !== html) $('msg').innerHTML = `<span>${said = html}</span>`; };
const tell = (html, ms = 1900) => { note = html; noteUntil = performance.now() + ms; say(html); };

function size() {
  const b = $('ground').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1);
  if (!b.width) return;
  canvas.width = b.width * d; canvas.height = b.height * d;
  c.setTransform(d, 0, 0, d, 0, 0);
  v = { ...fit(b.width, b.height), w: b.width, h: b.height };
}
function hud() {
  const t = m ? m.t : 0, min = 60 + Math.min(30, Math.floor(t / LENGTH * 30)), s = m ? m.score : game.score;
  const html = `<span>となり町</span><i class="us"></i><b>${s[0]}対${s[1]}</b><i class="foe"></i><span>${game.tomo && !rival ? 'ふだん' : game.name}</span><small>${min}分</small>`;
  if ($('score').innerHTML !== html) $('score').innerHTML = html;
}

/* ---- テレビで見る ---- */
function start(i) {
  n = i; game = GAMES[i];
  mode = 'tv'; sel = sub = look = null; fast = false; count = null; calls = 0;
  m = open({ ...setup(game, game.board, foes()), seed: 1000 + 7 * (i + 2) });
  seen = 0; note = '';
  show('field');
  $('bench').innerHTML = '';
  $('hands').innerHTML = '<button class="btn main" id="claim">俺ならこうする！</button>';
  $('claim').addEventListener('click', claim);
  tell(`${game.now}<br />監督は<b>「${game.did}」</b>`, 5200);
  play.whistle();
  size(); loop();
}
function claim() {
  play.shout();
  // 2回めからは、説明をくりかえさない
  if (Object.values(save.tries).some(Boolean)) { plan(); return tell(`監督が、帰りました。<br /><b>${aimLine()}</b>ように置いてください`, 1e9); }
  sheet(`<h2 id="cardTitle">監督が、帰りました。</h2><ol><li>選手のボタンを引っぱって、好きな所に置く</li><li>ひかえの3人は、押してから、かわる人を押す</li><li>置いた所が、その人の持ち場。ボタンの下の線は、残っている体力</li><li>この町の試合に、オフサイドはありません</li><li>${TIP}</li></ol><button class="btn main" id="shut">笛をうけとる</button>`, plan);
}

/* ---- 置く ---- */
const start0 = () => (save.board[game.id] ? structuredClone(save.board[game.id]) : structuredClone(game.board));
function plan() {
  cancelAnimationFrame(raf);
  mode = 'board'; m = null; sel = sub = look = null;
  board = start0();
  show('field'); size(); hands(); hud(); paint();
}
function hands() {
  const rest = ALL.filter((p) => !board[p.id] && p.id !== game.out);
  // 10人の試合では、休む人も1人ふえる
  $('bench').innerHTML = rest.map((p) => `<button class="sub" data-id="${p.id}" aria-pressed="${sub === p.id}"><i>${p.id}</i><span>${p.job}</span></button>`).join('');
  for (const b of $('bench').children) {
    b.addEventListener('click', () => { if (carried) { carried = false; return; } play.key(); sub = sub === b.dataset.id ? null : b.dataset.id; sel = look = null; hands(); paint(); });
    // 引っぱって、かわる人の上ではなしてもよい
    b.addEventListener('pointerdown', (e) => {
      carried = false;
      const up = (f) => {
        removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (f.type !== 'pointerup' || mode !== 'board' || !b.isConnected || Math.hypot(f.clientX - e.clientX, f.clientY - e.clientY) < 24) return;
        const best = nearest(...at(f), 46);
        if (best) { carried = true; sub = b.dataset.id; swap(best); setTimeout(() => { carried = false; }, 60); }
      };
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  if (game.tomo) return tomoHands();
  $('hands').innerHTML = `<button class="btn" id="undo">監督の形</button><button class="btn" id="usual">ふだんの形</button><button class="btn main" id="kick">これでいく</button>`;
  $('undo').addEventListener('click', () => { play.key(); board = structuredClone(game.board); sel = sub = look = null; hands(); paint(); });
  $('usual').addEventListener('click', () => { play.key(); board = structuredClone(USUAL); if (game.men) delete board['茶']; sel = sub = look = null; hands(); paint(); });
  $('kick').addEventListener('click', go);
  told();
}
function told() {
  if (look) return say(foeSays(look));
  const p = who(sub ?? sel ?? '');
  if (!p && game.tomo) return say(rival ? '赤いのが、友だちの11人。<br /><b>勝てる</b>ように置いてください' : '友だちに送る11人を置いてください。<br />ためす相手は、ふだんの形です');
  if (!p) return say(`${game.now}<br /><b>${aimLine()}</b>ように置いてください`);
  say(`<b>${p.job}</b>。${p.say}${sub ? '<br />だれと交代しますか' : ''}`);
}
const foeSays = (id) => { const [name, line] = game.tomo ? tomoLine(id, !rival) : foeLine(game, id); return `<b>${name}</b>。${line}`; };
const odd = (p) => Boolean(ODD[game.id]?.includes(p.id));
const aimLine = () => (game.aim === 'win' ? (game.score[0] > game.score[1] ? 'にげきれる' : '勝てる') : game.score[0] < game.score[1] ? '追いつける' : '負けない');
const at = (e) => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left - v.x) / v.k, (e.clientY - b.top - v.y) / v.k]; };
let carried = false;
/** いちばん近い選手。px は、指がはずれてもよい広さ */
function nearest(x, y, px) {
  let best = null, d = px / v.k;
  for (const [id, q] of Object.entries(board)) { const w = Math.hypot(q[0] - x, q[1] - y); if (w < d) { d = w; best = id; } }
  return best;
}
/** 指の下の相手（直径44pxぶん） */
function foeAt(x, y) {
  let best = null, d = 22 / v.k;
  for (const p of mode === 'board' ? foes() : m.them) { const w = Math.hypot(p.x - x, p.y - y); if (w < d) { d = w; best = p.id; } }
  return best;
}
function swap(out) {
  if (out === '湯') { play.no(); return tell('湯は、ゴールの番です。かわれません'); }
  play.drop();
  board[sub] = board[out]; delete board[out];
  sel = sub; sub = look = null;
  hands(); paint();
}
canvas.addEventListener('pointerdown', (e) => {
  if (!v) return;
  e.preventDefault();
  const [x, y] = at(e);
  if (mode === 'live') return point(x, y);
  // テレビを見ているあいだも、相手は押せる
  if (mode === 'tv') { const f = foeAt(x, y); if (f) { play.key(); look = f; tell(foeSays(f), 3200); paint(); } return; }
  if (mode !== 'board') return;
  const best = nearest(x, y, sub ? 46 : 28);
  // こちらの選手が近ければ、いつも先
  const f = best ? null : foeAt(x, y);
  if (sub) { if (best) swap(best); else if (f) { play.key(); look = f; told(); paint(); } return; }
  sel = best; look = f;
  if (f) play.key();
  if (best) { play.key(); drag = { id: best, dx: board[best][0] - x, dy: board[best][1] - y }; try { canvas.setPointerCapture(e.pointerId); } catch { /* なくても動く */ } }
  told(); paint();
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || mode !== 'board') return;
  const [x, y] = at(e);
  board[drag.id] = inside(drag.id, [x + drag.dx, y + drag.dy]);
  paint();
});
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { if (drag) { drag = null; play.drop(); } });

/* ---- 試合 ---- */
function point(x, y) {
  const f = foeAt(x, y);
  const p = shout(m, Math.max(0, Math.min(PW, x)), Math.max(0, Math.min(PH, y)));
  // 相手の上を押しても、声はいつもどおり届く。ことばは、その人の紹介
  look = f;
  if (!p && f) { play.key(); return tell(foeSays(f), 3200); }
  if (!p) { play.no(); return tell(m.voice ? 'だれも行けません' : '声が、もう出ません'); }
  play.shout(); calls++;
  flash = { x, y, until: performance.now() + 700 };
  if (f) return tell(foeSays(f), 3200);
  tell(`「${p.job}、そこ！」<br />${m.voice ? `声は、あと${m.voice}回` : '声が、かれました'}`);
}
function go() {
  if (game.tomo) board = even(board);
  save.board[game.id] = structuredClone(board); keep();
  mode = 'live'; sel = sub = look = null; fast = false; flash = null; note = ''; seen = 0; calls = 0;
  const them = foes();
  m = open({ ...setup(game, board, them), seed: 1 + Math.floor(Math.random() * 1e6) });
  begin(setup(game, board, them), game.mirror && !game.tomo ? setup(game, game.board, them) : null);
  $('bench').innerHTML = '';
  $('hands').innerHTML = '<button class="btn" id="fast" aria-pressed="false">速く</button>';
  $('fast').addEventListener('click', () => { fast = !fast; $('fast').setAttribute('aria-pressed', String(fast)); });
  tell('ピッチを押すと、声が届きます。<br />いちばん近い人が、そこへ走る', 4600);
  play.whistle();
  size(); loop();
}
/** 監督の置きかたのまま、あなたの交代だけをした形。交代と置きかえの、どちらが効いたかを分けて数える */
function onlySubs() {
  const came = Object.keys(board).filter((id) => !game.board[id]), out = Object.keys(game.board).filter((id) => !board[id]);
  if (!came.length || came.length !== out.length) return null;
  const b = structuredClone(game.board);
  for (const id of came) {
    out.sort((p, q) => Math.hypot(game.board[p][0] - board[id][0], game.board[p][1] - board[id][1]) - Math.hypot(game.board[q][0] - board[id][0], game.board[q][1] - board[id][1]));
    const o = out.shift();
    b[id] = b[o]; delete b[o];
  }
  return Object.keys(b).some((id) => Math.hypot(b[id][0] - board[id][0], b[id][1] - board[id][1]) > 1) ? b : null;
}
/** 試合をしているあいだに、同じ30分を500回 */
let worker = null, jobId = 0;
function begin(me, them) {
  const id = ++jobId;
  count = { me: null, them: them ? null : { marks: THEIRS[game.id] } };
  worker?.terminate();
  worker = null;
  const half = game.tomo ? null : onlySubs();
  if (half) count.half = null;
  const jobs = [{ who: 'me', o: me }, ...(half ? [{ who: 'half', o: { ...me, me: lineup(half) } }] : []), ...(them ? [{ who: 'them', o: them }] : [])];
  const slow = () => {
    let j = 0, i = 0, into;
    const step = () => {
      if (id !== jobId || j >= jobs.length) return;
      into = many(jobs[j].o, i, 5, into); i += 5;
      count[jobs[j].who] = into; tally();
      if (i >= TIMES) { j++; i = 0; into = undefined; }
      setTimeout(step, 8);
    };
    step();
  };
  try {
    worker = new Worker(new URL('count.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { if (data.id === jobId) { count[data.who] = data.r; tally(); } };
    worker.onerror = () => { worker?.terminate(); worker = null; slow(); };
    worker.postMessage({ id, jobs });
  } catch { slow(); }
}
function loop() { cancelAnimationFrame(raf); last = performance.now(); bank = 0; raf = requestAnimationFrame(frame); }
function frame(now) {
  if (app.dataset.screen !== 'field' || mode === 'board') return;
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!$('sheet').hidden) return;
  // はじめと、点が入るまえは、少しゆっくり
  if (now < cheer.until) bank = 0;
  else bank += dt * (fast ? 7 : m.ball.shot ? 1.3 : 2.3);
  while (bank > STEP && !m.over) { bank -= STEP; tick(m); }
  for (; seen < m.log.length; seen++) {
    const g = m.log[seen];
    if (g.k === 'shot') { play.kick(); continue; }
    if (g.side) { play.against(); tell(`<b>取られました</b>`, 2600); cheer = { side: 1, until: now + 1300 }; } else { play.goal(); tell(`<b>ゴール！ ${who(g.id).job}</b>`, 2600); cheer = { side: 0, id: g.id, until: now + 1700 }; }
  }
  if (note && now > noteUntil) { note = ''; say(mode === 'tv' ? '言いたいことが、ありますか' : m.voice ? `押した所へ、いちばん近い人が走る。<br />声は、あと${m.voice}回` : '声が、かれました。見ているだけです'); }
  hud(); paint();
  if (m.over) {
    cancelAnimationFrame(raf);
    play.whistle(3);
    if (mode === 'tv') { const s = m.score; tell(`${s[0]}対${s[1]}で終わりました。<br />${s[0] > s[1] ? '勝ちました。それでも、' : 'ほら、'}言いたくなりませんか`, 1e9); return; }
    if (!game.tomo) save.tries[game.id]++; live = [...m.score]; keep();
    tell('試合終了', 1e9);
    setTimeout(() => { if (mode === 'live' && m?.over && app.dataset.screen === 'field') finish(); }, 1300);
  }
}
function paint() {
  if (!v) return;
  c.clearRect(0, 0, v.w, v.h);
  pitch(c, v);
  if (mode === 'board') {
    foes().forEach((p) => key(c, v, { ...p, side: 1, word: game.mirror ? p.id.slice(1) : '' }, { faint: p.id !== look, on: p.id === look, odd: odd(p) }));
    for (const [id, [x, y]] of Object.entries(board).sort(([a], [b]) => (a === sel) - (b === sel))) key(c, v, { ...who(id), x, y, side: 0 }, { on: id === sel || Boolean(sub && id !== '湯') });
    return;
  }
  for (const p of m.them) key(c, v, game.mirror ? { ...p, word: p.id.slice(1) } : p, { on: p.id === look && performance.now() < noteUntil, odd: odd(p) });
  for (const p of m.me) key(c, v, p, { call: p.call > 0 });
  ball(c, v, m.ball, Boolean(m.ball.h));
  const left = cheer.until - performance.now();
  if (left > 0 && m.t > 0) {
    // 点が入ったら、帯が横切る
    const y = v.h * 0.42, h = Math.min(120, v.w * 0.26), go = Math.min(1, (1700 - left) / 160);
    c.fillStyle = cheer.side ? '#e8492f' : '#ffd21e'; c.fillRect(0, y - h / 2, v.w * (cheer.side ? 1 : go), h);
    font(c, h * 0.56); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = cheer.side ? '#fff' : '#17211c'; c.fillText(cheer.side ? '取られました' : 'ゴール！', v.w / 2 + (cheer.side ? 0 : h * 0.5), y + 2);
    if (!cheer.side) { const w = who(cheer.id); key(c, { x: 0, y: 0, k: 1, r: h * 0.36 }, { ...w, side: 0, x: v.w / 2 - h * 1.35, y: y - 1 }); }
  }
  if (flash && performance.now() < flash.until) {
    const x = v.x + flash.x * v.k, y = v.y + flash.y * v.k;
    c.strokeStyle = '#ffd21e'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 12 + (flash.until - performance.now()) / 26, 0, 7); c.stroke();
  }
}

/* ---- 結果 ---- */
const need = () => (game.aim === 'win' ? 2 : 1);
const total = (r) => (r ? [...r.marks].filter((k) => Number(k) >= need()).length : 0);
function verdict() {
  if (game.tomo) return tomoVerdict();
  const ok = game.aim === 'win' ? live[0] > live[1] : live[0] >= live[1];
  const d = total(count.me) - total(count.them), up = d >= CLEAR ? 1 : d <= -CLEAR ? -1 : 0;
  const head = up > 0 ? (ok ? '言ったとおりに、なりました' : 'だめでした。でも、まちがっていません') : up < 0 ? (ok ? 'うまくいきました。でも、たまたまです' : '監督のほうが、正しかった') : ok ? 'うまくいきました。監督のままでも、たぶん同じです' : 'だめでした。監督のままでも、たぶん同じです';
  return { ok, up, head };
}
/** つぎに直す手がかり。500回のうちで、本当に多かったことだけ */
function hint() {
  const r = count.me, out = [];
  if (count.half) {
    const a = total(count.them), h = total(count.half), z = total(r), how = (d) => (Math.abs(d) < CLEAR ? 'ほとんど変わりません' : `${Math.abs(d)}回${d > 0 ? 'ふえました' : 'へりました'}`);
    out.push(Math.abs(h - a) < CLEAR && Math.abs(z - h) < CLEAR ? '<b>選手をかえても置きかえても、結果はほとんど同じ</b>' : `<b>選手をかえた分で${how(h - a)}。置きかえた分で${how(z - h)}</b>`);
  }
  if (r.lost.length >= 60) {
    const side = [0, 0, 0];
    for (const [x] of r.lost) side[x < 24 ? 0 : x > 44 ? 2 : 1]++;
    const top = side.indexOf(Math.max(...side)), part = side[top] / r.lost.length;
    if (part > 0.42) out.push(`取られた点は、${['左', 'まん中', '右'][top]}から攻められたのが${Math.round(part * 10)}割`);
  }
  const tired = Object.entries(r.tired).filter(([id, k]) => id !== '湯' && k > TIMES * 0.5).map(([id]) => who(id).job);
  if (tired.length) out.push(`最後にばてていたのは、${tired.slice(0, 2).join('と')}${tired.length > 2 ? `など${tired.length}人` : ''}`);
  const gf = r.gf / r.n, ga = r.ga / r.n;
  out.push(`平均で、とる点${gf.toFixed(1)}、取られる点${ga.toFixed(1)}`);
  return out;
}
function finish() {
  show('end');
  const other = game.tomo ? (rival ? '友だち' : 'ふだん') : '監督';
  $('end').innerHTML = `<p class="fin" id="fin">${live ? `<b>${live[0]}対${live[1]}</b>でも、1回だけなら運かもしれません` : '<b>返事が来ました</b>友だちが、俺の11人に挑みました'}</p>
    <div class="pair"><div id="pThem"><p>${other}<span><b id="nThem">0</b>回</span></p><canvas aria-hidden="true"></canvas></div><div id="pMe"><p>俺<span><b id="nMe">0</b>回</span></p><canvas aria-hidden="true"></canvas></div></div>
    <p class="key"><span><i style="background:${MARK[2]}"></i>勝ち</span><span><i style="background:${MARK[1]}"></i>引き分け</span><span><i style="background:${MARK[0]}"></i>負け</span></p>
    <p class="hint" id="hint" role="status">同じ30分を、500回やってみます</p><div id="after"></div>`;
  shown = 0; done = false;
  cancelAnimationFrame(raf);
  const t0 = performance.now();
  const step = (now) => {
    if (app.dataset.screen !== 'end' || done) return;
    shown = Math.min(TIMES, Math.floor((now - t0) / 1900 * TIMES));
    tally();
    if (!done) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
/** 友だちとの勝負は、500回を1つだけ数えて、両側から見る */
function marksOf(side) {
  if (!game.tomo) return [...(count[side]?.marks ?? [])];
  const list = count.me?.marks ?? [];
  return (side === 'me') !== news ? [...list] : list.map((k) => 2 - k);
}
let shown = 0, done = false;
function tally() {
  if (app.dataset.screen !== 'end' || done || (!live && !news)) return;
  for (const [who2, box] of [['them', 'pThem'], ['me', 'pMe']]) {
    const list = marksOf(who2).slice(0, shown);
    $(box).querySelector('b').textContent = `${list.filter((k) => Number(k) >= need()).length}`;
    marks($(box).querySelector('canvas'), list, need());
  }
  if (shown >= TIMES && count.me?.marks.length >= TIMES && (game.tomo || count.them?.marks.length >= TIMES) && (count.half === undefined || count.half?.marks.length >= TIMES)) settle();
}
function settle() {
  done = true;
  if (game.tomo) return tomoSettle();
  const { up, head } = verdict(), a = total(count.me), b = total(count.them);
  if (up > 0) { save.ok[game.id] = true; play.goal(); } else if (up < 0) play.against(); else play.key();
  save.best[game.id] = Math.max(save.best[game.id], a);
  keep();
  $('fin').innerHTML = `<h2>${head}</h2>この試合は${live[0]}対${live[1]}。<br />同じ30分を500回やって、${aim(game)}のは`;
  $(up > 0 ? 'pMe' : 'pThem').classList.toggle('more', up !== 0);
  $('hint').innerHTML = hint().map((t) => `${t}`).join('<br />');
  const next = n + 1 < GAMES.length && opened(n + 1);
  $('after').innerHTML = `${up > 0 || save.tries[game.id] >= 2 ? `<p class="memo"><b>帰った監督が、のこしたメモ</b>${game.memo}</p>` : ''}<div class="row" style="margin-top:12px"><button class="btn${next && up > 0 ? '' : ' main'}" id="again">置きなおす</button>${next ? `<button class="btn${up > 0 ? ' main' : ''}" id="next">つぎの試合</button>` : n + 1 === GAMES.length && up > 0 ? '<button class="btn main" id="home">終わる</button>' : ''}</div>`;
  $('again').addEventListener('click', plan);
  $('next')?.addEventListener('click', () => start(n + 1));
  $('home')?.addEventListener('click', title);
  const text = `俺ならこうする サッカー監督編（${game.name}）\n${head}\n${aim(game)}回数: 監督${b}、俺${a}（500回中）`;
  let image = null;
  try { image = photo(a, b, head); } catch { /* 文だけ送る */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text.slice(0, 200), ...(image && { image }) }, location.origin); } catch { /* 1人で遊べる */ }
}
/** 自分の置きかたと、500回の数 */
function photo(a, b, head, mine = save.board[game.id], other = '監督') {
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 800;
  const x = cv.getContext('2d');
  x.fillStyle = '#f3bfa6'; x.fillRect(0, 0, 1280, 800);
  x.fillStyle = '#ecb196'; for (let i = 0; i < 1280; i += 30) x.fillRect(i, 0, 7, 800);
  const f = fit(560, 780); f.x += 20; f.y += 10;
  pitch(x, f);
  foes().forEach((p) => key(x, f, { ...p, side: 1, word: game.mirror ? p.id.slice(1) : '' }, { faint: true, odd: odd(p) }));
  for (const [id, [px, py]] of Object.entries(mine)) key(x, f, { ...who(id), x: px, y: py, side: 0 });
  x.fillStyle = '#17211c'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  font(x, 44);
  const parts = head.split(/(?<=。)/);
  parts.forEach((t, i) => { let px = 44; font(x, px); while (x.measureText(t).width > 640) font(x, --px); x.fillText(t, 610, 130 + i * 62); });
  font(x, 34); x.fillText(`${game.name}を相手に`, 610, 300); x.fillText(`500回やって、${aim(game)}回数`, 610, 350);
  for (const [i, [t, k]] of [[other, b], ['俺', a]].entries()) {
    const y = 400 + i * 150;
    x.fillStyle = i ? '#17211c' : '#14563b'; x.beginPath(); x.roundRect(610, y, Math.max(150, 620 * k / 500), 120, 34); x.fill();
    x.fillStyle = '#fff'; font(x, 34); x.fillText(t, 632, y + 74);
    x.fillStyle = '#17211c'; font(x, 74); x.fillText(String(k), Math.min(1120, 630 + Math.max(150, 620 * k / 500)), y + 86);
  }
  return cv.toDataURL('image/jpeg', 0.86);
}

/* ---- 友だちと勝負（tomo.js） ---- */
let news = false;
/** rival をきめてから、置く画面へ */
function tomo(foe, from = save.board.tomo ?? USUAL) {
  game = TOMO; rival = foe; news = false; live = null; count = null; note = '';
  save.board.tomo = structuredClone(from);
  plan();
}
function tomoHands() {
  $('hands').innerHTML = rival ? '<button class="btn" id="copy">友だちの形</button><button class="btn" id="usual">ふだんの形</button><button class="btn main" id="kick">これでいく</button>' : '<button class="btn" id="usual">ふだんの形</button><button class="btn" id="asIs">このまま送る</button><button class="btn main" id="kick">ためす</button>';
  const set = (b) => { play.key(); board = structuredClone(b); sel = sub = look = null; hands(); paint(); };
  $('copy')?.addEventListener('click', () => set(rival));
  $('usual').addEventListener('click', () => set(USUAL));
  $('asIs')?.addEventListener('click', (e) => { save.board.tomo = even(board); keep(); send(e.currentTarget); });
  $('kick').addEventListener('click', go);
  told();
}
const score = () => { const k = [...(count.me?.marks ?? [])], win = k.filter((v) => v === 2).length, lose = k.filter((v) => v === 0).length; return news ? { win: lose, lose: win } : { win, lose }; };
function tomoVerdict() {
  const { win, lose } = score(), up = win - lose >= CLEAR ? 1 : lose - win >= CLEAR ? -1 : 0, ok = Boolean(live && live[0] > live[1]);
  return { ok, up, head: headline({ up: news ? -up : up, ok, draft: !rival, news }) };
}
function tomoSettle() {
  const { up, head } = tomoVerdict(), { win, lose } = score(), other = rival ? '友だち' : 'ふだん';
  if (up > 0) play.goal(); else if (up < 0) play.against(); else play.key();
  $('fin').innerHTML = `<h2>${head}</h2>${live ? `この試合は${live[0]}対${live[1]}。<br />` : ''}同じ30分を500回やって、勝ったのは`;
  if (up) $(up > 0 ? 'pMe' : 'pThem').classList.add('more');
  $('hint').innerHTML = news ? `引き分けは${TIMES - win - lose}回` : hint().join('<br />');
  $('after').innerHTML = `<div class="row" style="margin-top:12px">${news ? '<button class="btn main" id="back">仕返しする</button>' : `<button class="btn${up > 0 ? '' : ' main'}" id="again">置きなおす</button><button class="btn${up > 0 ? ' main' : ''}" id="send">${rival ? '送りかえす' : '友だちに送る'}</button>`}</div>`;
  // 返事を開いたら、ここで記録。こちらから返す分は、送ったときに（置きなおしは数えない）
  if (news) record(save.board.tomo, rival, { win, lose });
  if (rival) $('after').insertAdjacentHTML('beforeend', `<div id="past">${recordHtml()}</div>`);
  $('back')?.addEventListener('click', () => tomo(rival));
  $('again')?.addEventListener('click', plan);
  $('send')?.addEventListener('click', (e) => send(e.currentTarget, { win, lose }));
  let image = null;
  try { image = photo(win, lose, head, save.board.tomo, other); } catch { /* 文だけ送る */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `俺ならこうする サッカー監督編（${rival ? '友だちと勝負' : 'ふだんの形と'}）\n${head}\n500回中 ${win}勝${lose}敗`, ...(image && { image }) }, location.origin); } catch { /* 1人で遊べる */ }
}
async function send(button, r = null) {
  play.key();
  const url = new URL('../../games/ore-kantoku/', location.href).href.replace(/[?#].*$/, '') + toHash(save.board.tomo, rival), text = words(rival ? r : null);
  const mine = save.board.tomo, foe = rival;
  const sent = () => { if (!foe || !r) return; record(mine, foe, r); const box = $('past'); if (box) box.innerHTML = recordHtml(); };
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) { await navigator.share({ text, url }); return sent(); }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    sent();
    const was = button.textContent;
    button.textContent = 'リンクをコピーしました';
    setTimeout(() => { button.textContent = was; }, 2400);
  } catch (err) {
    if (err?.name === 'AbortError') return;
    sent();
    sheet('<h2 id="cardTitle">このリンクを送ってください</h2><input id="url" readonly aria-label="送るリンク" /><button class="btn main" id="shut">とじる</button>');
    $('url').value = url; $('url').select();
  }
}
function invite() {
  play.key();
  sheet(`<h2 id="cardTitle">友だちと勝負</h2>${INVITE}${recordHtml()}${save.rival ? '<button class="btn" id="oldFoe">前に届いた11人と、もう一度</button>' : ''}<button class="btn main" id="shut">11人を置く</button>`, () => tomo(null));
  $('oldFoe')?.addEventListener('click', () => { after = null; $('sheet').hidden = true; tomo(save.rival); });
}
/** リンクで来たとき */
function arrive() {
  let hash = location.hash;
  try { if (!hash.startsWith(HASH)) hash = parent.location.hash; } catch { /* 外の枠の中 */ }
  const got = fromHash(hash);
  if (!got && hash.startsWith(HASH)) return sheet(`<h2 id="cardTitle">リンクが、とちゅうで切れています</h2>${BROKEN}<button class="btn main" id="shut">わかった</button>`);
  if (!got) return;
  save.rival = got.from; keep();
  if (!got.to) {
    tomo(got.from);
    return sheet(`<h2 id="cardTitle">友だちの11人に、勝てますか</h2>${TAKE}${recordHtml()}<button class="btn main" id="shut">受けて立つ</button>`);
  }
  // 返事: 挑んだ友だちを「me」にして、友だちの電話と同じ向きで数える
  game = TOMO; rival = got.from; news = true; live = null; mode = 'news';
  save.board.tomo = got.to; keep();
  begin(setup(TOMO, got.from, mirror(got.to)), null);
  finish();
}

/* ---- はじめの画面 ---- */
function title() {
  cancelAnimationFrame(raf); mode = 'title'; worker?.terminate(); worker = null; jobId++;
  show('title');
  const i = GAMES.findIndex((g, k) => !save.ok[g.id] && opened(k)), at2 = i < 0 ? 0 : i;
  n = at2;
  const some = Object.values(save.tries).some(Boolean);
  $('goName').textContent = some ? 'つづきの試合へ' : 'テレビをつける';
  $('goNote').textContent = some ? `第${at2 + 1}試合　${GAMES[at2].name}` : '';
}
let back = null, after = null;
function sheet(html, then = null) { back = document.activeElement; after = then; $('card').innerHTML = html; $('sheet').hidden = false; $('card').querySelector('#shut')?.focus({ preventScroll: true }); $('shut').addEventListener('click', shut); }
function shut() { $('sheet').hidden = true; last = performance.now(); const f = after; after = null; if (f) f(); else back?.focus?.({ preventScroll: true }); }
$('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) shut(); });
$('go').addEventListener('click', () => { play.key(); start(n); });
$('goHow').addEventListener('click', () => sheet('<h2 id="cardTitle">遊び方</h2><ol><li>テレビで、負けそうな試合を見ます。文句があれば<b>「俺ならこうする！」</b></li><li>監督が帰るので、残り30分の置きかたを決めます</li><li>この町の試合に、オフサイドはありません</li><li>試合のあと、同じ30分を500回やります。監督より30回以上多くうまくいけば、あなたのほうが上です</li></ol><button class="btn main" id="shut">わかった</button>'));
$('goList').addEventListener('click', () => {
  sheet(`<h2 id="cardTitle">試合の一覧</h2><div class="sites">${GAMES.map((g, i) => `<button data-i="${i}" class="${save.ok[g.id] ? 'ok' : ''}"${opened(i) ? '' : ' disabled'}>${opened(i) ? g.name : 'まだ行けません'}<span>${save.best[g.id] ? `いちばん多くて${save.best[g.id]}回` : ''}</span></button>`).join('')}</div><button class="btn" id="shut">とじる</button>`);
  for (const b of $('card').querySelectorAll('[data-i]')) b.addEventListener('click', () => { after = null; $('sheet').hidden = true; start(Number(b.dataset.i)); });
});
$('goTomo').addEventListener('click', invite);
document.querySelector('.home').addEventListener('click', title);
const mute = document.querySelector('.sound');
const muted = () => { sound.on = !save.mute; mute.setAttribute('aria-pressed', String(sound.on)); };
mute.addEventListener('click', () => { save.mute = !save.mute; muted(); keep(); });
muted();

/* ---- キーボード ---- */
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!$('sheet').hidden) { if (e.key === 'Escape') shut(); return; }
  if (e.key === 'Escape' && app.dataset.screen !== 'title') return title();
  if (e.key === 'm' || e.key === 'M') return mute.click();
  if (app.dataset.screen !== 'field') return;
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (arrow) e.preventDefault();
  if (mode === 'live' && (e.key === 'f' || e.key === 'F')) return $('fast').click();
  if (mode !== 'board' || document.activeElement?.closest?.('#low')) return;
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (sub && e.key === 'Enter' && sel) return swap(sel);
    // こちらの選手のつぎに、相手も同じキーで回る
    const mine = Object.keys(board), ids = [...mine, ...foes().map((p) => p.id)];
    const at1 = ids.indexOf(look ?? sel), next = ids[at1 < 0 ? 0 : (at1 + (e.shiftKey ? ids.length - 1 : 1)) % ids.length];
    [sel, look] = mine.includes(next) ? [next, null] : [null, next];
    play.key(); told(); paint();
  } else if (arrow && sel) { board[sel] = inside(sel, [board[sel][0] + arrow[0] * 2, board[sel][1] + arrow[1] * 2]); paint(); }
});
// 下のことばやボタンで高さが変わるたびに、絵と指の場所を合わせなおす
new ResizeObserver(() => { if (app.dataset.screen === 'field') { size(); paint(); } }).observe($('ground'));
document.addEventListener('visibilitychange', () => { last = performance.now(); });
document.fonts?.load("900 20px 'Rimo'", '俺').then(() => { if (mode === 'board') paint(); }).catch(() => {});
title();
arrive();
