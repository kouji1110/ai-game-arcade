import { ALL, DREAMS, PLAIN, SMELLS } from './logic.js';
import { picture } from './dreams.js';
import { PEOPLE, face, icon, room } from './room.js';
import { sfx } from './sound.js';
import { DID, MINE, NAME, OFF, SELF, TRIES, WHY, another, check, code, confess, dreams, isOn, lying, run, times, toolsFor } from './wake.js';

const $ = (id) => document.getElementById(id);
const label = (id) => (DREAMS[id] ?? PLAIN[id])[0];
export const linkOf = (way) => `${new URL('../../games/hatsuyume/', location.href).href.replace(/[?#].*$/, '')}#neteiru-aida-ni-nani-shita=${code(way)}`;

/** わたしが寝る夜。env: card（紙を出す）leave（しまう）title（はじめの画面）keep（覚える）save */
export function makeNeru(env) {
  const { save } = env;
  let g = null; // { way, tools, seen, put, at, tries, index, kind }
  let timer = 0;

  function open(night, index = -1, kind = '') {
    clearTimeout(timer);
    const seen = dreams(night.way);
    g = { ...night, seen, put: seen.map(() => null), at: 0, tries: TRIES, index, kind, bad: -1 };
    $('app').dataset.screen = 'neru';
    $('nCount').textContent = kind === 'friend' ? '友だちにさわられた夜' : index < 0 ? `わたしの夜　${seen.length}回` : `わたしの${index + 1}夜め`;
    $('nSay').textContent = kind === 'friend' ? `友だちに見せられた夢です。${times(night.way)}ました。何をされた？` : (night.say ?? `${times(night.way)}ました。何をされた？`);
    $('nTools').dataset.n = String(g.tools.length);
    $('nTools').innerHTML = g.tools.map((t, k) => `<button class="tool" data-tool="${t}" aria-keyshortcuts="${k + 1}">${icon[t]('me')}<b>${NAME[t].replace('蚊取り', '蚊取り<wbr>')}</b></button>`).join('');
    sleep();
  }
  /** 夢だけが、つぎつぎに見える */
  function sleep() {
    clearTimeout(timer);
    $('neru').classList.add('asleep');
    $('nView').innerHTML = '';
    $('nSkip').focus({ preventScroll: true });
    let i = 0;
    const next = () => {
      if (!g || $('app').dataset.screen !== 'neru') return;
      if (i >= g.seen.length) return wake();
      const same = i > 0 && g.seen[i] === g.seen[i - 1];
      if (same || i === 0) big(g.seen[i], i === 0);
      else big(g.seen[i]);
      if (same || g.seen[i] === 'none') jolt();
      $('nTimes').textContent = `${i + 1}回めに、さわられたあと`;
      if (same || g.seen[i] === 'none') sfx.turn();
      else sfx.dream();
      i += 1;
      timer = setTimeout(next, 1900);
    };
    $('nTimes').textContent = 'おやすみなさい';
    $('nName').hidden = true;
    timer = setTimeout(next, 900);
  }
  function wake() {
    clearTimeout(timer);
    $('neru').classList.remove('asleep');
    sfx.wake();
    pick(g.put.findIndex((t) => !t) < 0 ? 0 : g.put.findIndex((t) => !t));
    $('nTools').querySelector('button')?.focus({ preventScroll: true });
  }
  function jolt() {
    const v = $('nView');
    v.classList.remove('jolt');
    void v.offsetWidth;
    v.classList.add('jolt');
  }
  function big(d, first = false) {
    const v = $('nView');
    if (v.dataset.d !== d || !v.firstChild) {
      const still = first || !$('neru').classList.contains('asleep');
      // 寝ているあいだは、前の夢の上に、つぎの夢が広がる
      while (v.children.length > (still ? 0 : 1)) v.firstElementChild.remove();
      v.insertAdjacentHTML('beforeend', `<div class="pic${still ? '' : ' in'}${d === 'none' ? ' none' : ''}">${picture(d)}</div>`);
      v.dataset.d = d;
    }
    $('nName').hidden = false;
    $('nName').textContent = d === 'none' ? '真っ暗' : label(d);
  }
  function pick(i) {
    g.at = i;
    big(g.seen[i]);
    show();
  }
  const word = (i) => {
    const t = g.put[i];
    return !DID[t] ? '' : DID[t][isOn(g.put, i) ? 0 : 1];
  };
  function show() {
    const done = g.put.every(Boolean);
    $('nStrip').dataset.n = String(g.seen.length);
    // 絵を作りなおすと、指の下のボタンが消える。はじめの1回だけ作る
    if ($('nStrip').dataset.of !== g.seen.join()) {
      $('nStrip').dataset.of = g.seen.join();
      $('nStrip').innerHTML = g.seen.map((d, i) => `<li><button class="cell" data-i="${i}"><span class="slot"></span><span class="th${d === 'none' ? ' none' : ''}">${picture(d)}</span></button></li>`).join('');
    }
    [...$('nStrip').querySelectorAll('.cell')].forEach((b, i) => {
      const t = g.put[i];
      b.classList.toggle('now', i === g.at);
      b.classList.toggle('bad', i === g.bad);
      b.setAttribute('aria-pressed', String(i === g.at));
      b.setAttribute('aria-label', `${i + 1}回め。夢は${label(g.seen[i])}。${t ? `答えは${NAME[t]}${word(i) ? `、${word(i)}` : ''}` : 'まだ答えていません'}`);
      b.firstElementChild.innerHTML = t ? `${icon[t]('me')}${word(i) ? `<i>${word(i)}</i>` : ''}` : '<b>？</b>';
    });
    const there = lying(g.put, g.at);
    for (const b of $('nTools').children) {
      const off = there.includes(b.dataset.tool);
      b.classList.toggle('off', off);
      b.lastElementChild.innerHTML = off ? OFF[b.dataset.tool] : NAME[b.dataset.tool].replace('蚊取り', '蚊取り<wbr>');
    }
    $('nTry').innerHTML = done ? `<b>答え合わせ</b><small>あと${g.tries}回</small>` : '<b>答え合わせ</b>';
    $('nTry').disabled = !done;
  }
  function use(t) {
    if ($('neru').classList.contains('asleep') || !g.tools.includes(t)) return;
    const held = g.put.slice(0, g.at).filter((x) => SMELLS.includes(x)).at(-1);
    if (held === t) {
      say(`${NAME[t]}は、もう鼻の前にあります。`);
      return;
    }
    if (SMELLS.includes(t)) sfx.smell();
    else if (t === SELF) sfx.turn();
    else sfx[t]();
    g.put[g.at] = t;
    g.bad = -1;
    const gap = g.put.findIndex((x, i) => !x && i > g.at);
    const any = gap < 0 ? g.put.findIndex((x) => !x) : gap;
    say(any < 0 ? 'これでよければ「答え合わせ」。絵を押すと、なおせます。' : `${any + 1}回めは、何をされた？`);
    pick(any < 0 ? g.at : any);
    if (any < 0) $('nTry').focus({ preventScroll: true });
  }
  const say = (t) => {
    $('nSay').textContent = t;
    $('live').textContent = t;
  };
  function answer() {
    if (g.put.some((t) => !t)) return;
    const wrong = check(g.put, g.seen);
    if (!wrong) return right();
    g.tries -= 1;
    g.bad = wrong.at;
    sfx.up();
    if (!g.tries) return lost();
    pick(wrong.at);
    const saw = label(g.seen[wrong.at]);
    say(wrong.got ? `それだと、${wrong.at + 1}回めの夢は「${wrong.got === 'none' ? '真っ暗' : label(wrong.got)}」。見たのは「${saw}」です。${wrong.at ? 'まちがいは、その前かもしれません。' : ''}` : `${wrong.at + 1}回めの${NAME[g.put[wrong.at]]}は、もう鼻の前にありました。`);
  }
  function lost() {
    env.card(`<h2 id="cardTitle">ごまかされました</h2><p>みんな知らん顔で、おもちを食べています。</p><button class="btn main" data-first data-n="retry">もう1度、寝る</button><button class="btn" data-n="tell">こたえを聞く</button><button class="btn" data-n="title">はじめの画面へ</button>`);
  }
  /** 朝の白状 */
  function right(found = true) {
    const way = found ? g.put : g.way;
    const end = run(way).at(-1);
    const has = [end.smell, ...Object.keys(end.on).filter((t) => end.on[t])].filter(Boolean).map((t) => `has-${t}`).join(' ');
    if (found) {
      if (g.index >= 0) save.mine = Math.max(save.mine, g.index + 1);
      save.found += 1;
      env.keep();
      sfx.morning();
    }
    const more = g.index >= 0 && g.index < MINE.length - 1;
    const gift = g.last && found;
    env.card(
      `<div class="caught">${room('me').replace('<svg ', `<svg class="${has}" `)}</div>
      <h2 id="cardTitle">${gift ? 'お返しでした' : found ? `${way.length}回とも、ばれました` : 'こうでした'}</h2>
      ${g.kind === 'friend' && !way.includes(SELF) ? '<p>友だちが夜中にしたことです。言いわけは家族がします。</p>' : ''}
      <ol class="told">${confess(way).map((c) => `<li>${face(c.who)}<div><b>${PEOPLE[c.who].name}<small>${c.who === 'neko' ? '' : NAME[c.tool]}${!DID[c.tool] ? '' : `${c.who === 'neko' ? '' : '　'}${DID[c.tool][c.on ? 0 : 1]}`}</small></b><p>${c.line}</p></div>${icon[c.tool]('me')}</li>`).join('')}</ol>
      ${gift ? '<p class="gift">富士山と、鷹と、なすび。<br />いつも見せてもらっているから、今夜はみんなで見せたそうです。</p>' : ''}
      ${more ? `<button class="btn main" data-first data-n="${found ? 'on' : 'retry'}">${found ? `わたしの${g.index + 2}夜め` : 'もう1度、寝る'}</button>` : `<button class="btn main" data-first data-n="another">もう1晩、寝る</button>`}
      <button class="btn" data-n="send">友だちにも、この夢を見せる</button>
      <button class="btn" data-n="title">はじめの画面へ</button>`,
      'dawn',
    );
    if (found) post(way);
  }
  async function post(way) {
    const names = g.seen.map((d) => (d === 'none' ? '真っ暗' : label(d))).join('、');
    const text = `寝ているあいだに${times(way).replace('起き', '起きて').replace('さわられ', 'さわられて')}、こんな夢を見ました。\n${names}。\n何をされたか、分かりますか？`;
    let image;
    try {
      image = await env.photo(g.seen);
    } catch {
      /* 絵がなくても、言葉は送る */
    }
    try {
      parent.postMessage({ type: 'arcade:result', slug: 'hatsuyume', text, hash: `#neteiru-aida-ni-nani-shita=${code(way)}`, ...(image ? { image } : {}) }, location.origin);
    } catch {
      /* ひとりで開いているとき */
    }
  }
  const start = (i) => open(MINE[i], i);
  const free = () => open({ way: another(), tools: ALL });
  const ACTS = {
    on: () => (env.leave(), start(g.index + 1)),
    retry: () => (env.leave(), open(g, g.index, g.kind)),
    another: () => (env.leave(), free()),
    tell: () => right(false),
    send: () => env.send(g.way),
    title: () => (env.leave(), stop(), env.title()),
  };
  function stop() {
    clearTimeout(timer);
    $('neru').classList.remove('asleep');
  }
  $('card').addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (b && b.tagName === 'BUTTON') ACTS[b.dataset.n]?.();
  });
  $('nStrip').addEventListener('click', (e) => {
    const b = e.target.closest('.cell');
    if (!b) return;
    pick(Number(b.dataset.i));
    say(`${g.at + 1}回めの夢は「${g.seen[g.at] === 'none' ? '真っ暗' : label(g.seen[g.at])}」。その前に、何をされた？`);
  });
  $('nTools').addEventListener('click', (e) => {
    const b = e.target.closest('.tool');
    if (b) use(b.dataset.tool);
  });
  $('nTry').addEventListener('click', answer);
  $('nAgain').addEventListener('click', sleep);
  $('nSkip').addEventListener('click', wake);
  $('nHome').addEventListener('click', ACTS.title);
  $('nWhy').addEventListener('click', () =>
    env.card(`<h2 id="cardTitle">夢の決まり</h2><p>体に起きたことが、夢ではこうなります。</p><ul class="why">${[...WHY, ...(g.tools.includes(SELF) ? [[SELF, '寝がえり → ねこも洗面器も、いっぺんにどく']] : [])].map(([t, w]) => `<li>${icon[t]('me')}<span>${w}</span></li>`).join('')}</ul><button class="btn main" data-first data-do="shut">もどる</button>`),
  );
  window.addEventListener('keydown', (e) => {
    if ($('app').dataset.screen !== 'neru' || !$('over').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const asleep = $('neru').classList.contains('asleep');
    if (e.key === 'Escape') return ACTS.title();
    if (asleep) return;
    const t = g.tools[Number(e.key) - 1];
    if (t) use(t);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      pick((g.at + (e.key === 'ArrowLeft' ? g.seen.length - 1 : 1)) % g.seen.length);
      $('nStrip').querySelectorAll('.cell')[g.at].focus({ preventScroll: true });
    }
  });
  return { go: () => (save.mine >= MINE.length ? free() : start(save.mine)), friend: (way) => open({ way, tools: toolsFor(way) }, -1, 'friend') };
}
