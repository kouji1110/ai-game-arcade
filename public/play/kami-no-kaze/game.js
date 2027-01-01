import { DT, W, begin, blow, reach, replay, states, tick, who } from './logic.js';
import { STAGES } from './stages.js';
import { WAYS } from './ways.js';
import { GROUND, H, backdrop, paint, skyOf, word } from './scene.js';
import { C, LOOKS, head } from './people.js';
import { pace } from './pace.js';
import { HELP } from './help.js';
import { hush, sfx, sound } from './sound.js';

const plain = (t) => t.replaceAll('|', '');
const $ = (id) => document.getElementById(id);
const SLUG = 'kami-no-kaze';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');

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
const save = (() => {
  const d = read(`${SLUG}:asa`) ?? {};
  return Object.fromEntries(STAGES.map((s) => [s.id, { tries: Math.max(0, Math.floor(d[s.id]?.tries) || 0), left: Number.isInteger(d[s.id]?.left) ? Math.min(d[s.id].left, s.winds - 1) : -1 }]));
})();
sound.on = read(`${SLUG}:muted`) !== true;
const done = (n) => save[STAGES[n].id].left >= 0;
const isOpen = (n) => n === 0 || done(n) || done(n - 1) || save[STAGES[n - 1].id].tries >= 4 || save[STAGES[n].id].tries > 0;
const granted = () => STAGES.reduce((a, s, n) => a + (done(n) ? s.wishes.length : 0), 0);
const change = () => STAGES.reduce((a, s, n) => a + (done(n) ? save[s.id].left * 5 : 0), 0);
function keep() {
  write(`${SLUG}:asa`, save);
  if (granted()) write(`arcade:record:${SLUG}`, { label: `願い ${granted()}こ・おつり ${change()}円`, updatedAt: Date.now() });
}

/* ---- いまの朝 ---- */
let n = 0;
let g = null;
let back = null;
let mode = 'off'; // run / end
let free = false;
let demo = null;
let fast = false;
let calm = false; // 「早送り」を押して、ひとりでに進むのを止めた
let blown = 0; // さいごに吹いた時
let stir = 0; // さいごに何かが起きた時
let now = 0;
let acc = 0;
let heard = 0;
let pops = [];
let gusts = [];
let lit = -9; // 軽い物に、しるしを出しはじめた時
let cursor = null;
let taught = read(`${SLUG}:rules`) === true;
let lost = 0;
let view = { k: 1, x: 0, y: 0, side: 0 };

function layout() {
  const r = $('hill').getBoundingClientRect();
  if (!r.width || !g) return;
  const dpr = Math.min(2.5, devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr);
  cv.height = Math.round(r.height * dpr);
  const k = Math.min(r.width / W, r.height / (H - 26));
  const side = Math.max(0, (r.width / k - W) / 2);
  view = { k, side, x: side * k, y: r.height - H * k, dpr };
  back = backdrop(g.stage, k * dpr, side);
}
function draw() {
  if (!g || !back) return;
  const { k, dpr, x, y } = view;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = skyOf(g.stage);
  c.fillRect(0, 0, cv.width, cv.height);
  c.drawImage(back, 0, y * dpr, cv.width, H * k * dpr);
  c.setTransform(k * dpr, 0, 0, k * dpr, x * dpr, y * dpr);
  const ids = {};
  g.stage.wishes.forEach((w, i) => (ids[w.by] = i + 1));
  const aim = mode !== 'run' || demo ? [] : drag?.dir ? [{ ...drag, x: aimed(drag.tier, drag.x, drag.dir) }] : cursor ? [-1, 1].map((dir) => ({ ...cursor, dir })) : [];
  // まだかなえていない、はじめの4つの朝は、風がのこっているあいだ、しるしを出したまま（吹いたあとの少しのあいだは消して、起きたことを見せる）
  const hint = mode === 'run' && !demo && !drag?.dir && n < 4 && !done(n) && (!g.winds.length || (g.winds.length < g.stage.winds && now - blown > 2.5 && !g.states?.every((v) => v === true)));
  paint(c, g, { t: now, pops, gusts, cursor, ids, aim, lit, hint });
}

function open(i, { at = null, winds = [], show = false } = {}) {
  n = i;
  const st = STAGES[n];
  FirstHand.hide();
  $('sheet').hidden = true;
  app.dataset.screen = 'play';
  g = at === null ? begin(st) : replay(st, winds, at);
  if (at !== null) g.over = false;
  demo = show ? WAYS[st.id].map((w) => [...w]) : null;
  heard = g.log.length;
  pops = [];
  gusts = [];
  lit = now;
  lost = 0;
  acc = 0;
  calm = false;
  stir = now;
  mode = 'run';
  if (at === null && !show) speed(false);
  $('place').textContent = st.name;
  $('panel').dataset.end = '';
  $('during').hidden = false;
  $('after').hidden = true;
  $('model').hidden = true;
  $('line').textContent = '';
  wishes();
  bar();
  layout();
  cv.focus({ preventScroll: true });
  if (at === null) $('live').textContent = `${st.name}。願い、${st.wishes.map((w) => plain(w.text)).join('。')}。風は${st.winds}回。`;
}
function wishes() {
  $('wishes').replaceChildren(
    ...g.stage.wishes.map((w, i) => {
      const li = document.createElement('li');
      const face = document.createElement('canvas');
      face.width = face.height = 108;
      const f = face.getContext('2d');
      f.scale(2.15, 2.15);
      f.translate(25, 28);
      const p = who(g, w.by);
      head(f, LOOKS[p?.look ?? w.by], { look: 0.2 });
      const b = document.createElement('b');
      b.textContent = String(i + 1);
      const t = document.createElement('span');
      t.append(...w.text.split('|').flatMap((z, j) => (j ? [document.createElement('wbr'), z] : [z])));
      const m = document.createElement('i');
      li.append(face, b, t, m);
      if (!p) b.hidden = true;
      return li;
    }),
  );
}
function bar() {
  const st = g.stage;
  const left = free ? Infinity : st.winds - g.winds.length;
  $('coins').replaceChildren(...(free ? [document.createTextNode('吹かせ放題')] : Array.from({ length: st.winds }, (_, i) => Object.assign(document.createElement('i'), { className: i < left ? '' : 'spent', textContent: '5' }))));
  $('coins').setAttribute('aria-label', free ? '風は何回でも' : `風はあと${left}回`);
  const s = states(g);
  // 全部かなったら、もう巻きもどせない（「つぎの願い」が出る所にあって、押してしまう）
  $('undo').disabled = !g.winds.length || !!demo || s.every((v) => v === true);
  [...$('wishes').children].forEach((li, i) => {
    const v = s[i] === true ? 'ok' : s[i] === false ? 'no' : '';
    if (li.dataset.is !== v) li.dataset.is = v;
  });
  $('clock').firstElementChild.style.transform = `scaleX(${Math.min(1, g.t / st.long)})`;
}
const speed = (v) => {
  fast = v;
  $('fast').setAttribute('aria-pressed', String(v));
};
/** 風を使いきって、もう待つだけか */
const waiting = () => !free && !calm && (demo ? !demo.length : g.winds.length >= g.stage.winds);

/** 「早送り」。ひとりでに進んでいるときは、ふつうの速さにもどす */
function quick() {
  if (fast || waiting()) {
    calm = true;
    speed(false);
  } else speed(true);
}

/* ---- 風 ---- */
/** 歩いている人の少し前から、うしろへなでても届くように、始まりを26まで寄せる（規則は変えない） */
function aimed(tier, x, dir) {
  const hits = (at) => Object.values(reach(g, tier, at, dir)).some((l) => l.length);
  for (const more of [0, 13, 26]) {
    const at = Math.max(0, Math.min(W, x - dir * more));
    if (hits(at)) return at;
  }
  return Math.max(0, Math.min(W, x));
}
function wind(tier, x, dir) {
  if (mode !== 'run' || demo) return;
  const left = g.stage.winds - g.winds.length;
  if (!free && left <= 0) return tell('おさい銭がもうありません');
  gusts.push({ tier, x, dir, at: now });
  sfx.wind();
  const hit = reach(g, tier, x, dir);
  // 軽い物がなければ、5円はとらない
  if (!hit.items.length && !hit.things.length) return ((lit = now), tell(g.items.some((i) => !i.burnt) ? '軽い物は、そこ。5円は返します' : '軽い物がないので、5円は返します'));
  blow(g, tier, x, dir, free);
  FirstHand.hide();
  speed(false);
  stir = blown = now;
  tell('');
  bar();
}
function tell(s) {
  $('line').textContent = s;
}
let drag = null;
const spot = (e) => {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left - view.x) / view.k, y: (e.clientY - r.top - view.y) / view.k };
};
const tierAt = (y) => (y < GROUND[0] + 22 ? 0 : y < GROUND[1] + 22 ? 1 : 2);
cv.addEventListener('pointerdown', (e) => {
  if (drag) return;
  sfx.wake();
  cursor = null;
  const p = spot(e);
  drag = { id: e.pointerId, ...p, tier: tierAt(p.y) };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
});
cv.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const p = spot(e);
  // 指をつけているあいだは時間がゆっくりで、なでると、飛ぶ物と落ちる所が見える。はなすと吹く
  drag.dir = Math.abs(p.x - drag.x) < 24 / Math.max(0.8, view.k) ? 0 : p.x > drag.x ? 1 : -1;
});
const up = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const { tier, x, dir } = drag;
  drag = null;
  if (dir && e.type === 'pointerup') wind(tier, aimed(tier, x, dir), dir);
  else if (mode === 'run' && !demo) tell('左か右へなでてはなすと、その向きに風が吹く');
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);

addEventListener('keydown', (e) => {
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) {
    if (e.key === 'Escape' && !$('sheet').hidden) shut();
    return;
  }
  if (e.key === 'Escape') return title();
  if (e.key === 'm' || e.key === 'M') return mute();
  if (mode !== 'run') return;
  const k = e.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
    e.preventDefault();
    cursor ??= { tier: 1, x: W / 2 };
    if (k === 'arrowleft') cursor.x = Math.max(10, cursor.x - 15);
    if (k === 'arrowright') cursor.x = Math.min(W - 10, cursor.x + 15);
    if (k === 'arrowup') cursor.tier = Math.max(0, cursor.tier - 1);
    if (k === 'arrowdown') cursor.tier = Math.min(2, cursor.tier + 1);
  } else if (cursor && !e.repeat && (k === 'z' || k === 'x')) wind(cursor.tier, cursor.x, k === 'x' ? 1 : -1);
  else if (k === 'f' && !e.repeat) quick();
  else if (k === ' ') { if (e.target === cv) e.preventDefault(); }
});

/* ---- 時計 ---- */
const HEAR = { land: 'land', worn: 'worn', bump: 'bump', sold: 'sold', bell: 'bell', snow: 'snow', burn: 'burn', bus: 'bus' };
function listen() {
  for (; heard < g.log.length; heard++) {
    const l = g.log[heard];
    stir = now;
    if (l.text) {
      pops = pops.filter((p) => p.id !== l.id && now - p.at < p.long);
      pops.push({ id: l.id, text: l.text, at: now, long: fast ? 0.9 : 2 });
      if (l.id === 'pochi') sfx.bark();
    } else sfx[HEAR[l.kind]]?.();
  }
}
function step() {
  if (demo?.length && g.t >= demo[0][0] - 1e-6) {
    const [, tier, x, dir] = demo.shift();
    blow(g, tier, x, dir, true);
    gusts.push({ tier, x, dir, at: now });
    sfx.wind();
    stir = now;
  }
  tick(g);
  listen();
  if (!free && g.states.includes(false)) lost += DT;
  if (g.over || lost > 2) {
    if (free) return open(n);
    finish();
  }
}
let before = 0;
function frame(ms) {
  const dt = Math.min(0.1, (ms - before) / 1000 || 0);
  before = ms;
  if (app.dataset.screen === 'play' && $('sheet').hidden) {
    now += dt;
    if (mode === 'run') {
      // はじめての人には、ぼうしの子が立ちどまった所で時計を止めて、なでるところを見せる
      const wait = !taught && n === 0 && !free && !demo && !g.winds.length && g.t > 3;
      if (wait) teach();
      else {
        const v = pace({ drag: !!drag, fast, waiting: waiting(), since: now - stir, failing: g.states?.includes(false) });
        $('fast').setAttribute('aria-pressed', String(fast || waiting()));
        acc += dt * v;
        while (acc >= DT && mode === 'run') {
          acc -= DT;
          step();
        }
      }
      if (mode === 'run') bar();
    }
    gusts = gusts.filter((w) => now - w.at < 1);
    draw();
  }
  requestAnimationFrame(frame);
}
function teach() {
  const r = cv.getBoundingClientRect();
  const ko = who(g, 'ko');
  const at = (x) => ({ x: r.left + view.x + x * view.k, y: r.top + view.y + (GROUND[1] - 46) * view.k });
  FirstHand.show({ key: 'nade', at: () => [at(ko.x - 14), at(ko.x + 100)], text: '右へなでる', label: () => at(ko.x + 60).y && { x: at(ko.x + 60).x, y: at(0).y - 74 * view.k } });
}

/* ---- おわり ---- */
function finish() {
  mode = 'end';
  const st = g.stage;
  const s = st.wishes.map((w) => w.ok(g));
  const ok = s.every(Boolean);
  const d = save[st.id];
  const left = st.winds - g.winds.length;
  const first = ok && d.left < 0;
  if (!demo) {
    d.tries++;
    if (ok) {
      d.left = Math.max(d.left, left);
      taught = true;
      write(`${SLUG}:rules`, true);
    }
    keep();
  }
  bar();
  [...$('wishes').children].forEach((li, i) => {
    li.dataset.is = s[i] ? 'ok' : 'no';
    if (!s[i]) li.querySelector('span').textContent = typeof st.wishes[i].why === 'function' ? st.wishes[i].why(g) : st.wishes[i].why;
  });
  ok ? sfx.win() : sfx.over();
  const last = n === STAGES.length - 1;
  $('panel').dataset.end = ok ? 'ok' : 'no';
  $('line').textContent = demo ? 'お手本でした。' : ok ? `${st.done}${left ? `（おつり ${left * 5}円）` : ''}` : g.winds.length ? '' : '風をまだ1回も吹かせていません。';
  $('during').hidden = true;
  $('after').hidden = false;
  const lastWind = g.winds.at(-1);
  if (demo) {
    $('on').textContent = '自分でやる';
    $('on').onclick = () => open(n);
    $('again').hidden = true;
  } else if (ok) {
    $('on').textContent = last ? '願いをえらぶ' : 'つぎの願い';
    $('on').onclick = () => (last ? list() : open(n + 1));
    $('again').hidden = false;
    $('again').textContent = left || st.winds < 2 ? 'もう一度' : '少ない風で';
    $('again').onclick = () => open(n);
  } else {
    $('on').textContent = lastWind ? 'さいごの風の前へ' : 'もう一度';
    $('on').onclick = () => (lastWind ? undo() : open(n));
    $('again').hidden = !lastWind;
    $('again').textContent = 'はじめから';
    $('again').onclick = () => open(n);
  }
  $('model').hidden = !!demo || ok || d.tries < 3;
  $('live').textContent = `${ok ? 'かなった。' : 'かなわなかった。'}${[...$('wishes').children].map((li) => li.querySelector('span').textContent).join('')}${$('line').textContent}`;
  layout();
  $('on').focus({ preventScroll: true });
  if (demo) return;
  if (first && last) $('line').textContent += ' これで、願いは全部です。';
  const text = `神さまは風しか吹かせられない（${st.name}）\n${st.wishes.map((w, i) => `${s[i] ? '○' : '×'} ${plain(w.text)}`).join('\n')}`;
  const image = photo(s);
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text.split('\n').slice(0, 4).join('\n').slice(0, 200), ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* 送れなくても遊べる */
  }
}
function undo() {
  const w = g.winds;
  if (!w.length) return;
  const at = Math.max(0, w.at(-1)[0] - 1.8);
  const before = w.slice(0, -1);
  open(n, { at: Math.max(at, before.length ? before.at(-1)[0] + 0.05 : 0), winds: before });
}
function photo(s) {
  try {
    const p = document.createElement('canvas');
    p.width = 1280;
    p.height = 800;
    const q = p.getContext('2d');
    q.fillStyle = C.ink;
    q.fillRect(0, 0, 1280, 800);
    const k = 800 / H;
    const w = 600;
    q.save();
    q.beginPath();
    q.rect(0, 0, w, 800);
    q.clip();
    q.translate((w - W * k) / 2, 0);
    q.drawImage(backdrop(g.stage, k, 60), -60 * k, 0);
    q.scale(k, k);
    const ids = {};
    g.stage.wishes.forEach((z, i) => (ids[z.by] = i + 1));
    paint(q, g, { t: now, ids });
    q.restore();
    word(q, g.stage.name, 650, 90, 44, C.gold, 'left');
    g.stage.wishes.forEach((z, i) => {
      const y = 210 + i * 170;
      word(q, s[i] ? '○' : '×', 690, y, 90, s[i] ? C.red : '#8b8494', 'center');
      const parts = z.text.split('|');
      const cut = plain(z.text).length > 13 && parts.length > 1 ? [parts.slice(0, Math.ceil(parts.length / 2)).join(''), parts.slice(Math.ceil(parts.length / 2)).join('')] : [plain(z.text)];
      cut.forEach((t, j) => word(q, t, 755, y + (j - (cut.length - 1) / 2) * 48, 37, '#fff', 'left'));
    });
    word(q, `吹かせた風 ${g.winds.length}回`, 650, 735, 40, '#fff', 'left');
    return p.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

/* ---- ほかの画面 ---- */
let from = null;
function sheet(html) {
  from = document.activeElement;
  FirstHand.hide();
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').scrollTop = 0;
  $('card').querySelector('[data-shut]')?.addEventListener('click', shut);
}
function shut() {
  $('sheet').hidden = true;
  from?.focus?.({ preventScroll: true });
}
function list() {
  sheet(`<h2 id="cardTitle">願いをえらぶ</h2><div class="spots">${STAGES.map((s, i) => `<button class="spot${done(i) ? ' done' : ''}" data-i="${i}" ${isOpen(i) ? '' : 'disabled'}><b>${s.name}</b><span>${isOpen(i) ? s.wishes[0].text.replaceAll('|', '<wbr>') : 'まだ来ていません'}</span>${done(i) ? `<em>${save[s.id].left ? `おつり ${save[s.id].left * 5}円` : 'かなった'}</em>` : ''}</button>`).join('')}</div>${done(0) ? '<div class="row"><button class="btn" id="freely" aria-pressed="false">吹かせ放題にする</button><button class="btn main" data-shut>とじる</button></div>' : '<button class="btn main" data-shut>とじる</button>'}`);
  const f = $('freely');
  const mark = () => {
    f?.setAttribute('aria-pressed', String(free));
    if (f) f.textContent = free ? '1回5円にもどす' : '吹かせ放題にする';
  };
  mark();
  f?.addEventListener('click', () => {
    free = !free;
    mark();
  });
  for (const b of $('card').querySelectorAll('.spot')) b.addEventListener('click', () => open(Number(b.dataset.i)));
  $('card').querySelector('.spot:not(:disabled)')?.focus({ preventScroll: true });
}
$('goHelp').onclick = () => {
  sheet(HELP);
  $('card').querySelector('[data-shut]').focus({ preventScroll: true });
};
function title() {
  FirstHand.hide();
  mode = 'off';
  free = false;
  app.dataset.screen = 'title';
  const k = STAGES.findIndex((_, i) => !done(i));
  $('goNote').textContent = granted() ? `かなえた願い ${granted()}こ${k > 0 ? `・つぎは ${STAGES[k].name}` : ''}` : '';
  $('go').focus({ preventScroll: true });
}
function mute() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  label();
}
function label() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('go').onclick = () => {
  sfx.wake();
  const k = STAGES.findIndex((_, i) => !done(i));
  open(k < 0 ? 0 : k);
};
$('goList').onclick = list;
$('home').onclick = title;
$('sound').onclick = $('titleSound').onclick = mute;
$('undo').onclick = undo;
$('fast').onclick = quick;
$('model').onclick = () => open(n, { show: true });
addEventListener('resize', () => layout());
document.addEventListener('visibilitychange', () => (before = performance.now()));
document.fonts?.load("16px 'Potta'").then(() => layout()).catch(() => {});
label();
requestAnimationFrame(frame);
{
  const a = Number(new URLSearchParams(location.search).get('asa'));
  if (a >= 1 && a <= STAGES.length) open(a - 1);
}
