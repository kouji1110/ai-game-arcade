import { at, board, dish, drain, dressed, foam, kakera, karui, soap, striped, stuck, tags, unseen, wall } from './draw.js';
import { DOW, FROM, HUES, POWER, SHORT, dow, lent, label, levelOf, monday, pieces, readDays, retrace, shift, today } from './kyou.js';
import { CHAPTERS } from './levels.js';
import { levelFrom, pack, unpack } from './made.js';
import { DIRS, begin, isBig, isOpen, moveOf, parse, slide, solve, trail } from './rules.js';
import { sfx, sound } from './sound.js';
import { maker } from './tsukuru.js';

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
  '2つがいっしょにすべる。ぶつけると、くっついて大きくなる。',
  'かけらを押してから、なぞる。その1手だけ、かけらが働く。',
];
const TWINS = 6;
/** 「ちびた2つ」から始めた人にも、物がはじめて出る面で教える */
const NEW_THINGS = [
  ['=', '四すみに柱のあるすきまは、小さい石けんだけが通れる。'],
  ['x', '黒い排水口は、小さい石けんだけが落ちる。'],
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
  // ヒントを見て出した記録。見ないで同じ手数で着けば、消える
  const hint = {};
  for (const id of Object.keys(best)) if (d.hint?.[id] === true) hint[id] = true;
  return { best, hint, days: readDays(d.days), seen: typeof d.seen === 'string' ? d.seen.slice(0, 20) : '', at: ALL.some((l) => l.id === d.at) ? d.at : null, mute: d.mute === true };
})();
sound.on = !save.mute;
const won = (lv) => !!save.best[lv.id];
/** ヒントなしの、いちばん短い道 */
const cleanBest = (l) => save.best[l.id] === l.par && !save.hint[l.id];
const count = () => ALL.filter(won).length;
const shortest = () => ALL.filter(cleanBest).length;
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
let way2 = []; // もう1つの石けんの道
let cuts = []; // 手ごとの、way のはじまり
let run = 0; // 面を替えたら、前のうごきは捨てる
let helped = false;
let dirs = []; // 押した向き。past と同じ長さ
let falling = false; // 流れて、ひとりでに1手もどるあいだ
let ghost = null; // 日がわりの面で、前の自分が通った道
let pick = -1; // つぎの1手に貼る、かけら（曜日の番号）

/* ---- 日がわり ---- */
const asked = Date.parse(new URLSearchParams(location.search).get('at')); // 手元で確かめるとき
const now = () => today(asked || Date.now());
const HOW = 'かけらを押してから、なぞる。\nその1手だけ、かけらが働く';
const TODAY = ['新品は大きくて、すきまを通れない。\n数字の回数だけすべると、小さくなる', 'マットの上では、止まれる', '泡をぜんぶ集めると、ふたがあく', '大きいうちは排水口に落ちない。\n小さくなると、落ちる', '黄色い桶は、当たると同じ向きへすべる', '2つがいっしょにすべる。\nぶつけると、くっついて大きくなる', HOW];
/** 盤の下の、かけら。日曜は6つの場所、章の面では使えるものだけ */
function chips() {
  const on = L.kit !== null;
  $('kakera').hidden = !on;
  $('foot').classList.toggle('kit', on);
  if (!on) return;
  const have = lv.sunday ? pieces(save.days, monday(lv.day)) : [];
  $('kakera').innerHTML = HUES.map((hue, i) => {
    const mine = L.kit & (1 << i);
    if (!mine) return '';
    const own = !lv.sunday || have.includes(i);
    const state = s.used & (1 << i) ? 'worn' : pick === i ? 'on' : 'off';
    return `<button data-k="${i}" class="${state}${own ? '' : ' lend'}" style="--h: ${hue}" ${state === 'worn' ? '' : `aria-pressed="${pick === i}"`} aria-label="${DOW[i]}のかけら。${state === 'worn' ? '使った' : POWER[i]}${own ? '' : '。借りもの'}"><i><b>${DOW[i]}</b>${SHORT[i]}</i></button>`;
  }).join('');
}
function choose(i) {
  if (ended || busy || L.kit === null) return;
  if (!(L.kit & (1 << i))) return;
  if (s.used & (1 << i)) return say('そのかけらは、もう使った。「1手もどす」で戻る');
  pick = pick === i ? -1 : i;
  sfx.tick();
  const trace = $('trail').innerHTML;
  paint();
  $('trail').innerHTML = trace;
  chips();
  const borrow = lv.sunday && !pieces(save.days, monday(lv.day)).includes(i);
  say(pick < 0 ? 'かけらなしで、すべる' : `${DOW[i]}: ${POWER[i]}${borrow ? '（借りもの）' : ''}`);
}
$('kakera').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  choose(Number(b.dataset.k));
  $('kakera').querySelector(`[data-k="${b.dataset.k}"]`)?.focus({ preventScroll: true });
});

function start(next) {
  lv = next;
  ghost = null;
  if (lv.day) {
    const old = save.days[lv.day];
    if (old) ghost = retrace(lv, old.p);
  } else if (!lv.made) save.at = lv.id;
  keep();
  L = parse(lv.rows, lv.big, lv.kit ?? null);
  app.dataset.screen = 'play';
  $('where').innerHTML = lv.made ? (lv.mine ? 'あなたの面' : '友だちが作った面') : lv.day ? `${label(lv.day)}<b>${DOW[lv.d]}曜の面</b>` : `${CHAPTERS[lv.c].name}<b>${lv.i + 1}</b>`;
  helped = false; // 「はじめから」では消えない。答えを見たあとだから
  $('par').textContent = `最短 ${lv.par}手`;
  restart();
  if (lv.made) return say(lv.mine ? '自分で着けたら、友だちに送れる' : `${lv.reply ? 'この面を、友だちは' : '作った人は'}${lv.n}手で着いた。\n${lv.kit ? HOW : count() ? '' : 'なぞると、石けんは何かに当たるまですべる'}`);
  if (lv.day) {
    const old = save.days[lv.day];
    if (!old && lv.sunday && pieces(save.days, monday(lv.day)).length < 6) return say('かけらを押してから、なぞる。\n白は借りもの。その曜日を解くともらえる');
    return say(old ? `前の自分の道が、うすく残っている。前は${old.n}手` : TODAY[lv.d]);
  }
  const { i, c } = lv;
  const only = HUES.findIndex((_, k) => lv.kit === 1 << k);
  if (only >= 0) return say(i ? `下の「${DOW[only]}」を押してから、なぞる。\n${POWER[only]}` : '「土」を押して、なぞる。2ますで止まる。\nゴールは、通るだけでよい');
  if (lv.kit) return say(won(lv) ? '' : 'かけらを押すと、働きが出る');
  const first = i === 0 || (i < 3 && c > 2 && !won(ALL.find((l) => l.c === c && l.i === 0)));
  const news = c === TWINS && !won(lv) && NEW_THINGS.find(([k]) => CHAPTERS[c].levels.findIndex((l) => l.rows.join('').includes(k)) === i);
  say(first && i === 0 ? LINES[c] : news ? news[1] : first ? LINES[c] : c > 2 && L.foam.length && !won(lv) ? LINES[2] : '');
}
function restart() {
  run++;
  falling = false;
  s = begin(L);
  past = [];
  way = [];
  way2 = [];
  cuts = [];
  dirs = [];
  pick = -1;
  busy = false;
  queued = -1;
  ended = false;
  $('done').hidden = true;
  hud(); // 先に、下の道具の高さを決める。盤は、のこった所の大きさで描く
  paint();
}
const say = (t) => {
  if ($('msg').textContent !== t) $('msg').textContent = t;
};
function hud() {
  $('moves').textContent = past.length;
  $('undo').disabled = !past.length;
  $('reset').disabled = !past.length;
  chips();
}
const mid = (x, y) => `translate(${x * 100 + 50} ${y * 100 + 50})`;
/** はじめて見る物の名前。1手に1枚ずつ出す */
const lesson = () => ((lv.day && !lv.sunday) || (lv.made && !lv.mine) ? unseen(L, lv.made && count() > 4 ? 'Gomx*=b' : save.seen) : []);
/** 出した名前は、つぎの面ではもう出さない */
const learned = () => void (save.seen += lesson().slice(0, past.length).filter((k) => !save.seen.includes(k)).join(''));
/** いまの形を、はじめから描く。 */
function paint() {
  svg.setAttribute('viewBox', `70 70 ${(L.w - 2) * 100 + 60} ${(L.h - 2) * 100 + 72}`);
  // 盤の上があいていれば、壁とペンキ絵。なければ、盤をまんなかに
  const [vw, vh] = [(L.w - 2) * 100 + 60, (L.h - 2) * 100 + 72];
  const box = svg.getBoundingClientRect();
  const high = box.height / Math.min(box.width / vw, box.height / vh) - vh;
  const lofty = high > 130;
  svg.setAttribute('preserveAspectRatio', lofty ? 'xMidYMax meet' : 'xMidYMid meet');
  let h = `${lofty ? `<g transform="translate(100 78)">${wall((L.w - 2) * 100, high)}</g>` : ''}${board(L, s.plugs, s.gone)}` + `${ghost ? `<path d="${line(ghost)}" fill="none" stroke="#ffcf2e" stroke-opacity=".5" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 20"/>` : ''}<g id="trail"></g>`;
  h += at(...L.goal, dish(isOpen(L, s), !!s.twin));
  L.foam.forEach((p, k) => {
    if (!(s.mask & (1 << k))) h += `<g data-foam="${p}">${at(p % L.w, Math.floor(p / L.w), foam)}</g>`;
  });
  s.plugs.forEach((p) => (h += `<g transform="${mid(p % L.w, Math.floor(p / L.w))} scale(.78)" opacity=".82">${karui}</g>`));
  s.crates.forEach((p, i) => {
    if (p >= 0) h += `<g data-crate="${i}" transform="${mid(p % L.w, Math.floor(p / L.w))}">${karui}</g>`;
  });
  if (s.twin) h += `<g class="soap" id="soap2" transform="${mid(...s.twin)}">${soap(false)}</g>`;
  h += `<g class="soap" id="soap" transform="${mid(s.x, s.y)}">${face()}</g><g id="over">${lesson()[past.length] ? tags(L, lesson()[past.length], s) : ''}</g>`;
  svg.innerHTML = h;
}
const line = (ways) => ways.map((w) => w.map((p, i) => (p ? `${i && w[i - 1] ? 'L' : 'M'}${p[0] * 100 + 50} ${p[1] * 100 + 50}` : '')).join('')).join('');
const face = () => (pick >= 0 ? dressed(pick, HUES[pick]) : L.twin && !s.twin ? stuck() : soap(isBig(L, s), isBig(L, s) ? L.big - s.n : 0));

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
  const r = slide(L, s, d, pick);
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
  dirs.push(`${'abcdef'[pick] ?? ''}${d}`);
  cuts.push([way.length, way2.length]);
  if (r.paths) return pair(r, d);
  if (r.acts) return ride(r, d);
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
    falling = true;
    say('流れた。1手もどります');
    const { x, y } = r.next;
    await tween(420, (u) => el.setAttribute('transform', `${mid(x, y)} rotate(${turn + u * 540}) scale(${Math.max(0.01, 1 - u)})`));
    await tween(240, () => {});
    falling = false;
    s = past.pop();
    unwind();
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
    say(`小さくなった。すきまを通れる${lv.rows.join('').includes('x') ? '。\nつぎに排水口へ行くと、落ちる' : ''}`);
    await tween(260, (u) => lay(s.x, s.y, 1 - u * 0.36 + Math.sin(u * Math.PI) * 0.2));
  } else if (wasShut && L.foam.length && s.mask === (1 << L.foam.length) - 1) {
    sfx.small();
    say('ふたがあいた');
  } else if (L.twin) say('');
  else if (isBig(L, s) && !r.push?.plug) say(`あと${L.big - s.n}回で小さくなる`);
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
/** かけらのある面の、ひとすべり。曲がる・飛ぶ・はねとばす */
async function ride(r, d) {
  const el = $('soap');
  const used = pick;
  let [x, y] = [s.x, s.y];
  let dir = d;
  let wet = '';
  way.push([x, y], ...trail(r));
  const turn = () => (DIRS[dir][1] ? 90 : 0);
  const lay = (a, b, k = 1, spin = 0) => {
    el.setAttribute('transform', `${mid(a, b)} rotate(${turn() + spin}) scale(${k})`);
    el.querySelector('.num')?.setAttribute('transform', `rotate(${-turn()})`);
  };
  const track = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  for (const [k, v] of Object.entries({ fill: 'none', stroke: used < 0 ? '#ffffff' : HUES[used], 'stroke-opacity': used < 0 ? '.22' : '.4', 'stroke-width': used === 1 ? 52 : 30, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) track.setAttribute(k, v);
  $('trail').replaceChildren(track);
  const speed = calm.matches ? 0.5 : 1;
  async function run2(cells) {
    if (!cells.length) return lay(x, y);
    const [ox, oy] = [x, y];
    [x, y] = cells.at(-1);
    const ms = Math.min(90 + cells.length * 62, 520) * speed;
    sfx.slide(ms / 1000);
    await tween(ms, (u) => {
      const [a, b] = [ox + (x - ox) * u, oy + (y - oy) * u];
      lay(a, b);
      track.setAttribute('d', `${wet}M${ox * 100 + 50} ${oy * 100 + 50}L${a * 100 + 50.1} ${b * 100 + 50}`);
    });
    wet = track.getAttribute('d');
  }
  if (used === 4 && r.path.length) {
    const tub = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    tub.innerHTML = karui;
    svg.insertBefore(tub, el);
    sfx.bucket();
    const [ox, oy] = [x, y];
    tween(200, (u) => tub.setAttribute('transform', `${mid(ox, oy)} scale(${u})`));
  }
  let done = 0;
  for (const a of r.acts) {
    const upto = a.type === 'warp' ? a.step - 1 : a.step;
    await run2(r.path.slice(done, upto));
    done = a.step;
    if (a.type === 'bend') {
      dir = a.d;
      lay(x, y);
    } else if (a.type === 'warp') {
      sfx.fall();
      await tween(260 * speed, (u) => lay(x, y, Math.max(0.01, 1 - u), u * 360));
      [x, y] = r.path[a.step - 1];
      sfx.pop();
      await tween(220 * speed, (u) => lay(x, y, Math.max(0.01, u), u * 360));
    } else if (a.type === 'fling') {
      sfx.bucket();
      const o = svg.querySelector(`[data-oke="${a.at}"]`);
      const [cx, cy] = [(a.at % L.w) * 100 + 50, Math.floor(a.at / L.w) * 100 + 50];
      svg.append(o); // 飛んでいく桶は、いちばん上
      const [fx, fy] = DIRS[dir];
      const side = a.at % 2 ? 1 : -1;
      tween(620 * speed, (u) => o.setAttribute('transform', `translate(${(fx * 260 + fy * side * 190) * u} ${(fy * 260 + fx * side * 190) * u - Math.sin(u * Math.PI) * 150}) rotate(${u * 540} ${cx} ${cy})`) || o.setAttribute('opacity', Math.min(1, 2.2 - u * 2.2)));
    } else {
      sfx.bucket();
      const c = svg.querySelector(`[data-crate="${a.i}"]`);
      const m = a.path.length;
      const [ex, ey] = a.path.at(-1);
      const [dx, dy] = DIRS[dir];
      await tween(80 + m * 60, (u) => c?.setAttribute('transform', mid(ex - dx * m * (1 - u), ey - dy * m * (1 - u))));
      if (a.plug) {
        sfx.bump();
        await tween(140, (u) => c?.setAttribute('transform', `${mid(ex, ey)} scale(${1 - u * 0.22})`));
      }
    }
  }
  await run2(r.path.slice(done));
  if (r.res === 'fall') {
    sfx.fall();
    falling = true;
    say('流れた。1手もどります');
    await tween(420, (u) => lay(x, y, Math.max(0.01, 1 - u), u * 540));
    await tween(240, () => {});
    falling = false;
    s = past.pop();
    unwind();
    pick = -1;
    busy = false;
    queued = -1;
    paint();
    hud();
    return;
  }
  if (r.res === 'stop' && r.path.length) sfx.bump();
  s = r.next;
  pick = -1;
  hud();
  if (r.res === 'win') return finish(el);
  if (r.acts.some((a) => a.type === 'fling')) await tween(200 * speed, () => {});
  say('');
  const trace = $('trail').innerHTML;
  paint();
  $('trail').innerHTML = trace;
  $('soap').setAttribute('transform', `${mid(s.x, s.y)} rotate(${turn()})`);
  busy = false;
  if (queued >= 0) {
    const q = queued;
    queued = -1;
    go(q);
  }
}
function unwind() {
  dirs.pop();
  const [a, b] = cuts.pop();
  way.splice(a);
  way2.splice(b);
}
/** 2つの石けんが、いっしょにすべる。 */
async function pair(r, d) {
  const from = s;
  const [dx, dy] = DIRS[d];
  const turn = dy ? 90 : 0;
  const els = [$('soap'), $('soap2')];
  const starts = [[from.x, from.y], from.twin];
  const n = r.paths.map((p) => p.length);
  way.push(starts[0], ...r.paths[0]);
  way2.push(starts[1], ...r.paths[1]);
  const wet = starts.map(() => document.createElementNS('http://www.w3.org/2000/svg', 'path'));
  for (const w of wet) {
    w.setAttribute('stroke', '#ffffff');
    w.setAttribute('stroke-opacity', '.22');
    w.setAttribute('stroke-width', 30);
    w.setAttribute('stroke-linecap', 'round');
  }
  $('trail').replaceChildren(...wet);
  const far = Math.max(...n);
  const ms = Math.min(90 + far * 62, 520) * (calm.matches ? 0.5 : 1);
  sfx.slide(ms / 1000);
  await tween(ms, (u) => starts.forEach(([x, y], i) => {
    const e = Math.min(u * far, n[i]);
    els[i].setAttribute('transform', `${mid(x + dx * e, y + dy * e)} rotate(${turn})`);
    if (n[i]) wet[i].setAttribute('d', `M${x * 100 + 50} ${y * 100 + 50}L${(x + dx * e) * 100 + 50.1} ${(y + dy * e) * 100 + 50}`);
  }));
  if (r.res === 'fall') {
    sfx.fall();
    falling = true;
    say(r.fell.length > 1 ? '2つとも流れた。1手もどります' : '片方が流れた。1手もどります');
    await tween(420, (u) => r.fell.forEach((i) => els[i].setAttribute('transform', `${mid(...r.at[i])} rotate(${turn + u * 540}) scale(${Math.max(0.01, 1 - u)})`)));
    await tween(240, () => {});
    falling = false;
    s = past.pop();
    unwind();
    busy = false;
    queued = -1;
    paint();
    hud();
    return;
  }
  s = r.next;
  hud();
  if (r.joined) {
    // 後ろのが、前のに乗りあげて、1つになる
    const back = r.at[0][0] === s.x && r.at[0][1] === s.y ? 1 : 0;
    const [bx, by] = r.at[back];
    way.push([s.x, s.y]);
    way2.push([s.x, s.y]);
    sfx.bump();
    await tween(110, (u) => els[back].setAttribute('transform', `${mid(bx + (s.x - bx) * u, by + (s.y - by) * u)} rotate(${turn})`));
    sfx.small();
  } else sfx.bump();
  const trail = $('trail').innerHTML;
  paint();
  $('trail').innerHTML = trail;
  const el = $('soap');
  if (r.joined) {
    const has = (k) => lv.rows.join('').includes(k);
    say(!solve(L, s) && r.res !== 'win' ? 'くっついたが、ここからは届かない。「1手もどす」で、もどろう' : has('x') && has('=') ? 'くっついた。もう排水口に落ちないが、すきまは通れない' : has('x') ? 'くっついた。もう排水口に落ちない' : has('=') ? 'くっついた。もう、すきまは通れない' : 'くっついた。石けん置きのふたがあいた');
    await tween(260, (u) => el.setAttribute('transform', `${mid(s.x, s.y)} rotate(${turn}) scale(${0.6 + u * 0.4 + Math.sin(u * Math.PI) * 0.18})`));
    if (r.res === 'win') return finish(el);
  } else {
    say('');
    if (dy) for (const id of ['soap', 'soap2']) $(id).setAttribute('transform', `${$(id).getAttribute('transform')} rotate(90)`);
  }
  busy = false;
  if (queued >= 0) {
    const q = queued;
    queued = -1;
    go(q);
  }
}
function undo() {
  if (!past.length || ended || falling) return;
  run++;
  busy = false;
  queued = -1;
  s = past.pop();
  pick = -1;
  unwind();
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
  const [to, k] = moveOf(a.moves[0]);
  const [dx, dy] = DIRS[to];
  $('over').innerHTML = `<g transform="${mid(s.x + dx * 0.95, s.y + dy * 0.95)} rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})"><path d="M-26-15H6V-34L42 0 6 34V15H-26Z" fill="#ffcf2e" stroke="#101b3a" stroke-width="6" stroke-linejoin="round"/></g>`;
  say(L.kit ? `あと${a.len}手。つぎは${k < 0 ? 'かけらなしで' : `「${DOW[k]}」を押してから`}` : `あと${a.len}手で届く`);
}

/* ---- 終わり ---- */
function remark(n) {
  if (helped) return n === lv.par ? 'ヒントを見て着いた、いちばん短い道。' : 'ヒントを見て着いた。';
  if (n === lv.par) return ['番台「手品かい？」', '石けん「止まれないだけです」', 'お客さん「石けんが自分で歩いた」', '番台「お代はいらないよ」', '石けん「見ていましたか」', '桶「道をあけただけです」', 'お客さん「いま、何か通った？」', '石けん「ここで休みます」', '番台「また落とし物か」', 'お客さん「うちのより、よくすべる」', '石けん「曲がるときは、いつも賭けです」'][(lv.i + (lv.c ?? 0) * 3) % 11];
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
  $('moves').textContent = n;
  if (lv.made) return finishMade(n);
  if (lv.day) return finishDay(n);
  const was = save.best[lv.id];
  const before = count();
  if (!was || n < was || (n === was && !helped)) {
    save.best[lv.id] = n;
    if (helped) save.hint[lv.id] = true;
    else delete save.hint[lv.id];
  }
  keep();
  $('prize').toggleAttribute('hidden', true);
  const chapter = ALL.filter((l) => l.c === lv.c);
  const all = chapter.every(won);
  $('head').textContent = n === lv.par ? `${n}手。いちばん短い道` : `${n}手で着いた`;
  $('again').textContent = 'もう一度';
  $('sub').textContent = count() === ALL.length && before < ALL.length ? `${ALL.length}面、ぜんぶ解いた。石けんは、もうほとんど残っていない。` : all && !was ? `「${CHAPTERS[lv.c].name}」の${chapter.length}面、ぜんぶ解いた。` : remark(n);
  $('next').textContent = after() ? 'つぎの面へ' : '面をえらぶ';
  $('done').hidden = false;
  say('');
  send(n);
}
/** 自分で作った面と、友だちにもらった面 */
function finishMade(n) {
  $('prize').toggleAttribute('hidden', true);
  learned();
  keep();
  $('head').textContent = n === lv.par ? `${n}手。いちばん短い道` : `${n}手で着いた`;
  const gap = lv.n - n;
  const who = lv.reply ? '友だち' : '作った人';
  $('sub').textContent = lv.mine
    ? n > lv.par ? `いちばん短い道は${lv.par}手。` : helped ? remark(n) : 'これで、友だちに送れる。'
    : `${gap > 0 ? `${who}より、${gap}手短い。` : gap < 0 ? `${who}は${lv.n}手だった。` : `${who}と同じ手数。`}${n > lv.par ? `\nいちばん短い道は${lv.par}手。` : ''}`;
  $('again').textContent = lv.mine ? '面を直す' : 'もう一度';
  $('next').textContent = lv.mine ? '友だちに送る' : 'この面を作りかえる';
  $('done').hidden = false;
  say('');
  if (!lv.mine) send(n);
}
function finishDay(n) {
  const old = save.days[lv.day];
  const k = HUES.filter((_, i) => s.used & (1 << i)).length;
  learned();
  const b = lv.sunday ? lent(s.used, pieces(save.days, monday(lv.day))) : 0;
  if (!old || n < old.n || (n === old.n && ((old.hint && !helped) || b < (old.b ?? 0)))) save.days[lv.day] = { n, p: dirs.join(''), ...(lv.sunday ? { k, b } : {}), ...(helped ? { hint: true } : {}) };
  keep();
  if (lv.day === now()) {
    try {
      const key = `arcade:daily:${SLUG}`;
      const days = JSON.parse(localStorage.getItem(key) ?? '[]');
      localStorage.setItem(key, JSON.stringify([...new Set([...(Array.isArray(days) ? days : []), lv.day])].sort().slice(-400)));
    } catch {
      /* 記録なしで遊べる */
    }
  }
  $('head').textContent = n === lv.par && !helped ? `${n}手。いちばん短い道` : `${n}手で着いた`;
  const have = pieces(save.days, monday(lv.day)).length;
  let sub = remark(n);
  if (lv.sunday) {
    if (b) sub = `${b === k ? `かけらは、${k}個とも借りもの。` : `かけらは、借りものが${b}個、自分のが${k - b}個。`}${n > lv.par ? `\nいちばん短い道は${lv.par}手。` : ''}`;
    else if (helped || n > lv.par) sub = remark(n);
    else sub = k < have ? `かけらを${have - k}個、のこして着いた。` : 'かけらを、ぜんぶ使いきった。';
  } else if (!old) {
    sub = `${DOW[lv.d]}曜のかけらが残った。日曜に貼ると、\n${POWER[lv.d]}。`;
  } else if (n < old.n) sub = `前の自分より、${old.n - n}手短い。`;
  $('sub').textContent = sub;
  const mine = pieces(save.days, monday(lv.day));
  $('prize').innerHTML = mine.length ? striped(mine.map((i) => HUES[i])) : soap(false);
  $('prize').toggleAttribute('hidden', false);
  $('again').textContent = 'もう一度';
  $('next').textContent = '今週の棚へ';
  $('done').hidden = false;
  say('');
  send(n);
}
/** 1週間の棚。back: 先週なら 1 */
let back = 0;
function shelf(b = 0) {
  back = b;
  run++;
  busy = false;
  app.dataset.screen = 'week';
  const t = now();
  const mon = shift(monday(t), -7 * b);
  const got = pieces(save.days, mon);
  $('weekName').textContent = b ? '先週の棚' : '今週の棚';
  $('weekSum').textContent = `かけら ${got.length}/6`;
  $('weekTurn').hidden = !b && mon <= FROM; // はじめの週に、先週はない
  $('weekTurn').textContent = b ? '今週の棚を見る' : '先週の棚を見る';
  $('weekAbout').textContent = save.days[shift(mon, 6)] ? `日曜は、かけら${save.days[shift(mon, 6)].k ?? 0}個で${save.days[shift(mon, 6)].n}手。${b ? '' : '\n月曜から、またあたらしい石けん。'}` : '1日1面。解くと、かけらが1つ残る。\n日曜の面で、1つずつ貼って使う。';
  $('days').innerHTML = DOW.map((name, i) => {
    const ymd = shift(mon, i);
    const old = save.days[ymd];
    const state = ymd > t ? 'later' : old ? 'won' : ymd === t ? 'now' : 'open';
    const lvl = levelOf(ymd);
    const par = lvl.par;
    const note = old ? `${old.hint ? 'ヒント ' : old.n <= par ? '最短 ' : ''}${old.n}手` : state === 'now' ? 'きょう' : state === 'open' ? '遊ぶ' : label(ymd);
    const pic = i === 6 ? (got.length ? striped(got.map((g) => HUES[g])) : soap(false)) : old ? kakera(HUES[i]) : soap(true);
    return `<button data-day="${ymd}" class="${state}${old && !old.hint && old.n <= par ? ' best' : ''}" ${state === 'later' ? 'aria-disabled="true"' : ''} aria-label="${name}曜の面、${note}"><b>${name}</b><svg viewBox="-60 -48 120 96" aria-hidden="true">${pic}</svg><span>${note}</span></button>`;
  }).join('');
}
$('days').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.className === 'later') {
    $('weekAbout').textContent = `${label(b.dataset.day)}（${DOW[dow(b.dataset.day)]}）になったら、遊べる。`;
    return;
  }
  start(levelOf(b.dataset.day));
});
$('weekTurn').addEventListener('click', () => shelf(back ? 0 : 1));
$('goDaily').addEventListener('click', () => (save.days[now()] ? shelf() : start(levelOf(now()))));

/** つぎの、まだの面。この先になければ、前にもどってさがす。 */
function after() {
  const i = ALL.indexOf(lv);
  return ALL.slice(i + 1).find((l) => !won(l)) ?? ALL.slice(0, i).find((l) => !won(l)) ?? null;
}
async function send(n) {
  if (parent === window) return;
  const text = lv.made ? `石けんは止まれない\nもらった面に、${n}手で着いた（${lv.reply ? '友だち' : '作った人'}は${lv.n}手）` : `石けんは止まれない${lv.day ? ` ${label(lv.day)}（${DOW[lv.d]}）の面` : `「${CHAPTERS[lv.c].name} ${lv.i + 1}」`}\n${n === lv.par ? `${n}手。いちばん短い道` : `${n}手で着いた（最短 ${lv.par}手）`}${lv.sunday && lent(s.used, pieces(save.days, monday(lv.day))) ? `\n${lent(s.used, pieces(save.days, monday(lv.day)))}個は、借りたかけら` : ''}`;
  let image;
  try {
    image = await photo(n);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image, ...(lv.made ? { hash: linkOf(lv.f, n, true) } : lv.day ? { hash: `#onaji-men=${lv.day}` } : {}) }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
/** 盤と、石けんが通った道。 */
async function photo(n) {
  // 日がわりの面は、道を見せると答えになる。かわりに、今週のかけら
  const got = lv.day ? pieces(save.days, monday(lv.day)) : [];
  const [w, h] = lv.day ? [560, 560] : [(L.w - 2) * 100 + 60, (L.h - 2) * 100 + 72];
  if (lv.made) {
    const fresh = begin(L); // 友だちが、これから解く。道は見せない
    const way0 = `${board(L)}${at(...L.goal, dish(!L.foam.length))}${L.foam.map((p) => at(p % L.w, Math.floor(p / L.w), foam)).join('')}${L.crates.map((p) => at(p % L.w, Math.floor(p / L.w), karui)).join('')}${at(fresh.x, fresh.y, soap(isBig(L, fresh), L.big))}`;
    return print(n, w, h, way0);
  }
  const body = `${board(L, s.plugs, s.gone)}${at(...L.goal, dish(true))}<path d="${line([way, way2])}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>${s.crates.map((p) => (p < 0 ? '' : at(p % L.w, Math.floor(p / L.w), karui))).join('')}${at(...L.goal, L.twin ? stuck() : soap(false))}`;
  const rack = `<g transform="translate(350 200) scale(3)">${got.length ? striped(got.map((i) => HUES[i])) : soap(false)}</g>${HUES.map((hue, i) => `<g transform="translate(${170 + (i % 3) * 180} ${430 + Math.floor(i / 3) * 120}) scale(2.3)">${got.includes(i) ? kakera(hue) : '<rect x="-26" y="-17" width="52" height="34" rx="16" fill="none" stroke="#6f86bd" stroke-width="3" stroke-dasharray="7 6"/>'}</g>`).join('')}`;
  return print(n, w, h, lv.day ? rack : body);
}
async function print(n, w, h, inside) {
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="70 70 ${w} ${h}">${inside}</svg>`)}`;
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
  $('about').textContent = LINES[c] + (count() ? '（小さい石けんは解いた面。黄色い字は、ヒントなしの最短）' : '');
  $('soaps').classList.toggle('four', CHAPTERS[c].levels.length === 16);
  $('soaps').innerHTML = ALL.filter((l) => l.c === c).map((l) => {
    const b = save.best[l.id];
    return `<button data-id="${l.id}" class="${b ? 'won' : ''} ${cleanBest(l) ? 'best' : ''}" ${b ? `data-best="${save.hint[l.id] ? `ヒント ${b}手` : b === l.par ? `最短 ${b}手` : `${b}手`}"` : ''} aria-label="${l.i + 1}面${b ? `、${save.hint[l.id] ? 'ヒントを見て' : ''}${b}手で解いた` : ''}"><i>${l.i + 1}</i></button>`;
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
  const cur = current();
  $('go').querySelector('b').textContent = count() ? 'つづきから' : 'はじめる';
  $('goNote').textContent = count() ? `${CHAPTERS[cur.c].name} ${cur.i + 1}` : `${ALL.length}面`;
  const t = now();
  const got = pieces(save.days, monday(t)).length;
  $('dailyNote').textContent = save.days[t] ? '解いた。今週の棚へ' : dow(t) === 6 ? (got ? `かけら${got}個で、日曜の面` : '日曜の面') : got ? `${DOW[dow(t)]}曜・かけら${got}個` : `${DOW[dow(t)]}曜の面`;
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
    <li>${pic(stuck())}<span>2つの石けんは、いっしょにすべる。ぶつかると、くっついて大きくなる</span></li>
    <li>${pic(karui)}<span>黄色い桶は、当たると同じ向きへすべっていく</span></li>
    <li>${pic(dressed(0, HUES[0]))}<span>かけらは、押して貼ると、つぎの1手だけ働く</span></li>
  </ul><button class="btn main">とじる</button>`;
  $('sheet').hidden = false;
  $('card').querySelector('button').focus({ preventScroll: true });
}
const closeSheet = () => {
  $('sheet').hidden = true;
  make.closed();
};
$('sheet').addEventListener('click', (e) => {
  if (make.pressed(e.target.closest('button'))) return;
  if (e.target === $('sheet') || e.target.closest('button')) closeSheet();
});

/* ---- 面を作る ---- */
const LINK = '#tsukutta-men=';
const linkOf = (f, n, reply) => `${LINK}${pack(f, n, reply)}`;
const make = maker({
  app,
  play: start,
  letters: linkOf,
  openSheet: (html) => {
    $('card').innerHTML = html;
    $('sheet').hidden = false;
    $('card').querySelector('button').focus({ preventScroll: true });
  },
});
function edit(f) {
  run++;
  busy = false;
  make.open(f);
}
$('goMake').addEventListener('click', () => edit());
$('mBack').addEventListener('click', home);

/** 盤から、来た画面へ */
function leave() {
  if (lv.made) return lv.mine ? edit() : home();
  if (!lv.day) return list(lv.c);
  shelf(Math.round((Date.parse(monday(now())) - Date.parse(monday(lv.day))) / 6048e5));
}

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
  // はじめのひと押しは、名前をとじるだけ
  if (!past.length && $('over').querySelector('text')) return void ($('over').innerHTML = '');
  // 押しただけのときは、石けんから見て、その向きへ
  const box = $('soap')?.getBoundingClientRect();
  if (!box) return;
  const [dx, dy] = [e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2];
  if (Math.hypot(dx, dy) > box.width * 0.6) go(aim(dx, dy));
});
addEventListener('pointercancel', () => (from = null));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) closeSheet();
    else if (app.dataset.screen === 'play') leave();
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
  else if (e.key >= '1' && e.key <= '6') choose(Number(e.key) - 1);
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
$('home').addEventListener('click', leave);
$('weekBack').addEventListener('click', home);
$('listBack').addEventListener('click', home);
$('undo').addEventListener('click', undo);
$('reset').addEventListener('click', () => { restart(); say(L.kit !== null ? HOW : ''); });
$('hint').addEventListener('click', hint);
$('again').addEventListener('click', () => (lv.mine ? edit() : restart()));
$('next').addEventListener('click', () => {
  if (lv.mine) return void make.pass(lv.f, past.length, false, `「石けんは止まれない」の面を作った。\nわたしは${past.length}手で着いた。`, $('next'), (t) => ($('sub').textContent = t));
  if (lv.made) return edit(lv.f);
  if (lv.day) return leave();
  const n = after();
  if (n) start(n);
  else list(lv.c);
});
addEventListener('resize', () => {
  if (app.dataset.screen === 'play' && !busy && !ended) paint();
});
home();
// 友だちが送ってくれたもの
const hash = (() => {
  if (location.hash) return location.hash;
  try {
    return parent.location.hash;
  } catch {
    return ''; // サイトの外に置かれたとき
  }
})();
const same = /^#onaji-men=(\d{4}-\d{2}-\d{2})$/.exec(hash)?.[1];
if (same && same <= now() && same >= FROM) start(levelOf(same));
if (hash.startsWith(LINK)) {
  const got = unpack(hash.slice(LINK.length));
  const best = got?.n && solve(parse(levelFrom(got.f).rows, got.f.big, got.f.kit), undefined, 60000);
  if (best && got.n >= best.len) start(levelFrom(got.f, best.len, { n: got.n, reply: got.reply }));
  else $('title').querySelector('.poster-head p').textContent = '友だちの面が読めません。リンクが切れているようです。';
}
globalThis.tomarenai = { go, start, ALL, state: () => ({ s, lv, L, busy, ended, past }) };
