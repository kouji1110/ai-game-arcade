import { SANS, blackboard, box, bubble, hall, label, person, shelf } from './draw.js';
import { ARRIVE_WAIT, AXIS_NAME, EVENTS, EYE, FEATURES, NIGHTS, NUMS, TICKETS, bestLook, dark, habit, left, nightOf, open, press, sayHabit, step } from './logic.js';
import { sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'gesokuban';
const KEY = `${SLUG}:nights`;
const app = $('app');
const cv = $('floor');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/* ---- 記録 ---- */
const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* 記録なしで遊べる */
  }
};
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  let d = {};
  try {
    d = JSON.parse(read(KEY)) ?? {};
  } catch {
    /* はじめから */
  }
  return { nights: (Array.isArray(d.nights) ? d.nights : []).slice(0, 99).map((n) => ({ won: n?.won === true, clean: n?.clean === true, best: num(n?.best), tries: num(n?.tries) })), rules: d.rules === true };
})();
const oldBest = num(parseInt(read(`${SLUG}:best`) || '0', 10)); // 前の下足番の「さいこう 点」。消さない
const night = (i) => save.nights[i] ?? { won: false, clean: false, best: 0, tries: 0 };
const isOpen = (i) => i === 0 || night(i).won || night(i - 1).won || night(i - 1).tries >= 2;
const wins = () => save.nights.filter((n) => n?.won).length;
function keep() {
  for (let i = 0; i < save.nights.length; i++) save.nights[i] ??= night(i);
  write(KEY, JSON.stringify(save));
  const won = wins();
  if (!won) return;
  const clean = save.nights.filter((n) => n.clean).length;
  const label = won > NIGHTS.length ? `${won}晩つとめた・まちがいなし ${clean}晩` : `${NIGHTS.length}晩のうち ${won}晩・まちがいなし ${clean}晩`;
  write(`arcade:record:${SLUG}`, JSON.stringify({ label, updatedAt: Date.now() }));
}
sound.on = read(`${SLUG}:muted`) !== '1';

/* ---- いまの晩 ---- */
let no = 0;
let w = open(nightOf(0), 1);
let on = false; // 開店している
let looks = []; // 箱の見た目
let movers = []; // 帰る人、風呂へ行く人
let pops = [];
let clock = 0;
let dim = 0;
let sway = 0;
let shake = 0;
let run = 0; // つづけて返せた数
let cursor = -1;
let closing = 0;
let hint = '';
let told = { text: '', left: 0 }; // まちがいのわけを、足もとに出す
let beat = 0; // 客が自分で入れたあと、見る間だけ時を止める

const seedNow = () => Math.floor(Math.random() * 1e6) + 1;
function set(i, seed = seedNow()) {
  no = i;
  w = open(nightOf(i), seed);
  on = false;
  looks = w.boxes.map((b) => ({ n: b.n, open: 0, to: 0, show: null, glow: 0, bad: false, shake: 0, hold: 0 }));
  movers = [];
  pops = [];
  dim = 0;
  run = 0;
  closing = beat = 0;
  told = { text: '', left: 0 };
  cursor = -1;
  hint = '';
  app.dataset.screen = 'play';
  $('where').textContent = [w.night.name, ...w.night.events.map((e) => EVENTS[e].name)].join('・');
  hud();
  layout();
  board();
}
function hud() {
  $('fuda').innerHTML = Array.from({ length: TICKETS }, (_, i) => `<i class="${i < w.tickets ? '' : 'gone'}">湯</i>`).join('');
  $('fuda').setAttribute('aria-label', `入浴券、あと${w.tickets}枚`);
  $('rest').textContent = `あと${left(w)}人`;
}
/** 開店の前の、今夜の知らせ。何も起きない夜は、すぐ開ける。 */
function board() {
  const n = w.night;
  if (!n.events.length) {
    $('sheet').hidden = true;
    on = true;
    return;
  }
  const lines = n.events.map((e) => EVENTS[e].note);
  $('card').className = '';
  $('card').innerHTML = `<h2 id="cardTitle">${n.name}</h2>
    <ul class="chalk">${lines.map((l) => `<li>${l.replace('|', '<br />')}</li>`).join('')}</ul>
    <p class="count">客は${n.n}人。箱は${n.boxes}個。さて、何を目印にしまう？</p>
    <button class="btn main" data-do="open">開店</button>`;
  $('sheet').hidden = false;
  $('card').querySelector('button').focus({ preventScroll: true });
}

/* ---- 画面の大きさ ---- */
let V = {};
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  const rows = w.night.boxes / 4;
  const wide = vw > vh * 1.05;
  let stage;
  let cab;
  if (wide) {
    const cw = Math.min((vw * 0.54) / 4, ((vh - 28) / rows) * 1.3);
    const ch = Math.min((vh - 28) / rows, cw * 1.05);
    cab = { cw, ch, x: vw - cw * 4 - 12, y: (vh - ch * rows) / 2 };
    stage = { w: cab.x - 12, h: vh };
  } else {
    const cw = (vw - 16) / 4;
    const ch = Math.min(cw * 1.14, (vh - (vh < 660 ? 262 : 250)) / rows);
    cab = { cw, ch, x: 8, y: vh - ch * rows - Math.max(8, Math.min(14, vh * 0.012)) };
    stage = { w: vw, h: cab.y - 12 };
  }
  const small = !wide && vh < 660; // 背の低いスマホでは入浴券を上の段に入れて、人を大きく
  app.classList.toggle('small', small);
  const k = clamp(Math.min((stage.h - 34 - (small ? 64 : 98)) / 204, stage.w / 372), 0.5, wide ? 1.5 : 1.25);
  const floor = stage.h - (wide ? Math.max(34, (stage.h - 215 * k - 110) * 0.35) : 34);
  app.classList.toggle('wide', wide);
  app.style.setProperty('--stage', `${stage.w}px`);
  V = { vw, vh, px, rows, wide, cab, stage, k, floor, inX: stage.w * 0.25, outX: [0.56, 0.75, 0.9].map((q) => stage.w * q), outS: [1, 0.78, 0.62], door: stage.w - 40 * k };
}
addEventListener('resize', layout);
const rectOf = (i) => ({ x: V.cab.x + (i % 4) * V.cab.cw, y: V.cab.y + Math.floor(i / 4) * V.cab.ch, w: V.cab.cw, h: V.cab.ch });

/* ---- 起きたこと ---- */
function reveal(i, show, hold, glow, bad) {
  Object.assign(looks[i], { to: 1, show: { ...show, t: 0 }, hold, glow, bad });
}
const pop = (x, y, text, color, size = 22) => pops.push({ x, y, text, color, size, t: 0 });
function hear(e) {
  const i = e.box ? e.box.n - 1 : -1;
  const r = i >= 0 ? rectOf(i) : null;
  switch (e.k) {
    case 'come':
      sfx.come();
      break;
    case 'in':
      sfx.put();
      reveal(i, { mode: 'in', g: e.g, shoe: e.g.shoe }, e.chosen ? 0.95 : 4.6, 1, !e.chosen); // 自分で入れた客は、だれだったかを長めに見せる
      movers.push({ g: e.g, kind: 'in', t: 0, life: 0.95 });
      looks[i].self = !e.chosen;
      if (!e.chosen) {
        beat = 1.3;
        looks[i].shake = 0.7;
      }
      break;
    case 'eye':
      sfx.eye();
      break;
    case 'up':
      sway = 1;
      break;
    case 'ok':
      run++;
      sfx.ok(run - 1);
      reveal(i, { mode: 'ok', shoe: e.g.shoe }, 0.5, 1, false);
      movers.push({ g: e.g, kind: 'ok', t: 0, life: 0.95 });
      pop(r.x + r.w / 2, r.y + r.h * 0.42, run > 2 ? `${run}人つづけて` : `+${e.pts}`, '#ffe500', run > 2 ? 18 : 24);
      break;
    case 'miss':
      run = 0;
      sfx.miss();
      shake = 1;
      looks[i].shake = 1;
      reveal(i, { mode: 'miss', shoe: e.shoe }, 0.8, 1, true);
      pop(r.x + r.w / 2, r.y + r.h * 0.3, 'ちがう靴', '#ffffff', 20);
      told = { text: `${NUMS[e.box.n]}番はべつの人の靴。入浴券が1枚へった`, left: 1.9 };
      break;
    case 'late':
      run = 0;
      sfx.miss();
      shake = 1;
      movers.push({ g: e.g, kind: 'late', t: 0, life: 1.1 });
      reveal(i, { mode: 'miss', shoe: e.g.shoe }, 1.9, 0.7, true);
      told = { text: `待たせすぎた。この人の靴は${NUMS[e.box.n]}番だった`, left: 1.9 };
      break;
    case 'over':
      closing = 1.3;
      if (e.won) sfx.win();
      else sfx.lose();
      break;
  }
}
function tap(i) {
  if (!on || w.over || !w.boxes[i]) return;
  const r = press(w, w.boxes[i]);
  if (r === 'no') {
    looks[i].shake = 0.5;
    if (w.arrival && w.boxes[i].who) hint = '番号の出ている箱が空いている箱';
    return;
  }
  drain();
  hud();
}
function drain() {
  const es = w.events.splice(0);
  for (const e of es) hear(e);
  if (es.some((e) => e.k === 'late' || e.k === 'over')) hud();
}

/* ---- 1コマ ---- */
let before = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - before) / 1000 || 0);
  before = now;
  if (app.dataset.screen !== 'play') return;
  clock += dt;
  const stop = !$('sheet').hidden;
  if (on && !stop) {
    const was = dark(w);
    if (beat > 0) beat -= dt;
    else step(w, dt);
    drain();
    if (dark(w) !== was) (was ? sfx.light : sfx.dark)();
    if (closing > 0 && (closing -= dt) <= 0) result();
  }
  const dk = on && dark(w) && !w.over ? 1 : 0;
  dim += (dk - dim) * Math.min(1, dt * (dk ? 14 : 5));
  sway = Math.max(0, sway - dt * 1.4);
  shake = Math.max(0, shake - dt * 3);
  told.left -= dt;
  for (const l of looks) {
    if (l.show) l.show.t += dt;
    if (l.to && (l.hold -= dt) <= 0) l.to = 0;
    l.open += (l.to - l.open) * Math.min(1, dt * (l.to ? 18 : 12));
    if (!l.to && l.open < 0.03) {
      l.open = 0;
      l.show = null;
    }
    l.glow = Math.max(0, l.glow - dt * 1.3);
    l.shake = Math.max(0, l.shake - dt * 2.4);
  }
  for (const m of movers) m.t += dt;
  movers = movers.filter((m) => m.t < m.life);
  for (const p of pops) p.t += dt;
  pops = pops.filter((p) => p.t < 0.95);
  paint();
}

function paint() {
  const c = cx;
  const { stage, floor, k } = V;
  c.setTransform(V.px, 0, 0, V.px, 0, 0);
  c.fillStyle = '#3a1a2e';
  c.fillRect(0, 0, V.vw, V.vh);
  if (shake > 0 && !calm.matches) c.translate(Math.sin(shake * 50) * 4 * shake, 0);
  const ev = w.night.events;
  // はじめの晩だけ、何をするかを出す（そのあいだ、待ち時間の帯はかくす）
  let help = '';
  if (on && no === 0 && !w.over) {
    if (hint) help = hint;
    else if (w.arrival?.eye) help = 'ほかの箱を押せば、まだ間に合う';
    else if (w.queue.length && w.done < 2) help = 'この人の靴を入れた箱は？';
    else if (w.arrival && w.log.length < 2) help = '番号の出ている箱を押すと、しまえます';
    else if (w.log.length === 3 && !w.queue.length) help = '似た服を近くに集めると、思い出しやすい';
    else if (w.log.length === 5 && !w.queue.length) help = '左上の「湯」は、まちがえると1枚へります';
    if (w.log.length > 1) hint = '';
  }
  if (told.left > 0) help = told.text;
  if (beat > 0 && w.log.length) help = `「客」の紙＝自分で${NUMS[w.log.at(-1).box.n]}番へ入れた靴`;
  c.save();
  c.beginPath();
  c.rect(0, 0, stage.w, stage.h);
  c.clip();
  hall(c, stage.w, stage.h, floor, k, clock, { ame: ev.includes('ame'), sway });
  const top = floor - 208 * k;
  const signs = ev.map((e) => EVENTS[e].name);
  const by = V.wide && stage.h > 500 ? 100 : 92;
  if (signs.length && top - by > signs.length * 24 * 0.9 + 14) blackboard(c, stage.w / 2, by, signs, 0.9);
  if (dim > 0.02) {
    c.fillStyle = `rgba(12,9,30,${dim * 0.86})`;
    c.fillRect(0, 0, stage.w, stage.h);
  }
  const dkk = dim;
  const steamy = ev.includes('yuge');
  // 靴をあずけた人は、奥を通って風呂へ
  for (const m of movers) {
    if (m.kind !== 'in') continue;
    const u = m.t / m.life;
    person(c, m.g, V.inX + (V.door - V.inX) * ease(u * 0.9), floor - 8 * k, k * (1 - 0.28 * u), { shoes: false, walk: m.t * 2, alpha: 1 - Math.max(0, (u - 0.7) / 0.3), dark: dkk });
  }
  // 上がってきた人（うしろから描く）
  for (let i = w.queue.length - 1; i >= 0; i--) {
    const q = w.queue[i];
    q.x ??= V.door;
    q.s ??= 0.6;
    q.age = (q.age || 0) + 1;
    const to = V.outX[i];
    q.x += (to - q.x) * 0.16;
    q.s += (V.outS[i] - q.s) * 0.16;
    const sad = q.left / q.max < 0.3;
    person(c, q.g, q.x, floor, q.s * k, { shoes: false, hot: true, mood: sad ? 'sad' : 'neutral', walk: Math.abs(to - q.x) > 4 ? clock : 0, alpha: Math.min(1, q.age / 8), dark: dkk, steam: steamy, t: clock });
  }
  // 来た人
  if (w.arrival) {
    const a = w.arrival;
    const u = ease(a.t / 0.42);
    person(c, a.g, -50 * k + (V.inX + 50 * k) * u, floor, k, { shoes: true, walk: a.t < 0.42 ? a.t : 0, dark: dkk });
  }
  // 帰る人
  for (const m of movers) {
    if (m.kind === 'in') continue;
    const u = m.t / m.life;
    const go = Math.max(0, (u - 0.45) / 0.55);
    person(c, m.g, V.outX[0] - go * 20, floor + go * 40 * k, k * (1 + go * 0.25), { shoes: m.kind === 'ok', hot: true, mood: m.kind === 'ok' ? 'happy' : 'angry', bow: m.kind === 'ok' ? Math.sin(Math.min(1, u / 0.5) * Math.PI) * 0.8 : 0, alpha: 1 - go, dark: dkk });
  }
  const say = 15 * clamp(k, 0.95, 1.15);
  const up = floor - 206 * k;
  if (w.arrival?.eye) bubble(c, `${NUMS[w.arrival.eye.n]}番に入れる`, V.inX, up, say, { max: stage.w, fill: '#ff5a3c', color: '#ffffff' });
  else if (w.arrival && w.arrival.t > 0.3) bubble(c, 'これ、お願い', V.inX, up, say, { max: stage.w, fill: '#ffd98a', left: (w.arrival.left - EYE) / (ARRIVE_WAIT - EYE) });
  const gone = movers.find((m) => m.kind !== 'in' && m.t < 0.8);
  if (gone) bubble(c, gone.kind === 'ok' ? 'ありがとう' : 'もういい！', V.outX[0], up, say, { max: stage.w, fill: gone.kind === 'ok' ? '#ffffff' : '#ff5a3c', color: gone.kind === 'ok' ? '#2c1420' : '#ffffff' });
  else if (w.queue.length) {
    const k2 = w.queue[0].left / w.queue[0].max;
    bubble(c, k2 < 0.3 ? 'ねえ、まだ？' : 'わたしの靴は？', V.outX[0], up, say, { max: stage.w, fill: '#ffe500', left: k2 });
  }
  c.restore();

  // 下駄箱
  const { cab, rows } = V;
  c.fillStyle = '#26101d';
  c.fillRect(cab.x - 5, cab.y - 6, cab.cw * 4 + 10, cab.ch * rows + 12);
  const call = !!w.arrival && on;
  const eye = on && w.arrival?.eye;
  const near = eye ? Math.min(1, 1 - w.arrival.left / EYE) : 0;
  w.boxes.forEach((b, i) => box(c, { ...rectOf(i), ...looks[i], full: !!b.who, self: !!b.who && looks[i].self, cursor: cursor === i, eye: b === eye ? Math.max(0.02, near) : 0, eyeShoe: w.arrival?.g.shoe }, { call, t: clock, dark: dkk > 0.5 }));
  if (dim > 0.02) {
    c.fillStyle = `rgba(12,9,30,${dim * 0.45})`;
    c.fillRect(cab.x - 5, cab.y - 6, cab.cw * 4 + 10, cab.ch * rows + 12);
  }
  if (help) tip(c, help);
  for (const p of pops) {
    const u = p.t / 0.95;
    c.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
    if (p.size) label(c, p.text, clamp(p.x, 60, V.vw - 60), p.y - ease(u) * 22, p.size * (u < 0.12 ? 0.6 + (u / 0.12) * 0.55 : 1), p.color, { edge: '#2c1420' });
    c.globalAlpha = 1;
  }
}
function tip(c, t) {
  bubble(c, t, V.wide ? V.stage.w / 2 : V.vw / 2, V.stage.h - 12, 15, { max: V.wide ? V.stage.w : V.vw, fill: '#2c1420', color: '#ffffff' });
}

/* ---- 結果 ---- */
let last = null;
function summary() {
  const h = habit(w.log, w.night.boxes);
  const look = bestLook(w.back, w.night);
  const mine = sayHabit(h);
  let why = h.kind === 'rule' || h.kind === 'near' ? h.rules[0].ex : '';
  if (h.kind === 'none') why = w.misses + w.late <= 1 ? 'ぜんぶ、覚えていたんですか。' : '目印を1つ決めると、思い出せなくても当てられます。';
  if (!w.won && !why) why = '覚えきれないときは、帽子や服の色で段を分けてみてください。';
  let tipLine = '';
  if (look && new Set(w.back.map((b) => b.g.id)).size >= 5) {
    const a = look[0];
    const z = look[look.length - 1];
    if (z.same - a.same > 0.4) tipLine = `この晩、見分けやすかったのは<b>「${FEATURES[a.feature]}」</b>。<b>「${FEATURES[z.feature]}」</b>は、あまり役に立たなかった。`;
  }
  return { h, mine, why, tipLine };
}
function result() {
  on = false;
  const s = summary();
  const bad = w.misses + w.late;
  const row = { ...night(no) };
  row.tries++;
  const better = w.won && w.score > row.best;
  if (w.won) {
    row.won = true;
    if (bad === 0) row.clean = true;
    if (better) row.best = w.score;
  }
  while (save.nights.length < no) save.nights.push({ won: false, clean: false, best: 0, tries: 0 });
  save.nights[no] = row;
  keep();
  last = { ...s, bad, won: w.won };
  const head = w.won ? (bad ? `${w.night.n}人、みんな帰った。<span class="keep">まちがい${bad}回</span>` : `${w.night.n}人にまちがいなし`) : `店じまい。${w.boxes.filter((b) => b.who).length}人が裸足のまま`;
  const next = isOpen(no + 1);
  $('card').className = 'result';
  $('card').innerHTML = `<h2 id="cardTitle">${head}</h2>
    <canvas id="map" role="img" aria-label="どの箱にだれの靴をしまったかの絵"></canvas>
    <div class="plate"><p class="day">今夜のしまい方</p><p class="mine">${s.mine.replace(/となりへと?/g, '<span class="keep">$&</span>')}</p></div>
    ${s.why ? `<p class="why">${s.why}</p>` : ''}
    ${s.tipLine ? `<p class="why">${s.tipLine}</p>` : ''}
    <div class="row"><button class="btn ${w.won && next ? '' : 'main'}" data-do="again">もう一度</button>${next ? `<button class="btn ${w.won ? 'main' : ''}" data-do="next">${nightOf(no + 1).name}へ</button>` : ''}</div>`;
  $('sheet').hidden = false;
  const m = $('map');
  const cssW = m.clientWidth || 320;
  const rows = w.night.boxes / 4;
  const room = innerWidth > innerHeight ? innerHeight - 60 : innerHeight - ($('card').offsetHeight - m.offsetHeight) - 34;
  const ch = clamp(Math.min((cssW - 10) / 4 / 1.16, (room - 12) / rows), 34, 92);
  const h = ch * rows + 10;
  const px = Math.min(2, devicePixelRatio || 1);
  m.width = Math.round(cssW * px);
  m.height = Math.round(h * px);
  m.style.height = `${h}px`;
  const c = m.getContext('2d');
  c.scale(px, px);
  shelf(c, 5, 5, cssW - 10, h - 10, w.night.boxes, w.log);
  $('live').textContent = `${head.replace(/<[^>]+>/g, '')}。${s.mine}`;
  send();
}
/** 送る絵の右に、大きく書く。1行ずつ */
function habitLines({ kind, rules }) {
  const SIGN = { coat: ['服の色で'], head: ['かぶりもので'], item: ['持ちもので'], hat: ['かぶりものの', 'あるなしで'], bag: ['持ちものの', 'あるなしで'], shoe: ['靴の種類で'] };
  if (kind === 'rule') return [...rules.flatMap((r) => [...SIGN[r.feature], `${AXIS_NAME[r.axis]}を`]), '分ける'];
  if (kind === 'near') return [{ coat: '同じ色の服を', head: '同じかぶりものを', item: '同じ持ちものを', shoe: '同じ靴を' }[rules[0].feature], '近くに', '集める'];
  if (kind === 'one') return [...rules[0].ex.replace('は、', 'は、|').split('|'), 'に決める'];
  if (kind === 'empty') return [`${rules[0].ex}を`, '使わない'];
  return { order: ['来た順に', '左上から'], down: ['来た順に', '左の列から'], back: ['来た順に', '右下から'], next: ['前の人の', 'となりへ'], few: ['まだ', '分からない'], none: ['決まりは', '読みとれず'] }[kind];
}
/** 送る絵: 自分のしまい方が、そのまま写った下駄箱。 */
function photo() {
  const m = document.createElement('canvas');
  m.width = 1280;
  m.height = 800;
  const c = m.getContext('2d');
  c.fillStyle = '#f1dfb6';
  c.fillRect(0, 0, 1280, 800);
  shelf(c, 34, 34, 760, 732, w.night.boxes, w.log);
  const x = 1036;
  label(c, 'わたしのしまい方', x, 110, 40, '#62294a');
  const lines = habitLines(last.h);
  const size = Math.min(lines.length > 4 ? 62 : 80, 416 / Math.max(...lines.map((l) => l.length)));
  lines.forEach((l, i) => label(c, l, x, 200 + size * 0.6 + i * size * 1.22, size, '#2c1420'));
  c.fillStyle = '#ffe500';
  c.fillRect(824, 640, 424, 110);
  label(c, last.won ? (last.bad ? `${w.night.n}人・まちがい${last.bad}` : `${w.night.n}人・まちがいなし`) : `${w.done}人めで店じまい`, x, 698, 40, '#2c1420', { font: SANS });
  return m.toDataURL('image/jpeg', 0.86);
}
function send() {
  if (parent === window) return;
  const text = `下足番「${w.night.name}」${last.won ? `${w.night.n}人に靴を返した・${last.bad ? `まちがい${last.bad}回` : 'まちがいなし'}` : `${w.done}人めで店じまい`}\nわたしのしまい方: ${last.mine}${last.h.rules.length && last.why ? `\n${last.why}` : ''}`;
  let image;
  try {
    image = photo();
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}

/* ---- 操作 ---- */
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  cursor = -1;
  const { cab, rows } = V;
  const col = Math.floor((e.clientX - cab.x) / cab.cw);
  const row = Math.floor((e.clientY - cab.y) / cab.ch);
  if (col >= 0 && col < 4 && row >= 0 && row < rows) tap(row * 4 + col);
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden && $('card').querySelector('[data-do="ok"]')) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') home();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return toggleSound();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const d = /^[0-9]$/.test(e.key) ? Number(e.key) || 10 : 0;
  if (d && !e.repeat) {
    cursor = d - 1;
    return tap(d - 1);
  }
  const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key];
  if (mv || e.key === ' ') e.preventDefault();
  if (mv) {
    if (cursor < 0) cursor = 0;
    else {
      const n = w.night.boxes;
      cursor = Math.abs(mv) === 1 ? Math.floor(cursor / 4) * 4 + ((cursor + mv + 4) % 4) : (cursor + mv + n) % n;
    }
  } else if ((e.key === ' ' || e.key === 'Enter') && cursor >= 0 && !e.repeat && document.activeElement?.tagName !== 'BUTTON') tap(cursor);
});

/* ---- 画面の切りかえ ---- */
function home() {
  on = false;
  $('sheet').hidden = true;
  app.dataset.screen = 'title';
  notes();
}
function current() {
  let i = 0;
  while (i < 98 && night(i).won) i++;
  return isOpen(i) ? i : Math.max(0, i - 1);
}
function notes() {
  $('goNote').textContent = nightOf(current()).name;
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
let after = null;
function rules(then) {
  after = then || null;
  save.rules = true;
  keep();
  $('card').className = '';
  $('card').innerHTML = `<h2 id="cardTitle">遊び方</h2>
    <ol class="how">
      <li>客が来たら、番号の出ている箱を押して靴をしまう。どの箱でもいい</li>
      <li>風呂から上がった人の、靴を入れた箱を押して返す</li>
      <li>まちがえるか、待たせすぎると、入浴券が1枚へる。5枚でおしまい</li>
    </ol>
    <p class="note">20人をぜんぶ覚えるのは、むりです。服の色、帽子、持ちもの……何かを目印にしまう場所を決めておくと、忘れても当てられます。</p>
    <button class="btn main" data-do="ok">${after ? 'はじめる' : 'とじる'}</button>`;
  $('sheet').hidden = false;
  $('card').querySelector('button').focus({ preventScroll: true });
}
function list() {
  after = null;
  const n = Math.max(NIGHTS.length + 1, Math.min(99, current() + 1));
  const from = Math.max(0, n - 12);
  const rows = Array.from({ length: n - from }, (_, j) => {
    const i = from + j;
    const q = nightOf(i);
    const r = night(i);
    const state = r.clean ? 'まちがいなし' : r.won ? 'ぶじ終わった' : r.tries ? `${r.tries}回、店じまい` : isOpen(i) ? `${q.n}人` : 'まだ';
    return `<li><button data-night="${i}" class="${r.clean ? 'full' : ''}" ${isOpen(i) ? '' : 'disabled'}><b>${q.name}</b><span>${q.events.map((e) => EVENTS[e].name).join('と') || 'ふつうの夜'}</span><span>${state}</span></button></li>`;
  }).join('');
  $('card').className = 'wide';
  $('card').innerHTML = `<h2 id="cardTitle">夜をえらぶ</h2><ul class="list">${rows}</ul>${oldBest ? `<p class="note">前の下足番の、さいこう ${oldBest}点</p>` : ''}<button class="btn" data-do="ok">とじる</button>`;
  $('sheet').hidden = false;
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.night) {
    $('sheet').hidden = true;
    return play(Number(b.dataset.night));
  }
  const what = b?.dataset.do;
  if (what === 'open') {
    $('sheet').hidden = true;
    sfx.tick();
    on = true;
  } else if (what === 'again') set(no);
  else if (what === 'next') set(no + 1);
  else if (what === 'ok') {
    $('sheet').hidden = true;
    const f = after;
    after = null;
    if (f) f();
  }
});
function play(i) {
  sfx.wake();
  save.rules = true;
  set(i);
}
function toggleSound() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, sound.on ? '0' : '1');
  notes();
  if (sound.on) sfx.tick();
}
$('go').addEventListener('click', () => play(current()));
$('goList').addEventListener('click', list);
$('goHelp').addEventListener('click', () => rules());
$('titleSound').addEventListener('click', toggleSound);
$('sound').addEventListener('click', toggleSound);
$('home').addEventListener('click', home);
document.addEventListener('visibilitychange', () => (before = performance.now()));

notes();
layout();
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.geso = { get w() { return w; }, get on() { return on; }, set, tap, photo, rect: rectOf };
