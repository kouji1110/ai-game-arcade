import { COUNT, DAYS, bellAt, trainAt, HIDE, KIDS, LENGTH, begin as start, clock, endOf, hhmm, lit, open, passed, praise, seconds, shadowsOf, spans, tick, won, you } from './logic.js';
import { metres, recorder } from './replay.js';
import { rewatcher } from './rewatch.js';
import { COLOUR, at, field, frameOf, headOf, paint, push } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'kagefumi';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const INK = '#221c4c';
const CREAM = '#fff6dc';
const nameOf = (id) => (id === 'you' ? 'あなた' : KIDS[id].name);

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
const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(`${SLUG}:week`) ?? {};
  const list = Array.isArray(d.days) ? d.days : [];
  const days = DAYS.map((_, i) => ({ tries: num(list[i]?.tries), won: list[i]?.won === true, best: Number.isFinite(list[i]?.best) ? list[i].best : null }));
  // 前の決まり（3回遊べば つぎの日）でひらいた日は、ひらいたまま。d.open がない記録は、前のもの
  const before = days.reduce((top, day, i) => (i && (day.won || days[i - 1].won || days[i - 1].tries >= 3) ? i : top), 0);
  return { days, open: Number.isFinite(d.open) ? num(d.open) : before, told: Array.isArray(d.told) ? d.told : [], tail: num(d.tail) };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const isOpen = (i) => i <= save.open || save.days[i].won || save.days[i - 1].won;
function keep() {
  write(`${SLUG}:week`, save);
  const n = save.days.filter((d) => d.won).length;
  if (n) write(`arcade:record:${SLUG}`, { label: `${n}日 にげきった${save.tail ? `・${save.tail}m先の影を ふんだ` : ''}`, updatedAt: Date.now() });
}

/* ---- いまの日 ---- */
let i = 0;
let g = null;
let v = null;
let ground = null;
let px = 1;
let now = 0;
let acc = 0;
let ready = false; // うごきだすまで日はしずまない
let ended = false;
let pops = [];
let flash = 0;
let hush1 = 0;
let still = 0; // ふまれた しゅんかんは少し止まる
let steps = new Map();
let beat = 0;
let bell = 0;
let rolling = false;
let tape = null;
const rewatch = rewatcher($('rewatch'));

function begin(n) {
  i = n;
  $('sheet').hidden = $('end').hidden = true;
  rewatch.stop();
  $('end').classList.remove('replaying');
  tape = recorder();
  app.dataset.screen = 'play';
  px = Math.min(2, devicePixelRatio || 1);
  g = start(n, { wide: innerWidth > innerHeight, seed: 1 + Math.floor(Math.random() * 9999) });
  ready = ended = false;
  pops = [];
  steps = new Map();
  flash = still = acc = beat = 0;
  stick = null;
  held.clear();
  tell('');
  $('redo').hidden = true;
  fit();
  $('clock').querySelector('span').textContent = `${hhmm(endOf(DAYS[n]))}まで`;
  quota();
  cv.focus({ preventScroll: true });
  sfx.wake();
  if (g.day.night) sfx.song();
  if (!save.told.includes('run')) FirstHand.show({ at: () => {
    const [x, y] = at(v, you(g).x, you(g).y);
    return [{ x: x + 10, y: y + 60 }, { x: x + 90, y: y + 10 }];
  }, text: matchMedia('(pointer: coarse)').matches ? 'なぞった ほうへ 走る' : '押した ほうへ 走る', side: 'down' });
  $('live').textContent = `${DAYS[n].name}。鬼は${nameOf(g.oni.id)}。`;
}
function fit() {
  if (!g) return;
  const W = innerWidth;
  const H = innerHeight;
  cv.width = Math.round(W * px);
  cv.height = Math.round(H * px);
  v = frameOf(g.day, W, H, 60, 12);
  ground = field(g.day, v, px, i + 1);
}
addEventListener('resize', fit);

/** 鬼でいていい秒を、時計の下に小さく。 */
function quota() {
  const s = seconds(g);
  const limit = g.day.limit;
  const text = ready ? `鬼 ${s}秒／${limit}秒まで` : `鬼でいていいのは あわせて ${limit}秒`;
  if ($('quota').textContent !== text) $('quota').textContent = text;
  $('quota').classList.toggle('over', s > limit);
  // こえてしまっても、遠くの影をふめば もどせる。やりなおしてもよい
  $('redo').hidden = !(ready && !ended && s > limit);
  if (ready && !ended && s > limit) once('over', '5mより遠くの影を ふむと、秒が へる', 4.5);
}

/* ---- はじめてのことだけ、その場で1行 ---- */
function tell(text, hold = 3.4) {
  $('say').textContent = text;
  hush1 = hold;
}
function once(id, text, hold) {
  if (save.told.includes(id)) return false;
  if (hush1 > 0.6 && $('say').textContent) return false;
  save.told.push(id);
  keep();
  tell(text, hold);
  return true;
}
function teach() {
  const me = you(g);
  if (g.day.me) {
    if (g.oni === me && me.count <= 0 && once('slow', 'おいつけない。だれかの影が のびてくる所で 待つ', 5)) return;
    if (g.t > 0.4) once('turtle', 'きょうのあなたは部長。とてもおそい', 3.4); if (g.t > 5) once('last', 'さいごに鬼でも、だいじょうぶな日', 3.4);
  }
  if (g.oni === me) {
    if (me.count <= 0 && !g.day.me) once('chase', 'だれかの影を ふみにいく', 3.6);
    return;
  }
  if (g.t > 0.4) once('mine', '黄色いふちがあなたの影', 3.4);
  if (g.t > 4.2) once('flee', '赤い つのの鬼に影を ふまれないように', 4);
  if (me.hidden) once('hide', `日かげに かくせるのは ${HIDE}秒まで`, 4);
  if (g.oni.id === 'kame' && g.t > 1) once('kame', '部長の上に 影を のせると、鬼になる', 4);
  if (g.day.panes && g.t > 1) once('panes', '窓の照りかえしの中では、影が2本になる', 4.5);
  if (bellAt(g.day, g.t)) once('train', '電車が 通るあいだ、影が1本ふえて まわる', 4.5);
  if (g.day.night && g.t > 1) once('lamp', '街灯の影は街灯の はんたいへ のびる', 4);
}

/* ---- できごと ---- */
function happened(e) {
  const [x, y] = at(v, e.x, e.y);
  const mine = e.id === 'you';
  if (e.why === 'hide') pops.push({ x, y: y - 40, text: 'かくれすぎ！', t: 0, mine });
  else {
    const by = g.all.find((p) => p.id === e.by);
    const [bx, by2] = at(v, by.x, by.y);
    pops.push({ x: bx, y: by2, text: e.back ? `${Math.floor(e.far)}m先！ −${e.back}秒` : 'ふんだ！', t: e.back ? -0.5 : 0, mine: mine || e.by === 'you', ring: true });
  }
  if (mine) {
    sfx.mine();
    flash = 1;
    still = 0.5;
    try {
      navigator.vibrate?.(60);
    } catch {
      /* ふるえない機械もある */
    }
  } else if (e.by === 'you') {
    sfx.got();
    still = 0.35;
  } else sfx.step_on();
  if (mine) $('live').textContent = '影をふまれた。あなたが鬼。';
}
const word = (text, x, y, size, col, edge = INK) => {
  c.font = `400 ${size}px 'Kage', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.26;
  c.strokeStyle = edge;
  const w = c.measureText(text).width / 2 + 8;
  const X = Math.max(w, Math.min(innerWidth - w, x));
  c.strokeText(text, X, y);
  c.fillStyle = col;
  c.fillText(text, X, y);
};

/* ---- 走る向き ---- */
let stick = null; // 指: { x0, y0, x, y } / マウス: { mouse, x, y }
const held = new Set();
const ARROWS = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };
function wish() {
  let x = 0;
  let y = 0;
  for (const k of held) {
    x += ARROWS[k][0];
    y += ARROWS[k][1];
  }
  let k = 1;
  if (!x && !y && stick) {
    const [mx, my] = stick.mouse ? at(v, you(g).x, you(g).y) : [stick.x0, stick.y0];
    x = stick.x - mx;
    y = stick.y - my;
    const far = Math.hypot(x, y);
    if (far < (stick.mouse ? 9 : 7)) return { x: 0, y: 0 };
    k = Math.min(1, far / 30);
  }
  if (!x && !y) return { x: 0, y: 0 };
  const p = push(x, y);
  const m = Math.hypot(p.x, p.y);
  return { x: (p.x / m) * k, y: (p.y / m) * k };
}
cv.addEventListener('pointerdown', (e) => {
  if (!g || ended) return;
  e.preventDefault();
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても動く */
  }
  stick = { id: e.pointerId, mouse: e.pointerType === 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', (e) => {
  if (!stick || stick.id !== e.pointerId) return;
  stick.x = e.clientX;
  stick.y = e.clientY;
  // 指が遠くへ行ったら、まん中がついてくる
  const d = Math.hypot(stick.x - stick.x0, stick.y - stick.y0);
  if (d > 52) {
    stick.x0 = stick.x - ((stick.x - stick.x0) / d) * 52;
    stick.y0 = stick.y - ((stick.y - stick.y0) / d) * 52;
  }
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => stick?.id === e.pointerId && (stick = null));
const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
addEventListener('keydown', (e) => {
  if (keyOf(e) === 'm') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || ended || !$('sheet').hidden) return;
  if (ARROWS[keyOf(e)]) {
    e.preventDefault();
    held.add(keyOf(e));
  } else if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') e.preventDefault();
});
addEventListener('keyup', (e) => held.delete(keyOf(e)));
addEventListener('blur', () => {
  held.clear();
  stick = null;
});

/* ---- 1こま ---- */
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - now);
  now = t;
  if (app.dataset.screen !== 'play' || !g || !v) return;
  if (rewatch.on) return rewatch.frame(dt); // 広場は結果の下にかくれている
  const w = wish();
  if (!ready && !ended && (w.x || w.y)) {
    ready = true;
    FirstHand.hide();
    if (!save.told.includes('run')) save.told.push('run');
  }
  if (ready && !g.over && still <= 0) {
    acc += dt;
    while (acc >= 1 / 60 && !g.over) {
      tick(g, 1 / 60, w);
      tape.note(g);
      acc -= 1 / 60;
    }
    for (const e of g.events.splice(0)) happened(e);
    teach();
    for (const p of g.all) {
      const n = Math.floor(p.step / 0.87);
      if (p.pace && steps.get(p.id) !== n && steps.has(p.id)) sfx.step(p.id === 'you');
      steps.set(p.id, n);
    }
    if (g.day.rail) {
      const ding = bellAt(g.day, g.t) ? 1 + Math.floor(g.t / 0.42) : 0;
      if (ding && ding !== bell) sfx.bell(ding);
      bell = ding;
      const q = trainAt(g.day, g.t);
      if (q && !rolling) sfx.train();
      rolling = !!q;
    }
    const left = LENGTH - g.t;
    const b = g.oni.count > 0 ? 100 + Math.ceil(g.oni.count / 0.55) : left < 6 ? Math.ceil(left) : 0;
    if (b && b !== beat) b > 100 ? sfx.count(b) : sfx.tick();
    beat = b;
  }
  still = Math.max(0, still - dt);
  if (hush1 > 0 && (hush1 -= dt) <= 0) $('say').textContent = '';
  if (g.over && !ended) finish();
  const min = clock(g);
  $('clock').querySelector('b').textContent = hhmm(min);
  $('clock').style.setProperty('--gone', (g.t / LENGTH).toFixed(3));
  $('clock').classList.toggle('late', LENGTH - g.t < 12);
  quota();

  const me = you(g);
  let mark = '#ffe100';
  if (g.oni !== me && !ended && g.oni.count <= 0) {
    const near = open(g, me, 0.5).reduce((m, s) => Math.min(m, Math.hypot(s.x - g.oni.x, s.y - g.oni.y)), 9);
    if (near < 2.2) mark = Math.sin(t * 22) > 0 ? '#ff4a2e' : '#ffe100';
  }
  paint(c, g, v, ground, { t, mark, px });
  const S = Math.max(20, v.s * 0.72);
  for (const p of g.all) {
    const [x, y] = headOf(v, p);
    if (p === g.oni && p.count > 0 && ready) word(['', 'いーち', 'にーい', 'さーん'][Math.min(3, Math.ceil(((p.pace ? COUNT : 0.4) - p.count + 0.01) / 0.74))] ?? '', x, y - 14, S * 0.9, CREAM);
    else if (p === g.oni && p === me && !ended) word('鬼', x, y - 14, S * 0.95, '#ffffff', '#d3301f');
    else if (p !== g.oni && p.hidden && p.hide < HIDE - 0.4 && !ended) word(String(Math.max(1, Math.ceil(p.hide))), x, y - 12, p === me ? S * 1.5 : S * 0.85, p === me ? '#ffe100' : CREAM);
    else if (!ready && p === g.oni) word('鬼', x, y - 14, S * 1.1, '#ffffff', '#d3301f');
    else if ((!ready || g.day.me) && p === me && !ended) word('あなた', x, y - 14, S * 0.9, '#ffe100');
  }
  // 照りかえしの日のはじめは、どれが2本めの影かを、その影の先で言う
  if (g.day.panes && g.t < 7 && !ended) {
    // あなたが光の外なら、光の中にいる ほかの子の影で
    for (const p of g.all) {
      const s = shadowsOf(g, p)[1];
      const [ex, ey] = [p.x + s.dx * s.len * 0.8, p.y + s.dy * s.len * 0.8];
      if (!lit(g, 1, ex, ey) || !lit(g, 1, p.x, p.y)) continue;
      word('2本めの影', ...at(v, ex, ey), S * 0.8, p === me ? '#ffe100' : CREAM);
      break;
    }
  }
  pops = pops.filter((q) => (q.t += dt) < 1.1);
  for (const q of pops) {
    const k = Math.min(1, 0.5 + Math.max(0, q.t) * 6);
    if (q.ring && q.t > 0) {
      c.strokeStyle = q.mine ? '#ffe100' : CREAM;
      c.lineWidth = 4 * (1.1 - q.t);
      c.beginPath();
      c.ellipse(q.x, q.y, 14 + q.t * 70, (14 + q.t * 70) * 0.8, 0, 0, 7);
      c.stroke();
    }
    word(q.text, q.x, q.y + (q.ring ? 26 : 0), (q.mine ? S * 1.35 : S * 0.9) * k, q.mine ? '#ffe100' : CREAM);
  }
  if (flash > 0) {
    flash -= dt * 3;
    c.fillStyle = `rgba(226,64,47,${Math.max(0, flash) * 0.28})`;
    c.fillRect(0, 0, innerWidth, innerHeight);
  }
  if (stick && !stick.mouse && !ended) {
    c.strokeStyle = 'rgba(255,246,220,.75)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(stick.x0, stick.y0, 34, 0, 7);
    c.stroke();
    c.fillStyle = 'rgba(255,246,220,.75)';
    c.beginPath();
    c.arc(stick.x, stick.y, 13, 0, 7);
    c.fill();
  }
}

/* ---- おわり ---- */
function ribbon() {
  const a = g.day.night ? 1020 : g.day.from;
  const list = spans(g);
  const x = (t) => (t / LENGTH) * 440;
  // 名前は、帯に収まるだけ。さいごの鬼の名前は、いつも右はしに。となりと重なる名前は出さない
  const wide = (s) => [...nameOf(s.id)].length * 15 + 8;
  const end = list.at(-1);
  const bar = list
    .map((s) => {
      const [from, to] = [x(s.from), x(s.to)];
      const mid = (from + to) / 2;
      const box = `<rect x="${from.toFixed(1)}" y="20" width="${Math.max(1.5, to - from).toFixed(1)}" height="30" fill="${COLOUR[s.id]}"/>`;
      if (s === end) return `${box}<text x="440" y="70" text-anchor="end">${nameOf(s.id)}</text>`;
      return to - from > 58 && mid + wide(s) / 2 < 440 - wide(end) ? `${box}<text x="${mid.toFixed(1)}" y="70" text-anchor="middle">${nameOf(s.id)}</text>` : box;
    })
    .join('');
  return `<svg viewBox="0 0 440 76" role="img" aria-label="${list.map((s) => `${nameOf(s.id)} ${Math.ceil(s.to - s.from)}秒`).join('、')}"><g font-family="Kage, sans-serif" font-size="15" fill="#fff6dc"><text x="0" y="13">だれが鬼だったか（黄色が あなた）</text><text x="440" y="13" text-anchor="end">${hhmm(a)}から ${hhmm(clock(g))}</text>${bar}</g></svg>`;
}
function why() {
  const last = g.log.at(-1);
  const me = you(g);
  if (won(g)) {
    const best = g.log.filter((e) => e.by === 'you').sort((a, b) => b.far - a.far)[0];
    if (best) return `あなたが ふんだ ${nameOf(best.id)}の影は、足もとから ${metres(best.far)}m 先だった。${me.back ? `遠くの影で ${me.back}秒 もどした。` : ''}`;
    return me.was ? '' : 'いちども 鬼に ならなかった。';
  }
  if (last.why === 'hide') return `${hhmm(last.at)}、日かげに ${HIDE}秒より 長く いて、鬼になった。`;
  if (last.why === 'step') return `${hhmm(last.at)}、${nameOf(last.by)}に ふまれた。足もとから ${metres(last.far)}m 先の影だった。`;
  return 'だれの影も ふめないまま、日が くれた。';
}
function finish() {
  ended = true;
  stick = null;
  tell('');
  FirstHand.hide();
  $('redo').hidden = true;
  const ok = passed(g);
  const s = seconds(g);
  const limit = g.day.limit;
  const d = save.days[i];
  d.tries++;
  const old = d.best === null ? null : Math.ceil(d.best);
  if (won(g)) d.best = d.best === null ? s : Math.min(d.best, s);
  if (ok) {
    d.won = true;
  }
  // 3回あそべば、だめでも つぎの日へ行ける。1つの日で止まったままにしない
  if (ok || d.tries >= 3) save.open = Math.max(save.open, Math.min(DAYS.length - 1, i + 1));
  const tail = Math.round(Math.max(0, ...g.log.filter((e) => e.by === 'you').map((e) => e.far)));
  save.tail = Math.max(save.tail, tail);
  keep();
  if (ok) sfx.win();
  const title = ok ? praise(s) : won(g) ? '鬼が 長すぎた' : 'あしたの鬼はあなた';
  $('endTitle').textContent = title;
  $('endSec').textContent = s;
  const record = won(g) && old !== null && s < old;
  const best = d.best === null ? '' : record ? `この日の 新記録（前は ${old}秒）` : `いままでで いちばん短くて ${Math.ceil(d.best)}秒`;
  // 鬼で終わった回のほうが みじかいとき、数字が かわらないわけを言う
  const lost = !won(g) && d.best !== null && s < d.best ? '鬼で 終わった回は入らない' : '';
  const goal = ok ? '' : g.day.me ? `めあては あわせて ${limit}秒まで` : i + 1 === DAYS.length || isOpen(i + 1) ? `めあては鬼で終わらず ${limit}秒まで` : won(g) ? `${limit}秒までなら、つぎの日へ` : `鬼で終わらず ${limit}秒までなら、つぎの日へ`;
  $('endBest').textContent = [best, lost, goal].filter(Boolean).join('\n');
  $('endLine').textContent = why();
  $('score').innerHTML = ribbon();
  const next = ok && i + 1 < DAYS.length;
  $('on').textContent = next ? 'つぎの日へ' : ok ? 'さいしょの日へ' : 'もう一度';
  $('on').onclick = () => begin(next ? i + 1 : ok ? 0 : i);
  const pass = !ok && i + 1 < DAYS.length && isOpen(i + 1);
  $('again').hidden = !ok && !pass;
  $('again').textContent = pass ? 'つぎの日へ' : 'もう一度';
  $('again').onclick = () => begin(pass ? i + 1 : i);
  $('live').textContent = `${title} 鬼だったのは${s}秒。${$('endBest').textContent} ${$('endLine').textContent}`;
  paint(c, g, v, ground, { t: now, px });
  const image = photo(ok);
  const clip = tape.clip();
  const [day, seed] = [g, i + 1];
  setTimeout(() => {
    if (!ended || g !== day) return;
    $('end').classList.toggle('replaying', !!clip);
    $('end').hidden = false;
    if (clip) rewatch.start(day, clip, px, seed);
  }, 900);
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `影ふみ「${DAYS[i].name}」\n鬼だったのは ${s}秒\n${title}${tail ? `・${tail}m先の影を ふんだ` : ''}\n${ok ? '夕方は、にげても影がつかまる。' : '影がのびるまで、待てばよかった。'}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
/** 送る絵: さいごの しゅんかんの広場。 */
function photo(ok) {
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const p = q.getContext('2d');
    const day = start(i, { wide: true }).day;
    const big = frameOf(day, 1280, 800, 20, 90);
    // たて長で遊んだ人の広場も、よこ長に折りかえして見せる
    const flip = g.day.w > g.day.h ? g : turnedGame(day);
    paint(p, flip, big, field(day, big, 1, i + 1), { px: 1 });
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.fillStyle = INK;
    p.fillRect(0, 700, 1280, 100);
    let x = 40;
    for (const s of spans(g)) {
      const w = ((s.to - s.from) / LENGTH) * 760;
      p.fillStyle = COLOUR[s.id];
      p.fillRect(x, 730, Math.max(2, w), 40);
      x += w;
    }
    p.font = "400 40px 'Kage', sans-serif";
    p.textBaseline = 'middle';
    p.fillStyle = ok ? '#ffe100' : CREAM;
    p.fillText(`鬼だったのは ${seconds(g)}秒`, 830, 752, 420);
    return q.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}
function turnedGame(day) {
  const all = g.all.map((p) => ({ ...p, x: p.y, y: p.x, vx: p.vy, vy: p.vx }));
  const h = start(i, { wide: true });
  h.t = LENGTH - 0.02;
  h.all = all;
  h.oni = all[g.all.indexOf(g.oni)];
  h.oni.count = 1;
  h.day = day;
  tick(h, 0.02);
  return h;
}

/* ---- 札 ---- */
function card(html, wire) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  wire?.();
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
$('goList').onclick = () =>
  card(
    `<h2 id="cardTitle">日を えらぶ</h2><div class="days">${DAYS.map((day, n) => {
      const d = save.days[n];
      return `<button class="day${d.won ? ' done' : ''}" data-i="${n}"${isOpen(n) ? '' : ' disabled'}><b>${day.name}</b><span>${d.won ? (d.best ? `鬼だったのは ${Math.ceil(d.best)}秒` : 'いちども 鬼に ならず') : isOpen(n) ? `${day.kids.length}人と・鬼は${day.limit}秒まで` : 'まえの日を クリアすると'}</span></button>`;
    }).join('')}</div><button class="btn" data-close>とじる</button>`,
    () => $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i)))),
  );
$('goHelp').onclick = () =>
  card(`<h2 id="cardTitle">遊び方</h2><ul><li>影を ふまれた人がつぎの鬼。日が しずんだとき 鬼だった人の 負け。</li><li>鬼だった時間はみじかいほど よい。</li><li>鬼になったら、数えたあと、だれかの影を ふみにいく。</li><li>影は 太陽の はんたいへ のびる。日が ひくくなるほど、長くなる。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul><li>5mより 遠くの影の先を ふむと、鬼だった秒が へる（1mにつき 1秒、8秒まで）。</li><li>日ごとの 秒数（10〜30秒）までで にげきると、つぎの日が ひらく。3回 あそんでも ひらく。</li><li>ふみかえしは なし。</li><li>木や 小屋の影に 入ると、自分の影は きえる。でも、${HIDE}秒まで。</li><li>影は壁に あたると 壁を のぼる。のぼった影は ふめない。</li><li>窓の照りかえしや 電車の明かりで、影が2本に なることもある。どちらを ふまれても鬼。</li><li class="keys">キーボードは矢印キーで 走る。</li></ul></details><button class="btn" data-close>とじる</button>`);
const nextDay = () => Math.max(0, save.days.findIndex((d, n) => !d.won && isOpen(n)));
$('go').onclick = () => begin(nextDay());
function title() {
  app.dataset.screen = 'title';
  g = null;
  rewatch.stop();
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const n = nextDay();
  $('goNote').textContent = `${n ? `${DAYS[n].name}・` : ''}鬼は ${DAYS[n].limit}秒まで`;
}
$('home').onclick = title;
$('redo').onclick = () => begin(i);
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  shown();
}
function shown() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
shown();
title();
requestAnimationFrame(frame);
