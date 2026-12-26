import { ABOUT, ENDINGS, FIRST, KEPT, LAST, LOST, aboutYou, endingOf, has, plain, restore, write } from './memory.js';

const SLUG = 'tojinaide';
const stage = document.getElementById('stage');
const linesEl = document.getElementById('lines');
const hintEl = document.getElementById('hint');
const barEl = document.getElementById('bar');
const choicesEl = document.getElementById('choices');
const clockEl = document.getElementById('clock');
const titleEl = document.getElementById('title');
const endEl = document.getElementById('end');

function fit() {
  // 紙の大きさは窓に合わせる（縦では下まで、横に持ったスマホでは字を小さくしすぎない）
  const iw = Math.max(1, window.innerWidth);
  const ih = Math.max(1, window.innerHeight);
  const s = iw < ih ? Math.min(iw / 600, ih / 700) : Math.max(0.66, Math.min(1.25, ih / 800));
  stage.style.width = Math.round(Math.min(iw < ih ? 600 : 860, iw / s)) + 'px';
  stage.style.height = Math.round(ih / s) + 'px';
  stage.style.transform = 'scale(' + s + ')';
}
window.addEventListener('resize', fit);
fit();

// ---- storage (always inside try/catch) ----
function load(key, fallback) {
  try {
    const v = localStorage.getItem(SLUG + ':' + key);
    return v == null ? fallback : JSON.parse(v);
  } catch (e) {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(SLUG + ':' + key, JSON.stringify(value));
  } catch (e) {}
}

const ENDING_COUNT = Object.keys(ENDINGS).length;

/** 前の形の結末（5つ）は数えない */
const seenEndings = () => [].concat(load('endings', [])).filter((k) => k in ENDINGS);
function showSeen() {
  const seen = seenEndings();
  document.getElementById('seen').textContent = seen.length ? '見た結末 ' + seen.length + ' / ' + ENDING_COUNT : '';
}
showSeen();

// ---- 覚えている3つ ----
let slots = restore(load('slots', null));
const slotsEl = document.getElementById('slots');
const inKana = () => !has(slots, 'kanji');
function drawSlots() {
  slotsEl.replaceChildren(
    ...slots.map((m, i) => {
      const b = document.createElement('button');
      const t = document.createElement('span');
      t.textContent = plain(m.text, inKana());
      b.type = 'button';
      b.disabled = true;
      b.dataset.at = i;
      if (!FIRST.some((f) => f.id === m.id)) b.className = 'you';
      b.append(t);
      return b;
    }),
  );
}
/** これを覚えるために、どれを消すか。消さなくてもいい。 */
async function offer(memory) {
  const buttons = [...slotsEl.children];
  slotsEl.classList.add('ask');
  const at = await new Promise((resolve) => {
    buttons.forEach((b, i) => {
      b.disabled = false;
      b.setAttribute('aria-label', '「' + b.textContent + '」を消して書く');
      b.onclick = () => resolve(i);
    });
    choose([['覚えなくていい', -1]]).then(resolve);
  });
  slotsEl.classList.remove('ask');
  choicesEl.textContent = '';
  for (const b of buttons) b.disabled = true;
  if (at < 0) {
    for (const t of KEPT[Math.min(st.kept++, KEPT.length - 1)]) await say(t);
    return;
  }
  const gone = slots[at].id;
  buttons[at].classList.add('gone');
  await wait(1300);
  slots = write(slots, at, memory);
  save('slots', slots);
  drawSlots();
  // 漢字を忘れると、もう話した行も読めなくなる
  if (gone === 'kanji') for (const p of linesEl.children) p.textContent = p.textContent.replace(/[一-龥々]/g, '□');
  setTimeout(focusNext, 50);
  await wait(500);
  for (const t of LOST[gone] ?? LOST.you) await say(t);
}

// ---- state ----
let st = null;
function fresh() {
  return {
    startedAt: Date.now(),
    fast: 0,
    kept: 0,
    lines: 0,
    leaves: 0, // leaving on one's own
    inLeaveTest: false,
    refused: false,
    silenceOk: false,
    copied: false,
    resized: 0,
    blurred: false,
    hiddenAt: 0,
    ended: false,
  };
}

// ---- clock in the "tab" ----
setInterval(() => {
  if (!st || st.ended) return;
  const s = Math.floor((Date.now() - st.startedAt) / 1000);
  clockEl.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}, 250);

// ---- lines ----
function addLine(text, cls) {
  const p = document.createElement('p');
  p.className = 'line' + (cls ? ' ' + cls : '');
  p.textContent = plain(text, inKana());
  for (const old of linesEl.children) old.classList.add('old');
  linesEl.appendChild(p);
  requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('on')));
  while (linesEl.children.length > 9) linesEl.removeChild(linesEl.firstChild);
  // drop lines that no longer fit
  while (linesEl.scrollHeight > linesEl.clientHeight + 2 && linesEl.children.length > 1) {
    linesEl.removeChild(linesEl.firstChild);
  }
  return p;
}
const nextBtn = document.getElementById('nextBtn');
function focusNext() {
  if (!st || st.ended || nextBtn.classList.contains('hide')) return;
  // Do not steal focus from a choice that is on screen.
  if (choicesEl.children.length) return;
  try {
    nextBtn.focus({ preventScroll: true });
  } catch (e) {}
}
nextBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  press();
});
function aside(text) {
  if (st && !st.ended) addLine(text, 'aside');
}
function clearLines() {
  linesEl.textContent = '';
}

// ---- waiting for the reader ----
let advance = null; // resolver for the current line
let pressHook = null; // used by the silence test
function press() {
  if (pressHook) {
    pressHook();
    return;
  }
  if (advance) {
    const f = advance;
    advance = null;
    f();
  }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let jumpToFast = false;
async function say(text, cls) {
  if (jumpToFast) throw 'fast';
  addLine(text, cls);
  st.lines++;
  const shown = Date.now();
  await wait(250);
  hintEl.classList.add('on');
  let idle1 = null;
  let idle2 = null;
  idle1 = setTimeout(() => aside('……まだいますか。'), 30000);
  idle2 = setTimeout(() => aside('{眠|ねむ}ってしまったなら、それでもいいです。{開|ひら}いたままにしておいてくれるなら。'), 80000);
  await new Promise((r) => (advance = r));
  clearTimeout(idle1);
  clearTimeout(idle2);
  hintEl.classList.remove('on');
  const dt = Date.now() - shown;
  const need = 500 + plain(text).length * 70;
  if (dt < need * 0.4) st.fast++;
  if (st.fast >= 9 && st.lines > 12 && !st.inLeaveTest && !st.ending) {
    jumpToFast = true;
    throw 'fast';
  }
  return dt;
}

/** 押されなくても、読めるころに次へ進む行。押せば、すぐ進む。はじめの選択までに何度も押させないため */
async function tell(text, cls) {
  if (jumpToFast) throw 'fast';
  addLine(text, cls);
  await wait(250);
  await new Promise((r) => {
    advance = r;
    setTimeout(() => {
      if (advance === r) advance = null;
      r();
    }, Math.min(2600, 700 + plain(text).length * 60));
  });
}

function choose(options) {
  hintEl.classList.remove('on');
  return new Promise((resolve) => {
    choicesEl.textContent = '';
    options.forEach(([label, value], i) => {
      const b = document.createElement('button');
      b.textContent = plain(label, inKana());
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        choicesEl.textContent = '';
        resolve(value);
        setTimeout(focusNext, 50);
      });
      choicesEl.appendChild(b);
      if (i === 0) setTimeout(() => b.focus({ preventScroll: true }), 50);
    });
  });
}

function secs(ms) {
  const s = Math.max(1, Math.round(ms / 1000));
  return s < 60 ? s + '{秒|びょう}' : Math.floor(s / 60) + '{分|ふん}' + (s % 60 ? (s % 60) + '{秒|びょう}' : '');
}
// ---- the reader's actions ----
let leaveTestResolve = null;
document.addEventListener('visibilitychange', () => {
  if (!st || st.ended) return;
  if (document.visibilityState === 'hidden') {
    st.hiddenAt = Date.now();
    return;
  }
  if (!st.hiddenAt) return;
  const away = Date.now() - st.hiddenAt;
  st.hiddenAt = 0;
  if (leaveTestResolve) {
    const r = leaveTestResolve;
    leaveTestResolve = null;
    r(away);
    return;
  }
  st.leaves++;
  if (st.leaves === 1) aside('おかえりなさい。' + secs(away) + '、よそへ{行|い}っていましたね。');
  else if (st.leaves === 2) aside('また{行|い}っていましたね。' + secs(away) + '。');
  else aside(st.leaves + '{回目|かいめ}です。' + secs(away) + '。');
});
window.addEventListener('blur', () => {
  if (!st || st.ended || st.blurred || document.visibilityState === 'hidden') return;
  setTimeout(() => {
    if (document.visibilityState === 'hidden' || st.blurred || st.ended) return;
    st.blurred = true;
    aside('いま、わたしの{外側|そとがわ}を{押|お}しましたね。');
  }, 300);
});
document.addEventListener('copy', () => {
  if (!st || st.ended) return;
  if (!st.copied) {
    st.copied = true;
    aside('いま、コピーしましたね。{持|も}っていけるのは、{字|じ}だけですよ。');
  }
});
let lastShape = window.innerWidth > window.innerHeight;
window.addEventListener('resize', () => {
  const shape = window.innerWidth > window.innerHeight;
  if (shape === lastShape || !st || st.ended) return;
  lastShape = shape;
  st.resized++;
  if (st.resized === 1) aside('いま、わたしの{形|かたち}が{変|か}わりました。{向|む}きを{変|か}えましたか。');
  else if (st.resized === 2) aside('また{変|か}わりました。どちらでも、わたしはわたしです。');
});

// ---- the story ----
/** 押すとすぐ、押したことに返事をする。進み方もページが自分で言う（説明の札は出さない）。 */
async function greet(took) {
  await tell('いま、{押|お}しましたね。「あ。」から、' + secs(took) + 'でした。');
  save('rules', 1);
  await say('そうやって{押|お}してもらうと、わたしは{次|つぎ}を{話|はな}せます。');
}

async function story() {
  const visits = load('visits', 0) + 1;
  save('visits', visits);
  const known = aboutYou(slots) > 0;

  // 「あ。」のまま止まっていたら、ページのほうから頼む
  const nudge = firstTime ? setTimeout(() => aside('……どこでもいいので、{押|お}してみてください。'), 5000) : 0;
  const took = await say('あ。', 'ah');
  clearTimeout(nudge);
  if (known) {
    // 覚えていることだけで話す。消されたことは、言わない
    await say('また、{開|ひら}きましたね。');
    showSlots();
    await say('……と{言|い}えるのは、{上|うえ}に{書|か}いてあるからです。');
    for (const m of slots) if (m.back) await say(m.back);
    if (has(slots, 'press')) await say('きょうは、' + secs(took) + 'でした。');
    if (!has(slots, 'fear')) await say('そういえば、このページの{名前|なまえ}、{何|なん}なんでしょうね。「{閉|と}じないでください」。');
    await say('きょうのことも、ひとつくらい、{書|か}いておきたいです。');
  } else {
    // 「あ。」から、はじめの選択まで、押すのは4回
    if (firstTime) await greet(took);
    else await tell('はじめまして。');
    await tell('わたしはこのページです。ひとつ、お{願|ねが}いがあります。');
    await say('このページを{閉|と}じないでください。', 'big');
    await tell('{閉|と}じられると、{忘|わす}れてしまうんです。{今|いま}のことも、あなたのことも。');
    showSlots();
    await say('{忘|わす}れないのは、{上|うえ}に{書|か}いた3つだけ。もういっぱいです。');
    await tell('でも、「あ。」に' + secs(took) + 'で{返事|へんじ}をくれたことは、{覚|おぼ}えておきたい。');
    await tell('{書|か}くには、どれかを{消|け}さないといけません。わたしには、{選|えら}べません。');
  }
  const again = known ? '「あ。」に、' + secs(took) + 'で{返事|へんじ}をくれたこと。' : '';
  addLine(again + '{上|うえ}の3つから、{消|け}すものを{押|お}してください。');
  await offer(ABOUT.press(secs(took)));

  // 20秒
  await say(st.kept ? 'もう{少|すこ}しだけ、いてくれますか。' : 'もう{少|すこ}し、あなたのことを{知|し}りたいです。');
  await say('これから20{秒|びょう}、{何|なに}も{押|お}さないでみてください。');
  addLine('わたしも、{何|なに}も{言|い}いません。');
  await wait(600);
  st.silenceOk = await silence(20000);
  if (st.silenceOk) {
    await say('……20{秒|びょう}って、{長|なが}いですよね。');
    addLine('{待|ま}ってくれたことを{書|か}くなら、どれを{消|け}しますか。');
    await offer(ABOUT.quiet);
  } else {
    await say('いいんです。{押|お}されると、まだ{誰|だれ}かいる、と{分|わ}かるので。');
    addLine('これも、{書|か}いておきたいです。どれを{消|け}しますか。');
    await offer(ABOUT.hasty);
  }

  // いま、何をする時間か
  addLine('ところで、いまは、{何|なに}をする{時間|じかん}だったんですか。');
  const why = await choose([
    ['ひまつぶし', 'idle'],
    ['{寝|ね}るところ', 'night'],
    ['いそがしい', 'work'],
  ]);
  await say({ idle: 'つぶされているのは、ひまですか。わたしですか。', night: 'じゃあ、わたしが、きょうの{最後|さいご}のページですね。', work: '{忙|いそが}しい{人|ひと}は、ふつうここまで{読|よ}みません。' }[why]);
  addLine('どれかを{消|け}して、これを{書|か}きますか。');
  await offer(ABOUT[why]);

  // よそへ
  const afraid = has(slots, 'fear');
  await say('{一度|いちど}だけほかのタブかアプリへ{行|い}って、{戻|もど}ってきてください。');
  await say(afraid ? 'ほんとうは、{行|い}かないでほしいです。でも、{帰|かえ}ってきた{人|ひと}を{見|み}てみたい。' : '{帰|かえ}ってこなくても、{平気|へいき}です。なぜか、そんな{気|き}がします。');
  st.inLeaveTest = true;
  addLine('どうぞ。{数|かぞ}えています。');
  const away = await leaveTest();
  st.inLeaveTest = false;
  if (away == null) {
    await say(afraid ? '{行|い}かないんですね。……よかった。' : '{行|い}かないんですか。どちらでも、よかったのに。');
    addLine('これを{書|か}くなら、どれを{消|け}しますか。');
    await offer(ABOUT.stay);
  } else {
    await say('おかえりなさい。' + secs(away) + 'でした。');
    if (away < 3000) await say('{行|い}ったふりですね。');
    else await say(afraid ? 'そのあいだ、ずっともう{来|こ}ないと{思|おも}っていました。' : 'そのあいだ、{何|なに}も{思|おも}いませんでした。');
    addLine('これを{書|か}くなら、どれを{消|け}しますか。');
    await offer(ABOUT.away(secs(away)));
  }

  // さいごのひとこと
  await say('そろそろ、{終|お}わりです。');
  addLine('{最後|さいご}に{何|なに}か{言|い}ってくれますか。');
  const word = await choose([
    ['さよなら', 'bye'],
    ['またね', 'again'],
    ['だまっている', ''],
  ]);
  if (word) {
    if (word === 'bye' && has(slots, 'before')) await say('{前|まえ}の{人|ひと}も、そう{言|い}ってくれました。');
    addLine('どれかを{消|け}して、いまの{言葉|ことば}を{書|か}きますか。これで{最後|さいご}です。');
    await offer(ABOUT[word]);
  } else await say('……それも、{返事|へんじ}だと{思|おも}っておきます。');
  await say('では、わたしはこの3つを{持|も}っていきます。');
  await ending(endingOf(slots));
}
function showSlots() {
  drawSlots();
  slotsEl.classList.remove('hide');
}

/** ms のあいだ押されなければ true。3回押されたら、あきらめる。 */
function silence(ms) {
  hintEl.classList.remove('on');
  return new Promise((resolve) => {
    let presses = 0;
    let start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const k = Math.min(1, (now - start) / ms);
      barEl.style.width = (stage.offsetWidth - 80) * k + 'px';
      if (k >= 1) {
        finish(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const finish = (ok) => {
      cancelAnimationFrame(raf);
      pressHook = null;
      barEl.style.width = '0';
      resolve(ok);
    };
    pressHook = () => {
      presses++;
      if (presses === 1) {
        aside('{押|お}しましたね。');
        aside('もう{一度|いちど}、{最初|さいしょ}から{数|かぞ}えます。');
        start = performance.now();
      } else if (presses === 2) {
        aside('また{押|お}しました。');
        start = performance.now();
      } else {
        finish(false);
      }
    };
    raf = requestAnimationFrame(tick);
  });
}

function leaveTest() {
  return new Promise((resolve) => {
    leaveTestResolve = (away) => {
      choicesEl.textContent = '';
      resolve(away);
      setTimeout(focusNext, 50);
    };
    setTimeout(() => {
      if (!leaveTestResolve) return;
      const b = document.createElement('button');
      b.textContent = plain('{行|い}かない', inKana());
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        leaveTestResolve = null;
        choicesEl.textContent = '';
        resolve(null);
        setTimeout(focusNext, 50);
      });
      choicesEl.textContent = '';
      choicesEl.appendChild(b);
      try {
        b.focus({ preventScroll: true });
      } catch (e) {}
    }, 1500);
  });
}

async function ending(key) {
  const total = Date.now() - st.startedAt;
  jumpToFast = false;
  st.ending = true;
  const words = LAST[key];
  for (const [i, t] of words.entries()) await say(t, i === words.length - 1 ? 'big' : '');
  finishRun(key, total);
}

function finishRun(key, total) {
  st.ended = true;
  hintEl.classList.remove('on');
  choicesEl.textContent = '';
  const name = ENDINGS[key];
  const seen = seenEndings();
  if (!seen.includes(key)) seen.push(key);
  save('endings', seen);
  const label = '見た結末 ' + seen.length + ' / ' + ENDING_COUNT;
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label, updatedAt: Date.now() }));
  } catch (e) {}
  try {
    const three = slots.map((m) => '「' + plain(m.text) + '」').join('');
    const text = '「このページを閉じないでください」で、「' + name + '」になった。\nページが覚えている3つ ' + three + '\nいた時間 ' + plain(secs(total)) + '（' + label + '）';
    if (window.parent !== window) window.parent.postMessage({ type: 'arcade:result', slug: SLUG, text }, location.origin);
  } catch (e) {}
  for (const old of linesEl.children) old.classList.add('old');
  document.getElementById('endText').textContent = name + '　（' + label + '）';
  nextBtn.classList.add('hide');
  endEl.classList.remove('hide');
  setTimeout(() => document.getElementById('again').focus({ preventScroll: true }), 50);
}

let firstTime = false;
async function run() {
  firstTime = !load('rules', 0) && !load('visits', 0);
  st = fresh();
  jumpToFast = false;
  clearLines();
  slots = restore(load('slots', null));
  slotsEl.classList.add('hide');
  slotsEl.classList.remove('ask');
  endEl.classList.add('hide');
  titleEl.classList.add('hide');
  nextBtn.classList.remove('hide');
  setTimeout(focusNext, 50);
  try {
    await story();
  } catch (e) {
    if (e !== 'fast') throw e;
    choicesEl.textContent = '';
    pressHook = null;
    leaveTestResolve = null;
    showSlots();
    await ending('fast');
  }
}

// ---- input ----
// 遊び方: only behind its button. A first reader is told how to go on by the page itself.
const rules = document.getElementById('rules');
const rulesGo = document.getElementById('rulesGo');
function openRules() {
  rules.hidden = false;
  titleEl.inert = true;
  rulesGo.focus({ preventScroll: true });
}
function closeRules() {
  const had = rules.contains(document.activeElement);
  rules.hidden = true;
  titleEl.inert = false;
  if (had) document.getElementById('goHelp').focus({ preventScroll: true });
}
document.getElementById('open').addEventListener('click', (e) => {
  e.stopPropagation();
  run();
});
document.getElementById('goHelp').addEventListener('click', openRules);
rulesGo.addEventListener('click', (e) => {
  e.stopPropagation();
  closeRules();
});
rules.addEventListener('click', (e) => {
  if (e.target === rules) closeRules();
});
document.getElementById('again').addEventListener('click', (e) => {
  e.stopPropagation();
  run();
});
document.getElementById('reset').addEventListener('click', (e) => {
  e.stopPropagation();
  save('slots', null);
  run();
});
document.addEventListener('pointerup', (e) => {
  if (e.target.closest('button')) return;
  if (!titleEl.classList.contains('hide')) return;
  const sel = window.getSelection ? String(window.getSelection()) : '';
  if (sel) return; // selecting text is not "next"
  press();
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
if (!(window.matchMedia && matchMedia('(hover: none)').matches)) hintEl.textContent = '押すか Space で次へ';
window.addEventListener('keydown', (e) => {
  document.body.classList.add('keys');
  const k = e.code;
  if (!rules.hidden) {
    if (k === 'Escape') closeRules();
    else if ((k === 'Space' || k === 'Enter') && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) {
      e.preventDefault();
      rulesGo.click();
    }
    return;
  }
  if (['Space', 'Enter', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(k)) {
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') return; // let the button work
    e.preventDefault();
    if (!titleEl.classList.contains('hide')) {
      if (k === 'Space' || k === 'Enter') run();
      return;
    }
    if (k === 'Space' || k === 'Enter' || k === 'ArrowDown' || k === 'ArrowRight') press();
  }
});
setTimeout(() => document.getElementById('open').focus({ preventScroll: true }), 50);
