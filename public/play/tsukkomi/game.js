import { HALL, NETA, NEVER, PRE, TOTAL, beatAt, best, ending, endsOf, foundIn, found, fromCode, heard, hit, laughs, letter, pressed, versus, noses, softly, line, open, toCode } from './logic.js';
import { BOX, HARISEN, MAN, ORDER, TURTLE_AT, hall } from './draw.js';
import { ownWords } from './own.js';
import { hush, ready, sfx, sound } from './sound.js';

const SLUG = 'tsukkomi';
const HELLO = 'どうも、漫才コンビの延長コードです。';
const $ = (id) => document.getElementById(id);
const app = $('app');
const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(`${SLUG}:${key}`));
  } catch {
    return null;
  }
};
const save = (key, v) => {
  try {
    localStorage.setItem(`${SLUG}:${key}`, JSON.stringify(v));
  } catch {
    /* 覚えられなくても遊べる */
  }
};
let log = load('log') ?? {}; // ネタの id → つっこんだ行（0 は話の前、99 はつっこまなかった）
let seen = load('seen') ?? {}; // ネタの id → 何行めまで聞いたか（台本に出す）
let last = load('last') ?? {}; // ネタの id → さいごにつっこんだ行（返事とくらべる）
let slow = load('slow') === true;
let friend = null; // { k, b } 友だちがつっこんだ所
let replied = false; // とどいた舞台は、開いたときに1回だけ見せる
let came = null; // 友だちが自分の言葉でつっこんだ舞台、またはその返事
let now = null; // いまの舞台
let raf = 0;

/* ---- 客席 ---- */
let gaze = 0;
let people = [];
function seats() {
  const r = $('hall').getBoundingClientRect();
  if (!r.width || !r.height) return;
  const was = people.map((p) => p.getAttribute('class'));
  $('hall').innerHTML = hall(Math.round(r.width), Math.round(r.height));
  const all = [...$('hall').querySelectorAll('.p')];
  people = ORDER.map((i) => all[i]);
  if (was.length) people.forEach((p, i) => p.setAttribute('class', was[i]));
  else look(gaze);
}
function look(n) {
  gaze = Math.max(0, Math.min(HALL, n));
  people.forEach((p, i) => p.classList.toggle('you', i < gaze));
}
function laugh(n) {
  people.forEach((p, i) => {
    p.classList.toggle('ha', i < n);
    p.classList.toggle('b', i % 2 === 1);
  });
}

/* ---- 舞台 ---- */
function put(text, shown, tail = '') {
  const el = $('line');
  const span = document.createElement('span');
  span.append(text.slice(0, shown) + tail);
  // 残りの字も見えないまま置いておく。言うあいだに行がずれない
  const rest = document.createElement('i');
  rest.className = 'wait';
  rest.style.fontStyle = 'normal';
  rest.textContent = text.slice(shown);
  span.append(rest);
  el.replaceChildren(span);
}
const say = (text) => ($('ear').textContent = text);
function screen(name) {
  app.dataset.screen = name;
}
/** own: 自分の言葉でつっこむ舞台 { b, words, r, n, auto, done }。その行の1つ前から始まる */
function start(k, dare = null, own = null) {
  close();
  ready();
  screen('play');
  cancelAnimationFrame(raf);
  const neta = NETA[k];
  now = { k, neta, at: -1, text: HELLO, shown: 0, clock: 0, rest: 0, used: false, busy: false, b: NEVER, soft: new Set(), over: false, after: [], dare, step: 0, again: !own && heard(log, neta.id), own };
  $('say').classList.toggle('can', now.again);
  $('name').textContent = neta.title;
  $('end').hidden = true;
  $('say').hidden = $('box').hidden = $('man').hidden = false;
  $('shout').hidden = $('soft').hidden = true;
  $('tip').textContent = '笑いそうな人から、こっちを向きます';
  $('tip').hidden = !!own || Object.keys(log).length > 1;
  $('swing').setAttribute('hidden', '');
  $('box').classList.remove('is-used');
  $('box').disabled = false;
  $('boxWord').textContent = own ? '言う' : 'つっこむ';
  $('shout').classList.toggle('is-own', !!own);
  $('man').className = '';
  put(HELLO, 0);
  say(HELLO);
  people = [];
  gaze = 0;
  seats();
  laugh(0);
  if (own?.b > 1) {
    now.at = own.b - 3;
    next();
  }
  $('box').focus({ preventScroll: true });
  let last = performance.now();
  const loop = (t) => {
    // 画面を見ていないあいだは、話も止まる
    const dt = Math.min(100, t - last);
    last = t;
    if (!document.hidden && $('over').hidden) tick(dt);
    if (now && !now.over) raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
const pace = (g) => (slow ? 1.6 : 1) * (g.neta.fast ? 0.72 : 1);
function tick(dt) {
  const g = now;
  g.clock += dt;
  for (const a of [...g.after]) {
    a.ms -= dt;
    if (a.ms <= 0) {
      g.after.splice(g.after.indexOf(a), 1);
      a.run();
    }
  }
  if (g.busy || g.over) return;
  // 鼻は、1人ずつ向きを変える
  g.step += dt;
  if (g.step > 38) {
    g.step = 0;
    const b = beatAt(g.neta, g.at, g.shown);
    const goal = g.at < 0 ? 0 : noses(g.neta, b);
    if (goal !== gaze) look(gaze + Math.sign(goal - gaze) * (Math.abs(goal - gaze) > 12 ? 2 : 1));
  }
  if (g.rest > 0) {
    g.rest -= dt;
    if (g.rest > 0) return;
    if (!g.own || g.at < g.own.b - 1) next();
    else if (g.own.auto) press();
    else {
      g.rest = Infinity; // 言う人が箱を押すまで、待つ
      $('tip').textContent = '箱を押すと言います';
      $('tip').hidden = false;
    }
    return;
  }
  const dots = g.text[0] === '…';
  const per = (dots ? 130 : 78) * pace(g);
  while (g.clock >= per && g.shown < g.text.length) {
    g.clock -= per;
    g.shown += 1;
    put(g.text, g.shown);
    if (!dots && g.shown % 3 === 1) sfx.talk();
  }
  const talking = !dots && g.shown < g.text.length && !'、。'.includes(g.text[g.shown - 1] ?? '');
  $('man').classList.toggle('is-talk', talking);
  if (g.shown >= g.text.length) g.rest = (g.at < 0 ? 700 : (1300 + g.text.length * 14) * (g.used ? 0.75 : 1)) * pace(g);
}
function next() {
  const g = now;
  g.at += 1;
  g.clock = 0;
  g.shown = 0;
  if (g.at >= g.neta.beats.length) {
    finish(g.b);
    return;
  }
  g.text = line(g.neta, g.at).text;
  $('man').className = g.text[0] === '…' ? 'is-look' : '';
  put(g.text, 0);
  say(g.text);
}
const later = (ms, run) => now.after.push({ ms, run });

function press() {
  const g = now;
  if (!g || g.over || app.dataset.screen !== 'play' || !$('over').hidden) return;
  if (g.busy) {
    g.skip?.();
    return;
  }
  if (g.used) {
    whisper(g);
    return;
  }
  const { own } = g;
  if (own && beatAt(g.neta, g.at, g.shown) !== own.b) {
    $('tip').textContent = 'あなたの番は、もう少しあと';
    $('tip').hidden = false;
    return;
  }
  g.used = g.busy = true;
  $('tip').hidden = true;
  const b = (g.b = beatAt(g.neta, g.at, g.shown));
  const { t, r, n } = own ? { t: own.words, r: own.r, n: own.n ?? 0 } : hit(g.neta, b);
  if (own) look(HALL);
  put(g.text, g.shown, g.shown < g.text.length ? '——' : '');
  $('box').classList.add('is-used');
  $('boxWord').textContent = '使用ずみ';
  const swing = $('swing');
  swing.removeAttribute('hidden');
  swing.replaceWith(swing.cloneNode(true));
  sfx.glass();
  $('man').className = '';
  later(110, () => {
    sfx.pan();
    $('man').className = 'is-hit';
    $('shout').textContent = t;
    const many = [...t].length;
    $('shout').style.setProperty('--per', many <= 10 ? many : Math.ceil(many / 2) + 2); // 1行に入る字の数
    $('shout').hidden = false;
    say(`あなた「${t}」`);
  });
  later(430, () => laugh(Math.round(n * 0.45)));
  if (n < 10 && !(own && own.n === null)) sfx.cough();
  const more = slow ? 1.5 : 1;
  later(1650 * more, () => {
    $('swing').setAttribute('hidden', '');
    $('man').className = 'is-look';
    put(r, r.length);
    say(`相方「${r}」`);
    laugh(n);
    if (n >= 10) sfx.claps(n);
    const go = () => g.busy && (own ? leave(g) : onward(g));
    later((1900 + r.length * 45) * more, go);
    later(700, () => (g.skip = go));
  });
}
/** 自分の言葉の舞台は、相方の返しで終わる */
function leave(g) {
  g.busy = false;
  g.over = true;
  cancelAnimationFrame(raf);
  for (const id of ['tip', 'shout', 'soft', 'say', 'box', 'man']) $(id).hidden = true;
  g.own.done();
}
/** つっこんだあとも、相方の話はさいごまで続く。箱は、もう、から */
function onward(g) {
  g.busy = false;
  g.skip = null;
  g.after = [];
  $('shout').hidden = true;
  laugh(0);
  g.rest = 0;
  g.at = g.b - 1; // 言いかけの行は、もう一度はじめから
  next();
  if (!g.over && !load('soft')) {
    $('tip').textContent = 'ハリセンは、もうない。箱を押すと小声で言えます';
    $('tip').hidden = false;
  }
}
/** からの箱を押すと、小声で言う。笑うのは、いちばん前のカメだけ */
function whisper(g) {
  const b = beatAt(g.neta, g.at, g.shown);
  if (b <= g.b || g.soft.has(b)) return;
  g.soft.add(b);
  save('soft', true);
  $('tip').hidden = true;
  const t = softly(hit(g.neta, b).t);
  $('soft').textContent = t;
  $('soft').hidden = false;
  say(`あなた、小声で「${t}」。いちばん前のカメだけが笑った`);
  look1(true);
  g.after = [];
  later(2200, () => {
    $('soft').hidden = true;
    look1(false);
  });
}
const look1 = (on) => people[ORDER.indexOf(TURTLE_AT)]?.classList.toggle('ha', on);
/** もう聞いたネタだけ、ふきだしを押すと、いまの行を言い終える。もう1回で次の行へ。初めてのネタで行をとばすと、話が分からなくなる */
function hurry() {
  const g = now;
  if (!g || g.over || !$('over').hidden) return;
  if (g.busy) g.skip?.();
  else if (!g.again) return;
  else if (g.shown < g.text.length) {
    g.shown = g.text.length;
    put(g.text, g.shown);
    g.rest = 1300 * pace(g);
    g.told = performance.now();
  } else if (performance.now() - (g.told ?? 0) > 450) next(); // つづけて押しても、行をとばさない
}
const HINT = 'つっこみを待っているお客さんから、鼻がこっちを向きます。全員が向いてからが勝負です。いまが山か、もっとおかしくなるかは、話を聞いて決めてください。';
function finish(b) {
  const g = now;
  g.over = true;
  $('tip').hidden = true;
  cancelAnimationFrame(raf);
  const { neta, k } = g;
  log[neta.id] = [...new Set([...(log[neta.id] ?? []), b])];
  seen[neta.id] = neta.beats.length;
  last[neta.id] = b;
  save('last', last);
  save('log', log);
  save('seen', seen);
  record();
  laugh(laughs(neta, b));
  look(0);
  $('shout').hidden = $('soft').hidden = $('say').hidden = $('box').hidden = $('man').hidden = true;
  $('swing').setAttribute('hidden', '');
  const end = $('end');
  const n = laughs(neta, b);
  const f = g.dare;
  let note = ending(neta, b);
  let duel = '';
  if (f) duel = `友だちは${pressed(neta, f.b)}。${versus(n, laughs(neta, f.b))}`;
  const soft = g.soft.size ? `小声で${g.soft.size}回言って、いちばん前のカメだけが笑った。` : '';
  const top = neta.beats.findIndex((x) => x[3] === best(neta)) + 1;
  const near = b === NEVER || b === top ? '' : `全員が笑う1行は、もっと${b < top ? 'あと' : '前'}にある。`;
  const mine = log[neta.id];
  const marks = rowOf(neta, mine, b, f?.b);
  const go = NETA[k + 1] && !heard(log, NETA[k + 1].id);
  end.innerHTML = `<h2 tabindex="-1">${b === NEVER ? 'つっこめなかった' : `<em>${n}</em>${n === HALL ? '人、全員が笑った' : '人が笑った'}`}</h2><p id="how"></p><p id="duel"></p><small>終わりは${endsOf(neta)}とおり。聞いたのは${foundIn(log, neta)}つ</small><ol id="marks" aria-label="${neta.beats.length}行のうち、つっこんだ行は${b === NEVER ? 'なし' : b || '話の前'}">${marks}</ol>
<div class="foot has-own"><button class="btn main" id="a"></button><button class="btn" id="own">自分の言葉でつっこむ</button><div class="two"><button class="btn" id="c"></button><button class="btn" id="d">台本を見る</button></div></div>`;
  $('own').onclick = () => own.write(k, b === NEVER ? top : b);
  $('how').textContent = note;
  $('duel').textContent = [duel, near, soft].filter(Boolean).join('');
  $('duel').hidden = !$('duel').textContent;
  const again = ['もう1回', () => start(k)];
  const forth = go ? [`次は「${NETA[k + 1].title}」`, () => start(k + 1)] : ['ほかのネタ', menu];
  const [m1, m2] = go ? [forth, again] : [again, forth];
  $('a').textContent = m1[0];
  $('a').onclick = m1[1];
  $('c').textContent = m2[0];
  $('c').onclick = m2[1];
  $('d').onclick = () => book(k);
  end.hidden = false;
  seats();
  end.querySelector('h2').focus({ preventScroll: true });
  say(`${b === NEVER ? 'つっこめなかった' : `${n}人が笑った`}。${note}${duel}${near}${soft}`);
  send(k, b, n);
}
const rowOf = (neta, mine, b, fr) => neta.beats.map((_, i) => `<li class="${mine.includes(i + 1) ? 'got' : ''}${b === i + 1 ? ' me' : ''}${fr === i + 1 ? ' fr' : ''}">${i + 1}</li>`).join('');
/** もう聞いたネタのリンクがとどいたら、聞きなおさなくても、友だちの舞台がその場で見える */
function reply({ k, b }) {
  close();
  screen('play');
  cancelAnimationFrame(raf);
  now = null;
  const neta = NETA[k];
  const mine = log[neta.id];
  const me = mine.includes(last[neta.id]) ? last[neta.id] : mine.at(-1);
  const n = laughs(neta, b);
  $('name').textContent = neta.title;
  for (const id of ['tip', 'shout', 'soft', 'say', 'box', 'man']) $(id).hidden = true;
  $('swing').setAttribute('hidden', '');
  const end = $('end');
  end.innerHTML = `<small>友だちの舞台</small><h2 tabindex="-1">${b === NEVER ? 'つっこめなかった' : `<em>${n}</em>${n === HALL ? '人、全員が笑った' : '人が笑った'}`}</h2><p id="word"></p><p id="how"></p><p id="duel"></p><ol id="marks" aria-label="${neta.beats.length}行のうち、あなたは${pressed(neta, me)}">${rowOf(neta, mine, me, b)}</ol>
<div class="foot"><button class="btn main" id="a">もう1回</button><div class="two"><button class="btn" id="c">ほかのネタ</button><button class="btn" id="d">台本を見る</button></div></div>`;
  $('word').textContent = b === NEVER ? '' : `${b === PRE ? '話の前' : `${b}行め`}で「${hit(neta, b).t}」`;
  $('word').hidden = b === NEVER;
  $('how').textContent = ending(neta, b);
  $('duel').textContent = `あなたは${pressed(neta, me)}。${versus(laughs(neta, me), n)}`;
  $('a').onclick = () => start(k, { k, b });
  $('c').onclick = menu;
  $('d').onclick = () => book(k);
  end.hidden = false;
  people = [];
  gaze = 0;
  seats();
  laugh(n);
  end.querySelector('h2').focus({ preventScroll: true });
}
function record() {
  try {
    localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `聞いた終わり ${found(log)}/${TOTAL}`, updatedAt: Date.now() }));
  } catch {
    /* なくてもよい */
  }
}
function send(k, b, n) {
  const msg = { type: 'arcade:result', slug: SLUG, text: letter(k, b), hash: `#pashin=${toCode(k, b)}` };
  const post = () => {
    try {
      parent.postMessage(msg, location.origin);
    } catch {
      /* 1人で開いているとき */
    }
  };
  photo(k, b, n).then((image) => (msg.image = image)).catch(() => {}).finally(post);
}
/** 1280×800。その回の客席と、笑った人の数。つっこみの言葉は書かない */
async function photo(k, b, n) {
  const place = Object.fromEntries(ORDER.map((i, r) => [i, r]));
  const svg = hall(1280, 560, (i) => (place[i] < n ? 'ha' : 'no'))
    .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="560" ')
    .replace('>', '><style>.fr,.ha .sd,.no .la{display:none}</style>');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const x = c.getContext('2d');
  x.fillStyle = '#a9c7b3';
  x.fillRect(0, 0, 1280, 800);
  x.drawImage(img, 0, 0);
  x.fillStyle = '#d8301f';
  x.fillRect(0, 560, 1280, 14);
  await document.fonts.load('100px Box', '人が笑った0123456789');
  const w = (t, px, py, size, color) => {
    x.font = `${size}px Box, sans-serif`;
    x.fillStyle = color;
    x.fillText(t, px, py);
    return px + x.measureText(t).width;
  };
  const px = w(b === NEVER ? '0' : String(n), 60, 744, 150, '#a81c0e');
  w('人が笑った', px + 14, 740, 72, '#1d1a18');
  x.textAlign = 'right';
  // 何につっこんだのか: 相方の1行。どの字も入るように、ふつうの字で
  const said = b === NEVER || b === PRE ? '' : `「${line(NETA[k], b - 1).text}」`;
  w(`漫才「${NETA[k].title}」`, 1224, said ? 632 : 664, said ? 34 : 46, '#1d1a18');
  if (!said) w(b === NEVER ? 'つっこめなかった' : '話の前', 1214, 736, 46, '#1d1a18');
  else {
    x.font = "700 32px 'Hiragino Sans','Noto Sans JP',sans-serif";
    const wide = 1224 - Math.max(620, px + 420);
    if (x.measureText(said).width > wide * 1.9) x.font = x.font.replace('32px', '27px');
    const rows = [''];
    for (const ch of said) {
      if (x.measureText(rows.at(-1) + ch).width > wide && !'、。」'.includes(ch)) rows.push('');
      rows[rows.length - 1] += ch;
    }
    rows.forEach((row, i) => x.fillText(row, 1224, 690 + i * 42));
  }
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- ネタ帳 ---- */
let back = null;
function card(html) {
  back = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  ($('card').querySelector('h2') ?? $('card')).focus?.();
}
function close() {
  if ($('over').hidden) return;
  $('over').hidden = true;
  back?.focus?.({ preventScroll: true });
}
function menu() {
  const items = NETA.map((x, k) => {
    const can = open(log, k);
    const n = foundIn(log, x);
    const full = (log[x.id] ?? []).some((b) => b > 0 && b !== NEVER && hit(x, b).n === best(x));
    return `<li><button data-k="${k}" class="${full ? 'full' : ''}" ${can ? '' : 'disabled'}><b>${can ? x.title : 'まだ'}</b><small>${can ? (heard(log, x.id) ? `終わり ${n}/${endsOf(x)}` : '初めて') : '−'}</small></button></li>`;
  }).join('');
  card(`<h2 id="cardTitle" tabindex="-1">ネタをえらぶ</h2><p>1本聞くと、次が1本めくれます。赤いのは、いちばん笑わせたネタ。</p><ul id="menu">${items}</ul><div class="row"><button class="btn" id="shut">とじる</button></div>`);
  $('menu').onclick = (e) => {
    const k = e.target.closest('button')?.dataset.k;
    if (k !== undefined) start(Number(k));
  };
  $('shut').onclick = close;
}
function book(k) {
  const x = NETA[k];
  const mine = log[x.id] ?? [];
  const far = seen[x.id] ?? 0;
  const li = x.beats.slice(0, far).map((_, i) => {
    const { t, r, n } = hit(x, i + 1);
    const said = mine.includes(i + 1);
    return `<li>${line(x, i).text}${said ? `<i>「${t}」　${n}人</i><small>${r}</small>` : '<i class="not">ここでは、まだつっこんでいません</i>'}</li>`;
  });
  const left = x.beats.length - far;
  if (left > 0) li.push(`<li><i class="not">このあと、まだ聞いていない話が${left}行あります</i></li>`);
  for (const t of new Set(mine.map((b) => ending(x, b)))) li.push(`<li><i class="not">${t === x.nobody ? 'つっこまなかった日の終わり' : '終わり'}</i>${t}</li>`);
  card(`<h2 id="cardTitle" tabindex="-1">「${x.title}」の台本</h2><ul id="book" tabindex="0" aria-label="台本">${li.join('')}</ul><div class="row"><button class="btn" id="shut">とじる</button></div>`);
  $('shut').onclick = close;
}
function help() {
  card(`<h2 id="cardTitle" tabindex="-1">遊び方</h2><p>相方が、おかしなことを言います。つっこめるのは、1つのネタに1回だけです。</p><p>早すぎると、まだおかしくありません。でも待ちすぎると、お客さんが忘れます。</p><p>${HINT}</p><p>つっこんだあとも、話はさいごまで続きます。箱は空っぽです。どこで使ったかで、終わりが変わります。</p><p>もう聞いたネタは、ふきだしを押すと話が先へ進みます。</p><div class="row"><button class="btn" id="shut">とじる</button></div>`);
  $('shut').onclick = close;
}

/* ---- はじめの画面 ---- */
const newest = () => {
  const k = NETA.findIndex((x) => !heard(log, x.id));
  return k < 0 ? null : k;
};
function title() {
  now = null;
  cancelAnimationFrame(raf);
  close();
  screen('title');
  friend = code();
  if (friend && !replied && heard(log, NETA[friend.k].id)) {
    replied = true;
    reply(friend);
    return;
  }
  const some = Object.keys(log).length > 0;
  const k = newest();
  if (came) {
    const { open } = came;
    $('go').firstElementChild.textContent = came.title;
    $('goNote').textContent = '';
    $('go').onclick = () => {
      came = null; // もどったら、いつものはじめの画面
      open();
    };
    $('goList').hidden = true;
    looks();
    return;
  }
  const go = $('go');
  go.firstElementChild.textContent = friend ? '同じネタを聞く' : '舞台に出る';
  $('goNote').textContent = friend ? `「${NETA[friend.k].title}」` : k === null ? '' : `${some ? '次は' : ''}「${NETA[k].title}」`;
  go.onclick = () => (friend ? start(friend.k, friend) : k === null ? menu() : start(k));
  $('goList').hidden = !some;
  $('listNote').textContent = `聞いた終わり ${found(log)}/${TOTAL}`;
  $('goList').onclick = menu;
  looks();
}
function code() {
  try {
    return fromCode(location.hash) || fromCode(parent.location.hash);
  } catch {
    return fromCode(location.hash);
  }
}
function looks() {
  $('titleSound').textContent = `音：${sound.on ? '入' : '切'}`;
  $('titleSound').setAttribute('aria-pressed', sound.on);
  $('sound').setAttribute('aria-pressed', sound.on);
  $('slow').textContent = `ゆっくり話す：${slow ? '入' : '切'}`;
  $('slow').setAttribute('aria-pressed', slow);
}
function mute() {
  hush(sound.on);
  save('mute', !sound.on);
  looks();
}
$('titleSound').onclick = $('sound').onclick = mute;
$('slow').onclick = () => {
  slow = !slow;
  save('slow', slow);
  looks();
};
$('goHelp').onclick = help;
$('home').onclick = title;
$('box').addEventListener('pointerdown', (e) => {
  if (e.button) return;
  press();
});
// 読み上げの道具は、押した合図を click だけで送る
$('box').addEventListener('click', (e) => e.detail === 0 && press());
$('say').onclick = hurry;
$('over').onclick = (e) => e.target === $('over') && close();
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' && e.target.closest?.('input')) return; // 言葉を書いているとき
  if (e.key === 'Escape') {
    if (!$('over').hidden) close();
    else title();
  } else if (e.key === 'm' || e.key === 'M') mute();
  else if (e.key === 'ArrowRight' && app.dataset.screen === 'play') hurry();
  else if ((e.key === ' ' || e.key === 'Enter') && app.dataset.screen === 'play' && $('over').hidden && now && !now.over && !document.activeElement?.closest('#bar')) {
    e.preventDefault();
    if (!e.repeat) press();
  }
});
const own = ownWords({ $, card, close, start, menu, seats, laugh, look, turtle: look1, load, save, getLog: () => log });
came = own.came();
$('man').innerHTML = MAN;
$('boxArt').innerHTML = BOX;
$('swing').innerHTML = HARISEN;
new ResizeObserver(() => app.dataset.screen === 'play' && seats()).observe($('hall'));
if (load('mute')) hush(true);
title();
