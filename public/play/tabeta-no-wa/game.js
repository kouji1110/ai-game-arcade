import { backTo, check, clock, honest, inWindow, isShut, known, metAt, names, reach, sure } from './logic.js';
import { ROOM_H, ROOM_W, cat, face, food, house, portrait, roomX, roomY } from './draw.js';
import { ASK, ASK_BAA, CLEAN, FOOD, HMM, KARA, NIGHTS, ROOMS, WHO, YES, did } from './words.js';
import { STAGES } from './stages.js';
import { DAYS } from './days.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'tabeta-no-wa';
const app = $('app');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLOR = { haha: '#8cc152', chichi: '#59a7e0', imo: '#ff6a55', baa: '#c193dd', me: '#ffc72e' };

/* ---- 記録 ---- */
const read = (k) => {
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
    /* 記録なしで遊べる */
  }
};
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
const dayNo = (d) => Math.floor((Date.parse(`${d}T00:00:00Z`) - Date.parse('2026-12-25T00:00:00Z')) / 864e5);
/** won: ばれなかった晩（1 は言いなおしあり、2 は一度で） / told: 正直に言えた晩 */
const save = (() => {
  const d = read(`${SLUG}:save`) ?? {};
  return {
    won: STAGES.map((_, i) => ([1, 2].includes(d.won?.[i]) ? d.won[i] : 0)),
    told: STAGES.map((_, i) => (d.told?.[i] ? 1 : 0)),
    day: d.day?.date ? { date: String(d.day.date), end: String(d.day.end) } : null,
  };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const wonCount = () => save.won.filter(Boolean).length;
const toldCount = () => save.told.filter(Boolean).length;
const passed = (i) => save.won[i] || save.told[i];
function keep() {
  write(`${SLUG}:save`, save);
  if (wonCount() + toldCount()) write(`arcade:record:${SLUG}`, { label: `切りぬけた ${wonCount()}晩・正直に ${toldCount()}晩`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { kind: 'stage', i: 0 };
let q = null;
let word = null;
let round = 0;
let said = [];
let at = 0; // 大きい家に出ている時刻
let phase = 'title'; // memory, ask, wait, caught, end
let slips = 0;
let cats = 0;
let guesses = 0;
let caught = null;
let catIn = -1;
let timers = [];
const later = (f, ms) => timers.push(setTimeout(f, ms));
const stop = () => {
  timers.forEach(clearTimeout);
  timers = [];
  window.FirstHand?.hide();
};
const self = () => (word.baa ? 'baa' : 'me');
const mine = () => (word.baa ? 'おばあちゃん' : '自分');

/* ---- 大きい家 ---- */
const NS = 'http://www.w3.org/2000/svg';
const node = (name, attrs, inner = '') => {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (inner) e.innerHTML = inner;
  return e;
};
$('house').innerHTML = house();
const signs = $('house').appendChild(node('g', {}));
const folk = $('house').appendChild(node('g', { class: 'folk' }));
const sky = $('house').appendChild(node('text', { x: 91, y: 20, 'text-anchor': 'middle', class: 'now' }));
const doors = ROOMS.map((name, r) => {
  const e = node('g', { class: 'room', role: 'button', tabindex: 0, 'aria-label': name }, `<rect x="${roomX(r)}" y="${roomY(r)}" width="${ROOM_W}" height="${ROOM_H}" rx="2"/><text x="${roomX(r) + 6}" y="${roomY(r) + 17}">${name}</text>`);
  e.onclick = () => answer(r);
  e.onkeydown = (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    answer(r);
  };
  return $('house').appendChild(e);
});
/** list: [{ id, look, r, ghost, tag }] 。同じ id の人は、同じ部屋の中だけ動いてよける */
function people(list) {
  const seen = new Set();
  ROOMS.forEach((_, r) => {
    const here = list.filter((p) => p.r === r);
    here.forEach((p, i) => {
      seen.add(p.id);
      let g = folk.querySelector(`[data-id="${p.id}"]`);
      if (!g) {
        g = node('g', { 'data-id': p.id }, `${p.look === 'cat' ? cat() : face(p.look)}<text class="tag" y="-60" text-anchor="middle"></text>`);
        folk.appendChild(g);
      }
      const moved = g.dataset.r !== undefined && g.dataset.r !== String(r);
      g.dataset.r = r;
      const step = Math.min(54, 164 / here.length);
      const x = roomX(r) + ROOM_W / 2 + (i - (here.length - 1) / 2) * step;
      g.style.transform = `translate(${x}px, ${roomY(r) + ROOM_H}px)`;
      g.setAttribute('class', p.ghost ? 'ghost' : '');
      if (moved) {
        // 部屋がかわったら、時計といっしょに、もうそこにいる
        g.style.transition = 'none';
        void g.getBoundingClientRect();
        g.style.transition = '';
        g.classList.add('came');
      }
      g.querySelector('.tag').textContent = p.tag ?? '';
      g.querySelector('.tag').setAttribute('y', here.length > 2 && i % 2 ? -75 : -60);
      g.querySelector('.tag').style.fill = COLOR[p.look] ?? '';
    });
  });
  for (const g of [...folk.children]) if (!seen.has(g.dataset.id)) g.remove();
}
/** ×のわけ: 食べ物が消えた時刻の部屋、入れものがあった部屋、だれも行っていない部屋 */
const whyShut = (r) => (r === q.place ? '食べ物が消えた時刻' : q.shut.find(([x]) => x === r)?.[1] === 'kara' ? '入れものがここに' : 'だれも来ていない');
const cross = (r) => {
  const x = roomX(r) + ROOM_W / 2;
  const y = roomY(r) + ROOM_H / 2 + 6;
  return `<rect x="${roomX(r)}" y="${roomY(r)}" width="${ROOM_W}" height="${ROOM_H}" fill="#3d1a0b" opacity=".62"/><path d="M${x - 18} ${y - 18}l36 36m0-36l-36 36" stroke="#ff6a55" stroke-width="8" stroke-linecap="round"/><text class="why" x="${x}" y="${roomY(r) + ROOM_H - 9}" text-anchor="middle">${whyShut(r)}</text>`;
};
function draw() {
  const k = known(q, round);
  const list = names(q).filter((w) => k[w][at] !== null).map((w) => ({ id: w, look: w, r: k[w][at], tag: WHO[w].short }));
  const claim = said[at];
  if (claim === null || claim !== q.me[at]) list.unshift({ id: 'true', look: self(), r: q.me[at], ghost: true, tag: '本当は' });
  if (claim !== null) list.push({ id: 'said', look: self(), r: claim, tag: '答えた' });
  if (caught?.w && caught.t === at && !list.some((p) => p.id === caught.w)) list.push({ id: caught.w, look: caught.w, r: q.who[caught.w][at], tag: WHO[caught.w].short });
  if (caught && caught.t === at) list.push({ id: 'said', look: self(), r: caught.r, tag: 'うそ' });
  if (catIn >= 0) list.push({ id: 'cat', look: 'cat', r: catIn });
  people(list);
  signs.innerHTML = ROOMS.map((_, r) => (isShut(q, r) ? cross(r) : '')).join('') + (inWindow(q, at, q.place) ? cross(q.place) : '');
  sky.textContent = clock(at);
  const live = phase === 'ask' && at === q.ask[round].t;
  app.dataset.live = live ? '1' : '';
  doors.forEach((d, r) => d.setAttribute('aria-label', `${ROOMS[r]}。${isShut(q, r) || inWindow(q, at, r) ? 'いたと言えない。' : ''}${list.filter((p) => p.r === r).map((p) => (p.id === 'true' ? `本当は${mine()}がいた` : p.id === 'said' ? `${mine()}がいたと答えた` : p.look === 'cat' ? 'ねこ' : WHO[p.look].name)).join('、')}`));
  minis(k);
}

/* ---- 時刻ごとの、小さい家 ---- */
function minis(k, truth = false) {
  $('times').style.setProperty('--n', q.n);
  $('times').innerHTML = Array.from({ length: q.n }, (_, t) => {
    let s = '';
    ROOMS.forEach((_, r) => {
      const x = 2 + (r % 2) * 29;
      const y = 2 + Math.floor(r / 2) * 18;
      const shut = !truth && (isShut(q, r) || inWindow(q, t, r));
      s += `<rect x="${x}" y="${y}" width="27" height="16" rx="1.5" fill="${shut ? '#7c3a26' : '#fff1cf'}"/>`;
      if (shut) s += `<path d="M${x + 10} ${y + 4.5}l7 7m0-7l-7 7" stroke="#ff9a86" stroke-width="2"/>`;
      const dots = names(q).filter((w) => k[w][t] === r).map((w) => `<circle r="4.5" fill="${COLOR[w]}" stroke="#3d1a0b" stroke-width="1.2"/>`);
      if (q.me[t] === r && (truth || said[t] !== r)) dots.unshift(`<circle r="4.5" fill="${truth ? COLOR[self()] : 'none'}" stroke="#3d1a0b" stroke-width="1.5" ${truth ? '' : 'stroke-dasharray="2.2 1.8"'}/>`);
      if (!truth && said[t] === r) dots.push('<rect x="-4.2" y="-4.2" width="8.4" height="8.4" rx="1.5" fill="#ffc72e" stroke="#3d1a0b" stroke-width="1.8"/>');
      const w = Math.min(9, 25 / dots.length);
      dots.forEach((d, i) => (s += `<g transform="translate(${x + 13.5 + (i - (dots.length - 1) / 2) * w} ${y + 8})">${d}</g>`));
    });
    const asked = phase === 'ask' && t === q.ask[round].t;
    return `<button data-t="${t}" class="${t === at ? 'on' : ''}${asked ? ' asked' : ''}" aria-pressed="${t === at}" aria-label="${clock(t)}の家を見る"><svg viewBox="0 0 60 57" aria-hidden="true">${s}</svg><b>${clock(t)}</b></button>`;
  }).join('');
  $('times').querySelectorAll('button').forEach((b) => (b.onclick = () => {
    if (phase !== 'ask' && phase !== 'caught') return;
    at = Number(b.dataset.t);
    draw();
    foot();
  }));
}

/* ---- 話 ---- */
const span = (a, b) => (a === 0 && b === q.n - 1 ? '7:00からずっと、' : a === b ? `${clock(a)}は、` : `${clock(a)}から${clock(b)}まで、`);
/** その人が、前にも同じ部屋にいたか */
const again = (w, f) => q.who[w].some((r, t) => t < f - 1 && r === q.who[w][f] && q.who[w].slice(t, f).some((x) => x !== r));
const told = ([w, f, u]) => line(w, `${span(f, u)}${did(w, q.who[w][f], again(w, f))}。`);
const line = (w, text, mood) => `<div class="line"><i style="background:${COLOR[w]}">${portrait(w, mood)}</i><p><b style="color:${COLOR[w]}">${WHO[w].name}</b>${text}</p></div>`;
const question = (a) => (word.baa ? ASK_BAA(clock(a.t)) : ASK[a.by](clock(a.t)));
function opening() {
  const has = (t) => names(q).find((w) => q.who[w][t] === q.place);
  const [a, b] = [has(q.had), has(q.gone)];
  const what = `${ROOMS[q.place]}の${word.item}、${clock(q.had)}には`;
  let s = a === b ? line(a, `${what}あって、${clock(q.gone)}には無かった。`) : line(a, `${what}、あったよ。`) + line(b, `${clock(q.gone)}にはもう無かった。`);
  for (const [r, why] of q.shut) s += line(q.ask[0].by, why === 'kara' ? KARA(r, word) : CLEAN[r]);
  return s;
}
function heard() {
  open(`<h2 id="cardTitle">聞いた話</h2><div class="log">${opening()}${q.ask.slice(0, round + 1).flatMap((a) => a.say).map(told).join('')}</div><p class="key"><span><i class="o"></i>本当にいた所</span><span><i class="s"></i>答えた所</span></p><button class="btn" data-close>とじる</button>`);
}
function speech() {
  const a = q.ask[round];
  let s = '';
  if (round === 0) s += opening();
  for (const x of a.say) s += told(x);
  $('talk').innerHTML = `${s}<div class="ask"><i style="background:${COLOR[a.by]}">${portrait(a.by, 'ask')}</i><h2>${question(a)}</h2></div>`;
  sfx.talk(a.by);
}
const btn = (id, text, main) => `<button class="btn${main ? ' main' : ''}" id="${id}">${text}</button>`;
function foot() {
  if (phase !== 'ask') return;
  const t = q.ask[round].t;
  const k = known(q, round);
  const dunno = names(q).filter((w) => k[w][at] === null).map((w) => WHO[w].name);
  const met = metAt(q, at).map((w) => WHO[w].name);
  let note = at !== t ? `いま聞かれているのは、${clock(t)}` : met.length ? `${met.join('と')}に会った時刻。本当の部屋を答える` : dunno.length ? `${clock(at)}の${dunno.join('と')}は、まだ分からない` : `${clock(at)}の家`;
  $('foot').innerHTML = `<p class="note">${note}</p><div class="row">${at !== t ? btn('back', `${clock(t)}にもどる`, true) : btn('cat', 'ねこに聞く')}${btn('heard', '聞いた話')}${btn('tell', '正直に言う')}</div>`;
  if ($('cat')) $('cat').onclick = askCat;
  $('heard').onclick = heard;
  if ($('back')) $('back').onclick = () => ((at = t), draw(), foot());
  $('tell').onclick = confess;
}
function turn() {
  phase = 'ask';
  caught = null;
  catIn = -1;
  at = q.ask[round].t;
  speech();
  draw();
  foot();
  teach();
}
/** はじめての人: 1つめは本当のこと、2つめはうそ */
function teach() {
  if (mode.kind !== 'stage' || mode.i || passed(0)) return window.FirstHand?.hide();
  const r = sure(q, round, said)[0];
  const text = honest(q, at) ? '本当にいた部屋を押す' : 'だれもいない部屋をうそで押す';
  $('mark').style.left = `${((roomX(r) + ROOM_W * 0.5) / 360) * 100}%`;
  $('mark').style.top = `${((roomY(r) + ROOM_H * 0.5) / 372) * 100}%`;
  later(() => window.FirstHand?.show({ key: `r${round}`, at: () => $('mark'), text, side: 'up' }), 900);
}
function askCat() {
  if (phase !== 'ask') return;
  cats++;
  sfx.meow();
  const ok = sure(q, round, said);
  if (ok.length) {
    catIn = ok.includes(q.me[at]) ? q.me[at] : ok[0];
    draw();
    document.querySelector('.note').textContent = `ねこが${ROOMS[catIn]}へ歩いていった`;
    return;
  }
  const b = backTo(q, round, said);
  if (b.round < round) {
    ({ round, said } = b);
    turn();
    document.querySelector('.note').textContent = 'ねこが首をふった。この答えからやりなおし';
  } else document.querySelector('.note').textContent = 'ねこにも分からないらしい';
}
function answer(r) {
  if (phase !== 'ask') return;
  const a = q.ask[round];
  if (at !== a.t) {
    at = a.t;
    draw();
    foot();
    return;
  }
  stop();
  const bad = check(q, said, a.t, r);
  if (bad) return found(bad, r);
  if (!sure(q, round, said).includes(r)) guesses++;
  said[a.t] = r;
  phase = 'wait';
  catIn = -1;
  const w = metAt(q, a.t)[0];
  const who = w ?? a.by;
  const yes = w ? YES[w][(round + a.t) % YES[w].length] : HMM[(round * 2 + a.t + r) % HMM.length];
  draw();
  $('talk').innerHTML = line(self(), `${clock(a.t)}は、${ROOMS[r]}に${word.baa ? 'いたよ' : 'いました'}。`) + line(who, yes, w ? 'yes' : 'ask');
  $('foot').innerHTML = '';
  w ? sfx.yes() : sfx.hmm();
  later(() => {
    round++;
    if (round >= q.ask.length) return finish(true);
    turn();
  }, still ? 900 : 1250);
}
function found(bad, r) {
  const a = q.ask[round];
  phase = 'caught';
  caught = { ...bad, r, t: a.t };
  slips++;
  sfx.caught();
  const by = bad.w ?? a.by;
  const T = clock(a.t);
  let text;
  if (bad.why === 'seen') text = `え？${T}は${ROOMS[q.me[a.t]]}で${word.baa ? 'おばあちゃんと' : ''}会ったよね。`;
  else if (bad.why === 'there') text = `${T}の${ROOMS[r]}なら、${bad.w === 'baa' ? 'わたしがいたよ' : bad.w === 'chichi' ? 'お父さんがいたぞ' : bad.w === 'imo' ? 'わたし、いたよ' : 'お母さんがいたわよ'}。会ってない。`;
  else if (bad.why === 'window') text = `その時間の${ROOMS[r]}？ ${word.verb ?? '食べた'}人に会ったはずだよね。`;
  else if (bad.why === 'shut') text = bad.shut === 'kara' ? KARA(r, word) : CLEAN[r];
  else {
    const [x, y] = [a.t, bad.u].sort((m, n) => m - n);
    const where = (t) => ROOMS[t === a.t ? r : said[t]];
    text = `${clock(x)}に${where(x)}、${clock(y)}に${where(y)}？ ${(y - x) * 20}分では行けないよ。`;
  }
  draw();
  app.classList.remove('shake');
  void app.offsetWidth;
  app.classList.add('shake');
  $('talk').innerHTML = `<div class="ask big"><i style="background:${COLOR[by]}">${portrait(by, 'doubt')}</i><h2>${text}</h2></div>`;
  const b = backTo(q, round, said);
  const same = b.round === round;
  // 前の答えのせいなら、そのせいで何が残らなくなったかを言う
  const early = q.ask[b.round].t;
  const only = same ? [] : reach(q, said, a.t);
  const blame = only.length && only.length < 3 ? `${clock(early)}に${ROOMS[said[early]]}と言うと、${T}は${only.map((x) => ROOMS[x]).join('か')}しか残らない` : `${clock(early)}の答えがまずかった`;
  $('foot').innerHTML = `<p class="note">${same ? 'うそがばれた' : blame}</p><div class="row">${btn('tell', '正直に言う')}${btn('redo', same ? '言いなおす' : `${clock(q.ask[b.round].t)}から言いなおす`, true)}</div>`;
  $('redo').onclick = () => {
    ({ round, said } = b);
    turn();
  };
  $('tell').onclick = confess;
}
/** まちがえて押しても、その晩が終わらないように、2回で */
function confess(e) {
  const b = e.currentTarget;
  if (b.dataset.sure) return finish(false);
  b.dataset.sure = '1';
  b.textContent = 'ほんとうに言う';
  b.classList.add('sure');
}

/* ---- はじめとおわりの、ほんとうの夜 ---- */
/** all: 家族ぜんぶを出すか、自分が見た人だけか */
function real(t, all) {
  at = t;
  const list = [{ id: 'true', look: self(), r: q.me[t], tag: '' }];
  for (const w of names(q)) if (all || q.who[w][t] === q.me[t]) list.push({ id: w, look: w, r: q.who[w][t], tag: WHO[w].short });
  people(list);
  signs.innerHTML = '';
  sky.textContent = clock(t);
  $('times').querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === t));
}
const eats = () => q.me.findIndex((r, t) => inWindow(q, t, r));
function memory() {
  phase = 'memory';
  app.dataset.live = '';
  const none = Object.fromEntries(names(q).map((w) => [w, Array(q.n).fill(null)]));
  minis(none, true);
  const who = word.baa ? 'おばあちゃん' : 'わたし';
  $('talk').innerHTML = `<div class="ask big plate"><span class="food">${food(word.art)}</span><h2>${word.of}。</h2></div>`;
  $('foot').innerHTML = `<p class="note">家にいたのは${names(q).map((w) => WHO[w].name).join('と')}${word.tip ? `<br /><b>${word.tip}</b>` : ''}</p><div class="row">${btn('skip', '質問へ', true)}</div>`;
  $('skip').onclick = () => (stop(), turn());
  let t = 0;
  const e = eats();
  const go = () => {
    if (t >= q.n) {
      t = 0;
      $('talk').querySelector('.food').classList.remove('gone');
    }
    real(t, false);
    sfx.step();
    if (t === e) {
      $('talk').querySelector('h2').textContent = `${clock(t)}、${ROOMS[q.place]}で、${who}が${word.verb ?? '食べた'}。`;
      $('talk').querySelector('.food').classList.add('gone');
      sfx.bite();
    }
    const wait = t === e ? 2100 : t === q.n - 1 ? 1700 : 900;
    t++;
    later(go, wait);
  };
  later(go, 1100);
}
function finish(won) {
  stop();
  phase = 'end';
  caught = null;
  app.dataset.live = '';
  const clean = won && !slips && !cats;
  if (won) sfx.win();
  else sfx.told();
  if (mode.kind === 'stage') {
    if (won) save.won[mode.i] = Math.max(save.won[mode.i], slips || cats ? 1 : 2);
    else save.told[mode.i] = 1;
  } else {
    save.day = { date: today(), end: won ? (clean ? '一度もばれず' : 'ばれず') : '正直に言えた' };
    if (won) daily();
  }
  keep();
  const head = won ? `${word.item}のことは、${word.baa ? '2人だけが知っている' : 'だれも知らない'}` : `「${word.verb ?? '食べた'}のは${word.baa ? 'わたしだよ' : '私です'}」`;
  const more = mode.kind === 'stage' ? (won ? word.won : word.told) : won ? DAY_WON[q.place] : DAY_TOLD[q.place];
  const how = won ? (clean ? (guesses ? `一度もばれずに終わった。勘で通った答えが${guesses}つ。` : '一度もばれずに終わった。どれも話から言いきれる部屋だった。') : `言いなおし ${slips}回・ねこ ${cats}回`) : '';
  $('talk').innerHTML = `<div class="ask big"><span class="food">${food(word.art)}</span><h2>${head}</h2></div><p class="more">${more}</p>${how ? `<p class="how">${how}</p>` : ''}`;
  const last = mode.kind !== 'stage' || mode.i === STAGES.length - 1;
  const other = won && mode.kind === 'stage' && !save.told[mode.i];
  $('foot').innerHTML = `<p class="note">ほんとうは、こうだった</p><div class="row">${btn('again', other ? '正直に言う' : 'もう一度')}${btn('next', last ? 'はじめの画面へ' : 'つぎの晩', true)}</div>`;
  $('again').onclick = () => (other ? ((slips = cats = 0), finish(false)) : start(mode));
  $('next').onclick = () => (last ? title() : start({ kind: 'stage', i: mode.i + 1 }));
  minis(q.who, true);
  let t = 0;
  const loop = () => {
    real(t, true);
    t = (t + 1) % q.n;
    later(loop, t === 0 ? 2200 : 1100);
  };
  loop();
  tell(won, head, how);
}
const DAY_WON = {
  0: '妹は、チョコを数えるノートを作りはじめた。',
  1: 'おばあちゃんは干しいもをすこし高い所に干した。',
  2: 'せんべいの缶にはつぎの日からすずが付いた。',
  3: 'お母さんはつぎのプリンにもっと大きく名前を書いた。',
  4: 'お父さんは牛乳のびんをじっと見ていた。',
  5: 'おとなりには、みかんを持っていった。',
};
const DAY_TOLD = {
  0: '妹は、「ひとつぶ100円」と言った。',
  1: 'おばあちゃんは、「かたい所から食べたね」と笑った。',
  2: 'お父さんが新しい袋をあけた。待っていたらしい。',
  3: 'お母さんは、スプーンをもう1本持ってきた。',
  4: 'お父さんは、「あれはうまいからな」と言った。',
  5: 'お母さんは、はしの所だけはじめから切ってあった。',
};
function daily() {
  const key = `arcade:daily:${SLUG}`;
  const list = read(key);
  const days = Array.isArray(list) ? list.filter((d) => typeof d === 'string') : [];
  if (!days.includes(today())) write(key, [...days, today()].slice(-400));
}
/** 送る絵: 食べたものと、ひとこと。だれがどこにいたかは、かかない */
async function tell(won, head, how) {
  const d = today();
  const name = mode.kind === 'daily' ? `今日の晩 ${Number(d.slice(5, 7))}/${Number(d.slice(8))}` : `${mode.i + 1}晩め`;
  const score = won ? (how.startsWith('一度') ? '一度もばれず' : how) : '正直に言えた';
  let image;
  try {
    await document.fonts.load("60px 'Tsuki'", head);
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const x = c.getContext('2d');
    x.fillStyle = won ? '#17404b' : '#d9402b';
    x.fillRect(0, 0, 1280, 800);
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(food(word.art).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="660" height="572"'))}`;
    await img.decode();
    x.drawImage(img, 560, 240, 660, 572);
    if (won) {
      // ひとくちぶん、もう無い
      x.fillStyle = '#17404b';
      for (const [a, b, r] of [[1130, 330, 120], [1010, 300, 86], [1190, 470, 96]]) (x.beginPath(), x.arc(a, b, r, 0, 7), x.fill());
    }
    x.fillStyle = '#fff1cf';
    x.font = "64px 'Tsuki', sans-serif";
    x.fillText(head, 60, 130, 1160);
    x.font = "44px 'Tsuki', sans-serif";
    x.fillText(score, 60, 210, 1160);
    image = c.toDataURL('image/jpeg', 0.86);
  } catch {
    image = undefined;
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `食べたのは私です\n${name}・${word.item}\n${score}\n${won ? '口のはしに、まだ付いている。' : 'つぎは、先に口をふく。'}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}

/* ---- 画面 ---- */
function start(m) {
  stop();
  mode = m;
  sfx.wake();
  const n = dayNo(today());
  q = m.kind === 'stage' ? STAGES[m.i] : DAYS[((n % DAYS.length) + DAYS.length) % DAYS.length];
  word = m.kind === 'stage' ? NIGHTS[m.i] : FOOD[q.place];
  round = slips = cats = guesses = 0;
  said = Array(q.n).fill(null);
  caught = null;
  catIn = -1;
  folk.innerHTML = '';
  app.dataset.screen = 'play';
  $('sheet').hidden = true;
  $('where').textContent = m.kind === 'stage' ? `${m.i + 1}晩め` : '今日の晩';
  memory();
}
const next = () => {
  const i = STAGES.findIndex((_, j) => !passed(j));
  return i < 0 ? 0 : i;
};
function title() {
  stop();
  phase = 'title';
  app.dataset.screen = 'title';
  $('sheet').hidden = true;
  const n = STAGES.filter((_, i) => passed(i)).length;
  $('goNote').textContent = n ? (n < STAGES.length ? `${next() + 1}晩め` : 'もう一度') : '';
  $('dayNote').textContent = save.day?.date === today() ? save.day.end : '';
}
function open(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
$('go').onclick = () => start({ kind: 'stage', i: next() });
$('goDaily').onclick = () => start({ kind: 'daily' });
$('goList').onclick = () => {
  const shut = (i) => i > 0 && !passed(i - 1) && !passed(i);
  const sub = (i) => (shut(i) ? 'まだ' : [['', '切りぬけた', 'ばれず'][save.won[i]], save.told[i] ? '正直' : ''].filter(Boolean).join('・') || 'これから');
  open(`<h2 id="cardTitle">どの晩にする？</h2><div class="picks">${STAGES.map((_, i) => `<button data-i="${i}" ${shut(i) ? 'disabled' : ''}><b>${i + 1}</b><span>${shut(i) ? '？' : NIGHTS[i].item}</span><small>${sub(i)}</small></button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => start({ kind: 'stage', i: Number(b.dataset.i) })));
};
$('goHelp').onclick = () =>
  open(
    '<h2 id="cardTitle">遊び方</h2><ul><li>つまみ食いをした夜のことを家族に聞かれます。聞かれた時刻にいた部屋を押して答えます。</li><li>だれかに会った時刻は、本当の部屋を答えます。</li><li>うそをつくときは、だれもいなかった部屋を。家族の話から、だれがどこにいたかを考えます。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul><li>20分で行けるのは戸口か階段でつながった、となりの部屋まで。前に言った部屋からも、行けないといけません。戸口ですれちがっても、会ったことにはなりません。</li><li>会わなかったことも、手がかりです。あなたが本当にひとりでいた部屋には、その時刻、だれもいませんでした。</li><li>×の部屋にいたと言うと、ばれます。</li><li>下の小さい家は時刻ごとのようすです。丸が家族、四角が答えた所、点線の丸が本当にいた所。</li><li>家族はうそを言いません。よく考えれば、どの晩も勘にたよらずに答えきれます。</li><li>「ねこに聞く」と、ばれない部屋へねこが歩いていきます。</li><li>「正直に言う」と、その晩はそこで終わりです。どうなるかは言ってみてのお楽しみ。</li></ul></details><button class="btn" data-close>とじる</button>',
  );
$('home').onclick = title;
function mute() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  shown();
}
function shown() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = mute;
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return mute();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const r = '123456'.indexOf(e.key);
  if (r >= 0) return answer(r);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    if (phase !== 'ask' && phase !== 'caught') return;
    at = Math.max(0, Math.min(q.n - 1, at + (e.key === 'ArrowLeft' ? -1 : 1)));
    draw();
    foot();
  }
  if (e.key === 'h' || e.key === 'H') $('cat')?.click();
  if (e.key === ' ' && !e.target.closest('button, summary, .room')) e.preventDefault();
  if (e.key === 'Enter' && !e.target.closest('button, .room')) $('foot').querySelector('.main')?.click();
});
shown();
title();
