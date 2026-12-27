import { CREAM, NAVY, PAPER, RED, SANS, WOOD, at, baby, canvasOf, cut, dashes, dog, edge, grandpa, home as drawHome, modes, print, tanuki, thief, town, walkers, wave, word } from './draw.js';
import { said } from './diary.js';
import { firstNight } from './first.js';
import { DT, FAR, H, LAMPS, NEAR, NIGHTS, NOISY, W, blame, clap, ifNow, dateOf, hears, hourOf, nightOf, open, pauses, ringOf, step, marksOf } from './logic.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'yomawari';
const KEY = `${SLUG}:nights`;
const KIDS = new URLSearchParams(location.search).get('kodomo') === '1';
const app = $('app');
const cv = $('town');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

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
  const d = read(KEY) ?? {};
  return {
    nights: (Array.isArray(d.nights) ? d.nights : []).slice(0, 80).map((n) => ({ won: n?.won === true, clean: n?.clean === true, best: num(n?.best), tries: num(n?.tries) })),
    put: d.put === true,
    soft: d.soft === true,
    // もう言ったこと（前から遊んでいる人は、行った夜のぶん）
    told: Array.isArray(d.told) ? d.told : [...new Set((Array.isArray(d.nights) ? d.nights : []).flatMap((n, i) => (n?.won || n?.tries ? [...nightOf(i).fresh, 'twin', 'bark', 'lamp'] : [])))],
  };
})();
const before = read(`${SLUG}:save`) ?? {}; // 前の「夜回り」（まねして打つ、リズムのゲーム）の記録。消さない
const night = (i) => save.nights[i] ?? { won: false, clean: false, best: 0, tries: 0 };
/** 友だちの挑戦状（src/lib/chousen.ts）が、どの夜のものか。まだ行っていなくても、そこから始まる */
const dared = (() => {
  try {
    const i = Number(/^#tomo=-?\d+s(\d+)/.exec(parent.location.hash)?.[1] ?? -1);
    return i < 14 ? i : -1;
  } catch {
    return -1;
  }
})();
let answered = dared < 0;
const isOpen = (i) => i === 0 || i === dared || night(i).won || night(i - 1).won || night(i - 1).tries >= 3;
const wins = () => save.nights.filter((n) => n?.won).length;
const lastWon = () => save.nights.reduce((a, n, i) => (n?.won ? i : a), -1);
function keep() {
  if (KIDS) return;
  for (let i = 0; i < save.nights.length; i++) save.nights[i] ??= night(i);
  write(KEY, save);
  if (!wins()) return;
  const clean = save.nights.filter((n) => n.clean).length;
  write(`arcade:record:${SLUG}`, { label: `${dateOf(lastWon())}の夜まで回った・花丸 ${clean}`, updatedAt: Date.now() });
}
sound.on = KIDS || (read(`${SLUG}:muted`) ?? before.muted) !== true;

/* ---- いまの夜 ---- */
let no = 0;
let w = open(nightOf(0), 1, { kids: KIDS });
let on = false; // 回っている
let clock = 0;
let acc = 0;
let lift = 0;
let hit = 0;
let quake = 0;
let feet = 0;
let words = [];
let steps = []; // 足あと
let tell = { text: '', t: 0 };
let closing = 0;
let lampShake = 0;
let ended = null;
let inRing = false;
let first = null; // はじめての人の、さいしょの2けん（first.js）
let tags = []; // 町の中に出す札 { text, at, sec, hand }
let by = matchMedia('(pointer: coarse)').matches ? 'tap' : 'click';

const seedNow = () => Math.floor(Math.random() * 1e6) + 1;
function set(i, seed = seedNow()) {
  no = i;
  w = open(nightOf(i), seed, { kids: KIDS });
  on = false;
  ended = null;
  words = [];
  steps = [];
  closing = 0;
  lift = hit = quake = acc = 0;
  first = null;
  tags = [];
  tell = { text: '', t: 0 };
  app.dataset.screen = 'play';
  $('where').textContent = `${dateOf(i)}${i === 6 ? ' 大みそか' : 'の夜'}`;
  layout();
  hud();
}
const LAMP = '<svg viewBox="0 0 20 26" aria-hidden="true"><path class="cap" d="M6 1h8v3H6zM6 22h8v3H6z"/><path class="body" d="M10 3.5c5 0 7.4 4 7.4 9.5s-2.4 9.5-7.4 9.5S2.6 18.5 2.6 13 5 3.5 10 3.5z"/><path class="rib" d="M3.5 9h13M2.8 13h14.4M3.5 17h13"/></svg>';
function hud() {
  if (KIDS) return;
  if ($('lamps').childElementCount !== LAMPS) $('lamps').innerHTML = LAMP.repeat(LAMPS);
  [...$('lamps').children].forEach((q, i) => q.classList.toggle('out', i >= w.lamps));
  $('lamps').setAttribute('aria-label', `ちょうちん、あと${Math.max(0, w.lamps)}つ`);
  // 火の出るものがもう何もないと、夜はそこで朝になる
  $('clock').textContent = w.won ? hourOf({ ...w, t: w.night.len }) : hourOf(w);
  $('score').textContent = `${w.score}点`;
}

/* ---- 画面の大きさ ---- */
let V = {};
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  const sw = vw > vh * 1.05;
  const side = !KIDS && sw && vw > vh * 1.7; // 横長のスマホ: 左に札、右に町
  const top = KIDS ? 10 : side ? 4 : 106; // いちばん上の段の火が時計にかくれないように
  const foot = KIDS ? 10 : side ? 4 : 38;
  const [lw, lh] = sw ? [H, W] : [W, H];
  const left = side ? Math.max(190, vw - ((vh - 8) / lh) * lw - 24) : 0;
  const s = Math.min((vw - left - (sw ? 12 : 0)) / lw, (vh - top - foot) / lh);
  V = { sw, side, px, w: cv.width, h: cv.height, s: s * px, ox: (left + (vw - left - lw * s) / 2) * px, oy: (top + Math.max(0, (vh - top - foot - lh * s) / 2)) * px, vw, vh };
  app.classList.toggle('side', side);
  app.style.setProperty('--left', `${left}px`);
  V.layers = modes.map((m) => {
    const l = canvasOf(V.w, V.h);
    town(l.getContext('2d'), V, m);
    return l;
  });
}
addEventListener('resize', () => {
  if (app.dataset.screen === 'play') layout();
});

/* ---- 起きたこと ---- */
function pop(x, y, text, size, color = NAVY, back = PAPER, life = 1.1) {
  for (const q of words) if (q.t < 0.6 && Math.abs(q.x - x) < 40 && Math.abs(q.y - y) < 14) y = q.y - 16;
  words.push({ x, y, text, size, color, back, life, t: 0, tilt: (Math.random() - 0.5) * 0.2 });
  if (words.length > 9) words.shift();
}
const say = (text, sec = 2.6) => (tell = { text, t: sec });
const announce = (text, sec) => {
  say(text, sec);
  $('live').textContent = text;
};
const WHO = { hyou: '輪の中に赤ちゃんがいた', inu: '犬の声で赤ちゃんが起きた', aka: '泣き声でとなりの赤ちゃんも起きた', tanu: 'たぬきの音で赤ちゃんが起きた' };
function hurt(text) {
  say(text);
  lampShake = 1;
  quake = Math.max(quake, 0.7);
  $('live').textContent = `${text}。ちょうちん、あと${w.lamps}つ`;
  hud();
}
function hear(e) {
  switch (e.k) {
    case 'clap':
      first?.clapped();
      sfx.clap((e.root.r - NEAR) / (FAR - NEAR));
      hit = 1;
      quake = Math.max(quake, (e.root.r / FAR) * 0.5);
      break;
    case 'keshita':
      sfx.hai(e.n);
      pop(e.x, e.y - 34, first ? 'はーい' : `+${e.pts}`, 15 + Math.min(14, Math.sqrt(e.pts) * 0.62), e.pts > 200 ? RED : NAVY);
      if (e.n === 1 && !save.put) {
        save.put = true;
        keep();
      }
      if (e.n >= 3) quake = 1;
      hud();
      break;
    case 'nige':
      sfx.nige();
      pop(e.x, e.y - 26, `ひゃっ +${e.pts}`, 15 + Math.min(14, Math.sqrt(e.pts) * 0.62), e.pts > 200 ? RED : NAVY);
      hud();
      break;
    case 'hee':
      sfx.hee();
      pop(e.h.x, e.h.y - 38, 'へえ？', 18);
      say('耳が遠い。もう1回きかせる');
      break;
    case 'wan':
      sfx.wan();
      pop(e.h.x, e.h.y - 26, 'ワン！', 20, WOOD, NAVY);
      meet('bark', '犬の声もまわりにとどく', e.h, 3.4);
      break;
    case 'naku':
      sfx.naku();
      pop(e.h.x, e.h.y - 32, 'おぎゃあ', 20, RED);
      if (first) first.cried(e.h);
      else hurt(WHO[e.by] ?? WHO.hyou);
      break;
    case 'zero':
      pop(e.root.x, e.root.y - 44, `いまの点は取り消し −${e.root.pts}`, 17, RED, PAPER, 2);
      hud();
      break;
    case 'muda':
      // だれの役にも立たなかった1回。町の人の声が、だんだん大きくなる
      if (first || (e.root.woke && e.noise < NOISY)) break;
      sfx.hee();
      pop(e.h.x, e.h.y - 34, ['', 'ん？', 'うるさいな', 'こらっ！'][e.noise], [0, 17, 20, 27][e.noise], e.noise < NOISY ? NAVY : RED, PAPER, 1.3);
      if (e.noise >= NOISY) hurt('むだに打ってしかられた');
      break;
    case 'munya':
      sfx.munya();
      pop(e.h.x, e.h.y - 32, 'ぎりぎり +50', 15);
      hud();
      break;
    case 'boya':
      sfx.boya();
      pop(e.h.x, e.h.y - 32, 'ぼや', 22, RED);
      hurt('火に まにあわなかった');
      break;
    case 'nusumu':
      sfx.nusumu();
      pop(e.h.x, e.h.y - 32, 'ぬすまれた', 18, RED);
      hurt('どろぼうに入られた');
      break;
    case 'kemuri':
      if (e.h.fire?.mimi) meet('mimi', NEW.mimi, e.h, 5);
      break;
    case 'doro':
      sfx.doro();
      meet('doro', NEW.doro, w.thief.at(-1), 5);
      break;
    case 'okuri':
      sfx.okuri((e.r - NEAR) / (FAR - NEAR));
      pop(e.x + 12, e.y - 46, 'カチ', 20, WOOD, NAVY);
      break;
    case 'kane':
      sfx.kane();
      say('かねが鳴った。いま、赤ちゃんは起きない', 4.6);
      break;
    case 'lit':
      sfx.hai(1 + (w.put % 6));
      break;
    case 'over':
      closing = e.won ? 1.1 : 1.5;
      if (e.won) sfx.win();
      else sfx.lose();
      break;
  }
}
const drain = () => {
  for (const e of w.events.splice(0)) hear(e);
};

/* ---- 打つ ---- */
const can = () => app.dataset.screen === 'play' && on && !w.over && $('sheet').hidden;
let finger = null;
function press(id) {
  sfx.wake();
  if (!can() || finger !== null) return;
  finger = id;
  w.hold = true;
}
function release(id, go = true) {
  if (finger !== id) return;
  finger = null;
  const soft = w.held > 0.4;
  w.hold = false;
  if (!go || !can()) return;
  if (soft && !save.soft) {
    save.soft = true;
    keep();
  }
  clap(w);
  drain();
}
cv.addEventListener('pointerdown', (e) => {
  by = e.pointerType === 'touch' ? 'tap' : 'click';
  press(e.pointerId);
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
});
cv.addEventListener('pointerup', (e) => release(e.pointerId));
cv.addEventListener('pointercancel', (e) => release(e.pointerId, false));
const onButton = () => document.activeElement?.tagName === 'BUTTON';
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !KIDS) {
    if (!$('sheet').hidden) closeSheet();
    else if (app.dataset.screen === 'play') goHome();
    return;
  }
  if ((e.key === 'm' || e.key === 'M') && !KIDS) return toggleSound();
  if (e.key === ' ' || e.key === 'Enter' || (KIDS && e.key.length === 1)) {
    if (KIDS && ended) return again();
    if (onButton() || app.dataset.screen !== 'play') return;
    e.preventDefault();
    by = 'key';
    if (!e.repeat) press('key');
  }
});
addEventListener('keyup', () => release('key'));

/* ---- 1コマ ---- */
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (app.dataset.screen !== 'play') return;
  clock += dt;
  if (on && $('sheet').hidden) {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (first) first.step();
      else if (!w.over) step(w);
    }
    drain();
    if (first?.done) dusk();
    walkOn(dt);
    if (closing > 0 && (closing -= dt) <= 0) finish();
  }
  lift += ((w.hold ? 1 : 0) - lift) * Math.min(1, dt * 18);
  hit = Math.max(0, hit - dt * 3.4);
  quake = Math.max(0, quake - dt * 2.6);
  lampShake = Math.max(0, lampShake - dt * 2);
  tell.t -= dt;
  for (const q of words) q.t += dt;
  words = words.filter((q) => q.t < q.life);
  if (showing && showing === tags[0] && (tags[0].sec -= dt) <= 0) tags.shift();
  paint();
  teach();
  if (ended?.base) reel(dt);
}
function walkOn(dt) {
  if (w.hold || w.over || first?.halt) return;
  feet += dt;
  if (feet < 0.5) return;
  feet = 0;
  const k = steps.length ? !steps[steps.length - 1].k : true;
  steps.push({ x: w.pos.x, y: w.pos.y, ux: w.pos.ux, uy: w.pos.uy, k });
  if (steps.length > 90) steps.shift();
  sfx.step(k);
  hud();
}
/** 画面の下の1行。なぜそうなったか。 */
function teach() {
  if (KIDS) return;
  const text = tell.t > 0 ? tell.text : '';
  if ($('say').textContent !== text) $('say').textContent = text;
  label(on && !w.over ? now() : null);
}

/* ---- 町の中の札。いま要ることを1つだけ、その場所のそばに ---- */
const DO = { tap: ['タップで打つ', 'おしたままで'], click: ['クリックで打つ', 'おしたままで'], key: ['スペースキーで打つ', 'スペースをおしたままで'] };
const lines = () => ({
  grow: 'だまっていると、輪が広がる',
  again: 'だまると、また広がる',
  clap: `とどいた。${DO[by][0]}`,
  hold: `${DO[by][1]}、赤ちゃんをよける`,
  shrink: `${DO[by][1]}、赤ちゃんをよける`,
  release: 'はなすと、打つ',
  cry: '起きて泣くと、ちょうちんが1つ消える',
});
let showing = null;
/** いま出す札 */
function now() {
  if (first) return first.line(lines());
  while (tags[0]?.at.run) tags.shift(); // 逃げたどろぼう
  if (tags.length) return tags[0].at.x < 4 || tags[0].at.x > W - 4 ? null : tags[0]; // まだ町の外なら、待つ
  if (save.soft || no > 1 || w.lull) return null;
  // 火といっしょに赤ちゃんも入った。長押しをまだ知らない人へ
  const q = ringOf(w);
  const inside = w.houses.filter((h) => hears(q, h));
  return inside.some((h) => h.fire) && inside.some((h) => h.kind === 'aka' && h.awake <= 0) ? { text: lines().hold, hand: w.hold ? '' : 'hold' } : null;
}
/** はじめて出たものを、1回だけ言う。at: 家・どろぼうなど x, y のあるもの、または画面の部品 */
function meet(k, text, at, sec = 4) {
  if (KIDS || first || save.told.includes(k)) return;
  save.told.push(k);
  keep();
  tags.push({ text, at, sec });
}
const NEW = { inu: '犬。聞こえると、ほえる', mimi: '耳が遠い。2回聞かせる', doro: 'どろぼう。音で逃げる', tanu: 'たぬき。同じ音を打ちかえす' };
/** 夜のはじめ。町にもういるものと、風 */
function intro() {
  const n = w.night;
  const dog = w.houses.find((h) => h.kind === 'inu');
  if (dog) meet('inu', NEW.inu, dog);
  if (w.tanu) meet('tanu', NEW.tanu, w.tanu);
  if (n.kaze && !save.told.includes('kaze')) {
    save.told.push('kaze');
    keep();
    announce('今夜は北風。輪が風に流される', 5);
  } else if (no >= NIGHTS.length) announce(`今夜は${['inu', 'mimi', 'doro', 'kaze', 'tanu'].filter((k) => n[k]).map((k) => NOTE[k][0]).join('・')}`, 3.2);
}
/** 2けん、すんだ。ここから25日の夜 */
function dusk() {
  w = first.night(seedNow());
  first = null;
  hud();
  announce('ちょうちんが5つ消える前に朝5時まで', 4.5);
}
function label(q) {
  const el = $('tag');
  const text = q?.text ?? '';
  showing = q;
  app.classList.toggle('early', Boolean(first));
  if (el.textContent !== text) {
    el.textContent = text;
    if (text) $('live').textContent = text;
  }
  if (!text) return;
  const vw = innerWidth;
  const half = el.offsetWidth / 2 + 8;
  const high = el.offsetHeight;
  const spot = q.at ?? q.house ?? w.pos;
  let x;
  let y;
  let under = true; // 札が指すものの下にある
  if (spot.getBoundingClientRect) {
    const r = spot.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.bottom + 10;
  } else {
    const [px, py] = at(V, spot.x, spot.y);
    const s = V.s / V.px;
    x = px / V.px;
    y = py / V.px;
    under = spot === w.pos ? y + 60 * s + high + 14 < innerHeight : y - 48 * s - high < (V.side ? 4 : 90);
    if (spot === w.pos) {
      // 火のある家と赤ちゃんには、かぶせない
      const hides = (top) => w.houses.some((h) => {
        if (!h.fire && h.kind !== 'aka') return false;
        const [hx, hy] = at(V, h.x, h.y).map((q) => q / V.px);
        return Math.abs(hx - x) < half + 20 * s && hy > top - 30 * s && hy < top + high + 26 * s;
      });
      if (hides(y + 60 * s + 8) && y - 44 * s - high - 8 > (V.side ? 4 : 90) && !hides(y - 44 * s - high - 8)) under = false;
    }
    y += under ? (spot === w.pos ? 60 : 26) * s + 8 : -44 * s - high - 8;
  }
  const left = Math.max(half + (V.side && !spot.getBoundingClientRect ? $('stat').offsetWidth : 0), Math.min(vw - half, x));
  el.classList.toggle('under', under);
  el.style.setProperty('--tail', `${Math.max(-half + 28, Math.min(half - 28, x - left))}px`);
  el.style.transform = `translate(${Math.round(left)}px, ${Math.round(Math.min(innerHeight - high - 6, y))}px) translateX(-50%)`;
}

function paint() {
  const c = cx;
  const jolt = calm.matches ? 0 : quake * 5 * V.px;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const jx = Math.sin(clock * 83) * jolt;
  const jy = Math.cos(clock * 71) * jolt * 0.7;
  c.drawImage(V.layers[0], 0, 0);
  c.translate(jx, jy);
  prints(c, '#b4c0dc');
  const rows = w.houses.slice().sort((a, b) => (V.sw ? a.x - b.x : a.y - b.y));
  for (const h of rows) drawHome(c, V, modes[0], w, h, clock);
  // 打った音が通りすぎるまで、前の輪は残る
  for (const s of w.sounds) {
    if (s.by !== 'hyou' || s.delay > 0) continue;
    const [x, y] = at(V, s.x, s.y);
    flip(c, rows, () => {
      c.arc(x, y, s.max * V.s, 0, 7);
      c.moveTo(x + s.r * V.s, y);
      c.arc(x, y, s.r * V.s, 0, 7, true);
    });
  }
  // いま打てば届くところ
  if (on && !w.over) {
    const q = ringOf(w);
    const [x, y] = at(V, q.x, q.y);
    const r = q.r * V.s;
    const bad = !KIDS && !w.lull && w.houses.some((h) => h.kind === 'aka' && h.awake <= 0 && hears(q, h));
    if (bad && !inRing) navigator.vibrate?.(12);
    inRing = bad;
    edge(c, x, y, r, V.s, clock, NAVY);
    flip(c, rows, () => c.arc(x, y, r, 0, 7), [x, y, r]);
    // ふち
    c.strokeStyle = bad ? RED : WOOD;
    c.lineWidth = (bad ? 2.6 : 1.8) * V.s;
    c.setLineDash([9 * V.s, 5 * V.s]);
    c.lineDashOffset = -clock * 12 * V.s;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.stroke();
    c.setLineDash([]);
    // いま打つと何点か。輪のてっぺんに
    if (!KIDS && !first && !w.lull) {
      const pts = bad ? 0 : ifNow(w);
      const size = 14 * V.px * Math.max(1, Math.min(1.5, V.s / V.px / 1.3));
      if (bad || pts) word(c, Math.max(size * 5, Math.min(V.w - size * 5, x)), Math.max(112 * V.px, y - r), bad ? '赤ちゃんがいる' : `いま打つと +${pts}`, size, bad ? RED : NAVY, PAPER);
    }
  }
  for (const s of w.sounds) {
    if (s.delay > 0) continue;
    const [x, y] = at(V, s.x, s.y);
    wave(c, x, y, s.r * V.s, s.max * V.s, V.s, s.by);
  }
  for (const q of w.thief) {
    const [x, y] = at(V, q.x, q.y);
    const flipX = V.sw ? q.run > 0 : q.run ? q.left : !q.left;
    thief(c, x, y - 6 * V.s, V.s * 1.15, flipX, q.run, clock);
  }
  walkers(c, V, w.pos.x, w.pos.y, 1, lift, hit, clock, on && !w.hold && !w.over && !first?.halt);
  if (KIDS ? w.claps.length < 2 && on : showing?.hand && by !== 'key') poke(c, showing?.hand === 'hold');
  for (const q of words) {
    const [x, y] = at(V, q.x, q.y);
    const u = q.t / q.life;
    const grow = u < 0.12 ? 0.6 + (u / 0.12) * 0.55 : u < 0.22 ? 1.15 - ((u - 0.12) / 0.1) * 0.15 : 1;
    const size = q.size * V.px * Math.max(1, Math.min(1.5, V.s / V.px / 1.3)) * grow;
    const half = (q.text.length * size) / 2;
    word(c, Math.max(half, Math.min(V.w - half, x)), y - u * 14 * V.s, q.text, size, q.color, q.back, u > 0.75 ? (1 - u) * 4 : 1, q.tilt);
  }
  snow(c);
  if (w.over && !w.won) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = `rgba(20,32,74,${Math.min(0.7, (1.5 - closing) * 0.55)})`;
    c.fillRect(0, 0, V.w, V.h);
  }
}
/** 切りぬいた形の中だけ、裏返しの町をかく。 */
function flip(c, rows, shape, ring) {
  c.save();
  c.beginPath();
  shape();
  c.clip('evenodd');
  c.drawImage(V.layers[1], 0, 0);
  if (ring) dashes(c, ...ring, V.s, clock);
  prints(c, '#4a5fa8');
  for (const h of rows) drawHome(c, V, modes[1], w, h, clock);
  c.restore();
}
function prints(c, color) {
  c.fillStyle = color;
  for (const q of steps) {
    const side = q.k ? 3 : -3;
    const [x, y] = at(V, q.x - q.uy * side, q.y + q.ux * side);
    c.beginPath();
    c.ellipse(x, y + 12 * V.s, 1.8 * V.s, 1.8 * V.s, 0, 0, 7);
    c.fill();
  }
}
const flakes = Array.from({ length: 46 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, v: 0.03 + ((i * 7) % 10) * 0.004, l: 3 + (i % 4) }));
function snow(c) {
  const [bx, by] = V.sw ? [w.kaze.y, w.kaze.x] : [w.kaze.x, w.kaze.y];
  const blow = bx || by;
  c.fillStyle = '#8fa2cf';
  const k = calm.matches ? 0 : clock;
  for (const f of flakes) {
    const vx = bx * 0.34;
    const vy = blow ? by * 0.34 + (by ? 0 : 0.05) : f.v;
    const x = (((f.x + k * vx) % 1) + 1) % 1;
    const y = (((f.y + k * vy) % 1) + 1) % 1;
    cut(c, x * V.w, y * V.h, Math.atan2(vy, vx || 0.012), (blow ? f.l * 2.6 : f.l) * V.s, 0.7 * V.s);
  }
}
/** 押す指。hold なら、押したまま。 */
function poke(c, hold) {
  const u = hold ? (clock * 0.42) % 1 : (clock * 0.9) % 1;
  const down = hold ? u > 0.2 && u < 0.92 : u > 0.45 && u < 0.7;
  const [x, y] = at(V, w.pos.x + 26, w.pos.y + 30);
  c.save();
  c.translate(x, y + (down ? 0 : 7 * V.s));
  c.scale(V.s * 1.5, V.s * 1.5);
  if (down) {
    c.strokeStyle = RED;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, hold ? 15 - 8 * ((u - 0.2) / 0.72) : 9, 0, 7);
    c.stroke();
  }
  c.fillStyle = CREAM;
  c.strokeStyle = NAVY;
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(-3.4, 0, 6.8, 17, 3.4);
  c.roundRect(-8, 11, 16, 14, 5);
  c.stroke();
  c.fill();
  c.restore();
}

/* ---- 札（遊び方、夜の一覧、終わりのこと） ---- */
const NOTE = {
  hi: ['火の消しわすれ', '輪の中に入れて打つと、起きて消してくれる'],
  aka: ['赤ちゃん', '輪の中に入れて打つと、起きて泣く'],
  inu: ['犬', '聞こえると、ほえる。その声もまわりの家にとどく'],
  mimi: ['耳の遠いじいちゃん', '2回聞かせると、火に気づく'],
  doro: ['どろぼう', '家に着く前に聞かせると、逃げていく'],
  kaze: ['北風', '音の輪が風に流される'],
  tanu: ['たぬき', 'たぬきにとどくと、同じ大きさでもう1回鳴る'],
  kane: ['じょやのかね', '鳴ってから5秒、赤ちゃんは起きない'],
};
function icon(canvas, k) {
  const c = canvas.getContext('2d');
  c.translate(66, 66);
  c.scale(3.2, 3.2);
  const v = { s: 1, ox: 0, oy: 0, sw: false };
  const w0 = { lull: 0, tanu: null };
  const h0 = { x: 0, y: 6, i: 3, kind: 'ie', fire: null, awake: 0, tired: 0, burnt: 0 };
  if (k === 'hi') {
    c.scale(0.62, 0.62);
    drawHome(c, v, modes[0], w0, { ...h0, y: 14, fire: { left: 6, life: 17 } }, 1);
  }
  else if (k === 'aka') baby(c, 0, 0, 1.35, 'sleep', 0);
  else if (k === 'inu') dog(c, 0, 1, 1.7, 'bark', 0.1);
  else if (k === 'mimi') grandpa(c, 0, 0, 1.35, false, 0);
  else if (k === 'doro') thief(c, 1, 0, 1.15, false, 0, 0.1);
  else if (k === 'tanu') tanuki(c, 0, 0, 1.15, 'sit', 0);
  else if (k === 'kaze') {
    c.strokeStyle = NAVY;
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    for (const [y, l] of [[-8, 9], [0, 13], [8, 7]]) {
      c.beginPath();
      c.moveTo(-15, y);
      c.lineTo(l - 5, y);
      c.arc(l - 5, y - 3.4, 3.4, 1.57, -2.4, true);
      c.stroke();
    }
  } else if (k === 'kane') {
    c.fillStyle = WOOD;
    c.strokeStyle = NAVY;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-9, 12);
    c.bezierCurveTo(-8, 4, -10, -10, 0, -11);
    c.bezierCurveTo(10, -10, 8, 4, 9, 12);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, -13, 2.4, 0, 7);
    c.moveTo(-9, 7);
    c.lineTo(9, 7);
    c.stroke();
  }
}
function notes(list) {
  return `<ul class="things">${list.map((k) => `<li><canvas data-k="${k}" width="132" height="132" aria-hidden="true"></canvas><div><b>${NOTE[k][0]}</b><span>${NOTE[k][1]}</span></div></li>`).join('')}</ul>`;
}
function sheet(html, cls = '') {
  $('card').className = cls;
  $('card').innerHTML = html;
  for (const q of $('card').querySelectorAll('canvas[data-k]')) icon(q, q.dataset.k);
  $('sheet').hidden = false;
  $('card').querySelector('.main, .btn')?.focus({ preventScroll: true });
}
function help() {
  const seen = ['hi', 'aka', 'inu', 'mimi', 'doro', 'kaze', 'tanu', 'kane'].filter((k, i) => i < 2 || isOpen(i - 1));
  sheet(`<h2 id="cardTitle">遊び方</h2>
    <p class="note">タップでひょうし木を打つ。だまっているほど輪が広がり、輪の中の家ぜんぶにとどきます。おしたままにすると、輪がちぢみます。はなすと打ちます。</p>${notes(seen)}
    <p class="note">つづけて当てるほど、点が高くなります。むだに3回打つと、しかられます。ちょうちんは5つ。朝5時まで回れば、次の夜へ。点の目安は計算で200晩ずつ回した、まん中の点です。</p>
    <button class="btn" data-do="ok">とじる</button>`, 'long');
}
function list() {
  const n = Math.max(7, Math.min(60, lastWon() + 2));
  const rows = Array.from({ length: n }, (_, i) => {
    const r = night(i);
    const state = r.won ? (r.clean ? '花丸' : `${r.best}点`) : r.tries ? 'もう少し' : isOpen(i) ? 'まだ' : '';
    return `<li><button data-night="${i}" class="${r.clean ? 'full' : ''}" ${isOpen(i) ? '' : 'disabled'}><b>${dateOf(i)}</b><span>${state}</span></button></li>`;
  });
  const old = num(before.best) ? `<p class="note">前の「夜回り」（おじさんのまねをして打つゲーム）の記録: ${num(before.best).toLocaleString('ja-JP')}点</p>` : '';
  sheet(`<h2 id="cardTitle">夜をえらぶ</h2><ul class="list">${rows.join('')}</ul>${old}<button class="btn" data-do="ok">とじる</button>`, 'long');
}
function closeSheet() {
  if (ended) return;
  $('sheet').hidden = true;
}

/* ---- 終わったとき ---- */
function finish() {
  if (KIDS) {
    ended = {};
    $('sheet').hidden = false;
    $('card').className = 'kids';
    $('card').innerHTML = `<button class="btn main" data-do="again" aria-label="もういちど"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.1" /><path d="M17.4 2.8v4.6h-4.6" /></svg>もういちど</button>`;
    return toDiary(said(w), (c, wide, high) => {
      // 夜の町ぜんぶ。どの窓にも、だれかがいる
      const s = Math.min(wide / H, high / W) * 0.98;
      const v = { s, sw: true, ox: (wide - H * s) / 2, oy: (high - W * s) / 2 + 10, w: wide, h: high };
      town(c, v, modes[1]);
      for (const h of w.houses) drawHome(c, v, modes[1], w, { ...h, awake: 1 }, 0.3 + h.i);
      walkers(c, v, w.pos.x, w.pos.y, 1, 0, 1, 0.4, false);
    });
  }
  const n = (save.nights[no] ??= night(no));
  n.tries++;
  const clean = w.won && w.lamps === LAMPS;
  const better = w.score > n.best && n.tries > 1;
  n.best = Math.max(n.best, w.score);
  if (w.won) n.won = true;
  if (clean) n.clean = true;
  keep();
  ended = {
    clean,
    head: clean ? 'だれも起こさず、火も出さず' : w.won ? '朝まで回った' : `${hourOf(w)}、<span class="one">ちょうちんが5つ消えた</span>`,
    score: w.score,
    better,
    best: n.best,
    h: pauses(w),
    at: Math.max(0, w.losses.length - (calm.matches ? 1 : w.losses.length)), // いま見せている、消えた提灯
    u: 0,
    held: calm.matches, // 自分で選んだら、もう勝手に送らない
  };
  sfx.tick();
  $('live').textContent = `${w.score}点`;
  result();
  send();
}
/** 点のものさし。今夜の点が、2つの目安のどのあたりか。 */
function ruler(score) {
  const { blind, careful } = marksOf(no);
  const end = Math.min(careful * 1.6, Math.max(careful * 1.3, score)); // 字が重ならないように、右はここまで
  const x = (n) => `${(Math.min(1, n / end) * 100).toFixed(1)}%`;
  return `<div class="ruler" role="img" aria-label="目をつぶって同じ間で打つと${blind}点くらい。よく見て打つと${careful}点くらい。今夜は${score}点">
    <div class="bar"><i style="left:${x(blind)}"></i><i style="left:${x(careful)}"></i><em style="left:${x(score)}">今夜</em></div>
    <div class="ends" aria-hidden="true"><span>目をつぶって打つと<br /><b>${blind}点</b></span><span style="left:${x(careful)}">よく見て打つと<br /><b>${careful}点</b></span></div></div>`;
}
function result() {
  const { head, score, better, best, h, clean } = ended;
  const nextOk = isOpen(no + 1);
  const lamps = w.losses.map((l, i) => `<button data-loss="${i}" aria-label="${i + 1}つめに消えたちょうちん。${hourOf({ ...w, t: l.t })}、${blame(l).text}">${LAMP}<span>${hourOf({ ...w, t: l.t }).replace('分', '')}</span></button>`);
  sheet(`<canvas id="shot" width="720" height="640" aria-hidden="true"></canvas>
    <div class="text">
    ${lamps.length ? `<div class="lost">${lamps.join('')}</div>` : ''}
    <h2 id="cardTitle">${head}</h2>
    <p class="pts"><b>${score}</b>点<span>${better ? 'いままででいちばん' : `いちばんは${best}点`}</span></p>
    ${ruler(score)}
    <p class="why">${h?.top.pts ? `いちばんの1回は${h.top.quiet.toFixed(1)}秒だまって +${h.top.pts}点` : '点になった1回はなかった'}</p>
    <div class="row">${nextOk ? `<button class="btn ${w.won ? 'main' : ''}" data-do="next">${dateOf(no + 1)}へ</button>` : ''}<button class="btn ${w.won && nextOk ? '' : 'main'}" data-do="again">もう一度</button></div></div>`, 'result');
  // 今夜の音の地図（版画）。下に、打った時のならび
  const base = canvasOf(720, 640);
  const c = base.getContext('2d');
  const s = 1.5;
  const v = { s, sw: true, ox: (720 - H * s) / 2, oy: 0, w: 720, h: 640 };
  print(c, v, w, 0.3);
  score2(c, 0, w.night.len);
  if (clean) seal(c, 640, 74);
  Object.assign(ended, { base, v });
  reel(0);
}
const T0 = 30;
const T1 = 690;
const TOWN = 470; // 町の絵はここまで
const LINE = 598;
/** 打った時のならび。棒の高さが輪の大きさ、すきまがだまっていた時間。from〜to 秒だけを、大きく */
function score2(c, from, to) {
  const X = (t) => T0 + ((t - from) / (to - from)) * (T1 - T0);
  c.fillStyle = PAPER;
  c.fillRect(0, TOWN, 720, 640 - TOWN);
  c.fillStyle = NAVY;
  c.fillRect(0, TOWN, 720, 3);
  c.fillRect(T0, LINE, T1 - T0, 3);
  const wide = Math.min(16, Math.max(5, (T1 - T0) / (to - from) / 5));
  for (const q of w.claps) {
    if (q.t < from || q.t > to) continue;
    const h = 12 + (q.r / FAR) * 92;
    c.fillStyle = q.woke ? RED : q.n ? NAVY : '#a9b6d6';
    c.fillRect(X(q.t) - wide / 2, LINE - h, wide, h);
  }
  c.font = `800 26px ${SANS}`;
  c.fillStyle = NAVY;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  c.fillText(hourOf({ ...w, t: from }), 10, 630);
  c.textAlign = 'right';
  c.fillText(hourOf({ ...w, t: to }), 710, 630);
  return X;
}
/** 花丸の、赤い判子。 */
function seal(c, x, y) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.1);
  c.fillStyle = RED;
  c.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    c.moveTo(Math.cos(a) * 36 + 17, Math.sin(a) * 36);
    c.arc(Math.cos(a) * 36, Math.sin(a) * 36, 17, 0, 7);
  }
  c.fill();
  c.beginPath();
  c.arc(0, 0, 39, 0, 7);
  c.fill();
  c.fillStyle = PAPER;
  c.font = `900 34px ${SANS}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('花丸', 0, 2);
  c.restore();
}
/** 消えた提灯を1つずつ、町の絵の上で見せる: どの1回か、どの沈黙か。 */
function reel(dt) {
  const el = $('shot');
  if (!el || $('sheet').hidden) return;
  const c = el.getContext('2d');
  const list = w.losses;
  if (!list.length) {
    if (!dt) c.drawImage(ended.base, 0, 0);
    return;
  }
  if (dt && ended.u >= 1 && ended.held) return;
  const old = ended.u;
  ended.u += dt / 0.5;
  if (!ended.held && ended.u > 6.4) {
    ended.at = (ended.at + 1) % list.length;
    ended.u = 0;
  }
  if (dt && old >= 1 && ended.u >= 1) return;
  const l = list[ended.at];
  const { text, root, from, to } = blame(l);
  const u = calm.matches ? 1 : 1 - (1 - Math.min(1, ended.u)) ** 3;
  const { v, base } = ended;
  const s = v.s;
  const [hx, hy] = at(v, l.x, l.y);
  c.globalAlpha = 1;
  c.drawImage(base, 0, 0);
  // 町をうすくして、その時だけを濃く
  c.fillStyle = 'rgba(243,245,249,0.66)';
  c.fillRect(0, 0, 720, TOWN);
  c.save();
  c.beginPath();
  c.rect(0, 0, 720, TOWN);
  c.clip();
  const ring = (q, color, fill) => {
    const [x, y] = at(v, q.x, q.y);
    c.beginPath();
    c.arc(x, y, q.r * s * u, 0, 7);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 6;
    c.stroke();
    return [x, y];
  };
  const miss = l.k !== 'naku';
  if (root) {
    const [x, y] = ring(root, miss ? NAVY : RED, miss ? 'rgba(20,32,74,0.10)' : 'rgba(244,80,42,0.20)');
    if (to) {
      // 足りなかった長さ
      const [tx, ty] = at(v, to.x, to.y);
      const d = Math.hypot(tx - x, ty - y) || 1;
      const r = Math.min(d, root.r * s);
      if (l.gap > 0) {
        c.strokeStyle = RED;
        c.lineWidth = 6;
        c.setLineDash([10, 8]);
        c.beginPath();
        c.moveTo(x + ((tx - x) / d) * r, y + ((ty - y) / d) * r);
        c.lineTo(tx, ty);
        c.stroke();
        c.setLineDash([]);
      }
      if (l.k === 'nusumu') thief(c, tx, ty - 6, s * 1.15, tx > hx, 0, 0.2);
    }
    if (from) ring(from, WOOD, 'rgba(223,156,76,0.28)');
  }
  const house = w.houses.find((h) => h.x === l.x && h.y === l.y);
  drawHome(c, v, modes[0], { lull: 0, tanu: null }, { ...house, fire: null, tired: 0, awake: l.k === 'naku' ? 5 : 0, burnt: l.k === 'boya' || l.k === 'nusumu' ? 4 : 0 }, 0.4);
  c.restore();
  // 言うことは、家のそばに1つ
  c.font = `900 31px ${SANS}`;
  const half = c.measureText(text).width / 2 + 18;
  const x = Math.max(half + 8, Math.min(712 - half, hx));
  const over = hy > 150; // 札は家の上。いちばん上の列だけ下
  let y = over ? hy - 88 : hy + 84;
  if (root) {
    // 打った所にかさなるときは、そのぶんずらす
    const [rx, ry] = at(v, root.x, root.y);
    if (Math.abs(rx - x) < half + 24 && Math.abs(ry - y) < 60) y = over ? Math.max(30, ry - 62) : ry + 62;
  }
  c.fillStyle = RED;
  c.beginPath();
  c.moveTo(hx - 12, y);
  c.lineTo(hx + 12, y);
  c.lineTo(hx, over ? hy - 46 : hy + 42);
  c.fill();
  c.fillRect(x - half, y - 25, half * 2, 50);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + 2);
  if (root) {
    // 打った所
    c.save();
    c.translate(...at(v, root.x, root.y));
    c.scale(s, s);
    clappers(c);
    c.restore();
  }
  // 下のならびで、その沈黙
  const end = l.k === 'naku' ? l.root.t : l.t;
  const mid = (l.since + end) / 2;
  const half2 = Math.max(6, (end - l.since) / 2 + 2);
  const from2 = Math.max(0, Math.min(w.night.len - 2 * half2, mid - half2));
  const X = score2(c, from2, from2 + 2 * half2);
  c.fillStyle = 'rgba(244,80,42,0.28)';
  c.fillRect(X(l.since), TOWN + 12, Math.max(6, (X(end) - X(l.since)) * u), LINE - TOWN - 12);
  c.fillStyle = RED;
  c.fillRect(X(l.since), LINE, Math.max(6, X(end) - X(l.since)), 6);
  c.font = `900 30px ${SANS}`;
  c.textAlign = 'center';
  c.fillText(`${(end - l.since).toFixed(1)}秒`, Math.max(62, Math.min(658, (X(l.since) + X(end)) / 2)), TOWN + 42);
  for (const q of $('card').querySelectorAll('[data-loss]')) q.setAttribute('aria-pressed', String(Number(q.dataset.loss) === ended.at));
}
/** 拍子木の2本。 */
function clappers(c) {
  for (const a of [-0.5, 0.5]) {
    c.save();
    c.rotate(a);
    c.fillStyle = WOOD;
    c.strokeStyle = NAVY;
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(-3.4 + a * 9, -13, 6.8, 26, 2);
    c.fill();
    c.stroke();
    c.restore();
  }
}
function photo() {
  const cv2 = canvasOf(1280, 800);
  const c = cv2.getContext('2d');
  const s = 2.44;
  print(c, { s, sw: true, ox: (1280 - H * s) / 2 + 130, oy: (800 - W * s) / 2 + 26, w: 1280, h: 800 }, w, 0.3);
  c.fillStyle = NAVY;
  c.fillRect(0, 0, 236, 800);
  c.fillStyle = PAPER;
  c.textAlign = 'center';
  const long = ended.h?.long ?? 0;
  const col = (text, x, size, color) => {
    c.fillStyle = color;
    c.font = `900 ${size}px ${SANS}`;
    [...text].forEach((ch, i) => c.fillText(ch, x, 74 + size * 0.5 + i * size * 1.12));
  };
  col(`${dateOf(no)}の夜`, 150, 66, PAPER);
  col(ended.clean ? '花丸' : w.won ? '朝まで回った' : 'ちょうちんが消えた', 68, 40, ended.clean ? '#ff8a66' : WOOD);
  c.font = `900 34px ${SANS}`;
  c.fillStyle = CREAM;
  c.fillText(`${ended.score}点`, 118, 752);
  if (long) word(c, 1090, 752, `いちばん長い間 ${long.toFixed(1)}秒`, 30, NAVY, PAPER);
  return cv2.toDataURL('image/jpeg', 0.86);
}
/** こどもの えにっき（/kodomo/）へ: この1回の絵と、1文。 */
function toDiary(kids, paint) {
  if (parent === window) return;
  let image;
  try {
    const q = canvasOf(960, 720);
    paint(q.getContext('2d'), 960, 720);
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
function send() {
  if (parent === window) return;
  if (no === dared) answered = true;
  const { h, score, clean } = ended;
  const text = `夜回り ${dateOf(no)}の夜 ${score}点${clean ? '（花丸）' : w.won ? '（朝まで回った）' : `（${hourOf(w)}にちょうちんが消えた）`}\n${h ? `いちばん長くだまったのは${h.long.toFixed(1)}秒。間は平均${h.mean.toFixed(1)}秒` : 'ひょうし木はほとんど鳴らなかった'}`;
  let image;
  try {
    image = photo();
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}

/* ---- 画面の切りかえ ---- */
function goHome() {
  $('sheet').hidden = true;
  ended = null;
  on = false;
  app.dataset.screen = 'title';
  refresh();
}
function current() {
  if (!answered) return dared;
  let i = 0;
  while (night(i).won) i++;
  return i;
}
function refresh() {
  const i = current();
  $('goNote').textContent = i ? `${dateOf(i)}${i === 6 ? ' 大みそか' : 'の夜'}` : '12月25日の夜';
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const b of ['titleSound', 'sound']) $(b).setAttribute('aria-pressed', String(sound.on));
}
function begin(i, seed) {
  document.activeElement?.blur();
  $('sheet').hidden = true;
  set(i, seed);
  on = true;
  if (i === 0 && !save.put) first = firstNight(w);
  else intro();
}
function again() {
  $('sheet').hidden = true;
  set(no);
  on = true;
}
function toggleSound() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  hush(!sound.on);
  refresh();
  if (sound.on) sfx.tick();
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.loss) {
    ended.at = Number(b.dataset.loss);
    ended.u = 0;
    ended.held = true;
    reel(0.001);
  } else if (b?.dataset.night) {
    begin(Number(b.dataset.night));
  } else if (b?.dataset.do === 'next') {
    ended = null;
    begin(no + 1);
  } else if (b?.dataset.do === 'again') again();
  else if (b || (e.target === $('sheet') && !ended)) closeSheet();
});
$('go').addEventListener('click', (e) => {
  if (!e.detail && by === 'click') by = 'key';
  sfx.wake();
  sfx.tick();
  begin(current());
});
$('goList').addEventListener('click', list);
$('goHelp').addEventListener('click', help);
$('titleSound').addEventListener('click', toggleSound);
$('sound').addEventListener('click', toggleSound);
$('home').addEventListener('click', goHome);
addEventListener('blur', () => release('key', false));
document.addEventListener('visibilitychange', () => {
  prev = performance.now();
  if (document.hidden && finger !== null) release(finger, false);
  hush(document.hidden || !sound.on);
});

if (KIDS) {
  app.classList.add('kids');
  set(0);
  on = true;
} else refresh();
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.yomawari = { state: () => ({ w, V, ended, on }), begin, start: () => closeSheet(), photo, clap: () => (clap(w), drain()), set: (f) => f(w), finish: () => finish() };
