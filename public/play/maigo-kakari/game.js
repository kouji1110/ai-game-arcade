import { STAGES, STILL, TENT, begin as start, clock, hhmm, lengthOf, passed, strain, tick, why } from './logic.js';
import { GROUND, INK, PAPER, at, frameOf, garland, paint, street, turn } from './draw.js';
import { hush, sfx, sound } from './sound.js';
import { FLOW_SAY, HOME_SAY, KIND_SAY, SCARF_SAY } from './words.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'maigo-kakari';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');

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
const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(`${SLUG}:night`) ?? {};
  const list = Array.isArray(d.times) ? d.times : [];
  return { times: STAGES.map((_, i) => ({ tries: num(list[i]?.tries), best: num(list[i]?.best) })), most: num(d.most), told: Array.isArray(d.told) ? d.told : [] };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const wonAt = (i) => save.times[i].best >= STAGES[i].need;
/** 3回さがせば、とどかなくても つぎの時刻へ。 */
const isOpen = (i) => i === 0 || wonAt(i) || save.times[i].tries > 0 || wonAt(i - 1) || save.times[i - 1].tries >= 3;
function keep() {
  write(`${SLUG}:night`, save);
  const best = Math.max(...save.times.map((t) => t.best));
  if (best) write(`arcade:record:${SLUG}`, { label: `さいこう ${best}人 とどけた・${save.most}人 つないだ`, updatedAt: Date.now() });
}

/* ---- いまの時刻 ---- */
let i = 0;
let g = null;
let v = null;
let back = null;
let now = 0;
let acc = 0;
let ready = false;
let ended = false;
let pops = [];
let hold = 0;
let still = 0;
let creak = 0;
let beat = 0;
let delivered = false;

function begin(n) {
  i = n;
  $('sheet').hidden = $('end').hidden = true;
  app.dataset.screen = 'play';
  g = start(n, 1 + Math.floor(Math.random() * 9999));
  // 人の流れが できてから
  ready = ended = false;
  pops = [];
  acc = still = creak = beat = 0;
  peak = null;
  stick = null;
  held.clear();
  tell('');
  delivered = save.told.includes('delivered') || save.times.some((t) => t.best > 0);
  fit();
  cv.focus({ preventScroll: true });
  sfx.wake();
  hud();
  const flow = FLOW_SAY[g.st.flow];
  if (flow) once(`flow-${g.st.flow}`, flow, 4.5);
  if (!save.told.includes('walk')) {
    const near = g.lost.map((a) => a[0]).sort((a, b) => dist(a, g.you) - dist(b, g.you))[0];
    FirstHand.show({
      at: () => {
        const [x, y] = at(v, g.you.x, g.you.y);
        const [X, Y] = at(v, near.x, near.y);
        const d = Math.hypot(X - x, Y - y) || 1;
        return [{ x, y }, { x: x + ((X - x) / d) * Math.min(d, 150), y: y + ((Y - y) / d) * Math.min(d, 150) }];
      },
      text: matchMedia('(pointer: coarse)').matches ? 'なぞった ほうへ 歩く' : '押した ほうへ 歩く',
      side: 'down',
    });
  }
  $('live').textContent = `${hhmm(g.st.from)}、${g.st.name}。まいごを ${g.st.need}人 とどける。`;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function fit() {
  if (!g) return;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * px);
  cv.height = Math.round(innerHeight * px);
  v = frameOf(innerWidth, innerHeight, $('bar').offsetHeight || 50, 6, px);
  back = street(v, i);
}
addEventListener('resize', fit);
document.fonts?.ready.then(fit);

function hud() {
  const set = (el, text) => el.textContent !== text && (el.textContent = text);
  const [cb, cs] = $('clock').children;
  set(cb, hhmm(clock(g)));
  const left = Math.max(0, Math.ceil(lengthOf(g.st) - g.t));
  set(cs, left ? `あと${left}秒` : '');
  $('clock').classList.toggle('late', left < 11);
  // 着いた人数と、いま手をつないでいる人数は、分けて言葉で
  const [nl, nb, ns, held] = $('count').children;
  set(nl, '着いた');
  set(nb, String(g.home));
  set(ns, `／${g.st.need}人`);
  set(held, g.line.length ? `手に ${g.line.length}` : '');
  $('count').classList.toggle('ok', passed(g));
}

/* ---- はじめてのことだけ、その場で1行 ---- */
function tell(text, sec = 3.2) {
  $('say').textContent = text;
  hold = text ? sec : 0;
}
function once(id, text, sec) {
  if (save.told.includes(id) || hold > 0.5) return false;
  save.told.push(id);
  keep();
  tell(text, sec);
  return true;
}
/** はじめて手をつないでから、はじめて着くまで。テントを言葉と矢じるしで指す */
const toTent = () => !delivered && g.line.length > 0;
const TENT_SAY = '黄色いテントまで つれていくと、着く';
function teach() {
  if (toTent() && hold <= 0) $('say').textContent = TENT_SAY;
  else if (!toTent() && $('say').textContent === TENT_SAY) $('say').textContent = '';
  if (strain(g) > 0.35 && once('red', '赤い手は、はなれそう。止まって待つ', 4)) return;
  const kid = g.line.find((k) => KIND_SAY[k.kind] && !save.told.includes(`kind-${k.kind}`));
  if (kid) once(`kind-${kid.kind}`, KIND_SAY[kid.kind], 3.6);
  if (g.home >= 1 && !g.line.length) once('many', 'まとめて つれてくると、はやい', 3.6);
}

/* ---- できごと ---- */
function happened(e) {
  const pop = (text, col = PAPER, big = 1) => pops.push({ x: e.x, y: e.y, text, col, big, t: 0 });
  if (e.type === 'join') {
    sfx.join(e.n);
    pop(`${e.n}人`, '#ffe14d', 1 + Math.min(0.7, e.n * 0.08));
    if (e.n === 7) tell('まいご、7人つれてます', 2.4);
    if (e.n === 1 || e.n % 3 === 0) $('live').textContent = `${e.n}人 つれている。`;
  } else if (e.type === 'snap') {
    sfx.snap();
    pop(`${e.n}人 はなれた！`, '#ff6a5e', 1.45);
    still = 0.16;
    try {
      navigator.vibrate?.(50);
    } catch {
      /* ふるえない機械もある */
    }
    // はじめて はなれたときは、わけも言う。ほかの言葉より先に
    if (!save.told.includes('torn')) {
      save.told.push('torn');
      keep();
      tell('手がのびすぎて、はなれた。さわると、また つながる', 4.5);
    }
  } else if (e.type === 'home') {
    if (!delivered) {
      delivered = true;
      save.told.push('delivered');
      keep();
    }
    sfx.home(e.n);
    pop(String(e.n), '#ffe14d', 1.2);
    if (e.n === g.st.need) {
      sfx.win();
      tell(`${e.n}人 とどいた！ まだ 時間がある`, 2.6);
      $('live').textContent = `めあての ${e.n}人が とどいた。`;
    }
  } else if (e.type === 'want') {
    sfx.want();
    pop('たべたい', PAPER, 1);
  } else if (e.type === 'nap') {
    sfx.want();
    pop('すう…', PAPER, 1);
  } else if (e.type === 'cry') sfx.cry();
  else if (e.type === 'drum') sfx.drum();
  else if (e.type === 'ready') sfx.ready();
  else if (e.type === 'midnight') {
    sfx.bell();
    tell(`0時。みんな 止まった。あと ${STILL}秒`, 3.4);
  } else if (e.type === 'mother') {
    sfx.scarf();
    pops.push({ x: e.x, y: e.y, text: SCARF_SAY[i], col: '#f1dcff', big: 1, t: -2.4 });
  }
}

/* ---- 歩く向き ---- */
let stick = null;
const held = new Set();
const ARROWS = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };
function wish() {
  let x = 0;
  let y = 0;
  for (const k of held) (x += ARROWS[k][0]), (y += ARROWS[k][1]);
  let k = 1;
  if (!x && !y && stick) {
    const [mx, my] = stick.mouse ? at(v, g.you.x, g.you.y) : [stick.x0, stick.y0];
    x = stick.x - mx;
    y = stick.y - my;
    const far = Math.hypot(x, y);
    if (far < (stick.mouse ? 9 : 7)) return { x: 0, y: 0 };
    k = Math.min(1, far / 44);
  }
  const m = Math.hypot(x, y);
  return m ? turn(v, (x / m) * k, (y / m) * k) : { x: 0, y: 0 };
}
cv.addEventListener('pointerdown', (e) => {
  if (!g || ended) return;
  e.preventDefault();
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても動く */
  }
  stick = { id: e.pointerId, mouse: e.pointerType === 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', (e) => {
  if (!stick || stick.id !== e.pointerId) return;
  stick.x = e.clientX;
  stick.y = e.clientY;
  // 指が遠くへ行ったら、まん中がついてくる
  const d = Math.hypot(stick.x - stick.x0, stick.y - stick.y0);
  if (d > 60) {
    stick.x0 = stick.x - ((stick.x - stick.x0) / d) * 60;
    stick.y0 = stick.y - ((stick.y - stick.y0) / d) * 60;
  }
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => stick?.id === e.pointerId && (stick = null));
const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
addEventListener('keydown', (e) => {
  if (keyOf(e) === 'm') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || ended || !$('sheet').hidden) return;
  if (ARROWS[keyOf(e)]) {
    e.preventDefault();
    held.add(keyOf(e));
  } else if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') e.preventDefault();
});
addEventListener('keyup', (e) => held.delete(keyOf(e)));
addEventListener('blur', () => {
  held.clear();
  stick = null;
});

/* ---- 1こま ---- */
function word(text, x, y, size, col) {
  c.font = `400 ${size}px 'Maigo', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.28;
  c.strokeStyle = INK;
  const w = c.measureText(text).width / 2 + 8;
  const X = Math.max(w, Math.min(innerWidth - w, x));
  c.strokeText(text, X, y);
  c.fillStyle = col;
  c.fillText(text, X, y);
}
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - now);
  now = t;
  if (app.dataset.screen !== 'play' || !g || !v || (ended && !$('end').hidden)) return;
  const w = wish();
  if (!ready && !ended && (w.x || w.y)) {
    ready = true;
    FirstHand.hide();
    if (!save.told.includes('walk')) save.told.push('walk');
  }
  if (ready && !g.over && still <= 0) {
    acc += dt;
    while (acc >= 1 / 60 && !g.over) {
      tick(g, 1 / 60, w);
      acc -= 1 / 60;
    }
    for (const e of g.events.splice(0)) happened(e);
    if (g.most >= 3 && g.most > (peak?.n ?? 0)) peak = { n: g.most, shot: snap(peak?.shot) };
    teach();
    const k = strain(g);
    creak -= dt;
    if (k > 0.3 && creak <= 0) {
      sfx.creak(k);
      creak = 0.28 - k * 0.14;
    }
    const left = Math.ceil(lengthOf(g.st) - g.t);
    if (left <= 10 && left > 0 && left !== beat) {
      sfx.tick();
      if (left === 10) {
        tell(g.frozen ? 'あと10秒' : `あと10秒で ${hhmm(g.st.to)}`, 2.6);
        $('live').textContent = 'あと10秒。';
      }
    }
    beat = left;
  }
  still = Math.max(0, still - dt);
  if (hold > 0 && (hold -= dt) <= 0) $('say').textContent = '';
  if (g.over && !ended) finish();
  hud();
  paint(c, g, v, back, t);
  const S = Math.max(17, v.s * 0.95);
  pops = pops.filter((q) => (q.t += dt) < 1);
  for (const q of pops) {
    const [x, y] = at(v, q.x, q.y);
    word(q.text, x, Math.max(78, y - v.s * 2.6 - Math.max(0, q.t) * 26), S * q.big * Math.min(1, 0.6 + (q.t + 3) * 0.14), q.col);
  }
  if (!ready && !ended) {
    const [x, y] = at(v, g.you.x, g.you.y);
    word('あなた', x, y - v.s * 3.9, S * 1.1, '#ffe14d');
  }
  if (ready && !ended && toTent()) {
    // テントの上で はねる、下むきの矢じるし
    const [x, y] = at(v, TENT.x, TENT.y);
    const a = Math.max(11, v.s * 0.9);
    const top = y - v.s * 3 - a * 2.2 - Math.abs(Math.sin(t * 4)) * a * 0.6;
    c.beginPath();
    for (const [dx, dy] of [[-0.45, 0], [0.45, 0], [0.45, 1], [1, 1], [0, 2.1], [-1, 1], [-0.45, 1]]) c.lineTo(x + dx * a, top + dy * a);
    c.closePath();
    c.lineJoin = 'round';
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = '#ffe14d';
    c.fill();
  }
  const last = Math.ceil(lengthOf(g.st) - g.t);
  if (ready && !ended && last <= 10 && last > 0) {
    c.globalAlpha = 0.6;
    word(String(last), innerWidth / 2, innerHeight * 0.3, Math.min(innerWidth, innerHeight) * 0.26, PAPER);
    c.globalAlpha = 1;
  }
  if (stick && !stick.mouse && !ended) {
    c.strokeStyle = 'rgba(255,255,255,.8)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(stick.x0, stick.y0, 44, 0, 7);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.8)';
    c.beginPath();
    c.arc(stick.x, stick.y, 14, 0, 7);
    c.fill();
  }
}

/* ---- おわり ---- */
function finish() {
  ended = true;
  stick = null;
  tell('');
  FirstHand.hide();
  const ok = passed(g);
  const d = save.times[i];
  const old = d.best;
  d.tries++;
  d.best = Math.max(d.best, g.home);
  save.most = Math.max(save.most, g.most);
  keep();
  ok ? sfx.win() : sfx.over();
  $('endTitle').textContent = `${g.home}人 とどけた`;
  const last = i === STAGES.length - 1;
  const next = !last && isOpen(i + 1);
  // 文の切れ目で折る。「さが／すと」と切れた
  $('endLine').replaceChildren(
    ...(ok ? [HOME_SAY[i]] : [`めあては ${g.st.need}人。`, why(g), ...(!last && !next ? [`あと${3 - d.tries}回さがすと、`, 'つぎの時刻もひらく。'] : [])])
      .filter(Boolean)
      .map((text) => Object.assign(document.createElement('span'), { textContent: text })),
  );
  $('endNote').textContent = [old && g.home > old ? `新記録（前は ${old}人）` : old ? `この時刻の さいこうは ${d.best}人` : '', g.most > 1 ? `いちばん長い列は ${g.most}人` : ''].filter(Boolean).join('・');
  $('on').textContent = ok && next ? 'つぎの時刻へ' : ok ? 'さいしょの時刻へ' : 'もう一度';
  $('on').onclick = () => begin(ok ? (next ? i + 1 : 0) : i);
  $('again').hidden = !ok && !next;
  $('again').textContent = ok ? 'もう一度' : 'つぎの時刻へ';
  $('again').onclick = () => begin(ok ? i : i + 1);
  $('live').textContent = `${$('endTitle').textContent}。${$('endLine').textContent}${$('endNote').textContent}`;
  const image = photo();
  const text = `まいご、7人つれてます（${hhmm(STAGES[i].from)}・${STAGES[i].name}）\n${g.home}人 とどけた\nいちばん長い列は ${g.most}人\n${ok ? '放送の人に、声をおぼえられた。' : 'わたしも、いちど呼び出された。'}`;
  setTimeout(() => {
    if (!ended || app.dataset.screen !== 'play') return;
    $('end').hidden = false;
    chain();
    $('on').focus({ preventScroll: true });
    try {
      parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
    } catch {
      /* ひとりで開いているとき */
    }
  }, 900);
}
/** とどけた子ぜんぶの、紙の輪かざり。 */
function chain() {
  const el = $('chain');
  el.hidden = !g.safe.length;
  if (!g.safe.length) return;
  const px = Math.min(2, devicePixelRatio || 1);
  const w = Math.min(720, innerWidth - 32);
  const short = innerHeight < 460;
  const size = short ? 15 : g.safe.length > 16 ? 19 : 24;
  const q = document.createElement('canvas').getContext('2d');
  const h = garland(q, g.safe, 0, 0, w, size) + size * 0.4;
  el.width = w * px;
  el.height = h * px;
  el.style.height = `${h}px`;
  el.style.width = `${w}px`;
  const p = el.getContext('2d');
  p.scale(px, px);
  garland(p, g.safe, 0, 0, w, size);
}
/** 列が いちばん長くなった瞬間の参道。送る絵の上半分になる（終わったときには、もう列がないことが多い）。 */
let peak = null;
function snap(q = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 })) {
  const p = q.getContext('2d');
  p.setTransform(1, 0, 0, 1, 0, 0);
  const big = frameOf(1280, 800, 0, 0, 1);
  paint(p, { ...g, lost: g.lost }, big, street(big, i), now);
  return q;
}
function photo() {
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const p = q.getContext('2d');
    p.drawImage(peak?.shot ?? snap(), 0, 0);
    p.fillStyle = GROUND[i];
    // だれも とどいていなければ、輪かざりの分も参道にする
    const y = g.safe.length ? 430 : 650;
    p.fillRect(0, y, 1280, 800 - y);
    p.fillStyle = INK;
    p.fillRect(0, y - 6, 1280, 10);
    p.font = "400 76px 'Maigo', sans-serif";
    p.textAlign = 'center';
    p.fillText(`${g.home}人 とどけた`, 640, y + 90);
    if (peak) {
      p.fillRect(24, y - 86, 560, 64);
      p.fillStyle = '#fff';
      p.font = "400 40px 'Maigo', sans-serif";
      p.fillText(`いちばん長い列は ${peak.n}人`, 304, y - 39);
      p.fillStyle = INK;
    }
    garland(p, g.safe, 40, 536, 1200, g.safe.length > 20 ? 46 : 54, 40);
    return q.toDataURL('image/jpeg', 0.85);
  } catch {
    return null;
  }
}

/* ---- えらぶ・遊び方 ---- */
function card(html, wire) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  wire?.();
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
$('goList').onclick = () =>
  card(
    `<h2 id="cardTitle">時刻をえらぶ</h2><div class="times">${STAGES.map((st, n) => {
      const best = save.times[n].best;
      return `<button class="time${wonAt(n) ? ' done' : ''}" data-i="${n}"${isOpen(n) ? '' : ' disabled'}><i>${hhmm(st.from)}</i><b>${st.name}</b><span>${isOpen(n) ? `めあて ${st.need}人${best ? `・さいこう ${best}人` : ''}` : 'まえの時刻を クリアすると'}</span></button>`;
    }).join('')}</div><button class="btn" data-close>とじる</button>`,
    () => $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i)))),
  );
$('goHelp').onclick = () =>
  card(`<h2 id="cardTitle">遊び方</h2><ul><li>あなたは初詣の まいご係。泣いている子に さわると、手を つなぐ。</li><li>黄色いテントまで つれていくと、とどけた人数になる。時刻ごとの めあてでつぎが ひらく。3回さがしても ひらく。</li><li>人が 間を 通ると、つないだ手が のびる。赤くなったら、はなれる 少し前。止まって 待つと、もどる。</li><li>人の流れと おなじ向きなら、長い列でも 切れにくい。</li><li>列の いちばん後ろの子も、まいごの手を とれる。</li><li class="keys">キーボードは矢印キーで 歩く。</li></ul><button class="btn" data-close>とじる</button>`);
const nextTime = () => {
  const n = STAGES.findIndex((_, k) => !wonAt(k) && isOpen(k));
  return n < 0 ? STAGES.length - 1 : n;
};
$('go').onclick = () => begin(nextTime());
function title() {
  app.dataset.screen = 'title';
  g = null;
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const st = STAGES[nextTime()];
  $('goNote').textContent = `${hhmm(st.from)}・めあては ${st.need}人`;
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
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
requestAnimationFrame(frame);
