import { FRIENDS, PINNED, SAID, STAGES, TITLE } from './stages.js';
import { LAG, cut, judge, lineAt, open, pin, pinSpot, rootY, shown, sway, tipOf, wob } from './logic.js';
import { INK, RED, TILE, face, fringe, hat, lipstick, photo, scissors, scrap } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'ato-go-miri';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---- 記録: 写真は、毛先の長さ（かわいたとき、mm）だけ ---- */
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
/** 13回のうしろに、たのまれた5人。記録の場所は別 */
const ALL = [...STAGES, ...FRIENDS];
const save = (() => {
  const d = { ...read(`${SLUG}:friends`), ...read(`${SLUG}:album`) };
  const pics = {};
  for (const s of ALL) {
    const p = d[s.id];
    if (Array.isArray(p?.len) && p.len.length === (s.n ?? 54) && p.len.every((v) => Number.isFinite(v) && v >= 0 && v < 130)) pics[s.id] = { len: p.len, grade: clamp(Math.floor(p.grade) || 0, 0, 3), ...(Number.isFinite(p.pin) && Math.abs(p.pin) <= 44 ? { pin: p.pin } : {}) };
  }
  return pics;
})();
sound.on = read(`${SLUG}:muted`) !== true;
const asked = () => STAGES.filter((s) => save[s.id]).length >= 3;
const friend = (s) => FRIENDS.includes(s);
const label = (s) => (friend(s) ? s.who : `${s.kid ? '娘 ' : ''}${s.age}歳　${s.when}`);
const free = (i) => i === 0 || !!save[STAGES[i].id] || !!save[STAGES[i - 1].id];
const nextUp = () => Math.max(0, STAGES.findIndex((s) => !save[s.id]));
const all = () => STAGES.every((s) => save[s.id]);
/** アルバムの1枚を、もとの前髪にもどす */
function kept(stage) {
  const g = open(stage);
  g.locks.forEach((l, i) => {
    l.len = save[stage.id].len[i] / (1 - l.s);
    l.cut = l.len < 90;
  });
  pin(g, save[stage.id].pin);
  return g;
}

/* ---- いまの1回 ---- */
let no = 0;
let g = null;
let V = { s: 2, x: 0, y: 0 };
let dpr = 1;
let now = 0;
let t = 0; // この回が始まってからの秒
let aim = 1; // ぬれぐあいの、向かう先
let seen = null; // 前にかわかしたときの毛先
let blade = { x: 40, y: 96 }; // 画面の px
let hold = false;
let finger = null;
let from = null; // 押した所
let armed = false;
let last = null; // 1つ前の刃（顔の上の mm）
let run = 0;
let snap = 0;
let bits = [];
let stuck = [];
let busy = 0; // かわかしている残り秒
let react = 0;
let told = '';
let was0 = ''; // くしゃみの前に出ていた言葉
let keys = new Set();
let ended = false;
let start = 0;
let lamp0 = { x: 0, y: 40 }; // スマホの明かりが照らす所（顔の上の mm）
let past = []; // 画面を鏡にした回の、少し前の場面
let fog = 0; // めがねをはずしている度合い
const tiny = document.createElement('canvas');

const touch = () => !matchMedia('(hover: hover)').matches;
function begin(i) {
  no = i;
  const stage = ALL[i];
  g = open(stage);
  t = busy = react = run = 0;
  aim = g.wet = 0;
  seen = null;
  hold = armed = ended = false;
  finger = last = null;
  past = [];
  fog = 0;
  lamp0 = { x: 0, y: 40 };
  bits = [];
  stuck = [];
  keys = new Set();
  start = stage.s ? 1.1 : 0;
  app.dataset.screen = 'play';
  app.toggleAttribute('data-dark', stage.twist === 'dark');
  $('sheet').hidden = $('end').hidden = true;
  $('where').textContent = `${stage.kid ? '娘 ' : ''}${stage.age}歳　${stage.when}の前`;
  if (stage.id === 'suki') $('where').textContent = `${stage.age}歳　${stage.when}`;
  if (friend(stage)) $('where').textContent = `${stage.who}の前髪`;
  tell(stage.say);
  layout();
  rest();
  buttons();
  teach();
  cv.focus({ preventScroll: true });
}
function tell(s) {
  if (told === s && $('say').textContent === s) return;
  told = s;
  $('say').textContent = s;
  if (s) $('live').textContent = s;
}
function buttons() {
  const st = g.stage;
  $('wetB').hidden = $('dryB').hidden = !st.s;
  $('wetB').disabled = busy > 0 || aim === 1;
  $('dryB').disabled = busy > 0 || aim === 0 || g.dries < 1;
  $('left').textContent = g.dries > 8 ? '' : `あと${g.dries}`;
  $('done').disabled = !g.snips || busy > 0;
  $('pinB').hidden = busy > 0 || aim === 1 || !g.snips || pinSpot(g) === null;
}
/** はじめの回だけ: 線の上を横になぞる。2回めは、かわかす所まで */
function teach() {
  FirstHand.hide();
  if (no === 0 && !save.nyuen && g.snips === 0) {
    const at = () => {
      if (app.dataset.screen !== 'play' || hold || g.snips) return null;
      return [-74, 74].map((x) => ({ x: V.x + x * V.s, y: V.y + lineAt(g.stage, clamp(x, -60, 60)) * V.s }));
    };
    FirstHand.show({ at, text: '線を横になぞる', label: () => ({ x: innerWidth / 2, y: V.y + 128 * V.s }) });
  } else if (no === 1 && !save.gakugei && g.dries === g.stage.dries && g.snips > 2 && !hold && t - run > 0.8) {
    FirstHand.show({ at: () => (app.dataset.screen === 'play' && !busy && aim === 1 && !hold ? $('dryB') : null), text: 'かわかして見る' });
  } else if (no === 1 && !save.gakugei && g.dries === g.stage.dries - 1 && seen && aim === 0 && !busy && judge(g).mean > 4) {
    FirstHand.show({ at: () => (app.dataset.screen === 'play' && !busy && aim === 0 && !hold ? $('wetB') : null), text: 'ぬらして、残りを切る' });
  }
}

/* ---- はさみ ---- */
const mirror = () => g.stage.twist === 'mirror';
/** 使っていないときの置き場所。顔にかからない所 */
function rest() {
  blade = { x: V.x + (touch() ? 46 : 84) * V.s, y: V.y + (touch() ? 150 : 84) * V.s };
}
/** なぞった所で切れる。スマホを鏡にした回は、左右が逆 */
function place(e) {
  const x = mirror() ? 2 * V.x - e.clientX : e.clientX;
  blade = { x, y: e.clientY };
}
/** 画面の点を、動いている顔の上の mm に */
const onFace = (p) => {
  const o = sway(g.stage, t);
  return { x: (p.x - V.x) / V.s - o.x, y: (p.y - V.y) / V.s - o.y };
};
cv.addEventListener('pointerdown', (e) => {
  if (!g || ended || finger !== null || busy > 0) return;
  sfx.wake();
  finger = e.pointerId;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* つかめなくても動く */
  }
  place(e);
  grab();
});
cv.addEventListener('pointermove', (e) => {
  if (!g || ended) return;
  if (finger === null ? e.pointerType === 'mouse' : e.pointerId === finger) place(e);
});
const lift = (e) => {
  if (e.pointerId !== finger) return;
  finger = null;
  release();
  if (e.pointerType !== 'mouse') rest();
};
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => {
  keys.clear();
  finger = null;
  release();
});
function grab() {
  hold = true;
  armed = false;
  from = { ...blade };
  last = onFace(blade);
}
function release() {
  if (hold && armed) run = t;
  hold = armed = false;
  last = null;
}
/** 毎コマ: 刃が通った所を切る。顔のほうが動いても切れる */
function snipping() {
  if (!hold || busy > 0) return;
  const p = onFace(blade);
  if (!armed) {
    // 高さを合わせているあいだは切らない。横へ動かしはじめたら、押した所から
    if (Math.abs(blade.x - from.x) < 8) {
      last = p;
      return;
    }
    armed = true;
  }
  const fell = cut(g, last, p);
  snap += Math.hypot(p.x - last.x, p.y - last.y);
  last = p;
  if (fell.length) {
    if (snap > 7) {
      snap = 0;
      sfx.snip();
    }
    for (const f of fell) {
      const x = f.lock.x;
      const y = rootY(x) + f.from;
      const l = f.to - f.from;
      if (l < 1.5) continue;
      if (l < 14 && stuck.length < 14 && wob(f.lock.no, g.snips) > 0.62) stuck.push({ x: clamp(x + 6 * wob(f.lock.no, 9), -46, 46), y: 98 + 16 * wob(f.lock.no, g.snips + 3), a: 1.5 * wob(f.lock.no, 4), l: Math.min(l, 7) });
      else bits.push({ x, y, l, a: 0, vx: 10 * wob(f.lock.no, 8), vy: 10, va: 2.4 * wob(f.lock.no, g.snips) });
    }
    buttons();
    if (aim === 1 && told.startsWith('あと')) tell('');
    if (aim === 0 && g.stage.s) tell('かわいた髪は、はさみから逃げる。');
    if (no === 0) {
      FirstHand.hide();
      if (g.locks.every((l) => l.cut)) tell('よければ「これで行く」。');
    }
  }
}

/* ---- ぬらす・かわかす ---- */
function wetten() {
  if (!g || busy > 0 || aim === 1) return;
  sfx.spray();
  aim = 1;
  release();
  FirstHand.hide();
  // かわかして見た長さから、あと何ミリ
  if (seen && g.stage.line) {
    const { mean } = judge(g);
    if (mean > 2) tell(`あと${Math.round(mean)}ミリだけ切る。`);
    else tell('');
  }
  buttons();
}
function blow() {
  if (!g || busy > 0 || aim === 0 || g.dries < 1) return;
  release();
  FirstHand.hide();
  g.dries -= 1;
  aim = 0;
  busy = 1.5;
  sfx.blow(true);
  tell('');
  buttons();
}
function dried() {
  sfx.blow(false);
  sfx.hop();
  seen = g.locks.map((l) => tipOf(l, 0));
  const { mean, off, shape } = judge(g);
  react = 1.6;
  if (!g.stage.line) return tell('');
  if (mean < -5) tell(`……線より${Math.round(-mean)}ミリ短い。`);
  else if (off < 3.2) tell('いいかも。');
  else if (mean > 2) tell(`まだ線より${Math.round(mean)}ミリ長い。`);
  else tell(shape === 'saw' && !g.stage.reach ? 'そろっていない。' : 'もうちょっと。');
}
$('wetB').onclick = wetten;
$('dryB').onclick = blow;
$('done').onclick = finish;
$('pinB').onclick = () => {
  if (!g || ended || busy > 0) return;
  pin(g, pinSpot(g));
  sfx.hop();
  react = 1.2;
  tell('短い所は、もう見えない。');
  buttons();
  cv.focus({ preventScroll: true });
};

addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !g || ended || !$('sheet').hidden) return;
  if (e.key === 'w' || e.key === 'W') return wetten();
  if (e.key === 'd' || e.key === 'D') return blow();
  if (e.target instanceof HTMLButtonElement) return;
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
  if (e.key === 'Enter' && !$('done').disabled) return finish();
  if (e.key === ' ' && !e.repeat && busy <= 0) {
    sfx.wake();
    grab();
  }
  keys.add(e.key);
});
addEventListener('keyup', (e) => {
  keys.delete(e.key);
  if (e.key === ' ' && finger === null) release();
});

/* ---- できあがり ---- */
const saidOf = (r) => {
  if (friend(g.stage)) return g.stage[r.grade >= 2 ? 'good' : 'bad'];
  const all = [g.pin !== undefined && r.grade >= 1 ? PINNED : SAID[r.shape]].flat();
  return all[no % all.length];
};
function finish() {
  if (!g || ended || !g.snips || busy > 0) return;
  ended = true;
  release();
  FirstHand.hide();
  sfx.blow(false);
  sfx.shutter();
  const st = g.stage;
  const r = judge(g);
  g.wet = aim = 0;
  const grade = st.line ? r.grade : 3;
  save[st.id] = { len: g.locks.map((l) => Math.round(shown(l, 0) * 10) / 10), grade, ...(g.pin === undefined ? {} : { pin: g.pin }) };
  const only = (list) => Object.fromEntries(list.filter((s) => save[s.id]).map((s) => [s.id, save[s.id]]));
  if (friend(st)) write(`${SLUG}:friends`, only(FRIENDS));
  else {
    write(`${SLUG}:album`, only(STAGES));
    write(`arcade:record:${SLUG}`, { label: `前髪の写真 ${STAGES.filter((s) => save[s.id]).length}枚`, updatedAt: Date.now() });
  }
  $('endTitle').textContent = st.line ? TITLE[grade] : '好きな前髪';
  $('endNote').textContent = st.line ? `線とのずれ 平均${r.off.toFixed(1)}ミリ${r.mean < -3 ? '（短い）' : r.mean > 3 ? '（長い）' : ''}` : `平均${Math.round(g.cutMm / g.locks.length)}ミリ切った`;
  const lines = $('endLines');
  lines.replaceChildren();
  const words = saidOf(r);
  const talk = friend(st) ? [[st.who, words]] : st.line ? [[st.who, words], ...(grade >= 2 && st.fine ? st.fine : st.after).map((x) => [...x])] : st.after;
  // 長く残ったのに「短い。」とは言わない
  if (st.ifLong && r.mean > 2) talk.find(([who]) => who === '娘')[1] = st.ifLong;
  talk.forEach(([who, s], k) => {
    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = who;
    const q = document.createElement('span');
    q.textContent = s;
    p.append(b, q);
    if (!calm) p.style.animationDelay = `${0.4 + k * 0.8}s`;
    lines.append(p);
  });
  const to = onward();
  $('on').textContent = to === null ? 'アルバムへ' : friend(st) ? '次の人へ' : ALL[to].kid ? '娘の番' : `${ALL[to].age}歳へ`;
  $('on').disabled = $('again').disabled = true;
  setTimeout(() => ($('on').disabled = $('again').disabled = false), 450);
  $('end').hidden = false;
  shoot();
  $('live').textContent = `${$('endTitle').textContent}。${$('endNote').textContent}。${lines.textContent}`;
  if (grade >= 2) sfx.win();
  else sfx.no();
  report(st, r, grade);
}
/** 白いふちの写真 */
function print(q, st, h, x, y, w, grade) {
  const b = w * 0.045;
  const ph = (w - b * 2) * 1.12;
  q.fillStyle = 'rgba(20,40,50,.2)';
  q.fillRect(x + w * 0.012, y + w * 0.018, w, ph + b * 4.4);
  q.fillStyle = '#ffffff';
  q.fillRect(x, y, w, ph + b * 4.4);
  photo(q, st, h, x + b, y + b, w - b * 2, ph, grade);
  q.fillStyle = INK;
  q.font = `400 ${b * 2}px 'Lip', sans-serif`;
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.fillText(label(st), x + w / 2, y + ph + b * 2.75);
}
const TALL = (1 - 0.09) * 1.12 + 0.045 * 4.4;
function shoot() {
  if ($('end').hidden || !g) return;
  const shot = $('shot');
  const wide = innerWidth >= innerHeight;
  shot.style.width = shot.style.height = '0px';
  const room = wide ? innerHeight - 40 : innerHeight - $('words').offsetHeight - 50;
  const w = Math.floor(Math.min(wide ? innerWidth * 0.44 : innerWidth - 48, room / (TALL + 0.04), 560));
  const h = Math.ceil(w * (TALL + 0.03));
  shot.width = Math.round((w + 10) * dpr);
  shot.height = Math.round(h * dpr);
  shot.style.width = `${w + 10}px`;
  shot.style.height = `${h}px`;
  const q = shot.getContext('2d');
  q.scale(dpr, dpr);
  print(q, g.stage, g, 0, 0, w, save[g.stage.id].grade);
}
function report(st, r, grade) {
  try {
    const text = `あと5ミリだけ切る（${friend(st) ? `たのまれた前髪 ${st.who}` : label(st).replace('　', ' ')}）\n${st.line ? `${TITLE[grade]}。線とのずれ 平均${r.off.toFixed(1)}ミリ\n${st.who}「${saidOf(r)}」` : '好きな前髪'}`;
    let image;
    try {
      const p = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
      const q = p.getContext('2d');
      q.fillStyle = TILE;
      q.fillRect(0, 0, 1280, 800);
      if (all() && no === STAGES.length - 1) STAGES.forEach((s, i) => print(q, s, kept(s), 24 + (i % 7) * 176 + (i > 6 ? 88 : 0), 130 + Math.floor(i / 7) * 280, 164, save[s.id].grade));
      else {
        q.translate(60, 34);
        q.rotate(-0.025);
        print(q, st, g, 0, 20, 580, grade);
        q.rotate(0.025);
        q.fillStyle = RED;
        q.textAlign = 'left';
        q.font = "400 76px 'Lip', sans-serif";
        q.fillText($('endTitle').textContent, 630, 270);
        q.fillStyle = INK;
        q.font = "400 38px 'Lip', sans-serif";
        const words = st.line ? saidOf(r) : st.after[0][1];
        q.fillText(st.line ? st.who : st.after[0][0], 634, 390);
        for (let i = 0; i < words.length; i += 14) q.fillText(words.slice(i, i + 14), 634, 446 + (i / 14) * 54);
      }
      image = p.toDataURL('image/jpeg', 0.86);
    } catch {
      /* 絵がなくても、字は送る */
    }
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
/** 次の年か、まだ写真のない次の人。なければ null で、アルバムへもどる */
const onward = () => {
  if (no < STAGES.length) return no + 1 < STAGES.length && !save[STAGES[no + 1].id] ? no + 1 : null;
  for (let k = 1; k < FRIENDS.length; k++) {
    const i = (no - STAGES.length + k) % FRIENDS.length;
    if (!save[FRIENDS[i].id]) return STAGES.length + i;
  }
  return null;
};
$('on').onclick = () => (onward() === null ? album() : begin(onward()));
$('again').onclick = () => begin(no);

/* ---- 絵 ---- */
function layout() {
  dpr = Math.min(2.5, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
  // 言葉の下からボタンの上までに、頭のてっぺんから、あごの下まで
  const top = 104;
  const room = innerHeight - top - 74;
  const s = Math.min(innerWidth / 178, room / 205);
  V = { s, x: innerWidth / 2, y: top + (room - 205 * s) * 0.25 + 52 * s };
}
addEventListener('resize', () => {
  if (app.dataset.screen !== 'play' || !g) return;
  layout();
  shoot();
});
function wall() {
  const [W, H] = [innerWidth, innerHeight];
  c.fillStyle = TILE;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = '#c9ebe2';
  c.lineWidth = 3;
  const q = Math.max(58, Math.min(W, H) / 7);
  c.beginPath();
  for (let x = (W / 2) % q; x < W; x += q) (c.moveTo(x, 0), c.lineTo(x, H));
  for (let y = 24; y < H; y += q) (c.moveTo(0, y), c.lineTo(W, y));
  c.stroke();
  // 鏡
  const w = Math.min(W - 12, V.s * 236);
  const top = 6;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect((W - w) / 2 - 2, top, w + 4, H, 30);
  c.fill();
  c.save();
  c.beginPath();
  c.roundRect((W - w) / 2 + 6, top + 8, w - 12, H, 24);
  c.fillStyle = '#e3f3ee';
  c.fill();
  c.clip();
  c.fillStyle = 'rgba(255,255,255,.5)';
  c.beginPath();
  c.moveTo(W / 2 + w * 0.2, 0);
  c.lineTo(W / 2 + w * 0.36, 0);
  c.lineTo(W / 2 - w * 0.2, H);
  c.lineTo(W / 2 - w * 0.36, H);
  c.fill();
  return () => c.restore();
}
function frame(ms) {
  requestAnimationFrame(frame);
  const sec = ms / 1000;
  const dt = Math.min(0.05, sec - now);
  now = sec;
  if (app.dataset.screen !== 'play' || !g || document.hidden || ended || !$('sheet').hidden) return;
  const was = sway(g.stage, t);
  t += dt;
  const moved = sway(g.stage, t);
  if (moved.sign && !was.sign) {
    sfx.sniff();
    was0 = told;
    tell('は……　は……');
  }
  if (moved.go && !was.go) {
    sfx.sneeze();
    tell(hold ? 'くしゅん！　あっ。' : 'くしゅん！');
  }
  // くしゃみのあとは、さっきまでの言葉にもどす
  if (was.go && !moved.go && told.startsWith('くしゅん')) tell(was0);
  // 矢印のはさみ
  const step = (keys.has('Shift') ? 26 : 72) * V.s * dt;
  const flip = mirror() ? -1 : 1;
  if (keys.has('ArrowLeft')) blade.x -= step * flip;
  if (keys.has('ArrowRight')) blade.x += step * flip;
  if (keys.has('ArrowUp')) blade.y -= step * 0.5;
  if (keys.has('ArrowDown')) blade.y += step * 0.5;
  blade.x = clamp(blade.x, V.x - 88 * V.s, V.x + 88 * V.s);
  if (start > 0 && t > start) {
    start = 0;
    wetten();
  }
  if (busy > 0) {
    busy -= dt;
    if (busy <= 0) {
      busy = 0;
      dried();
      buttons();
      if (no === 1) teach();
    }
  }
  react = Math.max(0, react - dt);
  g.wet += clamp(aim - g.wet, -dt * (calm ? 99 : 1.5), dt * (calm ? 99 : 2.2));
  snipping();
  if (no === 1 && aim === 1 && !(t % 0.5 > dt)) teach();

  const real = remember();
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const done = wall();
  const o = real?.o ?? moved;
  c.save();
  c.translate(V.x + o.x * V.s, V.y + o.y * V.s);
  c.scale(V.s, V.s);
  if (o.go) {
    c.translate(0, 90);
    c.scale(1, 0.94);
    c.translate(0, -90);
  }
  const p = onFace(blade);
  const near = hold && p.y > 64 && p.y < 100 && Math.abs(p.x) < 60;
  const r = react > 0 ? judge(g) : null;
  const sad = r && g.stage.line && r.mean < -5;
  face(c, g.stage.id, {
    look: p,
    shut: o.go || near ? 1 : 0,
    squeeze: o.go,
    bare: g.stage.twist === 'blur' && hold,
    wide: !!sad,
    brow: sad ? 1 : hold ? 0.5 : 0,
    mouth: o.sign ? 'ha' : o.go ? 'wave' : sad ? 'ah' : r && r.off < 3.2 ? 'happy' : hold ? 'flat' : 'calm',
  });
  for (const q of stuck) scrap(c, g.stage.id, q);
  c.save();
  if (busy > 0 && !calm) c.transform(1, 0, 0.05 * Math.sin(now * 38), 1, 0, 0);
  fringe(c, g, g.stage.id);
  hat(c, g.stage.id);
  c.restore();
  bits = bits.filter((q) => q.y < 260);
  for (const q of bits) {
    q.vy += 420 * dt;
    q.y += q.vy * dt;
    q.x += q.vx * dt;
    q.a += q.va * dt;
    scrap(c, g.stage.id, q);
  }
  // 線は、顔に合わせてかいてある
  if (g.stage.line) lipstick(c, (x) => lineAt(g.stage, x), { own: g.stage.own, faint: g.stage.id === 'dosokai' });
  // 前にかわかしたときの毛先
  if (seen && aim === 1) {
    drySeen();
  }
  c.restore();
  done();
  if (g.stage.twist === 'dark') dark(p, dt);
  if (busy > 0) dryer();
  else hands();
  if (g.stage.twist === 'blur') blurred(dt); // 刃も点線も、いっしょにぼやける
  if (real) real.back();
}
/** 前にかわかしたときの毛先。そのあと切った所は、もうちがうので消える */
function drySeen() {
  const at = seen.map((q, i) => ({ x: g.locks[i].x, y: q.y, ok: !g.locks[i].pin && rootY(g.locks[i].x) + shown(g.locks[i], 0) >= q.y - 0.6 }));
  const mean = (i) => {
    const q = at.slice(Math.max(0, i - 1), i + 2).filter((p) => p.ok);
    return q.reduce((a, b) => a + b.y, 0) / q.length;
  };
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  at.forEach((p, i) => {
    if (!p.ok) return;
    if (at[i - 1]?.ok) c.lineTo(p.x, mean(i));
    else c.moveTo(p.x, mean(i));
  });
  c.strokeStyle = INK;
  c.lineWidth = 3.4;
  c.stroke();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 1.7;
  c.stroke();
  const end = at.findLast((p) => p.ok);
  if (!end || at.filter((p) => p.ok).length < at.length / 3) return;
  c.font = "400 7px 'Lip', sans-serif";
  c.textAlign = 'right';
  c.textBaseline = 'middle';
  c.lineWidth = 2.6;
  c.strokeStyle = INK;
  c.fillStyle = '#ffffff';
  const text = 'かわくと、ここ';
  c.strokeText(text, 58, end.y + 7);
  c.fillText(text, 58, end.y + 7);
}
/** 画面を鏡にした回: 半秒前の髪と刃を、いまの場面のかわりに見せる。切れるのは、いまの所 */
function remember() {
  if (g.stage.twist !== 'lag') return null;
  past.push({ t, blade: { ...blade }, hold, armed, wet: g.wet, len: g.locks.map((l) => l.len), cut: g.locks.map((l) => l.cut), o: sway(g.stage, t) });
  while (past.length > 1 && past[1].t <= t - LAG) past.shift();
  const old = past[0];
  const live = past.at(-1);
  const set = (q) => {
    blade = { ...q.blade };
    hold = q.hold;
    armed = q.armed;
    g.wet = q.wet;
    g.locks.forEach((l, i) => ((l.len = q.len[i]), (l.cut = q.cut[i])));
  };
  set(old);
  return { o: old.o, back: () => set(live) };
}
/** 電球が切れた回: 明かりは、はさみのまわりだけ。指をはなしているあいだは、自分で左右を照らす */
function dark(p, dt) {
  const seek = hold || !touch() ? p : { x: 42 * Math.sin(t * 1.1), y: 46 };
  const k = calm ? 1 : Math.min(1, dt * 9);
  lamp0 = { x: lamp0.x + (seek.x - lamp0.x) * k, y: lamp0.y + (seek.y - lamp0.y) * k };
  const [x, y] = [V.x + lamp0.x * V.s, V.y + lamp0.y * V.s];
  const r = 52 * V.s;
  const q = c.createRadialGradient(x, y, r * 0.45, x, y, r);
  q.addColorStop(0, 'rgba(24,20,44,0)');
  q.addColorStop(1, 'rgba(24,20,44,.95)');
  c.fillStyle = q;
  c.fillRect(0, 0, innerWidth, innerHeight);
}
/** めがねをはずしている（切っている）あいだは、ぼやける。小さい写しを引きのばす（Safari には filter がない） */
function blurred(dt) {
  fog = clamp(fog + (hold ? dt : -dt) * (calm ? 99 : 5), 0, 1);
  if (!fog) return;
  const k = 6.5 * V.s * dpr;
  tiny.width = Math.max(8, Math.round(cv.width / k));
  tiny.height = Math.max(8, Math.round(cv.height / k));
  const q = tiny.getContext('2d');
  q.imageSmoothingQuality = 'high';
  q.drawImage(cv, 0, 0, tiny.width, tiny.height);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = fog;
  c.imageSmoothingQuality = 'high';
  c.drawImage(tiny, 0, 0, cv.width, cv.height);
  c.restore();
}
function dryer() {
  const s = V.s;
  c.save();
  c.translate(V.x + 74 * s, V.y + 6 * s);
  c.scale(-s, s);
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const u = calm ? 0.5 : (now * 2.2 + i * 0.27) % 1;
    c.moveTo(22 + u * 60, 16 + i * 11);
    c.lineTo(38 + u * 60, 18 + i * 12);
  }
  c.stroke();
  c.fillStyle = RED;
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.beginPath();
  c.roundRect(-12, 36, 20, 60, 7);
  c.fill();
  c.stroke();
  c.beginPath();
  c.roundRect(-34, 6, 54, 38, 17);
  c.fill();
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(14, 12, 9, 26, 3);
  c.fill();
  c.restore();
}
function hands() {
  const s = V.s;
  // ねらっている高さ
  if (hold) {
    c.strokeStyle = 'rgba(35,29,43,.75)';
    c.lineWidth = 1.5;
    c.setLineDash([5, 5]);
    c.beginPath();
    c.moveTo(V.x - 76 * s, blade.y);
    c.lineTo(V.x + 76 * s, blade.y);
    c.stroke();
    c.setLineDash([]);
    // いま切ると、ここの毛先が何ミリ短くなるか
    const p = onFace(blade);
    const l = g.locks.reduce((a, b) => (Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a));
    const mm = Math.round(rootY(l.x) + shown(l, g.wet) - p.y);
    if (!armed && mm > 0 && !l.pin) {
      c.font = `400 ${clamp(9 * s, 18, 30)}px 'Lip', sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 6;
      c.strokeStyle = '#ffffff';
      c.fillStyle = INK;
      const [x, y] = [clamp(blade.x, V.x - 62 * s, V.x + 62 * s), blade.y - 15 * s];
      c.strokeText(`${mm}ミリ`, x, y);
      c.fillText(`${mm}ミリ`, x, y);
    }
  }
  c.save();
  c.translate(blade.x, blade.y);
  c.scale(s * 0.86, s * 0.86);
  scissors(c, armed ? 0.5 + 0.5 * Math.cos(snap * 0.9) : hold ? 1 : 0.7, touch());
  c.restore();
}

/* ---- 重ねて出す紙 ---- */
function card(html, wide = false) {
  $('card').className = wide ? 'wide' : '';
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('[data-close]')?.focus({ preventScroll: true });
}
function album() {
  const n = STAGES.length;
  const frame = (st, i, name, said) => `<button class="pic" data-i="${i}"${i >= n || free(i) ? '' : ' disabled'} aria-label="${said}。${save[st.id] ? 'もう一度切る' : 'まだ'}"><canvas></canvas><span>${name}</span></button>`;
  const more = asked()
    ? `<h3>たのまれた前髪</h3><div class="album friends">${FRIENDS.map((s, k) => frame(s, n + k, s.tag, s.who)).join('')}</div>`
    : '<p class="soon">写真が3枚になると、前髪をたのまれます。</p>';
  card(`<h2 id="cardTitle">${all() ? 'わたしの前髪' : 'アルバム'}</h2><div class="album">${STAGES.map((s, i) => frame(s, i, `${s.kid ? '娘 ' : ''}${s.age}歳`, label(s))).join('')}</div>${more}<button class="btn" data-close>とじる</button>`, true);
  // できあがりの画面から来たときは、とじたら、はじめの画面へ
  if (ended) $('card').querySelector('[data-close]').onclick = title;
  const box = $('card').querySelector('.album');
  // 全部が1画面に入る列の数。たのまれた5枚は、下に1列
  const W = Math.min(1000, innerWidth - 28);
  const tall = (cols) => (Math.min(150, (W - 8 * (cols - 1)) / cols) - 10) * 1.12 + 34;
  let cols = 2;
  for (cols = 2; cols < n; cols++) {
    const under = asked() ? tall(Math.max(5, cols)) + 40 : 30;
    if (Math.ceil(n / cols) * tall(cols) <= innerHeight - 160 - under) break;
  }
  const cell = Math.min(150, Math.floor((W - 8 * (cols - 1)) / cols));
  const five = Math.min(cell, Math.floor((W - 32) / 5));
  box.style.setProperty('--cols', cols);
  box.style.setProperty('--cell', `${cell}px`);
  const fbox = $('card').querySelector('.friends');
  fbox?.style.setProperty('--cols', 5);
  fbox?.style.setProperty('--cell', `${five}px`);
  $('card').querySelectorAll('[data-i]').forEach((b) => {
    const i = Number(b.dataset.i);
    const s = ALL[i];
    const w = (i < n ? cell : five) - 10;
    const p = b.querySelector('canvas');
    p.width = Math.round(w * dpr);
    p.height = Math.round(w * 1.12 * dpr);
    const q = p.getContext('2d');
    q.scale(dpr, dpr);
    if (save[s.id]) photo(q, s, kept(s), 0, 0, w, w * 1.12, save[s.id].grade);
    else {
      q.fillStyle = '#d5ebe5';
      q.fillRect(0, 0, w, w * 1.12);
    }
    b.onclick = () => (save[s.id] ? look(i) : begin(i));
  });
}
/** アルバムの1枚を大きく見る */
function look(i) {
  const s = ALL[i];
  card(`<h2 id="cardTitle">${s.line ? TITLE[save[s.id].grade] : '好きな前髪'}</h2><canvas id="big" role="img" aria-label="${label(s)}の写真"></canvas><div class="row"><button class="btn main" id="back">アルバムへ</button><button class="btn" id="recut">切りなおす</button></div>`);
  const p = $('big');
  const w = Math.floor(Math.min($('card').clientWidth - 6, (innerHeight - 190) / (TALL + 0.03), 440));
  const h = Math.ceil(w * (TALL + 0.03));
  p.width = Math.round((w + 6) * dpr);
  p.height = Math.round(h * dpr);
  p.style.width = `${w + 6}px`;
  p.style.height = `${h}px`;
  const q = p.getContext('2d');
  q.scale(dpr, dpr);
  print(q, s, kept(s), 0, 0, w, save[s.id].grade);
  $('back').onclick = album;
  $('recut').onclick = () => begin(i);
  $('back').focus({ preventScroll: true });
}
$('goAlbum').onclick = album;
$('goHelp').onclick = () =>
  card('<h2 id="cardTitle">遊び方</h2><ul><li>髪の上を横になぞると、なぞった高さで切れます。点線がいま切っている高さです。</li><li>かわいたときの毛先が口紅の線にそろえば成功。</li><li>ぬれた髪は長く見えます。線より下で切って、かわかして、残りを切る。白い線は前にかわかしたときの毛先です。</li><li>1か所だけ短くなりすぎたら、1回だけ髪どめでかくせます。</li><li>かわいたまま切ると、髪がはさみから逃げて、ばらばらになります。</li><li class="keys">キーボード：矢印ではさみ（Shift でゆっくり）、スペースを押しながら左右で切る、W でぬらす、D でかわかす、Enter で「これで行く」。</li></ul><button class="btn" data-close>とじる</button>');
$('go').onclick = () => {
  sfx.wake();
  if (all()) album();
  else begin(nextUp());
};
function title() {
  app.dataset.screen = 'title';
  g = null;
  sfx.blow(false);
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const i = nextUp();
  $('goNote').textContent = all() ? '' : i ? `${STAGES[i].kid ? '娘の番' : `${STAGES[i].age}歳から`}` : '';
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
dpr = Math.min(2.5, devicePixelRatio || 1);
title();
document.fonts?.load("400 40px 'Lip'", '前').catch(() => {});
requestAnimationFrame(frame);
