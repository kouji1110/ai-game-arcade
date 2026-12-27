/* テレビを切ると、休む人たち: 画面と進みかた。絵は draw.js、言葉は words.js、切っているあいだの予定は logic.js */
import { SCENE, handOff, living, wrap } from './draw.js';
import { EACH, SHOWS, TOTAL, at, bests, clean, firstOf, fresh, heardAt, nextShow, plan, seenOf, showDone, turnOn, verdict } from './logic.js';
import { hush, noise, sfx, sound } from './sound.js';
import { SHOW, lastWords } from './words.js';

const SLUG = 'terebi';
const $ = (id) => document.getElementById(id);
const app = $('app');
const play = $('play');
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
const hour = () => new Date().getHours();
const EVERY = SHOWS.flatMap((s) => [0, 1, 2, 3, 4].map((i) => `${s}:${i}`));
const was = load(`${SLUG}:kiroku`) ?? {};
const save = { all: EVERY.filter((id) => Array.isArray(was.all) && was.all.includes(id)), best: Number.isInteger(was.best5) ? was.best5 : null, now: was.now ? clean(was.now, hour()) : null };
sound.on = load(`${SLUG}:muted`) !== true;
let run = fresh(hour());
function keep(over = false) {
  for (const id of run.seen) if (!save.all.includes(id)) save.all.push(id);
  save.now = over ? null : run;
  // best5 は番組が5つになってからの回数。4つのころの best は、くらべられないので持ちこさない
  write(`${SLUG}:kiroku`, { all: save.all, best5: save.best, now: save.now });
  if (save.all.length) write(`arcade:record:${SLUG}`, { label: save.best === null ? `休みを ${TOTAL}のうち ${save.all.length}見つけた` : `${TOTAL}の休みを ${save.best}回で見つけた`, updatedAt: Date.now() });
}
const restOf = (id) => {
  const [s, i] = id.split(':');
  return SHOW[s].rests[i];
};
const still = (id, c = false) => {
  const [s, i] = id.split(':');
  return wrap(SCENE[s].rest[i](1, c), 'aria-hidden="true"');
};

/* ---- テレビ ---- */
/** 'on' 放送中、'off' 切れている、'last' さいごの番組 */
let state = 'on';
let items = [];
let offAt = 0;
let heard = -1;
/** 一度きいたのに、のがした音 */
let missed = new Set();
let hold = null;
let said = 0;
let frame = 0;
let timers = [];
const wait = (ms, f) => timers.push(setTimeout(f, ms));
const quiet = () => (timers.forEach(clearTimeout), (timers = []));
const show = () => run.order[run.nth];
function paint(inner, words) {
  $('pic').innerHTML = wrap(inner);
  if (words !== undefined) $('telop').textContent = words;
}
function air(idle = false) {
  paint(SCENE[show()].on(calm ? 0 : frame % 2, seenOf(run, show()), idle, frame % 9 === 4), hold ? undefined : SHOW[show()].says[said % 4]);
}
/** 0.55秒ごとの2こま */
setInterval(() => {
  if (app.dataset.screen !== 'play' || state !== 'on' || (hold && hold !== 'line') || !$('over').hidden) return;
  frame += 1;
  if (frame % 6 === 0) said += 1;
  air();
}, 550);
function strip(fresh = null) {
  $('found').innerHTML = [0, 1, 2, 3, 4].map((i) => {
    const id = `${show()}:${i}`;
    const got = run.seen.includes(id);
    return `<li class="${id === fresh ? 'is-new' : ''}" aria-label="${got ? restOf(id).name : 'まだ見つけていない'}">${got ? still(id) : missed.has(id) ? restOf(id).word : ''}</li>`;
  }).join('');
}
function label() {
  $('powerWord').textContent = state === 'off' ? 'つける' : '切る';
  $('where').textContent = SHOW[show()].name;
  $('pic').setAttribute('aria-label', `テレビ「${SHOW[show()].name}」`);
}
const hint = (t) => ($('hint').textContent = t);
function begin(again = false) {
  quiet();
  sfx.wake();
  if (again || !save.now) run = fresh(hour());
  else run = save.now;
  missed = new Set();
  app.dataset.screen = 'play';
  tune();
}
/** いまの番組をつける */
function tune() {
  quiet();
  $('over').hidden = true;
  state = 'on';
  play.dataset.on = '1';
  play.classList.remove('is-caught');
  hold = null;
  said = 0;
  $('after').className = '';
  $('power').disabled = false;
  label();
  strip();
  air();
  sfx.theme(SHOWS.indexOf(show()));
  hint(run.seen.length ? '切って、音がしたらつける。' : 'まず、テレビを切ってみてください。');
  if (showDone(run)) finishShow();
  $('power').focus({ preventScroll: true });
}
function press() {
  if ($('power').disabled || !$('over').hidden) return;
  if (state === 'on') turnedOff();
  else if (state === 'off') turnedOn();
}
function lock(ms) {
  $('power').disabled = true;
  wait(ms, () => {
    $('power').disabled = false;
    if (app.dataset.screen === 'play' && $('over').hidden) $('power').focus({ preventScroll: true });
  });
}
function turnedOff() {
  quiet();
  state = 'off';
  play.dataset.on = '0';
  play.classList.remove('is-caught');
  hold = null;
  items = plan(run);
  offAt = performance.now();
  heard = -1;
  word('');
  sfx.off();
  label();
  hint(run.seen.length ? '音がしたら、つける。' : '画面の中から音がしたら、すぐにつける。');
  lock(260);
  requestAnimationFrame(listen);
}
function word(t, work = false) {
  const w = $('word');
  w.className = t ? '' : 'is-gone';
  if (!t) return;
  w.textContent = t;
  const side = [...t].length > 4 ? 6 : 16;
  w.style.setProperty('--x', `${50 + (Math.random() * 2 - 1) * side}%`);
  w.style.setProperty('--y', `${36 + Math.random() * 30}%`);
  w.style.setProperty('--r', `${Math.round(Math.random() * 14 - 7)}deg`);
  void w.offsetWidth;
  w.className = work ? 'is-out is-work' : 'is-out';
}
/** 切れているあいだ、中の音をきく */
function listen() {
  if (state !== 'off' || app.dataset.screen !== 'play') return;
  const now = at(items, performance.now() - offAt);
  if (now.n !== heard) {
    const before = items[heard % items.length];
    if (heard >= 0 && before?.kind === 'rest') {
      missed.add(`${show()}:${before.i}`);
      strip();
    }
    heard = now.n;
    const t = now.kind === 'rest' ? SHOW[show()].rests[now.i].word : now.kind === 'work' ? SHOW[show()].work[0] : '';
    word(t, now.kind === 'work');
    if (t) noise[t]?.();
  }
  requestAnimationFrame(listen);
}
function turnedOn() {
  const t = performance.now() - offAt;
  const now = heardAt(items, t);
  const found = turnOn(run, now, t);
  const s = SHOW[show()];
  state = 'on';
  play.dataset.on = '1';
  word('');
  sfx.on();
  label();
  quiet();
  if (found) {
    const id = `${show()}:${now.i}`;
    hold = 'caught';
    play.classList.add('is-caught');
    paint(SCENE[show()].rest[now.i](0, true), s.rests[now.i].say);
    sfx.caught();
    keep();
    strip(id);
    const left = EACH - seenOf(run, show()).length;
    hint(left ? `「${s.rests[now.i].name}」を見つけた。あと${left}つ。` : `「${s.rests[now.i].name}」を見つけた。5つぜんぶ。`);
    if (!left) {
      $('power').disabled = true;
      wait(3000, finishShow);
      return;
    }
    lock(900);
    wait(3000, () => {
      hold = null;
      play.classList.remove('is-caught');
      air();
    });
    return;
  }
  keep();
  sfx.nothing();
  hold = 'line';
  const idle = now.kind === 'gap';
  if (idle) hold = 'idle';
  $('telop').textContent = idle ? s.idle : s.says[said % 4];
  air(idle);
  hint(now.kind === 'work' ? s.work[1] : now.kind === 'look' ? 'まだ仕事中でした。音がするまで待つ。' : heard > 2 ? 'おしい。音がしているあいだだけ、休んでいます。' : 'ちょっと早かった。音がするまで待つ。');
  lock(450);
  wait(1100, () => {
    hold = null;
    air();
  });
}

/* ---- 番組の終わり ---- */
function card(html, acts) {
  $('card').innerHTML = `${html}<div class="acts"></div>`;
  const box = $('card').querySelector('.acts');
  for (const [t, f, main] of acts) {
    const b = document.createElement('button');
    b.textContent = t;
    if (main) b.className = 'main';
    b.addEventListener('click', f);
    box.append(b);
  }
  $('over').hidden = false;
  $('card').scrollTop = 0;
  (box.querySelector('.main') ?? box.firstElementChild).focus({ preventScroll: true });
}
function finishShow() {
  quiet();
  play.classList.remove('is-caught');
  hold = null;
  air();
  sfx.done();
  if (run.nth === SHOWS.length - 1) {
    card('<h2 id="cardTitle">きょうの番組は、ぜんぶ終わりました</h2><p>もう、おそい時間です。テレビを切って寝ましょう。</p>', [['テレビを切る', lastShow, true]]);
    return;
  }
  const next = SHOW[run.order[run.nth + 1]].name;
  card(`<h2 id="cardTitle">「${SHOW[show()].name}」の休み、5つぜんぶ</h2><p>つぎの番組は「${next}」です。${run.nth === 0 ? 'こんどは仕事の音もまざります。' : 'だんだん、すぐ仕事にもどるようになります。'}</p>`, [
    ['つぎの番組を見る', () => {
      nextShow(run);
      missed = new Set();
      keep();
      tune();
    }, true],
  ]);
}
/** 切ったはずのテレビが、ひとりでにつく。むこうがわの人たちが、こちらを見ている */
function lastShow() {
  quiet();
  sfx.wake();
  $('over').hidden = true;
  state = 'last';
  play.dataset.on = '0';
  $('power').disabled = true;
  $('powerWord').textContent = '切る';
  $('where').textContent = '';
  $('found').innerHTML = '';
  hint('');
  word('');
  sfx.off();
  const lines = lastWords(run, restOf(run.first ?? run.seen[0]).name);
  let n = -1;
  let k = 0;
  const live = setInterval(() => {
    if (state !== 'last' || n < 0) return;
    k += 1;
    $('pic').innerHTML = wrap(living(calm ? 0 : k % 2, lines[Math.min(n, 7)][0]));
  }, 420);
  const stop = () => clearInterval(live);
  const step = () => {
    n += 1;
    if (state !== 'last') return stop();
    if (n >= lines.length) {
      stop();
      $('telop').textContent = '';
      $('pic').innerHTML = wrap(handOff(0));
      wait(1300, () => {
        play.dataset.on = '0';
        sfx.off();
        wait(700, () => {
          $('after').textContent = 'おつかれさまでした。こんどは、あなたが休む番です。';
          $('after').className = 'is-out';
        });
        wait(4800, result);
      });
      return;
    }
    $('telop').textContent = lines[n][1];
    wait(2900, step);
  };
  wait(2300, () => {
    word('カチッ');
    noise['カチッ']();
  });
  wait(3300, () => {
    word('');
    play.dataset.on = '1';
    $('where').textContent = '生放送「あなた」';
    $('pic').innerHTML = wrap(living(0, 'nabe'));
    sfx.on();
    step();
  });
}
function result() {
  quiet();
  state = 'over';
  save.best = save.best === null ? run.presses : Math.min(save.best, run.presses);
  keep(true);
  const best = run.presses === save.best;
  card(`<h2 id="cardTitle">${verdict(run)}</h2><p class="big">${TOTAL}の休みを、${run.presses}回つけて見つけました。</p><p>はずしたのは${run.misses}回。いちばん長く待ったのは${run.longest}秒。${best ? '' : `いままででいちばん少ないのは${save.best}回。`}</p>`, [
    ['見つけた休みをながめる', () => album(result2), false],
    ['もう一度、はじめから', () => begin(true), true],
    ['はじめの画面へ', title],
  ]);
  const text = `「テレビを切ると、休む人たち」\n25の休みを、${run.presses}回つけて見つけた\n${verdict(run)}・いちばん早かったのは「${restOf(bests(run).sort((a, b) => run.quick[a] - run.quick[b])[0]).name}」`;
  photo(run).catch(() => null).then((image) => {
    try {
      parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
    } catch {
      /* 送れない所では、送らない */
    }
  });
}
const result2 = () => card(`<h2 id="cardTitle">${verdict(run)}</h2><p class="big">${TOTAL}の休みを、${run.presses}回つけて見つけました。</p>`, [['見つけた休みをながめる', () => album(result2)], ['もう一度、はじめから', () => begin(true), true], ['はじめの画面へ', title]]);
/** 送る絵: 番組ごとに、いちばん早く見つけた4枚。この人の回だけの組み合わせになる */
async function photo(r) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const x = c.getContext('2d');
  x.fillStyle = '#4b2f45';
  x.fillRect(0, 0, 1280, 800);
  for (const [i, id] of bests(r).entries()) {
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(still(id, true).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" '))}`;
    await img.decode();
    const [px, py] = [130 + (i % 2) * 520, 16 + (i > 1 ? 390 : 0)];
    x.fillStyle = '#f4dcae';
    x.beginPath();
    x.roundRect(px, py, 500, 378, 34);
    x.fill();
    x.save();
    x.beginPath();
    x.roundRect(px + 18, py + 14, 464, 350, 26);
    x.clip();
    x.drawImage(img, px + 17, py + 14, 467, 350);
    x.restore();
  }
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- 見つけた休み ---- */
function album(back) {
  const rows = SHOWS.map((s) => `<h3>${SHOW[s].name}</h3><div>${[0, 1, 2, 3, 4].map((i) => {
    const id = `${s}:${i}`;
    return save.all.includes(id) ? `<button data-id="${id}" aria-label="${restOf(id).name}">${still(id)}</button>` : '<span>？</span>';
  }).join('')}</div>`).join('');
  card(`<h2 id="cardTitle">見つけた休み ${save.all.length}/${TOTAL}</h2><div class="album">${rows}</div>`, [['もどる', back, true]]);
  for (const b of $('card').querySelectorAll('[data-id]')) {
    b.addEventListener('click', () => {
      const id = b.dataset.id;
      sfx.wake();
      noise[restOf(id).word]?.();
      card(`<div class="look">${still(id)}</div><h2 id="cardTitle">${restOf(id).name}</h2><p>「${restOf(id).say}」</p>`, [['ほかの休みも見る', () => album(back), true]]);
    });
  }
}
function title() {
  quiet();
  state = 'on';
  $('over').hidden = true;
  app.dataset.screen = 'title';
  const at = save.now?.seen.length ? save.now : null;
  $('go').querySelector('b').textContent = at ? 'つづきを見る' : 'テレビをつける';
  $('goNote').textContent = at ? `あと${TOTAL - at.seen.length}` : `いまは「${SHOW[firstOf(hour())].name}」`;
  $('goAlbum').hidden = !save.all.length;
  $('go').focus({ preventScroll: true });
}
function help() {
  card('<h2 id="cardTitle">遊び方</h2><p>テレビを切っているあいだ、出ている人たちは休んでいます。</p><p>1. テレビを切る。<br>2. まっくらな画面から「もぐもぐ」のような音がする。<br>3. 音がしているうちに、つける。</p><p>音の文字は画面にも出るので、音を消していても遊べます。番組は5つ、休みは5つずつ。はじめの番組は、いまの時刻で決まります。</p><p>キーボードは、スペースで切る・つける、M で音、Esc ではじめの画面。</p>', [['とじる', title, true]]);
}
function mute() {
  hush(sound.on);
  if (sound.on) sfx.wake();
  write(`${SLUG}:muted`, !sound.on);
  sounds();
}
function sounds() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}

$('go').addEventListener('click', () => begin());
// ポスターのボタンを押しても、つく
document.querySelector('.poster-art').addEventListener('click', () => begin());
$('goAlbum').addEventListener('click', () => album(title));
$('goHelp').addEventListener('click', help);
$('titleSound').addEventListener('click', mute);
$('sound').addEventListener('click', mute);
// まだの所を押すと、のがした音を言う
$('found').addEventListener('click', (e) => {
  const n = [...$('found').children].indexOf(e.target.closest('li'));
  if (n < 0 || !$('over').hidden) return;
  const id = `${show()}:${n}`;
  hint(run.seen.includes(id) ? `「${restOf(id).name}」` : missed.has(id) ? `「${restOf(id).word}」と音がしたとき、だれかが休んでいます。` : 'まだ見つけていない休みです。');
});
$('home').addEventListener('click', title);
$('power').addEventListener('click', press);
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'm' || e.key === 'M') return mute();
  if (e.key === 'Escape') return title();
  if (e.key === ' ' && app.dataset.screen === 'play' && $('over').hidden) {
    e.preventDefault();
    if (!e.repeat) press();
  }
});
/** ほかのアプリを見ているあいだは、むこうも止まる */
let awayAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) awayAt = performance.now();
  else if (state === 'off') offAt += performance.now() - awayAt;
});
sounds();
title();
