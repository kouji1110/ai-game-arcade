import { H, W, begin, hit, judge, metres, onFilm, place, step } from './logic.js';
import { STAGES } from './stages.js';
import { makeLens } from './lens.js';
import { HELP } from './help.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'pinto-ga-au-to';
const app = $('app');
const view = $('view');
const ring = $('ring');
const lens = makeLens(view);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
/** shots[id] = { p: 何パーセント, t: そのときのみんなの時計 }。写真は、時計から描きなおす */
const save = (() => {
  const d = read(`${SLUG}:album`) ?? {};
  const shots = {};
  for (const st of STAGES) {
    const s = d.shots?.[st.id];
    if (s && Number.isInteger(s.p) && Array.isArray(s.t) && s.t.length === st.things.length && s.t.every(Number.isFinite)) shots[st.id] = { p: s.p, t: s.t };
  }
  return { shots, skip: Array.isArray(d.skip) ? d.skip.filter((id) => STAGES.some((s) => s.id === id)) : [] };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const done = (i) => !!save.shots[STAGES[i].id];
const count = () => STAGES.filter((_, i) => done(i)).length;
const FINE_AT = 94;
const isOpen = (i) => i === 0 || done(i) || done(i - 1) || save.skip.includes(STAGES[i - 1].id);
function keep() {
  write(`${SLUG}:album`, save);
  if (count()) write(`arcade:record:${SLUG}`, { label: `写真 ${count()}枚・ぴったり ${Object.values(save.shots).filter((s) => s.p >= FINE_AT).length}枚`, updatedAt: Date.now() });
}

/* ---- いまの写真 ---- */
let n = 0;
let st = STAGES[0];
let s = begin(st);
/** 'look' のぞいている、'snap' シャッターのあと、'print' できあがり */
let mode = 'look';
let snapAt = 0;
let result = null;
let misses = 0;
let last = 0;
let teach = 0;
let dirty = true;
let drag = null;
let notch = 0;
const keys = new Set();

function size() {
  if (app.dataset.screen !== 'play') return;
  const r = $('finder').getBoundingClientRect();
  const pad = 20;
  const w = Math.max(120, Math.min(r.width - (r.width > r.height ? pad : 0), (r.height - pad) * (W / H)));
  $('print').style.width = `${Math.floor(w)}px`;
  const px = Math.round(Math.min(820, w * Math.min(2, devicePixelRatio || 1)) / 20) * 20;
  if (Math.abs(px - view.width) > 1 || lens.of !== st) {
    lens.open(st, px);
    lens.of = st;
  }
  const b = ring.getBoundingClientRect();
  const d = Math.min(3, devicePixelRatio || 1);
  ring.width = Math.round(b.width * d);
  ring.height = Math.round(b.height * d);
  dirty = true;
}

/* 輪: まん中の印は動かず、目盛りのほうが動く。目盛りは本物のレンズと同じで、遠いほどつまる */
const MARKS = [[0, '1'], [1 / 6, '1.2'], [1 / 3, '1.5'], [0.5, '2'], [2 / 3, '3'], [0.8, '5'], [0.9, '10'], [1, '∞']];
const span = () => Math.min(620, Math.max(300, ring.clientWidth * 0.95));
function drawRing() {
  litNames();
  const c = ring.getContext('2d');
  const d = ring.width / Math.max(1, ring.clientWidth);
  const w = ring.clientWidth;
  const h = ring.clientHeight;
  c.setTransform(d, 0, 0, d, 0, 0);
  c.fillStyle = '#17181b';
  c.fillRect(0, 0, w, h);
  const X = (u) => w / 2 + (u - s.f) * span();
  // ギザギザ
  const top = 34;
  for (let i = Math.floor((s.f * span() - w) / 9); i < (s.f * span() + w) / 9; i += 1) {
    const x = w / 2 + i * 9 - s.f * span();
    const near = Math.abs(x - w / 2) / (w / 2);
    if (near > 1) continue;
    c.fillStyle = `rgba(255,255,255,${0.26 * (1 - near * near)})`;
    c.fillRect(x, top, 4, h - top);
    c.fillStyle = 'rgba(0,0,0,.6)';
    c.fillRect(x + 4, top, 5, h - top);
  }
  // 人や物のいる所
  for (let i = 0; i < st.things.length; i += 1) {
    const u = place(st.things[i], s.t[i]).u;
    const on = Math.abs(u - s.f) < 0.075;
    c.fillStyle = on ? '#ffb000' : '#f4efe2';
    c.beginPath();
    c.arc(X(u), top - 4, on ? 5.5 : 4, 0, 7);
    c.fill();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = "700 14px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
  for (const [u, name] of MARKS) {
    const x = X(u);
    if (x < -20 || x > w + 20) continue;
    c.fillStyle = Math.abs(u - s.f) < 0.05 ? '#ffb000' : '#d9d5ca';
    c.fillText(name, x, 13);
  }
  c.fillStyle = '#ff5a2a';
  c.fillRect(w / 2 - 1.5, top + 1, 3, h - top - 1);
  c.beginPath();
  c.moveTo(w / 2 - 7, h);
  c.lineTo(w / 2 + 7, h);
  c.lineTo(w / 2, h - 10);
  c.fill();
}
const far = (u) => (metres(u) === Infinity || metres(u) > 40 ? 'ずっと遠く' : `${metres(u).toFixed(1)}メートル`);

function aim(u) {
  s.aim = Math.max(0, Math.min(1, u));
  ring.setAttribute('aria-valuenow', String(Math.round(s.aim * 100)));
  ring.setAttribute('aria-valuetext', far(s.aim));
}
/** 写っている物の名前。近い順。画面の外にいても押せる */
function names() {
  const box = $('names');
  box.replaceChildren(
    ...st.things
      .map((th, i) => ({ th, i }))
      .sort((a, b) => a.th.u - b.th.u)
      .map(({ th, i }) => {
        const b = document.createElement('button');
        b.textContent = th.name;
        b.dataset.t = String(i);
        b.onclick = () => mode === 'look' && focusOn(i);
        return b;
      }),
  );
}
function litNames() {
  for (const b of $('names').children) {
    const i = Number(b.dataset.t);
    const on = String(Math.abs(place(st.things[i], s.t[i]).u - s.f) < 0.08);
    if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on);
  }
}
function focusOn(i) {
  const th = st.things[i];
  const p = place(th, s.t[i]);
  // はなれていく人には、少し先に合わせる（何度も押せば、ついていける）
  const g = th.go;
  const lead = g?.u ? Math.sign(g.u[1] - g.u[0]) * p.turn * 0.05 : 0;
  aim(p.u + (g?.how === 'away' && p.p >= 1 ? 0 : lead));
  sfx.focus();
  $('live').textContent = `${th.name}にピント。`;
  if (teach === 1 && i === 0) {
    teach = 2;
    FirstHand.hide();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (app.dataset.screen !== 'play') return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (mode === 'look') {
    const k = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    if (k) aim(s.aim + k * dt * 0.42);
    const was = s;
    s = step(st, s, dt);
    if (was.f !== s.f && Math.floor(s.f * 24) !== notch) {
      notch = Math.floor(s.f * 24);
      sfx.tick();
    }
    if (dirty || was.f !== s.f || s.t.some((t, i) => t !== was.t[i])) {
      lens.draw(s);
      drawRing();
      dirty = false;
    }
    if (teach) lesson();
  } else if (mode === 'snap') {
    const p = still ? 1 : Math.min(1, (now - snapAt - 130) / 620);
    lens.draw(s, 1 - Math.max(0, p) ** 0.7);
    if (p >= 1) develop();
  } else if (dirty) {
    finish();
    drawRing();
    dirty = false;
  }
}
/** 1枚めだけ。月を押す → 重なったらシャッター */
function lesson() {
  const p = onFilm(st, st.things[0], s.t[0]);
  const k = view.clientWidth / W;
  $('spot').style.transform = `translate(${p.x * k}px, ${p.y * k}px)`;
  if (teach === 1) return;
  const j = judge(st, s);
  const d = j.miss[0]?.d ?? 0;
  if (d < 200 && p.x < 760) {
    if (teach === 2) FirstHand.show({ at: () => $('shutter'), text: '指のあいだに来たら', side: 'up' });
    teach = 3;
  } else if (teach === 3) {
    teach = 2;
    FirstHand.hide();
  }
}

function open(i, fresh = true) {
  FirstHand.hide();
  if (i !== n || fresh) misses = 0;
  n = i;
  st = STAGES[n];
  s = begin(st);
  mode = 'look';
  result = null;
  $('sheet').hidden = true;
  app.dataset.screen = 'play';
  $('place').textContent = `${n + 1}枚め`;
  names();
  look();
  size();
  aim(s.aim);
  teach = n === 0 && !count() ? 1 : 0;
  if (teach) {
    FirstHand.show({ at: () => $('spot'), text: '月を押す', side: 'down' });
  }
  view.focus({ preventScroll: true });
  view.setAttribute('aria-label', `カメラからの眺め。写っているもの: ${st.things.map((th, k) => `${k + 1} ${th.name}`).join('、')}`);
  $('live').textContent = `${n + 1}枚め。${st.goal}。`;
}
function look() {
  mode = 'look';
  dirty = true;
  $('print').dataset.done = '';
  $('camera').dataset.end = '';
  $('work').hidden = false;
  $('after').hidden = true;
  $('line').innerHTML = `<b>${st.goal}</b><small>${misses >= 2 ? st.hint : done(n) ? '' : (st.tip ?? '')}</small>`;
  // しまっていた目盛りは、幅が 0 になっている
  size();
}
function shoot() {
  if (mode !== 'look') return;
  FirstHand.hide();
  s = { ...s, aim: s.f };
  result = judge(st, s);
  mode = 'snap';
  snapAt = performance.now();
  sfx.shutter();
  if (!still) {
    $('print').classList.add('snap');
    setTimeout(() => $('print').classList.remove('snap'), 130);
  }
  if (result.fine) sfx.fine();
  else if (result.ok) sfx.ok();
  else sfx.no();
}
function stamp(c, k) {
  c.save();
  c.setTransform(k, 0, 0, k, 0, 0);
  c.font = "700 34px 'Courier New', monospace";
  c.textAlign = 'right';
  const label = `'${st.date[0]} ${String(st.date[1]).padStart(2, ' ')} ${String(st.date[2]).padStart(2, ' ')}`;
  c.lineWidth = 9;
  c.strokeStyle = 'rgba(40,16,8,.5)';
  c.lineJoin = 'round';
  c.strokeText(label, 962, 1214);
  c.shadowColor = 'rgba(255,80,0,.9)';
  c.shadowBlur = 10 * k;
  c.fillStyle = '#ffb35c';
  c.fillText(label, 962, 1214);
  c.restore();
}
/** できあがった写真。外れたときは、どこからどこへ、を矢印で */
function finish() {
  lens.draw(s, 0);
  const c = view.getContext('2d');
  stamp(c, lens.k);
  if (result.ok) return;
  c.save();
  c.setTransform(lens.k, 0, 0, lens.k, 0, 0);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const inside = (v, m) => Math.max(34, Math.min(m - 34, v));
  for (const m of result.miss) {
    const [bx, by] = m.to;
    const ax = inside(m.from[0], W);
    const ay = inside(m.from[1], H);
    const a = Math.atan2(by - ay, bx - ax);
    const d = Math.hypot(bx - ax, by - ay);
    for (const [col, w] of [['#14181a', 17], ['#ffe500', 8]]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(bx, by, 40, 0, 7);
      if (d > 62) {
        const ex = bx - Math.cos(a) * 50;
        const ey = by - Math.sin(a) * 50;
        c.moveTo(ax, ay);
        c.lineTo(ex, ey);
        for (const q of [2.6, -2.6]) {
          c.moveTo(ex, ey);
          c.lineTo(ex + Math.cos(a + q) * 30, ey + Math.sin(a + q) * 30);
        }
      }
      c.stroke();
    }
  }
  c.restore();
}
const clean = (t) => t.map((v) => Math.round(v * 1000) / 1000);
function develop() {
  mode = 'print';
  dirty = true;
  const ok = result.ok;
  $('print').dataset.done = ok ? 'ok' : 'no';
  $('camera').dataset.end = ok ? 'ok' : 'no';
  $('work').hidden = true;
  $('after').hidden = false;
  $('after').inert = true;
  setTimeout(() => {
    $('after').inert = false;
    if (mode === 'print') $('on').focus({ preventScroll: true });
  }, 450);
  if (ok) {
    const best = save.shots[st.id];
    if (!best || best.p < result.percent) save.shots[st.id] = { p: result.percent, t: clean(s.t) };
    keep();
    const end = n === STAGES.length - 1;
    $('line').innerHTML = `<b>${result.fine ? 'ぴったり' : 'いい写真'}　${result.percent}%</b><small class="back">${st.note}</small>`;
    $('on').textContent = end ? 'アルバムを見る' : `つぎの写真`;
    $('on').onclick = () => (end ? album() : open(n + 1));
    $('other').textContent = result.fine ? 'もう一度撮る' : 'もっとぴったりに撮る';
    $('other').onclick = () => open(n);
    $('other').hidden = false;
  } else {
    misses += 1;
    $('line').innerHTML = `<b>${why()}</b>${misses >= 2 ? `<small>${st.hint}</small>` : ''}`;
    $('on').textContent = 'このつづきから撮る';
    $('on').onclick = () => {
      look();
      view.focus({ preventScroll: true });
    };
    const pass = misses >= 5 && n < STAGES.length - 1;
    $('other').textContent = pass ? 'あとまわしにして、つぎへ' : 'はじめから';
    $('other').onclick = () => {
      if (pass) {
        if (!save.skip.includes(st.id)) save.skip.push(st.id);
        keep();
        open(n + 1);
      } else open(n, false);
    };
  }
  size();
  $('live').textContent = $('line').textContent;
  post();
}
function why() {
  if (result.hide.length) return st.hide[result.hide[0]];
  const m = result.miss[0];
  if (m.phase && m.d < 80) return st.phase[m.phase];
  if (m.d < 90) return `おしい。${st.miss[m.a]}`;
  return st.miss[m.a];
}

/* ---- 送る ---- */
function photo() {
  const p = document.createElement('canvas');
  p.width = 1280;
  p.height = 800;
  const c = p.getContext('2d');
  const cv = document.createElement('canvas');
  const l = makeLens(cv);
  l.open(st, 560);
  l.draw(s, 0);
  stamp(cv.getContext('2d'), 0.56);
  c.fillStyle = '#d8573a';
  c.fillRect(0, 0, 1280, 800);
  c.translate(640, 400);
  c.rotate(-0.05);
  c.fillStyle = 'rgba(60,10,0,.28)';
  c.fillRect(-296, -368, 616, 760);
  c.fillStyle = '#fffdf6';
  c.fillRect(-306, -380, 612, 760);
  c.drawImage(cv, -280, -354, 560, 700);
  return p.toDataURL('image/jpeg', 0.88);
}
function post() {
  const text = result.ok ? `ピントが合うと動く（${n + 1}枚め）\n「${st.goal}」${result.fine ? 'ぴったり' : ''} ${result.percent}%` : `ピントが合うと動く（${n + 1}枚め）\n「${st.goal}」つもりの写真です。\n${why()}`;
  let image = null;
  try {
    image = photo();
  } catch {
    /* 絵なしで送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text.replaceAll('\u2060', '').slice(0, 200), ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* 送れなくても遊べる */
  }
}

/* ---- はじめの画面と、アルバム ---- */
const next = () => {
  const i = STAGES.findIndex((x, k) => !done(k) && isOpen(k) && !save.skip.includes(x.id));
  if (i >= 0) return i;
  const j = STAGES.findIndex((_, k) => !done(k));
  return j < 0 ? 0 : j;
};
function title() {
  FirstHand.hide();
  $('sheet').hidden = true;
  app.dataset.screen = 'title';
  $('goNote').textContent = count() === STAGES.length ? `${STAGES.length}枚ぜんぶ撮った` : count() ? `${next() + 1}枚めから` : '';
  labels();
}
function labels() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
function sheet(html) {
  $('card').innerHTML = `${html}<button class="btn main" id="shut">とじる</button>`;
  $('sheet').hidden = false;
  $('card').scrollTop = 0;
  $('shut').onclick = shut;
  $('shut').focus({ preventScroll: true });
}
function shut() {
  $('sheet').hidden = true;
  last = performance.now();
}
function album() {
  sheet(
    `<h2 id="cardTitle">アルバム</h2><div class="album">${STAGES.map((x, i) =>
      done(i)
        ? `<figure><button data-i="${i}" aria-label="${x.goal}を撮りなおす"><canvas data-c="${i}"></canvas></button><figcaption>${x.note}<small>${save.shots[x.id].p}%${save.shots[x.id].p >= FINE_AT ? ' ぴったり' : ''}</small></figcaption></figure>`
        : `<figure><button data-i="${i}" class="none" ${isOpen(i) ? '' : 'disabled'}>${isOpen(i) ? `${x.goal}` : `${i + 1}枚め`}</button></figure>`,
    ).join('')}</div>`,
  );
  for (const b of $('card').querySelectorAll('[data-i]')) b.onclick = () => open(Number(b.dataset.i));
  // 1枚ずつ、あいだをあけて描く
  const list = [...$('card').querySelectorAll('[data-c]')];
  const one = () => {
    const cv = list.shift();
    if (!cv || !cv.isConnected) return;
    const x = STAGES[Number(cv.dataset.c)];
    const l = makeLens(cv);
    l.open(x, 320);
    l.draw({ t: save.shots[x.id].t, f: 0, aim: 0 }, 0);
    const was = st;
    st = x;
    stamp(cv.getContext('2d'), l.k);
    st = was;
    setTimeout(one, 16);
  };
  one();
}
const toggle = () => {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  hush();
  labels();
};
$('go').onclick = () => open(next());
$('goAlbum').onclick = $('album').onclick = album;
$('goHelp').onclick = () => sheet(HELP);
$('titleSound').onclick = $('sound').onclick = toggle;
$('home').onclick = title;
$('again').onclick = () => open(n, false);
$('shutter').onclick = shoot;
$('sheet').addEventListener('click', (e) => e.target === $('sheet') && shut());

view.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  view.focus({ preventScroll: true });
  if (mode !== 'look') return;
  const r = view.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * W;
  const y = ((e.clientY - r.top) / r.height) * H;
  const h = hit(st, s, x, y);
  const m = $('mark');
  m.hidden = false;
  m.style.left = `${(x / W) * 100}%`;
  m.style.top = `${(y / H) * 100}%`;
  m.dataset.on = h ? '1' : '';
  m.style.animation = 'none';
  void m.offsetWidth;
  m.style.animation = '';
  if (h) focusOn(h.i);
});
ring.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (mode !== 'look') return;
  ring.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, u: s.f };
  aim(s.f);
});
ring.addEventListener('pointermove', (e) => drag && mode === 'look' && aim(drag.u - (e.clientX - drag.x) / span()));
for (const t of ['pointerup', 'pointercancel']) ring.addEventListener(t, () => (drag = null));
$('play').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (mode === 'look') aim(s.aim + (e.deltaY || e.deltaX) * 0.0008);
  },
  { passive: false },
);
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!$('sheet').hidden) {
    if (e.key === 'Escape') shut();
    return;
  }
  if (app.dataset.screen !== 'play') return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    keys.add(e.key);
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
  else if (e.key === ' ' || (e.key === 'Enter' && e.target === view)) {
    if (e.target.closest?.('button')) return;
    e.preventDefault();
    if (!e.repeat) shoot();
  } else if (/^[1-4]$/.test(e.key) && mode === 'look' && st.things[Number(e.key) - 1]) focusOn(Number(e.key) - 1);
  else if (e.key === 'r') open(n, false);
  else if (e.key === 'm') toggle();
  else if (e.key === 'Escape') title();
});
addEventListener('keyup', (e) => keys.delete(e.key));
addEventListener('blur', () => keys.clear());
addEventListener('resize', size);
document.addEventListener('visibilitychange', hush);
title();
requestAnimationFrame(frame);
