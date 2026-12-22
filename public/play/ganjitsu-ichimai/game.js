import { ICE, LIMIT, NAME, TIMER, VOICE, YEARS, comment, lastComment, lastPose, makeYear, myPose, newRun, pose, step } from './logic.js';
import { faceAt, scene, yearName } from './draw.js';

const SLUG = 'ganjitsu-ichimai';
const $ = (id) => document.getElementById(id);
const app = $('app'), pic = $('pic'), ctx = pic.getContext('2d');
const PHOTO = 640;

function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private window */ } }

/* ---------- 音 ---------- */
let ac = null, sound = read(`${SLUG}:sound`) !== false;
function wake() {
  if (!sound) return;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; }
}
function tone(f, at, len, vol, type = 'sine', to = f) {
  if (!ac || !sound) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(v).connect(ac.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}
const click = () => { tone(1800, 0, 0.03, 0.16, 'square', 300); tone(900, 0.07, 0.05, 0.12, 'square', 160); };
const voice = () => { tone(420, 0, 0.13, 0.12, 'triangle', 560); tone(560, 0.15, 0.2, 0.13, 'triangle', 700); };
const beep = (hi) => tone(hi ? 1760 : 1175, 0, 0.07, 0.07);

/* ---------- 10年 ---------- */
let screen = 'title', seed = 1, i = 0, year = null, t = 0, calls = [], run = null, held = false, going = false, beeped = 0;
let photos = [], past = {}, view = 9;
const demo = { y: makeYear(3, 8), t: 0, calls: [] };

function show(name) {
  screen = name;
  app.dataset.screen = name;
  size();
}
function begin() {
  wake();
  seed = 1 + Math.floor(Math.random() * 1e6);
  photos = [];
  past = {};
  open(0);
}
function open(n) {
  i = n;
  year = makeYear(seed, n);
  t = 0;
  calls = [];
  going = false;
  held = false;
  beeped = 0;
  const last = !!year.def.last;
  run = last ? newRun() : null;
  $('play').classList.toggle('last', last);
  $('year').textContent = `${yearName(n)} 元日`;
  $('note').textContent = last ? `${year.def.note}今年はタイマーで撮る。押したら、走る。` : year.def.note;
  $('hold').innerHTML = last ? '10秒のタイマーを押す' : '';
  paint();
  show('play');
  $(last ? 'hold' : 'shutter').focus({ preventScroll: true });
}
function paint() {
  const left = Math.max(0, (run ? TIMER : LIMIT) - t);
  $('time').firstElementChild.style.transform = `scaleX(${left / (run ? TIMER : LIMIT)})`;
  $('time').classList.toggle('late', left < (run ? 3 : 5));
  $('timeText').textContent = run ? (going ? `あと${Math.ceil(left)}秒` : 'タイマー 10秒') : left < 5 ? `寒い。あと${Math.ceil(left)}秒で、カメラがかってに撮る` : 'みんな、寒いのをがまんしている';
  if (!run) {
    const n = VOICE - calls.length;
    $('voice').textContent = n ? `あと${n}回` : '声がかれた';
    $('call').disabled = !n;
  } else if (going) {
    const [a, b] = run.phase === 'run' ? (ICE.some(([p, q]) => run.p > p - 0.07 && run.p < q) ? ['氷！ 指をはなして歩く', ''] : ['走る', '押しているあいだ']) : run.phase === 'slip' ? ['ころんだ！', ''] : run.phase === 'turn' ? ['ふり向く', ''] : [run.lid ? '目をあけている' : '押すと、目があく', '長くは、もたない'];
    const text = `${a}|${b}`;
    if ($('hold').dataset.text !== text) {
      $('hold').dataset.text = text;
      $('hold').textContent = a;
      if (b) $('hold').append(Object.assign(document.createElement('small'), { textContent: b }));
    }
  }
  if (run) $('track').lastElementChild.style.left = `calc(13px + ${run.p} * (100% - 26px))`;
}
for (const [k, el] of [...document.querySelectorAll('#track .ice')].entries()) Object.assign(el.style, { left: `calc(13px + ${ICE[k][0]} * (100% - 26px))`, width: `calc(${ICE[k][1] - ICE[k][0]} * (100% - 26px))` });

const CRY = ['こっち見て！', 'こっち、こっち！', 'はい、見て！', 'ねえ、見てってば！', '早く撮りたいの！', '…………みて'];
function call() {
  if (screen !== 'play' || run || calls.length >= VOICE || t < 0.05) return;
  wake();
  voice();
  const say = $('say');
  say.textContent = CRY[calls.length];
  say.classList.remove('on');
  void say.offsetWidth;
  say.classList.add('on');
  calls.push(t);
  paint();
}
function shoot(auto = false) {
  if (screen !== 'play' || t < 0.3) return;
  click();
  const who = year.def.who;
  const result = who.map((w) => ({ who: w, ...(run ? lastPose(year, w, t, run) : pose(year, w, t, calls)) })).map(({ who: w, ok, why }) => ({ who: w, ok, why }));
  let said;
  if (run) {
    const mine = myPose(run);
    result.push({ who: 'me', ok: mine.ok, why: mine.why });
    said = lastComment(mine);
  } else said = comment(result, past, auto);
  for (const r of result) if (!r.ok) past[`${r.who}:${r.why}`] = (past[`${r.who}:${r.why}`] ?? 0) + 1;
  const cv = document.createElement('canvas');
  cv.width = cv.height = PHOTO;
  scene(cv.getContext('2d'), PHOTO, year, t, calls, run);
  photos.push({ i, cv, result, said });
  $('say').classList.remove('on');
  const f = $('flash');
  f.classList.remove('on');
  void f.offsetWidth;
  f.classList.add('on');
  $('shotYear').textContent = `${yearName(i)} 元日`;
  $('count').innerHTML = `いい顔 <b>${result.filter((r) => r.ok).length}</b> / ${result.length}`;
  $('comment').textContent = said;
  const next = $('next');
  next.textContent = i === YEARS - 1 ? '10年分のアルバムを見る' : `${yearName(i + 1)}へ`;
  next.disabled = true; // the finger that took the picture must not turn the page
  show('shot');
  shotAt = performance.now();
  setTimeout(() => { next.disabled = false; if (screen === 'shot') next.focus({ preventScroll: true }); }, 700);
}
let shotAt = 0;

function album() {
  const all = photos.flatMap((p) => p.result);
  const good = all.filter((r) => r.ok).length;
  $('total').textContent = `10年で、いい顔は ${good} / ${all.length}`;
  const most = Object.entries(past).filter(([k]) => !k.startsWith('me:') && !/:(見てる|トラック|鳥|犬)$/.test(k)).sort((a, b) => b[1] - a[1])[0];
  const habit = most && most[1] > 1 ? `${NAME[most[0].split(':')[0]]}の「${most[0].split(':')[1]}」が${most[1]}回。` : '';
  $('sum').textContent = `${habit}ほかの9枚の、ガラス戸も見てみてください。`;
  const grid = $('grid');
  grid.replaceChildren(...photos.map((p, k) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `${yearName(k)}の写真。${p.said}`);
    const s = document.createElement('canvas');
    s.width = s.height = 160;
    s.getContext('2d').drawImage(p.cv, 0, 0, 160, 160);
    b.append(s);
    b.addEventListener('click', () => look(k));
    return b;
  }));
  const best = Math.max(good, read(`${SLUG}:best`) ?? 0);
  write(`${SLUG}:best`, best);
  write(`arcade:record:${SLUG}`, { label: `10年で いい顔 ${best}/${all.length}`, updatedAt: Date.now() });
  look(YEARS - 1);
  show('album');
  send(good, all.length, habit);
}
function look(k) {
  view = Math.max(0, Math.min(YEARS - 1, k));
  [...$('grid').children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === view)));
  $('cap').replaceChildren(Object.assign(document.createElement('b'), { textContent: yearName(view) }), photos[view].said);
  draw();
}
/** The nine pictures of this round. The tenth is for those who play. */
function send(good, of, habit) {
  let image;
  try {
    const cv = document.createElement('canvas');
    cv.width = 1280;
    cv.height = 800;
    const c = cv.getContext('2d');
    c.fillStyle = '#17181d';
    c.fillRect(0, 0, 1280, 800);
    const s = 236, x0 = 26, y0 = 96;
    for (let k = 0; k < 10; k++) {
      const x = x0 + (k % 5) * (s + 12), y = y0 + Math.floor(k / 5) * (s + 66);
      if (k < 9) c.drawImage(photos[k].cv, x, y, s, s);
      else { c.fillStyle = '#ffe500'; c.fillRect(x, y, s, s); c.fillStyle = '#0f1014'; c.font = '800 24px "Hiragino Sans","Noto Sans JP",sans-serif'; c.textAlign = 'center'; c.fillText('10枚目は', x + s / 2, y + s / 2 - 8); c.fillText('遊んだ人だけ', x + s / 2, y + s / 2 + 28); }
      c.fillStyle = '#fbfbfc';
      c.font = '800 24px "Hiragino Sans","Noto Sans JP",sans-serif';
      c.textAlign = 'left';
      c.fillText(yearName(k), x, y + s + 32);
    }
    image = cv.toDataURL('image/jpeg', 0.86);
  } catch { /* the words still go */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: `年に1枚だけの家族写真を、10年分。\nいい顔は ${good} / ${of}${habit ? `\n${habit}` : ''}` }, location.origin); } catch { /* not in a frame */ }
}

/* ---------- 絵 ---------- */
function size() {
  const w = Math.round($('frame').clientWidth * Math.min(2, devicePixelRatio || 1));
  if (w && pic.width !== w) pic.width = pic.height = w;
  draw();
}
function draw() {
  const px = pic.width;
  if (screen === 'title') return scene(ctx, px, demo.y, demo.t, demo.calls);
  if (screen === 'play') return scene(ctx, px, year, t, calls, run);
  const p = photos[screen === 'album' ? view : photos.length - 1];
  if (!p) return;
  ctx.drawImage(p.cv, 0, 0, px, px);
  if (screen === 'shot') marks(p, px, (performance.now() - shotAt) / 1000);
}
function marks(p, px, s) {
  const dpr = px / $('frame').clientWidth;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  p.result.forEach((r, k) => {
    const a = Math.min(1, Math.max(0, (s - 0.45 - k * 0.09) / 0.15));
    if (!a) return;
    const [fx, fy] = faceAt(r.who, p.i);
    const font = 13 * dpr;
    ctx.globalAlpha = a;
    ctx.font = `800 ${font}px "Hiragino Sans","Noto Sans JP",sans-serif`;
    if (r.ok) {
      const [x, y, R] = [Math.min(px - 12 * dpr, (fx / 1000) * px + 21 * dpr), (fy / 1000) * px - 26 * dpr, 10 * dpr];
      ctx.fillStyle = '#ffe500';
      ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
      ctx.strokeStyle = '#0f1014'; ctx.lineWidth = 2.6 * dpr; ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x - R * 0.42, y); ctx.lineTo(x - R * 0.08, y + R * 0.36); ctx.lineTo(x + R * 0.46, y - R * 0.34); ctx.stroke();
    } else {
      const w = ctx.measureText(r.why).width + 14 * dpr, h = 22 * dpr;
      const x = Math.max(w / 2 + 3 * dpr, Math.min(px - w / 2 - 3 * dpr, (fx / 1000) * px));
      const y = Math.min(px - h, (fy / 1000) * px + 24 * dpr);
      ctx.fillStyle = '#0f1014';
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(r.why, x, y + dpr);
    }
    ctx.globalAlpha = 1;
  });
}
let was = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - was) / 1000 || 0);
  was = now;
  if (screen === 'title') {
    demo.t += dt;
    if (demo.t > 18) { demo.t = 0; demo.calls = []; }
    if ([6, 6.7, 13, 13.7][demo.calls.length] < demo.t) demo.calls.push(demo.t);
    draw();
  } else if (screen === 'play') {
    if (!run || going) t += dt;
    if (run && going) {
      const before = run.phase;
      run = step(run, dt, t, held);
      if (before !== run.phase && run.phase === 'slip') { tone(300, 0, 0.35, 0.16, 'sawtooth', 70); held = false; }
      const n = Math.floor(t * (t > 7 ? 4 : 1));
      if (n !== beeped) { beeped = n; beep(t > 7); }
      if (t >= TIMER) return shoot();
    } else if (!run && t >= LIMIT) return shoot(true);
    paint();
    draw();
  } else if (screen === 'shot' && now - shotAt < 3000) draw();
}

/* ---------- 指とキー ---------- */
$('start').addEventListener('click', begin);
$('again').addEventListener('click', begin);
$('call').addEventListener('click', call);
$('shutter').addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); shoot(); });
$('shutter').addEventListener('click', () => shoot());
$('next').addEventListener('click', () => (i === YEARS - 1 ? album() : open(i + 1)));
const press = () => {
  if (screen !== 'play' || !run) return;
  wake();
  if (!going) { going = true; t = 0; beep(true); }
  held = true;
};
const release = () => { held = false; };
$('hold').addEventListener('pointerdown', (e) => { e.preventDefault(); try { $('hold').setPointerCapture(e.pointerId); } catch { /* gone already */ } press(); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('hold').addEventListener(ev, release);
addEventListener('blur', release);
addEventListener('contextmenu', (e) => e.preventDefault());
$('sound').addEventListener('click', () => {
  sound = !sound;
  write(`${SLUG}:sound`, sound);
  $('sound').setAttribute('aria-pressed', String(sound));
  wake();
});
$('sound').setAttribute('aria-pressed', String(sound));
addEventListener('keydown', (e) => {
  const space = e.key === ' ' || e.key === 'Enter';
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (screen === 'album' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return look(view + (e.key === 'ArrowLeft' ? -1 : 1));
  if (screen !== 'play') { if (e.key === ' ' && !e.repeat && document.activeElement?.tagName === 'BUTTON' && !document.activeElement.disabled) document.activeElement.click(); return; }
  if (e.target.id === 'sound' && space) { if (e.key === ' ' && !e.repeat) $('sound').click(); return; }
  if (run) { if (space) { e.preventDefault(); if (!e.repeat) press(); } return; }
  if (e.key === 'c' || e.key === 'C' || e.key === 'ArrowLeft' || (space && e.target.id === 'call')) { e.preventDefault(); if (!e.repeat) call(); } else if (space) { e.preventDefault(); if (!e.repeat) shoot(); }
});
addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { if (run) release(); if (screen === 'play') e.preventDefault(); } });
new ResizeObserver(size).observe($('frame'));

const best = read(`${SLUG}:best`);
if (best) $('best').textContent = `これまでの、いちばん: いい顔 ${best}`;
size();
requestAnimationFrame(frame);
