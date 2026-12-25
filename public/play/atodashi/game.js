import { LIMIT, LIVES, NAMES, NEED, PEOPLE, next, open, over, press, rush, seen, step } from './logic.js';
import { INK, LOOKS, MINE, PAPER, PINK, SUN, dial, face, hand, sleeve } from './draw.js';
import { hush, sfx, sound } from './sound.js';
import { RANK, SAID } from './words.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'atodashi';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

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
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(`${SLUG}:shoubu`) ?? {};
  return { men: Object.fromEntries(PEOPLE.map((p) => [p.id, { won: d.men?.[p.id]?.won === true, tries: num(d.men?.[p.id]?.tries) }])), rush: num(d.rush), knows: d.knows === true };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const beaten = () => PEOPLE.filter((p) => save.men[p.id].won).length;
// 2回負けたら、つぎの人へ行ってよい
const isOpen = (i) => i === 0 || save.men[PEOPLE[i].id].won || save.men[PEOPLE[i - 1].id].won || save.men[PEOPLE[i - 1].id].tries >= 2;
function keep() {
  write(`${SLUG}:shoubu`, save);
  const n = beaten();
  if (n || save.rush) write(`arcade:record:${SLUG}`, { label: save.rush ? `かちぬき ${save.rush}人` : `${PEOPLE.length}人中 ${n}人に勝った`, updatedAt: Date.now() });
}

/* ---- いまの勝負 ---- */
let mode = { i: 0 }; // { i } か { rush: 種 }
let g = null;
let run = null; // かちぬき: { n, won, lost }
let zero = 0; // 「ぽん」の時刻（ms）
let beats = 0;
let after = 0; // 決まってからの ms の時刻
let marks = [];
let stop = false; // はじめの1回だけ、ぽんで時計が止まる
let ended = false;
let G = null;
let dpr = 1;
let seed = 1;

const T = (ms = performance.now()) => (ms - zero) / 1000;
function begin(m) {
  mode = m;
  seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  marks = [];
  ended = false;
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('hands').hidden = false;
  if (m.rush) {
    run = { n: 0, won: 0, lost: 0 };
    g = null;
    meet();
  } else {
    run = null;
    g = open(PEOPLE[m.i], seed);
    $('where').textContent = `${g.who.prize}を かけて`;
    ready(700);
  }
  layout();
}
/** かちぬき: つぎの相手。 */
function meet() {
  const q = rush(seed, run.n);
  g = open(q.who, q.seed, q.speed, g?.mine);
  $('where').textContent = `かちぬき ${run.n + 1}人め`;
  ready(650);
}
function ready(wait = 0) {
  const th = g.th;
  zero = performance.now() + wait - th.t0 * 1000 + (th.says === undefined ? 0 : 700);
  beats = 0;
  after = 0;
  stop = !save.knows && !g.who.sees && !run && g.who.id === 'yuu';
  lamps();
  const text = g.who.says ? `じいちゃん「${NAMES[th.says]}を出すぞ」` : g.who.liar ? `うそつき町長「${NAMES[th.says]}を出します」` : g.who.note;
  $('say').textContent = text;
  FirstHand.hide();
  $('live').textContent = text;
}
function lamps() {
  $('hands').querySelectorAll('button').forEach((b) => b.classList.toggle('on', g?.th.pick === Number(b.dataset.h)));
}
function put(h, ms) {
  if (!g || ended || g.th.done || !$('sheet').hidden) return;
  sfx.wake();
  if (stop) {
    if (!frozen) {
      $('say').textContent = 'まだ。「ぽん」で押す';
      return;
    }
    if (h !== over(g.th.hands[0])) return;
    // 止めてあった時計を、ぽんの直後からまた動かす
    zero = performance.now() - 60;
    frozen = false;
    stop = false;
    save.knows = true;
    keep();
    FirstHand.hide();
    ms = performance.now();
  }
  const r = press(g, h, T(ms));
  if (r === 'ok') {
    sfx.out();
    lamps();
  }
}
let frozen = false;

/** 決まったとき（はやい、あとだし、勝ち負け、あいこ）。 */
function settle(d) {
  after = performance.now();
  if (d.late !== undefined) marks.push({ t: d.late, bad: d.kind === 'late' });
  const good = d.kind === 'hand' && d.won;
  if (d.kind === 'draw') sfx.draw();
  else if (d.kind === 'late' || d.kind === 'early' || d.kind === 'none') sfx.bad();
  else (good ? sfx.win : sfx.lose)();
  if (run && d.kind !== 'draw' && !(d.kind === 'early' && !d.lost)) {
    if (good) run.won++;
    else run.lost++;
  }
  // どれだけおくれたかは、上の1行に
  $('say').textContent = verdict(d)[1];
  $('live').textContent = `${verdict(d)[0]}。${verdict(d)[1]}`;
}
function verdict(d) {
  const lose = g.who.lose;
  const s = d.late === undefined ? '' : d.late > 0.004 ? `${d.late.toFixed(2)}秒 おくれ` : d.late < -0.004 ? `${(-d.late).toFixed(2)}秒 早い` : 'ぴったり';
  if (d.kind === 'early') return ['はやい！', d.lost ? '2回めは、負け' : 'ぽんまで待つ。やりなおし'];
  if (d.kind === 'none') return ['出しそこね', 'ぽんで、出す'];
  if (d.kind === 'late') return ['あとだし！', `${s}。ばれた`];
  if (d.kind === 'draw') return ['あいこ', s];
  const word = lose ? (d.won ? '負けた！' : '勝っちゃった') : d.won ? '勝ち！' : '負け';
  return [word, d.late > 0.05 && d.won ? `${s}。ばれてない` : s];
}
function onward() {
  const d = g.th.done;
  if (run) {
    if (run.lost >= LIVES) return finish();
    if (d.kind === 'draw') return next(g, true), ready();
    if (d.kind === 'early' && !d.lost) return next(g), ready(150);
    run.n++;
    return meet();
  }
  if (g.over) return finish();
  next(g, d.kind === 'draw');
  ready(d.kind === 'draw' ? 0 : 150);
}

/* ---- おわり ---- */
function finish() {
  ended = true;
  FirstHand.hide();
  $('hands').hidden = true;
  $('say').textContent = '';
  const fair = marks.filter((m) => !m.bad);
  const slow = fair.length ? Math.max(...fair.map((m) => m.t)) : 0;
  const near = !fair.length ? '1回も、出せなかった' : slow > 0.004 ? `ばれなかった中で、いちばんおそい手 ${slow.toFixed(2)}秒` : '1回も、おくれなかった';
  let title;
  let line;
  let ok = true;
  if (run) {
    const best = run.won > save.rush;
    save.rush = Math.max(save.rush, run.won);
    title = `${run.won}人に勝った`;
    line = `${RANK.filter(([n]) => run.won >= n).at(-1)[1]}。${best ? '\nいままでで、いちばん。' : save.rush ? `\nさいこうは ${save.rush}人。` : ''}`;
    $('on').textContent = 'もう一度';
    $('again').textContent = 'もどる';
  } else {
    ok = g.me >= NEED;
    const d = save.men[g.who.id];
    d.tries++;
    d.won ||= ok;
    const p = g.who.prize;
    title = g.who.lose ? (ok ? '町内会長を、のがれた' : '町内会長に、なった') : ok ? `${p}、もらった` : `${p}、とられた`;
    line = SAID[g.who.id][ok ? 'win' : 'lose'];
    const n = PEOPLE[mode.i + 1];
    $('on').textContent = !ok ? 'もう一度' : n ? `つぎは ${n.name}` : 'かちぬきへ';
    $('again').textContent = ok ? 'もう一度' : '相手をえらぶ';
  }
  keep();
  $('endTitle').textContent = title;
  $('endLine').textContent = line;
  $('endNote').textContent = `${run ? '' : `${g.me}対${g.you}・`}${near}`;
  $('on').disabled = $('again').disabled = true;
  setTimeout(() => ($('on').disabled = $('again').disabled = false), 450);
  $('end').hidden = false;
  layout();
  $('live').textContent = `${title}。${line}`;
  if (ok) sfx.done();
  report(title, near, slow);
}
function report(title, near, slow) {
  try {
    const text = `あとだしは、0.2秒まで\n${run ? `かちぬきで ${title}` : `${g.who.name}と ${g.me}対${g.you}。${title}`}\n${near}`;
    let image;
    try {
      const cc = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
      const p = cc.getContext('2d');
      p.fillStyle = PINK;
      p.fillRect(0, 0, 1280, 800);
      dial(p, 420, 430, 310, { t: Math.max(0, slow), marks });
      hand(p, 420, 640, 210, 0.3, { from: 1, to: 1, k: 1 }, MINE, 2);
      p.fillStyle = INK;
      p.font = "400 62px 'Janken', sans-serif";
      p.fillText('いちばんおそい手', 760, 200, 480);
      p.font = "400 190px 'Janken', sans-serif";
      p.fillText(Math.max(0, slow).toFixed(2), 750, 390, 480);
      p.font = "400 76px 'Janken', sans-serif";
      p.fillText('秒', 1130, 480);
      p.font = "400 54px 'Janken', sans-serif";
      p.fillText(run ? title : `${g.who.name}と`, 760, 600, 480);
      if (!run) p.fillText(`${g.me}対${g.you}`, 760, 680, 480);
      image = cc.toDataURL('image/jpeg', 0.86);
    } catch {
      /* 絵がなくても、字は送る */
    }
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
$('on').onclick = () => {
  if (run) begin({ rush: true });
  else if (g.me < NEED) begin(mode);
  else begin(PEOPLE[mode.i + 1] ? { i: mode.i + 1 } : { rush: true });
};
$('again').onclick = () => (run ? title() : g.me >= NEED ? begin(mode) : men());

/* ---- 絵 ---- */
function layout() {
  if (app.dataset.screen !== 'play') return;
  dpr = Math.min(2.5, devicePixelRatio || 1);
  const W = innerWidth;
  const H = innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const bh = clamp(H * 0.17, 84, 170);
  document.documentElement.style.setProperty('--bh', `${bh}px`);
  const top = 78;
  const low = ended ? $('end').offsetHeight : bh + 24;
  const room = H - top - low;
  // 上から: 顔（頭2つぶんの半径）、台
  const R = Math.min(W * 0.42, room * 0.315, 320);
  const s = R * 0.35;
  const cy = top + room - R * (ended ? 1.06 : 1.22) - Math.max(0, (room - R * 3.17) * 0.4);
  G = { W, H, R, s, cx: W / 2, cy, fy: cy - R * 1.18 - s * 0.85 };
  for (const b of $('hands').querySelectorAll('button')) {
    const k = b.firstElementChild;
    const w = b.clientWidth;
    const h = b.clientHeight;
    if (!w) continue;
    k.width = w * dpr;
    k.height = h * dpr;
    const p = k.getContext('2d');
    p.scale(dpr, dpr);
    const n = Number(b.dataset.h);
    const z = Math.min(w * 0.42, h * 0.44);
    hand(p, w * 0.58, h * (n ? 0.72 : 0.62), z, 0.12, { from: n, to: n, k: 1 }, MINE, 2);
  }
}
addEventListener('resize', layout);
function word(text, x, y, size, col, edge = PAPER, max = G.W - 24) {
  c.font = `400 ${size}px 'Janken', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  const w = Math.min(max, c.measureText(text).width);
  const at = clamp(x, w / 2 + 10, G.W - w / 2 - 10);
  if (edge) {
    c.lineWidth = size * 0.26;
    c.strokeStyle = edge;
    c.strokeText(text, at, y, max);
  }
  c.fillStyle = col;
  c.fillText(text, at, y, max);
}
/** こぶしの上げ下げ。拍のときに、いちばん下。 */
function lift(t, th) {
  if (t >= 0) return 0;
  const n = th.draw ? 1 : 2;
  if (t < -th.beat * n) return 0;
  const f = (((t / th.beat) % 1) + 1) % 1;
  return Math.sin(f * Math.PI);
}
const CALL = [['じゃん', 'けん', 'ぽん'], ['あいこで', 'しょ']];
function scene(t) {
  const { W, H, R, s, cx, cy, fy } = G;
  const th = g.th;
  const d = th.done;
  const who = g.who;
  const L = LOOKS[who.id];
  c.fillStyle = L.ground;
  c.fillRect(0, 0, W, H);
  // 顔
  const good = d?.kind === 'hand' && d.won;
  const mood = d ? (d.kind === 'draw' || (d.kind === 'early' && !d.lost) ? '' : good !== !!who.lose ? 'lose' : 'win') : who.sees && t > -th.beat * 2 ? 'see' : t > -0.35 && t < 0.3 ? 'go' : '';
  const nod = calm ? 0 : lift(t, th) * s * 0.12;
  const faces = who.two ? [-1, 1] : [0];
  const fs = s * (who.two ? 0.76 : 1) * (who.id === 'yuu' ? 0.9 : 1);
  for (const f of faces) face(c, who.id, cx + (who.two ? f * R * 0.36 : R * 0.14), fy - nod + (who.id === 'yuu' || who.two ? s * 0.2 : 0), fs, mood, t, f > 0 ? 1 : 0);
  // 台
  const told = who.slow && !d;
  dial(c, cx, cy, R, { t: ended || told ? null : d ? d.late ?? null : t, marks: ended ? marks.slice(-12) : d ? marks.slice(-1) : [], hide: told });
  if (told) word('？', cx + R * 0.45, cy - R * 0.3, R * 0.5, INK, null);
  // 手: 相手は上から、自分は下から
  const up = calm ? lift(t, th) * 0.5 : lift(t, th);
  const z = R * 0.5;
  const n = who.two ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const x = who.two ? cx + (i ? 1 : -1) * R * 0.52 : cx - R * 0.33;
    const tilt = Math.PI + (who.two ? (i ? 0.12 : -0.12) : -0.1);
    const y = cy - R * (who.two ? 0.55 : 0.34) - up * R * 0.42;
    const zz = z * L.size;
    const sx = who.two ? cx + (i ? 1 : -1) * R * 0.78 : cx - R * 0.42;
    sleeve(c, sx, Math.min(fy + s * 1.75, y - zz * 0.7), x - Math.sin(tilt) * -0.75 * zz, y - 0.75 * zz, zz * 0.8, L.sleeve);
    hand(c, x, y, zz, tilt, d?.kind === 'early' ? { from: 0, to: 0, k: 1 } : { ...seen(th, t, i), set: th.keys.length > 0 && t >= th.keys.at(-1).t + th.open * 0.5 }, { ...L, flip: i === 1 }, 0.9);
  }
  const mk = th.pick === null ? { from: 0, to: 0, k: 1 } : { from: 0, to: th.pick, k: clamp((t - th.at) / 0.06) };
  const jig = th.pick === null ? up : 0;
  hand(c, who.two ? cx : cx + R * 0.34, cy + R * (who.two ? 0.62 : 0.44) + jig * R * 0.34, z, who.two ? 0 : 0.1, mk, { ...MINE, flip: true }, 5);
  // 掛け声
  const calls = CALL[th.draw ? 1 : 0];
  const k = Math.floor(t / th.beat) + calls.length;
  if (!d && k >= 1 && t < 0.7) {
    const at = Math.min(calls.length, k) - 1;
    const since = t - (at - calls.length + 1) * th.beat;
    const big = at === calls.length - 1;
    const pop = calm ? 1 : 1 + Math.max(0, 0.12 - since) * 2.5;
    word(calls[at], cx - R * 0.5, cy + R * 0.62, R * (big ? 0.4 : 0.3) * pop, INK, big ? SUN : PAPER);
  }
  if (!ended) pips();
  if (d && !ended) {
    const [a] = verdict(d);
    const bad = !good && d.kind !== 'draw';
    word(a, cx, cy + R * 1.18, R * 0.36, bad ? PAPER : INK, bad ? INK : SUN);
  }
}
/** 取った数: 相手は顔の横、自分は手の横。かちぬきでは、あと何回負けられるか。 */
function pips() {
  const { R, cx, cy, fy, s } = G;
  const r = R * 0.075;
  const row = (x, y, n, on, off, all) => {
    for (let i = 0; i < all; i++) {
      c.beginPath();
      c.arc(x, y + i * r * 2.7, r, 0, 7);
      c.fillStyle = i < n ? on : off;
      c.fill();
      c.lineWidth = r * 0.42;
      c.strokeStyle = INK;
      c.stroke();
    }
  };
  const x = Math.min(R * 1.14, G.W / 2 - r * 1.8);
  if (run) row(cx + x, cy + R * 0.72, LIVES - run.lost, PINK, 'rgba(255,255,255,.35)', LIVES);
  else {
    row(cx + x, cy + R * 0.72, g.me, SUN, 'rgba(255,255,255,.35)', NEED);
    row(cx - x, fy + s * 0.1, g.you, INK, 'rgba(255,255,255,.35)', NEED);
  }
}

function frame() {
  requestAnimationFrame(frame);
  if (app.dataset.screen !== 'play' || !g || !G || document.hidden || !$('sheet').hidden) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (ended) {
    scene(9);
    return;
  }
  const th = g.th;
  let t = T();
  if (stop && t >= 0) {
    if (!frozen) {
      frozen = true;
      sfx.pon();
      beats = 3;
      const h = over(th.hands[0]);
      const box = $('hands').querySelector(`[data-h="${h}"]`);
      FirstHand.show({ at: () => (frozen ? box : null), text: '「ぽん」で押す' });
      $('say').textContent = `相手は ${NAMES[th.hands[0]]}。${NAMES[h]}で勝てる`;
    }
    t = 0;
    zero = performance.now();
  }
  const n = th.draw ? 2 : 3;
  const k = clamp(Math.floor(t / th.beat) + n, 0, n);
  while (beats < k && !th.done) {
    beats++;
    (beats === n ? sfx.pon : sfx.beat)();
  }
  const was = th.done;
  if (!was && !frozen) step(g, t);
  if (th.done && !after) settle(th.done);
  scene(t);
  if (after && performance.now() - after > (th.done.kind === 'draw' ? 850 : th.done.kind === 'hand' && th.done.won ? 1150 : 1600)) onward();
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && g && !ended && !g.th.done && app.dataset.screen === 'play') {
    frozen = false;
    g.th.pick = null;
    ready(500);
  }
});

/* ---- 押す ---- */
$('hands').querySelectorAll('button').forEach((b) => {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const now = performance.now();
    put(Number(b.dataset.h), now - e.timeStamp > 0 && now - e.timeStamp < 120 ? e.timeStamp : now);
  });
  b.addEventListener('click', (e) => e.detail === 0 && put(Number(b.dataset.h), performance.now()));
});
const KEYS = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 1, ArrowRight: 2, 1: 0, 2: 1, 3: 2 };
addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || ended || !(e.key in KEYS)) return;
  e.preventDefault();
  if (!e.repeat) put(KEYS[e.key], performance.now());
});

/* ---- 重ねて出す紙 ---- */
function card(html, wire) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  wire?.();
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function men() {
  card(
    `<h2 id="cardTitle">相手をえらぶ</h2><div class="men">${PEOPLE.map((p, i) => {
      const d = save.men[p.id];
      return `<button class="man${d.won ? ' done' : ''}" data-i="${i}"${isOpen(i) ? '' : ' disabled'}><b>${p.name}</b><span>${isOpen(i) ? p.prize : '前の人のあとで'}</span></button>`;
    }).join('')}</div><button class="btn" data-close>とじる</button>`,
    () => $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin({ i: Number(b.dataset.i) }))),
  );
}
$('goList').onclick = men;
$('goHelp').onclick = () =>
  card(`<h2 id="cardTitle">遊び方</h2><ul><li>相手の手は、「ぽん」の少し前にひらきはじめる。見て、勝つ手を押す。</li><li>「ぽん」から0.2秒までは、おくれてもばれない。時計の黄色い所が、その0.2秒。</li><li>0.2秒より前なら、押し直して、手を変えてもいい。</li><li>早すぎると、やりなおし。2回めは負け。</li><li>先に3回勝てば、勝ち。</li><li class="keys">キーボードは、← グー、↓ チョキ、→ パー。</li></ul><button class="btn" data-close>とじる</button>`);
const upNext = () => {
  const i = PEOPLE.findIndex((p) => !save.men[p.id].won);
  return i < 0 ? null : isOpen(i) ? i : 0;
};
$('go').onclick = () => {
  sfx.wake();
  const i = upNext();
  begin(i === null ? { rush: true } : { i });
};
$('goRush').onclick = () => (sfx.wake(), begin({ rush: true }));
function title() {
  app.dataset.screen = 'title';
  g = null;
  frozen = false;
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const i = upNext();
  $('goNote').textContent = i === null ? 'かちぬき' : i ? `${PEOPLE[i].name}と` : '';
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  lamp();
}
function lamp() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
lamp();
title();
document.fonts?.load("400 40px 'Janken'", 'じゃんけん').catch(() => {});
requestAnimationFrame(frame);
