import { at, board, dish, drain, foam, karui, soap } from './draw.js';
import { CHAPTERS } from './levels.js';
import { DIRS, begin, isBig, parse, slide, solve } from './rules.js';
import { sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'tomarenai';
const KEY = `${SLUG}:save`;
const app = $('app');
const svg = $('svg');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const LINES = [
  '石けんは、何かに当たるまで止まらない。',
  '排水口に落ちると、流れる。マットの上では止まる。',
  '泡をぜんぶ集めると、石けん置きのふたがあく。',
  '新品は大きくて、せまいすきまを通れない。数字の回数だけすべると、小さくなる。',
  '黄色い桶は、当たると同じ向きへすべっていく。',
  '大きい石けん、小さい石けん、桶、泡。ぜんぶ出る。',
];
const ALL = CHAPTERS.flatMap((ch, c) => ch.levels.map((lv, i) => ({ ...lv, c, i, id: `${c}-${i}` })));

/* ---- 記録 ---- */
const save = (() => {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    /* はじめから */
  }
  const best = {};
  for (const lv of ALL) if (Number.isInteger(d.best?.[lv.id]) && d.best[lv.id] >= lv.par) best[lv.id] = d.best[lv.id];
  try {
    // 前に「せっけんすべり」で解いた15面は、解いたまま
    const old = JSON.parse(localStorage.getItem('sekken-suberi-v1'))?.best;
    if (Array.isArray(old)) for (const lv of ALL) if (lv.was !== undefined && old[lv.was] >= lv.par && !(best[lv.id] <= old[lv.was])) best[lv.id] = old[lv.was];
  } catch {
    /* なければ、なし */
  }
  return { best, at: ALL.some((l) => l.id === d.at) ? d.at : null, mute: d.mute === true };
})();
sound.on = !save.mute;
const won = (lv) => !!save.best[lv.id];
const count = () => ALL.filter(won).length;
const shortest = () => ALL.filter((l) => save.best[l.id] === l.par).length;
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    if (count()) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `${count()}/${ALL.length}面・いちばん短い道 ${shortest()}面`, updatedAt: Date.now() }));
  } catch {
    /* 記録なしで遊べる */
  }
}

/* ---- いまの面 ---- */
let lv = ALL[0];
let L = parse(lv.rows, lv.big);
let s = begin(L);
let past = [];
let busy = false; // すべっているあいだ
let queued = -1;
let ended = false;
let way = [];
let cuts = []; // 手ごとの、way のはじまり
let run = 0; // 面を替えたら、前のうごきは捨てる
let helped = false;

function start(next) {
  lv = next;
  save.at = lv.id;
  keep();
  L = parse(lv.rows, lv.big);
  app.dataset.screen = 'play';
  $('where').innerHTML = `${CHAPTERS[lv.c].name}<b>${lv.i + 1}</b>`;
  $('par').textContent = `最短 ${lv.par}手`;
  restart();
  const { i, c } = lv;
  const first = i === 0 || (i < 3 && c > 2 && !won(ALL.find((l) => l.c === c && l.i === 0)));
  say(first ? LINES[c] : c > 2 && L.foam.length && !won(lv) ? LINES[2] : '');
}
function restart() {
  run++;
  s = begin(L);
  past = [];
  way = [];
  cuts = [];
  busy = false;
  queued = -1;
  ended = false;
  helped = false;
  $('done').hidden = true;
  paint();
  hud();
}
const say = (t) => {
  if ($('msg').textContent !== t) $('msg').textContent = t;
};
function hud() {
  $('moves').textContent = past.length;
  $('undo').disabled = !past.length;
  $('reset').disabled = !past.length;
}
const mid = (x, y) => `translate(${x * 100 + 50} ${y * 100 + 50})`;
/** いまの形を、はじめから描く。 */
function paint() {
  svg.setAttribute('viewBox', `70 70 ${(L.w - 2) * 100 + 60} ${(L.h - 2) * 100 + 72}`);
  const full = (1 << L.foam.length) - 1;
  let h = board(L, s.plugs) + '<g id="trail"></g>';
  h += at(...L.goal, dish(s.mask === full));
  L.foam.forEach((p, k) => {
    if (!(s.mask & (1 << k))) h += `<g data-foam="${p}">${at(p % L.w, Math.floor(p / L.w), foam)}</g>`;
  });
  s.plugs.forEach((p) => (h += `<g transform="${mid(p % L.w, Math.floor(p / L.w))} scale(.78)" opacity=".82">${karui}</g>`));
  s.crates.forEach((p, i) => {
    if (p >= 0) h += `<g data-crate="${i}" transform="${mid(p % L.w, Math.floor(p / L.w))}">${karui}</g>`;
  });
  h += `<g class="soap" id="soap" transform="${mid(s.x, s.y)}">${face()}</g><g id="over"></g>`;
  svg.innerHTML = h;
}
const face = () => soap(isBig(L, s), isBig(L, s) ? L.big - s.n : 0);

/* ---- うごき ---- */
function tween(ms, f) {
  const me = run;
  return new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      if (me !== run) return;
      const u = Math.min(1, Math.max(0, (now - t0) / ms));
      f(u);
      if (u < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}
async function go(d) {
  if (ended || app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  if (busy) {
    queued = d;
    return;
  }
  const r = slide(L, s, d);
  $('over').innerHTML = '';
  const el = $('soap');
  const [dx, dy] = DIRS[d];
  const turn = dy ? 90 : 0;
  busy = true;
  if (!r) {
    sfx.bump();
    await tween(130, (u) => el.setAttribute('transform', `${mid(s.x + dx * Math.sin(u * Math.PI) * 0.09, s.y + dy * Math.sin(u * Math.PI) * 0.09)}`));
    busy = false;
    return;
  }
  const from = s;
  past.push(s);
  cuts.push(way.length);
  way.push([from.x, from.y], ...r.path);
  const n = r.path.length;
  const num = el.querySelector('.num');
  const lay = (x, y, k = 1) => {
    el.setAttribute('transform', `${mid(x, y)} rotate(${turn}) scale(${k})`);
    if (num) num.setAttribute('transform', `rotate(${-turn})`);
  };
  if (n) {
    const ms = Math.min(90 + n * 62, 520) * (calm.matches ? 0.5 : 1);
    sfx.slide(ms / 1000);
    const wet = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    wet.setAttribute('stroke', '#ffffff');
    wet.setAttribute('stroke-opacity', '.22');
    wet.setAttribute('stroke-width', isBig(L, from) ? 52 : 30);
    wet.setAttribute('stroke-linecap', 'round');
    $('trail').replaceChildren(wet);
    const pops = r.pops.slice();
    await tween(ms, (u) => {
      const e = u * n;
      const x = from.x + dx * e;
      const y = from.y + dy * e;
      lay(x, y);
      wet.setAttribute('d', `M${from.x * 100 + 50} ${from.y * 100 + 50}L${x * 100 + 50.1} ${y * 100 + 50}`);
      while (pops.length && pops[0].step <= e + 0.3) {
        svg.querySelector(`[data-foam="${pops.shift().at}"]`)?.remove();
        sfx.pop();
      }
    });
  } else lay(from.x, from.y);
  if (r.res === 'fall') {
    sfx.fall();
    say('流れた。1手もどります');
    const { x, y } = r.next;
    await tween(420, (u) => el.setAttribute('transform', `${mid(x, y)} rotate(${turn + u * 540}) scale(${Math.max(0.01, 1 - u)})`));
    await tween(240, () => {});
    s = past.pop();
    way.splice(cuts.pop());
    busy = false;
    queued = -1;
    paint();
    hud();
    return;
  }
  if (r.push) {
    sfx.bucket();
    const c = svg.querySelector(`[data-crate="${r.push.i}"]`);
    const m = r.push.path.length;
    const [ex, ey] = r.push.path.at(-1);
    svg.append(el); // 石けんは、いつも桶の上
    await tween(80 + m * 60, (u) => c.setAttribute('transform', mid(ex - dx * m * (1 - u), ey - dy * m * (1 - u))));
    if (r.push.plug) {
      sfx.bump();
      say('桶が排水口をふさいだ');
      await tween(140, (u) => c.setAttribute('transform', `${mid(ex, ey)} scale(${1 - u * 0.22})`));
    }
  } else if (r.res === 'stop' && n) sfx.bump();
  const wasBig = isBig(L, from);
  const wasShut = from.mask !== (1 << L.foam.length) - 1;
  s = r.next;
  hud();
  if (r.res === 'win') return finish(el);
  if (wasBig && !isBig(L, s)) {
    sfx.small();
    say('小さくなった。すきまを通れるが、排水口に落ちる');
    await tween(260, (u) => lay(s.x, s.y, 1 - u * 0.36 + Math.sin(u * Math.PI) * 0.2));
  } else if (wasShut && L.foam.length && s.mask === (1 << L.foam.length) - 1) {
    sfx.small();
    say('ふたがあいた');
  } else if (isBig(L, s) && !r.push?.plug) say(`あと${L.big - s.n}回で小さくなる`);
  const trail = $('trail').innerHTML;
  paint();
  $('trail').innerHTML = trail;
  if (dy) $('soap').setAttribute('transform', `${mid(s.x, s.y)} rotate(90)`);
  $('soap').querySelector('.num')?.setAttribute('transform', `rotate(${dy ? -90 : 0})`);
  busy = false;
  if (queued >= 0) {
    const q = queued;
    queued = -1;
    go(q);
  }
}
function undo() {
  if (!past.length || ended) return;
  run++;
  busy = false;
  queued = -1;
  s = past.pop();
  way.splice(cuts.pop());
  sfx.tick();
  paint();
  hud();
  say('');
}
/** いまの形から、いちばん短い道の1手め。 */
function hint() {
  if (busy || ended) return;
  const a = solve(L, s, 40000);
  if (!a) return say('ここからは、もう届かない。「1手もどす」で、もどろう');
  helped = true;
  const [dx, dy] = DIRS[a.moves[0]];
  $('over').innerHTML = `<g transform="${mid(s.x + dx * 0.95, s.y + dy * 0.95)} rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})"><path d="M-26-15H6V-34L42 0 6 34V15H-26Z" fill="#ffcf2e" stroke="#101b3a" stroke-width="6" stroke-linejoin="round"/></g>`;
  say(`あと${a.len}手で届く`);
}

/* ---- 終わり ---- */
function remark(n) {
  if (helped && n === lv.par) return 'ヒントもつかった、いちばん短い道。';
  if (n === lv.par) return ['番台「手品かい？」', '石けん「止まれないだけです」', 'お客さん「石けんが自分で歩いた」'][lv.i % 3];
  if (n > lv.par + 8) return '石けん「湯船の景色を、ひと周りしました」';
  return `いちばん短い道は${lv.par}手。`;
}
async function finish(el) {
  ended = true;
  const [gx, gy] = L.goal;
  sfx.win();
  const k = isBig(L, s) ? 0.8 : 1;
  await tween(300, (u) => el.setAttribute('transform', `${mid(gx, gy - 0.04)} scale(${(1 + Math.sin(u * Math.PI) * 0.3) * (1 - (1 - k) * u)})`));
  const n = past.length;
  const was = save.best[lv.id];
  const before = count();
  if (!was || n < was) save.best[lv.id] = n;
  keep();
  const chapter = ALL.filter((l) => l.c === lv.c);
  const all = chapter.every(won);
  $('head').textContent = n === lv.par ? `${n}手。いちばん短い道` : `${n}手で着いた`;
  $('sub').textContent = count() === ALL.length && before < ALL.length ? `${ALL.length}面、ぜんぶ解いた。石けんは、もうほとんど残っていない。` : all && !was ? `「${CHAPTERS[lv.c].name}」の${chapter.length}面、ぜんぶ解いた。` : remark(n);
  $('next').textContent = after() ? 'つぎの面へ' : '面をえらぶ';
  $('done').hidden = false;
  say('');
  send(n);
}
/** つぎの、まだの面。この先になければ、前にもどってさがす。 */
function after() {
  const i = ALL.indexOf(lv);
  return ALL.slice(i + 1).find((l) => !won(l)) ?? ALL.slice(0, i).find((l) => !won(l)) ?? null;
}
async function send(n) {
  if (parent === window) return;
  const text = `石けんは止まれない「${CHAPTERS[lv.c].name} ${lv.i + 1}」\n${n === lv.par ? `${n}手。いちばん短い道` : `${n}手で着いた（最短 ${lv.par}手）`}`;
  let image;
  try {
    image = await photo(n);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
/** 盤と、石けんが通った道。 */
async function photo(n) {
  const [w, h] = [(L.w - 2) * 100 + 60, (L.h - 2) * 100 + 72];
  const line = way.map(([x, y], i) => `${i ? 'L' : 'M'}${x * 100 + 50} ${y * 100 + 50}`).join('');
  const body = `${board(L, s.plugs)}${at(...L.goal, dish(true))}<path d="${line}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>${s.crates.map((p) => (p < 0 ? '' : at(p % L.w, Math.floor(p / L.w), karui))).join('')}${at(...L.goal, soap(false))}`;
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="70 70 ${w} ${h}">${body}</svg>`)}`;
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const g = c.getContext('2d');
  g.fillStyle = '#1f3264';
  g.fillRect(0, 0, 1280, 800);
  const k = Math.min(740 / h, 720 / w);
  g.drawImage(img, 420 - (w * k) / 2, 400 - (h * k) / 2, w * k, h * k);
  await document.fonts.load('200px Stamp', '0123456789手');
  g.fillStyle = '#fff3dc';
  g.textAlign = 'center';
  g.font = '210px Stamp, sans-serif';
  g.fillText(String(n), 1010, 440);
  g.font = '64px Stamp, sans-serif';
  g.fillText('手', 1010, 540);
  return c.toDataURL('image/jpeg', 0.88);
}

/* ---- 面をえらぶ ---- */
let tab = 0;
function list(c = tab) {
  tab = c;
  run++;
  busy = false;
  app.dataset.screen = 'list';
  $('sum').textContent = `${count()}/${ALL.length}面`;
  $('tabs').innerHTML = CHAPTERS.map((ch, i) => `<button data-c="${i}" aria-pressed="${i === c}">${ch.name}<span>${ch.levels.filter((_, k) => save.best[`${i}-${k}`]).length}/${ch.levels.length}</span></button>`).join('');
  $('about').textContent = LINES[c] + (count() ? '（小さい石けんは、解いた面）' : '');
  $('soaps').innerHTML = ALL.filter((l) => l.c === c).map((l) => {
    const b = save.best[l.id];
    return `<button data-id="${l.id}" class="${b ? 'won' : ''} ${b === l.par ? 'best' : ''}" ${b ? `data-best="${b === l.par ? `最短 ${b}手` : `${b}手`}"` : ''} aria-label="${l.i + 1}面${b ? `、${b}手で解いた` : ''}"><i>${l.i + 1}</i></button>`;
  }).join('');
}
$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  sfx.tick();
  list(Number(b.dataset.c));
  $('tabs').children[tab].focus({ preventScroll: true });
});
$('soaps').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) start(ALL.find((l) => l.id === b.dataset.id));
});

/* ---- はじめの画面 ---- */
function home() {
  run++;
  busy = false;
  app.dataset.screen = 'title';
  const now = current();
  $('go').querySelector('b').textContent = count() ? 'つづきから' : 'はじめる';
  $('goNote').textContent = count() ? `${CHAPTERS[now.c].name} ${now.i + 1}` : '';
  $('listNote').textContent = count() ? `${count()}/${ALL.length}面` : `6つの章、${ALL.length}面`;
  marks();
}
function current() {
  const l = ALL.find((q) => q.id === save.at);
  return l && !won(l) ? l : ALL.find((q) => !won(q) && (!l || q.c === l.c)) ?? ALL.find((q) => !won(q)) ?? l ?? ALL[0];
}
function marks() {
  for (const id of ['sound', 'titleSound']) $(id).setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
function toggle() {
  sound.on = !sound.on;
  save.mute = !sound.on;
  keep();
  marks();
  sfx.tick();
}
function help() {
  const pic = (h) => `<svg viewBox="-50 -50 100 100" aria-hidden="true">${h}</svg>`;
  $('card').innerHTML = `<h2 id="cardTitle">遊び方</h2><ul>
    <li>${pic(soap(false))}<span>なぞった向きへすべる。何かに当たるまで止まらない</span></li>
    <li>${pic(dish(true))}<span>石けん置きに着けば終わり。通りかかるだけでよい</span></li>
    <li>${pic(drain(false))}<span>小さい石けんは排水口に落ちる。大きければ落ちない</span></li>
    <li>${pic(soap(true, 3))}<span>新品の数字は、あと何回すべると小さくなるか</span></li>
    <li>${pic(karui)}<span>黄色い桶は、当たると同じ向きへすべっていく</span></li>
  </ul><button class="btn main">とじる</button>`;
  $('sheet').hidden = false;
  $('card').querySelector('button').focus({ preventScroll: true });
}
$('sheet').addEventListener('click', (e) => {
  if (e.target === $('sheet') || e.target.closest('button')) $('sheet').hidden = true;
});

/* ---- 指とキー ---- */
let from = null;
const play = $('play');
play.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || (from && !e.isPrimary)) return;
  // 指の下の絵は、1手ごとに作りなおされて消える。動かない外側で受けとらないと、はなした知らせが届かず、2手めから動かなくなる
  try {
    play.setPointerCapture(e.pointerId);
  } catch {
    /* もうはなれた指 */
  }
  from = { id: e.pointerId, x: e.clientX, y: e.clientY, room: !!e.target.closest('#room') };
});
const aim = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 1) : dy > 0 ? 2 : 3);
addEventListener('pointermove', (e) => {
  if (!from || e.pointerId !== from.id) return;
  const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
  if (Math.hypot(dx, dy) < 26) return;
  // 指をはなさずに、つづけて曲がれる
  if (from.d === undefined || aim(dx, dy) !== from.d) {
    from.d = aim(dx, dy);
    go(from.d);
  }
  from.x = e.clientX;
  from.y = e.clientY;
});
addEventListener('pointerup', (e) => {
  if (!from || e.pointerId !== from.id) return;
  const f = from;
  from = null;
  if (f.d !== undefined || !f.room) return;
  // 押しただけのときは、石けんから見て、その向きへ
  const box = $('soap')?.getBoundingClientRect();
  if (!box) return;
  const [dx, dy] = [e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2];
  if (Math.hypot(dx, dy) > box.width * 0.6) go(aim(dx, dy));
});
addEventListener('pointercancel', () => (from = null));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') list(lv.c);
    else home();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (app.dataset.screen !== 'play') return;
  const d = { ArrowRight: 0, ArrowLeft: 1, ArrowDown: 2, ArrowUp: 3 }[e.key];
  if (d !== undefined) {
    e.preventDefault();
    if (!e.repeat) go(d);
  } else if (e.key === 'z' || e.key === 'Z') undo();
  else if (e.key === 'r' || e.key === 'R') restart();
  else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault();
    if (ended) $('next').click();
  }
});
$('go').addEventListener('click', () => start(current()));
$('goList').addEventListener('click', () => list(current().c));
$('goHelp').addEventListener('click', help);
$('titleSound').addEventListener('click', toggle);
$('sound').addEventListener('click', toggle);
$('home').addEventListener('click', () => list(lv.c));
$('listBack').addEventListener('click', home);
$('undo').addEventListener('click', undo);
$('reset').addEventListener('click', () => { restart(); say(''); });
$('hint').addEventListener('click', hint);
$('again').addEventListener('click', restart);
$('next').addEventListener('click', () => {
  const n = after();
  if (n) start(n);
  else list(lv.c);
});
home();
globalThis.tomarenai = { go, start, ALL, state: () => ({ s, lv, L, busy, ended, past }) };
