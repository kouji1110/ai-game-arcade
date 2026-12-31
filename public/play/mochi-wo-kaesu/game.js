import { said } from './diary.js';
import { KIDS as GRANNY, PEOPLE, TALK, under, anybody, auntIn, blame, cm, drag, foldOf, grainy, handFold, heightOf, open, release, shareOf, strike, tick, touch, won } from './logic.js';
import { INK, RED, dough, hand, hourOf, mallet, mark, mortar, place, px, swing, un, yard } from './draw.js';
import { LOOKS, person } from './people.js';
import { pull } from './pull.js';
import { hush, sfx, sound } from './sound.js';
import { SAID, WHY } from './words.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'mochi-wo-kaesu';
const KIDS = new URLSearchParams(location.search).get('kodomo') === '1';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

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
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(`${SLUG}:usu`) ?? {};
  const list = Array.isArray(d.men) ? d.men : [];
  return { men: PEOPLE.map((_, i) => ({ tries: num(list[i]?.tries), best: num(list[i]?.best), won: list[i]?.won === true })), any: num(d.any), folded: d.folded === true, struck: d.struck === true };
})();
sound.on = KIDS || read(`${SLUG}:muted`) !== true;
const isOpen = (i) => i === 0 || save.men[i].won || save.men[i - 1].won || save.men[i - 1].tries >= 3;
const best = () => Math.max(save.any, ...save.men.map((d) => d.best));
function keep() {
  if (KIDS) return;
  write(`${SLUG}:usu`, save);
  if (best()) write(`arcade:record:${SLUG}`, { label: `さいこう ${best()}cm のびた`, updatedAt: Date.now() });
}

/* ---- いまの1うす ---- */
let mode = { i: 0 };
let g = null;
let G = null;
let dpr = 1;
let now = 0;
let acc = 0;
let back = null;
let pops = [];
let shown = 0; // 盤に出している cm
let over = 0;
let ended = false;
let finger = null;
let bump = 0;
/** 丸の中のつぶの割合。ねらった人は3回に1回ほど こえる（2026-12-27 に測った）。 */
const HEAVY = 0.34;
const LIGHT = 0.1;
let auto = null; // キーボードの 1回ぶんの 手
let cried = false;
let unlock = 0;
const hourNo = () => (mode.no ? mode.no % 8 : mode.i);

function begin(m) {
  mode = m;
  const who = KIDS ? GRANNY : m.no ? anybody(m.no) : PEOPLE[m.i];
  if (KIDS) save.folded = false;
  g = open(who, KIDS ? 1 + Math.floor(Math.random() * 999) : (m.no ?? m.i * 7 + 1 + (save.men[m.i].tries % 5)));
  pops = [];
  shown = cm(g);
  over = 0;
  ended = false;
  finger = auto = null;
  cried = false;
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('board').hidden = false;
  $('where').textContent = m.no ? `おまかせ：${who.name}` : who.name;
  $('goal').innerHTML = `めざすのは<br><b>${who.need}cm</b>`;
  $('restWord').textContent = 'つくのは';
  tell(KIDS ? '' : who.note);
  layout();
  board();
  teach();
  cv.focus({ preventScroll: true });
}
let told = 0;
function tell(text, secs = 3.2) {
  $('say').textContent = text;
  told = secs;
  if (text) $('live').textContent = text;
}
/** はじめの1回だけ、手本の指。 */
function teach() {
  FirstHand.hide();
  if (g.who.swap) {
    if (save.struck) return;
    const box = spotBox();
    FirstHand.show({ at: () => (app.dataset.screen === 'play' && !g?.over && !auntIn(g) && g.t > 1 ? box : null), text: '手が 引っこんだら 押す' });
    $('live').textContent = 'おばあちゃんの手が もちの上にないときに押すと、つきます。';
  } else if (!save.folded) {
    let from = null;
    FirstHand.show({
      at: () => {
        if (app.dataset.screen !== 'play' || !g || g.over || g.hand || g.next < Infinity) return null;
        const u = (from ??= grainy(g));
        if (g.folds) from = null;
        const a = px(G, -u[0] * 0.95, -u[1] * 0.95);
        const b = px(G, u[0] * 0.3, u[1] * 0.3);
        return [{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }];
      },
      text: KIDS ? 'ぱたん' : g.folds ? 'つぶの所を おくまで' : 'もちの はしをむこうまで',
    });
    $('live').textContent = 'もちのはしをむこうがわまで なぞって返します。';
  }
}
function spotBox() {
  $('hint')?.remove();
  const box = document.createElement('i');
  box.id = 'hint';
  const [x, y] = px(G, 0, 0);
  box.style.cssText = `position:absolute;left:${x - 12}px;top:${y - 12}px;width:24px;height:24px;pointer-events:none`;
  $('play').append(box);
  return box;
}
function board() {
  $('cm').textContent = Math.round(shown);
  $('rest').textContent = `${Math.max(0, g.who.hits - g.k)}回`;
  $('board').classList.toggle('ok', won(g));
}

/* ---- 手 ---- */
const inside = (x, y) => x * x + y * y < 1.75 * 1.75;
cv.addEventListener('pointerdown', (e) => {
  if (!g || g.over || finger !== null || auto) return;
  sfx.wake();
  const [x, y] = un(G, e.clientX, e.clientY);
  if (g.who.swap) {
    if (inside(x, y)) hit(x, y);
    return;
  }
  if (!inside(x, y) || !touch(g, x, y)) return;
  finger = e.pointerId;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* つかめなくても、うごく */
  }
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId === finger && g) drag(g, ...un(G, e.clientX, e.clientY));
});
const lift = (e) => {
  if (e.pointerId !== finger) return;
  finger = null;
  if (g?.hand) letGo();
};
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
function letGo() {
  if (!release(g)) return;
  sfx.fold();
  if (!save.folded && g.folds >= 3) {
    save.folded = true;
    keep();
    FirstHand.hide();
  } else if (!save.folded) teach();
}
function hit(x, y) {
  if (!strike(g, x, y)) return;
  sfx.yo('kotai');
  if (!save.struck && !auntIn(g)) {
    save.struck = true;
    keep();
    FirstHand.hide();
  }
}

/* ---- できごと ---- */
function news() {
  while (g.calls.length) {
    const q = g.calls.shift();
    const [x, y] = px(G, q.x, q.y);
    if (q.kind === 'hit') {
      sfx.hit(shareOf(g), q.full);
      // つぶの まん中に当たると、重い。つるつるの所は、かるくすべる
      bump = KIDS ? 1 : q.full >= HEAVY ? 2 : q.full < LIGHT ? 0.3 : 1;
      if (g.who.lumps && q.full >= HEAVY) pops.push({ text: 'ずしん！', x, y: y - G.R * 0.5, t: 0, col: RED, s: 1.6 });
      if (q.up > 0) pops.push({ text: KIDS ? 'ぺったん' : `+${q.up}cm`, x: x + G.R * 0.5, y: y + G.R * 0.62, t: 0, col: INK, s: q.up > 8 ? 1.25 : 1 });
      else if (g.k > 1 && !KIDS) pops.push({ text: 'つるつる', x: x + G.R * 0.62, y: y - G.R * 0.3, t: 0, col: INK, s: 0.8 });
    } else {
      sfx.ouch();
      finger = auto = null;
      bump = 1;
      pops.push({ text: 'いたっ！', x, y: y - G.R * 0.55, t: 0, col: RED, s: 1.7 });
      tell(g.who.swap ? '手が あるうちは、つかない' : g.who.unseen ? '点が 3つ たまる前に手をぬく' : 'きねが 落ちてくる前に手をはなす');
    }
    cried = false;
    board();
  }
  if (!g.over && !cried && !g.who.swap && !g.who.unseen && g.next - g.t < 0.34) {
    cried = true;
    sfx.yo(g.who.id);
  }
}

/* ---- おわり ---- */
function finish() {
  ended = true;
  FirstHand.hide();
  if (KIDS) return kidsEnd();
  const n = cm(g);
  const ok = won(g);
  if (mode.no) save.any = Math.max(save.any, n);
  else {
    const d = save.men[mode.i];
    d.tries++;
    d.best = Math.max(d.best, n);
    d.won ||= ok;
  }
  keep();
  const said = mode.no ? null : SAID[g.who.id];
  $('endTitle').textContent = `${n}cm のびた`;
  $('endLine').textContent = said ? (ok ? said.win : said.lose) : ok ? 'よく のびる、いい もち。' : `めざすのは ${g.who.need}cm。`;
  const left = Math.round((1 - shareOf(g)) * 100);
  $('endNote').textContent = `のこった つぶ ${left}%・返した ${g.folds}回・${g.who.swap ? '手を ついた' : '手を つかれた'} ${g.ouch}回${g.cold ? '・さめて おしまい' : ''}`;
  const why = ok ? null : blame(g);
  $('endWhy').hidden = !why;
  $('endNote').hidden = !!why;
  if (why) $('endWhy').textContent = (g.who.swap ? (n) => `手が あるうちに${n}回 ついた。` : WHY[why.why])(why.n);
  const more = !mode.no && mode.i + 1 < PEOPLE.length;
  $('on').textContent = !ok ? 'もう一度' : more ? `つぎは ${PEOPLE[mode.i + 1].name}` : 'もう1うす';
  $('again').textContent = ok ? 'もう一度' : 'えらぶ';
  $('on').disabled = $('again').disabled = true;
  unlock = now + 0.5;
  $('end').hidden = false;
  $('live').textContent = `${$('endTitle').textContent}。${$('endLine').textContent}${why ? $('endWhy').textContent : ''}`;
  if (ok) sfx.win();
  report(n, ok);
}
function kidsEnd() {
  $('endTitle').textContent = `${cm(g)}cm のびた！`;
  $('on').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.1" /><path d="M17.4 2.8v4.6h-4.6" /></svg>もういちど';
  $('on').disabled = true;
  unlock = now + 0.5;
  $('end').hidden = false;
  $('live').textContent = $('endTitle').textContent;
  sfx.win();
  toDiary(said({ cm: cm(g), folds: g.folds }), (p, w, h) => pull(p, w, 0, h, { ...pulled(), k: 1, t: 1 }));
}
/** こどもの えにっき（/kodomo/）へ: この1回の絵と、1文。 */
function toDiary(kids, paint) {
  if (parent === window) return;
  let image;
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 960, height: 720 });
    paint(q.getContext('2d'), 960, 720);
    image = q.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: kids, kids, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
const pulled = () => ({ id: g.who.id, cm: cm(g), need: g.who.need, hour: hourNo(), grit: 1 - shareOf(g) });
function report(n) {
  try {
    const text = `もちを返す係「${g.who.name}」\nもちが ${n}cm のびた（めざすのは ${g.who.need}cm）${g.ouch ? `\n手を ${g.ouch}回 ${g.who.swap ? 'ついた' : 'つかれた'}` : ''}\n${n >= g.who.need ? '食べるときは、みじかく切る。' : 'つく人は「まだいける」と言っている。'}`;
    let image;
    try {
      const cc = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
      const p = cc.getContext('2d');
      pull(p, 1280, 0, 800, { ...pulled(), k: 1, t: 1 });
      p.fillStyle = INK;
      p.textAlign = 'right';
      p.font = "400 120px 'Mochi', sans-serif";
      p.fillText(`${n}cm`, 1210, 170);
      image = cc.toDataURL('image/jpeg', 0.86);
    } catch {
      /* 絵がなくても、字は送る */
    }
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
const any = () => ({ no: 1 + Math.floor(Math.random() * 9998) });
$('on').onclick = () => {
  if (KIDS || !won(g)) begin(mode);
  else if (!mode.no && mode.i + 1 < PEOPLE.length) begin({ i: mode.i + 1 });
  else begin(any());
};
$('again').onclick = () => (won(g) ? begin(mode) : men());

/* ---- 絵 ---- */
function layout() {
  dpr = Math.min(2.5, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
  G = place(innerWidth, innerHeight);
  document.documentElement.style.setProperty('--r', `${G.R}px`);
  back = null;
}
addEventListener('resize', () => app.dataset.screen === 'play' && g && layout());
function scenery() {
  if (!back) {
    back = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height });
    const p = back.getContext('2d');
    p.scale(dpr, dpr);
    yard(p, G, hourNo());
  }
  c.drawImage(back, 0, 0, innerWidth, innerHeight);
}
function word(text, x, y, size, col) {
  c.font = `400 ${size}px 'Mochi', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.24;
  c.strokeStyle = '#fffaf0';
  const w = c.measureText(text).width / 2 + 10;
  const at = clamp(x, w, innerWidth - w);
  c.strokeText(text, at, y);
  c.fillStyle = col;
  c.fillText(text, at, y);
}
const REST = (id, x) => [[x - G.R * 0.46, G.cy - G.R * 0.98], [x + G.R * 0.46, G.cy - G.R * 0.98]];
function moodOf(u) {
  const hurt = pops.find((q) => q.col === RED && q.t < 0.9);
  return hurt ? 'oh' : !g.who.unseen && g.next - g.t < 0.36 ? 'go' : '';
}
/** うすの むこうの人（きねは、もちの上に かくので、あとで）。 */
function men3(u) {
  const w = g.who;
  const t = now;
  if (w.swap) {
    const a = g.aunt;
    const x = G.cx - G.R * 0.3;
    person(c, G, 'jii', G.cx + G.R * 0.85, REST('jii', G.cx + G.R * 0.85), 'smile', t);
    person(c, G, 'baa', x, REST('baa', x), pops.some((q) => q.col === RED && q.t < 0.9) ? 'oh' : '', t);
    return { aunt: a.phase === 'in' || t0(a) < 0.16 };
  }
  if (w.id === 'futa') {
    const L = g.k % 2 ? 1 : -1;
    const poses = [-1, 1].map((s) => {
      const x = G.cx + s * G.R * 0.72;
      return { s, x, id: s < 0 ? 'futaA' : 'futaB', u: s === L ? u : 1 };
    });
    const out = poses.map((p) => {
      const sw = swing(G, p.u, p.s === L ? g.spot : [p.s * 0.34, 0], p.x, LOOKS[p.id].tall);
      person(c, G, p.id, p.x, [sw.hands], p.s === L ? moodOf(u) : '', t);
      return { ...sw, u: p.u };
    });
    return { mallets: out };
  }
  const sway = calm || w.unseen ? 0 : Math.sin(t * 2.2) * G.R * 0.015;
  const sw = swing(G, u, g.spot, G.cx + sway, LOOKS[w.id].tall);
  person(c, G, w.id, G.cx + sway, [sw.hands], w.id === 'tomi' && !g.over && spoken() < 1 ? 'talk' : moodOf(u), t);
  return { mallets: [{ ...sw, u }] };
}
const t0 = (a) => g.t - (a.t ?? -9);
const spoken = () => clamp((g.t - g.from) / Math.max(0.1, g.next - g.from - 0.42));

function scene(dt) {
  const hurt = pops.find((q) => q.col === RED && q.t < 0.45);
  if (hurt && !calm) c.translate(Math.sin(hurt.t * 90) * 9 * (1 - hurt.t / 0.45), 0);
  scenery();
  const u = clamp(heightOf(g));
  const who = men3(u);
  mortar(c, G);
  const k = g.who.swap ? (g.swing ? 1 - (g.swing.t - g.t) / 0.24 : 0) : g.who.unseen ? 0 : clamp(1 - (g.next - g.t) / 0.36);
  let f = handFold(g);
  let held = g.hand ? [g.hand.x, g.hand.y] : null;
  // 交代のときは、おばあちゃんの手が 折る
  if (who.aunt) {
    const a = g.aunt;
    if (a.phase === 'in') {
      const q = clamp((g.t - a.t - 0.16) / (a.dur - 0.16));
      const e = q * q * (3 - 2 * q);
      const r = -0.98 + e;
      f = foldOf(-a.dir[0] * 0.98, -a.dir[1] * 0.98, a.dir[0] * r, a.dir[1] * r);
      held = [a.dir[0] * r, a.dir[1] * r];
    } else held = [0, -0.4];
  }
  dough(c, G, g, f, calm ? 0 : bump);
  if (!g.over && !g.who.swap) mark(c, G, g.spot, k, g.who.unseen || g.next === Infinity ? 0 : clamp((g.t - g.from) / (g.next - g.from)));
  if (g.swing) mark(c, G, [g.swing.x, g.swing.y], k);
  if (who.aunt) {
    // かがんで、手をのばす
    const [hx, hy] = px(G, ...held);
    hand(c, G, [G.cx + G.R * 0.12, G.cy - G.R * 1.15], hx, hy, LOOKS.baa.skin, LOOKS.baa.coat);
  }
  if (g.hand) {
    const [hx, hy] = px(G, g.hand.x, g.hand.y);
    hand(c, G, [innerWidth / 2 + (hx > innerWidth / 2 ? 1 : -1) * G.R * 0.75, innerHeight + G.R * 0.5], hx, hy, '#eab88f', '#f3efe6');
  }
  if (g.hand && f && !KIDS) count(f);
  for (const m of who.mallets ?? []) mallet(c, G, m.M, m.hands, m.u);
  if (g.who.swap) mine(u);
  if (KIDS) balls();
  steam();
  dots();
  bump = Math.max(0, bump - dt * 5);
  pops = pops.filter((q) => (q.t += dt) < 1);
  if (hurt) {
    c.strokeStyle = RED;
    c.lineWidth = 14 * (1 - hurt.t / 0.45);
    c.strokeRect(0, 0, innerWidth, innerHeight);
  }
  for (const q of pops) word(q.text, q.x, q.y - (calm ? 0 : q.t * G.R * 0.25), G.R * 0.26 * q.s * Math.min(1, 0.7 + q.t * 5), q.col);
}
/** 持っているあいだ、丸の中に入る つぶの数を、丸の上に。多いほど、いい返し。 */
function count(f) {
  const n = under(g, f);
  const deep = f.run < 1.05 && under(g, { ...f, run: Math.min(1.24, f.run + 0.4) }) > n + 14;
  const [x, y] = px(G, ...g.spot);
  word(deep ? 'もっと おくへ' : n ? `つぶ ${n}` : 'つぶ なし', x + G.R * 0.1, y - G.R * 0.42, G.R * (0.2 + (deep ? 0 : Math.min(0.12, n / 500))), n && !deep ? INK : RED);
}
/** 自分の きね。手まえから ふる。 */
function mine(u) {
  const [tx, ty] = px(G, ...g.spot);
  const e = u * u * (3 - 2 * u);
  const up = [G.cx + G.R * 1.05, G.cy + G.R * 1.55];
  const M = [tx + (up[0] - tx) * e, ty + (up[1] - ty) * e - Math.sin(u * Math.PI) * G.R * 0.3];
  mallet(c, G, M, [G.cx + G.R * 0.75, innerHeight + G.R * 0.35], u * 0.4);
}
/** 部長の番は、うごく所が 見えない。点が、時計がわり。 */
function dots() {
  if (!g.who.unseen || g.over || !(g.next < Infinity)) return;
  const n = Math.min(3, Math.floor(((g.t - g.from) / (g.next - g.from)) * 4));
  const y = G.cy - G.R * 2.05;
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i < n ? INK : 'rgba(29,43,51,.18)';
    c.beginPath();
    c.arc(G.cx + G.R * (0.72 + i * 0.24), y, G.R * 0.07, 0, 7);
    c.fill();
  }
  if (n !== dots.n) {
    if (n) sfx.tick();
    dots.n = n;
  }
}
function steam() {
  if (calm) return;
  const hot = 1 - g.k / g.who.hits;
  for (let i = 0; i < 6; i++) {
    const q = (now * 0.22 + i / 6) % 1;
    c.fillStyle = `rgba(255,255,255,${(0.15 * hot * Math.sin(q * Math.PI)).toFixed(3)})`;
    c.beginPath();
    c.ellipse(G.cx + Math.sin(i * 2.4 + q * 3) * G.R * 0.8, G.cy - G.R * (0.1 + q * 1.5), G.R * (0.16 + q * 0.2), G.R * (0.1 + q * 0.16), 0, 0, 7);
    c.fill();
  }
}

/** こども向け: あと何回かは、上にならんだ もちで。1回つくと、1つ白くなる。 */
function balls() {
  const r = Math.min(17, innerWidth / 26);
  for (let i = 0; i < g.who.hits; i++) {
    const x = innerWidth / 2 + (i - (g.who.hits - 1) / 2) * r * 2.7;
    const on = i < g.k;
    c.beginPath();
    c.ellipse(x, r * 2, r, r * 0.84, 0, 0, 7);
    c.fillStyle = on ? '#fffaf0' : 'rgba(29,43,51,.13)';
    c.fill();
    if (!on) continue;
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.stroke();
  }
}

let ticks = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - now);
  now = t;
  if (app.dataset.screen !== 'play' || !g || !G || document.hidden) return;
  if (told > 0 && (told -= dt) <= 0 && g.who.id !== 'tomi') $('say').textContent = '';
  const waiting = !$('sheet').hidden;
  if (!g.over && !waiting) {
    acc += dt;
    while (acc >= 1 / 60 && !g.over) {
      acc -= 1 / 60;
      if (auto) steer();
      tick(g, 1 / 60);
      news();
    }
    if (g.who.id === 'tomi' && told <= 0) {
      const line = TALK[g.k % TALK.length];
      $('say').textContent = line.slice(0, Math.max(1, Math.ceil(spoken() * line.length)));
    }
    if (g.who.swap) $('restWord').textContent = `あと ${Math.max(0, Math.ceil(g.who.secs - g.t))}秒`;
  } else if (g.over) {
    news();
    over += dt;
    for (let i = 0; i < 2; i++) if (g.still > 0.0015) tick(g, 0);
  }
  shown += (cm(g) - shown) * Math.min(1, dt * 9);
  $('cm').textContent = Math.round(shown);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (over < 0.9) scene(dt);
  else {
    if ($('board').hidden === false) {
      $('board').hidden = true;
      $('say').textContent = '';
    }
    const long = calm ? 0.01 : 0.7 + cm(g) / 90;
    const k = clamp((over - 0.9) / long);
    const cut = over - 0.9 - long - 0.25;
    if (k < 1 && ++ticks % 4 === 0) sfx.stretch(k);
    if (cut > 0 && !ended) {
      finish();
    }
    c.fillStyle = INK;
    c.fillRect(0, 0, innerWidth, innerHeight);
    c.fillStyle = hourOf(hourNo())[0];
    c.fillRect(0, 0, innerWidth, 60);
    const bottom = ended ? innerHeight - $('end').offsetHeight : innerHeight - Math.min(260, innerHeight * 0.36);
    pull(c, innerWidth, 46, bottom, { ...pulled(), k: 1 - (1 - k) ** 2, t: now });
    if (!ended) {
      c.fillStyle = '#ffd65a';
      c.textAlign = 'center';
      c.font = `400 ${Math.min(72, innerWidth * 0.16)}px 'Mochi', sans-serif`;
      c.fillText(`${Math.round(cm(g) * (1 - (1 - k) ** 2))}cm`, innerWidth / 2, (bottom + innerHeight) / 2 + 20);
    }
  }
  if (ended && unlock && now > unlock) {
    unlock = 0;
    $('on').disabled = $('again').disabled = false;
  }
}

/* ---- キーボード ---- */
const WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function steer() {
  auto.t += 1 / 60;
  const e = clamp(auto.t / 0.28);
  if (!g.hand) return void (auto = null);
  drag(g, auto.u[0] * (-0.95 + e), auto.u[1] * (-0.95 + e));
  if (e >= 1) {
    auto = null;
    letGo();
  }
}
addEventListener('keydown', (e) => {
  if ((e.key === 'm' || e.key === 'M') && !KIDS) return toggle();
  if (e.key === 'Escape' && !KIDS) {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !g || g.over || !$('sheet').hidden) return;
  const u = WAY[e.key];
  if (u || e.key === ' ') e.preventDefault();
  if (e.repeat) return;
  sfx.wake();
  if (g.who.swap) {
    if (e.key === ' ') hit(0, 0);
  } else if (u && !auto && touch(g, -u[0] * 0.95, -u[1] * 0.95)) auto = { u, t: 0 };
});

/* ---- 重ねて出す紙 ---- */
function card(html, wire) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  wire?.();
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function men() {
  card(
    `<h2 id="cardTitle">つく人を えらぶ</h2><div class="men">${PEOPLE.map((p, i) => {
      const d = save.men[i];
      return `<button class="man${d.won ? ' done' : ''}" data-i="${i}"${isOpen(i) ? '' : ' disabled'}><b>${p.name}</b><span>${d.best ? `${d.best}cm／${p.need}cm` : isOpen(i) ? p.note : '前の人の あとで'}</span></button>`;
    }).join('')}<button class="man" data-any style="grid-column:1/-1"><b>おまかせ</b><span>つく人も 速さも毎回ちがう${save.any ? `。さいこう ${save.any}cm` : ''}</span></button></div><button class="btn" data-close>とじる</button>`,
    () => {
      $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin({ i: Number(b.dataset.i) })));
      $('card').querySelector('[data-any]').onclick = () => begin(any());
    },
  );
}
$('goList').onclick = men;
$('goHelp').onclick = () =>
  card(`<h2 id="cardTitle">遊び方</h2><ul><li>もちの はしを つまんで、反対がわへ なぞると、折り返せる。</li><li>きねが 当たるのは点線の丸の 中だけ。まだ つぶつぶの 所を丸の 中へ はこぶ。</li><li>丸の 赤い線が ひとまわりすると、きねが 落ちてくる。そのとき 手があると「いたっ」。その1回はむだになる。</li><li>つぶが へるほどもちは 長く のびる。</li><li class="keys">キーボードは矢印の 向きに 返す。つく番のときは スペース。</li></ul><button class="btn" data-close>とじる</button>`);
const nextMan = () => {
  const i = save.men.findIndex((d) => !d.won);
  return i < 0 ? null : isOpen(i) ? i : 0;
};
$('go').onclick = () => {
  sfx.wake();
  const i = nextMan();
  begin(i === null ? any() : { i });
};
function title() {
  app.dataset.screen = 'title';
  g = null;
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const i = nextMan();
  $('goNote').textContent = i === null ? 'おまかせ' : i ? `${PEOPLE[i].name}と` : '';
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  lamp();
}
function lamp() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
lamp();
if (KIDS) {
  app.classList.add('kids');
  begin({ i: 0 });
} else title();
document.fonts?.load("400 40px 'Mochi'", 'もち').catch(() => {});
requestAnimationFrame(frame);
