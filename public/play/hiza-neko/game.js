import { H, SEAT, W, atHand, catOf, caught, find, lift, move, open, press, reach, rewind, snapshot, sleepOf, step, stirNow } from './logic.js';
import { STAGES } from './stages.js';
import { INK, dusk, face, floor, scene, sun } from './draw.js';
import { sfx, sound } from './sound.js';

const SLUG = 'hiza-neko';
const $ = (id) => document.getElementById(id);
const app = $('app');
const cv = $('room');
const ctx = cv.getContext('2d');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const KITTEN = 1.5;

/* ---- 記録 ---- */
const read = (k, none) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? none;
  } catch {
    return none;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 残せなくても、遊べる */
  }
};
/** done[id] = いちばんよく眠っていたときの、起きかけた度合い（0〜100） */
const save = { done: {}, kitten: {}, ...read(`${SLUG}:save`, {}) };
sound.on = !read(`${SLUG}:muted`, false);
const doneOf = (kitten) => (kitten ? save.kitten : save.done);
const isOpen = (i, kitten) => i === 0 || doneOf(kitten)[STAGES[i].id] !== undefined || doneOf(kitten)[STAGES[i - 1].id] !== undefined;
const firstOpen = (kitten) => STAGES.findIndex((s) => doneOf(kitten)[s.id] === undefined);
const allDone = () => firstOpen(false) < 0;

let g = null;
let at = 0; // 何番め
let kitten = false;
let tries = 0;
let shots = []; // 触る前の部屋の写し。失敗したとき、そこへ戻る
let backs = 0; // この段で戻した回数
let V = null;
let clock = 0;
let since = 0;
let words = [];
let stuck = false; // コードの引っかかりを、もう言った
let hooked = false; // いま、その案内を出している
let near = false; // ほしい物が、手のとどく所に来た
let wet = [];
let short = 0;
let far = 0;
let away = false;
let taught = null;
let rubAt = 0;
let humAt = 0;
let purrAt = 0;
let left = 0;
let stirred = 0;
let rough = 0; // いまの引き方のあらさ
let twitchAt = 0;

function begin(i, small = kitten) {
  if (i !== at || small !== kitten) tries = 0;
  at = i;
  kitten = small;
  g = open(STAGES[i], kitten ? KITTEN : 1);
  since = short = far = left = stirred = 0;
  shots = [];
  stuck = hooked = false;
  near = atHand(g);
  backs = 0;
  words = [];
  wet = [];
  away = false;
  cursor.on = false;
  app.dataset.screen = 'play';
  app.removeAttribute('data-full');
  $('sheet').hidden = $('end').hidden = true;
  $('say').hidden = false;
  $('where').textContent = `${STAGES[i].time}　${STAGES[i].name}`;
  $('home').focus({ preventScroll: true });
  tell(tries >= 2 ? STAGES[i].hint : STAGES[i].say);
  layout();
  teach();
  cv.focus({ preventScroll: true });
}
/** 失敗のひとつ手前へ。床のしみも、そのときのぶんだけにする。 */
function back() {
  const to = rewind(shots);
  const drops = shots[to.left].wet;
  g = to.g;
  shots = shots.slice(0, to.left);
  wet = wet.slice(0, drops);
  delete g.wet;
  backs++;
  since = short = left = rough = 0;
  stirred = g.stir;
  far = reach(g);
  words = [];
  away = false;
  finger = null;
  cursor.on = false;
  held.clear();
  taught = null;
  near = atHand(g);
  app.removeAttribute('data-full');
  $('end').hidden = true;
  $('say').hidden = false;
  tell(tries >= 2 ? STAGES[at].hint : 'すこし前にもどした。');
  if (g.touches === 0) teach();
  cv.focus({ preventScroll: true });
}
function tell(text) {
  $('say').textContent = text;
  $('live').textContent = text;
}

/* ---- 画面の割りつけ。横に広い画面では、部屋を横に倒す ---- */
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2.5, devicePixelRatio || 1);
  const wide = vw > vh * 1.08;
  app.toggleAttribute('data-wide', wide);
  const top = 52;
  const foot = wide ? clamp(vh * 0.17, 92, 170) : clamp(vh * 0.2, 128, 210);
  const rw = wide ? H + 8 : W + 8;
  const rh = wide ? W + 8 : H + 8;
  const s = Math.min((vw - (wide ? 24 : 6)) / rw, (vh - top - foot) / rh);
  V = { s, px, wide, top, foot, x: (vw - rw * s) / 2 + 4 * s, y: top + (vh - top - foot - rh * s) / 2 + 2 * s, vw, vh };
  // 縦の画面では、ねこの右に、ボタン2つ（172）が並ぶだけの幅を残す
  const f = Math.min(foot * 0.0075, wide ? 1.35 : Math.min(0.98, (vw - 192) / 200));
  V.face = { x: (wide ? V.x : 0) + 100 * f, y: vh - 54 * f, s: f };
  app.style.setProperty('--foot', `${foot}px`);
  app.style.setProperty('--face', `${V.face.x + 100 * f}px`);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  V.back = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height });
  const b = V.back.getContext('2d');
  into(b);
  const c = [toRoom(0, 0), toRoom(vw, vh)];
  const box = [Math.min(c[0].x, c[1].x) - 2, Math.min(c[0].y, c[1].y) - 2, Math.max(c[0].x, c[1].x) + 2, Math.max(c[0].y, c[1].y) + 2];
  V.box = box;
  floor(b, ...box);
  if (g) sun(b, g.stage.sky);
}
/** Room to window. On a wide one the player sits at the left and looks to the right. */
function into(c) {
  const k = V.s * V.px;
  if (V.wide) c.setTransform(0, k, -k, 0, (V.x + (H + 2) * V.s) * V.px, V.y * V.px);
  else c.setTransform(k, 0, 0, k, V.x * V.px, V.y * V.px);
}
function toRoom(x, y) {
  return V.wide ? { x: (y - V.y) / V.s, y: H + 2 - (x - V.x) / V.s } : { x: (x - V.x) / V.s, y: (y - V.y) / V.s };
}
const toWindow = (p) => (V.wide ? { x: V.x + (H + 2 - p.y) * V.s, y: V.y + p.x * V.s } : { x: V.x + p.x * V.s, y: V.y + p.y * V.s });
addEventListener('resize', () => {
  if (g) layout();
});

/* ---- 出来事 ---- */
const CRY = { ring: 'ちりん', clang: 'かーん', bump: 'とん', heavy: '重い', fall: 'がしゃん', robobump: 'どん', enough: 'もういい', splash: '', 'robo-on': '', 'robo-off': '', turn: '', take: '持った' };
function happen() {
  for (const e of g.events.splice(0)) {
    if (CRY[e.kind]) words.push({ x: e.x, y: e.y - 20, text: CRY[e.kind], t: 0, loud: !['heavy', 'enough', 'take'].includes(e.kind) });
    if (e.kind === 'ring') sfx.ring();
    else if (e.kind === 'clang') sfx.clang();
    else if (e.kind === 'bump') sfx.bump();
    else if (e.kind === 'fall') sfx.fall();
    else if (e.kind === 'heavy') sfx.heavy();
    else if (e.kind === 'turn') sfx.turn();
    else if (e.kind === 'robo-on') sfx.on();
    else if (e.kind === 'robo-off') sfx.off();
    else if (e.kind === 'take') sfx.take();
    else if (e.kind === 'splash') {
      sfx.splash();
      for (let i = 0; i < 3; i++) wet.push({ x: e.x, y: e.y, dx: Math.sin(wet.length * 2.4) * 17, dy: Math.cos(wet.length * 2.4) * 17, r: 3 + ((wet.length * 7) % 4) });
      words.push({ x: e.x, y: e.y - 20, text: 'ちゃぷ', t: 0 });
    }
  }
}
const WHY = {
  lean: '手をのばしすぎて、ひざがかたむいた。',
  jolt: '重い物を急に引いた。',
  fast: 'ねこを急に動かした。',
  ring: '鈴が鳴った。',
  clang: 'かんが鳴った。',
  bump: 'ねこに物が当たった。',
  heavy: '重い物を引っぱりつづけた。',
  robo: 'そうじ機がうるさかった。',
  robobump: 'そうじ機がぶつかった。',
  pet: 'なですぎた。',
};
/** 取れたときも、いちばん起きかけたわけを短く。 */
const CAUSE = { lean: 'かたむいたひざ', jolt: 'あらい引きかた', fast: 'あらい引きかた', ring: '鈴', clang: 'かんの音', bump: '当たった物', heavy: '重い物', robo: 'そうじ機', robobump: 'そうじ機', pet: 'なですぎ' };
function ended() {
  FirstHand.hide();
  lift(g);
  const s = g.stage;
  const won = g.over === 'done';
  const pct = Math.round(g.most * 100);
  if (won) {
    tries = 0;
    // 戻して取れた段は 100（ねむりの深さは残さない）。あとで戻さずに取れば、そちらになる
    const d = doneOf(kitten);
    d[s.id] = Math.min(d[s.id] ?? 100, backs ? 100 : Math.min(99, pct));
    write(`${SLUG}:save`, save);
    const n = Object.keys(save.done).length;
    const k = Object.keys(save.kitten).length;
    write(`arcade:record:${SLUG}`, { label: k ? `子ねこも乗せて ${k}つ取れた` : n === STAGES.length ? '8つとも取れた' : `8つのうち ${n}つ取れた`, updatedAt: Date.now() });
    sfx.got();
    $('endTitle').textContent = s.cat ? '立てた。' : '取れた。';
    $('endLine').textContent = `${s.got}\nねこは${sleepOf(g.most)}。${g.most >= 0.25 && CAUSE[g.mostBy] ? `${s.cat ? '' : '\n'}${CAUSE[g.mostBy]}のせい。` : backs ? `\nもどした ${backs}回。` : ''}`;
  } else {
    tries++;
    if (g.over === 'awake') sfx.meow();
    $('endTitle').textContent = g.over === 'awake' ? '行ってしまった。' : g.over === 'spilt' ? 'こぼれた。' : 'たおれた。';
    $('endLine').textContent = (g.over === 'awake' ? WHY[g.why] ?? '' : g.over === 'spilt' ? '急に動かすと、こぼれる。' : 'もっとさっと引きぬけば、花びんは残る。') + (g.over === 'awake' ? '\nひざが寒い。' : '');
  }
  const last = at === STAGES.length - 1;
  $('next').textContent = won ? (last ? (kitten ? 'はじめの画面へ' : '子ねこも乗せる') : 'つぎへ') : 'はじめから';
  $('next').classList.toggle('main', won);
  $('back').hidden = won || !shots.length;
  // 縦の画面で、下の欄を幅いっぱいに使う: 失敗（ボタン2つが並ぶ）と、言葉の長い最後の段
  app.toggleAttribute('data-full', !won || Boolean(s.cat));
  $('back').textContent = g.over === 'awake' ? '起きる前から' : g.over === 'spilt' ? 'こぼれる前から' : 'たおれる前から';
  $('next').onclick = () => {
    if (!won) begin(at);
    else if (!last) begin(at + 1);
    else if (kitten) title();
    else begin(0, true);
  };
  $('again').hidden = !won || last;
  $('say').hidden = true;
  $('end').hidden = false;
  $('live').textContent = `${$('endTitle').textContent} ${$('endLine').textContent}`;
  report(won);
}
$('again').onclick = () => begin(at);
$('back').onclick = back;
$('retry').onclick = () => begin(at);

/* ---- 結果を送る ---- */
function report(won) {
  const s = g.stage;
  const text = won ? `「ひざにねこがいるので」\n${s.cat ? 'ねこを起こさずに立てた。' : `ねこを起こさずに${s.name}を取った。`}\nねこは${sleepOf(g.most)}。${backs ? `\n（起きる前などへ ${backs}回もどした）` : ''}` : `「ひざにねこがいるので」\n${s.name}は取れなかった。${g.over === 'awake' ? '\nねこは行ってしまった。' : ''}`;
  try {
    let image;
    try {
      image = photo(won);
    } catch {
      /* 絵がなくても、字は送る */
    }
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
/** 送る絵: 終わったときの部屋を、横に倒して。 */
function photo(won) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const p = c.getContext('2d');
  const k = 800 / (W + 8);
  p.setTransform(0, k, -k, 0, (H + 6) * k + 18, 4 * k);
  floor(p, -10, -20, W + 10, H + 40);
  sun(p, g.stage.sky);
  scene(p, g, ui(won && g.stage.cat));
  dusk(p, g.stage.sky, -10, -20, W + 10, H + 40);
  p.setTransform(1, 0, 0, 1, 0, 0);
  face(p, 1140, 690, 1.25, g.over === 'awake' ? 4 : g.most < 0.25 ? 0 : g.most < 0.5 ? 1 : g.most < 0.75 ? 2 : 3, 0.4);
  return c.toDataURL('image/jpeg', 0.84);
}

/* ---- 1コマ ---- */
const ui = (gone) => ({ t: clock, rough: g.over ? 0 : rough, away: gone, short, far, wet, kitten, since, wide: V.wide });
let before = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - before) / 1000 || 0);
  before = now;
  if (app.dataset.screen !== 'play' || !g) return;
  clock += dt;
  const wasOver = g.over;
  if (!wasOver && $('sheet').hidden) {
    if (cursor.on) keys(dt);
    left += dt;
    while (left >= 1 / 60 && !g.over) {
      left -= 1 / 60;
      const was = { ...g.tip };
      step(g);
      const v = Math.hypot(g.tip.x - was.x, g.tip.y - was.y) * 60;
      if (g.hold?.id || g.hold?.cord !== undefined) if (v > 14 && clock > rubAt) {
        rubAt = clock + 0.1;
        sfx.rub(clamp(v / 500));
      }
    }
    if (g.petting > g.t - 0.1 && clock > purrAt) {
      purrAt = clock + 0.36;
      sfx.purr();
    }
    if (g.things.some((q) => q.on) && clock > humAt) {
      humAt = clock + 0.26;
      sfx.hum();
    }
    if (g.stage.id === 'phone' && Math.floor(clock / 1.6) !== Math.floor((clock - dt) / 1.6)) sfx.phone();
    if (taught && taught(g)) teach();
    if (!stuck && caught(g).length) {
      stuck = true;
      hooked = true;
      tell('コードが植木に引っかかった。横へずらして引く。');
    } else if (hooked && !near && g.hold?.cord !== undefined && !caught(g).length) {
      hooked = false;
      tell('もう引っかかっていない。そのまま引く。');
    }
    // 手のとどく所まで来たら、1回だけ言う（引く物がまだあると思って、戻してしまう人がいた）
    if (!near && atHand(g)) {
      near = true;
      if (g.touches > 0 && !g.over) {
        const q = find(g, g.stage.want);
        words.push({ x: q.x, y: q.y - 24, text: '手がとどく', t: 0 });
        tell(`もう手がとどく。${g.stage.name}を、そのまま引く。`);
      }
    }
  }
  // 起きかけたら、その場で分かるように
  if (!g.over && dt) {
    const up = (g.stir - stirred) / dt;
    rough += ((g.hold && !g.hold.pet ? clamp(up / 0.35) : 0) - rough) * Math.min(1, dt * 14);
    if (up > 0.1 && clock > twitchAt) {
      twitchAt = clock + 1;
      const k = catOf(g);
      words.push({ x: k.x, y: k.y - 34, text: g.lean > 0.05 && g.hold && !g.hold.id ? 'ひざが かたむく' : g.by === 'jolt' ? '引きかたが あらい' : 'ぴくっ', t: 0, loud: g.stir > 0.5 });
    }
    stirred = g.stir;
  }
  far += (reach(g) - far) * Math.min(1, dt * 7);
  short = Math.max(0, short - dt * 1.4);
  happen();
  if (g.over && !wasOver) {
    since = 0;
    ended();
  }
  if (g.over) {
    since += dt;
    if (g.stage.cat && g.over === 'done' && since > 0.7) away = true;
  }
  paint(dt);
}
function paint(dt) {
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(V.back, 0, 0);
  into(c);
  scene(c, g, ui(away));
  dusk(c, g.stage.sky, ...V.box);
  if (cursor.on && !g.over) {
    c.strokeStyle = '#c22a1c';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cursor.x, cursor.y, g.down ? 9 : 14, 0, Math.PI * 2);
    c.stroke();
  }
  // 声は、部屋を倒しても、まっすぐ
  c.setTransform(V.px, 0, 0, V.px, 0, 0);
  c.textAlign = 'center';
  c.lineJoin = 'round';
  for (const w of words) {
    w.t += dt;
    const p = toWindow(w);
    const size = (w.loud ? 28 : 21) * Math.max(1, V.s * 0.85) * (w.t < 0.1 ? 0.6 + w.t * 4 : 1);
    c.font = `400 ${size}px Omori, sans-serif`;
    c.letterSpacing = `${size * 0.1}px`;
    c.globalAlpha = clamp((1.2 - w.t) * 4);
    c.lineWidth = 7;
    c.strokeStyle = '#fff4dc';
    // 画面の端で切れないように、字の幅ぶん内へ。手の先の声は、ほしい物を隠さないよう、手の横に
    const half = c.measureText(w.text).width / 2 + 8;
    const at = w.beside ? { x: p.x + (p.x > V.vw / 2 ? -1 : 1) * (half + 28), y: p.y + 40 } : p;
    const x = clamp(at.x, half, V.vw - half);
    c.strokeText(w.text, x, at.y - w.t * 14);
    c.fillStyle = w.loud ? '#c22a1c' : INK;
    c.fillText(w.text, x, at.y - w.t * 14);
    c.globalAlpha = 1;
  }
  c.letterSpacing = '0px';
  words = words.filter((w) => w.t < 1.2);
  const f = V.face;
  const tip = toWindow(g.tip);
  const state = g.over === 'awake' ? 4 : stirNow(g);
  if ((g.over !== 'awake' || since < 0.9) && (V.wide || g.over === 'awake' || !app.hasAttribute('data-full'))) face(c, f.x, f.y - (g.over === 'awake' ? Math.sin(clamp(since / 0.9) * Math.PI) * 26 : 0), f.s, state, clock, { look: clamp((tip.x - f.x) / 300, -1, 1), pet: g.petting > g.t - 0.2 && !g.over });
  if (state === 0 && !g.over) {
    c.fillStyle = '#fff4dc';
    for (let i = 0; i < 2; i++) {
      const k = (clock * 0.32 + i * 0.5) % 1;
      c.globalAlpha = Math.sin(k * Math.PI) * 0.9;
      c.font = `400 ${(13 + k * 13) * f.s}px Omori, sans-serif`;
      c.fillText('Z', f.x + (58 + k * 26) * f.s, f.y - (26 + k * 46) * f.s);
    }
    c.globalAlpha = 1;
  }
}

/* ---- はじめての手引き。1つずつ、その場で ---- */
const TEACH = {
  mikan: [
    { at: () => [{ x: 176, y: 348 }, { x: 172, y: 400 }, { x: 170, y: 458 }], text: '新聞を そっと 引く', till: (s) => find(s, 'mikan').y > 300 },
    { at: () => { const q = find(g, 'mikan'); return [q, { x: 180, y: Math.max(q.y + 20, 400) }]; }, text: 'みかんを 手もとへ', till: () => false },
  ],
  remote: [{ at: () => [find(g, 'mago')], text: '押すと 手に持つ', till: (s) => s.tool }],
  tea: [{ at: () => [{ x: catOf(g).x - 18, y: catOf(g).y }, { x: catOf(g).x + 18, y: catOf(g).y }], text: 'なでると 眠りが 深くなる', till: (s) => s.petting || s.touches > 1 }],
};
let lesson = 0;
function teach() {
  const id = STAGES[at].id;
  if (g.touches === 0) lesson = 0;
  else lesson++;
  taught = null;
  FirstHand.hide();
  const l = TEACH[id]?.[lesson];
  if (!l || doneOf(false)[id] !== undefined || kitten) return;
  taught = l.till;
  const mark = $('play').querySelector('#hint') ?? $('play').appendChild(Object.assign(document.createElement('i'), { id: 'hint' }));
  mark.style.cssText = 'position:absolute;width:24px;height:24px;margin:-12px;pointer-events:none';
  FirstHand.show({
    at: () => {
      if (g.over || g.down) return null;
      const p = l.at().map(toWindow);
      if (p.length > 1) return p;
      mark.style.left = `${p[0].x}px`;
      mark.style.top = `${p[0].y}px`;
      return mark;
    },
    text: l.text,
  });
}

/* ---- 入力 ---- */
let finger = null;
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (!g || g.over || finger !== null || !e.isPrimary) return;
  finger = e.pointerId;
  cursor.on = false;
  try {
    cv.setPointerCapture(finger);
  } catch {
    /* なくても遊べる */
  }
  down(toRoom(e.clientX, e.clientY));
});
function down(p) {
  const shot = { ...snapshot(g), wet: wet.length };
  const r = press(g, p);
  if (r !== 'over') shots = [...shots.slice(-59), shot];
  if (r === 'short') {
    short = 1;
    sfx.short();
    const d = Math.hypot(p.x - SEAT.x, p.y - SEAT.y) || 1;
    words.push({ x: SEAT.x + ((p.x - SEAT.x) / d) * (Math.min(d, 194 + reach(g))), y: SEAT.y + ((p.y - SEAT.y) / d) * Math.min(d, 194 + reach(g)) - 16, text: 'とどかない', t: 0, beside: true });
  }
}
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId === finger && g) move(g, toRoom(e.clientX, e.clientY));
});
const up = (e) => {
  if (e.pointerId !== finger) return;
  finger = null;
  if (g) lift(g);
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', (e) => e.preventDefault());

/* キーボード: 矢印で手、スペースを押しているあいだつかむ、Shift でゆっくり、Z でさっと */
const cursor = { on: false, x: 0, y: 0 };
const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const held = new Set();
function keys(dt) {
  let x = 0;
  let y = 0;
  for (const k of held) if (ARROWS[k]) {
    x += ARROWS[k][0];
    y += ARROWS[k][1];
  }
  const d = Math.hypot(x, y);
  if (!d) return;
  const v = (held.has('Shift') ? 26 : held.has('z') ? 1500 : g.down ? 75 : 190) * dt;
  const [wx, wy] = V.wide ? [y, -x] : [x, y];
  cursor.x = clamp(cursor.x + (wx / d) * v, 8, W - 8);
  cursor.y = clamp(cursor.y + (wy / d) * v, 8, H - 4);
  move(g, cursor);
}
addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !$('sheet').hidden || !g || g.over) return;
  if (ARROWS[e.key]) {
    e.preventDefault();
    if (!cursor.on) Object.assign(cursor, { on: true, x: g.tip.x, y: g.tip.y });
    held.add(e.key);
  } else if (e.key === 'Shift') held.add('Shift');
  else if (e.key.toLowerCase() === 'z') held.add('z');
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    if (e.repeat || !cursor.on) return;
    sfx.wake();
    down(cursor);
  }
});
addEventListener('keyup', (e) => {
  held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  if (e.key === ' ' && g && cursor.on) lift(g);
});
addEventListener('blur', () => {
  held.clear();
  finger = null;
  if (g) lift(g);
});

/* ---- カード ---- */
function card(html, wire) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  wire?.();
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
$('sheet').onclick = (e) => {
  if (e.target === $('sheet')) $('sheet').hidden = true;
};
function wants(small) {
  const d = doneOf(small);
  card(
    `<h2 id="cardTitle">${small ? '子ねこも 乗せて' : 'ほしい物を えらぶ'}</h2><div class="wants">${STAGES.map((s, i) => `<button class="want${d[s.id] !== undefined ? ' done' : ''}" data-i="${i}"${isOpen(i, small) ? '' : ' disabled'}><b>${s.name}</b><span>${d[s.id] === undefined ? s.time : d[s.id] < 100 ? sleepOf(d[s.id] / 100) : 'もどして取れた'}</span></button>`).join('')}</div>
    ${allDone() ? `<button class="btn" data-small style="margin-bottom:8px">${small ? 'ねこ1ぴきに もどす' : '子ねこも 乗せる（起きやすい）'}</button>` : ''}<button class="btn" data-close>とじる</button>`,
    () => {
      $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i), small)));
      const b = $('card').querySelector('[data-small]');
      if (b) b.onclick = () => wants(!small);
    },
  );
}
$('goList').onclick = () => wants(kitten);
$('goHelp').onclick = () =>
  card(`<h2 id="cardTitle">遊び方</h2><ul>
    <li>ひざのねこを起こさずに赤い点線の物を手もとまで引きよせます。</li>
    <li>布や紙を引くと、上の物もいっしょに動きます。さっと引きぬくと、上の物は残ります。</li>
    <li>重い物を急に引く、音を鳴らす、赤いところまで手をのばす。どれもねこが起きかけます。</li>
    <li>ねこをなでると、また眠ります。なですぎると、おこります。</li>
    <li class="keys">キーボードは矢印で手を動かし、スペースを押しているあいだ、つかみます。Shift でゆっくり、Z でさっと。</li>
  </ul><button class="btn" data-close>とじる</button>`);
$('go').onclick = () => {
  sfx.wake();
  const small = allDone();
  const i = firstOpen(small);
  begin(i < 0 ? 0 : i, small);
};
function title() {
  app.dataset.screen = 'title';
  FirstHand.hide();
  $('sheet').hidden = true;
  if (g) lift(g);
  const n = Object.keys(save.done).length;
  const i = firstOpen(allDone());
  $('goWord').textContent = n ? 'つづき' : 'はじめる';
  $('goNote').textContent = n ? (allDone() ? '子ねこも乗せて' : STAGES[Math.max(0, i)].name) : '';
}
$('home').onclick = title;
function toggle() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  shown();
}
function shown() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
shown();
title();
document.fonts?.load?.('20px Omori');
requestAnimationFrame(frame);
