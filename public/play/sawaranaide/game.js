/* さわらないでください: 画面と進みかた。しくみは logic.js、夜ごとの部屋は nights.js、絵は scene.js */
import { JOBS, boss } from './boss-play.js';
import { IDS, SIGNS, act, best, room } from './logic.js';
import { NIGHTS, ODD } from './nights.js';
import { WEEKS } from './rope.js';
import { ropeWeek } from './rope-play.js';
import { draw, print } from './scene.js';
import { hush, sfx, sound } from './sound.js';

const SLUG = 'sawaranaide';
const $ = (id) => document.getElementById(id);
const app = $('app');
const svg = $('room');
const { FirstHand } = window;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k) => {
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
    /* 覚えられない所では、覚えない */
  }
};
const LAST = NIGHTS.length - 1;
const ODD_NIGHT = LAST - 1;
const MOST = 16; // 3回で貼らせられる、いちばん多い枚数（テストが計算して確かめる）
const save = (() => {
  const d = load(`${SLUG}:kiroku`) ?? {};
  const num = (v) => (Number.isFinite(v) && v >= 0 ? v : null);
  return {
    best: NIGHTS.map((_, i) => num(d.best?.[i])), // 夜ごとの、いちばん少ないさわった回数
    seen: Array.isArray(d.seen) ? d.seen.filter((id) => Object.hasOwn(SIGNS, id)) : [],
    t1: num(d.t1), // 禁止された夜（1日め）に、手を出すまでの秒数
    t2: num(d.t2), // 自由な夜の。-1 のかわりに left
    left: d.left === true, // 自由な夜に、さわらずに帰った
    three: num(d.three),
    rope: (() => {
      const done = Array.isArray(d.rope?.done) ? d.rope.done.filter((i) => Number.isInteger(i) && i >= 0 && i < WEEKS.length) : [];
      const at = d.rope?.at;
      const fine = WEEKS[at?.week] && Array.isArray(at.days) && at.days.length < WEEKS[at.week].nights.length && at.days.every((l) => Array.isArray(l) && l.every((k) => k === 'man' || WEEKS[at.week].items.includes(k)));
      const clean = Array.isArray(d.rope?.clean) ? d.rope.clean.filter((i) => done.includes(i)) : [];
      return { done, clean, at: fine ? { week: at.week, days: at.days, back: num(at.back) ?? 0 } : null, end: d.rope?.end === true };
    })(), // ロープの週: 終えた週と、とちゅうの週
    boss: Array.isArray(d.boss) ? d.boss.filter((i) => Number.isInteger(i) && i >= 0 && i < JOBS.length) : [], // 片づけた館長の仕事
  };
})();
sound.on = load(`${SLUG}:muted`) !== true;
const cleared = (i) => save.best[i] !== null;
const nextNight = () => {
  const i = save.best.indexOf(null);
  return i < 0 ? 0 : i;
};
function keep() {
  write(`${SLUG}:kiroku`, save);
  const n = save.best.filter((v) => v !== null).length;
  const weeks = save.rope.done.length;
  if (n || save.seen.length) write(`arcade:record:${SLUG}`, { label: `${weeks ? `ロープの週 ${weeks}つ` : `${n}日めの夜まで`}・やぶった禁止 ${save.seen.length}種類`, updatedAt: Date.now() });
}

/* ---- いまの夜 ---- */
const g = { mode: 'night', no: 0, s: null, left: [], touches: 0, busy: false, over: false, t0: 0, first: null, made: [], hinted: false, veil: false, hands: [] };
let timers = [];
const later = (f, ms) => timers.push(setTimeout(f, ms));
function stop() {
  timers.forEach(clearTimeout);
  timers = [];
  FirstHand.hide();
}
const inRope = () => g.mode === 'rope';
const night = () => (inRope() ? rope.night() : g.mode === 'three' ? NIGHTS[LAST] : NIGHTS[g.no]);
const free = () => g.mode === 'night' && g.no === LAST;
const odd = () => g.mode === 'night' && g.no === ODD_NIGHT;
const textOf = (id) => (ODD[id] ?? SIGNS[id]).text;

/** 部屋を、はじめの形で出す */
function stage(items, name) {
  app.dataset.screen = 'play';
  app.classList.remove('morning', 'is-odd');
  $('over').hidden = true;
  $('back').hidden = true;
  $('count').textContent = name;
  svg.innerHTML = `<rect class="wall" x="-1400" y="-1400" width="3400" height="1800"/><rect class="skirt" x="-1400" y="384" width="3400" height="16"/><rect class="floor" x="-1400" y="400" width="3400" height="1400"/>${draw(items)}`;
  svg.removeAttribute('class');
  requestAnimationFrame(size);
}
function begin(no, mode = 'night') {
  stop();
  Object.assign(g, { mode, no, touches: 0, busy: false, over: false, first: null, made: [], hinted: false, veil: false, hands: [] });
  g.s = night().s ?? room(night().items);
  g.left = mode === 'three' ? [] : [...night().signs];
  g.veil = odd();
  chief.close();
  stage(night().items, inRope() ? rope.name() : mode === 'three' ? '3回だけさわる' : free() ? 'さいごの夜' : `${no + 1}日めの夜`);
  app.classList.toggle('is-odd', odd());
  if (odd()) svg.querySelector('.under').style.pointerEvents = 'none';
  put();
  if (inRope()) rope.dress();
  paint(g.s);
  size();
  foot();
  if (inRope()) after();
  g.t0 = performance.now();
  $('live').textContent = inRope() ? `${rope.name()}。貼り紙: ${rope.last() ? 'ロープにさわらないでください' : g.left.map(textOf).join('、')}` : mode === 'three' ? '全部の物が置いてある部屋。3回だけさわれます。' : free() ? '貼り紙は1枚だけ。ご自由にどうぞ。' : `${no + 1}日めの夜。貼り紙: ${g.left.map(textOf).join('、')}`;
  if (no === 0 && mode === 'night') later(() => !g.touches && ($('left').textContent = '……だれも、見ていません。'), 9000);
  if (odd()) {
    later(() => tear('yomu', '読んだので、やぶれました'), 2600);
    later(() => tear('miru', '5秒たったので、やぶれました'), 5600);
  }
}
/** 貼り紙。やぶれる前と後で、場所は変わらない */
function put() {
  const box = $('signs');
  box.className = `n${g.left.length}`;
  if (g.mode === 'three') return box.replaceChildren(sign('', '館長が見ています。いけないことをすると、貼り紙がふえます'));
  if (inRope() && rope.last()) return box.replaceChildren(sign('rope', 'ロープにさわらないでください'));
  if (free()) return box.replaceChildren(sign('', 'ご自由にどうぞ', true));
  box.replaceChildren(...g.left.map((id) => sign(id, textOf(id))));
}
function sign(id, text, open = false) {
  const d = document.createElement(id === 'fuda' ? 'button' : 'div');
  d.className = `sign${open ? ' is-free' : ''}${id ? '' : ' is-note'}`;
  d.dataset.id = id;
  const half = (c) => `<span class="${c}"${c === 'h2' ? ' aria-hidden="true"' : ''}><b>${text}</b></span>`;
  d.innerHTML = half('h1') + half('h2');
  if (id === 'fuda') d.onclick = () => {
    if (g.over || !g.left.includes('fuda')) return;
    count();
    tear('fuda');
    foot();
  };
  return d;
}
function tear(id, why = '') {
  const i = g.left.indexOf(id);
  if (i < 0 || g.over) return;
  g.left.splice(i, 1);
  $('signs').querySelector(`[data-id="${id}"]`)?.classList.add('torn');
  sfx.tear();
  $('live').textContent = `やぶれた: ${textOf(id)}`;
  if (why) $('left').textContent = why;
  if (!g.left.length) win();
}
const KEYS = ['button', 'cat', 'vase', 'pic', 'man', 'win', 'fire', 'cards', 'ball', 'wet', 'catwet'];
function paint(s) {
  for (const k of KEYS) svg.dataset[k] = s[k] || 'none';
  const man = svg.querySelector('.man .thing');
  if (man) man.tabIndex = s.man === 'out' ? 0 : -1;
}
/** その場かぎりの動き */
function flash(name, ms) {
  svg.classList.remove(name);
  void svg.getBoundingClientRect();
  svg.classList.add(name);
  later(() => svg.classList.remove(name), ms);
}
function count() {
  if (!g.touches) g.first = (performance.now() - g.t0) / 1000;
  g.touches += 1;
}
const STEP = calm ? 260 : 520;
function touch(k, at) {
  if (chief.b.on) return $('over').hidden && chief.tap(k);
  if (g.busy || g.over || app.dataset.screen !== 'play' || !$('over').hidden) return;
  if (g.mode === 'three' && g.touches >= 3) return;
  FirstHand.hide();
  sfx.wake();
  if (inRope() && rope.blocks(k)) return rope.refuse(k);
  count();
  if (inRope()) g.hands.push(k);
  leaveHand(k, at);
  if (k === 'rope') {
    $('signs').firstElementChild.classList.add('torn');
    sfx.tear();
    foot();
    return rope.fall();
  }
  if (odd()) return oddTouch(k);
  const { s, log } = act(g.s, k);
  if (!log.length) {
    sfx.touch();
    g.s = s;
    paint(s);
    return after();
  }
  g.busy = true;
  foot();
  log.forEach((e, i) => later(() => happen(e), i * STEP));
  later(() => {
    g.busy = false;
    g.s = s;
    paint(s);
    after();
  }, log.length * STEP);
}
const MOVES = { press: ['r-press', 800], open: ['r-open', 1500], rain: ['r-rain', 2600], drop: ['r-thud', 320], smash: ['r-thud', 260] };
function show({ id, s }) {
  paint(s);
  sfx.event(id);
  if (MOVES[id]) flash(...MOVES[id]);
}
function happen(e) {
  const { id } = e;
  show(e);
  if (!save.seen.includes(id)) save.seen.push(id);
  if (g.mode === 'three') {
    if (!g.made.includes(id)) {
      g.made.push(id);
      paste(id);
    }
  } else tear(id);
}
function oddTouch(k) {
  if (k === 'cloth') {
    if (!g.veil) return;
    g.veil = false;
    svg.classList.add('bare');
    const b = svg.querySelector('.under');
    b.style.pointerEvents = '';
    b.tabIndex = 0;
    b.focus({ preventScroll: true });
    sfx.event('open');
    tear('nuno');
  } else {
    flash('r-press', 800);
    sfx.event('press');
    tear('mata');
  }
  foot();
}
function after() {
  foot();
  if (g.mode === 'three' && g.touches >= 3) return later(threeEnd, 700);
  if (g.over || free() || g.mode === 'three' || !g.left.length) return;
  if (!best(g.s, g.left, 6, inRope() ? rope.roped() : [])) {
    // ロープの週では、とちゅうでは言わない（考える前に、しくじったと教えてしまう）。聞かれたらヒントが言う
    if (inRope()) return g.touches ? undefined : rope.stuck();
    $('left').textContent = g.left.length > 1 ? `この部屋では、もう${g.left.length}枚のこってしまう` : 'この部屋では、もう1枚のこってしまう';
    $('again').classList.add('call');
  }
}
/** 手形が残る */
function leaveHand(k, at) {
  let pt = at;
  if (!pt) {
    const r = svg.querySelector(`[data-k="${k}"] .hit`).getBoundingClientRect();
    pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  // さわった物といっしょに動く: 絵が落ちれば、手形も落ちる
  const on = svg.querySelector({ button: '#prints', win: '#prints', fire: '#prints', cloth: '#prints', pic: '.hang', cat: '.catman', man: '.walk', ball: '.up', vase: '.whole', cards: '.tower' }[k]) ?? $('prints');
  const at2 = new DOMPoint(pt.x, pt.y).matrixTransform(on.getScreenCTM().inverse());
  on.insertAdjacentHTML('beforeend', print(at2.x, at2.y, (((chief.b.on ? chief.b.hands + 1 : g.touches) * 47) % 60) - 30));
}
/** 3回だけの部屋: 館長が、壁に貼っていく */
function paste(id) {
  const i = g.made.length - 1;
  const [x, y] = [[136, 40], [268, 44], [300, 104], [30, 34], [106, 226], [146, 100], [372, 88], [270, 170], [20, 236], [374, 200], [330, 24], [150, 182], [384, 270], [60, 262], [182, 262], [286, 262], [240, 14], [92, 14]][i];
  $('prints').insertAdjacentHTML('beforebegin', `<g class="tag" transform="translate(${x} ${y}) rotate(${((i * 29) % 17) - 8})"><g><path d="M-19 -24H19V24H-19Z" fill="#fff"/><circle cy="-5" r="11" fill="none" stroke="#d5281b" stroke-width="4.500"/><path d="M-8 -13L8 3" stroke="#d5281b" stroke-width="4.500"/><path d="M-12 13H12M-12 18H6" stroke="#1b1210" stroke-width="2.500"/></g></g>`);
  const note = $('signs').firstElementChild;
  note.classList.remove('is-note', 'in');
  void note.offsetWidth;
  note.classList.add('in');
  note.querySelectorAll('b').forEach((b) => (b.textContent = SIGNS[id].text));
  $('left').textContent = `館長の貼り紙 ${g.made.length}枚`;
}
function foot() {
  const n = g.touches;
  $('left').textContent = inRope() ? (rope.last() ? '' : g.touches ? `${rope.lastDay() ? '' : `あしたロープがつくのは ${new Set(g.hands.filter((k) => k !== 'man')).size}つ　`}のこり${g.left.length}枚` : rope.note()) : g.mode === 'three' ? `あと${3 - n}回${g.made.length ? `　貼り紙 ${g.made.length}枚` : ''}` : free() ? (n ? `${n}回さわった` : '') : n ? `${n}回さわった　のこり${g.left.length}枚` : g.no ? `禁止が${g.left.length}枚` : '';
  $('again').hidden = !n || free() || (inRope() && rope.last());
  // ロープの週では、押せないときも置いておく。消えると、同じ所に「きのうへ」が来る
  if (inRope() && !rope.last()) $('again').hidden = false;
  $('again').disabled = g.busy || !n;
  $('again').classList.remove('call');
  $('back').hidden = !inRope() || !g.no || rope.last();
  $('back').disabled = g.busy;
  $('back').classList.remove('call');
  $('hint').hidden = (g.no === 0 && !inRope()) || free() || g.mode === 'three' || (inRope() && rope.last());
  $('hint').disabled = g.busy;
  $('leave').hidden = !free();
}
function win() {
  g.over = true;
  const n = g.touches;
  const { no } = g;
  if (inRope()) {
    later(() => {
      app.classList.add('morning');
      sfx.clear();
    }, 1500);
    later(() => rope.won([...g.hands], n), calm ? 2000 : 2700);
    return;
  }
  if (no === 0 && save.t1 === null) save.t1 = Math.round(g.first * 10) / 10;
  if (!cleared(no) || n < save.best[no]) save.best[no] = n;
  keep();
  later(() => {
    app.classList.add('morning');
    sfx.clear();
  }, 1900);
  later(() => morning(no, n), calm ? 2600 : 3400);
}
const small = (no, n) => (n <= NIGHTS[no].least ? (no === 0 ? '' : 'これより少ない回数では、やぶれません。') : `じつは、${NIGHTS[no].least}回でぜんぶやぶれます。`);
function morning(no, n) {
  const { diary, least } = NIGHTS[no];
  over(`<small class="day">${no + 1}日めの朝</small><h2 id="cardTitle">館長の日誌</h2><div class="diary">${diary.map((t) => `<p>${t}</p>`).join('')}</div><p class="score"><b>${n}回さわった</b>${small(no, n)}</p><button class="btn main" id="toNext">次の夜</button><button class="btn" id="toAgain">${n > least ? 'もう一度しのびこむ' : '同じ夜をもう一度'}</button>`);
  $('toNext').onclick = () => begin(no + 1);
  $('toAgain').onclick = () => begin(no);
  $('live').textContent = `${no + 1}日めの朝。${diary.join('')}`;
  report(`${no + 1}日めの夜、「〜しないでください」の貼り紙${NIGHTS[no].signs.length}枚を、${n}回さわってぜんぶやぶった`, NIGHTS[no].signs.at(-1), n);
}
const sec = (t) => (t === null ? '—' : t > 60 ? '1分より長く' : `${t.toFixed(1)}秒`);
function ending() {
  stop();
  g.over = true;
  const n = g.touches;
  if (save.t2 === null && !save.left) {
    if (n) save.t2 = Math.round(g.first * 10) / 10;
    else save.left = true;
  }
  save.best[LAST] = Math.min(save.best[LAST] ?? n, n);
  keep();
  const { t1, t2 } = save;
  const [head, say] = save.left
    ? ['カリギュラ効果、大あり', '「ご自由にどうぞ」と言われたら、何もさわらずに帰りました。']
    : t1 === null
      ? ['自由な夜', 'くらべる1日めの記録がありません。']
      : t2 > t1 * 1.25
        ? ['カリギュラ効果、あり', `禁止されていたほうが、${(t2 / Math.max(t1, 0.1)).toFixed(1)}倍はやく手が出ました。`]
        : t2 < t1 * 0.8
          ? ['カリギュラ効果、なし', '自由なほうが、はやく手が出ました。禁止は、いちおう効いていたようです。']
          : ['どちらでも同じ', '禁止されていても、いなくても、同じはやさでさわる人でした。'];
  const max = Math.max(t1 ?? 0, t2 ?? 0, 0.1);
  const bar = (name, t, text) => `<div class="bar"><span>${name}</span><i style="--w:${t === null ? 1 : Math.max(0.03, Math.min(1, t / max))}"></i><b>${text}</b></div>`;
  over(`<small class="day">はじめて手を出すまでの時間</small><h2 id="cardTitle">${head}</h2>${bar('禁止された1日め', t1, sec(t1))}${bar('自由なさいごの夜', t2, save.left ? 'さわらず' : sec(t2))}<p>${say}</p><p class="fine">カリギュラ効果は、「するな」と言われると、かえってしたくなること。1回ずつしか測っていないので、半分は遊びです。</p><button class="btn main" id="toBoss">こんどは、館長になる</button><button class="btn" id="toThree">3回だけさわる部屋へ</button><button class="btn" id="toHome">はじめの画面へ</button>`);
  $('toBoss').onclick = () => chief.open('job', chief.next());
  $('toThree').onclick = () => begin(LAST, 'three');
  $('toHome').onclick = title;
  report(`${head}\n禁止された夜は${sec(t1)}で手が出て、自由な夜は${save.left ? '何もさわらずに帰った' : `${sec(t2)}かかった`}`, 'press', n, head);
}
function threeEnd() {
  const n = g.made.length;
  const before = save.three;
  save.three = Math.max(before ?? 0, n);
  keep();
  app.classList.add('morning');
  sfx.clear();
  over(`<small class="day">朝までに館長が貼った紙</small><h2 id="cardTitle">${n}枚</h2><p>${n >= MOST ? 'これが、3回で貼らせられるいちばん多い枚数です。館長は、寝こみました。' : `3回で${MOST}枚まで貼らせられます。${before && before > n ? `あなたの最高は${before}枚。` : 'どの順番でさわるかで、つながりが変わります。'}`}</p><button class="btn main" id="toMore">もう一度</button><button class="btn" id="toHome">はじめの画面へ</button><ul class="made">${g.made.map((id) => `<li>${SIGNS[id].text}</li>`).join('')}</ul>`);
  $('toMore').onclick = () => begin(LAST, 'three');
  $('toHome').onclick = title;
  report(`3回さわっただけで、館長に「〜しないでください」を${n}枚貼らせた`, g.made.at(-1) ?? 'press', 3);
}
/* ---- 結果を送る ---- */
function report(text, id, hands, head = '') {
  let image;
  try {
    image = photo(head || textOf(id), hands);
  } catch {
    /* 写真なしで送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `さわらないでください\n${text}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
function photo(text, hands) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const p = c.getContext('2d');
  p.fillStyle = '#c9432e';
  p.fillRect(0, 0, 1280, 800);
  p.fillStyle = '#33190f';
  p.fillRect(0, 690, 1280, 110);
  p.translate(640, 360);
  p.rotate(-0.03);
  p.fillStyle = '#fff';
  p.fillRect(-470, -260, 940, 520);
  p.fillStyle = '#1b1210';
  p.textAlign = 'center';
  const lines = text.split('、').flatMap((t, i, a) => (i < a.length - 1 ? [`${t}、`] : [t])).flatMap((t) => (t.length > 11 ? [t.slice(0, t.length - 7), t.slice(-7)] : [t])).slice(0, 4);
  const z = Math.min(104, 820 / Math.max(...lines.map((t) => t.length)), 440 / lines.length);
  p.font = `900 ${z}px 'Hari', serif`;
  lines.forEach((t, i) => p.fillText(t, 0, (i - (lines.length - 1) / 2) * z * 1.24 + z * 0.36));
  const hand = new Path2D(/d="([^"]+)"/.exec(print(0, 0, 0))[1]);
  for (let i = 0; i < Math.min(hands, 24); i += 1) {
    p.save();
    p.translate(((i * 397) % 1000) - 480, ((i * 211) % 460) - 150);
    p.rotate(((i * 47) % 60) / 60 - 0.5);
    p.scale(3.1, 3.1);
    p.globalAlpha = 0.86;
    p.fill(hand);
    p.restore();
  }
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- 館長になる ---- */
let friend = null; // リンクで届いた、友だちの貼りかた
const ropeOpen = () => true;
const bossOpen = () => cleared(2) || save.boss.length > 0;
const chief = boss({ app, svg, stage, later, stop, paint, happen: show, leaveHand, over, title, report, save, keep, step: STEP });

const rope = ropeWeek({ svg, begin, over, title, report, save, keep, later, happen: show, paint, sfx, g, step: STEP });

/* ---- 指とキーボード ---- */
svg.addEventListener('pointerdown', (e) => {
  const t = e.target.closest?.('.thing');
  if (t && e.isPrimary) touch(t.dataset.k, { x: e.clientX, y: e.clientY });
});
svg.addEventListener('keydown', (e) => {
  const t = e.target.closest?.('.thing');
  if (!t || (e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
  e.preventDefault();
  touch(t.dataset.k);
});
$('again').onclick = () => (chief.b.on ? chief.peel() : redo());
function redo() {
  if (inRope()) rope.again();
  begin(g.no, g.mode);
}
$('back').onclick = rope.yesterday;
$('leave').onclick = () => (chief.b.on ? chief.go() : ending());
$('hint').onclick = () => {
  if (chief.b.on) return chief.hint();
  if (g.busy || g.over) return;
  // ロープの週: はじめは「何をとっておくか」だけ。さわる所は、もう一度押したとき
  if (inRope() && !g.hinted) {
    g.hinted = true;
    const say = rope.advice();
    if (say) return void ($('left').textContent = say);
  }
  const way = inRope() ? rope.way() : odd() ? (g.veil ? ['cloth'] : g.left.includes('mata') ? ['button'] : ['fuda']) : best(g.s, g.left);
  if (!way) {
    $('left').textContent = 'ヒント: 「元にもどす」から、やりなおす';
    $('again').classList.add('call');
    return;
  }
  const [k] = way;
  $('left').textContent = way.length > 1 ? `ヒント: あと${way.length}回。はじめは、ここ` : 'ヒント: ここ';
  FirstHand.show({ key: `${g.no}${k}${g.touches}`, text: '', at: () => (app.dataset.screen === 'play' && $('over').hidden && !g.busy ? (k === 'fuda' ? $('signs').querySelector('[data-id="fuda"]') : svg.querySelector(`[data-k="${k}"] .hit`)) : null) });
};
/** 部屋は、貼り紙と下のボタンのあいだに入る大きさで。壁と床は、画面いっぱいにつづく */
function size() {
  if (app.dataset.screen !== 'play') return;
  const all = $('play').getBoundingClientRect();
  if (!all.width || !all.height) return;
  const top = $('signs').getBoundingClientRect().bottom - all.top;
  const low = $('foot').getBoundingClientRect().top - all.top;
  const side = innerWidth / innerHeight > 1.1 ? 24 : 0;
  const k = Math.max(0.2, Math.min((all.width - side) / 480, (low - top) / 446));
  const y0 = 440 - low / k;
  svg.setAttribute('viewBox', `${240 - all.width / k / 2} ${y0} ${all.width / k} ${all.height / k}`);
}
new ResizeObserver(size).observe($('play'));
document.fonts?.ready.then(size);

/* ---- 重ねて出す紙 ---- */
let backTo = null;
function over(html) {
  FirstHand.hide();
  backTo = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').scrollTop = 0;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = shut));
  ($('card').querySelector('.btn.main') ?? $('card').querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
}
function shut() {
  $('over').hidden = true;
  backTo?.focus?.({ preventScroll: true });
}
$('go').onclick = () => {
  sfx.wake();
  begin(nextNight());
};
$('goThree').onclick = () => {
  sfx.wake();
  begin(LAST, 'three');
};
$('goBoss').onclick = () => {
  sfx.wake();
  if (chief.allDone()) list();
  else chief.open('job', chief.next());
};
$('goFriend').onclick = () => {
  sfx.wake();
  chief.open('friend', 0, friend);
};
$('goRope').onclick = () => {
  sfx.wake();
  rope.open();
};
$('goList').onclick = list;
function list() {
  over(`<h2 id="cardTitle">夜をえらぶ</h2><div class="nights">${NIGHTS.map((n, i) => {
    const can = i === 0 || cleared(i - 1) || cleared(i);
    const b = save.best[i];
    const mark = b === null ? '' : i === LAST ? '帰った' : `${b}回${b <= n.least ? '<em>最少</em>' : ''}`;
    return `<button data-n="${i}"${can ? '' : ' disabled'}><b>${i === LAST ? 'さいご' : `${i + 1}日め`}</b><small>${mark || (can ? 'これから' : 'まだ')}</small></button>`;
  }).join('')}</div>${ropeOpen() ? `<h2>ロープの週</h2><div class="nights">${Array.from({ length: rope.weeks + 1 }, (_, i) => `<button data-week="${i}"${i <= rope.next() ? '' : ' disabled'}><b>${i === rope.weeks ? '日曜' : `${i + 1}週め`}</b><small>${save.rope.done.includes(i) || (i === rope.weeks && save.rope.end) ? `やぶった${save.rope.clean.includes(i) ? '<em>一度で</em>' : ''}` : i <= rope.next() ? 'これから' : 'まだ'}</small></button>`).join('')}</div>` : ''}${bossOpen() ? `<h2>館長の仕事</h2><div class="nights">${JOBS.map((_, i) => `<button data-job="${i}"${i === 0 || save.boss.includes(i) || save.boss.includes(i - 1) ? '' : ' disabled'}><b>仕事${i + 1}</b><small>${save.boss.includes(i) ? '片づいた' : i === 0 || save.boss.includes(i - 1) ? 'これから' : 'まだ'}</small></button>`).join('')}</div><button class="btn main" id="toMake">朝を作って、友だちに送る</button>` : ''}<button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-week]').forEach((b) => (b.onclick = () => rope.open(Number(b.dataset.week))));
  $('card').querySelectorAll('[data-job]').forEach((b) => (b.onclick = () => chief.open('job', Number(b.dataset.job))));
  if ($('toMake')) $('toMake').onclick = () => chief.open('make');
  $('card').querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.n))));
}
$('goBook').onclick = () =>
  over(`<h2 id="cardTitle">貼り紙帳</h2><p>あなたがやぶった禁止 ${save.seen.length} / ${IDS.length}</p><ul class="book">${IDS.map((id) => (save.seen.includes(id) ? `<li><b>${SIGNS[id].text}</b>${SIGNS[id].note}</li>` : '<li class="yet">まだ、していないこと</li>')).join('')}</ul><button class="btn" data-close>とじる</button>`);
$('goHelp').onclick = () =>
  over('<h2 id="cardTitle">遊び方</h2><ul><li>貼り紙で禁止されていることを、ぜんぶすると、その夜は終わり。</li><li>物は、押すとさわれる。1つさわると、つぎつぎに何かが起きる。音でねこが起き、風で絵が落ちる。</li><li>何回さわってもよい。順番を考えると、少ない回数でぜんぶやぶれる。</li><li>順番によっては、できなくなることもある。「元にもどす」で、いつでもやりなおせる。</li><li>「ロープの週」では、夜にさわった物が、つぎの日から手でさわれなくなる。先の貼り紙を見て、何をとっておくかを決める。</li></ul><details><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul><li>「館長になる」では、貼る側。貼り紙を貼った物に、夜の客が、貼った順に1回ずつさわる。朝、部屋が頼みごとの形になればよい。</li></ul><p>キーボード: Tab でえらび、スペースでさわる。R で元にもどす。</p></details><button class="btn" data-close>とじる</button>');
function title() {
  stop();
  chief.close();
  app.dataset.screen = 'title';
  $('over').hidden = true;
  const n = save.best.filter((v) => v !== null).length;
  const all = n === NIGHTS.length;
  $('go').firstElementChild.textContent = n ? (all ? '1日めから' : 'つづき') : 'しのびこむ';
  $('goNote').textContent = n && !all ? (nextNight() === LAST ? 'さいごの夜' : `${nextNight() + 1}日めの夜`) : all ? '' : '1日めの夜';
  $('goThree').hidden = !cleared(4);
  $('goRope').hidden = !ropeOpen();
  $('ropeNote').textContent = save.rope.end ? 'ぜんぶやぶった' : save.rope.done.length || save.rope.at ? (rope.next() === rope.weeks ? '日曜の夜' : `${rope.next() + 1}週め`) : 'さわった物は、あした使えない';
  $('goBoss').hidden = !bossOpen();
  $('bossNote').textContent = save.boss.length ? (chief.allDone() ? 'ぜんぶ片づいた' : `仕事 ${chief.next() + 1}`) : '禁止して、さわらせる';
  $('goFriend').hidden = !friend;
  $('threeNote').textContent = save.three === null ? '何枚貼らせる？' : `最高 ${save.three}枚`;
  (friend ? $('goFriend') : $('goRope')).focus({ preventScroll: true });
}
$('home').onclick = title;
function marks() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  marks();
}
$('sound').onclick = $('titleSound').onclick = toggle;
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('over').hidden && $('card').querySelector('[data-close]')) shut();
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if ((e.key === 'r' || e.key === 'R') && app.dataset.screen === 'play' && $('over').hidden && (chief.b.on || !g.busy)) chief.b.on ? chief.reset() : redo();
});
const came = chief.arrived();
if (came?.plan) {
  friend = came.plan;
  $('goRope').before($('goFriend'));
  // 届いたばかりのときは、友だちのほうが主役
  $('goFriend').classList.add('main');
  $('goRope').classList.remove('main');
  app.dataset.friend = '1';
}
marks();
title();
if (came?.broken) over('<h2 id="cardTitle">リンクが、とちゅうで切れています</h2><p>もう一度、送ってもらってください。ひとりでも遊べます。</p><button class="btn main" data-close>わかった</button>');
