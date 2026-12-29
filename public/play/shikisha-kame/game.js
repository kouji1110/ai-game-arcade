import { BLOW, COLS, FAST, SLOW, WAIT, airOf, beat, begin, colOf, gapCode, gapOf, pack, paceOf, passed, playAll, score, sings, unpack, why } from './logic.js';
import { SONGS, notesOf, partsOf } from './songs.js';
import { strokes } from './stroke.js';
import { choir, vowelOf } from './voice.js';
import { C, ORDER, chart, gloom, hall, kame, layout, person } from './draw.js';

const SLUG = 'shikisha-kame';
const $ = (id) => document.getElementById(id);
const read = (k) => { try { return JSON.parse(localStorage.getItem(`${SLUG}:${k}`)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(`${SLUG}:${k}`, JSON.stringify(v)); } catch { /* 覚えられなくても遊べる */ } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

let best = read('best') ?? {}; // { 曲: 点 }
let keep = read('hold') ?? 0; // いちばん長くのばした秒
const cleared = () => SONGS.filter((g) => (best[g.id] ?? 0) >= g.pass).length;

/* ---- 音 ---- */
let ac = null;
let voice = null;
let soundOn = read('sound') !== false;
function wake() {
  if (!soundOn) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume();
    voice ??= choir(ac);
  } catch { voice = null; }
}
const play = (name, ...a) => { if (soundOn && voice) voice[name](...a); };

/* ---- 1回の演奏 ---- */
const view = $('view');
const g = view.getContext('2d');
let L = layout(innerWidth, innerHeight);
let back = null;
let run = null; // 決まりの側の状態
let now = null; // 画面の側の状態
let raf = 0;
const hand = strokes(() => Math.max(42, Math.min(60, L.H * 0.07)));

function screen(name) {
  $('app').dataset.screen = name;
  FirstHand.hide();
  if (name === 'title') { stop(); title(); }
}
function stop() {
  cancelAnimationFrame(raf);
  raf = 0;
  now?.timers.forEach(clearTimeout);
  play('hush');
  now = null;
  run = null;
}
const VOL = [0.34, 0.58, 0.82, 1];

function open(songNo, free = false, strokesToPlay = null, from = '') {
  if ($('app').dataset.screen !== 'play') screen('play');
  stop();
  wake();
  const song = SONGS[songNo];
  run = begin(song, free);
  now = {
    songNo, free, from, auto: strokesToPlay, done: [], notes: notesOf(song), parts: partsOf(song), timers: [], gap: song.tempo, size: 1, col: 2,
    t0: 0, x: L.W / 2, y: L.foot, trail: [], marks: [], says: [], vowel: null, midi: 0, line: -1, note: -1, over: false, start: performance.now(), wind: 0, seen: new Set(),
  };
  hand.reset();
  $('end').hidden = true;
  $('play').classList.remove('over');
  $('where').textContent = strokesToPlay ? (from === 'came' ? `とどいた指揮：${song.name}` : `録音：${song.name}`) : free ? `${song.name}　自由に` : song.name;
  $('url').hidden = true;
  $('sent').textContent = '';
  lyrics(0);
  tip(strokesToPlay ? '' : coarse ? '指を上から下へ。1回で1拍' : 'マウスを上から下へ。1回で1拍');
  resize();
  if (strokesToPlay) follow(0);
  else {
    if (song.candle && !free) tip('小さく振る。大きいと、火が消える');
    showStart();
    if (!coarse) view.focus({ preventScroll: true });
  }
  raf = requestAnimationFrame(frame);
}
function showStart() {
  const x = () => L.W * 0.62;
  FirstHand.show({ key: 'beat', at: () => [{ x: x(), y: L.swing - L.u * (run?.song.candle ? 0.6 : 1.2) }, { x: x(), y: L.swing + L.u * 0.4 }], text: '' });
}
let tipTimer = 0;
function tip(html, ms = 0) {
  $('tip').innerHTML = html;
  clearTimeout(tipTimer);
  if (ms) tipTimer = setTimeout(() => { if ($('tip').innerHTML === html || !now?.holding) $('tip').innerHTML = ''; }, ms);
}
const say = (text) => { $('live').textContent = text; };

/** 歌の言葉。1行ずつ、歌ったところまで色がつく */
function lyrics(line, upto = -1) {
  if (!now || line >= run.song.show.length) return;
  const count = (s) => s.match(/[ゃゅょ]/g)?.length ?? 0;
  if (now.line !== line) {
    now.line = line;
    // 見せる字（漢字まじり）を、音の数にわりふる
    const show = [...run.song.show[line].replace(/ /g, '')];
    const total = [...run.song.words[line]].length - count(run.song.words[line]);
    now.map = show.map((_, i) => ((i + 0.5) / show.length) * total);
    let n = 0;
    $('words').innerHTML = `${[...run.song.show[line]].map((c) => (c === ' ' ? '<i> </i>' : `<i data-n="${n++}">${c}</i>`)).join('')}<small>${run.song.show[line + 1] ?? '（のばす）'}</small>`;
  }
  $('words').querySelectorAll('[data-n]').forEach((el, i) => {
    el.className = now.map[i] < upto ? 'on' : now.map[i] < upto + 1 ? 'on now' : '';
  });
}
const loud = (part) => {
  const mine = run.who.filter((p) => Math.floor(p.col / 2) === part);
  const n = mine.filter((p) => sings(p) && airOf(run, p.i, 0) > 0).length;
  return n ? (0.25 + (0.75 * n) / 6) * VOL[now.size] : 0;
};
function singNote(i) {
  const note = now.notes[i];
  if (!note) return;
  now.note = i;
  now.vowel = vowelOf(note.kana) ?? now.vowel;
  lyrics(note.line, note.i);
  const { mid, bass } = now.parts[Math.floor(note.at)];
  [note.midi, mid, bass].forEach((m, part) => play('sing', part, m, note.kana, loud(part)));
  now.shout = performance.now();
}
/** 1拍。stroke は { size, col, sec } */
function strike({ size, col, sec }) {
  const t = performance.now();
  const ending = run.k === run.last;
  // 最後の音は、のばすところ。いきおいで振った1回は、数えない
  if (ending && !now.auto && t - now.t0 < 1300) return;
  if (now.stood === now.t0 && now.stood) tip('');
  const code = { gap: gapCode(sec ?? (now.t0 ? (t - now.t0) / 1000 : run.song.tempo)), size, col };
  now.done.push(code);
  const news = beat(run, code);
  now.gap = run.k > 0 ? Math.min(1.6, gapOf(code.gap)) : run.song.tempo;
  now.t0 = t;
  now.size = size;
  now.col = col;
  now.timers.forEach(clearTimeout);
  now.timers = [];
  now.marks.push({ x: now.x, y: now.y, t, size });
  if (run.k >= 0 && now.hinted === undefined) { now.hinted = true; FirstHand.hide(); }
  if (run.done) return finish();
  if (run.k < 0) {
    play('breath');
    if (!now.auto && !(run.song.candle && !now.free)) tip('つぎから歌います');
    return;
  }
  if (run.k === 0 && !now.auto) tip('');
  now.notes.forEach((n, i) => {
    if (n.at === run.k) singNote(i);
    else if (n.at > run.k && n.at < run.k + 1) now.timers.push(setTimeout(() => singNote(i), (n.at - run.k) * now.gap * 1000));
  });
  // のばしている音の下で、和音がかわる
  const { mid, bass } = now.parts[run.k];
  if (!now.notes.some((n) => n.at === run.k)) [null, mid, bass].forEach((m, part) => (m ? play('sing', part, m, '', loud(part)) : play('loud', part, loud(part))));
  if (run.k === 0 || run.k % run.song.bar === (run.song.up ?? 0)) play('piano', [bass, bass + 12, mid], 0.5 + VOL[size] * 0.7);
  else play('piano', [mid, mid + 12], 0.35 + VOL[size] * 0.5);
  if (run.song.waits && !now.free) {
    if (run.song.waits.includes(run.k + 1)) tip('つぎの拍で、手をとめる', 2600);
    else if (run.song.waits.includes(run.k)) tip('とめる。輪が閉じたら、つぎ');
    else if (run.song.waits.includes(run.k - 1)) tip('');
  }
  // 起こすには、小さすぎた
  if (!now.auto && !size && run.who.some((p) => p.col === col && (p.is === 'doze' || p.is === 'asleep')) && !now.seen.has('small')) { now.seen.add('small'); tip('もう少し大きく振ると、起きる', 2600); }
  tell(news);
  if (run.k === run.last) hold();
  else if (run.k === run.last - 4 && !now.auto && !now.free) tip('つぎの長い音で手をとめる', 2600);
}
/** 起きたことを、絵と音で。はじめての事は、そのとき1回だけ、すること を教える */
function tell(news) {
  const t = performance.now();
  for (const kind of new Set(news.map((n) => n.kind))) {
    const who = news.filter((n) => n.kind === kind).map((n) => n.who);
    if (kind === 'doze') play('yawn');
    if (kind === 'woke' || kind === 'back') { play('ah'); who.forEach((w) => now.says.push({ w, t, text: kind === 'woke' ? 'はっ' : 'まだか' })); if (now.point) { now.point = null; FirstHand.hide(); tip(''); } }
    if (kind === 'numb') who.forEach((w) => now.says.push({ w, t, text: 'じーん' }));
    if (kind === 'eased') who.forEach((w) => now.says.push({ w, t, text: 'ふう' }));
    if (kind === 'fell') { play('me'); play('blow'); now.says.push({ w: who.find((w) => w > 11) ?? who[0], t, text: 'あー' }); if (!now.auto && !now.seen.has('fell')) { now.seen.add('fell'); tip('しびれた人のほうへ振った。3人たおれた', 3500); } }
    if (kind === 'me') { play('me'); now.says.push({ w: who[0], t, text: 'わたし？' }); if (!now.auto && !read('me')) { save('me', 1); tip('用のない人を呼んでしまった。その場で振ればいい', 3500); } }
    if (kind === 'blow') { play('blow'); if (!now.auto && !read('blow')) { tip('大きすぎて火が消えた。もっと小さく', 3500); save('blow', 1); } }
    if (kind === 'asleep' && !now.auto && who.length) say('ねてしまった人がいます');
    if (kind === 'rush') { play('me'); who.filter((w) => w % 3 === 1).forEach((w) => now.says.push({ w, t, text: 'えっ' })); if (!now.auto) tip('まだのばしている', 2600); }
    if (kind === 'slow') { who.forEach((w) => now.says.push({ w, t, text: 'まだ？' })); if (!now.auto) tip('もっと速く！', 1600); }
    if (kind === 'fast') { who.forEach((w) => now.says.push({ w, t, text: '待って' })); if (!now.auto) tip('速すぎる', 1600); }
    if (kind === 'lost') { who.forEach((w) => now.says.push({ w, t, text: '？' })); if (!now.auto && !now.seen.has('lost')) { now.seen.add('lost'); tip('急に速さが変わってまよった。同じ速さで振ると、もどる', 4500); } }
    if (now.auto || now.free) continue;
    if (kind === 'numb' && !now.seen.has('numb')) {
      now.seen.add('numb');
      tip('足がしびれた。その人のほうへは振らない', 4200);
      say($('tip').textContent);
      continue;
    }
    if ((kind === 'doze' || kind === 'coat') && !read(kind)) {
      save(kind, 1);
      const col = colOf(who[0]);
      now.point = kind;
      const x = () => L.seat(col).x;
      tip(kind === 'doze' ? 'あくび。その人の下で振ると、起きる' : '帰ろうとしている。その人の下で振る');
      say($('tip').textContent);
      FirstHand.show({ key: kind, at: () => [{ x: x(), y: L.swing - L.u * 0.85 }, { x: x(), y: L.swing + L.u * 0.4 }], text: '' });
    }
  }
}
function hold() {
  now.holding = true;
  now.point = null;
  FirstHand.hide();
}
/** 録音: 振りを、同じ間でくりかえす */
function follow(n) {
  const k = now.auto[n];
  if (!k) return;
  const sec = gapOf(k.gap);
  now.next = { from: performance.now(), sec, size: k.size, x: L.seat(k.col).x };
  const mine = now;
  setTimeout(() => { if (now !== mine) return; now.x = now.next.x; now.y = L.swing; strike({ ...k, sec }); if (now === mine && !now.over) follow(n + 1); }, sec * 1000);
}

/* ---- 手 ---- */
const colAt = (x) => {
  const c = (x - L.x0) / L.u;
  // となりの列へは、はっきり動いたときだけ
  return Math.abs(c - (now.col + 0.5)) < 0.78 ? now.col : Math.max(0, Math.min(COLS - 1, Math.floor(c)));
};
function moved(ev) {
  if (!now || now.over || now.auto) return;
  const box = view.getBoundingClientRect();
  for (const e of ev.getCoalescedEvents?.().length ? ev.getCoalescedEvents() : [ev]) {
    [now.x, now.y] = [e.clientX - box.left, e.clientY - box.top];
    const t = performance.now();
    now.trail.push({ x: now.x, y: now.y, t });
    const hit = hand.move(t, now.y);
    if (hit) { strike({ size: hit.size, col: colAt(now.x) }); if (!now || now.over) return; }
  }
}
let tapped = null;
view.addEventListener('pointerdown', (ev) => {
  if (!now || now.over) return;
  wake();
  if (now.auto) return;
  view.setPointerCapture?.(ev.pointerId);
  if (ev.pointerType !== 'mouse') hand.reset();
  tapped = { x: ev.clientX, y: ev.clientY, t: performance.now(), n: now.done.length };
  moved(ev);
});
view.addEventListener('pointermove', moved);
const lift = (ev) => {
  if (!now || now.over || now.auto || !tapped) return;
  // 振らずに、ちょんと押した人にも、1拍
  if (performance.now() - tapped.t < 260 && Math.hypot(ev.clientX - tapped.x, ev.clientY - tapped.y) < 12 && now.done.length === tapped.n) strike({ size: 1, col: colAt(now.x) });
  else { const hit = hand.tick(performance.now() + 999); if (hit) strike({ size: hit.size, col: colAt(now.x) }); }
  tapped = null;
  if (ev.pointerType !== 'mouse') hand.reset();
};
view.addEventListener('pointerup', lift);
view.addEventListener('pointercancel', () => { tapped = null; hand.reset(); });
addEventListener('keydown', (ev) => {
  if (!$('sheet').hidden) { if (ev.key === 'Escape') closeCard(); return; }
  if ($('app').dataset.screen !== 'play' || !now) return;
  if (ev.key === 'Escape') return screen('title');
  if (now.over || now.auto) return;
  if (ev.key.startsWith('Arrow')) {
    ev.preventDefault();
    now.keySize = Math.max(0, Math.min(3, (now.keySize ?? 1) + (ev.key === 'ArrowUp' ? 1 : ev.key === 'ArrowDown' ? -1 : 0)));
    now.keyCol = Math.max(0, Math.min(5, (now.keyCol ?? now.col) + (ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0)));
    [now.x, now.y] = [L.seat(now.keyCol).x, L.swing];
    now.trail = [];
    return;
  }
  if (ev.code === 'Space' && !ev.repeat && (ev.target === view || ev.target === document.body)) {
    ev.preventDefault();
    wake();
    now.keyCol ??= now.col;
    [now.x, now.y] = [L.seat(now.keyCol).x, L.swing];
    strike({ size: now.keySize ?? 1, col: now.keyCol });
  }
});

/* ---- 絵 ---- */
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  L = layout(innerWidth, innerHeight);
  Object.assign(view, { width: innerWidth * dpr, height: innerHeight * dpr });
  back = Object.assign(document.createElement('canvas'), { width: view.width, height: view.height });
  const b = back.getContext('2d');
  b.scale(dpr, dpr);
  hall(b, L, run?.song.candle, run?.song.numb);
  const s = L.tall ? Math.min(1.25, (L.H - L.foot) / 290) : Math.min(1.25, (L.H - L.foot) / 175);
  // 部長の腕は、1曲終わるたびに、少し下がっている。だれも、下がるところを見ていない。
  const arm = now ? 1 - Math.min(cleared(), 4) * 0.27 : 1;
  kame(b, L.tall ? 58 * s : Math.max(70 * s, L.x0 * 0.5), L.H - 22 * s, s, arm, arm > 0.9);
  $('play').style.setProperty('--foot', `${Math.round(L.foot)}px`);
  $('play').style.setProperty('--words', `${Math.round(L.words)}px`);
  if (now?.over) drawChart();
}
addEventListener('resize', () => { if (now) resize(); });

function frame() {
  if (!now) return;
  raf = requestAnimationFrame(frame);
  const t = performance.now();
  if (!now.auto && !now.over) { const hit = hand.tick(t); if (hit) { strike({ size: hit.size, col: colAt(now.x) }); if (!now) return; } }
  const sec = now.t0 ? (t - now.t0) / 1000 : 0;
  const sub = Math.min(1, sec / now.gap);
  if (now.auto && now.next && !now.over) {
    // 録音の手: 上がってから、下りる
    const q = Math.min(1, (t - now.next.from) / 1000 / now.next.sec);
    const tall = [0.6, 1.4, 2.6, 3.6][now.next.size] * L.u * 0.62;
    now.x += (now.next.x - now.x) * 0.16;
    now.y = L.swing - tall * (q < 0.55 ? Math.sin((q / 0.55) * Math.PI * 0.5) : 1 - ((q - 0.55) / 0.45) ** 2);
    now.trail.push({ x: now.x, y: now.y, t });
  }
  // 息がつきて、だれも歌えなくなったら
  if (run.k >= 0 && !now.over) for (const part of [0, 1, 2]) {
    const mine = run.who.filter((p) => Math.floor(p.col / 2) === part);
    const n = mine.filter((p) => sings(p) && airOf(run, p.i, sec) > 0).length;
    const key = `${part}:${n}`;
    if (now[`n${part}`] !== key) { now[`n${part}`] = key; play('loud', part, n ? (0.25 + (0.75 * n) / 6) * VOL[now.size] : 0); }
  }
  // とまったままの人に、つぎにすること。1回とまるたびに1度
  if (!now.auto && !now.over && !now.holding && now.t0 && sec > now.gap + 3.5 && now.stood !== now.t0) {
    now.stood = now.t0;
    const text = run.k < 0 ? 'もう1回振ると、歌がはじまる' : 'みんな待っている。振ると、また歌う';
    tip(text);
    say(text);
  }
  if (now.holding && !now.over) {
    const left = run.limit.filter((v, i) => sings(run.who[i]) && v > sec).length;
    $('tip').innerHTML = `<b>${sec.toFixed(1)}秒</b>${sec < 1.3 ? '手をとめてのばす' : now.auto ? '' : 'もう1回振ると、おわり'}`;
    if (!now.auto && (!left || sec > 10.8)) strike({ size: 0, col: now.col });
    if (!now) return;
  }
  now.wind += ((now.auto || now.over ? 0 : Math.min(1, hand.depth() / (hand.sizeOf(9999) && L.H * 0.147))) - now.wind) * 0.3;
  const dpr = view.width / L.W;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(back, 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // 向いている列の、床のあかり
  if (!now.over && (run.k >= -1)) {
    const x = L.x0 + L.u * now.col;
    g.fillStyle = 'rgba(255,236,194,.2)';
    g.beginPath(); g.moveTo(x, L.foot); g.lineTo(x + L.u, L.foot); g.lineTo(x + L.u, L.foot - L.u * 0.32); g.lineTo(x, L.foot - L.u * 0.32); g.fill();
  }
  const bob = still ? 0 : Math.max(0, 1 - sub * 2.2) * (0.5 + now.size * 0.35);
  const singingNow = run.k >= 0 && !run.done;
  for (const i of ORDER) {
    const p = run.who[i];
    const seat = L.seat(i);
    person(g, p, seat, L, {
      t: still ? 0 : t / 1000, sub, bob, loud: VOL[now.size], air: singingNow ? airOf(run, i, sec) : 1, vowel: singingNow ? now.vowel : null,
      lookX: (now.x - seat.x) / (L.u * 1.6), lookY: (now.y - seat.y) / (L.u * 2),
    }, run.song.candle);
  }
  if (run.song.candle) gloom(g, L, run, { t: still ? 0 : t / 1000, windAt: (col) => (Math.abs(col - colAt(now.x)) <= 1 ? now.wind : 0) });
  // ひとこと
  now.says = now.says.filter((s) => t - s.t < 1100);
  g.textAlign = 'center';
  for (const s of now.says) {
    const { x, y, r } = L.seat(s.w);
    g.font = `400 ${Math.max(14, r * 0.72)}px Bou, sans-serif`;
    const w = g.measureText(s.text).width + r * 0.6;
    const at = Math.max(w / 2 + 4, Math.min(L.W - w / 2 - 4, x));
    const top = y - r * 1.55 - Math.min(1, (t - s.t) / 160) * r * 0.25;
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(at - w / 2, top - r * 0.75, w, r * 1.05, r * 0.3); g.fill();
    g.fillStyle = C.ink; g.strokeStyle = C.ink; g.lineWidth = 0.8; g.fillText(s.text, at, top); g.strokeText(s.text, at, top);
  }
  if (!now.over) baton(t);
  if (!now.over && !now.free && run.k >= 0) (run.song.pace && meter(), run.song.waits?.includes(run.k) && ring(sec));
}
/** だんだん速くする曲: みんなが走りたい速さ（黄色）と、いまの速さ（白い針） */
function meter() {
  const want = paceOf(run.song, run.starts, run.k);
  const w = Math.min(260, L.W * 0.5);
  const x = L.W / 2 - w / 2;
  const y = L.tall ? $('words').getBoundingClientRect().bottom + 14 : L.foot + 12;
  // 左がおそい。0.75秒から0.25秒まで
  const at = (sec) => x + w * Math.max(0, Math.min(1, Math.log(0.75 / sec) / Math.log(3)));
  now.want = (now.want ?? want) + (want - (now.want ?? want)) * 0.08;
  g.fillStyle = C.wall2; g.beginPath(); g.roundRect(x - 6, y, w + 12, 20, 10); g.fill();
  g.fillStyle = C.part[1]; g.fillRect(at(now.want * SLOW), y + 3, at(now.want * FAST) - at(now.want * SLOW), 14);
  g.fillStyle = '#fff'; g.fillRect(at(now.gap) - 3, y - 4, 6, 28);
  g.font = '400 15px Bou, sans-serif'; g.textAlign = 'center'; g.fillStyle = C.cream;
  g.fillText('おそい', x - 32, y + 15); g.fillText('速い', x + w + 26, y + 15);
}
/** 手をとめる拍: 輪が閉じるまで待つ */
function ring(sec) {
  const [x, y, r] = [now.x, now.y, 40];
  g.lineCap = 'round';
  g.lineWidth = 11; g.strokeStyle = C.dark; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.lineWidth = 7; g.strokeStyle = sec >= WAIT ? '#fff' : C.part[1]; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, sec / WAIT)); g.stroke();
}
/** 指揮棒のあと。拍のところに、大きさの丸 */
function baton(t) {
  now.trail = now.trail.filter((q) => t - q.t < 420).slice(-80);
  now.marks = now.marks.filter((m) => t - m.t < 600);
  const col = run.song.candle && hand.depth() && hand.sizeOf(hand.depth()) >= BLOW ? C.hot : '#fff';
  g.lineCap = 'round';
  for (let i = 1; i < now.trail.length; i++) {
    const [a, b] = [now.trail[i - 1], now.trail[i]];
    if (b.t - a.t > 90) continue;
    const k = 1 - (t - b.t) / 420;
    g.strokeStyle = col; g.globalAlpha = k * 0.85; g.lineWidth = 2 + k * 7;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  for (const m of now.marks) {
    const k = (t - m.t) / 600;
    g.globalAlpha = 1 - k; g.strokeStyle = C.cream; g.lineWidth = 4;
    g.beginPath(); g.arc(m.x, m.y, 10 + (m.size + 1) * 11 * Math.sqrt(k), 0, 7); g.stroke();
  }
  g.globalAlpha = 1;
  // ろうそくの会: ここより下まで振ると、火が消える
  if (run.song.candle && !now.free && !now.auto && now.trail.length && hand.top() !== null) {
    const y = hand.top() + Math.max(42, Math.min(60, L.H * 0.07)) * 2.1;
    g.strokeStyle = C.hot; g.lineWidth = 3; g.setLineDash([7, 6]);
    g.beginPath(); g.moveTo(now.x - 34, y); g.lineTo(now.x + 34, y); g.stroke();
    g.setLineDash([]);
  }
  if (now.trail.length || !coarse) { g.fillStyle = '#fff'; g.beginPath(); g.arc(now.x, now.y, 6, 0, 7); g.fill(); }
}

/* ---- おわり ---- */
const seconds = (n) => (n >= 60 ? `${Math.floor(n / 60)}分${String(Math.round(n % 60)).padStart(2, '0')}秒` : `${Math.round(n)}秒`);
function finish() {
  now.over = true;
  now.holding = false;
  play('hush');
  FirstHand.hide();
  clearTimeout(tipTimer);
  tip('');
  $('words').innerHTML = '';
  const song = run.song;
  const [points, ok] = [score(run), passed(run)];
  play('clap', ok ? points / 100 : 0.1);
  $('play').classList.add('over');
  const held = run.hold.toFixed(1);
  if (!now.auto) {
    now.codes = now.done;
    if (!now.free) {
      if (points > (best[song.id] ?? 0)) { best[song.id] = points; save('best', best); }
      if (song.record && ok && run.held > 0 && run.hold > keep) { keep = Number(held); save('hold', keep); }
      record();
    }
  } else now.codes = now.auto;
  const own = !now.auto || now.from === 'own';
  $('endTitle').innerHTML = now.free ? '拍手' : `歌声 ${points}<small>点</small>`;
  $('endLine').textContent = !own ? `この人は${seconds(run.time)}で振りました。` : ok ? doneLine() : `${why(run)}${SONGS[now.songNo + 1] ? `${song.pass}点で、つぎの曲へ。` : ''}`;
  $('endNote').textContent = `横の長さは、1拍にかかった時間。${now.free ? '' : '黒いところは歌っていない人。'}`;
  const next = now.songNo + 1;
  $('on').textContent = !own ? 'あなたも振る' : now.free || !ok ? (now.free ? 'はじめの画面へ' : 'もう一度') : SONGS[next] ? SONGS[next].name : 'もう一度';
  $('on').onclick = () => (!own ? open(now.songNo) : now.free ? screen('title') : ok && SONGS[next] ? open(next) : open(now.songNo));
  $('again').hidden = !own || (!ok && !now.free) || (!SONGS[next] && !now.free);
  $('again').onclick = () => open(now.songNo, now.free);
  const [songNo, free, codes, from] = [now.songNo, now.free, now.codes, now.auto ? now.from : 'own'];
  $('listen').onclick = () => open(songNo, free, codes, from);
  $('send').onclick = () => send(songNo, free, codes);
  $('send').textContent = own ? 'この演奏を送る' : 'リンクをコピー';
  $('end').hidden = false;
  drawChart();
  resize();
  say(`${$('endTitle').textContent}。${$('endLine').textContent}`);
  if (!now.auto) report(points, ok, held);
}
/** うまくいったとき: 数えたことを1つ */
function doneLine() {
  const full = `最後の音は${run.held}人で${run.hold.toFixed(1)}秒。`;
  if (now.free) return `${seconds(run.time)}の演奏でした。`;
  if (run.song.pace) return `はじめは1拍${run.gaps[1].toFixed(2)}秒、おわりは${run.gaps.at(-2).toFixed(2)}秒。よく走りました。`;
  if (run.song.record) return `${full}${keep ? `いちばん長くて、${keep.toFixed(1)}秒。` : ''}`;
  if (run.song.numb) return run.fell ? `たおれた人は${run.fell}人。みんな、足がしびれていました。` : `だれもたおれませんでした。足はみんなしびれています。`;
  if (run.song.candle) return run.out ? `消えたろうそくは、${run.out}本。${full}` : `ろうそくは、1本も消えませんでした。`;
  if (run.back) return `コートを着て、もどった人は${run.back}人。${full}`;
  return run.woke ? `起こした人は${run.woke}人。${full}` : full;
}
function drawChart(canvas = $('chart')) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (!w || !run) return;
  Object.assign(canvas, { width: w * dpr, height: h * dpr });
  const q = canvas.getContext('2d');
  q.scale(dpr, dpr);
  chart(q, 0, 0, w, h, run);
}
function record() {
  const label = keep ? `第九 ${best.daiku ?? 0}点・のばし ${keep.toFixed(1)}秒` : `${cleared()}曲、振りおえた`;
  if (!keep && !cleared()) return;
  try { localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label, updatedAt: Date.now() })); } catch { /* なくても遊べる */ }
}
/** 友だちの挑戦状（src/lib/chousen.ts）が、どの曲のものか。まだ開いていない曲でも、そこから始まる */
const dared = (() => {
  try {
    const i = Number(/^#tomo=-?\d+s(\d+)/.exec(parent.location.hash)?.[1] ?? -1);
    return i < SONGS.length ? i : -1;
  } catch {
    return -1;
  }
})();
let answered = false;
function report(points, ok, held) {
  const song = run.song;
  if (!now.free && SONGS[dared] === song) answered = true;
  const text = `「指揮者がカメ」${song.name}${now.free ? '（自由に）' : ` 歌声${points}点`}\n${seconds(run.time)}の演奏、最後の音は${run.held}人で${held}秒`;
  let image;
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const q = c.getContext('2d');
    q.fillStyle = C.wall; q.fillRect(0, 0, 1280, 800);
    q.fillStyle = C.cream; q.strokeStyle = C.cream; q.lineWidth = 4; q.textAlign = 'left';
    const big = `${song.name}　${now.free ? seconds(run.time) : `${points}点`}`;
    q.font = '400 92px Bou, sans-serif'; q.fillText(big, 60, 142); q.strokeText(big, 60, 142);
    chart(q, 60, 200, 1160, 330, run);
    kame(q, 1090, 760, 1.75, 1);
    q.fillStyle = '#fff'; q.font = '800 38px sans-serif';
    q.fillText(`横の長さは、1拍にかかった時間`, 60, 610);
    q.fillText(`最後の音は${run.held}人で${held}秒`, 60, 672);
    image = c.toDataURL('image/jpeg', 0.88);
  } catch { /* 絵がなくても言葉は送る */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin); } catch { /* サイトの外 */ }
}
async function send(songNo, free, codes) {
  const url = `${new URL(`../../games/${SLUG}/`, location.href).href.replace(/[?#].*$/, '')}#${pack(songNo, free, codes)}`;
  const text = `${SONGS[songNo].name}を指で振りました。聞いてください。`;
  $('url').value = url;
  try {
    if (coarse && navigator.share) { await navigator.share({ text, url }); return; }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    $('sent').textContent = 'コピーしました。開いた人はこの速さのまま聞けます。';
  } catch (err) {
    if (err?.name === 'AbortError') return;
    $('url').hidden = false;
    $('url').focus();
    $('url').select();
    $('sent').textContent = '上のリンクをコピーして、送ってください。';
  }
}

/* ---- はじめの画面と、紙 ---- */
const came = unpack(location.hash) ?? (() => { try { return unpack(parent.location.hash); } catch { return null; } })();
let heard = false;
function title() {
  const next = SONGS.findIndex((s) => (best[s.id] ?? 0) < s.pass);
  if (came && !heard) {
    $('lead').innerHTML = 'だれかの振った演奏がとどいています。';
    $('goName').textContent = 'きく';
    $('goNote').textContent = SONGS[came.songNo].name;
    return;
  }
  $('lead').innerHTML = 'まだ、1拍めです。<br>待てないので、かわりに指で振る。';
  $('goName').textContent = '振る';
  if (dared >= 0 && !answered) return void ($('goNote').textContent = SONGS[dared].name);
  $('goNote').textContent = SONGS[next < 0 ? 3 : next].name + (keep && next < 0 ? `　のばし ${keep.toFixed(1)}秒` : '');
}
$('go').onclick = () => {
  if (came && !heard) { heard = true; return open(came.songNo, came.free, came.strokes, 'came'); }
  if (dared >= 0 && !answered) return open(dared);
  const next = SONGS.findIndex((s) => (best[s.id] ?? 0) < s.pass);
  open(next < 0 ? 3 : next);
};
let opener = null;
function card(html) {
  opener = document.activeElement;
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function closeCard() { $('sheet').hidden = true; opener?.focus?.({ preventScroll: true }); }
$('sheet').onclick = (ev) => { if (ev.target === $('sheet') || ev.target.closest('[data-close]')) closeCard(); };
const list = (free) => {
  card(`<h2 id="cardTitle">${free ? '自由に振る' : '曲をえらぶ'}</h2>${free ? '<p>だれもねません。帰りません。好きな速さで。</p>' : ''}${SONGS.map((s, i) => {
    const shut = !free && i > 0 && i !== dared && (best[SONGS[i - 1].id] ?? 0) < SONGS[i - 1].pass;
    return `<button class="song" data-i="${i}" ${shut ? 'disabled' : ''}><b>${s.name}</b><span>${free ? '' : shut ? '前の曲で80点から' : best[s.id] ? `${best[s.id]}点` : s.sub}</span></button>`;
  }).join('')}<button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('.song').forEach((b) => (b.onclick = () => { closeCard(); open(Number(b.dataset.i), free); }));
};
$('goList').onclick = () => list(false);
$('goFree').onclick = () => list(true);
$('goHelp').onclick = () => card(`<h2 id="cardTitle">遊び方</h2><ul>
  <li>上から下へ振って、止まったところが1拍。歌はその速さでついてきます。</li>
  <li>大きく振ると大きな声、小さく振ると小さな声。</li>
  <li>最後の音は手をとめているあいだ、のびます。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul>
  <li>あくびをした人、コートを着た人はその人の下で振ると、もどります。</li>
  <li>用のない人のほうへ急に向くと、「わたし？」と歌がとまります。</li>
  <li>急に速さを変えると、まよって「？」になります。同じ速さで振れば、もどります。おそすぎると、息がつづきません。</li>
  <li>「誕生日の歌」には、とちゅうにも手をとめる所があります。</li>
  <li>「天国と地獄」は、だんだん速く。白い針を黄色の中に。</li>
  <li>「さくらさくら」は、たたみの上。足がしびれた人のほうへ振ると、その列の3人がたおれます。なおるまで8拍です。</li>
  <li>キーボード: スペースで拍、左右で向き、上下で大きさ。</li></ul></details><button class="btn" data-close>とじる</button>`);
$('home').onclick = () => screen('title');
const showSound = () => $('sound').setAttribute('aria-pressed', String(soundOn));
$('sound').onclick = () => {
  soundOn = !soundOn;
  save('sound', soundOn);
  if (soundOn) wake();
  else ac?.suspend();
  showSound();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { play('hush'); ac?.suspend(); } else if (now && soundOn) ac?.resume(); });
showSound();
title();
if (new URLSearchParams(location.search).has('test')) Object.assign(window, { kame: { open, strike, get run() { return run; }, get now() { return now; }, playAll, colAt } });
