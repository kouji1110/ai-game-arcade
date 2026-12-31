import { PASS, STAGES, apex, compare, copy, cut, dailyCrest, falls, fold, hasPaper, hold, keepOnly, lineOf, made, pack, partAt, praise, reach, stays, tidy, unpack } from './logic.js';
import { INK, PAPER, RED, opened, rim, stack, wedge } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'monkiri-gata';
const app = $('app');
const play = $('play');
const cv = $('view');
const c = cv.getContext('2d');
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
const num = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0);
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
const save = (() => {
  const d = read(`${SLUG}:book`) ?? {};
  const best = {};
  for (const q of STAGES) if (d.best?.[q.id]?.s) best[q.id] = { s: num(d.best[q.id].s), p: d.best[q.id].p, t: d.best[q.id].t === true };
  return { best, told: d.told === true, day: d.day?.date ? { date: String(d.day.date), s: num(d.day.s), sheets: Math.max(0, Math.floor(d.day.sheets) || 0) } : null, free: Array.isArray(d.free) ? d.free.slice(-12) : [] };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const cleared = (i) => (save.best[STAGES[i].id]?.s ?? 0) >= PASS;
const isOpen = (i) => i === 0 || cleared(i - 1) || !!save.best[STAGES[i].id];
const done = () => STAGES.filter((_, i) => cleared(i)).length;
function keep() {
  write(`${SLUG}:book`, save);
  const all = STAGES.map((q) => save.best[q.id]?.s ?? 0);
  if (done()) write(`arcade:record:${SLUG}`, { label: `紋帳 ${done()}／${STAGES.length}・いちばん似た紋 ${Math.max(...all)}%`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { kind: 'stage', i: 0 };
let spec = null; // お手本
let want = null;
let p = null; // たたんだ紙
let cuts = [];
let past = [];
let phase = 'cut'; // cut 切る / snip はさみが動く / pick どちらを捨てる / open 開く / done
let view = null;
let px = 1;
let sheets = 0;
let hint = 9; // はじめの1枚だけ: 0 線、1 捨てる、2 開く
let drag = null; // 指の線（紙の座標）
let snip = null; // { line, t }
let parts = null; // { label, list, art: Map }
let falling = [];
let open = null; // { t, ... }
let cursor = null; // キーボード
let paperArt = null;
let dirty = true;

const wide = () => innerWidth >= innerHeight;
function fit() {
  if (!p) return;
  px = Math.min(3, devicePixelRatio || 1);
  const W = innerWidth;
  const H = innerHeight;
  cv.width = Math.round(W * px);
  cv.height = Math.round(H * px);
  const side = wide() ? Math.min(400, Math.max(210, W * 0.3)) : 0;
  document.documentElement.style.setProperty('--side', `${side}px`);
  const free = mode.kind === 'free';
  const box = wide() ? { x: side + 24, y: 52, w: W - side - 58, h: H - 106 } : { x: 26, y: free ? 74 : 204, w: W - 52, h: H - (free ? 74 : 204) - 122 };
  const n = p.n;
  const w1 = n === 1 ? 1 : 2 * Math.sin(p.angle / 2);
  const R = Math.min(box.w / w1, box.h / (n === 1 ? 2 : 1), 640);
  const big = wide() ? { x: side + 24, y: 52, w: W - side - 48, h: H - 76 } : { x: 14, y: free ? 60 : 196, w: W - 28, h: H - (free ? 60 : 196) - 240 };
  view = {
    W,
    H,
    R,
    x: box.x + box.w / 2 - (n === 1 ? R / 2 : 0),
    y: n === 1 ? box.y + box.h / 2 : box.y + box.h / 2 + R / 2,
    rot: -Math.PI / 2 - (n === 1 ? 0 : p.angle / 2),
    Ro: Math.min(big.w, big.h) / 2,
    xo: big.x + big.w / 2,
    yo: big.y + big.h / 2,
  };
  repaint();
  if (open?.art) finalArt();
}
addEventListener('resize', fit);
/** お手本の黄色い所と、手もとの紙を、同じ色に */
const tinted = () => !!want && $('crease').getAttribute('aria-pressed') === 'true';
function repaint() {
  paperArt = stack(p, Math.round(view.R * Math.min(px, 2)), tinted() ? '#fff0a3' : undefined);
  if (parts) partArt();
  dirty = true;
}
const toScreen = ([x, y]) => {
  const [s, k] = [Math.sin(view.rot), Math.cos(view.rot)];
  return [view.x + (x * k - y * s) * view.R, view.y + (x * s + y * k) * view.R];
};
const toPaper = (X, Y) => {
  const [s, k] = [Math.sin(view.rot), Math.cos(view.rot)];
  const [x, y] = [(X - view.x) / view.R, (Y - view.y) / view.R];
  return [x * k + y * s, -x * s + y * k];
};

function setPhase(v) {
  phase = v;
  play.dataset.phase = v;
  $('undo').disabled = !past.length;
  $('openIt').disabled = !cuts.length || v !== 'cut';
  dirty = true;
}
const tell = (text) => {
  $('say').textContent = text;
  if (text) $('live').textContent = text;
};

function start(m) {
  mode = m;
  spec = m.kind === 'stage' ? STAGES[m.i] : m.kind === 'daily' ? dailyCrest(today()) : null;
  want = spec ? made(spec) : null;
  // 先がずれた紙は、お手本の上に、どこを切るのかを黄色で見せて始める
  sheets = 0;
  if (m.kind === 'daily' && save.day?.date !== today()) save.day = { date: today(), s: 0, sheets: 0 };
  $('sheet').hidden = true;
  app.dataset.screen = 'play';
  play.dataset.kind = m.kind;
  $('who').textContent = m.kind === 'stage' ? `${m.i + 1}／${STAGES.length}` : m.kind === 'daily' ? `今日の紋 ${Number(today().slice(5, 7))}/${Number(today().slice(8))}` : '好きに切る';
  if (spec) {
    $('wantName').textContent = m.kind === 'daily' ? 'お手本' : spec.name;
    $('wantTo').textContent = spec.to;
  }
  $('crease').setAttribute('aria-pressed', String(m.kind === 'stage' && (m.i < 4 || !!spec.off)));
  hint = m.kind === 'stage' && m.i === 0 && !save.told ? 0 : 9;
  sfx.wake();
  sheet();
}
/** 新しい紙 */
function sheet() {
  p = fold(spec?.n ?? mode.n, spec?.off);
  cuts = [];
  past = [];
  parts = snip = open = drag = cursor = null;
  falling = [];
  $('end').hidden = true;
  setPhase('cut');
  sample();
  fit();
  tell(hint < 9 ? '' : p.off ? '折り目の先がまん中でない' : mode.kind === 'free' ? '紙に線をかくと、切れます' : mode.kind === 'stage' && mode.i === 1 ? '「わ」は折り目。開くと、つながる所' : '');
  if (hint < 9) teach();
}
function sample() {
  if (!want) return;
  const s = $('sample');
  const g = s.getContext('2d');
  g.clearRect(0, 0, 480, 480);
  const on = $('crease').getAttribute('aria-pressed') === 'true';
  // 折り目の先。ふつうは紙のまん中
  const [x, y] = apex(want).map((v) => 240 + v * 239);
  const fan = () => {
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, want.off ? 480 : 239, -Math.PI / 2, -Math.PI / 2 + want.angle);
  };
  const paper = () => {
    if (!want.off) return;
    g.beginPath();
    g.arc(240, 240, 239, 0, 7);
    g.clip();
  };
  if (on) {
    // 切るのは、この扇1つぶん
    g.save();
    paper();
    fan();
    g.fillStyle = 'rgba(255,217,26,.38)';
    g.fill();
    g.restore();
  }
  g.drawImage(opened(want, 480, { crease: on || want.off ? 0.1 : 0 }), 0, 0);
  if (on) {
    g.save();
    fan();
    g.clip();
    g.drawImage(opened(want, 480, { crease: 0, color: '#ffe46a' }), 0, 0);
    g.restore();
  }
}
$('crease').onclick = () => {
  $('crease').setAttribute('aria-pressed', String($('crease').getAttribute('aria-pressed') !== 'true'));
  sample();
  repaint();
};

/** お手本を大きく。切る所（折った紙1つぶん）は黄色 */
$('bigger').onclick = () => {
  if (!want) return;
  card(`<h2 id="cardTitle">${mode.kind === 'daily' ? '今日の紋' : spec.name}</h2><canvas class="look" width="900" height="900"></canvas><button class="btn" data-close>とじる</button>`);
  const g = $('card').querySelector('canvas').getContext('2d');
  const [x, y] = apex(want).map((v) => 450 + v * 420);
  const fan = () => {
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, want.off ? 900 : 420, -Math.PI / 2, -Math.PI / 2 + want.angle);
  };
  g.save();
  g.beginPath();
  g.arc(450, 450, 420, 0, 7);
  g.clip();
  fan();
  g.fillStyle = 'rgba(255,217,26,.38)';
  g.fill();
  g.restore();
  g.drawImage(opened(want, 840, { crease: 0.1 }), 30, 30);
  g.save();
  fan();
  g.clip();
  g.drawImage(opened(want, 840, { crease: 0, color: '#ffe46a' }), 30, 30);
  g.restore();
};

/* ---- はじめの1枚 ---- */
function teach() {
  if (hint === 0) {
    const line = lineOf(spec.n, spec.cuts[0].line);
    const at = () => {
      const [a, b] = [toScreen(line[0]), toScreen(line[line.length - 1])];
      return Array.from({ length: 12 }, (_, i) => ({ x: a[0] + ((b[0] - a[0]) * i) / 11, y: a[1] + ((b[1] - a[1]) * i) / 11 }));
    };
    FirstHand.show({ at, text: 'まっすぐ 切る', side: 'up', label: () => ({ x: view.x, y: view.y - view.R * 0.2 }) });
  } else if (hint === 1) {
    const list = parts?.list ?? [];
    const out = [...list].sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y))[0];
    if (!out) return;
    const at = () => {
      const [x, y] = toScreen([out.x, out.y]);
      $('spot').style.transform = `translate(${x - 22}px, ${y - 22}px)`;
      return $('spot');
    };
    FirstHand.show({ at, text: 'いらないほうを 押す', side: 'up', label: () => ({ x: view.W > 600 ? view.x : view.W / 2, y: view.y - view.R * 0.2 }) });
  } else if (hint === 2) FirstHand.show({ at: () => $('openIt'), text: '紙を 開く', side: 'up' });
  else FirstHand.hide();
}

/* ---- 切る ---- */
cv.addEventListener('pointerdown', (e) => {
  if (app.dataset.screen !== 'play' || !$('sheet').hidden || e.button > 0) return;
  e.preventDefault();
  const q = toPaper(e.clientX, e.clientY);
  if (phase === 'pick') return choose(q);
  if (phase !== 'cut') return;
  drag = { id: e.pointerId, q: [q] };
  cursor = null;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* 指がもう離れている */
  }
});
cv.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  for (const m of e.getCoalescedEvents?.() ?? [e]) {
    const q = toPaper(m.clientX, m.clientY);
    const l = drag.q[drag.q.length - 1];
    if (Math.hypot(q[0] - l[0], q[1] - l[1]) * view.R > 2) drag.q.push(q);
  }
  dirty = true;
});
const up = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { q } = drag;
  drag = null;
  dirty = true;
  if (e.type === 'pointerup') slice(q);
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', (e) => e.preventDefault());

function slice(raw) {
  let long = 0;
  for (let i = 1; i < raw.length; i++) long += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
  if (long * view.R < 14) return;
  // 指のふるえは、画面の上の大きさで決まる
  const line = reach(p, tidy(raw, Math.max(0.01, 4 / view.R)));
  if (!line.some((q) => hasPaper(p, ...q)) && !line.some((q, i) => i && hasPaper(p, (q[0] + line[i - 1][0]) / 2, (q[1] + line[i - 1][1]) / 2))) return;
  const r = cut(p, line);
  if (r.parts.length < 2) {
    sfx.no();
    tell('紙の はしから はしまで 切ると、落ちます');
    if (hint < 9) teach();
    return;
  }
  FirstHand.hide();
  tell('');
  snip = { line, r, t: 0, next: 0 };
  setPhase('snip');
}
function snipped() {
  const { line, r } = snip;
  snip = null;
  past.push({ p: copy(p), cuts: cuts.slice() });
  parts = { line, label: r.label, list: r.parts, art: new Map() };
  partArt();
  for (const q of falls(r.parts)) drop(q);
  settle();
}
/** 残りが1つになるまで、捨てるほうを選ぶ */
function settle() {
  if (parts.list.length > 1) {
    setPhase('pick');
    cursor = null;
    if (hint === 0) hint = 1;
    if (hint === 1) teach();
    else tell('いらないほうを 押す');
    return;
  }
  const last = parts.list[0];
  keepOnly(p, parts.label, last.id);
  // 残した紙の中の1点。覚えておいて、あとで同じ紙を作る
  const at = inner(last.id);
  cuts.push({ line: parts.line, keep: at });
  parts = null;
  repaint();
  setPhase('cut');
  tell('');
  if (hint === 1) hint = 2;
  if (hint === 2) teach();
}
function inner(id) {
  const { label } = parts;
  let best = null;
  let deep = -1;
  for (let y = 4; y < p.h; y += 9)
    for (let x = 4; x < p.w; x += 9) {
      if (label[y * p.w + x] !== id) continue;
      let r = 0;
      while (r < 60 && label[(y + r) * p.w + x] === id && label[(y - r) * p.w + x] === id && label[y * p.w + x + r] === id && label[y * p.w + x - r] === id) r += 3;
      if (r > deep) [deep, best] = [r, [(x - p.ox) / 480, (y - p.oy) / 480]];
    }
  return best ?? [0, 0];
}
function partArt() {
  parts.art = new Map();
  for (const q of parts.list) {
    const one = keepOnly(copy(p), parts.label, q.id);
    parts.art.set(q.id, stack(one, Math.round(view.R * Math.min(px, 2)), tinted() ? '#fff0a3' : undefined));
  }
}
function drop(q) {
  parts.list = parts.list.filter((o) => o !== q);
  const [x, y] = toScreen([q.x, q.y]);
  falling.push({ art: parts.art.get(q.id), x, y, t: 0, spin: (x < view.W / 2 ? -1 : 1) * (0.6 + Math.random() * 0.7), side: (Math.random() - 0.5) * 60 });
  sfx.drop();
}
function choose(q) {
  let id = partAt(p, parts.label, parts.list, ...q);
  if (!id) {
    const near = [...parts.list].sort((a, b) => Math.hypot(a.x - q[0], a.y - q[1]) - Math.hypot(b.x - q[0], b.y - q[1]))[0];
    if (Math.hypot(near.x - q[0], near.y - q[1]) * view.R > 90) return;
    id = near.id;
  }
  // はじめの1枚だけは、星のほうを捨てさせない
  if (hint === 1 && [...parts.list].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0].id === id) return;
  FirstHand.hide();
  drop(parts.list.find((o) => o.id === id));
  settle();
}
$('undo').onclick = () => {
  if ((phase !== 'cut' && phase !== 'pick') || !past.length) return;
  const b = past.pop();
  parts = cursor = null;
  p = b.p;
  cuts = b.cuts;
  falling = [];
  if (hint < 9) hint = 0;
  repaint();
  setPhase('cut');
  tell('');
  if (hint < 9) teach();
};

/* ---- 開く ---- */
$('openIt').onclick = () => {
  if (phase !== 'cut' || !cuts.length) return;
  FirstHand.hide();
  tell('');
  const got = want ? compare(want, p) : { score: 0, turned: false };
  open = { t: 0, flips: 0, ...got, ...hold(p), turn: got.turned ? p.angle : 0 };
  if (!open.whole) open.score = 0;
  finalArt();
  falling = [];
  if (tinted()) paperArt = stack(p, Math.round(view.R * Math.min(px, 2)));
  setPhase('open');
};
function finalArt() {
  open.layers = new Map();
  const S = Math.round(view.Ro * 2 * Math.min(px, 2));
  open.art = opened(p, S, { turn: open.turn });
  open.rim = want ? rim(want, S, INK) : null;
}
const PLEAT = 0.17;
const HALF = 0.55;
const spread = () => (p.n - 1) * PLEAT;
function finish() {
  setPhase('done');
  sheets++;
  const s = open.score;
  const mine = pack(p.n, cuts, p.off);
  if (mode.kind === 'stage' && s) {
    const was = save.best[spec.id];
    if (!was || s > was.s) save.best[spec.id] = { s, p: mine, t: open.turned };
  }
  if (mode.kind === 'daily') {
    save.day.sheets++;
    save.day.s = Math.max(save.day.s, s);
    if (s >= PASS) daily();
  }
  if (mode.kind === 'free') save.free = [...save.free, mine].slice(-12);
  if (hint < 9) {
    hint = 9;
    save.told = true;
  }
  keep();
  if (open.whole) sfx.end(mode.kind === 'free' ? 90 : s);
  const apart = open.whole ? '' : `${open.l && open.z ? '細い所が なくなって' : '折り目を ぜんぶ 切ったので'}、${open.pieces}枚に 分かれました`;
  $('endLine').innerHTML = mode.kind === 'free' ? (open.whole ? 'できあがり' : 'ばらばら') : open.whole ? `${praise(s)}<small>${s}%</small>` : 'ばらばら';
  const few = spec && open.whole && s >= PASS && cuts.length <= spec.cuts.length;
  $('endMore').textContent = apart || (mode.kind === 'free' ? `${cuts.length}回 切りました` : s >= PASS ? (mode.kind === 'daily' ? `${save.day.sheets}枚めの紙・${cuts.length}回 切りました` : few ? `${cuts.length}回で 切れました` : `${cuts.length}回 切りました。${spec.cuts.length}回でも できます`) : s >= 40 && open.gap ? (open.gap < 0 ? '穴がお手本より 少ない' : '穴がお手本より 多い') : '細い線がお手本の形。70%で できあがり');
  const next = mode.kind === 'stage' && s >= PASS;
  const last = next && mode.i === STAGES.length - 1;
  $('on').textContent = next ? (last ? '紋帳を見る' : `つぎは ${STAGES[mode.i + 1].name}`) : mode.kind === 'daily' && s >= PASS ? 'はじめの画面へ' : 'もう1枚';
  $('on').onclick = () => (last ? (title(), book()) : next ? start({ kind: 'stage', i: mode.i + 1 }) : mode.kind === 'daily' && s >= PASS ? title() : again());
  $('again').hidden = !(next || (mode.kind === 'daily' && s >= PASS) || mode.kind === 'free');
  $('again').textContent = mode.kind === 'free' ? 'たたみ方を かえる' : 'もう1枚';
  $('again').onclick = mode.kind === 'free' ? ways : again;
  // ばらばらの紙は、紋にならない
  $('crest').hidden = !open.whole;
  $('crest').onclick = crest;
  $('end').hidden = false;
  $('live').textContent = `${$('endLine').textContent}。${$('endMore').textContent}`;
  const image = photo();
  const name = mode.kind === 'free' ? '好きに切った紋' : mode.kind === 'daily' ? `今日の紋 ${Number(today().slice(5, 7))}/${Number(today().slice(8))}` : `「${spec.name}」`;
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `紋切り型\n${name} ${$('endLine').textContent.replace(/(\d+%)/, ' $1')}\n${cuts.length}回 切って開きました\n${open.whole ? '切りくずは、まだそのまま' : 'まいて、雪ということにしました'}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
const again = () => sheet();
function daily() {
  const key = `arcade:daily:${SLUG}`;
  const days = read(key);
  const list = Array.isArray(days) ? days.filter((d) => typeof d === 'string') : [];
  if (!list.includes(today())) write(key, [...list, today()].slice(-400));
}
/** 送る絵: 開いた紋 */
function photo() {
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const g = q.getContext('2d');
    g.fillStyle = RED;
    g.fillRect(0, 0, 1280, 800);
    g.shadowColor = 'rgba(60,0,10,.45)';
    g.shadowBlur = 26;
    g.shadowOffsetY = 14;
    g.drawImage(opened(p, 700, { turn: open.turn }), 290, 50);
    return q.toDataURL('image/jpeg', 0.88);
  } catch {
    return null;
  }
}

/* ---- 家紋にする: 名前と色をえらんで、1枚の画像に ---- */
const HUES = [
  ['紅', RED, PAPER],
  ['藍', '#1d3a63', PAPER],
  ['松', '#1f5b46', PAPER],
  ['墨', '#1d1b1e', PAPER],
  ['金', '#d9a520', '#2b060d'],
  ['白', '#f6f1e6', '#2b060d'],
];
let look = { hue: 0, name: '' };
/** 紋のいちばん外が、紙の半径の何割か */
function reachOf(cv) {
  const S = cv.width;
  const d = cv.getContext('2d').getImageData(0, 0, S, S).data;
  let far = 0.2;
  for (let y = 0; y < S; y += 3) for (let x = 0; x < S; x += 3) if (d[(y * S + x) * 4 + 3] > 120) far = Math.max(far, Math.hypot(x - S / 2, y - S / 2) / (S / 2));
  return Math.min(1, far * 1.03);
}
function crest() {
  const art = HUES.map(() => null);
  const [paper, turn, kind] = [p, open.turn, mode.kind];
  let far = null;
  card(`<h2 id="cardTitle">家紋にする</h2><canvas class="look" width="1200" height="1200"></canvas><div class="hue">${HUES.map(([n, col], i) => `<button data-hue="${i}" aria-label="${n}" style="--c:${col}"></button>`).join('')}</div><label>名前（なくてもよい）<input id="family" maxlength="8" autocomplete="off" placeholder="山田家" /></label><div class="two"><button class="btn main" id="takeIt">画像を保存</button><button class="btn" data-close>とじる</button></div>`);
  const cv1 = $('card').querySelector('canvas');
  const name = $('family');
  name.value = look.name;
  const paint = () => {
    const [, ground, ink] = HUES[look.hue];
    const g = cv1.getContext('2d');
    const text = [...look.name.trim()].slice(0, 8);
    const S = text.length ? 820 : 960;
    const y = text.length ? 90 : 120;
    art[look.hue] ??= opened(paper, 960, { turn, color: ink, crease: 0.05 });
    far ??= reachOf(art[look.hue]);
    const own = 960 * far;
    g.fillStyle = ground;
    g.fillRect(0, 0, 1200, 1200);
    // 小さく切った紋も、紙いっぱいに
    g.drawImage(art[look.hue], 480 - own / 2, 480 - own / 2, own, own, (1200 - S) / 2, y, S, S);
    if (text.length) {
      // 1字ずつ、間をあけて置く
      const step = Math.min(150, 960 / text.length);
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `700 ${Math.min(108, step * 0.86)}px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif`;
      text.forEach((ch, i) => g.fillText(ch, 600 + (i - (text.length - 1) / 2) * step, 1050));
    }
    $('card').querySelectorAll('[data-hue]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.hue) === look.hue)));
  };
  $('card').querySelectorAll('[data-hue]').forEach((b) => (b.onclick = () => ((look.hue = Number(b.dataset.hue)), paint())));
  name.oninput = () => ((look.name = name.value), paint());
  $('takeIt').onclick = () =>
    cv1.toBlob(async (blob) => {
      if (!blob) return;
      const title = kind === 'stage' ? spec.id : kind === 'daily' ? today() : 'mon';
      const file = new File([blob], `kamon-${title}.png`, { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        try {
          return await navigator.share({ files: [file] });
        } catch (e) {
          if (e.name === 'AbortError') return;
        }
      }
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  paint();
}

/* ---- 1こま ---- */
let was = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, ms / 1000 - was);
  was = ms / 1000;
  if (app.dataset.screen !== 'play' || !p || !view) return;
  if (snip) {
    snip.t += dt / (still ? 0.05 : Math.min(0.7, 0.28 + snip.line.length * 0.004));
    snip.next -= dt;
    if (snip.next <= 0) {
      sfx.snip();
      snip.next = 0.2;
    }
    dirty = true;
    if (snip.t >= 1) snipped();
  }
  if (falling.length) {
    falling.forEach((f) => (f.t += dt));
    falling = falling.filter((f) => f.t < 0.9);
    dirty = true;
  }
  if (phase === 'open') {
    const a = open.t;
    open.t += still ? 9 : dt;
    const k = Math.floor(Math.max(0, open.t - 0.25) / PLEAT);
    if (open.t > 0.25 && open.flips <= Math.min(k, p.n - 1)) sfx.flap(open.flips++);
    if (a < spread() + 0.25 + HALF && open.t >= spread() + 0.25 + HALF && !open.whole) sfx.fall();
    dirty = true;
    if (open.t > spread() + 0.25 + HALF + (open.whole ? 0.15 : 0.6)) {
      open.at = open.t;
      finish();
    }
  }
  if (phase === 'done' && open.t < open.at + 2.6) {
    open.t += dt;
    dirty = true;
  }
  if (!dirty) return;
  dirty = false;
  paint();
}
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** 扇の絵を、いまの座標に置く（中心が原点、半径 R） */
const put = (art, R) => c.drawImage(art.cv, -R, -R / art.R, (art.cv.width * R) / art.R, (art.cv.height * R) / art.R);
const shadow = (on, y = 10) => {
  c.shadowColor = on ? 'rgba(60,0,10,.42)' : 'transparent';
  c.shadowBlur = on ? 18 * px : 0;
  c.shadowOffsetY = on ? y * px : 0;
};
function paint() {
  const v = view;
  c.setTransform(px, 0, 0, px, 0, 0);
  shadow(false);
  c.fillStyle = RED;
  c.fillRect(0, 0, v.W, v.H);
  if (phase === 'open' || phase === 'done') return paintOpen();
  const frameAt = (dx = 0, dy = 0) => {
    c.translate(v.x + dx, v.y + dy);
    c.rotate(v.rot);
  };
  // 重なった紙の厚み
  const layers = parts ? [] : [3, 2, 1];
  c.save();
  shadow(true);
  frameAt(0, layers.length ? 4.5 : 0);
  if (!parts) put(paperArt, v.R);
  c.restore();
  if (!parts) {
    for (const k of layers) {
      c.save();
      frameAt(0, k * 1.5);
      c.filter = 'none';
      put(shade(paperArt), v.R);
      c.restore();
    }
    c.save();
    frameAt();
    put(paperArt, v.R);
    c.restore();
    folds();
  } else {
    const mid = parts.list.reduce((s, q) => [s[0] + q.x / parts.list.length, s[1] + q.y / parts.list.length], [0, 0]);
    for (const q of parts.list) {
      const [a, b] = [toScreen(mid), toScreen([q.x, q.y])];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      c.save();
      shadow(true);
      c.translate(((b[0] - a[0]) / d) * 7, ((b[1] - a[1]) / d) * 7);
      frameAt();
      put(parts.art.get(q.id), v.R);
      c.restore();
      if (cursor?.pick === q.id) mark(b[0], b[1]);
    }
  }
  for (const f of falling) {
    c.save();
    c.globalAlpha = Math.min(1, (0.9 - f.t) * 3);
    c.translate(f.x + f.side * f.t, f.y + 760 * f.t * f.t - 60 * f.t);
    c.rotate(f.spin * f.t);
    c.translate(-f.x, -f.y);
    frameAt();
    put(f.art, v.R);
    c.restore();
  }
  if (drag) stroke(drag.q);
  if (snip) {
    const n = Math.max(2, Math.ceil(snip.line.length * Math.min(1, snip.t)));
    const q = even(snip.line, snip.t);
    c.save();
    c.globalAlpha = 0.35;
    stroke(snip.line, false);
    c.restore();
    stroke(q, false);
    if (n) scissors(q);
  }
  if (cursor?.at) {
    if (cursor.q.length) stroke([...cursor.q, cursor.at], false);
    mark(...toScreen(cursor.at));
  }
}
let shaded = null;
/** 下に重なっている紙の色 */
function shade(art) {
  if (shaded?.from === art) return shaded;
  const s = Object.assign(document.createElement('canvas'), { width: art.cv.width, height: art.cv.height });
  const g = s.getContext('2d');
  g.drawImage(art.cv, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#d9c5bd';
  g.fillRect(0, 0, s.width, s.height);
  return (shaded = { cv: s, R: art.R, from: art });
}
/** 折り目のしるし「わ」（型紙の言葉。ここで紙がつながっている） */
function folds() {
  const n = p.n;
  c.fillStyle = '#ffffff';
  c.font = `400 20px 'Mon', serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const t of n === 1 ? [0] : [0, 1]) {
    // 紙が残っている所の、まん中あたり
    let best = [0, 0];
    let from = null;
    for (let r = 0.05; r <= 1.01; r += 0.01) {
      const on = r <= 1 && hasPaper(p, r * Math.cos(t * p.angle), r * Math.sin(t * p.angle));
      if (on && from === null) from = r;
      if (!on && from !== null) {
        if (r - from > best[1] - best[0]) best = [from, r];
        from = null;
      }
    }
    if (best[1] - best[0] < 0.1) continue;
    const r = (best[0] + best[1]) / 2;
    const [x, y] = toScreen([r * Math.cos(t * p.angle), r * Math.sin(t * p.angle)]);
    const a = v2(t);
    c.fillText('わ', x + a[0] * 18, y + a[1] * 18);
  }
}
const v2 = (t) => {
  const a = view.rot + t * p.angle + (t ? 1 : -1) * (Math.PI / 2);
  return [Math.cos(a), Math.sin(a)];
};
function mark(x, y) {
  c.save();
  c.lineWidth = 6;
  c.strokeStyle = INK;
  c.beginPath();
  c.arc(x, y, 13, 0, 7);
  c.stroke();
  c.lineWidth = 3;
  c.strokeStyle = '#ffd91a';
  c.stroke();
  c.restore();
}
/** 線の、はじめから t のところまで */
function even(line, t) {
  const s = [0];
  for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const d = s[s.length - 1] * Math.min(1, t);
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    if (s[i] <= d) {
      out.push(line[i]);
      continue;
    }
    const f = (d - s[i - 1]) / (s[i] - s[i - 1] || 1);
    out.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f]);
    break;
  }
  return out;
}
function stroke(q, tip = true) {
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  q.forEach((o, i) => c[i ? 'lineTo' : 'moveTo'](...toScreen(o)));
  c.stroke();
  c.restore();
  if (tip && q.length > 3) scissors(q);
}
const HALF_BLADE = new Path2D('M2 2C15 -26 21 -66 17 -100C14 -116 2 -122 -8 -128L-22 -146L-34 -138C-26 -120 -12 -108 -5 -96C-1 -66 1 -30 2 2Z');
/** はさみ（ポスターのもの）。先が線のさきに来る */
function scissors(q) {
  const [a, b] = [q[Math.max(0, q.length - 5)], q[q.length - 1]].map(toScreen);
  const go = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const bite = snip ? 0.06 + 0.2 * Math.abs(Math.sin(snip.t * 9)) : 0.2;
  c.save();
  c.translate(b[0], b[1]);
  c.rotate(go - Math.PI / 2);
  c.scale(0.44, 0.44);
  c.fillStyle = c.strokeStyle = INK;
  c.lineWidth = 15;
  for (const s of [1, -1]) {
    c.save();
    c.scale(s, 1);
    c.translate(0, -104);
    c.rotate(bite);
    c.translate(0, 104);
    c.fill(HALF_BLADE);
    c.beginPath();
    c.ellipse(-39, -173, 29, 34, -0.24, 0, 7);
    c.stroke();
    c.restore();
  }
  c.restore();
}
function paintOpen() {
  const v = view;
  const n = p.n;
  const t = open.t - 0.25;
  const all = spread();
  const end = all + HALF;
  const go = ease(open.t / (0.25 + Math.max(all, 0.3)));
  // 扇の半径1が、画面で何画素か。先がずれた紙は、紙の半径が s
  const R = v.R + (v.Ro / (p.s ?? 1) - v.R) * go;
  const [ax, ay] = apex(p).map((a) => a * v.Ro);
  const base = -Math.PI / 2 - open.turn;
  const rot = v.rot + (base - v.rot) * go;
  const [x, y] = [v.x + (v.xo + ax - v.x) * go, v.y + (v.yo + ay - v.y) * go];
  c.save();
  if (t < end) {
    c.translate(x, y);
    c.rotate(rot);
    const one = (k, s = 1, layer = k) => {
      // s は、となりの扇から起きあがるところ（-1 → 1）
      c.save();
      c.rotate(k * p.angle);
      c.scale(1, s);
      if (k % 2) {
        c.rotate(p.angle);
        c.scale(1, -1);
      }
      const back = k % 2 ? s > 0 : s < 0;
      if (p.off) put(layerArt(layer % (2 * p.n), back), R);
      else put(back ? shadeLight() : paperArt, R);
      c.restore();
    };
    shadow(true);
    const step = Math.min(n - 1, Math.floor(Math.max(0, t) / PLEAT));
    const f = ease((Math.max(0, t) - step * PLEAT) / PLEAT);
    const upto = t >= all ? n - 1 : step;
    // まだ開いていない紙は、下に重なったまま
    if (p.off && t < all) put(paperArt, R);
    for (let k = 0; k <= upto; k++) one(k);
    shadow(false);
    if (t < all) one(upto + 1, -Math.cos(f * Math.PI) || 0.001);
    else {
      const s = Math.cos(ease((t - all) / HALF) * Math.PI);
      c.scale(1, s || 0.001);
      for (let k = 0; k < n; k++) one(k, 1, 2 * n - 1 - k);
    }
    c.restore();
    return;
  }
  shadow(true, 12);
  const S = v.Ro * 2;
  // 先がずれた紙で折り目が両方あるのに分かれたときは、開いた絵が、もう分かれている
  if (open.whole || (p.off && open.l && open.z)) c.drawImage(open.art, v.xo - v.Ro, v.yo - v.Ro, S, S);
  else {
    // つながっていない所で、はらりと離れる
    const away = ease((t - end) / 0.5);
    const m = open.pieces;
    const wide1 = (Math.PI * 2) / m;
    const first = open.l && !open.z ? -p.angle : 0;
    for (let k = 0; k < m; k++) {
      const a = -Math.PI / 2 + open.turn + first + k * wide1;
      const h = a + wide1 / 2;
      const j = ((k * 37) % 11) / 11 - 0.5;
      c.save();
      c.translate(v.xo + Math.cos(h) * v.Ro * 0.12 * away, v.yo + Math.sin(h) * v.Ro * 0.12 * away + j * 20 * away);
      c.rotate(j * 0.5 * away);
      c.translate(ax, ay);
      c.beginPath();
      if (n === 1) c.rect(k ? -v.Ro * 1.1 : 0, -v.Ro * 1.1, v.Ro * 1.1, v.Ro * 2.2);
      else {
        c.moveTo(0, 0);
        c.arc(0, 0, v.Ro * (p.off ? 2 : 1.05), a, a + wide1);
      }
      c.clip();
      c.translate(-ax, -ay);
      shadow(false);
      c.drawImage(open.art, -v.Ro, -v.Ro, S, S);
      c.restore();
    }
  }
  shadow(false);
  if (phase === 'done' && open.rim && open.whole && open.score < 100) {
    c.globalAlpha = ease((open.t - open.at) / 0.6);
    c.drawImage(open.rim, v.xo - v.Ro, v.yo - v.Ro, S, S);
  }
  c.restore();
}
/** 先がずれた紙の、k 番めの1枚。ふちの長さが1枚ずつちがう */
function layerArt(k, back) {
  const key = `${k}${back}`;
  if (!open.layers.has(key)) open.layers.set(key, wedge(p, paperArt.R, back ? '#eddcd5' : undefined, k));
  return open.layers.get(key);
}
let light = null;
/** 裏がわに回った紙 */
function shadeLight() {
  if (light?.from === paperArt) return light;
  const s = Object.assign(document.createElement('canvas'), { width: paperArt.cv.width, height: paperArt.cv.height });
  const g = s.getContext('2d');
  g.drawImage(paperArt.cv, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#eddcd5';
  g.fillRect(0, 0, s.width, s.height);
  return (light = { cv: s, R: paperArt.R, from: paperArt });
}

/* ---- キーボード ---- */
addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // 名前を書いているあいだは、はさみの鍵盤ではない
  if (e.target.tagName === 'INPUT' && key !== 'Escape') return;
  if (key === 'm' && !e.repeat) return toggle();
  if (key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const arrow = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key];
  if (arrow || key === ' ') e.preventDefault();
  if (key === 'z') return $('undo').click();
  if (phase === 'pick') {
    const ids = parts.list.map((q) => q.id);
    if (arrow) cursor = { pick: ids[(ids.indexOf(cursor?.pick) + 1) % ids.length] };
    else if ((key === 'Enter' || key === ' ') && cursor?.pick) {
      e.preventDefault();
      const q = parts.list.find((o) => o.id === cursor.pick);
      cursor = null;
      choose([q.x, q.y].map((_, i) => inner(q.id)[i]));
    }
    dirty = true;
    return;
  }
  if (phase !== 'cut') return;
  if (key === 'o') return $('openIt').click();
  if (arrow) {
    cursor ??= { q: [], at: [0.7 * Math.cos(p.angle / 2), 0.7 * Math.sin(p.angle / 2)] };
    const [x, y] = toScreen(cursor.at);
    const d = e.shiftKey ? 3 : 12;
    cursor.at = toPaper(Math.max(0, Math.min(view.W, x + arrow[0] * d)), Math.max(0, Math.min(view.H, y + arrow[1] * d)));
    dirty = true;
  } else if (cursor && key === ' ') {
    cursor.q.push(cursor.at);
    dirty = true;
  } else if (cursor?.q.length && key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
    const q = [...cursor.q, cursor.at];
    cursor = null;
    slice(q);
  }
});

/* ---- 札 ---- */
function card(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
const small = (paper, turn = 0) => opened(paper, 200, { turn, crease: 0.05 });
function book() {
  card(`<h2 id="cardTitle">紋帳</h2><div class="crests">${STAGES.map((q, i) => `<button data-i="${i}"${isOpen(i) ? '' : ' disabled'}><i></i>${q.name}<small>${save.best[q.id] ? `${save.best[q.id].s}%` : isOpen(i) ? 'まだ' : '—'}</small></button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
  const all = [...$('card').querySelectorAll('[data-i]')];
  all.forEach((b) => (b.onclick = () => start({ kind: 'stage', i: Number(b.dataset.i) })));
  let i = 0;
  // 1こまに1つずつ
  const next = () => {
    if ($('sheet').hidden || i >= all.length || !all[i].isConnected) return;
    const b = save.best[STAGES[i].id];
    const q = b?.p && unpack(b.p);
    if (q) all[i].querySelector('i').replaceWith(small(q, b.t ? q.angle : 0));
    i++;
    requestAnimationFrame(next);
  };
  next();
}
function ways() {
  const list = [1, 2, 3, 4, 5, 6, 8];
  card(`<h2 id="cardTitle">同じ形を いくつ並べる？</h2><div class="crests">${list.map((n) => `<button data-n="${n}"><i></i>${n === 1 ? '左右だけ' : `${n}つ`}</button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-n]').forEach((b) => {
    const n = Number(b.dataset.n);
    b.onclick = () => start({ kind: 'free', n });
    b.querySelector('i').replaceWith(opened(fold(n), 160, { crease: 0.16 }));
  });
}
$('goFree').onclick = ways;
$('goBook').onclick = book;
$('goHelp').onclick = () =>
  card('<h2 id="cardTitle">遊び方</h2><ul><li>たたんだ紙に 線をかくと、はさみが その線を 切ります。はしから はしまで 切ると、2つに 分かれます。</li><li>いらないほうを 押すと、落ちます。小さな くずは、ひとりでに 落ちます。</li><li>「わ」は、紙が 折れて つながっている所。両がわの「わ」を ぜんぶ 切りおとすと、開いたとき ばらばらに なります。</li><li>「開く」を 押すと、お手本と くらべます。70%で できあがり。紙は 何枚でも 使えます。</li><li>キーボードは矢印で 動かして、スペースで 点、Enterで 切る。Zで もどす、Oで 開く。</li></ul><button class="btn" data-close>とじる</button>');
const nextOne = () => {
  const i = STAGES.findIndex((_, k) => !cleared(k));
  return i < 0 ? STAGES.length - 1 : i;
};
$('go').onclick = () => start({ kind: 'stage', i: nextOne() });
$('goDaily').onclick = () => start({ kind: 'daily' });
function title() {
  app.dataset.screen = 'title';
  p = null;
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  $('goNote').textContent = done() ? `${nextOne() + 1}. ${STAGES[nextOne()].name}` : '';
  $('dayNote').textContent = save.day?.date === today() && save.day.s ? `${save.day.s}%` : `${dailyCrest(today()).cuts.length}回で切れる`;
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  soundShown();
}
function soundShown() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
soundShown();
title();
requestAnimationFrame(frame);
