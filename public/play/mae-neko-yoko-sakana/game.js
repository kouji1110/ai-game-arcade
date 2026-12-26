import { makeBlock, holes, holeSides, chip, canGlue, count, grade, limitFor, pack, unpack, pieces, index, cellOf, jstYmd, dailyIndex } from './logic.js';
import { PICTURES } from './pictures.js';
import { STAGES, DAILY } from './forms.js';
import { createView } from './view.js';
import { play, setSound, wake } from './sound.js';
import { blockOf } from './moji.js';
import { createMatch, face, LADDER } from './match.js';
import { createMoji } from './moji-play.js';
import { createE } from './e-play.js';

const SLUG = 'mae-neko-yoko-sakana';
const $ = (id) => document.getElementById(id);
const app = $('app');
const canvas = $('room');
const view = createView(canvas);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const GRADES = ['', '軽い', 'とても軽い', 'AIと同じ', 'AIより軽い'];
const nameOf = (id) => PICTURES[id].name;

/* ---------- 保存 ---------- */
const read = (key, or) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? or;
  } catch {
    return or;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 保存できなくても遊べる */
  }
};
const saved = read(`${SLUG}:best`, {});
const best = saved && typeof saved === 'object' ? saved : {};
const keyOf = (w) => `${w.front}:${w.side}`;

/* ---------- いまの状態 ---------- */
let screen = 'title';
let work = null; // { front, side, best, form, daily, no }
let block = null;
let solid = null;
let open = null;
let past = [];
let tool = 'chip';
let aim = null;
let celebrated = 0;
let showing = 'mine';
let yawTo = 0;
let dirty = true;
let time = 0;

const calmNow = () => calm.matches;
const duelling = () => match.on;
const todays = () => {
  const day = jstYmd(Date.now());
  return { ...DAILY[dailyIndex(day, DAILY.length)], daily: day };
};

function go(name) {
  screen = name;
  app.dataset.screen = name;
  fit();
  requestAnimationFrame(fit);
}
function fit() {
  view.top = screen === 'title' ? document.querySelector('.t-head').getBoundingClientRect().bottom + 6 : 0;
  view.bottom = screen === 'title' ? innerHeight - document.querySelector('.t-menu').getBoundingClientRect().top : 0;
  view.resize();
  dirty = true;
}
/* ---------- ぬきっこ ---------- */
const beaten = new Set((Array.isArray(read(`${SLUG}:beat`, [])) ? read(`${SLUG}:beat`, []) : []).filter((w) => LADDER.some((f) => f.who === w)));
const nextFoe = () => LADDER.find((f) => !beaten.has(f.who)) ?? LADDER.at(-1);
/** この木が、いまの向きで指にさわるか。 */
function touchable(i) {
  return view.faces.some((f) => f.i === i && view.pick(...view.middle(f))?.i === i);
}
let mineYaw = 0;
/** その木が見える向きまで、台を回す。 */
function lookAt(i) {
  const was = view.yaw;
  mineYaw = yawTo;
  const base = Math.round(yawTo / QUARTER) * QUARTER;
  for (const k of [0, 1, -1, 2]) {
    view.yaw = base + k * QUARTER;
    drawNow();
    if (touchable(i)) {
      yawTo = view.yaw;
      break;
    }
  }
  view.yaw = calm.matches ? yawTo : was;
  dirty = true;
}
const match = createMatch({
  $, view, play, lookAt,
  /** 相手の番のあとは、自分が見ていた向きへ戻す。 */
  lookBack() {
    if (press) return;
    yawTo = mineYaw;
    if (calm.matches) view.yaw = yawTo;
    dirty = true;
  },
  say: (text, warn) => say(text, warn),
  calm: calmNow,
  after: (ms, fn) => setTimeout(fn, ms),
  show(m) {
    solid = m.solid;
    open = m.open;
    aim = m.aim;
    dirty = true;
  },
  over(m) {
    if (!m.two && m.won) {
      beaten.add(m.foe.who);
      write(`${SLUG}:beat`, [...beaten]);
      write(`${SLUG}:wins`, (Number(read(`${SLUG}:wins`, 0)) || 0) + 1);
    }
    $('rGrade').textContent = m.two ? `${m.who === '先の人' ? '後の人' : '先の人'}の勝ち` : m.won ? `${m.foe.name}に勝った` : `${m.foe.name}の勝ち`;
    $('rText').textContent = `${m.why}${m.two ? '' : `\n${m.foe.name}「${m.won ? m.foe.win : m.foe.lose}」`}`;
    $('rMore').textContent = m.turned ? '勝てた手を見る' : 'もう1回';
    $('rAi').textContent = 'あいてをかえる';
    $('rAi').hidden = m.two;
    $('rNext').textContent = !m.two && m.won && nextFoe() !== m.foe ? `つぎは${nextFoe().name}` : 'もう1回';
    $('rMore').hidden = !m.turned && $('rNext').textContent === 'もう1回';
    record();
    let image;
    try {
      image = photo({ holes: open, glow: null });
    } catch {
      /* 絵がなくても、文は送れる */
    }
    try {
      const pair = `前は${nameOf(m.work.front)}、横は${nameOf(m.work.side)}`;
      const text = m.two ? `ふたりで、ぬきっこ。${m.moves}個めで${m.who}が影に穴をあけた。` : m.won ? `${m.foe.name}と、ぬきっこ。${m.moves}個めで${m.foe.name}が影に穴をあけた。勝ち！` : `${m.foe.name}と、ぬきっこ。${m.moves}個めで影に穴をあけた。負け。`;
      parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: `${pair}\n${text}` }, location.origin);
    } catch {
      /* 枠の外でもそのまま遊べる */
    }
    if (m.two || m.won) play('great');
    go('result');
  },
});
/** 字や絵の木を、台にのせる。 */
function setOut(m, yaw) {
  block = m.block;
  solid = m.solid;
  open = aim = null;
  if (yaw !== undefined) yawTo = yaw;
  dirty = true;
}
const moji = createMoji({
  $, view, play, go, say, calm: calmNow, show: setOut,
  later: (fn, ms) => setTimeout(fn, ms),
  draw(pads) {
    moji.leave();
    drawn.solo(pads);
  },
});
const drawn = createE({
  $, view, play, go, say, calm: calmNow, show: setOut,
  look: (pads, name) => moji.openPads(pads, name),
  home: () => title(),
  /** みんなでの終わり。いちばん当てられた木を、送る絵にする。 */
  done(works, n) {
    const hits = (w) => w.got.filter((x) => x !== null).length;
    const w = works.reduce((a, b) => (hits(b) > hits(a) ? b : a));
    let image;
    try {
      const m = blockOf(w.rows[0], w.rows[1], 7);
      const was = [block, solid];
      [block, solid] = [m.block, m.few];
      image = photo({ sides: false, threads: true });
      [block, solid] = was;
    } catch {
      /* 絵がなくても、文は送れる */
    }
    try {
      parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: `${n}人で、影の絵を当てっこ。\n「${w.words[0]}」と「${w.words[1]}」が、1つの木になった。` }, location.origin);
    } catch {
      /* 枠の外でもそのまま遊べる */
    }
  },
});
function duel(foe) {
  wake();
  match.stop();
  screen = 'match';
  // 部長に勝ったあとは、大きい木で
  match.start(foe?.who === 'bucho' && beaten.has('bucho') ? { ...foe, small: false } : foe, beaten.has('ko'));
  setWork(match.work);
  solid = match.solid;
  $('name').textContent = foe ? `${foe.name}とぬきっこ` : 'ふたりでぬきっこ';
  go('match');
  match.busy = false;
  const first = !read(`${SLUG}:rules`, 0);
  if (first && foe?.hint) teach();
  write(`${SLUG}:rules`, 1);
}
/** はじめての1手: ぬいても だいじょうぶな木を、手が押す。 */
function teach() {
  drawNow();
  const spot = view.faces.find((f) => match.safeAt(f.i) && touchable(f.i));
  if (!spot) return;
  const at = () => {
    const f = view.faces.find((q) => q.i === spot.i && touchable(q.i));
    if (!f) return null;
    const [x, y] = view.middle(f);
    const r = canvas.getBoundingClientRect();
    const box = { left: r.left + x - 12, top: r.top + y - 12, width: 24, height: 24, right: r.left + x + 12, bottom: r.top + y + 12 };
    return { isConnected: true, getBoundingClientRect: () => box };
  };
  window.FirstHand?.show({ at, text: '木を1つ、押す', key: 'pick', side: 'down' });
}
function people() {
  match.stop();
  $('people').replaceChildren(
    ...LADDER.map((f) => {
      const b = document.createElement('button');
      b.innerHTML = `${face(f.who)}<b>${f.name}</b><small>${beaten.has(f.who) ? (f.who === 'bucho' ? '勝った。つぎは大きい木で' : '勝った') : f === nextFoe() ? 'つぎの相手' : ''}</small>`;
      b.addEventListener('click', () => duel(f));
      return b;
    }),
  );
  go('who');
}

function setWork(w) {
  work = w;
  block = makeBlock(w.front, w.side);
  view.setBlock(block);
  view.yaw = 0;
  yawTo = 0;
  view.pitch = 0.5;
  open = null;
  aim = null;
}

function title() {
  match.stop();
  moji.leave();
  drawn.leave();
  setWork(STAGES.find((s) => s.front === 'neko' && s.side === 'sakana'));
  solid = unpack(work.form, block.size);
  const t = todays();
  const mine = best[keyOf(t)];
  $('dailySub').textContent = `今日の1つ ${mine ? `${mine.n}個・${GRADES[grade(mine.n, t.best)] || 'とちゅう'}` : `${nameOf(t.front)}と${nameOf(t.side)}`}`;
  $('goSub').textContent = `あいては${nextFoe().name}`;
  go('title');
}

function list() {
  match.stop();
  const pic = (id) => {
    const rows = PICTURES[id].rows;
    const n = rows.length;
    const d = rows.map((r, y) => [...r].map((c, x) => (c === '#' ? `M${x} ${y}h1.03v1.03h-1.03z` : '')).join('')).join('');
    return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" aria-hidden="true"><path d="${d}"/></svg>`;
  };
  $('cards').replaceChildren(
    ...STAGES.map((s, i) => {
      const b = document.createElement('button');
      const mine = best[keyOf(s)];
      const g = mine ? grade(mine.n, s.best) : 0;
      if (g) b.className = 'got';
      b.innerHTML = `<span class="pics">${pic(s.front)}${pic(s.side)}</span><b>${nameOf(s.front)}と${nameOf(s.side)}</b><small>${mine ? `${mine.n}個 ${GRADES[g]}` : `AIは${s.best}個`}</small>`;
      b.addEventListener('click', () => start({ ...s, no: i }));
      return b;
    }),
  );
  go('list');
}

function start(w) {
  wake();
  match.stop();
  setWork(w);
  const kept = read(`${SLUG}:work`, null);
  solid = new Uint8Array(block.hull);
  if (kept && kept.key === keyOf(w) && typeof kept.form === 'string') {
    const form = unpack(kept.form, block.size);
    // Only a solid that could have been cut here; anything else starts afresh.
    if (count(form) && form.every((v, i) => !v || block.hull[i]) && pieces(block, form).length === 1) solid = form;
  }
  past = [];
  celebrated = Infinity;
  pickTool('chip');
  $('name').textContent = `前は${nameOf(w.front)}、横は${nameOf(w.side)}`;
  $('marks').innerHTML = [1, 2, 3].map((g) => `<li data-g="${g}">${GRADES[g]}<b>${limitFor(g, w.best)}個</b></li>`).join('');
  go('play');
  update();
  say(count(solid) < count(block.hull) ? 'つづきから始めます' : '押すと、1個けずれます。影の形はそのままで');
  write(`${SLUG}:rules`, 1);
}

let sayTimer = 0;
function say(text, warn = false) {
  clearTimeout(sayTimer);
  const at = $(screen === 'match' ? 'msg2' : screen === 'moji' ? 'msg3' : screen === 'ate' ? 'msg4' : 'msg');
  at.textContent = text;
  at.classList.toggle('warn', warn);
}

function update() {
  const now = holes(block, solid);
  open = now.total ? now : null;
  const n = count(solid);
  const g = open ? 0 : grade(n, work.best);
  $('n').textContent = n;
  for (const li of $('marks').children) li.classList.toggle('on', Number(li.dataset.g) <= g);
  $('undo').disabled = !past.length;
  $('undo').classList.toggle('call', !!open);
  $('reset').disabled = n === count(block.hull);
  const left = n - limitFor(1, work.best);
  $('done').setAttribute('aria-disabled', String(!g));
  $('done').textContent = open ? '影に穴' : left > 0 ? `あと${left}個` : 'できた';
  write(`${SLUG}:work`, { key: keyOf(work), form: pack(solid) });
  dirty = true;
  return g;
}

/* ---------- けずる・足す ---------- */
const MAX_PAST = 400;
function change(next, group) {
  past.push({ solid, group });
  if (past.length > MAX_PAST) past.shift();
  solid = next;
}
function cut(i, group = 0) {
  const before = open;
  const was = open?.total ?? 0;
  const r = chip(block, solid, i);
  if (!r || !count(r.solid)) return;
  change(r.solid, group);
  view.burst(i, false);
  if (r.fallen.length) {
    view.drop(r.fallen);
    r.fallen.slice(0, 12).forEach((c) => view.burst(c, true));
    setTimeout(() => play('thud', r.fallen.length), 420);
  }
  play('chip');
  const g = update();
  const now = open?.total ?? 0;
  if (now > was) {
    play('hole');
    say(`${holeSides(open, before)}の影に穴。もどすか、のりで足して直せます`, true);
  } else if (now) say(`まだ${holeSides(open)}の影に穴があいています`, true);
  else if (r.fallen.length) say(`つながりの切れた${r.fallen.length}個がまとめて落ちました`);
  else say('');
  if (!now && g >= 3 && count(solid) < celebrated) {
    stopDrill();
    setTimeout(() => screen === 'play' && !open && finish(), r.fallen.length ? 1000 : 500);
  }
}
/** Would this cube's going open a hole? */
const needed = (i) => {
  const r = chip(block, solid, i);
  return !r || !count(r.solid) || holes(block, r.solid).total > (open?.total ?? 0);
};
function glue(face) {
  const i = glueSpot(face);
  if (i < 0) {
    play('no');
    say('そこに足すと、影の形からはみ出します', true);
    return;
  }
  const next = new Uint8Array(solid);
  next[i] = 1;
  change(next, 0);
  play('glue');
  update();
  say(open ? `まだ${holeSides(open)}の影に穴があいています` : '', !!open);
}
function glueSpot(face) {
  const c = cellOf(block, face.i);
  const x = c.x + face.n[0];
  const y = c.y + face.n[1];
  const z = c.z + face.n[2];
  if (x < 0 || y < 0 || z < 0 || x >= block.w || y >= block.d || z >= block.h) return -1;
  const i = index(block, x, y, z);
  return canGlue(block, solid, i) ? i : -1;
}
function undo() {
  const last = past.pop();
  if (!last) return;
  solid = last.solid;
  while (last.group && past.at(-1)?.group === last.group) solid = past.pop().solid;
  view.falling = [];
  play('undo');
  update();
  say(open ? `まだ${holeSides(open)}の影に穴があいています` : '', !!open);
}

let drill = null;
let groups = 0;
function startDrill(face) {
  const { n } = face;
  drill = { at: cellOf(block, face.i), n, group: ++groups, cut: 0 };
  const step = () => {
    if (!drill || screen !== 'play') return;
    const { at } = drill;
    const inside = at.x >= 0 && at.y >= 0 && at.z >= 0 && at.x < block.w && at.y < block.d && at.z < block.h;
    const i = inside ? index(block, at.x, at.y, at.z) : -1;
    if (i < 0 || !solid[i]) return stopDrill();
    if (needed(i)) {
      const after = chip(block, solid, i);
      const side = after ? holeSides(holes(block, after.solid), open) : '';
      say(drill.cut ? `${side ? `${side}の` : ''}影に要る木の手前で止まりました` : `この木は、${side ? `${side}の` : ''}影に要ります`, !drill.cut);
      if (!drill.cut) play('no');
      return stopDrill();
    }
    drill.cut++;
    cut(i, drill.group);
    if (!drill) return;
    drill.at = { x: at.x - n[0], y: at.y - n[1], z: at.z - n[2] };
    drill.timer = setTimeout(step, 120);
  };
  step();
}
function stopDrill() {
  if (drill) clearTimeout(drill.timer);
  drill = null;
}

/* ---------- 送る絵: いまけずった形と、2つの影 ---------- */
function photo(extra = null) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.getBoundingClientRect = () => ({ width: 1280 / dpr, height: 800 / dpr });
  const v = createView(cv, 200);
  v.setBlock(block);
  v.pitch = 0.5;
  v.resize();
  v.draw({ solid, holes: { front: [], side: [] }, aim: null, time: 0, still: true, names: nameOf, sides: true, ...extra });
  return cv.toDataURL('image/jpeg', 0.85);
}

/* ---------- できあがり ---------- */
function finish() {
  if (!work || open) return;
  const n = count(solid);
  const g = grade(n, work.best);
  if (!g) return;
  celebrated = Math.min(celebrated, n);
  const key = keyOf(work);
  const first = !best[key] || n < best[key].n;
  if (first) best[key] = { n, form: pack(solid) };
  write(`${SLUG}:best`, best);
  aim = null;
  showing = 'mine';
  $('rGrade').textContent = g === 4 ? `${n}個。AIより軽い！` : g === 3 ? `${n}個。AIと同じ軽さ` : `${n}個。${GRADES[g]}`;
  let text = g === 4 ? `AIの${work.best}個を${work.best - n}個ぬきました。\nこの形は、AIには見つけられませんでした。` : g === 3 ? 'AIが見つけた、いちばん軽い形とならびました。' : `AIは${work.best}個。あと${n - work.best}個、けずれます。`;
  if (work.daily) text += `\n${keepDay(work.daily)}`;
  $('rText').textContent = text;
  $('rAi').hidden = false;
  $('rMore').hidden = false;
  $('rMore').textContent = 'もっとけずる';
  $('rNext').textContent = work.daily ? '作品をえらぶ' : work.no < STAGES.length - 1 ? 'つぎの作品' : '一覧へもどる';
  $('rAi').textContent = 'AIの形を見る';
  record();
  let image;
  try {
    image = photo();
  } catch {
    /* 絵がなくても、文は送れる */
  }
  try {
    const head = work.daily ? `今日の1つ（${Number(work.daily.slice(5, 7))}/${Number(work.daily.slice(8))}）` : '';
    parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: `前は${nameOf(work.front)}、横は${nameOf(work.side)}\n${head}${n}個まで軽くした（AIは${work.best}個）` }, location.origin);
  } catch {
    /* 枠の外でもそのまま遊べる */
  }
  play(g >= 3 ? 'great' : 'done');
  go('result');
}
function keepDay(day) {
  const key = `arcade:daily:${SLUG}`;
  const old = read(key, []);
  const days = [...new Set([...(Array.isArray(old) ? old : []), day])].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().slice(-400);
  write(key, days);
  const back = (d, k) => new Date(Date.parse(`${d}T00:00:00Z`) - k * 86400e3).toISOString().slice(0, 10);
  const set = new Set(days);
  let d = day;
  let n = 0;
  while (set.has(d)) {
    n++;
    d = set.has(back(d, 1)) ? back(d, 1) : back(d, 2);
  }
  return n >= 2 ? `${n}日続けています` : '今日が1日目。あしたも来ると2日続きます';
}
function record() {
  const all = [...STAGES, ...DAILY];
  const seen = new Set();
  let made = 0;
  let same = 0;
  for (const s of all) {
    const k = keyOf(s);
    if (seen.has(k) || !best[k]) continue;
    seen.add(k);
    const g = grade(best[k].n, s.best);
    if (g) made++;
    if (g >= 3) same++;
  }
  write(`arcade:record:${SLUG}`, { label: [beaten.has('bucho') ? '部長に勝った' : beaten.size ? `ぬきっこ ${beaten.size}人に勝った` : '', made ? `${made}作できた` : '', same ? `AIなみ ${same}作` : ''].filter(Boolean).join('・') || 'ぬきっこで遊んだ', updatedAt: Date.now() });
}

/* ---------- 台を回す ---------- */
const QUARTER = Math.PI / 2;
function turnBy(k) {
  yawTo = (Math.round(yawTo / QUARTER) + k) * QUARTER;
  if (calm.matches) {
    view.yaw = yawTo;
    moji.settled(yawTo);
  }
  if (!duelling()) aim = null;
  dirty = true;
  play('turn');
}

let press = null;
const local = (e) => {
  const r = canvas.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
function aimAt(face) {
  if (duelling()) return;
  aim = face ? { cell: face.i, face, glue: tool === 'glue' ? glueSpot(face) : undefined } : null;
  canvas.classList.toggle('aim', !!face);
  dirty = true;
}
canvas.addEventListener('pointerdown', (e) => {
  if (screen === 'list' || screen === 'who' || screen === 'kaku' || (screen === 'ate' && !drawn.free) || press) return;
  wake();
  const [x, y] = local(e);
  const at = screen === 'play' || screen === 'match' ? view.pick(x, y) : null;
  press = { id: e.pointerId, x, y, yaw: view.yaw, pitch: view.pitch, face: at, moved: false };
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    /* 作りものの操作では捕まえられない */
  }
  aimAt(at);
  if (at && tool === 'chip' && screen === 'play')
    press.hold = setTimeout(() => {
      if (!press || press.moved) return;
      press.held = true;
      aimAt(null);
      startDrill(at);
    }, 330);
});
canvas.addEventListener('pointermove', (e) => {
  const [x, y] = local(e);
  if (!press) {
    if (screen === 'play' && e.pointerType === 'mouse') aimAt(view.pick(x, y));
    return;
  }
  if (e.pointerId !== press.id || press.held) return;
  const dx = x - press.x;
  const dy = y - press.y;
  if (!press.moved && Math.hypot(dx, dy) > 9) {
    press.moved = true;
    clearTimeout(press.hold);
    aimAt(null);
  }
  if (press.moved) {
    view.yaw = press.yaw + (dx / Math.min(420, view.w)) * Math.PI;
    yawTo = view.yaw;
    view.pitch = Math.max(0.16, Math.min(1.05, press.pitch + dy / 260));
    dirty = true;
  }
});
function release(e, cancelled) {
  if (!press || e.pointerId !== press.id) return;
  const p = press;
  press = null;
  clearTimeout(p.hold);
  stopDrill();
  if (p.moved) {
    yawTo = screen === 'moji' ? moji.snap(view.yaw) : Math.round(view.yaw / QUARTER) * QUARTER;
    if (yawTo === view.yaw) moji.settled(yawTo);
  }
  else if (p.face && !cancelled && screen === 'match') match.choose(p.face);
  else if (p.face && !p.held && !cancelled && screen === 'play') {
    if (tool === 'glue') glue(p.face);
    else if (solid[p.face.i]) cut(p.face.i);
  }
  if (!duelling()) {
    if (e.pointerType !== 'mouse') aimAt(null);
    else aim = null;
  }
  dirty = true;
}
canvas.addEventListener('pointerup', (e) => release(e, false));
canvas.addEventListener('pointercancel', (e) => release(e, true));
canvas.addEventListener('pointerleave', () => !press && aimAt(null));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- キーボード ---------- */
function keyPick(dx, dy) {
  moveAim(dx, dy, (f) => f.i !== match.aim?.cell && match.choose(f));
}
function moveAim(dx, dy, put = aimAt) {
  // One face for each cube that can be seen: the one drawn last.
  const faces = new Map();
  for (const f of view.faces) {
    const [x, y] = view.middle(f);
    if (view.pick(x, y)?.i === f.i) faces.set(f.i, f);
  }
  if (!faces.size) return;
  if (!aim || !faces.has(aim.cell)) {
    put([...faces.values()].at(-1));
    return;
  }
  const [ax, ay] = view.middle(faces.get(aim.cell));
  let next = null;
  let score = Infinity;
  for (const f of faces.values()) {
    const [x, y] = view.middle(f);
    const along = (x - ax) * dx + (y - ay) * dy;
    const off = Math.abs((x - ax) * dy) + Math.abs((y - ay) * dx);
    if (f.i !== aim.cell && along > 2 && along + off * 2.2 < score) {
      score = along + off * 2.2;
      next = f;
    }
  }
  if (next) put(next);
}
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
  if (!$('sheet').hidden) {
    if (e.key === 'Escape') help(false);
    return;
  }
  if (['list', 'who', 'kaku', 'ate'].includes(screen)) return;
  const k = e.key.toLowerCase();
  if (screen === 'match' && (ARROWS[e.key] || (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON'))) {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    if (e.key === ' ') match.take();
    else keyPick(...ARROWS[e.key]);
  } else if (ARROWS[e.key] && screen === 'play') {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    moveAim(...ARROWS[e.key]);
  } else if (e.key === ' ' && screen === 'play' && (document.activeElement === canvas || document.activeElement === document.body)) {
    e.preventDefault();
    if (!aim) moveAim(0, 0);
    else if (tool === 'glue') glue(aim.face);
    else {
      const i = aim.cell;
      cut(i);
      aim = null;
      drawNow();
      const near = view.faces.filter((f) => solid[f.i]).sort((a, b) => Math.abs(a.i - i) - Math.abs(b.i - i))[0];
      if (near && screen === 'play') aimAt(near);
    }
  } else if (k === 'q') turnBy(-1);
  else if (k === 'e') turnBy(1);
  else if (screen === 'moji' && /^arrow(left|right)$/.test(k)) turnBy(k === 'arrowleft' ? -1 : 1);
  else if ((screen === 'match' || screen === 'moji') && k === 'm') $('sound').click();
  else if (screen === 'match' && k === 'l') match.lamp();
  else if (screen === 'match' && k === 'u') match.peel();
  else if (screen !== 'play') return;
  else if (k === 'z') undo();
  else if (k === 'g') pickTool(tool === 'chip' ? 'glue' : 'chip');
  else if (k === 'm') $('sound').click();
  else if (k === 'f') finish();
});

/* ---------- ボタン ---------- */
function pickTool(t) {
  tool = t;
  $('toolChip').setAttribute('aria-pressed', String(t === 'chip'));
  $('toolGlue').setAttribute('aria-pressed', String(t === 'glue'));
  if (screen === 'play') say(t === 'glue' ? '木の面を押すと、そこに1個つきます' : '押すと1個、長く押すと奥までけずれます');
  aimAt(null);
}
function help(on) {
  window.FirstHand?.hide();
  $('sheet').hidden = !on;
  if (on) $('hClose').focus();
  else $(screen === 'title' ? 'goHelp' : 'help').focus();
}
$('goDaily').addEventListener('click', () => start(todays()));
$('goList').addEventListener('click', list);
$('go').addEventListener('click', () => duel(nextFoe()));
$('goMoji').addEventListener('click', () => {
  wake();
  moji.open();
});
$('goMinna').addEventListener('click', () => {
  wake();
  match.stop();
  drawn.party();
});
$('mjL').addEventListener('click', () => turnBy(-1));
$('mjR').addEventListener('click', () => turnBy(1));
$('goTwo').addEventListener('click', () => duel(null));
$('goWho').addEventListener('click', people);
$('goHelp').addEventListener('click', () => help(true));
$('pull').addEventListener('click', () => match.take());
$('lamp').addEventListener('click', () => match.lamp());
$('peel').addEventListener('click', () => match.peel());
$('yield').addEventListener('click', () => match.after());
$('spinL').addEventListener('click', () => turnBy(-1));
$('spinR').addEventListener('click', () => turnBy(1));
for (const b of document.querySelectorAll('[data-home]')) b.addEventListener('click', () => {
  if (screen === 'moji' && drawn.back()) return moji.leave();
  if (drawn.mayLeave()) title();
});
$('turnL').addEventListener('click', () => turnBy(-1));
$('turnR').addEventListener('click', () => turnBy(1));
$('toolChip').addEventListener('click', () => pickTool('chip'));
$('toolGlue').addEventListener('click', () => pickTool('glue'));
$('undo').addEventListener('click', undo);
$('reset').addEventListener('click', () => {
  change(new Uint8Array(block.hull), 0);
  update();
  play('undo');
  say('はじめの形にしました。「もどす」で取り消せます');
});
$('done').addEventListener('click', () => {
  if ($('done').getAttribute('aria-disabled') === 'false') return finish();
  if (open) return say(`${holeSides(open)}の影に穴があいています。「もどす」か「のりで足す」でふさぎましょう`, true);
  say(`${limitFor(1, work.best)}個まで減らすと「できた」になります。影の形はそのままで`);
});
$('help').addEventListener('click', () => help(true));
$('hClose').addEventListener('click', () => help(false));
$('sheet').addEventListener('click', (e) => e.target === $('sheet') && help(false));
$('rMore').addEventListener('click', () => {
  if (duelling()) {
    if (!match.turned) return duel(match.foe);
    solid = match.turned.solid;
    open = null;
    match.glow = new Set(match.turned.good);
    $('rText').textContent = `${match.turned.ago}つ前のあなたの番。\n黄色の木をぬくと、そのあとまちがえなければ、${match.foe.name}の番でぬける木がなくなります。`;
    $('rMore').hidden = true;
    lookAt(match.turned.good[0]);
    return;
  }
  yawTo = Math.round(yawTo / QUARTER) * QUARTER;
  solid = unpack(best[keyOf(work)].form, block.size);
  if (showing === 'mine' && lastMine) solid = lastMine;
  lastMine = null;
  go('play');
  update();
  say('つづきから始めます');
});
let lastMine = null;
$('rAi').addEventListener('click', () => {
  if (duelling()) return people();
  if (showing === 'mine') {
    lastMine = solid;
    solid = unpack(work.form, block.size);
    showing = 'ai';
  } else {
    solid = lastMine;
    showing = 'mine';
  }
  $('rAi').textContent = showing === 'ai' ? '自分の形を見る' : 'AIの形を見る';
  play('turn');
  dirty = true;
});
$('rNext').addEventListener('click', () => {
  if (duelling()) return duel(match.two ? null : match.won ? nextFoe() : match.foe);
  lastMine = null;
  if (work.daily || work.no >= STAGES.length - 1) list();
  else start({ ...STAGES[work.no + 1], no: work.no + 1 });
});
const showSound = (on) => $('sound').setAttribute('aria-pressed', String(on));
showSound(setSound(read(`${SLUG}:sound`, true) !== false));
$('sound').addEventListener('click', () => {
  const on = $('sound').getAttribute('aria-pressed') !== 'true';
  showSound(setSound(on));
  write(`${SLUG}:sound`, on);
  if (on) play('chip');
});

/* ---------- 動かす ---------- */
function drawNow() {
  view.draw({ solid, holes: open ?? (duelling() ? match.risk : null), aim, time, still: calm.matches, sides: !['title', 'moji', 'ate'].includes(screen), threads: screen === 'moji' || screen === 'ate', names: nameOf, ...(duelling() ? { rows: !match.over, fall: match.fall, backed: match.backed, mates: match.mates, gone: match.gone, glow: match.glow, dark: match.dark } : null) });
}
let last = 0;
let hold = 1.8;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  time = t;
  if (screen === 'list' || screen === 'who' || screen === 'kaku' || !block) return;
  if (screen === 'ate' && drawn.tick(dt)) {
    yawTo = view.yaw;
    dirty = true;
  }
  const showOff = (screen === 'title' || (screen === 'result' && !duelling())) && !press && !calm.matches;
  if (showOff) {
    // Stands square for a moment at every quarter turn, so the pictures can be read.
    if (hold > 0) hold -= dt;
    else {
      const to = (Math.floor(view.yaw / QUARTER + 1e-3) + 1) * QUARTER;
      const part = 1 - (to - view.yaw) / QUARTER;
      view.yaw = Math.min(to, view.yaw + dt * (0.25 + 1.9 * Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, part)))));
      if (view.yaw >= to - 1e-3) {
        view.yaw = to;
        hold = 1.5;
      }
      yawTo = view.yaw;
    }
    dirty = true;
  } else if (!press?.moved && Math.abs(yawTo - view.yaw) > 1e-3) {
    view.yaw += (yawTo - view.yaw) * Math.min(1, dt * 11);
    if (Math.abs(yawTo - view.yaw) < 0.004) {
      view.yaw = yawTo;
      moji.settled(yawTo);
    }
    dirty = true;
  }
  if (view.step(dt)) dirty = true;
  if (open && !calm.matches) dirty = true;
  if (!dirty) return;
  dirty = false;
  drawNow();
}
new ResizeObserver(fit).observe(canvas);

canvas.tabIndex = 0;
title();
const sent = moji.from();
if (sent) moji.receive(sent);
document.fonts?.load('20px kage', '前ねこ').then(() => (dirty = true), () => {});
requestAnimationFrame(frame);
