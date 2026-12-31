import { ENDS, ROOMS, against, between, calm, clean, clueOf, countDone, countEnds, fromHash, handRoom, hintOf, hurts, idleOf, leaving, nextRoom, reach, refused, roomHash, sorryRoom, stateAt, stopsOf, tryBack, whenOf } from './logic.js';
import { PEOPLE, ROOMS as WALLS, THINGS } from './draw.js';
import { SAYS, SPOTS, guestIn, innocents } from './guest.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const LOG = 'moto-wa:kiroku';
const SOUND = 'moto-wa:oto';
const DRAW = { ...PEOPLE, ...THINGS };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const save = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* 覚えられなくても遊べる */
  }
};
let log = clean(load(LOG));
let at = 0; // 部屋
let n = 0; // いま、起きたあとの出来事の数
let phase = 'title'; // back もどす / moto もとが分かった / film 通して見る / end / hand 手を出せる / fin 別の終わり
let on = ''; // 選んでいる物
let miss = 0; // この部屋で、順番をまちがえた回数
let sulk = []; // まちがえてうたがったので、すねている物
let guess = ''; // この部屋で、最初にうたがった物
let busy = false;
let hurry = false; // 通して見るのをとばす
let run = 0; // 動いている場面の番号。部屋を出たら変わる
let alt = null; // 手を出したあとの、別の話
const room = () => alt ?? ROOMS[at];
/** 友だちが送ってきた部屋と、その人が最初にうたがった物 */
let dare = fromHash(location.hash);
try {
  dare ??= fromHash(parent.location.hash);
} catch {
  /* 1つだけで開いているとき */
}
let versus = '';

/* ---- 部屋の絵 ---- */
let shown = {};
function place(k, s) {
  const g = shown[k];
  g.el.setAttribute('transform', `translate(${s.x} ${s.y}) rotate(${s.r}) scale(${s.flip ? -1 : 1} 1)`);
  if (g.p === s.p) return;
  g.p = s.p;
  const art = DRAW[k](s.p);
  g.art.innerHTML = art;
  g.el.style.display = art ? '' : 'none';
  g.high = art ? g.art.getBBox() : null;
  const b = art ? g.art.getBBox() : { x: 0, y: 0, width: 0, height: 0 };
  // 小さな物も、指で押せる大きさに
  const [w, h] = [Math.max(b.width + 8, 50), Math.max(b.height + 8, 50)];
  const [x, y] = [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2];
  for (const r of g.rects) for (const [a, v] of [['x', x], ['y', y], ['width', w], ['height', h]]) r.setAttribute(a, v);
}
function drawAll() {
  const r = room();
  const s = stateAt(r, n);
  for (const k of Object.keys(s)) place(k, s[k]);
  // 飛びのった物は、いちばん手前へ
  for (const k of Object.keys(s)) if (!(r.top ?? []).includes(k)) $('things').append(shown[k].el);
  for (const k of r.top ?? []) if (tryBack(r, k, n).at >= 0) $('things').append(shown[k].el);
    else $('things').prepend(shown[k].el);
  $('room').classList.toggle('is-dark', s.lamp?.p === 'off');
  huffs();
}
/** すねている物の上に「ふん」。となりと重なる時は、上へずらす */
function huffs() {
  const s = stateAt(room(), n);
  const put = [];
  $('huffs').innerHTML = sulk
    .filter((k) => shown[k]?.high && DRAW[k](s[k].p) && s[k].x > 0 && s[k].x < 400)
    .map((k) => {
      const box = shown[k].art.getBoundingClientRect();
      const m = $('room').getScreenCTM().inverse();
      const p = new DOMPoint(box.x + box.width / 2, box.y).matrixTransform(m);
      const x = Math.min(360, Math.max(40, p.x));
      let y = Math.min(440, Math.max(78, p.y + 4));
      while (put.some((q) => Math.abs(q.x - x) < 56 && Math.abs(q.y - y) < 30)) y += 31;
      put.push({ x, y });
      return `<g data-k="${k}" transform="translate(${x} ${y})"><path d="M-25 -34h50v24h-19l-6 10l-6 -10h-19Z"/><text y="-16" text-anchor="middle">ふん</text></g>`;
    })
    .join('');
}
function build() {
  const r = room();
  $('wall').innerHTML = WALLS[r.bg]();
  $('things').innerHTML = Object.keys(r.first)
    .map((k) => `<g class="thing" data-k="${k}" role="button" tabindex="0" aria-label="${r.names[k]}"><rect class="hit" fill="transparent"/><g class="art"></g><rect class="ring under" rx="14"/><rect class="ring" rx="14"/></g>`)
    .join('');
  shown = Object.fromEntries([...$('things').children].map((el) => [el.dataset.k, { el, art: el.querySelector('.art'), rects: el.querySelectorAll('rect'), p: null }]));
  drawAll();
}
/* ---- 家出した物 ---- よその部屋のすみに、小さくなっている */
let guest = null; // { home, k, name }
let held = null; // 話しかけているあいだ、とっておく言葉とボタン
const BUNDLE = '<g transform="translate(25 -2)"><path d="M-11 0q-4 -15 6 -17l-5 -7l10 5l10 -5l-5 7q10 2 6 17Z" fill="#3f9e98" stroke="#23264f" stroke-width="2.6" stroke-linejoin="round"/></g>';
function seat() {
  const g = $('guest');
  held = null;
  g.innerHTML = '';
  if (!guest) return;
  const { x, y, plank } = SPOTS[ROOMS[at].id];
  // 立っている姿がない物（まだ出ていない、こぼれたあとだけの物）は、出ていった時の姿で
  const home = ROOMS.find((r) => r.id === guest.home);
  const art = [home.first[guest.k].p ?? '', stateAt(home, home.events.length)[guest.k].p].map(DRAW[guest.k]).find(Boolean) ?? '';
  g.innerHTML = `${plank ? `<path d="M${x - 36} ${y}h76v7h-76Z" fill="#c98a55" stroke="#23264f" stroke-width="2.6" stroke-linejoin="round"/>` : ''}<g class="thing" id="away" role="button" tabindex="0" aria-label="家出した${guest.name}"><rect x="${x - 30}" y="${y - 58}" width="68" height="62" fill="transparent"/><g id="awayArt">${art}</g><g transform="translate(${x} ${y})">${BUNDLE}</g></g>`;
  const b = $('awayArt').getBBox();
  const z = Math.min(0.62, 50 / b.height, 46 / b.width);
  $('awayArt').setAttribute('transform', `translate(${x - 6 - (b.x + b.width / 2) * z} ${y - (b.y + b.height) * z}) scale(${z})`);
}
/** 話しかける。もう1回押すか「あとで」で、もとの言葉へ */
function meet() {
  if (busy || !guest || phase === 'film' || phase === 'moto') return;
  if (held) return letBe();
  if (phase === 'back' || phase === 'hand') choose0();
  delete $('keys').dataset.list;
  held = { say: $('say').textContent, sub: $('sub').textContent, big: $('say').classList.contains('is-big'), keys: $('keys').innerHTML };
  sfx.put();
  tell(`家出した${guest.name}が、いた。`, SAYS[guest.k]);
  $('keys').innerHTML = `${phase === 'back' ? '<button class="btn" data-do="ask">見たことを聞く</button>' : ''}<button class="btn main" data-do="bring">いっしょに帰る</button><button class="btn step ask" data-do="leave">あとで</button>`;
}
function letBe() {
  const h = held;
  held = null;
  if (phase === 'back' || phase === 'hand') {
    tell(phase === 'back' ? '最後に起きたのは？' : `手を出せるのは、1回だけ。`);
    return keys();
  }
  tell(h.say, h.sub, h.big);
  if (h.keys) $('keys').innerHTML = h.keys;
  else keys();
}
/** うたがわれた物は、うたがわれそうな物をかばう。話したら、また別の部屋へ */
function ask() {
  const r = room();
  const s = stateAt(r, n);
  const names = innocents(r, n, (k) => DRAW[k](s[k].p)).map((k) => r.names[k]);
  const who = guest.name;
  guest = null;
  seat();
  sfx.step();
  tell(names.length ? `「${names.join('と')}は、いま、うたがわないで」` : '「もう、すぐそこだよ」', `そう言って、${who}は、また別の部屋へ行ってしまった。`);
  keys();
}
/** 連れて帰ると、うちのみんなの「ふん」もおさまる */
function bring() {
  const { home, name } = guest;
  const h = held;
  const { away: _, ...rest } = log[home];
  log[home] = { ...rest, sulk: [] };
  save(LOG, log);
  guest = null;
  seat();
  sfx.yes();
  const back = ROOMS.find((r) => r.id === home);
  tell(`「うたがって、ごめん」。${name}は、帰っていった。`, `「${back.name}」では、もう、だれもすねていません。`);
  if (phase === 'back' || phase === 'hand' || !h?.keys) keys();
  else $('keys').innerHTML = h.keys;
}
function choose(k) {
  held = null;
  if (busy || !(phase === 'back' || phase === 'hand')) return;
  // えらんである物をもう1回押すと、もどす
  // もどすのは、下のボタンだけ。重なった物を2回押して、うたがったことにならないように
  if (phase === 'back' && k && k === on) return;
  if (on && shown[on]) shown[on].el.classList.remove('is-on');
  on = k;
  if (k) {
    shown[k].el.classList.add('is-on');
    if (phase === 'hand') showing();
    else tell(clueOf(room(), k, n));
  }
  keys();
}

/** 見終わったあとの「次の部屋」。次がもう解いた部屋なら、まだの部屋へ */
function after() {
  const i = at + 1;
  const left = countDone(log) < ROOMS.length;
  return i < ROOMS.length && !log[ROOMS[i].id] ? i : left ? nextRoom(log) : i;
}

/* ---- 下の操作 ---- */
/** 「ばあちゃん」のとちゅうで行が切れないように */
const whole = (t) => t.replaceAll('ばあちゃん', 'ば\u2060あ\u2060ちゃん');
function tell(a, b = '', big = false) {
  $('say').textContent = whole(a);
  $('sub').textContent = whole(b);
  $('say').classList.toggle('is-big', big);
}
function keys() {
  const name = on ? room().names[on] : '';
  const count = `<div id="count"><span>あと<b>${n}</b>つ</span></div>`;
  if (phase === 'back') $('keys').innerHTML = `${count}<button class="btn main" data-do="back" ${on ? '' : 'disabled'}>${on ? `${name.length < 4 ? '◀◀ ' : ''}${name}をもどす` : '最後に起きたのは？'}</button>${sulk.length > 1 ? '<button class="btn step ask" data-do="rest">おまかせ</button>' : ''}`;
  else if (phase === 'moto') $('keys').innerHTML = '<button class="btn" data-do="film">通して見る</button><button class="btn main" data-do="hands">1回だけ、手を出す</button>';
  else if (phase === 'end' || phase === 'fin') {
    // 静かな終わりを見るまでは「手を出す」が主役。見たら「次の部屋」
    const done = calm(ROOMS[at], log);
    const seen = log[ROOMS[at].id]?.ends.length ?? 0;
    const again = seen || sulk.length ? '手を出す' : '1回だけ、手を出す';
    const redo = sulk.length > 1 && phase === 'end' ? '<button class="btn" data-do="redo">巻きもどす</button>' : '';
    $('keys').innerHTML = `<button class="btn ${done ? '' : 'main'}" data-do="hands">${again}</button>${redo}<button class="btn ${done ? 'main' : ''}" data-do="next">${after() < ROOMS.length ? '次の部屋' : 'ほかの部屋'}</button>`;
  } else if (phase === 'hand' && $('keys').dataset.list) {
    const seen = log[room().id]?.ends ?? [];
    $('keys').innerHTML = `<div class="hands">${stopsOf(room()).map((s, i) => refused(s, sulk) ? `<button class="btn" disabled>${s.do}<small>すねていて、だめ</small></button>` : `<button class="btn ${seen.includes(i) ? 'is-seen' : ''}" data-hand="${i}">${s.do}${seen.includes(i) ? `<small>${s.end}</small>` : ''}</button>`).join('')}</div>`;
  } else if (phase === 'hand') {
    // どれを選んでも、同じボタン。効く物だけ言葉が変わると、押す前に当たりが分かってしまう（役2人が2人とも書いた）
    $('keys').innerHTML = `<button class="btn step" data-do="earlier" aria-label="1つ前へ" ${n ? '' : 'disabled'}>◀</button><button class="btn step" data-do="later" aria-label="1つ先へ" ${n < room().events.length - 1 ? '' : 'disabled'}>▶</button><button class="btn main" data-do="touch" ${on ? '' : 'disabled'}>${on ? (sulk.includes(on) ? `${name}にあやまる` : `手をのばす<small>${name}</small>`) : 'いつ、どれに？'}</button>${seen0() || tries > 2 ? '<button class="btn step ask" data-do="list" aria-label="手の一覧を見る">？</button>' : ''}`;
  }
  else $('keys').innerHTML = '';
}
function start(i) {
  run++;
  if (i !== at) tries = 0;
  at = i;
  tidy();
  n = room().events.length;
  [on, miss, busy, phase, sulk, guess, versus] = ['', 0, false, 'back', [], '', dare?.i === i ? dare.guess : ''];
  if (versus) dare = null;
  app.dataset.screen = 'play';
  $('off').hidden = true;
  $('stage').classList.remove('is-back');
  $('where').textContent = `${at + 1}. ${room().name}`;
  guest = guestIn(room().id, log);
  build();
  seat();
  tell(`${room().who}「${room().blame}」`, versus ? '友だちが送った部屋です。押すと手がかり。最後に起きたのは、どれ？' : guest ? `すみに、前の部屋の${guest.name}がいます。家出してきたようです。` : (room().lead ?? '押すと手がかり。最後に起きたことからもどします。まちがえると、うたがわれた相手がすねます。'), true);
  keys();
}
/** 別の話の跡を消す */
function tidy() {
  alt = null;
  $('fin').hidden = true;
  $('off').hidden = true;
  $('stage').classList.remove('is-loud', 'is-back');
}
/** もう解いた部屋は、手を出す所から。はじめから巻きもどすこともできる */
function enter(i) {
  start(i);
  if (!log[room().id]) return;
  phase = 'end';
  sulk = [...log[room().id].sulk];
  huffs();
  const gone = log[room().id].away;
  if (gone) {
    // うちには、いない。どこかの部屋で見つけるか、時間をもどすか
    shown[gone].el.style.display = 'none';
    [...$('huffs').children].forEach((g) => g.dataset.k === gone && g.remove());
  }
  tell(`もとはといえば、${room().moto}。`, gone ? `${room().names[gone]}は、家出したまま。ほかの部屋に、いるかもしれません。` : sulkLine() || seenLine(), true);
  $('keys').innerHTML = '<button class="btn" data-do="redo">巻きもどす</button><button class="btn main" data-do="hands">1回だけ、手を出す</button>';
}
/* ---- 動かす ---- */
/** 出来事 i を、進める（dir 1）か、もどす（dir -1） */
function move(i, dir, speed = 1) {
  const mine = run;
  const r = room();
  const e = r.events[i];
  $('huffs').innerHTML = '';
  const [a, b] = [stateAt(r, i), stateAt(r, i + 1)];
  const ms = still ? 1 : (e.ms ?? 480) / speed;
  if (dir > 0) {
    n = i + 1;
    drawAll();
    n = i;
    for (const k of Object.keys(e.set)) place(k, a[k]);
    if (a.lamp?.p !== 'off') $('room').classList.remove('is-dark');
    sfx[e.snd]?.();
  } else {
    sfx.back();
    $('stage').classList.add('is-back');
  }
  return new Promise((done) => {
    let from = 0;
    const step = (now) => {
      if (mine !== run) return;
      from ||= now;
      const t = Math.min(1, (now - from) / ms);
      for (const k of Object.keys(e.set)) {
        const s = between(a[k], b[k], dir > 0 ? t : 1 - t, e.arc);
        // 出ていく物は、はねながら
        if (e.hop && k !== 'tegami') s.y -= Math.abs(Math.sin(t * Math.PI * e.hop)) * 16;
        place(k, s);
      }
      if (t < 1) return requestAnimationFrame(step);
      n = dir > 0 ? i + 1 : i;
      drawAll();
      $('stage').classList.remove('is-back');
      done();
    };
    requestAnimationFrame(step);
  });
}
const wait = (ms) => {
  const mine = run;
  return new Promise((ok) => setTimeout(() => mine === run && ok(), ms));
};
async function back() {
  if (busy || !on || phase !== 'back') return;
  const r = room();
  const k = on;
  const t = tryBack(r, k, n);
  const { how, at: i, why } = t;
  const first = !guess;
  guess ||= k;
  const vs = first && versus ? against(r, k, versus) : '';
  if (how === 'ok') {
    busy = true;
    shown[k].el.classList.remove('is-on');
    await move(i, -1);
    busy = false;
    on = '';
    if (!n) return found();
    tell(r.events[i].back, vs);
    return keys();
  }
  miss++;
  sfx.no();
  shown[k].el.classList.remove('is-no');
  void shown[k].el.getBoundingClientRect();
  shown[k].el.classList.add('is-no');
  const name = r.names[k];
  const new1 = hurts(t) && !sulk.includes(k);
  if (new1) sulk.push(k);
  huffs();
  tell(how === 'same' ? `${name}は、何もしていない。` : `まだ。${why}`, vs ? `${new1 ? `${name}は、すねてしまった。` : ''}${vs}` : new1 ? `うたがわれた${name}は、すねてしまった。` : hurts(t) ? `${name}は、もっとすねた。` : '');
  keys();
}
/** 考えずに、さいごまで巻きもどす */
async function rest() {
  if (busy || phase !== 'back') return;
  busy = true;
  choose0();
  $('keys').innerHTML = '<button class="btn" data-do="on">つぎへ</button>';
  while (n) {
    const { back: said } = room().events[n - 1];
    await move(n - 1, -1);
    if (!n) break;
    tell(said);
    await read();
  }
  busy = false;
  found(true);
}
function found(lazy = false) {
  phase = 'moto';
  sfx.yes();
  if (room().you) $('off').hidden = false;
  const id = room().id;
  const old = log[id];
  log[id] = { ends: old?.ends ?? [], miss: Math.min(miss, old?.miss ?? 99), sulk: [...sulk], guess: old?.guess ?? guess };
  save(LOG, log);
  save('arcade:record:moto-wa', { label: `もとが分かった部屋 ${countDone(log)}/${ROOMS.length}`, updatedAt: Date.now() });
  tell(`もとはといえば、${room().moto}。`, sulkLine() || room().after + (lazy || miss ? '' : '（だれも、うたがいませんでした）'), true);
  keys();
  title();
  send();
}
async function film() {
  if (busy) return;
  busy = true;
  phase = 'film';
  hurry = false;
  $('keys').innerHTML = '<button class="btn" data-do="skip">とばす</button>';
  $('off').hidden = true;
  n = 0;
  drawAll();
  tell('はじめは、こうでした。');
  await wait(900);
  for (let i = 0; i < room().events.length && !hurry; i++) {
    tell(room().events[i].play, i ? '' : 'もとはといえば');
    await move(i, 1);
    await wait(i === room().events.length - 1 ? 1600 : 950);
  }
  n = room().events.length;
  drawAll();
  busy = false;
  phase = 'end';
  tell(room().after, sulkLine() || 'だれも、うたがいませんでした。');
  keys();
}

/* ---- 1回だけ、手を出す ---- */
let last = 0; // さっき手を出した時
let tries = 0; // この部屋で手をのばして、何も起きなかった回数。3回で「？」が出る
const seen0 = () => log[ROOMS[at].id]?.ends.length ?? 0;
let go = null; // 読み終わるのを待たずに進む
/** すねている物の名前。3つまで */
function sulkLine() {
  if (!sulk.length) return '';
  const names = sulk.slice(0, 3).map((k) => ROOMS[at].names[k]);
  return `すねているのは、${names.join('と')}${sulk.length > 3 ? 'と……' : ''}。`;
}
const seenLine = () => `見た終わり ${log[ROOMS[at].id]?.ends.length ?? 0}/${stopsOf(ROOMS[at]).length}`;
/** 「つぎへ」を押すまで待つ。時間では進めない（進めると、終わりの名前を見ないまま次の部屋を押してしまう） */
const read = () => {
  const mine = run;
  return new Promise((ok) => {
    go = () => {
      go = null;
      if (mine === run) ok();
    };
  });
};
/** 時間を前後に動かして、いつ・どれに手を出すかをえらぶ。「？」で、出せる手の一覧 */
function hands() {
  if (busy) return;
  // さっき手を出した時から
  const from0 = alt ? last : 0;
  run++;
  tidy();
  n = from0;
  on = '';
  phase = 'hand';
  delete $('keys').dataset.list;
  build();
  const seen = log[room().id]?.ends.length ?? 0;
  tell(seen ? `見た終わり ${seen}/${stopsOf(room()).length}` : '手を出せるのは、1回だけ。', sulk.length ? `${sulkLine()}さわらせてくれません。▶で時間を進めて、物を押してください。` : `だれも、どならない終わりをさがします。${hintOf(room())}▶で時間を進めて、部屋の物を押してください。`, true);
  keys();
}
const showing = () => {
  const r = room();
  tell(n ? r.events[n - 1].play : 'まだ、何も起きていない。', `${n + 1}/${r.events.length}　このあと「${r.events[n].play}」`);
};
async function shift(dir) {
  if (busy || phase !== 'hand') return;
  busy = true;
  choose0();
  await move(dir > 0 ? n : n - 1, dir, 1.4);
  busy = false;
  showing();
  keys();
}
function choose0() {
  if (on) shown[on].el.classList.remove('is-on');
  on = '';
}
function touch() {
  if (busy || phase !== 'hand' || !on) return;
  if (sulk.includes(on)) return void sorry(on);
  const { how, i } = reach(room(), on, n);
  const name = room().names[on];
  if (how === 'ok') return void take(i);
  tries++;
  sfx.no();
  const why = { early: 'まだ、早い。もう少しあとなら、できることがある。', late: 'もう、おそい。もっと前なら、できることがあった。', none: idleOf(room(), on) || 'これにさわっても、話は変わらない。' };
  // 1回めは自分で考える。2回めからは、いつならよいかを出来事で言う
  const when = tries > 1 && how !== 'none' ? `${how === 'early' ? 'まだ、早い。' : 'もう、おそい。'}${whenOf(room(), on, n)}` : why[how];
  choose0();
  tell(`${name}に、手をのばした。`, when);
  keys();
}
function list4() {
  choose0();
  $('keys').dataset.list = '1';
  tell('出せる手は、この4つ。', `だれも、どならない終わりは、どれ？ ${hintOf(room())}`);
  keys();
}
async function take(stop) {
  if (busy || phase !== 'hand') return;
  const base = ROOMS[at];
  const s = stopsOf(base)[stop];
  busy = true;
  phase = 'film';
  const gone = leaver(base, stop);
  alt = gone ? leaving(base, stop, gone) : handRoom(base, stop);
  last = s.at;
  // 手を出す、その時から（一覧からえらんだら、1つ前から）
  n = $('keys').dataset.list ? Math.max(0, s.at - 1) : s.at;
  on = '';
  delete $('keys').dataset.list;
  build();
  $('keys').innerHTML = '<button class="btn" data-do="on">つぎへ</button>';
  while (n < alt.events.length) {
    const e = alt.events[n];
    tell(e.play);
    await move(n, 1, n >= s.at ? 1 : 1.5);
    await read();
  }
  busy = false;
  phase = 'fin';
  if (gone) return void lost(gone);
  const old = log[base.id] ?? { miss: 99, ends: [], sulk: [] };
  log[base.id] = { ...old, ends: [...new Set([...old.ends, stop])] };
  save(LOG, log);
  $('stage').classList.toggle('is-loud', !!s.loud);
  sfx[s.loud ? 'jam' : 'yes']();
  tell(s.say, s.note, true);
  title();
  send(s);
  sign(s.end, `${s.loud ? '' : 'だれも、どならなかった！　'}終わり ${log[base.id].ends.length}/${stopsOf(base).length}`, !s.loud);
}

/** 静かに終わるはずの手で、出ていく物。すねていて、そのとき部屋に見えている、いちばん先にうたがわれた物 */
function leaver(base, stop) {
  if (stopsOf(base)[stop].loud) return '';
  const r = handRoom(base, stop);
  const s = stateAt(r, r.events.length);
  return sulk.find((k) => DRAW[k](s[k].p)) ?? '';
}
/** 終わりの名前を、部屋の上に */
async function sign(name, small, calmly) {
  $('fin').innerHTML = `<small>${small}</small>${name}`;
  $('fin').classList.toggle('is-calm', calmly);
  $('fin').hidden = false;
  // 「つぎへ」を続けて押した指が、次の部屋を開けないように
  $('keys').innerHTML = '';
  await wait(900);
  keys();
}
/** だれもどならなかったのに、すねていた物が出ていった。終わりの数には入らない */
function lost(k) {
  sfx.jam();
  const name = ROOMS[at].names[k];
  log[ROOMS[at].id].away = k;
  save(LOG, log);
  const end = { do: `うたがったのに、${name}にあやまらないまま`, say: `「さがさないでください。${name}より」` };
  tell(end.say, `うたがわれた${name}が、まだすねていました。どこかの部屋に、いるかもしれません。`, true);
  send(end);
  sign('家出', 'あと少しで、静かな終わり', false);
}
/** 1回だけの手を、あやまるのに使う */
async function sorry(k) {
  const base = ROOMS[at];
  busy = true;
  choose0();
  phase = 'film';
  last = 0;
  alt = sorryRoom(base, n, k, sulk.length > 1);
  const from = n;
  build();
  $('keys').innerHTML = '<button class="btn" data-do="on">つぎへ</button>';
  for (let i = from; i < alt.events.length; i++) {
    tell(alt.events[i].play);
    await move(i, 1, i > from + 1 ? 1.5 : 1);
    if (i === from + 1) {
      // 1回で、みんながゆるす。1人ずつだと、そのたびに始めから見ることになる
      sulk = [];
      log[base.id].sulk = [];
      delete log[base.id].away;
      save(LOG, log);
      huffs();
    }
    // ゆるしてもらったあとの騒ぎは、待たずに流れる
    if (i <= from + 1) await read();
    else await wait(260);
  }
  busy = false;
  phase = 'fin';
  $('stage').classList.add('is-loud');
  sfx.jam();
  tell(`${base.who}「${base.blame}」`, `あやまっているあいだに、ぜんぶ起きました。もう、だれもすねていません。`, true);
  sign('ごめん', '1回だけの手を、使いました', false);
}

/* ---- 送る ---- */
async function send(end = null) {
  const r = room();
  const msg = { type: 'arcade:result', slug: 'moto-wa', text: `「${r.name}」\n${r.who}「${r.blame}」\nちがいます。もとは、その${r.events.length - 1}つ前にありました。` };
  // 開いた友だちも、同じ部屋から。最初にうたがった相手を、くらべられる
  const mine = log[r.id]?.guess;
  const hash = roomHash(r, mine);
  if (hash) {
    msg.hash = hash;
    msg.text += tryBack(r, mine, r.events.length).how === 'ok' ? '\n最後に起きたことは、1回で当てた。' : `\n最初にうたがった${r.names[mine]}は、ちがった。`;
  }
  if (end) msg.text = `「${r.name}」に、1回だけ手を出した。\n${end.do}。すると、\n${end.say}\n${end.end ? 'べつの所にすればよかった。' : 'うたがう相手は、えらんで。'}`;
  try {
    msg.image = await photo(r, end?.say);
  } catch {
    /* 絵が作れなくても、文は送れる */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 1人で開いているとき */
  }
}
const picture = (r, count) => {
  const s = stateAt(r, count);
  const ks = Object.keys(s).filter((k) => !(r.top ?? []).includes(k));
  return WALLS[r.bg]() + [...ks, ...(r.top ?? [])].map((k) => `<g transform="translate(${s[k].x} ${s[k].y}) rotate(${s[k].r}) scale(${s[k].flip ? -1 : 1} 1)">${DRAW[k](s[k].p)}</g>`).join('') + (s.lamp?.p === 'off' ? '<path d="M-400 0H800V480H-400Z" fill="#1b2150" opacity=".42"/>' : '');
};
/** 1280×800。散らかった部屋と、だれかの一言。もとは書かない */
async function photo(r, words = `${r.who}「${r.blame}」`) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="672" viewBox="-257 0 914 480" font-family="serif" font-weight="700">${picture(r, r.events.length)}</svg>`)}`;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = '#1a1a22';
  g.fillRect(0, 0, 1280, 800);
  g.drawImage(img, 0, 0, 1280, 672);
  g.fillStyle = '#fbf1dc';
  g.textBaseline = 'middle';
  await document.fonts.load('60px Label', words);
  g.font = '56px Label, sans-serif';
  g.fillText(words, 44, 738, 1190);
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- カード ---- */
let from = null;
function card(html) {
  from = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').querySelector('.main, button')?.focus({ preventScroll: true });
}
function shut() {
  $('over').hidden = true;
  from?.focus?.({ preventScroll: true });
}
const openTo = () => nextRoom(log);
function list() {
  const rows = ROOMS.map((r, i) => {
    const v = log[r.id];
    const can = v || i <= openTo();
    const note = v ? `${v.miss ? `順番のまちがい ${v.miss}回` : 'まちがいなし'}・終わり ${v.ends.length}/${stopsOf(r).length}${calm(r, log) ? '（静かな終わりも）' : ''}${v.away ? `・${r.names[v.away]}が家出中` : ''}` : can ? 'まだ' : '前の部屋のあとで';
    return `<button data-room="${i}" ${can ? '' : 'disabled'}><svg viewBox="0 150 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${can ? picture(r, r.events.length) : '<path d="M0 0H400V480H0Z" fill="#23264f"/>'}</svg><span><b>${can ? r.name : 'まだ見えない部屋'}</b>${note}</span></button>`;
  });
  card(`<h2 id="cardTitle">部屋をえらぶ</h2><div class="rooms">${rows.join('')}</div><div class="row"><button class="btn" data-do="shut">とじる</button></div>`);
}
function help() {
  card(`<h2 id="cardTitle">遊び方</h2><p>部屋は、もう散らかったあとです。最後に起きたことから順に「もどす」。押すと読める手がかりが、順番を教えてくれます。順番をまちがえると、うたがわれた相手がすねます。</p><p>ぜんぶもどすと、もとが分かります。そのあと、時間を前後に動かして、1回だけ手を出せます。いつ、どれに手を出すかで、終わりが変わります。すねた相手は、さわらせてくれません。あやまるのにも、その1回を使います。</p><div class="row"><button class="btn main" data-do="shut">わかった</button></div>`);
}
const skip = () => {
  hurry = true;
  $('keys').innerHTML = '';
};
/** あやまらないまま次へ行くと、すねていた物も、ついてくる */
function next() {
  const mine = log[ROOMS[at].id];
  const k = sulk.find((x) => SAYS[x]);
  if (mine && k && !mine.away) {
    mine.away = k;
    save(LOG, log);
  }
  if (after() < ROOMS.length) enter(after());
  else list();
}
const DO = { ask, bring, leave: letBe, back, rest, touch, list: list4, earlier: () => shift(-1), later: () => shift(1), film, skip, shut, hands, on: () => go?.(), redo: () => start(at), next };
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.do) return DO[b.dataset.do]();
  if (b?.dataset.hand) return take(Number(b.dataset.hand));
  if (b?.dataset.room) return shut(), enter(Number(b.dataset.room));
  if (e.target === $('over')) return shut();
  const g = e.target.closest?.('.thing');
  if (g) g.id === 'away' ? meet() : choose(g.dataset.k);
});
$('things').addEventListener('focusin', (e) => {
  const g = e.target.closest('.thing');
  if (g?.matches(':focus-visible') && g.dataset.k !== on) choose(g.dataset.k);
});
addEventListener('keydown', (e) => {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('over').hidden) {
    if (e.key === 'Escape') shut();
    return;
  }
  if (app.dataset.screen !== 'play') return;
  const free = phase === 'back' || phase === 'hand';
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    if (!free || busy) return;
    const s = stateAt(room(), n);
    const ks = Object.keys(s).filter((k) => shown[k].el.style.display !== 'none').sort((a, b) => s[a].x - s[b].x);
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const k = ks[(ks.indexOf(on) + d + ks.length) % ks.length];
    choose(k);
    shown[k].el.focus({ preventScroll: true });
  } else if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('#away')) {
    e.preventDefault();
    meet();
  } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) {
    e.preventDefault();
    $('keys').querySelector('.main:not(:disabled)')?.click();
  } else if (e.key === 'Escape') home();
  else if (e.key === 'm' || e.key === 'M') toggleSound();
});

/* ---- はじめの画面 ---- */
function title() {
  const d = countDone(log);
  $('go').querySelector('b').textContent = dare ? '友だちの部屋へ' : '巻きもどす';
  $('goNote').textContent = dare ? ROOMS[dare.i].name : d ? (d < ROOMS.length ? `つづき ${openTo() + 1}つめの部屋` : `見た終わり ${countEnds(log)}/${ENDS}`) : '1つめは、こぼれた麦茶';
  $('goList').hidden = !d;
  $('listNote').textContent = `${d}/${ROOMS.length}`;
}
function home() {
  run++;
  busy = false;
  tidy();
  phase = 'title';
  app.dataset.screen = 'title';
  title();
  $('go').focus({ preventScroll: true });
}
function toggleSound() {
  hush(sound.on);
  save(SOUND, sound.on);
  showSound();
}
function showSound() {
  $('sound').setAttribute('aria-pressed', sound.on);
  $('titleSound').setAttribute('aria-pressed', sound.on);
  $('titleSound').textContent = `音 ${sound.on ? '入' : '切'}`;
}
if (load(SOUND) === false) hush(true);
showSound();
title();
$('go').onclick = () => (dare ? start(dare.i) : enter(openTo()));
$('goList').onclick = list;
$('goHelp').onclick = help;
$('home').onclick = home;
$('sound').onclick = $('titleSound').onclick = toggleSound;
