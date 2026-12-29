/* 自分で書いて、じゃまする: 書く → 時計を見ながら言う → 町の3人で試す → 友だちに送る。決まりは jibun.js */
import { LAST, off, say as howFar } from './logic.js';
import { PEOPLE } from './people.js';
import { AIMS, GAP, HASH, LONGEST, MANY, MOST, MOUTHS, TILL, clean, fine, hit, lastHeard, live as minds, mend, pack, trial, unpack, verdict } from './jibun.js';
import { sfx } from './sound.js';

export { HASH };
export const read = unpack;
/** はじめの画面の文 */
export const LEAD = { came: '友だちが言うことを書いて待っています。つられずに、10秒を数えられますか。', broken: 'リンクが途中で切れているようです。もう1回送ってもらってください。' };
const KEY = 'juubyou-damatte:jibun';
const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
let mine = mend(null);
try {
  mine = mend(JSON.parse(localStorage.getItem(KEY)));
} catch {
  /* はじめから書く */
}
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(mine));
  } catch {
    /* 覚えられなくても遊べる */
  }
};
let game = {}; // game.js の道具
let says = [];
let now = 0;
let live = false; // 言っているさいちゅう
let letter = null; // 友だちからとどいたもの
export function setup(o) {
  game = o;
  $('say').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.i) speak(Number(b.dataset.i));
    else if (b.id === 'sayGo') go();
  });
}
export const hide = () => {
  live = false;
  $('say').hidden = true;
};
export const note = () => {
  const full = AIMS.filter((a) => mine.won[a] === 3).length;
  return full ? `${full}/${AIMS.length}` : '友だちに送れる';
};
const secs = (cs) => (cs / 100).toFixed(2);
const NAMES = { kouchou: '校長先生', uso: 'おじさん', kame: '部長' };
const goal = (aim) => `${aim}秒で押させる`;
const bind = (doings) => {
  for (const [id, f] of Object.entries(doings)) $(id).addEventListener('click', f);
};

/* ---- 書く ---- */
export function open() {
  hide();
  game.openCard(`<h2 id="cardTitle" tabindex="-1">何秒で押させる？</h2>
<div class="jAims" role="group" aria-label="押させたい秒">${AIMS.map((a) => `<button data-aim="${a}" aria-label="${a}秒${mine.won[a] === 3 ? '、3人ともできた' : ''}"><b>${a}</b><i class="${mine.won[a] === 3 ? 'is-won' : ''}"></i></button>`).join('')}</div>
<p class="jHead">言うこと（${LONGEST}字まで）</p>
<div class="jWords">${mine.words.map((w, i) => `<input data-i="${i}" type="text" maxlength="${LONGEST}" value="${esc(w)}" autocomplete="off" enterkeyhint="next" aria-label="${i + 1}つめの言葉" placeholder="${['うしろ見て', 'まだ？', '3だっけ', '例: うしろ見て', '例: まだ？', '例: 3だっけ'][i]}" />`).join('')}</div>
<div class="jMouths" role="group" aria-label="だれの口で言う">${MOUTHS.map((m) => `<button data-mouth="${m}" aria-label="${PEOPLE[m].name}">${game.small(m)}</button>`).join('')}</div>
<p class="word-end" id="jNo" role="status"></p>
<div class="acts"><button class="btn main" id="jSay">この言葉で、じゃまする</button><button class="btn" id="jShut">はじめの画面</button></div>`);
  const card = $('card');
  card.scrollTop = 0;
  $('cardTitle').focus({ preventScroll: true });
  const show = () => {
    for (const b of card.querySelectorAll('[data-aim]')) b.setAttribute('aria-pressed', String(Number(b.dataset.aim) === mine.aim));
    for (const b of card.querySelectorAll('[data-mouth]')) b.setAttribute('aria-pressed', String(b.dataset.mouth === mine.mouth));
  };
  const fields = [...card.querySelectorAll('input')];
  card.querySelector('.jAims').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) mine.aim = Number(b.dataset.aim);
    show();
  });
  card.querySelector('.jMouths').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) mine.mouth = b.dataset.mouth;
    show();
  });
  for (const [i, f] of fields.entries()) {
    f.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      if (fields[i + 1]) fields[i + 1].focus();
      else f.blur();
    });
    f.addEventListener('input', () => ($('jNo').textContent = ''));
  }
  bind({
    jShut: () => game.leave(),
    jSay: () => {
      mine.words = fields.map((f) => clean(f.value));
      const bad = mine.words.findIndex((w) => w && !fine(w));
      if (bad >= 0 || !mine.words.some(Boolean)) {
        $('jNo').textContent = bad >= 0 ? 'この言葉は言えません' : '1つは書いてください';
        fields[Math.max(0, bad)].focus();
        return;
      }
      keep();
      again();
    },
  });
  show();
}

/* ---- 時計を見ながら言う ---- */
export function again() {
  says = [];
  live = false;
  game.perform({ face: mine.mouth, alone: true, name: goal(mine.aim), intro: `町の3人が10秒を数えています。\nじゃまして、${mine.aim}秒で押させよう`, words: [], aim: mine.aim });
  const x = (t) => `${((t / TILL) * 100).toFixed(1)}%`;
  $('say').innerHTML = `<div class="jThree">${Object.entries(NAMES).map(([id, name]) => `<div data-who="${id}">${game.small(id)}<span><small>${name}</small><b></b></span></div>`).join('')}</div><div class="jClock"><b id="jNow">0.0</b><div class="jLine"><i class="is-ten" style="left:${x(10)}">10</i><i class="is-aim" style="left:${x(mine.aim)}">${mine.aim}</i><div id="jDots"></div><u id="jHand"></u></div></div>
<div class="jSays">${mine.words.map((w, i) => (w ? `<button data-i="${i}" disabled><kbd>${i + 1}</kbd>${esc(w)}</button>` : '')).join('')}</div>
<button id="sayGo">はじめる</button>`;
  watch(0);
  $('say').hidden = false;
  $('sayGo').focus({ preventScroll: true });
}
function go() {
  if (live) return finish();
  live = true;
  now = 0;
  $('sayGo').textContent = 'ここまで';
  $('sayGo').disabled = true; // 1つ言うまでは、終われない
  for (const b of $('say').querySelectorAll('[data-i]')) b.disabled = false;
  game.talking();
}
export function clock(t) {
  if (!live) return;
  now = Math.min(t, TILL);
  $('jNow').textContent = now.toFixed(1);
  $('jHand').style.left = `${(now / TILL) * 100}%`;
  if (watch(now)) return finish(700);
  if (t >= TILL) finish();
}
/** 3人の「いまの数」。全員が押したら true */
function watch(t) {
  let left = 3;
  for (const { id, time, now: n } of minds({ words: mine.words, says }, t)) {
    const box = $('say').querySelector(`[data-who="${id}"]`);
    const text = time === null ? n : secs(time);
    if (time !== null) left -= 1;
    if (time !== null && !box.className) {
      box.className = hit(time, mine.aim) ? 'is-hit' : 'is-off';
      if (hit(time, mine.aim)) sfx.yes();
      else sfx.no();
    }
    const b = box.querySelector('b');
    if (b.textContent !== text) b.textContent = text;
  }
  return left === 0;
}
function speak(i) {
  if (!live || !mine.words[i] || says.length >= MOST) return;
  const at = Math.round(now * 10) / 10;
  if (says.length && at - says.at(-1)[1] < GAP - 0.001) return;
  says.push([i, at]);
  game.utter(mine.words[i]);
  $('jDots').insertAdjacentHTML('beforeend', `<s style="left:${(at / TILL) * 100}%"></s>`);
  $('sayGo').disabled = false;
  if (says.length === MOST) finish(700);
}
function finish(wait = 0) {
  if (!live) return;
  if (!says.length) return again();
  live = false;
  for (const b of $('say').querySelectorAll('button')) b.disabled = true;
  setTimeout(() => {
    if ($('say').hidden) return; // そのあいだに、はじめの画面へもどった
    game.hushed();
    tried();
  }, wait);
}
/** 1〜6 で言う。受けとったら true */
export function key(e) {
  if ($('say').hidden) return false;
  const i = Number(e.key) - 1;
  if (i >= 0 && i < MANY) {
    if (!e.repeat) speak(i);
    return true;
  }
  return e.key === ' ' || e.key === 'Enter'; // 押したボタンは、ブラウザが押す
}

/* ---- 町の3人で試す ---- */
function tried() {
  const made = { mouth: mine.mouth, aim: mine.aim, words: mine.words, says };
  const three = trial(made);
  const n = three.filter((r) => r.ok).length;
  const best = mine.won[mine.aim] ?? 0;
  if (n > best) mine.won[mine.aim] = n;
  keep();
  const full = AIMS.filter((a) => mine.won[a] === 3).length;
  game.openCard(`<h2 id="cardTitle">${n === 3 ? `3人とも、${mine.aim}秒で押しました` : n ? `3人のうち${n}人が、ねらいどおり` : 'だれも、ねらいどおりになりません'}</h2>
<p class="word-end">${mine.aim}秒の前後1秒なら、ねらいどおり。</p>
<div class="rows">${three.map((r) => `<div class="row${r.ok ? ' is-worst' : ''}">${game.small(r.id)}<span>${NAMES[r.id]}<small>${r.by === null ? '' : `「${esc(mine.words[r.by])}」`}${r.note}</small></span><em>${r.time >= LAST ? '押さない' : `<b>${secs(r.time)}</b><small>${r.ok ? 'ねらいどおり' : r.time < mine.aim * 100 ? 'はやすぎ' : 'おそすぎ'}</small>`}</em></div>`).join('')}</div>
${n === 3 ? `<p class="word-end">${full === AIMS.length ? '7つの秒、ぜんぶできました。' : best < 3 ? `${AIMS.length}つの秒のうち、${full}つできました。` : ''}</p>` : ''}
<p class="word-end" id="sendSay" role="status"></p><input id="url" readonly hidden aria-label="送るリンク" />
<div class="acts"><button class="btn main" id="jSend">友だちに送る</button><button class="btn" id="jAgain">言いなおす</button><button class="btn" id="jWrite">書きなおす</button><button class="btn" id="jShut">はじめの画面</button></div>`);
  if (n === 3) sfx.end();
  bind({
    jSend: () => pass('頭の中で10秒を数えて、押すだけ。横でわたしがしゃべります。', pack(made)),
    jAgain: again,
    jWrite: open,
    jShut: () => game.leave(),
  });
}
async function pass(text, hash) {
  const url = new URL('../../games/juubyou-damatte/', location.href).href.replace(/[?#].*$/, '') + hash;
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
    await navigator.clipboard.writeText(`${text}\n${url}`);
    $('sendSay').textContent = 'リンクをコピーしました。トークなどに貼ってください。';
  } catch (err) {
    if (err?.name === 'AbortError') return;
    $('url').hidden = false;
    $('url').value = url;
    $('url').focus();
    $('url').select();
    $('sendSay').textContent = '下のリンクをコピーして、送ってください。';
  }
}

/* ---- 友だちの側 ---- */
export function listen(came) {
  letter = came;
  game.perform({ face: came.mouth, alone: true, name: '友だちの言葉', intro: 'いいよ、数えて。\nわたしは、だまってるから', words: came.says.map(([i, at]) => [at, came.words[i]]), aim: came.aim });
  $('push').hidden = false;
  $('push').focus({ preventScroll: true });
}
const when = (l, time) => {
  const last = lastHeard(l, time);
  return last ? `「${esc(last[0])}」の${secs(last[1])}秒あとに押しました。` : 'まだ何も言われていないのに押しました。';
};
/** 数え終わった。はじめの1回だけが返事になる */
export function pressed(time, rule) {
  const how = verdict(time, letter.aim);
  const lost = how !== 'no';
  const box = $('result');
  box.innerHTML = `<p class="time"><b>${secs(time)}</b><span>${howFar(time)}</span></p>${rule}
<p class="said">${how === 'hit' ? '友だちの、ねらいどおりでした' : lost ? 'つられました。でも、ねらいとはちがいます' : Math.abs(off(time)) <= 15 ? 'ぜんぜん、つられませんでした' : 'つられませんでした'}</p>
<p class="truth">友だちのねらいは、${letter.aim}秒で押させること。<br />${when(letter, time)}</p>
<p class="truth" id="sendSay" role="status"></p><input id="url" readonly hidden aria-label="送るリンク" />
<div class="acts"><button class="btn main" id="jReply">返事を送る</button><button class="btn" id="jBack">こちらも、じゃまする</button></div>`;
  box.hidden = false;
  // 押した勢いで、とばさない
  for (const b of box.querySelectorAll('button')) b.disabled = true;
  setTimeout(() => {
    for (const b of box.querySelectorAll('button')) b.disabled = false;
    $('jReply')?.focus({ preventScroll: true });
  }, 450);
  bind({
    jReply: () => pass(lost ? `${secs(time)}秒で押しました。だまっててって言ったのに。` : `${secs(time)}秒で押しました。つられてません。`, pack(letter, time)),
    jBack: open,
  });
}
/** 送った側: 返事を開いたら、すぐに結果 */
export function back(l) {
  const how = verdict(l.time, l.aim);
  game.openCard(`<h2 id="cardTitle">${{ hit: 'ねらいどおり、つられました', off: 'つられたけれど、ねらいとはちがいました', no: '友だちは、つられませんでした' }[how]}</h2>
<p class="time"><b>${secs(l.time)}</b><span>${howFar(l.time)}</span></p>${game.ruler(l.time, [l.aim, 'あなたのねらい'], undefined, '友だち')}
<p class="word-end">${when(l, l.time)}</p>
<div class="acts"><button class="btn main" id="jWrite">つぎの言葉を書く</button><button class="btn" id="jShut">はじめの画面</button></div>`);
  bind({ jWrite: open, jShut: () => game.leave() });
}
