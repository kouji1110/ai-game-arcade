/* タマゴをうったらマゴ: 画面と進みかた。しくみは uchi.js、絵は uchi-e.js */
import { INK, PAPER, RED, TEAL } from './pen.js';
import { hush, sfx, sound } from './sound.js';
import { icon, kao } from './uchi-e.js';
import { DAYS, KANBAN, KANBAN_SAY, KOTAE, MONO, hand, isSpa, over, right, shoot, start, useFloor } from './uchi.js';

const SLUG = 'tamago-mago';
const KEY = `${SLUG}:kiroku`;
/** 2027年1月2日までは「スーパーにスナイパー」の中にあった。そのときの記録を引きつぐ */
const OLD = 'super-sniper:uchi';
const $ = (id) => document.getElementById(id);
const save = (() => {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD)) ?? {};
  } catch {
    /* 読めない所では、はじめから */
  }
  const n = DAYS.length;
  return {
    day: Number.isInteger(d.day) && d.day >= 0 && d.day < n ? d.day : 0,
    /** 日ごとの、いちばん多く喜んでもらった数 */
    best: DAYS.map((_, i) => (Number.isInteger(d.best?.[i]) ? d.best[i] : 0)),
    fails: DAYS.map((_, i) => (Number.isInteger(d.fails?.[i]) ? d.fails[i] : 0)),
    made: Array.isArray(d.made) ? d.made.filter((w) => Object.hasOwn(MONO, w)) : [],
  };
})();
const full = (i) => save.best[i] >= DAYS[i].kyaku.length;
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    const n = DAYS.filter((_, i) => full(i)).length;
    if (n) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `全員が喜んだ日 ${n}・できた物 ${save.made.length}`, updatedAt: Date.now() }));
  } catch {
    /* 覚えられない所では、覚えない */
  }
}
function made(w) {
  if (Object.hasOwn(MONO, w) && !save.made.includes(w)) save.made.push(w);
}

let d = start(0);
/** いまえらんでいる物: 数 = 棚、'kanban'、'yuka' = 床の字をならべた言葉 */
let sel = null;
let pile = [];
let busy = false;
/** 何でもない物をわたすか、聞いたあと */
let sure = '';
let timer = 0;
const day = () => DAYS[d.n];
const selWord = () => (sel === null ? '' : sel === 'yuka' ? pile.map((i) => d.yuka[i]).join('') : sel === 'kanban' ? d.kanban : d.tana[sel].word);
const say = (t) => {
  $('uSay').textContent = t;
};
const note = () => (DAYS.every((_, i) => full(i)) ? '全員が喜びました' : `${save.day + 1}日め`);

function openUchi(n = save.day) {
  clearTimeout(timer);
  save.day = n;
  keep();
  d = start(n);
  sel = null;
  pile = [];
  sure = '';
  busy = false;
  $('app').dataset.screen = 'uchi';
  $('over').hidden = true;
  $('uEnd').hidden = true;
  $('uchi').classList.remove('is-end');
  $('uchi').dataset.day = n + 1;
  $('uchi').style.setProperty('--nin', day().kyaku.length);
  d.tana.forEach((t) => made(t.word));
  say(
    n === 0 ? 'まず「アイス」を押してください。' : n === 1 ? '同じ物になる品が、2つあるかもしれません。' : n === 2 ? '床に落ちた字も、ならべると品になります。' : n === 3 || n === 6 ? '店長「何をうってもいいですが、店の看板だけは、だめです」' : day().kanban ? '店長は、つかれて奥で寝ています。' : '棚の品を押してください。',
  );
  paint();
}

function button(cls, html, label, press) {
  const b = document.createElement('button');
  b.className = cls;
  b.innerHTML = html;
  if (label) b.setAttribute('aria-label', label);
  b.onclick = press;
  return b;
}
function paint(hit = null) {
  const had = document.activeElement?.dataset?.k;
  $('uDay').textContent = `${d.n + 1}日め`;
  $('uTama').innerHTML = `あと<b>${d.tama}</b>発`;
  $('uRe').disabled = d.tama === day().tama && !d.got.some(Boolean);
  const k = $('uKanban');
  k.innerHTML = [...d.kanban].map((c) => `<i>${c}</i>`).join('');
  k.setAttribute('aria-label', `店の看板「${d.kanban}」`);
  k.classList.toggle('is-on', sel === 'kanban');
  $('uKyaku').replaceChildren(
    ...day().kyaku.map((c, i) => {
      const g = d.got[i];
      const b = button(
        `hito${g ? (g.ok ? ' is-ok' : ' is-iya') : ''}`,
        `${kao(c.face, g ? (g.ok ? 'ok' : 'iya') : '')}<span>${g ? g.say : c.say}</span>${g ? `<em>${icon(g.word)}<small>${g.word}</small></em>` : ''}`,
        '',
        () => give(i),
      );
      b.dataset.k = `h${i}`;
      if (g) b.disabled = true;
      return b;
    }),
  );
  $('uTana').replaceChildren(
    ...d.tana.map((t, i) => {
      if (t.gone) return button('shina is-gone', '<small>わたした</small>', 'わたした品', () => undefined);
      const b = button(`shina${sel === i ? ' is-on' : ''}${hit === i ? ' is-new' : ''}`, `${icon(t.word)}<b>${t.word}</b>`, '', () => choose(i));
      b.dataset.k = `s${i}`;
      return b;
    }),
  );
  $('uTana').querySelectorAll('.is-gone').forEach((b) => (b.disabled = true));
  mato(hit);
  $('uYuka').replaceChildren(
    Object.assign(document.createElement('span'), { textContent: d.yuka.length ? '床の字' : '床には、まだ何も落ちていません' }),
    ...d.yuka.map((c, i) => {
      const b = button(`ochi${pile.includes(i) ? ' is-out' : ''}`, c, `床の字「${c}」`, () => pickUp(i));
      b.dataset.k = `y${i}`;
      b.style.setProperty('--r', c === 'ー' ? '0deg' : `${((i * 37) % 23) - 11}deg`);
      return b;
    }),
  );
  if (had) document.querySelector(`#uchi [data-k="${had}"]:not(:disabled)`)?.focus({ preventScroll: true });
}
function mato(hit) {
  const m = $('uMato');
  const w = selWord();
  m.className = sel === 'yuka' ? 'is-yuka' : '';
  if (!w) {
    // 棚がからで床の字だけがのこったら、自分でおわりにできる
    const shut = d.tana.every((t) => t.gone) && !over(d) && d.yuka.length > 0;
    m.replaceChildren(...(shut ? [button('btn', 'もう作れないので、店をしめる', '', () => busy || close())] : []));
    return;
  }
  const pic = document.createElement('div');
  pic.className = `e${hit !== null ? ' is-new' : ''}`;
  pic.innerHTML = sel === 'kanban' ? icon(KANBAN) : icon(w);
  const canShoot = sel !== 'yuka' && d.tama > 0 && [...w].length > 1;
  const row = document.createElement('div');
  row.className = 'ji';
  row.append(
    ...[...w].map((c, i) => {
      const b = button(`tama${canShoot ? ' can' : ''}`, `<i>${c}</i>`, sel === 'yuka' ? `「${c}」を床へもどす` : `「${c}」をうつ`, () => (sel === 'yuka' ? putBack(i) : fire(i, b)));
      b.dataset.k = `t${i}`;
      return b;
    }),
  );
  m.replaceChildren(pic, row);
}

function choose(i) {
  if (busy) return;
  sfx.look();
  sel = sel === i ? null : i;
  pile = [];
  const w = selWord();
  if (sel === null) say('棚の品を押してください。');
  else if (d.n === 0 && d.tama === day().tama) say(w === 'アイス' ? '大きい字の「ア」を押して、うってみてください。' : '字を1つうつと、何になるでしょう。');
  else say(d.tama && [...w].length > 1 ? `「${w}」の字をうつか、人を押してわたします。` : `「${w}」。人を押すと、わたします。`);
  paint();
}
function fire(at, b) {
  if (busy) return;
  const c = [...selWord()][at];
  if ([...selWord()].length < 2) return say('1字だけになったので、もううてません。');
  if (d.tama < 1) return say('もう、うてません。人を押すと、わたします。');
  busy = true;
  sfx.shot();
  b.classList.add('is-hit');
  timer = setTimeout(() => {
    busy = false;
    const i = sel;
    shoot(d, i, at);
    const w = selWord();
    made(w);
    keep();
    sfx.poof();
    if (i === 'kanban' && isSpa(d)) return close();
    if (i === 'kanban') say(KANBAN_SAY[w] ?? `店の名前が「${w}」になりました。`);
    else if (d.n === 0 && w === 'イス') say('「ア」が落ちて、イスになりました。すわりたい人を押してください。');
    else say(Object.hasOwn(MONO, w) ? `「${c}」が落ちて、「${w}」になりました。` : `「${w}」。何でもない物になりました。`);
    paint(i);
  }, 330);
}
function pickUp(i) {
  if (busy || pile.includes(i)) return;
  if (sel !== 'yuka') pile = [];
  sel = 'yuka';
  pile.push(i);
  sfx.put(pile.length);
  const w = selWord();
  if (Object.hasOwn(MONO, w)) made(w);
  say(Object.hasOwn(MONO, w) ? `床の字で「${w}」。人を押すと、わたします。` : `床の字で「${w}」。つづけて字を押せます。`);
  paint();
}
function putBack(i) {
  pile.splice(i, 1);
  if (!pile.length) sel = null;
  sfx.back();
  paint();
}
function give(i) {
  if (busy || d.got[i]) return;
  const w = selWord();
  if (!w) return say('先に、わたす品を押してください。');
  if (sel === 'kanban') return say('看板は、わたせません。');
  // 何でもない物は、わたしたいのか押しまちがいか分からないので、1回だけ聞く
  if (!Object.hasOwn(MONO, w) && sure !== `${i}${w}`) {
    sure = `${i}${w}`;
    return say(`「${w}」は、何でもない物です。もう一度押すと、わたします。`);
  }
  sure = '';
  const g = hand(d, i, w);
  if (sel === 'yuka') useFloor(d, pile);
  else d.tana[sel].gone = true;
  sel = null;
  pile = [];
  if (g.ok) sfx.found();
  else sfx.no();
  say(g.ok ? '喜んで帰りました。' : `ほしかったのは、「${w}」ではなかったようです。`);
  paint();
  if (over(d) || (d.tana.every((t) => t.gone) && !d.yuka.length)) {
    busy = true;
    timer = setTimeout(close, 1500);
  }
}
function kanban() {
  if (busy) return;
  if (!day().kanban) {
    sfx.no();
    return say('店長「看板だけは、うたないでください」');
  }
  sfx.look();
  sel = 'kanban';
  pile = [];
  say('とめる人が、いません。');
  paint();
}

/* ---- 1日のおわり ---- */
function close() {
  busy = false;
  const n = right(d);
  const all = day().kyaku.length;
  const ok = n === all;
  save.best[d.n] = Math.max(save.best[d.n], n);
  if (!ok) save.fails[d.n] += 1;
  const last = d.n === DAYS.length - 1;
  if (ok && !last) save.day = d.n + 1;
  keep();
  if (isSpa(d)) return spa();
  const end = $('uEnd');
  const sorry = d.got.filter((g) => g && !g.ok);
  // 1回だめなら手がかり、2回だめなら先へ進める
  const f = save.fails[d.n];
  const what = !ok && f ? hint(f) : '';
  end.className = '';
  end.innerHTML = `<h2>${ok ? `${all}人とも喜びました` : `${all}人のうち、${n}人が喜びました`}</h2>${sorry.length ? `<div class="sorry">${sorry.map((g) => `<figure>${kao(day().kyaku[d.got.indexOf(g)].face, 'iya')}${icon(g.word)}<figcaption>${g.word}を持って帰った人</figcaption></figure>`).join('')}</div>` : ''}${what ? `<p>${what}</p>` : ''}<div class="row">${ok ? `<button class="btn main" id="uOn">${d.n + 2}日めへ</button>` : '<button class="btn main" id="uAgain">この日をもう一度</button>'}${!ok && f > 1 && !last ? '<button class="btn" id="uSkip">つぎの日へ</button>' : ''}</div>`;
  end.hidden = false;
  $('uchi').classList.add('is-end');
  if (ok) sfx.last();
  $('uOn') && ($('uOn').onclick = () => openUchi(d.n + 1));
  $('uAgain') && ($('uAgain').onclick = () => openUchi(d.n));
  $('uSkip') && ($('uSkip').onclick = () => openUchi(d.n + 1));
  end.querySelector('button').focus({ preventScroll: true });
  const bad = sorry[0] ? `\n「${day().kyaku[d.got.indexOf(sorry[0])].say}」と言う人に、${sorry[0].word}をわたした` : '';
  send(`タマゴをうったらマゴ　${d.n + 1}日め\n${all}人のうち${n}人が喜んだ${bad}`, photo);
}
/** 喜ばなかった人のうち、はじめの1人のこと。1回めは何から、2回めからは何を */
function hint(f) {
  if (day().kanban) return f > 1 ? '店の看板を押してみてください。のこすのは、2字です。' : '棚の品では、だれも喜びません。うてる物は、棚のほかにもあります。';
  const who = d.got.findIndex((g) => !g?.ok);
  const [from, to] = KOTAE[d.n][who].split('>');
  const now = f > 1 || d.n === 0;
  return `「${day().kyaku[who].say}」<br>この人には、${from === '床' ? (now ? `床の字で「${to}」` : '床に落ちた字で作ります') : from === to ? `「${from}」をうたずに` : now ? `「${from}」から「${to}」` : `「${from}」から作ります`}${now || from === to ? 'を。' : '。'}`.replace('ずにを。', 'ずに。');
}

/* ---- さいごの日 ---- */
const steam = (x, y, i) => `<path class="yuge" style="--i:${i}" d="M${x} ${y}q-14-18 0-34t0-34" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`;
function furo() {
  const at = [[92, 236], [206, 206], [322, 238], [438, 204], [560, 236], [150, 326], [292, 334], [498, 332]];
  const who = [1, 10, 22, 16, 17, 24, 25, 3];
  const nest = (s, x, y, w) => s.replace('<svg ', `<svg x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}" `);
  return `<svg class="furo" viewBox="0 0 660 440" role="img" aria-label="スーパーが、おふろになっている"><rect width="660" height="440" fill="${TEAL}"/><path d="M0 60h660M0 120h660M66 0v180M198 0v180M330 0v180M462 0v180M594 0v180" stroke="#17706f" stroke-width="4"/><path d="M110 178L270 40 350 108 410 66 560 178Z" fill="#8fd0d6"/><path d="M222 82L270 40 308 72 288 92 268 78 246 96Z" fill="#fff"/><rect x="214" y="10" width="232" height="58" fill="${INK}" transform="translate(5 5)"/><rect x="214" y="10" width="232" height="58" fill="${PAPER}"/><text x="330" y="55" font-size="44" font-weight="900" font-family="Kana, sans-serif" text-anchor="middle" fill="${RED}">スパ</text>${at
    .map(([x, y], i) => nest(kao(who[i], 'ok', ''), x, y, 118) + `<path d="M${x - 30} ${y - 46}q30-16 60 0l-4 12q-26-10-52 0Z" fill="#fff" stroke="${INK}" stroke-width="4"/>`)
    .slice(0, 5)
    .join('')}<path d="M0 268q55-16 110 0t110 0 110 0 110 0 110 0 110 0v180H0Z" fill="#8fd0d6"/>${at
    .slice(5)
    .map(([x, y], i) => nest(kao(who[i + 5], 'ok', ''), x, y, 124) + `<path d="M${x - 32} ${y - 50}q32-16 64 0l-4 12q-28-10-56 0Z" fill="#fff" stroke="${INK}" stroke-width="4"/>`)
    .join('')}<path d="M0 368q55-16 110 0t110 0 110 0 110 0 110 0 110 0v80H0Z" fill="#bfe3da"/><path d="M0 268q55-16 110 0t110 0 110 0 110 0 110 0 110 0M0 368q55-16 110 0t110 0 110 0 110 0 110 0 110 0" fill="none" stroke="${INK}" stroke-width="4"/>${nest(icon('タワシ', ''), 392, 396, 54)}${[60, 268, 400, 610].map((x, i) => steam(x, 190 + (i % 2) * 90, i)).join('')}</svg>`;
}
function spa() {
  const end = $('uEnd');
  $('uchi').classList.add('is-end');
  const all = DAYS.every((_, i) => full(i));
  const kinds = Object.keys(MONO).length;
  end.className = 'is-spa';
  end.innerHTML = `${furo()}<h2>スーパーは、スパになりました。</h2><p>店長「看板だけは、と言ったのに。いい湯です」<br>9日間でできた物 ${save.made.length}種類（ぜんぶで${kinds}）</p><div class="row"><button class="btn main" id="uDays">日をえらぶ</button><button class="btn" id="uMono">できた物を見る</button><button class="btn" id="uTop">さいしょの画面へ</button></div>`;
  end.hidden = false;
  sfx.last();
  $('uDays').onclick = days;
  $('uMono').onclick = zukan;
  $('uTop').onclick = title;
  $('uDays').focus({ preventScroll: true });
  send(`タマゴをうったらマゴ\n9日間、品物の字をうちつづけた。できた物 ${save.made.length}種類${all ? '\n全員が喜んだ' : ''}`, photo);
}
function sheet(html) {
  $('card').innerHTML = `${html}<button class="btn" id="shut">とじる</button>`;
  $('over').hidden = false;
  $('shut').onclick = () => {
    $('over').hidden = true;
    ($('app').dataset.screen === 'title' ? $('go') : $('uEnd').querySelector('button'))?.focus({ preventScroll: true });
  };
  $('card').querySelector('button').focus({ preventScroll: true });
}
function days() {
  sheet(`<h2 id="cardTitle">日をえらぶ</h2><div class="hi">${DAYS.map((v, i) => `<button class="btn" data-n="${i}">${i + 1}日め<small>${save.best[i]}/${v.kyaku.length}人</small></button>`).join('')}</div>`);
  $('card').querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => openUchi(Number(b.dataset.n))));
}
function zukan() {
  sheet(`<h2 id="cardTitle">できた物 ${save.made.length}</h2><div class="mono-all">${Object.keys(MONO).map((w) => (save.made.includes(w) ? `<span>${icon(w)}<b>${w}</b></span>` : `<span class="mada"><b>${'○'.repeat([...w].length)}</b></span>`)).join('')}</div>`);
}

/** 送る絵は、その日の問題と、みんなの顔。まちがえてわたした物だけ見える。答えは入らない */
async function photo() {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const x = c.getContext('2d');
  await document.fonts.load('900 30px Kana', 'ス');
  const put = async (s, px, py, w) => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" `))}`;
    await img.decode();
    x.drawImage(img, px, py, w, w);
  };
  x.fillStyle = PAPER;
  x.fillRect(0, 0, 1280, 800);
  x.fillStyle = '#1d6f70';
  x.fillRect(0, 560, 1280, 240);
  const { kyaku, tana } = day();
  const spa0 = isSpa(d);
  const step = 520 / kyaku.length;
  for (const [i, k] of kyaku.entries()) {
    const g = spa0 ? { ok: true } : d.got[i];
    const w = Math.min(150, step);
    await put(kao(k.face, g ? (g.ok ? 'ok' : 'iya') : ''), 40, 24 + i * step + (step - w) / 2, w);
    if (g && !g.ok) await put(icon(g.word), 1130, 24 + i * step + (step - w * 0.8) / 2, w * 0.8);
    x.fillStyle = INK;
    x.font = '700 38px "Hiragino Sans", "Noto Sans JP", sans-serif';
    x.fillText(k.say, 210, 24 + i * step + step / 2 + 14, 900);
  }
  for (const [i, w] of tana.entries()) {
    const px = 640 + (i - (tana.length - 1) / 2) * 290;
    await put(icon(w), px - 70, 574, 140);
    x.textAlign = 'center';
    x.fillStyle = '#fff';
    x.font = '900 46px Kana, sans-serif';
    x.fillText(w, px, 770);
  }
  return c.toDataURL('image/jpeg', 0.86);
}
function send(text, draw) {
  const { n } = d;
  draw()
    .catch(() => undefined)
    .then((image) => {
      if (d.n !== n || $('app').dataset.screen !== 'uchi') return;
      try {
        parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
      } catch {
        /* 送れない所では、送らない */
      }
    });
}

$('uKanban').onclick = kanban;
$('uKanban').dataset.k = 'kanban';
$('uRe').onclick = () => (sfx.back(), openUchi(d.n));

/* ---- はじめの画面 ---- */
function title() {
  clearTimeout(timer);
  busy = false;
  $('over').hidden = true;
  $('app').dataset.screen = 'title';
  $('goNote').textContent = note();
  // はじめての人には、えらぶ日がまだない
  $('goDays').hidden = !save.best.some(Boolean);
  marks();
}
function marks() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
}
function toggle() {
  hush(sound.on);
  try {
    localStorage.setItem(`${SLUG}:muted`, JSON.stringify(!sound.on));
  } catch {
    /* 覚えられない所では、覚えない */
  }
  marks();
  sfx.look();
}
try {
  sound.on = localStorage.getItem(`${SLUG}:muted`) !== 'true';
} catch {
  /* 読めない所では、音を出す */
}
$('go').onclick = () => (sfx.wake(), openUchi());
$('goDays').onclick = () => (sfx.wake(), days());
$('goHelp').onclick = () => sheet('<h2 id="cardTitle">遊び方</h2><p>棚の品を押して、名前の字を1つうつと、のこった字の物に変わります。</p><p>品を押してから人を押すと、わたせます。わたした物も、うった字も、もどりません。</p>');
$('titleSound').onclick = toggle;
$('uHome').onclick = title;
$('over').onclick = (e) => e.target === $('over') && $('shut').click();
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') return $('over').hidden ? $('app').dataset.screen !== 'title' && title() : $('shut').click();
  if (e.key === 'm' || e.key === 'M') toggle();
});
document.fonts?.load('900 20px Kana', 'ス');
if (save.best.some(Boolean)) keep();
title();
