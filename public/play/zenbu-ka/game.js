import { CARDS } from './words.js';
import { AT } from './voice.js';
import { cardSvg, head, BUCHO, S as INK } from './art.js';
import { PEOPLE, ORDER, newMatch, takeSeat, plan, touch, nextReading, reading, open, decides, letters, upperOf, middleOf, heardAt, lengthOf, shuffle } from './logic.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const BY = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const SAVE = 'zenbu-ka:save';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 覚えておくこと ----------
let save = { best: {}, sound: true, told: false, quick: 0 };
try {
  const raw = JSON.parse(localStorage.getItem(SAVE) || 'null');
  if (raw && typeof raw === 'object') save = { ...save, ...raw, best: raw.best && typeof raw.best === 'object' ? raw.best : {} };
} catch {
  /* はじめから */
}
const beaten = (who) => save.best[who] > 0;
const upNext = () => ORDER.find((w) => !beaten(w)) ?? 'bucho';
function store() {
  try {
    localStorage.setItem(SAVE, JSON.stringify(save));
    const top = [...ORDER].reverse().find(beaten);
    if (top) localStorage.setItem('arcade:record:zenbu-ka', JSON.stringify({ label: `${PEOPLE[top].name}に ${save.best[top]}枚差で勝ち`, updatedAt: Date.now() }));
  } catch {
    /* 覚えられないだけ */
  }
}

// ---------- 音 ----------
// 声は、1つの audio を使いまわす（iPhone は、押したときに鳴らした audio しか、あとで鳴らせない）。
const voice = new Audio();
voice.preload = 'auto';
let ac = null;
function slap(good = true) {
  if (!save.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime;
    const buf = ac.createBuffer(1, ac.sampleRate * 0.09, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.014));
    const src = ac.createBufferSource();
    const low = ac.createBiquadFilter();
    const g = ac.createGain();
    low.type = 'lowpass';
    low.frequency.value = good ? 2600 : 500;
    g.gain.value = 0.5;
    src.buffer = buf;
    src.connect(low).connect(g).connect(ac.destination);
    src.start(t);
  } catch {
    /* 音は出ない */
  }
}
function unlock() {
  voice.muted = !save.sound;
}

// ---------- 読む ----------
let run = 0; // 読みはじめるたびにふえる。古い読みの続きはここで止まる
let clock = 0;
const nowT = () => (performance.now() - clock) / 1000;
/** 1首を読みはじめる。声が鳴りはじめたら（鳴らなければ、すぐ）時計を0にする。 */
async function readOut(id) {
  const mine = ++run;
  $('upper').replaceChildren();
  $('lower').replaceChildren();
  voice.muted = !save.sound;
  voice.src = `voice/${id}.mp3`;
  await Promise.race([voice.play().catch(() => {}), wait(900)]);
  if (mine !== run) return false;
  clock = performance.now() - Math.min(0.5, voice.currentTime || 0) * 1000;
  const all = letters(id);
  let k = 0;
  const step = () => {
    // 取ったあとは、歌がもうぜんぶ出ている
    if (mine !== run || phase === 'after') return;
    const t = nowT();
    while (k < all.length && AT[id][k] <= t) letter(id, k++);
    if (k < all.length) requestAnimationFrame(step);
  };
  step();
  return true;
}
function letter(id, k) {
  const up = upperOf(id);
  const box = k < up ? $('upper') : $('lower');
  if (k === middleOf(id)) box.append(Object.assign(document.createElement('span'), { className: 'gap' }));
  const s = document.createElement('span');
  s.textContent = letters(id)[k];
  s.dataset.k = k + 1;
  if (phase === 'read' || phase === 'yomu') s.className = 'wet';
  box.append(s);
}
/** 歌をぜんぶ出す。key: 決まり字に印。 */
function whole(id, key = 0) {
  const up = upperOf(id);
  const all = letters(id);
  const span = (t, k) => `<span${k === key ? ' class="key"' : ''}>${t}</span>`;
  $('upper').innerHTML = all.slice(0, up).map((t, i) => span(t, i + 1)).join('');
  if (key > up) {
    $('lower').replaceChildren();
    for (let k = up; k < all.length; k++) letter(id, k);
    $('lower').querySelector(`[data-k="${key}"]`)?.classList.add('key');
  } else $('lower').innerHTML = `<span>${BY[id].text[1]}</span><span class="gap"></span><span>${BY[id].text[2]}</span>`;
}

// ---------- 場 ----------
let m = null;
let phase = 'title'; // look 読む前・read 読んでいる・after 取ったあと・ask だれが取ったか・yomu 読むだけ
let lost = null; // いま相手に取られたカード。少しおくれて押したら、何秒の差だったかを言う
let out = false; // お手つきをして、この歌は休み
let seats = [];
const LOOK = {
  mio: { style: 'bob', eye: 'wide', mouth: 'smile' },
  jii: { style: 'bald', mouth: 'o', hair: '#8b8792' },
  daiku: { style: 'short', mouth: 'flat' },
};
const COAT = { mio: '#f2a28f', jii: '#5d9a57', daiku: '#6fb3c4', bucho: '#5d9a57' };
const face = (who) => (LOOK[who] ? `<svg viewBox="-24 -26 48 48"><circle r="23" cx="0" cy="-2" fill="${COAT[who]}"/>${head(0, 0, 17, LOOK[who])}</svg>` : who === 'bucho' ? BUCHO : `<svg viewBox="-24 -26 48 48">${head(-9, 0, 12, LOOK.mio)}${head(10, 0, 12, LOOK.daiku)}</svg>`);
const palm = (col) => `<svg viewBox="-34 -46 68 100"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" fill="${col}"><path d="M-19 54V22C-30 12 -34 0 -31 -5C-27 -10 -21 -4 -18 4V-30C-18 -39 -8 -39 -8 -30V-37C-7 -46 3 -46 3 -37V-32C4 -40 14 -40 14 -31V-20C16 -28 25 -26 25 -18V12C25 26 20 32 18 38V54Z"/><path d="M-8 -30V-6M3 -34V-7M14 -26V-5" fill="none"/></g></svg>`;

function layout() {
  const wide = innerWidth / innerHeight > 1.15;
  app.toggleAttribute('data-wide', wide);
  if (!m || app.dataset.screen !== 'play') return;
  const box = $('board').getBoundingClientRect();
  const n = m.board.length;
  let best = { w: 0 };
  for (let cols = 2; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const gap = Math.max(5, Math.min(12, box.width * 0.015));
    const w = Math.min((box.width - gap * (cols - 1)) / cols, ((box.height - gap * (rows - 1)) / rows) * (120 / 168), 190);
    if (w > best.w + 0.5) best = { w, cols, rows, gap };
  }
  const { w, cols, rows, gap } = best;
  const h = w * 1.4;
  const top = (box.height - rows * h - (rows - 1) * gap) / 2;
  seats = m.board.map((_, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const left = (box.width - inRow * w - (inRow - 1) * gap) / 2;
    return { x: left + (i % cols) * (w + gap), y: top + row * (h + gap), w, h };
  });
  for (const el of $('board').querySelectorAll('[data-at]')) {
    const s = seats[el.dataset.at];
    el.style.cssText = `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px`;
  }
}
function deal() {
  $('board').replaceChildren(
    ...m.board.map((id, i) => {
      const hole = document.createElement('div');
      hole.className = 'hole';
      hole.dataset.at = i;
      return hole;
    }),
    ...m.board.map((id, i) => {
      const b = document.createElement('button');
      b.className = 'kard';
      b.dataset.at = i;
      b.dataset.card = id;
      b.setAttribute('aria-label', `絵のカード ${i + 1}`);
      b.innerHTML = cardSvg(id, 'aria-hidden="true"');
      return b;
    }),
  );
  layout();
  if (!calm) $('board').querySelectorAll('.kard').forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(-24px) rotate(-4deg)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: i * 28, fill: 'backwards', easing: 'ease-out' }));
}
const kard = (id) => $('board').querySelector(`[data-card="${id}"]`);
function say(text, acts = []) {
  $('say').textContent = text;
  $('acts').replaceChildren(
    ...acts.map(([word, fn, main], i) => {
      const b = document.createElement('button');
      b.className = `btn${main ? ' main' : ''}`;
      b.textContent = word;
      b.id = `act${i}`;
      b.addEventListener('click', fn);
      return b;
    }),
  );
  if (m) layout();
}
function counts() {
  $('mine').textContent = m.mine.length;
  $('theirs').textContent = m.theirs.length;
}
const nameOf = () => PEOPLE[m.who]?.name;

function start(who) {
  unlock();
  m = newMatch(who);
  app.dataset.screen = 'play';
  app.dataset.mode = who;
  $('theirFace').innerHTML = face(who);
  $('theirName').textContent = PEOPLE[who]?.name ?? '左の人';
  $('me').querySelector('span').textContent = who === 'two' ? '右の人' : 'あなた';
  $('upper').replaceChildren();
  $('lower').replaceChildren();
  phase = 'look';
  counts();
  say(who === 'two' ? '左の人と右の人で、先に押したほうが取ります。' : save.told ? 'カードを押すと、その歌が出ます。' : '読まれた歌の絵を先に押したほうが取ります。', [['読みはじめる', begin, true]]);
  deal();
  if (m.who !== 'two' && !save.told) FirstHand.show({ at: () => kard(m.board[1]), text: '押してみる', side: 'up' });
}
function begin() {
  FirstHand.hide();
  $('acts').replaceChildren();
  readNext();
}
let timers = [];
const later = (fn, sec) => timers.push(setTimeout(fn, Math.max(0, sec * 1000)));
const still = () => (timers.forEach(clearTimeout), (timers = []));

async function readNext() {
  still();
  out = false;
  phase = 'ready';
  const id = reading(m);
  const lesson = m.who === 'mio' && !save.told && m.at === 0;
  // 部長は、みんなが紙を見ているあいだに、もう別の所にいる
  $('board').querySelectorAll('.bucho').forEach((b) => b.remove());
  if (takeSeat(m)) kard(m.seat)?.insertAdjacentHTML('beforeend', `<span class="bucho">${BUCHO}</span>`);
  say(m.at === 0 && m.who === 'bucho' ? '部長の下のカードは絵が見えません。場にない歌も、4つまざっています。' : '');
  const p = lesson ? null : plan(m);
  const mine = run + 1;
  if (!(await readOut(id)) || mine !== run) return;
  phase = 'read';
  if (p) later(() => theirHand(p), p.t - nowT());
  if (lesson) later(() => phase === 'read' && FirstHand.show({ at: () => kard(id), text: 'この絵！', label: () => { const b = kard(id).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.bottom - 20 }; } }), AT[id][upperOf(id) - 1] + 0.8);
  if (!lesson) later(nobody, lengthOf(id) + (m.left.includes(id) ? 7 : 0.5));
}
function theirHand(p) {
  if (phase !== 'read' || !m.left.includes(p.card)) return;
  const r = touch(m, 'theirs', p.card, nowT());
  const el = kard(p.card);
  hit(el, COAT[m.who], true, r.ok);
  slap(r.ok);
  if (r.ok) return taken('theirs', p.card);
  counts();
  back(r.gave);
  say(r.gave ? `${nameOf()}、お手つき。1枚もらった！` : `${nameOf()}、お手つき。`);
  if (out) later(nobody, lengthOf(reading(m)) - nowT() + 0.6);
}
/** お手つきでカードが動いても、場はそのまま（取ったカードの中での受けわたし）。数字だけ、はずませる。 */
function back(gave) {
  if (!gave || calm) return;
  for (const el of [$('mine'), $('theirs')]) el.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], 300);
}
function hit(el, col, fromTop, ok) {
  if (!el) return;
  const s = seats[el.dataset.at];
  const d = document.createElement('div');
  d.className = 'palm';
  const w = Math.min(s.w * 0.9, 96);
  d.style.cssText = `width:${w}px;height:${w * 1.47}px;left:${s.x + (s.w - w) / 2}px;top:${s.y + (fromTop ? -w * 0.3 : s.h * 0.2)}px`;
  d.innerHTML = palm(col);
  $('board').append(d);
  const turn = fromTop ? 'rotate(180deg) ' : '';
  d.animate([{ transform: `translateY(${fromTop ? -60 : 60}px) ${turn}scale(1.2)`, opacity: 0 }, { transform: `${turn}scale(1)`, opacity: 1, offset: 0.25 }, { transform: turn || 'none', opacity: 1, offset: 0.75 }, { transform: turn || 'none', opacity: 0 }], { duration: ok ? 620 : 520 }).finished.then(() => d.remove(), () => d.remove());
}
function press(id) {
  if (phase === 'look') {
    FirstHand.hide();
    return whole(id);
  }
  if (phase === 'after' && lost?.id === id) {
    const late = nowT() - lost.t;
    lost = null;
    if (late < 2) say(`${Math.max(0.1, late).toFixed(1)}秒おそかった！ ${$('say').textContent}`);
    return;
  }
  if (phase !== 'read' || out || !m.left.includes(id)) return;
  FirstHand.hide();
  const t = nowT();
  if (m.who === 'two') return askWho(id, t);
  const r = touch(m, 'mine', id, t);
  hit(kard(id), '#f7cfa6', false, r.ok);
  slap(r.ok);
  if (r.ok) return taken('mine', id);
  wrong(id, r.gave);
}
function wrong(id, gave) {
  const el = kard(id);
  el.classList.remove('no');
  void el.offsetWidth;
  el.classList.add('no');
  out = true;
  counts();
  back(gave);
  say(m.who === 'two' ? 'お手つき。この歌はおしまい。' : `お手つき。${gave ? `${nameOf()}に1枚わたして、` : ''}この歌は休み。`);
  later(nobody, Math.max(1.2, lengthOf(reading(m)) - nowT() + (m.who !== 'two' && m.left.includes(reading(m)) ? 3 : 0.6)));
}
/** ふたりで: 機械には、だれの手か分からない。聞く。 */
function askWho(id, t) {
  phase = 'ask';
  still();
  hit(kard(id), '#f7cfa6', false, true);
  const ok = id === reading(m);
  slap(ok);
  const by = (side) => () => {
    const r = touch(m, side, id, t);
    phase = 'read';
    if (r.ok) taken(side, id);
    else wrong(id, r.gave);
  };
  say(ok ? '取ったのは？' : 'お手つき！ さわったのは？', [['左の人', by('theirs')], ['右の人', by('mine')]]);
}
function lineOf(id) {
  const now = decides(id, open(m));
  const full = decides(id, m.all);
  const said = letters(id).slice(0, now).join('');
  return { now, text: now < full ? `似た歌がもう出たので、「${said}」で決まり。` : `「${said}」で決まり。` };
}
function taken(side, id) {
  phase = 'after';
  still();
  const { now, text } = lineOf(id);
  whole(id, now);
  const el = kard(id);
  const s = seats[el.dataset.at];
  counts();
  const box = $('board').getBoundingClientRect();
  const to = $(side).getBoundingClientRect();
  el.classList.add('gone');
  lost = side === 'theirs' && m.who !== 'two' && !out ? { id, t: nowT() } : null;
  const done = () => el.remove();
  if (calm) done();
  else el.animate([{ transform: 'none' }, { transform: 'scale(1.22)', offset: 0.18 }, { transform: 'scale(1.22)', offset: 0.6 }, { transform: `translate(${to.left + to.width / 2 - box.left - s.x - s.w / 2}px, ${to.top + 20 - box.top - s.y - s.h / 2}px) scale(.15)` }], { duration: 950, easing: 'ease-in-out' }).finished.then(done, done);
  const who = m.who === 'two' ? (side === 'mine' ? '右の人が取った。' : '左の人が取った。') : side === 'mine' ? '取った！' : `${nameOf()}が取った。`;
  say(`${who}${text}`);
  // 3人が3人とも、どちらが取ったのかを上の数字で確かめていた。取った人を、大きく先に言う。
  const by = document.createElement('b');
  by.textContent = who;
  $('say').firstChild?.replaceWith(by, text);
  layout();
  if (m.who === 'mio' && !save.told) ((save.told = true), store());
  later(goOn, Math.max(1.9, Math.min(lengthOf(id) - nowT() + 0.7, 4.5)));
}
function nobody() {
  if (phase !== 'read') return;
  phase = 'after';
  still();
  const id = reading(m);
  const { now } = lineOf(id);
  whole(id, now);
  // どの絵だったのかを見せてから、つぎへ（お手つきのあとも、ここへ来る）
  const here = m.board.includes(id) && kard(id);
  if (here) {
    here.classList.add('this');
    later(() => here.classList.remove('this'), 2.2);
  }
  say(here ? 'だれも取れなかった。この絵でした。' : '場にない歌でした。');
  later(goOn, here ? 2.6 : 1.9);
}
function goOn() {
  if (phase !== 'after') return;
  phase = 'ready';
  still();
  if (nextReading(m)) readNext();
  else finish();
}

// ---------- 結果 ----------
function finish() {
  run++;
  phase = 'end';
  const d = m.mine.length - m.theirs.length;
  const best = m.log.filter((x) => x.side === 'mine' && x.k >= x.needs).sort((a, b) => a.k - b.k || a.t - b.t)[0];
  const two = m.who === 'two';
  $('endTitle').textContent = d === 0 ? 'ひきわけ' : two ? `${d > 0 ? '右' : '左'}の人の勝ち` : d > 0 ? `${d}枚差で勝ち` : `${-d}枚差で負け`;
  const saved = m.log.filter((x) => x.side === 'mine' && x.needs < decides(x.id, m.all)).length;
  const lines = [two ? `左 ${m.theirs.length}枚、右 ${m.mine.length}枚。` : `あなた ${m.mine.length}枚、${nameOf()} ${m.theirs.length}枚。`];
  if (best && !two && best.k <= upperOf(best.id)) lines.push(`いちばん早かったのは、「${letters(best.id).slice(0, best.k).join('')}」まで聞いて取った1枚。`);
  // 負けたときは、いちばん時間のあった1枚を言う。つぎの手がかりになる
  const spare = (x) => x.t - heardAt(x.id, x.needs);
  const near = m.log.filter((x) => x.side === 'theirs' && x.needs > 1).sort((a, b) => spare(b) - spare(a))[0];
  if (!two && d < 0 && near) lines.push(`いちばん取れそうだったのは、「${letters(near.id).slice(0, near.needs).join('')}」まで聞けば決まる歌。`);
  if (!two && saved && m.who !== 'mio') lines.push(`出た歌を覚えていれば早く取れる歌を${saved}枚取りました。`);
  $('endLine').textContent = lines.join('\n');
  const show = (m.mine.length ? m.mine : m.theirs).slice(0, 20);
  const cols = Math.min(show.length, innerWidth > innerHeight ? 10 : show.length > 12 ? 5 : 4);
  const rows = Math.ceil(show.length / cols);
  const w = Math.min(84, (innerWidth - 32) / cols - 6, (innerHeight * 0.42) / rows / 1.4 - 6);
  $('fan').style.gridTemplateColumns = `repeat(${cols}, ${w}px)`;
  $('fan').innerHTML = show.map((id) => cardSvg(id)).join('');
  const nx = ORDER[ORDER.indexOf(m.who) + 1];
  const go = !two && d > 0 && nx;
  $('again').textContent = go ? `つぎは${PEOPLE[nx].name}` : 'もう一度';
  $('again').onclick = () => start(go ? nx : m.who);
  app.dataset.screen = 'end';
  if (!two) {
    if (save.best[m.who] === undefined || d > save.best[m.who]) save.best[m.who] = d;
    store();
    report(d, best);
  }
}
async function report(d, best) {
  const text = [`ぜんぶ「か」のかるた`, `${nameOf()}と ${m.mine.length}対${m.theirs.length}（${d > 0 ? '勝ち' : d < 0 ? '負け' : 'ひきわけ'}）`, best && best.k <= upperOf(best.id) ? `「${letters(best.id).slice(0, best.k).join('')}」だけ聞いて1枚` : ''].filter(Boolean).join('\n');
  const msg = { type: 'arcade:result', slug: 'zenbu-ka', text };
  try {
    msg.image = await photo(d);
  } catch {
    /* 文だけ送る */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 送る相手がいない */
  }
}
/** 自分が取ったカードを、畳にならべた写真。 */
async function photo(d) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = '#a9ab6b';
  g.fillRect(0, 0, 1280, 800);
  g.fillStyle = '#a0a262';
  for (let y = 0; y < 800; y += 8) g.fillRect(0, y, 1280, 4);
  g.fillStyle = INK;
  g.fillRect(0, 0, 1280, 150);
  g.fillStyle = '#fbf3e0';
  g.textBaseline = 'middle';
  g.font = "800 72px 'Toku', serif";
  g.fillText(`${nameOf()}に ${d === 0 ? 'ひきわけ' : `${Math.abs(d)}枚差で${d > 0 ? '勝ち' : '負け'}`}`, 48, 80);
  const list = m.mine.slice(0, 20);
  const cols = list.length > 10 ? 10 : 5;
  const w = list.length > 10 ? 112 : 180;
  await Promise.all(list.map(async (id, i) => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cardSvg(id, 'width="240" height="336"'))}`;
    await img.decode();
    const inRow = Math.min(cols, list.length - Math.floor(i / cols) * cols);
    const x = (1280 - inRow * (w + 10)) / 2 + (i % cols) * (w + 10);
    const rows = Math.ceil(list.length / cols);
    const y = 150 + (650 - rows * (w * 1.4 + 14)) / 2 + Math.floor(i / cols) * (w * 1.4 + 14);
    g.drawImage(img, x, y, w, w * 1.4);
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.strokeRect(x, y, w, w * 1.4);
  }));
  return c.toDataURL('image/jpeg', 0.86);
}

// ---------- 印刷したカードで遊ぶ: スマホが読み手 ----------
let pile = [];
function reader() {
  unlock();
  hideSheet();
  m = null;
  pile = shuffle(CARDS.map((c) => c.id), Math.random);
  app.dataset.screen = 'play';
  app.dataset.mode = 'yomu';
  phase = 'yomu';
  $('board').innerHTML = '<div id="big"></div>';
  $('upper').replaceChildren();
  $('lower').replaceChildren();
  say('32枚を、絵を上にして広げてください。', [['読みはじめる', () => readerNext(), true]]);
}
async function readerNext() {
  still();
  const id = pile.pop();
  $('big').replaceChildren();
  if (!id) return say('32枚、ぜんぶ読みました。', [['はじめから', reader, true]]);
  const again = async () => {
    still();
    $('big').replaceChildren();
    readOut(id);
  };
  // 絵は、押すまで出さない。紙のカードをさがしている人に、見えてしまうので
  const show = () => {
    run++;
    voice.pause();
    whole(id);
    $('big').innerHTML = cardSvg(id);
  };
  say(`のこり ${pile.length}枚`, [['もう一度', again], ['答えの絵', show], [pile.length ? 'つぎを読む' : 'おわり', readerNext, true]]);
  again();
}

// ---------- えらぶ・遊び方 ----------
function sheet(title, html) {
  $('sheetTitle').textContent = title;
  $('sheetBody').innerHTML = html;
  $('sheet').hidden = false;
  $('shut').focus({ preventScroll: true });
}
const hideSheet = () => ($('sheet').hidden = true);
function chooseWho() {
  const nx = upNext();
  sheet('相手をえらぶ', ORDER.map((w) => {
    const b = save.best[w];
    const note = b === undefined ? `${PEOPLE[w].cards}枚` : b > 0 ? `${b}枚差で勝ち` : b === 0 ? 'ひきわけ' : `${-b}枚差で負け`;
    return `<button class="pick${w === nx ? ' next' : ''}" data-who="${w}"><i>${face(w)}</i><b>${PEOPLE[w].name}</b><em>${note}</em><small>${PEOPLE[w].note}</small></button>`;
  }).join('') + `<button class="pick" data-who="two"><i>${face('two')}</i><b>ふたりで</b><em>16枚</em><small>1台をまん中に置いて、となりの人と</small></button>`);
}
const title = () => {
  still();
  run++;
  voice.pause();
  FirstHand.hide();
  phase = 'title';
  app.dataset.screen = 'title';
  $('goNote').textContent = `相手は${PEOPLE[upNext()].name}`;
};
$('go').addEventListener('click', () => start(upNext()));
$('goWho').addEventListener('click', chooseWho);
$('other').addEventListener('click', chooseWho);
$('top').addEventListener('click', title);
$('home').addEventListener('click', title);
$('goHelp').addEventListener('click', () => sheet('遊び方', `<ul><li>読まれた歌の絵を相手より先に押すと、そのカードがもらえます。</li><li>歌は、ぜんぶ「か」で始まります。どの字で1枚に決まるかは、歌ごとにちがいます。</li><li>もう読まれた歌は二度と出ません。似た歌が先に出ていれば、早く決まります。</li><li>ちがうカードを押すと、お手つき。取ったカードを1枚わたして、その歌は休みです（まだ1枚もなければ、休みだけ）。</li><li>だれかが取ったあと、歌の出ている所を押すと、すぐつぎへ進みます。</li></ul><p>声 VOICEVOX:九州そら</p>`));
$('goPrint').addEventListener('click', () => {
  sheet('印刷して遊ぶ', `<p>32枚の本物のかるたが、A4の紙4枚で作れます。絵のカードが2枚、読むカードが2枚。厚めの紙に片面で。読む人がいないときは、このスマホが読みます。</p><a class="btn" href="karuta.pdf" target="_blank" rel="noopener">PDFをひらく</a><button class="btn" id="yomu">スマホに読んでもらう</button><p>声 VOICEVOX:九州そら</p>`);
  $('yomu').addEventListener('click', reader);
});
$('shut').addEventListener('click', hideSheet);
$('sheet').addEventListener('click', (e) => {
  const who = e.target.closest('[data-who]')?.dataset.who;
  if (who) (hideSheet(), start(who));
  else if (e.target === $('sheet')) hideSheet();
});
$('board').addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-card]');
  if (el) press(el.dataset.card);
});
$('board').addEventListener('keydown', (e) => {
  const el = e.target.closest('[data-card]');
  if (el && (e.code === 'Enter' || e.code === 'Space')) (e.preventDefault(), press(el.dataset.card));
});
for (const id of ['slip', 'foot']) $(id).addEventListener('click', (e) => !e.target.closest('button') && phase === 'after' && goOn());
$('sound').addEventListener('click', () => {
  save.sound = !save.sound;
  $('sound').setAttribute('aria-pressed', String(save.sound));
  voice.muted = !save.sound;
  store();
});
$('sound').setAttribute('aria-pressed', String(save.sound));
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') $('sheet').hidden ? title() : hideSheet();
  else if (e.code === 'KeyM') $('sound').click();
  if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && !e.target.closest('button, a')) e.preventDefault();
});
addEventListener('resize', layout);
// 画面を閉じているあいだは、読まない。もどったら、同じ歌をはじめから
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    voice.pause();
    if (phase === 'read' || phase === 'ready') (still(), run++, (phase = 'away'));
  } else if (phase === 'away' && m) readNext();
});
layout();
title();
