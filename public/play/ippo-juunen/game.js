import { arrived, begin, choices, dayNo, isBridge, isHouse, isOpen, lostGift, prep, solve, step } from './logic.js';
import { APART, clouds, counts, eraOf, layout, map, say, seasons, tortoise } from './draw.js';
import { BRIDGE, HOUSE, NOTE, TALK, WAIT, WOOD } from './words.js';
import { STAGES } from './stages.js';
import { DAYS } from './days.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'ippo-juunen';
const app = $('app');
const view = $('view');
const g = view.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
const count = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 999) : 0);
/** won: 土地ごとに、いちばん少なかった歩数（0 はまだ） */
const save = (() => {
  const d = read(`${SLUG}:save`) ?? {};
  return { won: STAGES.map((_, i) => count(d.won?.[i])), day: d.day?.date ? { date: String(d.day.date), won: count(d.day.won) } : null };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const done = () => save.won.filter(Boolean).length;
const quick = () => save.won.filter((n, i) => n && n <= STAGES[i].best).length;
function keep() {
  write(`${SLUG}:save`, save);
  if (done()) write(`arcade:record:${SLUG}`, { label: `友だちに${done()}回会えた・最短 ${quick()}回`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { kind: 'stage', i: 0 };
let p = null;
let s = null;
let past = [];
let path = []; // 行き先
let phase = 'title'; // walk, win, lost
let geo = null;
let move = null; // { was, from, to, t0 }
let wish = null;
let flip = false;
let arrow = null;
let voice = null; // { text, at, until }
let after = null; // 着いたあと、町がそだつ
let shake = 0;
let steps = 0;
let sky = document.createElement('canvas');
const year = (t = s.t) => p.q.y + t * 10;
const edges = () => {
  const list = [];
  let at = p.start;
  for (const to of path) {
    if (to !== at) list.push([at, to]);
    at = to;
  }
  return list;
};

/* ---- 絵 ---- */
function fit() {
  if (!p || app.dataset.screen !== 'play') return;
  const W = view.clientWidth;
  const H = view.clientHeight;
  if (!W || !H) return;
  const k = Math.min(devicePixelRatio || 1, 2);
  geo = layout(p, W, H);
  for (const c of [view, sky]) (c.width = Math.round(W * k)), (c.height = Math.round(H * k));
  const x = sky.getContext('2d');
  x.setTransform(k, 0, 0, k, 0, 0);
  x.clearRect(0, 0, W, H);
  clouds(x, geo, p.start + p.q.y);
  dirty = true;
  teach();
}
addEventListener('resize', fit);
const LONG = still ? 320 : 640;
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
let dirty = true;
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (app.dataset.screen !== 'play' || !geo || document.hidden) return;
  // 止まっているあいだは、ゆっくり描く
  const busy = move || after || now - shake < 400;
  if (!busy && !dirty && now - last < (still ? 1000 : 90)) return;
  last = now;
  dirty = false;
  if (after && now > after.next) grow(now);
  const k = move ? Math.min(1, (now - move.t0) / LONG) : 1;
  paint(g, geo, now, k);
  if (move && k >= 1) land();
}
requestAnimationFrame(frame);
function paint(x, geo, now, k) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const a = geo.at(move ? move.from : s.at);
  const b = geo.at(s.at);
  const u = ease(k);
  const lean = now - shake < 380 ? Math.sin((now - shake) / 24) * geo.c * 0.05 : 0;
  const me = { x: a.x + (b.x - a.x) * u + lean, y: a.y + (b.y - a.y) * u, walk: move && move.from !== s.at ? u * 2 : 0, flip, gifts: s.got.filter(Boolean).length, happy: phase === 'win' };
  const friend = { happy: phase === 'win' };
  const meet = phase === 'win' ? meeting(geo) : null;
  if (meet) (me.x = meet.x - geo.c * APART), (me.flip = false);
  if (after?.tag) me.tag = after.tag;
  const free = phase === 'walk' && !move ? choices(p, s).filter((i) => i !== s.at) : null;
  map(x, geo, { p, s, was: move?.was ?? after?.was, k: after ? Math.min(1, (now - after.t0) / 260) : k, year: year() + (after?.years ?? 0), edges: edges(), me, friend, meet, dots: free, t: now / 1000, still });
  if (move && !still) seasons(x, geo, k);
  x.drawImage(sky, 0, 0, geo.W, geo.H);
  if (phase === 'walk' && !move) counts(x, p, geo, s);
  if (arrow && phase === 'walk' && !move) point(x, geo, now);
  if (voice && now < voice.until && (!move || k > 0.75)) say(x, geo, voice.text, meet ? meet.x : geo.at(voice.at).x, geo.at(voice.at).y - geo.c * (voice.up ?? 0.42));
}
/** 着いたあと、2ひきが向かい合うまん中。はしの土地でも、雲にかくれない所まで寄せる */
function meeting(geo) {
  const a = geo.at(p.goal);
  const side = geo.c * (APART + 0.39);
  return { x: Math.max(geo.ox + side, Math.min(geo.ox + geo.cols * geo.c - side, a.x)), y: a.y };
}
/** ヒントの矢印 */
function point(x, geo, now) {
  let from = s.at;
  arrow.forEach((to, i) => {
    one(x, geo, now, from, to, 1 - i * 0.27);
    from = to;
  });
}
function one(x, geo, now, from, to, big) {
  const a = geo.at(from);
  const b = geo.at(to);
  const c = geo.c * big;
  const u = still ? 0 : Math.sin(now / 160) * c * 0.04;
  x.save();
  x.translate((a.x + 2 * b.x) / 3, (a.y + 2 * b.y) / 3), x.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2), x.translate(0, u);
  x.fillStyle = '#c8402c';
  x.strokeStyle = '#fffaf0';
  x.lineWidth = 3;
  x.beginPath();
  for (const [q, w] of [[-0.09, -0.26], [0.09, -0.26], [0.09, 0], [0.22, 0], [0, 0.24], [-0.22, 0], [-0.09, 0]]) x.lineTo(q * c, w * c);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
}

/* ---- 歩く ---- */
/** 待てば入れるようになる、となりの所。何歩待てばいいか（待ってもだめなら 0） */
let aim = null;
function wait(to) {
  let u = s;
  for (let k = 1; k <= 3; k++) {
    u = step(p, u, u.at);
    if (!u || lostGift(p, u) >= 0) return 0;
    if (step(p, u, to)) return k;
  }
  return 0;
}
const line = (list) => list[(steps + p.start) % list.length];
function walk(to) {
  if (phase !== 'walk') return;
  if (move) {
    aim = null;
    wish = to;
    return;
  }
  const then = step(p, s, to);
  window.FirstHand?.hide();
  if (!then && wait(to)) {
    // 川や森を押したら、開くまで待って、そのまま入る
    aim = to;
    return walk(s.at);
  }
  if (!then) {
    aim = null;
    shake = performance.now();
    sfx.no();
    const why = s.land[to] === 3 ? '岩は、のぼれない' : s.land[to] === 1 ? '森には、入れない' : s.land[to] === 2 ? '橋が、まだない' : isHouse(s, to) ? '家が建っている' : '着くころには、家が建っている';
    // ここからは、もうどうしても着けないなら、押したときに言う（6つめで、気づかずに歩きつづけた人がいた）
    if (past.length && plan() === null) return stuck(why, '友だちの所へは、ここからはもう行けない。');
    tellNote(`${why}。`);
    voice = { text: why, at: s.at, up: 0.5, until: performance.now() + 2000 };
    return;
  }
  owed = 0;
  const from = s.at;
  if (to !== from) {
    const dx = geo.at(to).x - geo.at(from).x;
    if (Math.abs(dx) > 1) flip = dx < 0;
  }
  past.push(s);
  path.push(to);
  move = { was: s, from, t0: performance.now() };
  arrow = null;
  const built = then.land.flatMap((_, i) => (isHouse(then, i) && !isHouse(s, i) ? [i] : []));
  const spans = then.land.flatMap((_, i) => (isBridge(then, i) && !isBridge(s, i) ? [i] : []));
  const cut = then.land.flatMap((k, i) => (k !== s.land[i] ? [i] : []));
  const got = then.got.some((v, i) => v !== s.got[i]);
  s = then;
  sfx.step();
  if (built.length + spans.length) sfx.build(built.length + spans.length);
  if (cut.length) sfx.tree();
  if (got) sfx.gift();
  const era = eraOf(year());
  const told = got ? 'みやげを、ひろった。' : spans.length ? line(BRIDGE) : cut.length ? line(WOOD) : built.length ? line(HOUSE[era]) : to === from ? line(WAIT) : '';
  voice = null;
  if (told) tellNote(told);
  steps++;
  hud();
  $('live').textContent = `${year()}年。${built.length ? `家が${built.length}軒建った。` : ''}${spans.length ? '橋がかかった。' : ''}${cut.length ? '森がひらけた。' : ''}${around()}`;
}
function land() {
  move = null;
  dirty = true;
  if (arrived(p, s)) return win();
  const lost = lostGift(p, s);
  if (lost >= 0) return stuck('みやげの上に、家が建った', '桃は、30年は待ってくれる。');
  if (closed()) return stuck('まわりが、ぜんぶ町になった', 'もう、どこへも出られない。');
  if (s.at === p.goal) voice = { text: 'みやげが、まだある', at: s.at, up: 0.5, until: performance.now() + 2200 };
  teach();
  if (wish !== null) {
    const to = wish;
    wish = null;
    walk(to);
  } else if (aim !== null) {
    const to = aim;
    aim = null;
    walk(to);
  }
}
/** もう何も変わらず、新しい所へも行けない */
function closed() {
  const reach = new Set([s.at]);
  for (const i of reach) for (const j of p.near[i]) if (s.road[j]) reach.add(j);
  const later = step(p, s, s.at);
  if (!later || later.land.some((k, i) => k !== s.land[i]) || later.n.some((k, i) => k !== s.n[i])) return false;
  return ![...reach].some((i) => p.near[i].some((j) => !s.road[j] && isOpen(s, j)));
}
const WAYS = ['上', '右', '下', '左'];
const sideOf = (to, from = s.at) => {
  const a = geo.at(from);
  const b = geo.at(to);
  return WAYS[b.y < a.y - 1 ? 0 : b.x > a.x + 1 ? 1 : b.y > a.y + 1 ? 2 : 3];
};
/** 道すじを、画面の向きのことばで: 「右へ2歩、上へ1歩」 */
const spoken = (way) => {
  const runs = [];
  way.forEach((to, i) => {
    const side = sideOf(to, i ? way[i - 1] : s.at);
    if (runs.at(-1)?.side === side) runs.at(-1).n++;
    else runs.push({ side, n: 1 });
  });
  return runs.map((r) => `${r.side}へ${runs.length > 1 ? '' : '、'}${r.n}歩`).join('、');
};
const around = () => {
  const list = choices(p, s).filter((i) => i !== s.at).map((i) => sideOf(i));
  return list.length ? `行けるのは、${list.join('と')}。` : 'いまは、待つだけ。';
};
let shown = 0;
let rolling = 0;
function hud() {
  const to = year();
  cancelAnimationFrame(rolling);
  const from = shown && Math.abs(to - shown) <= 10 ? shown : to;
  const t0 = performance.now();
  const roll = (now) => {
    const k = Math.min(1, (now - t0) / (LONG * 0.9));
    shown = Math.round(from + (to - from) * k);
    $('year').innerHTML = `<b>${shown}</b>年`;
    if (k < 1) rolling = requestAnimationFrame(roll);
  };
  roll(t0);
  $('goal').innerHTML = `友だちの所へ<br />いちばん早いと ${p.q.y + p.q.best * 10}年`;
  $('undo').disabled = !past.length;
}
let owed = 0; // ヒントで「あと何歩もどす」と言った数
function undo(n = 1) {
  if (move || !past.length) return;
  if (owed) owed = Math.max(0, owed - n), tellNote(owed ? `あと${owed}歩もどすと、行ける。` : 'ここからなら、行ける。');
  else tellNote('');
  for (let i = 0; i < n && past.length; i++) (s = past.pop()), path.pop();
  phase = 'walk';
  after = voice = arrow = wish = aim = null;
  sfx.undo();
  $('end').hidden = true;
  $('tools').hidden = $('note').hidden = false;
  shown = 0;
  hud();
  fit();
}
/** ここから行けるか。近い歩数から順にさがす。null は、もう行けない（45歩先まで見る。12歩では、行けるのに行けないと言うことがあった）、undefined は、分からない */
function plan(u = s) {
  for (const more of [0, 5, 12, 45]) {
    const limit = Math.max(p.q.best, u.t + 1) + more;
    const way = solve(p, u, limit, more > 12 ? 40000 : 20000);
    if (way) return way;
    if (way === undefined) return undefined;
  }
  return null;
}
/** もどすなら、いくつ前か */
function backTo() {
  for (let i = past.length - 1; i >= 0; i--) if (plan(past[i])) return past.length - i;
  return past.length;
}
$('undo').onclick = () => undo();
$('wait').onclick = () => walk(s.at);
$('ask').onclick = () => {
  if (move || phase !== 'walk') return;
  window.FirstHand?.hide();
  const way = plan();
  if (way) {
    // 待つだけの歩数と、そのあとの3歩ぶんの道すじ
    const rest = way.findIndex((to) => to !== s.at);
    arrow = [];
    for (let from = s.at, i = Math.max(0, rest); i < way.length && arrow.length < 3 && way[i] !== from && way[i] !== s.at && !arrow.includes(way[i]); i++) arrow.push((from = way[i]));
    tellNote(rest > 0 ? `ここで${rest * 10}年待ってから、${spoken(arrow)}。` : `${spoken(arrow)}。`);
  } else if (way === undefined) tellNote('ここからだと、だいぶ遠回りになる。もどすなら、いまのうち。');
  else {
    const n = (owed = backTo());
    tellNote(`ここからは、もう行けない。${n}歩もどすと、行ける。`);
  }
  dirty = true;
};
function tellNote(text) {
  $('note').innerHTML = text;
  $('live').textContent = text.replace(/<br \/>/g, '');
}

/* ---- おわり ---- */
function stuck(head, more) {
  phase = 'lost';
  wish = null;
  sfx.no();
  const n = backTo();
  $('endLine').textContent = head;
  $('endMore').textContent = `${more}${n < past.length ? `${n}歩前なら、まだ行けた。` : ''}`;
  $('again').textContent = 'はじめから';
  $('again').onclick = () => start(mode);
  $('on').textContent = n < past.length ? `${n}歩もどす` : '1歩もどす';
  $('on').onclick = () => undo(n < past.length ? n : 1);
  show();
}
function show() {
  $('tools').hidden = $('note').hidden = true;
  $('end').hidden = false;
  fit();
  $('live').textContent = `${$('endLine').textContent}。${$('endMore').textContent}`;
}
function win() {
  phase = 'win';
  wish = voice = null;
  const n = s.t;
  const late = n - p.q.best;
  const stage = mode.kind === 'stage';
  const end = !stage || mode.i === STAGES.length - 1;
  sfx.win();
  if (stage) {
    const old = save.won[mode.i];
    if (!old || n < old) save.won[mode.i] = n;
  } else {
    if (save.day?.date !== today() || !save.day.won || n < save.day.won) save.day = { date: today(), won: n };
    daily();
  }
  keep();
  $('endLine').textContent = `${year()}年に、着いた`;
  $('endMore').innerHTML = late <= 0 ? 'これより早くは、着けない。' : `いちばん早いと、${year() - late * 10}年。${late * 10}年おそくても、友だちは気にしていない。`;
  $('again').textContent = 'もう一度';
  $('again').onclick = () => start(mode);
  $('on').textContent = end ? 'はじめの画面へ' : 'つぎの土地へ';
  $('on').onclick = () => (end ? title() : start({ kind: 'stage', i: mode.i + 1 }));
  after = { left: 9, years: 0, next: performance.now() + 900, t0: 0, was: s };
  if (stage) {
    const [, words] = TALK[mode.i];
    voice = { text: `「${words}」`, at: p.goal, up: 0.5, until: Infinity };
    if (mode.i === STAGES.length - 1) after.tag = '部長';
  }
  show();
  tell();
}
/** 歩いた道のまわりに、町がそだつ */
function grow(now) {
  if (after.left <= 0 || after.years + year() > 2120) return (after.next = Infinity), (after.was = s);
  const then = step(p, s, s.at);
  after.left--;
  after.years += 10;
  after.next = now + (still ? 500 : 300);
  after.t0 = now;
  after.was = s;
  const t = s.t;
  s = { ...then, t };
}
function daily() {
  const key = `arcade:daily:${SLUG}`;
  const list = read(key);
  const days = Array.isArray(list) ? list.filter((d) => typeof d === 'string') : [];
  if (!days.includes(today())) write(key, [...days, today()].slice(-400));
}
/** 送る絵: 雲の上の2ひきと、着いた年。歩いた道は見せない */
async function tell() {
  const day = today();
  const name = mode.kind === 'daily' ? `今日の道 ${Number(day.slice(5, 7))}/${Number(day.slice(8))}` : `${mode.i + 1}つめの土地`;
  const n = s.t;
  const y = p.q.y + n * 10;
  const how = `${p.q.y}年から${n}歩、${y}年に着いた${n <= p.q.best ? '（いちばん早い）' : ''}`;
  const houses = s.land.map((_, i) => i).filter((i) => isHouse(s, i)).length;
  const era = eraOf(y);
  const gifts = s.got.length;
  let image;
  try {
    await document.fonts.load("800 40px 'Kaisei'", `${y}年`);
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const x = c.getContext('2d');
    // ひと並びの町: 家の数だけ家が建ち、その前に2ひき
    const w = 9;
    const q = { w, h: 4, m: ['.'.repeat(w), '.'.repeat(w), 'S........', '.'.repeat(w)] };
    const pp = prep(q);
    const ss = begin(pp);
    for (let i = 0; i < Math.min(houses, 18); i++) ss.n[(i * 7) % 18] = 3;
    for (let i = 18; i < 27; i++) ss.road[i] = 1;
    const row = Array.from({ length: 8 }, (_, i) => [18 + i, 19 + i]);
    const gg = layout(pp, 1280, 620);
    x.save();
    x.translate(0, 180);
    map(x, gg, { p: pp, s: ss, year: y, edges: row, t: 0 });
    clouds(x, { ...gg, H: 620 }, y);
    x.restore();
    x.fillStyle = '#c8402c';
    x.fillRect(0, 0, 1280, 200);
    x.fillStyle = '#fff';
    x.textBaseline = 'middle';
    x.font = "800 128px 'Kaisei', serif";
    x.fillText(`${y}年`, 56, 104);
    const wide = x.measureText(`${y}年`).width;
    x.font = "700 38px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
    x.fillText(`${n}歩で、友だちに会えた`, 96 + wide, 116);
    const a = gg.at(21);
    tortoise(x, a.x, 180 + a.y + 60, 210, { gifts, happy: true });
    tortoise(x, a.x + 340, 180 + a.y + 60, 200, { shell: '#b8674a', rim: '#f0cf7a', flip: true, happy: true });
    image = c.toDataURL('image/jpeg', 0.86);
  } catch {
    image = undefined;
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `1歩10年\n${name}\n${how}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}

/* ---- はじめての人: 1つずつ、その場で ---- */
function teach() {
  const hand = window.FirstHand;
  if (!geo || phase !== 'walk' || move) return hand?.hide();
  if (mode.kind !== 'stage' || mode.i > 1 || save.won[mode.i] || !(s.t < 2 || (mode.i === 1 && s.t < 5))) return hand?.hide();
  const way = solve(p, s, p.q.best);
  if (!way?.length || (mode.i === 1 && way[0] !== s.at)) return hand?.hide();
  // 待つときは、その先の川を指す
  const to = way.find((i) => i !== s.at);
  const b = geo.at(to);
  $('mark').style.left = `${b.x}px`;
  $('mark').style.top = `${b.y}px`;
  hand?.show({ key: `go${s.t}`, at: () => $('mark'), text: way[0] === s.at ? '押すと、橋を待って渡る' : s.t ? '1歩で、10年' : '行きたい所を押す', side: 'up' });
}

/* ---- 指とキー ---- */
let down = null;
const spot = (e) => {
  const r = view.getBoundingClientRect();
  const k = view.clientWidth / r.width;
  return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
};
function toward(dx, dy) {
  const a = geo.at(s.at);
  const want = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  return p.near[s.at].find((i) => {
    const b = geo.at(i);
    return Math.sign(Math.round(b.x - a.x)) === want[0] && Math.sign(Math.round(b.y - a.y)) === want[1];
  });
}
view.addEventListener('pointerdown', (e) => {
  if (phase === 'walk') down = { ...spot(e), id: e.pointerId };
});
view.addEventListener('pointerup', (e) => {
  if (!down || down.id !== e.pointerId) return;
  const q = spot(e);
  const [dx, dy] = [q.x - down.x, q.y - down.y];
  down = null;
  if (Math.hypot(dx, dy) > 28) {
    const to = toward(dx, dy);
    if (to !== undefined) walk(to);
    return;
  }
  const i = geo.pick(q.x, q.y);
  if (i === s.at) return walk(i);
  if (p.near[s.at].includes(i)) return walk(i);
  // はなれた所を押したら、その方向へ1歩
  const a = geo.at(s.at);
  const to = toward(q.x - a.x, q.y - a.y);
  if (to !== undefined) walk(to);
});
view.addEventListener('pointercancel', () => (down = null));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return mute();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const way = { ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1] }[e.key];
  if (way) {
    e.preventDefault();
    if (phase !== 'walk' || e.repeat) return;
    const to = toward(...way);
    if (to !== undefined) walk(to);
  }
  if (e.key === ' ' && !e.target.closest('button')) {
    e.preventDefault();
    if (phase === 'walk' && !e.repeat) walk(s.at);
  }
  if (e.key === 'z' || e.key === 'Z') undo();
  if (e.key === 'h' || e.key === 'H') $('ask').click();
});

/* ---- 画面 ---- */
function start(m) {
  mode = m;
  const n = dayNo(today());
  p = prep(m.kind === 'stage' ? STAGES[m.i] : DAYS[((n % DAYS.length) + DAYS.length) % DAYS.length]);
  s = begin(p);
  past = [];
  path = [];
  move = wish = aim = arrow = voice = after = null;
  steps = shown = owed = 0;
  flip = false;
  phase = 'walk';
  geo = null;
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('tools').hidden = $('note').hidden = false;
  $('where').textContent = m.kind === 'stage' ? `${m.i + 1}つめの土地` : '今日の道';
  tellNote((m.kind === 'stage' && NOTE[m.i]) || (p.q.y > 2026 ? 'ずっと先の年の話。友だちの所へ。' : p.gifts.length ? 'みやげをひろって、友だちの所へ。' : '友だちの所へ。'));
  hud();
  fit();
  view.focus({ preventScroll: true });
}
const next = () => Math.max(0, save.won.findIndex((n) => !n));
function title() {
  window.FirstHand?.hide();
  p = geo = move = after = null;
  phase = 'title';
  app.dataset.screen = 'title';
  $('sheet').hidden = true;
  $('goNote').textContent = done() ? (done() < STAGES.length ? `${STAGES[next()].y}年から` : 'もう一度') : '';
  $('dayNote').textContent = save.day?.date === today() && save.day.won ? `${save.day.won}歩で着いた` : '';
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
  const shut = (i) => i > 0 && !save.won[i - 1] && !save.won[i];
  open(`<h2 id="cardTitle">土地をえらぶ</h2><div class="picks">${STAGES.map((q, i) => `<button data-i="${i}"${shut(i) ? ' disabled' : ''}>${i + 1}<small>${save.won[i] ? (save.won[i] <= q.best ? '最短' : `+${(save.won[i] - q.best) * 10}年`) : `${q.y}年`}</small></button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => start({ kind: 'stage', i: Number(b.dataset.i) })));
};
$('goHelp').onclick = () =>
  open(`<h2 id="cardTitle">遊び方</h2><ul>
<li>白いまるを押すと、カメが1歩あるいて、10年たちます。</li>
<li>通った所は道になり、いつでももどれます。</li>
<li>道のとなりは、杭、骨組み、と進んで、30年で家が建ちます。川なら橋がかかります。数字は、あと何歩でできるか。骨組みができた草地には、もう入れません。</li>
<li>橋のない川を押すと、橋ができるまで待って、そのまま渡ります。</li>
<li>家のとなりの森は、つぎの10年で切られて、通れるようになります。</li>
<li>桃をぜんぶひろって、友だちの所へ。おそくなっても、友だちは待っています。</li>
</ul><button class="btn" data-close>とじる</button>`);
function mute() {
  sound.on = !sound.on;
  if (!sound.on) hush();
  write(`${SLUG}:muted`, !sound.on);
  heard();
}
function heard() {
  $('titleSound').textContent = `音 ${sound.on ? '入' : '切'}`;
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
$('titleSound').onclick = $('sound').onclick = mute;
$('home').onclick = title;
$('sheet').onclick = (e) => e.target === $('sheet') && ($('sheet').hidden = true);
document.fonts?.load("800 20px 'Kaisei'").then(() => (dirty = true));
heard();
title();
if (/[?&]kari=\d/.test(location.search)) start({ kind: 'stage', i: Number(/kari=(\d+)/.exec(location.search)[1]) });
