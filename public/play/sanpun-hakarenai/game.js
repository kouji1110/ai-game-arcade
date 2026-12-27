import { cold, done, flip, fresh, pass, solve, touch, until } from './logic.js';
import { FROM, LEVELS, extra } from './levels.js';
import { LOOK, dish, glass, paintGlass, room, sizeOf } from './draw.js';
import { hush, sandFor, sfx, sound } from './sound.js';

const SLUG = 'sanpun-hakarenai';
const $ = (id) => document.getElementById(id);
const app = $('app');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let kept = { done: {}, memo: false, mute: false, more: 0 };
try {
  const k = JSON.parse(localStorage.getItem(`${SLUG}:v1`) ?? 'null');
  if (k && typeof k.done === 'object' && k.done) kept = { ...kept, ...k };
} catch { /* はじめて */ }
const keep = () => {
  try {
    localStorage.setItem(`${SLUG}:v1`, JSON.stringify(kept));
    const n = Object.keys(kept.done).length;
    if (n) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: kept.more ? `${LEVELS.length}品と、もう${kept.more}品` : `${LEVELS.length}品のうち${n}品`, updatedAt: Date.now() }));
  } catch { /* 覚えられなくても遊べる */ }
};

let at = 0;
let lv = LEVELS[0];
let s = fresh(lv);
let past = []; // もどすための、前の様子
let log = []; // 図のための、したこと
let busy = false;
let stuck = false;
let missed = false;
const next = () => LEVELS.findIndex((_, i) => !kept.done[i]);
const joined = (g) => [g].flat();
const nameOf = (t) => (t ? `${t}分` : '？');
const labelOf = (i, k) => (lv.quiz && joined(LEVELS[at].glasses[i])[k] === 0 ? 0 : s.u[i].t[k]);

/* ---- 画面を作る ---- */
let units = [];
function build() {
  $('stove').dataset.n = lv.dishes.length;
  $('stove').hidden = !lv.dishes.length;
  $('stove').replaceChildren(...lv.dishes.map((d, i) => {
    const b = document.createElement('button');
    b.className = 'dish';
    b.innerHTML = `<svg viewBox="-54 -66 108 108" aria-hidden="true"></svg><b>${d.name}<em>${d.kind === 'radio' ? 'あと' : ''}${d.min}分</em></b><span></span>`;
    b.addEventListener('click', () => cook(i));
    return b;
  }));
  units = s.u.map((g, i) => {
    const b = document.createElement('button');
    const pair = g.t.length > 1;
    b.className = `unit${pair ? ' is-pair' : ''}`;
    const off = pair ? [-54, 54] : [0];
    const inside = g.t.map((_, k) => {
      const t = labelOf(i, k);
      const z = sizeOf(t);
      return `<g class="one" transform="translate(${off[k]}) scale(${z})">${glass(t, `g${i}${k}`, !!lv.quiz)}</g>`;
    }).join('');
    const tie = pair ? '<rect x="-108" y="-108" width="216" height="13" rx="5" fill="#a8402f"/><rect x="-108" y="95" width="216" height="13" rx="5" fill="#a8402f"/>' : '';
    b.innerHTML = `<svg viewBox="${pair ? -118 : -62} -116 ${pair ? 236 : 124} 246" aria-hidden="true"><g class="body">${tie}${inside}</g>${g.t.map((_, k) => `<g class="tag"><rect x="-25" y="-17" width="50" height="34" rx="6" fill="#fff3d6" stroke="${LOOK[labelOf(i, k)][1]}" stroke-width="3"/><text font-size="24" fill="#1b1622" y="1">${nameOf(labelOf(i, k))}</text></g><text class="left"></text>`).join('')}<text class="from" y="121">${g.t.map((_, k) => FROM[labelOf(i, k)]).join('・')}${lv.quiz && !labelOf(i, 0) ? '' : 'みやげ'}</text></svg>`;
    b.addEventListener('click', () => turn(i));
    return { b, body: b.querySelector('.body'), ones: [...b.querySelectorAll('.one')], tags: [...b.querySelectorAll('.tag')], lefts: [...b.querySelectorAll('.left')], off, deg: g.turn * 180 };
  });
  $('shelf').replaceChildren(...units.map((u) => u.b));
  $('know').hidden = !lv.quiz;
  $('memo').hidden = !!lv.quiz;
  draw();
}
/** 砂時計だけを描く。part = 待っているあいだの、いま何分まで来たか */
function sands(part = 0, falling = false) {
  s.u.forEach((g, i) => {
    const u = units[i];
    const [cos, sin] = [Math.cos((u.deg * Math.PI) / 180), Math.sin((u.deg * Math.PI) / 180)];
    u.body.setAttribute('transform', `rotate(${u.deg})`);
    g.t.forEach((t, k) => {
      const left = Math.max(0, g.top[k] - part) / t;
      const top = lv.quiz && left > 0 && left < 1 ? 0.5 : left; // くもったガラス: あるか、ないかしか見えない
      paintGlass(u.ones[k], g.turn % 2 ? 1 - top : top, u.deg, falling && top > 0);
      const [x, y] = [u.off[k] * cos, u.off[k] * sin];
      u.tags[k].setAttribute('transform', `translate(${x} ${y})`);
      const n = u.lefts[k];
      n.textContent = kept.memo && !lv.quiz && !falling && g.top[k] > 0 ? g.top[k] : '';
      n.setAttribute('x', x);
      n.setAttribute('y', y - 52);
    });
  });
}
function draw(mood = '') {
  $('room').innerHTML = room(lv.who, mood);
  sands();
  s.d.forEach((d, i) => {
    const [b, w] = [$('stove').children[i], lv.dishes[i]];
    const [on, out] = [typeof d.at === 'number', d.at === 'out'];
    b.classList.toggle('is-on', on);
    b.classList.toggle('is-out', out);
    b.querySelector('svg').innerHTML = dish(w.kind, on, out);
    b.querySelector('span').textContent = out ? 'できた' : on ? w.take : w.put;
  });
  s.u.forEach((g, i) => units[i].b.setAttribute('aria-label', `${g.t.map((_, k) => nameOf(labelOf(i, k))).join('と')}の砂時計。${lv.quiz ? (g.top.some((a) => a) ? '砂が残っている' : '砂は落ちきっている') : `上に${g.top.join('分と')}分`}。押すと、ひっくり返す`));
  hand();
}
function hand() {
  const m = until(s);
  $('where').textContent = `${lv.extra ? 'もう1品' : `${at + 1}品め／${LEVELS.length}`}${kept.memo && !lv.quiz ? `　${s.time}分たった` : ''}`;
  $('wait').disabled = busy || stuck;
  $('waitNote').textContent = m ? 'どれかの砂が落ちきるまで' : '砂時計を押して、返してから';
  $('undo').disabled = $('again').disabled = busy || !past.length;
  $('hint').disabled = busy || stuck;
  $('memo').setAttribute('aria-pressed', kept.memo);
  $('wait').classList.toggle('is-idle', !m);
  $('undo').classList.toggle('is-hint', stuck);
}
function say(text, head = '', bad = false) {
  const p = $('say');
  p.classList.toggle('is-bad', bad);
  p.textContent = text;
  if (head) {
    const b = document.createElement('b');
    b.textContent = head;
    p.prepend(b);
  }
}
const calm = () => document.querySelectorAll('.is-hint').forEach((e) => e.classList.remove('is-hint'));

/* ---- すること ---- */
function open(i, made = null) {
  at = i;
  const base = made ?? LEVELS[i];
  const x = base.quiz && base.quiz[Math.floor(Math.random() * base.quiz.length)];
  lv = base.quiz ? { ...base, glasses: base.glasses.map((g) => g || x), x } : base;
  missed = false;
  app.dataset.screen = 'play';
  $('over').hidden = true;
  start();
}
function start() {
  s = fresh(lv);
  past = [];
  log = lv.dishes.flatMap((d, i) => (d.hot ? [['dish', i, 0]] : []));
  busy = stuck = false;
  calm();
  build();
  say(lv.say);
  guide();
}
const mark = () => past.push({ s, log: [...log] });
function turn(i) {
  if (busy || stuck) return;
  calm();
  mark();
  s = flip(s, i);
  log.push(['flip', i, s.time]);
  sfx.flip();
  const u = units[i];
  const [from, to, t0] = [u.deg, s.u[i].turn * 180, performance.now()];
  busy = true;
  hand();
  const step = (now) => {
    const k = still ? 1 : Math.min(1, (now - t0) / 330);
    u.deg = from + (to - from) * (1 - (1 - k) ** 3);
    sands();
    if (k < 1) return requestAnimationFrame(step);
    busy = false;
    draw();
    guide();
  };
  requestAnimationFrame(step);
}
function cook(i) {
  if (busy || stuck || s.d[i].at === 'out') return;
  calm();
  mark();
  const r = touch(s, i, lv);
  s = r.s;
  log.push(['dish', i, s.time]);
  if (r.off === undefined) return sfx.put(), draw(), guide();
  if (r.off) return fail(`${Math.abs(r.off)}分${r.off < 0 ? '早い' : '遅い'}！`, r.off < 0 ? (lv.dishes[i].kind === 'radio' ? 'まだ年は明けていません。' : `${lv.dishes[i].name}は、まだできていません。`) : 'ちょうどを過ぎました。');
  if (done(s)) return win();
  sfx.put();
  draw();
  guide();
}
function fail(head, text) {
  stuck = true;
  missed = true;
  sfx.no();
  draw('no');
  say(`${text}「1つもどす」で、やり直せます。`, head, true);
}
function wait() {
  if (busy || stuck) return;
  calm();
  const m = until(s);
  if (!m) return say('動いている砂がありません。砂時計を押すと、ひっくり返ります。');
  if (cold(s, lv)) return fail('さめちゃう！', '先に出したほうが、待っているあいだにさめます。いっしょに出してください。');
  mark();
  busy = true;
  hand();
  const [t0, long] = [performance.now(), still ? 200 : Math.min(3000, 500 + m * 260)];
  sandFor(long / 1000);
  const step = (now) => {
    const k = Math.min(1, (now - t0) / long);
    sands(m * k, true);
    if (k < 1) return requestAnimationFrame(step);
    s = pass(s, m);
    busy = false;
    sfx.end();
    const over = s.d.findIndex((d, i) => typeof d.at === 'number' && d.at > lv.dishes[i].min);
    if (over >= 0) return fail(lv.dishes[over].kind === 'radio' ? '年が明けちゃった！' : 'のびた！', `${lv.dishes[over].name}は、ちょうどの${lv.dishes[over].min}分を${s.d[over].at - lv.dishes[over].min}分過ぎました。`);
    draw();
    guide();
  };
  requestAnimationFrame(step);
}
function undo() {
  if (busy || !past.length) return;
  ({ s, log } = past.pop());
  stuck = false;
  units.forEach((u, i) => (u.deg = s.u[i].turn * 180));
  calm();
  say(lv.say);
  draw();
  guide();
}
/** 1品めだけは、次に押す所をずっと光らせる */
function guide() {
  if (at === 0 && !lv.extra && !stuck && !done(s)) past.length ? hint() : show(solve(lv, s, 34));
}
function show(r) {
  const [kind, i] = r?.path[0] ?? [];
  (kind === 'flip' ? units[i].b : kind === 'dish' ? $('stove').children[i] : $('wait')).classList.add('is-hint');
}
function hint() {
  if (busy || stuck) return;
  calm();
  if (lv.quiz) return say(s.time ? 'どちらが先に落ちるかで、くらべられます。？が落ちたときに5分を返すと……？' : 'まず、3つともいっしょに返してみましょう。');
  const r = solve(lv, s, 34); // 2つのうち1つを出したあとも、もう1つがちょうどなら出せる
  if (!r) {
    $('undo').classList.add('is-hint');
    return say('ここからだと、ちょうどになりません。いくつかもどしてみてください。');
  }
  const [kind, i] = r.path[0];
  const g = kind === 'flip' ? s.u[i].t.map(nameOf).join('と') : '';
  show(r);
  say(kind === 'flip' ? `ここで、${g}の砂時計を返します。` : kind === 'dish' ? `いま、「${s.d[i].at === null ? lv.dishes[i].put : lv.dishes[i].take}」です。` : 'ここは、このまま待ちます。');
}

/* ---- できた ---- */
/** 何が何分動いて、どこがちょうどになったかの図 */
function chart() {
  const end = Math.max(1, s.time);
  const [L, W, H] = [76, 420, 30];
  const X = (t) => L + (t / end) * (W - L - 12);
  const rows = [];
  s.u.forEach((g, i) => g.t.forEach((T, k) => {
    let [top, from] = [0, 0];
    const bits = [];
    const shut = (now) => {
      const n = Math.min(top, now - from);
      if (n > 0) bits.push([from, from + n]);
      top = Math.max(0, top - (now - from));
    };
    for (const [, j, t] of log.filter((a) => a[0] === 'flip')) {
      if (j !== i) continue;
      shut(t);
      [top, from] = [T - top, t];
    }
    shut(s.time);
    rows.push([nameOf(labelOf(i, k)), bits, LOOK[labelOf(i, k)][0]]);
  }));
  lv.dishes.forEach((d, i) => {
    const t = log.filter((a) => a[0] === 'dish' && a[1] === i).map((a) => a[2]);
    rows.push([d.name.slice(0, 5), [[t[0], t[1]]], '#e2503a', true]);
  });
  const text = (x, y, t, a = 'middle', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}" ${c}>${t}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${rows.length * H + 32}" role="img" aria-label="砂時計が動いていた時間の図">${rows.map(([name, bits, color, hot], r) => text(8, r * H + 25, name, 'start') + bits.map(([a, b]) => `<rect x="${X(a) + 1}" y="${r * H + 8}" width="${X(b) - X(a) - 2}" height="24" rx="5" fill="${color}" stroke="#1b1622" stroke-width="1.5"/>${text((X(a) + X(b)) / 2, r * H + 25, b - a, 'middle', hot ? 'style="fill:#fff"' : '')}`).join('')).join('')}${[...new Set([0, ...log.map((a) => a[2]), s.time])].map((t) => `<path d="M${X(t)} 4V${rows.length * H + 10}" stroke="#1b1622" stroke-opacity=".35" stroke-dasharray="2 4"/>${text(X(t), rows.length * H + 26, t)}`).join('')}</svg>`;
}
function card(html, on) {
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('over').scrollTop = 0;
  $('card').querySelectorAll('[data-do]').forEach((b) => b.addEventListener('click', () => on[b.dataset.do](b)));
  ($('card').querySelector('.main') ?? $('card').querySelector('button'))?.focus({ preventScroll: true });
}
const shut = () => ($('over').hidden = true);
function win() {
  busy = true;
  const best = s.time <= (lv.best ?? 99) && !lv.quiz ? 2 : 1;
  const last = !lv.extra && at === LEVELS.length - 1;
  if (lv.extra) kept.more += 1;
  else kept.done[at] = Math.max(kept.done[at] ?? 0, lv.quiz ? (missed ? 1 : 2) : best);
  keep();
  (last ? sfx.bell : sfx.yes)();
  draw('ok');
  say(lv.ok || 'あけまして、おめでとう！');
  const d = lv.dishes[0];
  const set = joined(lv.glasses.flat()).map(nameOf).join('と');
  const ask = lv.quiz ? 'シールのはがれた砂時計が何分か、5分と8分の砂時計で当てました。' : last ? '停電の大みそか。4分と7分の砂時計だけで、年明けをちょうどに言えました。' : `${set}の砂時計だけで、${lv.dishes.map((x) => `${x.name}の${x.min}分`).join('と')}をはかれました。どうやるか、分かりますか？`;
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: ask }, location.origin);
  } catch { /* ひとりで開いている */ }
  const how = lv.quiz ? `${lv.x}分でした。` : best === 2 ? `${s.time}分でできました。いちばん早いやり方です。` : `${s.time}分でできました。${lv.best}分でできるやり方もあります。`;
  const buttons = `${best < 2 && !lv.quiz ? '<button data-do="again">早いやり方をさがす</button>' : ''}<button data-do="list">えらぶ</button><button class="main" data-do="next">${last || (lv.extra && 1) ? 'もう1品' : '次の人'}</button>`;
  const words = last
    ? `<h2 id="cardTitle">0時、ちょうど。</h2><p>電気がつきました。冷蔵庫がうなり、時計が動きだして、だれかのスマホが鳴ります。</p><p>明るくなった戸だなの奥から、じいちゃんが砂時計を1つ出してきました。「あったぞ、3分の」</p>`
    : `<h2 id="cardTitle">${lv.quiz ? '当たり！' : `ちょうど${lv.dishes.length > 1 ? '、いっしょ' : `${d.min}分`}！`}</h2><p>${lv.ok}</p>`;
  setTimeout(() => {
    busy = false;
    if (app.dataset.screen === 'play') card(`${words}${lv.quiz ? '' : chart()}<p>${how}</p><div class="row">${buttons}</div>`, { again: () => (shut(), start()), list, next: () => (last || lv.extra ? more(!!lv.extra) : open(at + 1)) });
  }, still ? 300 : last ? 1800 : 900);
}
/** again = 「もう1品」を出したあとの、次の「もう1品」 */
const more = (again = false) => open(-1, extra(1 + Math.floor(Math.random() * 1e6), solve, again));
function know() {
  if (busy) return;
  card(`<h2 id="cardTitle">この砂時計は、何分？</h2><div class="pad">${[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `<button data-do="say" data-n="${n}">${n}</button>`).join('')}</div><div class="row"><button data-do="shut">まだはかる</button></div>`, {
    shut,
    say: (b) => {
      shut();
      if (Number(b.dataset.n) === lv.x) return win();
      missed = true;
      sfx.no();
      draw('no');
      say(`${b.dataset.n}分ではないみたい。もう少しはかってみて。`, 'ちがう！', true);
    },
  });
}
function list() {
  const n = next();
  card(`<h2 id="cardTitle">だれのたのみ？</h2><div class="pick">${LEVELS.map((l, i) => `<button data-do="go" data-n="${i}" class="${kept.done[i] ? 'is-done' : ''}"><b>${i + 1} ${l.quiz ? 'これ、何分の？' : l.dishes.map((d) => d.name).join('・')}</b>${kept.done[i] === 2 ? (l.quiz ? '1回で当てた' : 'いちばん早くできた') : kept.done[i] ? 'できた' : i === n ? '次はここ' : '　'}</button>`).join('')}</div><div class="row"><button data-do="more">もう1品（毎回ちがう）</button><button data-do="shut">とじる</button></div>`, { go: (b) => open(Number(b.dataset.n)), more: () => more(), shut });
}
function title() {
  app.dataset.screen = 'title';
  shut();
  const n = next();
  const any = Object.keys(kept.done).length > 0;
  $('goName').textContent = !any ? '台所へ行く' : n < 0 ? 'もう1品' : 'つづき';
  $('goNote').textContent = !any ? '' : n < 0 ? '毎回ちがう注文' : `${n + 1}品め`;
  $('goMore').hidden = !any || n < 0;
}
const mute = () => {
  hush(kept.mute);
  $('sound').setAttribute('aria-pressed', !kept.mute);
  $('titleSound').setAttribute('aria-pressed', !kept.mute);
  $('titleSound').textContent = kept.mute ? '音 切' : '音 入';
};
const swap = () => ((kept.mute = !kept.mute), keep(), mute());

$('go').addEventListener('click', () => (next() < 0 ? more() : open(next())));
$('goMore').addEventListener('click', () => more());
$('goList').addEventListener('click', list);
$('titleSound').addEventListener('click', swap);
$('sound').addEventListener('click', swap);
$('home').addEventListener('click', title);
$('wait').addEventListener('click', wait);
$('undo').addEventListener('click', undo);
$('again').addEventListener('click', () => busy || start());
$('hint').addEventListener('click', hint);
$('know').addEventListener('click', know);
$('memo').addEventListener('click', () => {
  if (busy) return;
  kept.memo = !kept.memo;
  keep();
  sands();
  hand();
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'm') return swap();
  if (!$('over').hidden) {
    if (k === 'escape' && $('card').querySelector('[data-do=shut]')) shut();
    return;
  }
  if (app.dataset.screen !== 'play') return;
  if (k === 'escape') return title();
  if (/^[1-9]$/.test(k) && units[k - 1]) turn(k - 1);
  else if ('asd'.includes(k) && lv.dishes['asd'.indexOf(k)]) cook('asd'.indexOf(k));
  else if (k === ' ' || (k === 'enter' && !(document.activeElement instanceof HTMLButtonElement))) wait();
  else if (k === 'z' || k === 'backspace') undo();
  else if (k === 'r') busy || start();
  else if (k === 'h') hint();
  else return;
  e.preventDefault();
});
mute();
title();
