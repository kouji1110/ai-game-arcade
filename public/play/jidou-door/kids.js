/* こどもと遊ぶ「だれの かげ？」（index.html?kodomo=1 から来る）。きまりは kids-logic.js、絵は kids-guests.js と kids-room.js。 */
import { GUESTS, guestOf, near, open, step } from './kids-logic.js';
import { HALF, INK, LONG, guest, snake } from './kids-guests.js';
import { party, shop, street } from './kids-room.js';
import { sfx } from './kids-sound.js';
import { said } from './diary.js';

const SLUG = 'jidou-door';
const $ = (id) => document.getElementById(id);
const app = $('app');
const cv = $('view');
const g = cv.getContext('2d');
const HEAD = 62;
const TEXT = {
  neko: 'ねこさん いらっしゃい',
  kaiju: 'かいじゅう？ こどもだ！',
  noppo: 'たぬきが ３びき！',
  negi: 'ねぎの おじいさん！',
  hebi: 'ながい ながい へび！',
  ahiru: 'あひるの かぞく！',
  zou: 'おおきな ぞう！',
  kirin: 'きりんが こんにちは',
  obake: 'おばけだ！',
  ari: 'ちいさな あり！',
  fuusen: 'ふうせん いっぱい！',
  kaeru: 'かさを さした かえる！',
  hitsuji: 'たまのりの ひつじ！',
};

let w;
let seed;
let U = 1;
let VW = 420;
let VH = 600;
let DH = 430; // 戸の高さ
let GY = 500; // 床のはじまり
let dpr = 1;
let sq = 0;
let walk = 0;
let clock = 0;
let ended = 0;
let tapped = 0; // 短く押しただけの人には、もう一度「ずっと」
let before1 = '';
const small = Object.assign(document.createElement('canvas'), { width: 100, height: 140 });
const tiny = Object.assign(document.createElement('canvas'), { width: 50, height: 70 });

function fit() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const [a, b] = [app.clientWidth, app.clientHeight];
  cv.width = a * dpr;
  cv.height = b * dpr;
  U = Math.min(a / 428, b / 600);
  VW = a / U;
  VH = b / U;
  DH = Math.max(430, Math.min(540, VH - HEAD - 170));
  const floor = Math.min(VH - HEAD - DH, 250);
  GY = VH - floor;
  const top = Math.max(0, GY - DH - HEAD) * U;
  Object.assign($('say').style, { left: '0', right: '0', transform: 'none', top: `${top}px`, height: `${HEAD * U}px`, fontSize: `${31 * U}px` });
  $('hint').style.top = `${Math.min(VH * U - 74, (GY + floor * 0.42) * U - 20)}px`;
  small.height = Math.round(DH / 4);
  tiny.height = Math.round(DH / 8);
}

function begin() {
  seed = 1 + Math.floor(Math.random() * 99999);
  w = open(seed);
  while (w.order[0] === before1) w = open(++seed);
  before1 = w.order[0];
  tapped = 0;
  app.classList.remove('end');
  ended = 0;
  sq = 0;
  $('again').hidden = true;
  $('say').hidden = false;
  $('hint').hidden = false;
}

/* ---- どこに立っているか ---- */
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));
const sideOf = (i) => (i % 2 ? -1 : 1);
function stand(id, p, side) {
  if (w.ph === 'come') {
    const k = ease(clamp(w.t / 1.5));
    return { x: 0, y: -62 + 48 * k, k: 0.42 + 0.48 * k };
  }
  const b = (GUESTS[id].at ?? [0.3, 0.58])[1];
  if (p < b) return { x: 0, y: -14 + (p / b) * 18, k: 0.9 + (p / b) * 0.1 };
  const u = (p - b) / (1 - b);
  return { x: side * ease(clamp((u - 0.2) / 0.8)) * (VW / 2 + HALF[id] * 1.35 + 20), y: 4 + u * Math.min(130, VH - GY - 30), k: 1 + u * 0.3 };
}
/** へびの道。0〜420 が外の道、432 からは店の中 */
function road(side, inside) {
  const far = VW / 2 + 140;
  return (d) => {
    if (inside ? d <= 430 : d > 432 || d < 0) return null;
    if (d <= 420) return [d - 420, -14, 0.92];
    const u = d - 420;
    const turn = 80;
    if (u < turn) return [side * (u / turn) ** 2 * 40, -14 + u * 1.05, 0.92 + (u / turn) * 0.3];
    const v = u - turn;
    return [side * (40 + v), 70 + Math.min(30, v * 0.1) + Math.sin(v / 60) * 12, 1.22, far];
  };
}
function snakeHead(p) {
  return p <= 0.8 ? 420 + (p / 0.8) * LONG : 420 + LONG + ((p - 0.8) / 0.2) * (VW / 2 + 260);
}

/** 1人ぶん。where: 'out' 戸のむこう、'in' 店の中 */
function drawGuest(c, where) {
  const id = guestOf(w);
  if (!id || w.ph === 'gap') return;
  const side = sideOf(w.i);
  const s = { t: clock, walk, sq, low: 0, show: 0 };
  if (id === 'hebi') {
    if (w.ph === 'come') {
      if (where === 'in') return;
      const at = stand(id, 0, side);
      c.save();
      c.translate(at.x, at.y);
      c.scale(at.k, at.k);
      snake(c, (d) => (d < 0 ? null : [d - 420, 0, 1]), 420, { ...s, up: 1 });
      c.restore();
      return;
    }
    const p = w.parts[0];
    snake(c, road(side, where === 'in'), snakeHead(p), { ...s, up: Math.max(0, 1 - p * 16) });
    return;
  }
  const b = (GUESTS[id].at ?? [0.3, 0.58])[1];
  for (let k = w.parts.length - 1; k >= 0; k--) {
    const p = w.parts[k];
    if (p >= 1 || p >= b !== (where === 'in')) continue;
    const at = stand(id, p, side);
    if (id === 'zou' && where === 'out') {
      // ガラスに顔をつけて待っている。開くと、うしろへさがる
      const near1 = w.ph === 'come' ? ease(clamp(w.t / 1.5)) : 1 - ease(clamp(w.door / 0.9));
      if (p === 0) Object.assign(at, { k: at.k * (1 + near1), y: at.y + near1 * 210 });
    }
    if (id === 'ahiru' && k > 0) {
      // ひよこは、お母さんのうしろにかくれている。お母さんが入ると、ならんで待っているのが見える
      if (p === 0 && w.parts[0] < b) continue;
      const wait = w.parts.slice(1, k).filter((v) => v < b).length;
      at.x += (wait % 2 ? 1 : -1) * wait * 34 * (1 - ease(clamp(p / 0.25)));
    }
    c.save();
    c.translate(at.x, at.y);
    const q = where === 'out' || p < b + 0.05 ? sq : 0;
    c.scale(at.k * (1 - q * 0.12), at.k * (1 + q * 0.05));
    if (id === 'kirin') s.low = clamp(p / 0.34);
    if (id === 'obake') s.show = where === 'in' ? clamp((p - b) * 16) : 0;
    guest(c, id, s, k);
    c.restore();
  }
}

/** すりガラスの影: 小さくかいて、ずらして重ねて、大きくのばす（どのブラウザでもぼける） */
function shadow() {
  const c = small.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, small.width, small.height);
  c.setTransform(0.25, 0, 0, 0.25, 50, small.height);
  drawGuest(c, 'out');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#24405c';
  c.fillRect(0, 0, small.width, small.height);
  const d = tiny.getContext('2d');
  d.clearRect(0, 0, tiny.width, tiny.height);
  const far = 1.9 - near(w) * 1.1;
  const N = 12;
  d.globalAlpha = 1.9 / N;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = far * (i % 2 ? 1 : 0.5);
    d.drawImage(small, Math.cos(a) * r, Math.sin(a) * r, tiny.width, tiny.height);
  }
  d.globalAlpha = 1;
}
function panel(x, side) {
  // x: 戸のふち（まん中がわ）
  const from = side < 0 ? x - 200 : x;
  g.save();
  g.beginPath();
  g.rect(Math.max(-200, from), -DH, Math.min(200, from + 200) - Math.max(-200, from), DH);
  g.clip();
  g.fillStyle = '#d3ebf0';
  g.fillRect(from, -DH, 200, DH);
  g.fillStyle = '#e6f5f7';
  for (const k of [20, 118]) {
    g.beginPath();
    g.moveTo(from + k + 60, -DH);
    g.lineTo(from + k + 100, -DH);
    g.lineTo(from + k - 40, 0);
    g.lineTo(from + k - 80, 0);
    g.fill();
  }
  g.globalAlpha = 0.25 + near(w) * 0.6;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(tiny, -200, -DH, 400, DH);
  g.globalAlpha = 1;
  g.fillStyle = INK;
  g.fillRect(side < 0 ? x - 4 : x, -DH, 4, DH);
  g.fillStyle = '#ffd21f';
  g.fillRect(side < 0 ? x - 17 : x + 10, -150, 7, 52);
  g.restore();
}

function draw() {
  g.setTransform(dpr * U, 0, 0, dpr * U, 0, 0);
  if (w.over) return photo();
  g.save();
  g.translate(VW / 2, GY);
  shop(g, -VW / 2, VW / 2, -GY, VH - GY);
  // 戸口
  g.save();
  g.beginPath();
  g.rect(-200, -DH, 400, DH + 1);
  g.clip();
  street(g, DH, clock);
  drawGuest(g, 'out');
  g.restore();
  shadow();
  const half = w.door * 200;
  panel(-half, -1);
  panel(half, 1);
  g.fillStyle = INK;
  g.fillRect(-214, -DH - HEAD, 428, HEAD);
  g.fillRect(-214, -DH, 14, DH);
  g.fillRect(200, -DH, 14, DH);
  // 目（センサー）
  g.beginPath();
  g.arc(0, -DH - 1, 9, 0, 7);
  g.fillStyle = w.down ? '#ffd21f' : '#ff4b33';
  g.fill();
  // 足ふきマット
  g.fillStyle = '#14181f';
  g.beginPath();
  g.moveTo(-150, 14);
  g.lineTo(150, 14);
  g.lineTo(178, 70);
  g.lineTo(-178, 70);
  g.fill();
  g.fillStyle = '#3f8f8a';
  g.beginPath();
  g.moveTo(-142, 20);
  g.lineTo(142, 20);
  g.lineTo(165, 64);
  g.lineTo(-165, 64);
  g.fill();
  drawGuest(g, 'in');
  g.restore();
}

/** おしまい: みんなの写真 */
function photo() {
  g.fillStyle = '#ffd21f';
  g.fillRect(0, 0, VW, VH);
  const wide = VW > VH * 1.1;
  const pw = Math.min(VW - (wide ? 270 / U + 40 : 28), (VH - (wide ? 40 : 250)) / 0.75);
  const x = wide ? (VW - pw - 250 / U) / 2 : (VW - pw) / 2;
  const y = wide ? (VH - pw * 0.75) / 2 : Math.max(20, (VH - pw * 0.75) / 2 - 60);
  const k = 1 + Math.max(0, 0.12 - ended * 0.5);
  g.save();
  g.translate(x + pw / 2, y + pw * 0.375);
  g.scale(k, k);
  g.fillStyle = '#fff';
  g.fillRect(-pw / 2 - 8, -pw * 0.375 - 8, pw + 16, pw * 0.75 + 16);
  g.beginPath();
  g.rect(-pw / 2, -pw * 0.375, pw, pw * 0.75);
  g.clip();
  g.scale(pw / 960, pw / 960);
  g.translate(-480, -360);
  party(g, w.order, clock);
  g.restore();
  const flash = 0.8 - ended * 3;
  if (flash > 0) {
    g.fillStyle = `rgba(255,255,255,${flash})`;
    g.fillRect(0, 0, VW, VH);
  }
  const foot = (y + pw * 0.75) * U;
  const mid = (VH * U) / 2;
  const left = wide ? `${(x + pw) * U + 130}px` : '50%';
  Object.assign($('say').style, { top: `${wide ? mid - 70 : foot + 18}px`, height: '50px', fontSize: '26px', left, right: 'auto', transform: 'translateX(-50%)' });
  Object.assign($('again').style, { top: `${wide ? mid - 4 : foot + 84}px`, left });
}

/* ---- ことば ---- */
function words() {
  if (w.over) return 'みんなで ぱん！';
  const id = guestOf(w);
  if (sq > 0.3) return 'むぎゅ！ おしてあげて';
  if (w.ph === 'gap') return w.i ? '' : 'ぱんやさんが あくよ';
  if (w.lock && w.ph === 'wait') return 'いちど はなしてね';
  if (w.ph === 'come') return 'だれか きたよ';
  if (w.ph === 'wait') return id === 'zou' ? 'あれ？ まっくら' : id === 'obake' || id === 'ari' ? 'あれ？ どこかな？' : 'だれかな？';
  const b = (GUESTS[id].at ?? [0.3, 0.58])[id === 'obake' ? 1 : 0];
  return id !== 'obake' || w.parts[0] > b ? TEXT[id] : 'あれ？ どこかな？';
}
let last = '';
function tell() {
  const text = words();
  if (text === last) return;
  last = text;
  $('say').textContent = text;
  if (text) $('live').textContent = text;
}

function finish() {
  app.classList.add('end');
  $('hint').hidden = true;
  sfx.party();
  setTimeout(() => {
    if (!w.over) return;
    $('again').hidden = false;
  }, 900);
  if (parent === window) return;
  const kids = said({ order: w.order, pinched: w.pinched, seed });
  let image;
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 960, height: 720 });
    party(q.getContext('2d'), w.order, 1);
    image = q.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: kids, kids, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}

/* ---- 動かす ---- */
let before = 0;
function tick(dt) {
  clock += dt;
  if (w.over) {
    ended += dt;
    return;
  }
  tapped = Math.max(0, tapped - dt);
  const moving = w.ph === 'come' || (w.ph === 'pass' && !w.stuck);
  if (moving) walk += dt;
  step(w, dt);
  sq = w.stuck && w.ph === 'pass' ? Math.min(1, sq + dt * 8) : Math.max(0, sq - dt * 6);
  if (moving) sfx.steps(guestOf(w), dt);
  for (const e of w.events.splice(0)) {
    if (e === 'over') finish();
    else sfx[e]?.(guestOf(w));
  }
  $('hint').classList.toggle('off', !(w.ph === 'wait' && !w.down && (w.i === 0 || w.t > 5 || tapped > 0) && guestOf(w) !== 'obake') && !(w.i === 0 && w.stuck && !w.down));
}
function frame(now) {
  const dt = Math.min(0.05, (now - before) / 1000 || 0);
  before = now;
  tick(dt);
  tell();
  draw();
  requestAnimationFrame(frame);
}

const down = (on) => {
  if (!on && w.down && w.ph === 'wait' && w.held < 0.4) tapped = 3;
  if (on) sfx.wake();
  w.down = on;
};
app.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  e.preventDefault();
  app.classList.remove('keys');
  app.focus({ preventScroll: true });
  try {
    app.setPointerCapture(e.pointerId);
  } catch {
    /* だいじょうぶ */
  }
  down(true);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) app.addEventListener(type, () => down(false));
app.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => down(false));
addEventListener('keydown', (e) => {
  app.classList.add('keys');
  if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || e.key === 'Escape') return;
  if (w.over) return;
  if (e.key.length === 1 || e.key === 'Enter' || e.key.startsWith('Arrow')) {
    e.preventDefault();
    down(true);
  }
});
addEventListener('keyup', () => down(false));
$('again').onclick = () => {
  begin();
  fit();
  app.focus({ preventScroll: true });
};
addEventListener('resize', fit);
begin();
fit();
document.fonts?.load("20px 'Kana'").catch(() => {});
requestAnimationFrame(frame);
/** 絵をたしかめるとき: ?kodomo=1&show=zou */
const ask = new URLSearchParams(location.search).get('show');
if (ask && GUESTS[ask]) w.order[0] = ask;
