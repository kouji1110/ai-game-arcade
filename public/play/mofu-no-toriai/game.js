import { ROWS, PULLS, HOURS, ROLL, PARTS, RIVALS, rng, catRoute, newNight, catNight, isOver, hourOf, turnOf, tryMove, play, moves, choose, pointsOf, because } from './logic.js';
import { LOOKS, TOP, RH, FONT, drawBed, drawBells, face } from './draw.js';

const SLUG = 'mofu-no-toriai';
const $ = (id) => document.getElementById(id);
const app = $('app');
const bed = $('bed');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const HOUR_NAMES = ['夜11時', '0時', '1時', '2時', '3時', '4時', '朝5時'];

// ---------- what is remembered ----------
const write = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private window: play on */
  }
};
let save = { won: {}, sound: true, seen: false };
try {
  const raw = JSON.parse(localStorage.getItem(`${SLUG}:save`) || 'null');
  if (raw && typeof raw === 'object') {
    save.sound = raw.sound !== false;
    save.seen = raw.seen === true;
    for (const r of RIVALS) if (Number.isInteger(raw.won?.[r.id]) && raw.won[r.id] > 0) save.won[r.id] = raw.won[r.id];
  }
} catch {
  /* start fresh */
}

// ---------- sound ----------
let ac = null;
function wake() {
  if (!save.sound) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch {
    ac = null;
  }
}
function tone(f, at, len, vol, type = 'sine', to = f) {
  if (!save.sound || !ac) return;
  try {
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const v = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    v.gain.setValueAtTime(vol, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  } catch {
    /* no sound here */
  }
}
function rustle(len = 0.28, vol = 0.3, f = 900) {
  if (!save.sound || !ac) return;
  try {
    const n = Math.floor(ac.sampleRate * len);
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n) ** 2;
    const s = ac.createBufferSource();
    const b = ac.createBiquadFilter();
    const v = ac.createGain();
    s.buffer = buf;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = 0.6;
    v.gain.value = vol;
    s.connect(b).connect(v).connect(ac.destination);
    s.start();
  } catch {
    /* no sound here */
  }
}
const gong = () => {
  tone(196, 0, 1.6, 0.2);
  tone(392.6, 0, 1.1, 0.07);
  tone(587, 0, 0.7, 0.03);
};
const snore = () => {
  tone(70, 0, 0.7, 0.16, 'sawtooth', 58);
  tone(95, 0.8, 0.5, 0.05, 'triangle', 160);
};
const sneeze = () => {
  tone(420, 0, 0.22, 0.09, 'triangle', 760);
  setTimeout(() => rustle(0.24, 0.8, 2100), 260);
  tone(300, 0.27, 0.2, 0.16, 'sawtooth', 120);
};

// ---------- state ----------
let screen = 'title';
let g = null;
let rival = null; // null when two people play
let looks = [LOOKS.me, LOOKS.souta];
let rand = Math.random;
let shown = Array(ROWS).fill(0); // the blanket on screen
let speed = Array(ROWS).fill(0);
let lag = Array(ROWS).fill(0);
let catAt = -1;
let hop = 0;
let gains = null; // 鐘が鳴っていま入った点: { n: [左, 右], t }
let aim = null; // { row, ok, ghost }
let busy = false;
let night = 0; // counts games, so that old timers stop
let moods = [0, 0];
const faces = Object.fromEntries(Object.entries(LOOKS).map(([k, v]) => [k, face(v)]));

const names = () => (rival ? ['あなた', rival.name] : ['左の人', '右の人']);
const mine = () => !busy && g && !isOver(g) && (!rival || turnOf(g) === 0);
const wait = (ms) => new Promise((r) => setTimeout(r, still ? ms * 0.7 : ms));
const say = (t) => ($('msg').innerHTML = t);
/** この形のまま時計が鳴ったら、何対何か。 */
const ifNow = (pos) => pointsOf(pos).join('対');
/** はじめての夜だけ、その番に見えているものを1つずつ言う。 */
const LESSONS = {
  0: 'さむい。<ruby>毛布<rt>もうふ</rt></ruby>を引こう。',
  2: '青い丸はあなたの点。時計が鳴ると、もらえる。',
  5: 'ねこの所は動かない。',
  8: '1回だけの大わざ。',
};
let first = false;
/** 引く人の番の、ひとこと。 */
function ask() {
  if (first && LESSONS[g.t]) {
    if (g.t === 0) teach();
    if (g.t === 8 && Array.isArray(tryMove(g, ROLL))) FirstHand.show({ at: () => (aim ? null : $('roll')), text: 'ぜんぶ いっしょに', key: 'roll' });
    return say(LESSONS[g.t]);
  }
  say(`${rival ? 'あなた' : names()[turnOf(g)]}の番。いま ${ifNow(g.pos)}。`);
}

/** はじめの1回: 手が、いちばん得な所と、ほかの2か所を順に指す。指した高さで、引ける所が変わるのが見える。 */
let demo = null;
function teach() {
  const gain = (m) => {
    const p = tryMove(g, m);
    return Array.isArray(p) ? pointsOf(p)[0] : -1;
  };
  const row = Array.from({ length: ROWS }, (_, i) => i).reduce((a, b) => (gain(b) >= gain(a) ? b : a));
  const others = [3, 0].filter((i) => i !== row && gain(i) >= 0);
  const rows = [row, ...others];
  const spot = $('spot');
  const from = performance.now();
  const at = () => {
    if (aim) return (demo = null); // 自分で押しているあいだは、手本を出さない
    const i = rows[Math.floor((performance.now() - from) / 1500) % rows.length];
    if (demo?.row !== i) demo = { row: i, ok: true, ghost: tryMove(g, i) };
    const b = bed.getBoundingClientRect();
    Object.assign(spot.style, { left: `${b.left + map.ox + 32 * map.k}px`, top: `${b.top + map.oy + (TOP + RH * i) * map.k}px`, width: `${36 * map.k}px`, height: `${RH * map.k}px` });
    return spot;
  };
  FirstHand.show({ at, text: touch ? '2回おすと引く' : 'おした所を引く', key: 'pull' });
}

function show(name) {
  screen = name;
  app.dataset.screen = name;
  resize();
}

function start(r) {
  wake();
  night++;
  rival = r;
  looks = [LOOKS.me, r ? LOOKS[r.id] : LOOKS.other];
  rand = rng((Math.random() * 1e9) | 0);
  g = newNight(catRoute(rand));
  shown = Array(ROWS).fill(0);
  speed = Array(ROWS).fill(0);
  first = !save.seen;
  if (first) g = newNight([1, 5, 3, 0, 4, 2]);
  if (r?.id === 'neko') {
    g = catNight();
    first = false;
  }
  catAt = g.cat;
  gains = demo = null;
  aim = null;
  moods = [0, 0];
  busy = false;
  app.classList.remove('morning');
  FirstHand.hide();
  const [a, b] = names();
  $('who0').querySelector('span').textContent = a;
  $('who1').querySelector('span').textContent = b;
  $('who0').querySelector('img').src = faces.me;
  $('who1').querySelector('img').src = r ? faces[r.id] : faces.other;
  [0, 1].forEach((i) => $(`who${i}`).style.setProperty('--own', looks[i].wear)); // 点の色はその人の寝まきの色
  show('play');
  panel();
  next();
}

const BELL = '<svg viewBox="0 0 24 24" role="img" aria-label="時計が鳴る"><path d="M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM9.8 18.5a2.2 2.2 0 0 0 4.4 0z" /></svg>';

function panel() {
  const score = (i) => {
    const b = $(`who${i}`).querySelector('b');
    if (b.textContent === String(g.score[i])) return;
    b.textContent = g.score[i];
    if (g.t && !still) b.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
  };
  [0, 1].forEach(score);
  $('clock').textContent = HOUR_NAMES[hourOf(g)];
  // 黄色いほうが、いま引く人。鐘が鳴るまで、あと何回か
  [0, 1].forEach((i) => $(`who${i}`).classList.toggle('now', !isOver(g) && !gains && turnOf(g) === i));
  $('order').innerHTML = `<span>あと<b>${PULLS - (g.t % PULLS)}</b>回で</span>${BELL}`;
  $('roll').disabled = !mine() || !Array.isArray(tryMove(g, ROLL));
  $('roll').querySelector('small').textContent = g.roll[rival ? 0 : turnOf(g)] ? '1回だけ' : 'もう使った';
}

async function next() {
  const id = night;
  if (isOver(g)) return finish();
  const who = turnOf(g);
  const none = !moves(g).length;
  if (none) {
    busy = true;
    panel();
    say(`${names()[who]}が引ける所がない。`);
    await wait(1100);
    if (id !== night) return;
    return apply(null, id);
  }
  if (rival && who === 1) {
    busy = true;
    panel();
    say(rival.id === 'bucho' ? '部長はねている。' : `${rival.name}の番。`);
    const m = choose(g, rival, rand);
    await wait(rival.id === 'bucho' ? 650 : 800);
    if (id !== night) return;
    if (m === null) {
      say('お父さんは、いびきをかいている。引かない。');
      snore();
      await wait(1300);
      if (id !== night) return;
      return apply(null, id);
    }
    if (rival.id === 'bucho') return blinkMove(m, id);
    return apply(m, id);
  }
  busy = false;
  panel();
  ask();
}

/** Nobody has ever seen the tortoise pull. */
async function blinkMove(m, id) {
  $('blink').classList.add('on');
  rustle(0.2, 0.12, 500);
  await wait(210);
  if (id === night) shown = tryMove(g, m).slice();
  $('blink').classList.remove('on');
  if (id !== night) return;
  await apply(m, id, true);
}

async function apply(m, id, silent = false) {
  busy = true;
  aim = demo = null;
  FirstHand.hide();
  // Pulled once: from the next night on nobody needs the hand.
  if (!save.seen) {
    save.seen = true;
    write(`${SLUG}:save`, save);
  }
  const who = turnOf(g);
  const before = g;
  g = play(g, m);
  const sat = g.neko && who === 1 && m !== null;
  if (sat) catWalk(before.cat < 0 ? 6.9 : before.cat, id);
  if (m !== null && !silent) {
    lag = lag.map((_, i) => (m === ROLL ? 0 : Math.abs(i - m) * 0.045 + (sat && !still ? 0.36 : 0)));
    rustle(m === ROLL ? 0.5 : 0.26, m === ROLL ? 0.45 : 0.3, who ? 760 : 980);
  }
  if (m !== null) say(sat ? `ねこが${PARTS[m]}にのった。` : silent ? '毛布が動いている。' : m === ROLL ? `ごろん！ ${names()[who]}がぜんぶ引いた。` : `${names()[who]}が${PARTS[m]}を引いた。`);
  panel();
  if (g.t % PULLS === 0) {
    await wait(620);
    if (id !== night) return;
    await bell(before, id);
    if (id !== night) return;
  } else await wait(m === null ? 200 : 460);
  if (id !== night) return;
  next();
}

async function bell(before, id) {
  gong();
  const pos = g.bells.at(-1);
  const [a, b] = pointsOf(pos);
  const [n0, n1] = names();
  gains = { n: [a, b], names: [n0, n1], pos, t: 0 };
  $('order').classList.add('ring');
  say(`ボーン。${n0}に${a}点、${n1}に${b}点。`);
  const d = g.score[0] - g.score[1];
  moods = [d > 2 ? 1 : d < -4 ? -1 : 0, d < -2 ? 1 : d > 4 ? -1 : 0];
  panel();
  await wait(2200);
  $('order').classList.remove('ring');
  if (id !== night) return;
  gains = null;
  if (g.cat < 0 || g.neko) return;
  await catWalk(before.cat, id);
}
/** the cat gets up and lies down somewhere else */
async function catWalk(from, id) {
  const steps = still ? 1 : 22;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    catAt = from + (g.cat - from) * t * t * (3 - 2 * t);
    hop = Math.abs(Math.sin(t * Math.PI * Math.max(1, Math.abs(g.cat - from))));
    await new Promise((r) => setTimeout(r, 18));
    if (id !== night) return;
  }
  catAt = g.cat;
  hop = 0;
}

function finish() {
  const [a, b] = g.score;
  const [n0, n1] = names();
  const d = a - b;
  busy = true;
  gains = null;
  catAt = g.neko ? g.cat : g.route.at(-1);
  moods = [Math.sign(d), -Math.sign(d)];
  app.classList.add('morning');
  $('clock').textContent = HOUR_NAMES[HOURS];
  let head;
  let text;
  let then = null; // だれと、次の夜を
  if (d === 0) {
    head = '朝。2人ともくしゃみ。';
    text = '毛布はちょうどまんなかにあった。';
    if (g.neko) {
      head = '朝。引き分け。';
      text = 'ねこは、点のことを知らない。';
    }
  } else {
    const loser = d > 0 ? n1 : n0;
    head = `「ハクション！」${loser}がかぜをひいた。`;
    // なぜ、その勝ち負けか: いちばん差がついた所
    const { row, times, points } = because(g.bells, d > 0 ? 0 : 1);
    text = rival && d < 0 ? `${PARTS[row]}を ${times}回も取られて、${points}点。` : `${rival ? '' : `${d > 0 ? n0 : n1}は、`}${PARTS[row]}を ${times}回 取って、${points}点。`;
    if (rival) {
      if (d > 0) {
        save.won[rival.id] = (save.won[rival.id] || 0) + 1;
        const i = RIVALS.indexOf(rival);
        if (rival.id === 'bucho') text = '部長に毛布で勝った人はあまりいない。';
        if (g.neko) {
          head = 'あなたの勝ち。ねこが足の上でねている。';
          text = 'だから、動けない。';
        } else if (!save.won[RIVALS[i + 1].id]) then = RIVALS[i + 1];
        write(`${SLUG}:save`, save);
        const k = Object.keys(save.won).length;
        write(`arcade:record:${SLUG}`, { label: k === RIVALS.length ? '家族と部長とねこに勝った' : `${RIVALS.filter((r) => save.won[r.id]).at(-1).name}に勝った（${k}/${RIVALS.length}）`, updatedAt: Date.now() });
      }
    }
  }
  $('rHead').replaceChildren(
    ...head.split(/(?<=[」。、])/).map((t) => {
      const s = document.createElement('span');
      s.textContent = t;
      return s;
    }),
  );
  $('rHome').textContent = then ? 'もう1回' : 'ほかの人と';
  $('rHome').onclick = then ? () => start(rival) : pick;
  $('rAgain').textContent = then ? `次は${then.name}` : 'もう1回';
  $('rAgain').onclick = () => start(then ?? rival);
  $('rText').textContent = text;
  $('rText').hidden = !text;
  if (d && !(g.neko && d > 0)) sneeze();
  show('result');
  const cv = $('bells');
  if (cv.clientWidth) {
    const r = Math.min(3, devicePixelRatio || 1);
    cv.width = cv.clientWidth * r;
    cv.height = cv.clientHeight * r;
    const c = cv.getContext('2d');
    drawSmallBells(c, cv.width, cv.height, r);
  }
  $('rAgain').focus({ preventScroll: true });
  report(head, `${n0} ${a} － ${b} ${n1}`);
}

function drawSmallBells(c, w, h, r) {
  // six in a row, or three and three when there is room below
  const rows = h / r > 120 ? 2 : 1;
  const k = (14 * r) / 24; // the numbers are 24 units tall
  c.scale(k, k);
  const n = HOURS / rows;
  for (let i = 0; i < rows; i++) drawBells(c, { x: 0, y: ((h / k) * i) / rows + 2, w: w / k, h: h / k / rows - 4 }, g.bells.slice(i * n, i * n + n), '#2b2320', '#f6ecd6', looks);
}

function report(head, points) {
  let image;
  try {
    const cv = document.createElement('canvas');
    cv.width = 1280;
    cv.height = 800;
    const c = cv.getContext('2d');
    c.fillStyle = '#e9c88f';
    c.fillRect(0, 0, 1280, 800);
    drawBed(c, { x: 20, y: 20, w: 620, h: 760 }, view(true));
    c.fillStyle = '#2b2320';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = `900 50px ${FONT}`;
    const at = head.search(/[」。]/) + 1;
    c.fillText(head.slice(0, at), 660, 110, 590);
    c.fillText(head.slice(at), 660, 178, 590);
    c.font = `900 66px ${FONT}`;
    c.fillText(points, 660, 290, 590);
    c.font = `800 26px ${FONT}`;
    c.fillText('夜の毛布（時計が鳴ったとき）', 660, 372);
    drawBells(c, { x: 655, y: 396, w: 600, h: 180 }, g.bells.slice(0, 3), '#2b2320', '#f6ecd6', looks);
    drawBells(c, { x: 655, y: 590, w: 600, h: 180 }, g.bells.slice(3), '#2b2320', '#f6ecd6', looks);
    image = cv.toDataURL('image/jpeg', 0.86);
  } catch {
    /* the words still go */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: `${head}\n${points}` }, location.origin);
  } catch {
    /* not in a frame */
  }
}

// ---------- picture ----------
let W = 0;
let H = 0;
let map = { k: 1, ox: 0, oy: 0 };
function resize() {
  const r = Math.min(3, devicePixelRatio || 1);
  const b = bed.getBoundingClientRect();
  W = b.width;
  H = b.height;
  bed.width = Math.max(1, Math.round(W * r));
  bed.height = Math.max(1, Math.round(H * r));
}
addEventListener('resize', resize);

function view(calm = false) {
  const look = aim ?? demo;
  return {
    pos: calm && g ? g.pos : shown,
    looks,
    moods,
    grip: g.grip,
    cat: catAt,
    hop,
    nextCat: g && screen === 'play' && hourOf(g) + 1 < HOURS ? g.route[hourOf(g) + 1] : -1,
    aim: look && look.row !== ROLL ? { row: look.row, ok: look.ok } : null,
    ghost: look?.ghost ?? null,
    labels: screen === 'play',
    pos0: g?.pos,
    count: screen === 'play' && !calm ? (gains?.pos ?? (isOver(g) ? null : (look?.ghost ?? g.pos))) : null,
    morning: app.classList.contains('morning') ? 1 : 0,
    time: calm ? 0.4 : performance.now() / 1000,
    gains: calm ? null : gains,
    still: still || calm,
  };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!g) return requestAnimationFrame(frame);
  const goal = g.pos;
  // while a row is pressed, the cloth already gives a little
  for (let i = 0; i < ROWS; i++) {
    if (lag[i] > 0) {
      lag[i] -= dt;
      continue;
    }
    const to = aim?.ghost ? goal[i] + (aim.ghost[i] - goal[i]) * 0.3 : goal[i];
    if (still) {
      shown[i] = to;
      continue;
    }
    speed[i] += ((to - shown[i]) * 210 - speed[i] * 19) * dt;
    shown[i] += speed[i] * dt;
  }
  if (gains) gains.t += dt;
  const r = bed.width / Math.max(1, W);
  const c = bed.getContext('2d');
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, W, H);
  if (W > 10 && H > 10) map = drawBed(c, { x: 3, y: 3, w: W - 6, h: H - 6 }, view());
  requestAnimationFrame(frame);
}

// ---------- hands ----------
const WHY = { cat: 'ねこが いるので、動かない。', grip: 'あいての手がある。ほかの所を引こう。', end: 'もういっぱいまで来ている。' };
function rowAt(e) {
  const b = bed.getBoundingClientRect();
  const x = (e.clientX - b.left - map.ox) / map.k;
  const y = (e.clientY - b.top - map.oy) / map.k;
  if (x < -8 || x > 108) return -1;
  const row = Math.floor((y - TOP) / RH);
  return row >= 0 && row < ROWS ? row : -1;
}
function aimAt(row) {
  if (row < 0 || !mine()) {
    if (aim && mine()) ask();
    return (aim = null);
  }
  if (aim?.row === row) return;
  const p = tryMove(g, row);
  aim = Array.isArray(p) ? { row, ok: true, ghost: p } : { row, ok: false, why: p };
  say(aim.ok ? `${PARTS[row]}を引くと、${ifNow(p)}。` : WHY[p]);
}
function pull() {
  if (!aim || !mine()) return;
  if (!aim.ok) {
    say(WHY[aim.why]);
    tone(170, 0, 0.12, 0.14, 'triangle', 130);
    return;
  }
  apply(aim.row, night);
}
let held = null;
// 指では、1回めは引いた形を見せるだけ。もう1回おなじ所をおすと引く（マウスは、のせるだけで形が見えるので1回）
let ready = -1;
bed.addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || held !== null) return;
  wake();
  held = e.pointerId;
  ready = e.pointerType !== 'mouse' && aim ? aim.row : -1;
  try {
    bed.setPointerCapture(e.pointerId);
  } catch {
    /* fine without */
  }
  aimAt(rowAt(e));
});
bed.addEventListener('pointermove', (e) => {
  if (held === e.pointerId || (held === null && e.pointerType === 'mouse')) aimAt(rowAt(e));
});
bed.addEventListener('pointerup', (e) => {
  if (held !== e.pointerId) return;
  held = null;
  if (e.pointerType === 'mouse') return pull();
  if (aim && (!aim.ok || aim.row === ready)) {
    pull();
    aim = null;
  } else if (aim) {
    say(`${PARTS[aim.row]}を引くと、${ifNow(aim.ghost)}。もう1回おすと引く。`);
    tone(520, 0, 0.06, 0.06);
  }
});
bed.addEventListener('pointercancel', () => {
  held = null;
  aim = null;
});
bed.addEventListener('pointerleave', (e) => {
  if (held === null && e.pointerType === 'mouse') aim = null;
});
bed.addEventListener('contextmenu', (e) => e.preventDefault());

// 1回きりなので、1回めは引いたあとの形を見せるだけ。もう1回おすと引く
let rollShown = false;
function roll() {
  const p = mine() && tryMove(g, ROLL);
  if (!Array.isArray(p)) return;
  if (rollShown && aim?.row === ROLL) {
    aim = null;
    return apply(ROLL, night);
  }
  rollShown = true;
  aim = { row: ROLL, ok: true, ghost: p };
  say(`ぜんぶ引くと、${ifNow(p)}。もう1回おすと引く。`);
  tone(520, 0, 0.06, 0.06);
}
$('roll').addEventListener('click', roll);
// 押しているあいだは、引いたあとの形を見せる
$('roll').addEventListener('pointerdown', () => {
  const p = mine() && tryMove(g, ROLL);
  if (!Array.isArray(p)) return;
  if (aim?.row !== ROLL) rollShown = false;
  aim = { row: ROLL, ok: true, ghost: p };
  say(`ぜんぶ引くと、${ifNow(p)}。もう1回おすと引く。`);
});
for (const e of ['pointerleave', 'pointercancel'])
  $('roll').addEventListener(e, (v) => {
    // 指ははなすと外へ出たことになる。見せたままにして、もう1回を待つ
    if (v.type === 'pointerleave' && v.pointerType !== 'mouse') return;
    if (aim?.row !== ROLL) return;
    aim = null;
    if (mine()) ask();
  });

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!$('sheet').hidden) {
    if (e.key === 'Escape') closeHelp();
    return;
  }
  if (['ArrowUp', 'ArrowDown', ' '].includes(e.key) && !(e.key === ' ' && e.target.closest?.('button'))) e.preventDefault();
  if (e.key === 'm' || e.key === 'M') return toggleSound();
  if (e.key === 'Escape' && screen !== 'title') return home();
  if (screen !== 'play') return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    const d = e.key === 'ArrowUp' ? -1 : 1;
    aimAt(aim ? Math.max(0, Math.min(ROWS - 1, aim.row + d)) : d > 0 ? 0 : ROWS - 1);
    if (aim?.ok) say(`${$('msg').textContent}（Enter で引く）`);
  } else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !e.target.closest?.('button')) pull();
  else if (e.key === 'n' || e.key === 'N') roll();
});

function toggleSound() {
  save.sound = !save.sound;
  $('sound').setAttribute('aria-pressed', save.sound);
  write(`${SLUG}:save`, save);
  wake();
}
$('sound').addEventListener('click', toggleSound);
$('sound').setAttribute('aria-pressed', save.sound);

let back = null;
function openHelp() {
  back = document.activeElement;
  $('sheet').hidden = false;
  $('hClose').focus({ preventScroll: true });
}
function closeHelp() {
  $('sheet').hidden = true;
  back?.focus?.({ preventScroll: true });
}
$('help').addEventListener('click', openHelp);
$('hClose').addEventListener('click', closeHelp);
$('sheet').addEventListener('click', (e) => e.target === $('sheet') && closeHelp());

function home() {
  night++;
  g = null;
  aim = null;
  gains = demo = null;
  hop = 0;
  catAt = -1;
  moods = [0, 0];
  $('blink').classList.remove('on');
  app.classList.remove('morning');
  FirstHand.hide();
  title();
  show('title');
}
function title() {
  const r = RIVALS.find((q) => !save.won[q.id]) ?? RIVALS.at(-1);
  $('goNote').textContent = `今夜は${r.name}と`;
  $('go').onclick = () => start(r);
}
function pick() {
  home();
  list();
  show('pick');
  $('rivals').querySelector('button').focus({ preventScroll: true });
}
$('home').addEventListener('click', home);
$('pHome').addEventListener('click', home);
$('goPick').addEventListener('click', pick);
$('goHelp').addEventListener('click', openHelp);
$('two').addEventListener('click', () => start(null));

function list() {
  $('rivals').replaceChildren(
    ...RIVALS.map((r) => {
      const b = document.createElement('button');
      b.className = 'rival';
      const img = document.createElement('img');
      img.src = faces[r.id];
      img.alt = '';
      const s = document.createElement('span');
      const name = document.createElement('b');
      name.textContent = r.name;
      const note = document.createElement('small');
      note.textContent = r.note;
      s.append(name, note);
      b.append(img, s);
      if (save.won[r.id]) {
        const em = document.createElement('em');
        em.textContent = `${save.won[r.id]}勝`;
        b.append(em);
      }
      b.addEventListener('click', () => start(r));
      return b;
    }),
  );
}

title();
resize();
requestAnimationFrame(frame);
