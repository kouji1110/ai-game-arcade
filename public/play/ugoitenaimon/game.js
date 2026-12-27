import { CREEP, EVENINGS, KIDS, LOOK, PHRASE, TIP, TOUCH, anyEvening, caughtOf, duskOf, face, left, open, point, say, thought, tick, won } from './logic.js';
import { CREAM, INK, LOOK as COLOURS, SUN, castShadow, eyeOf, kid, longShadow, myShadow, placeOf, wall, wallOf, yard } from './draw.js';
import { hush, sfx, sound } from './sound.js';
import { runner } from './run.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'ugoitenaimon';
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
  const d = read(`${SLUG}:week`) ?? {};
  const list = Array.isArray(d.days) ? d.days : [];
  return { days: EVENINGS.map((_, i) => ({ tries: num(list[i]?.tries), best: num(list[i]?.best), won: list[i]?.won === true })), total: num(d.total), said: d.said === true, pointed: d.pointed === true };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const isOpen = (i) => i === 0 || save.days[i].won || save.days[i - 1].won || save.days[i - 1].tries >= 3;
function keep() {
  write(`${SLUG}:week`, save);
  if (save.total) write(`arcade:record:${SLUG}`, { label: `${save.days.filter((d) => d.won).length}日ぶん 勝ち・${save.total}人 つかまえた`, updatedAt: Date.now() });
}

/* ---- いまの夕方 ---- */
let mode = { kind: 'week', i: 0 };
let g = null;
let W = null;
let E = null;
let px = 1;
let now = 0;
let acc = 0;
let show = new Map(); // 目に見えているきょり（3歩のおわびは、とんとんと来る）
let bubbles = [];
let gone = []; // つかまって列へ歩いていく子
let ended = false;
let overAt = 0;
let keys = false;
let stirred = new Map(); // ふりむいてから、いつ・何が うごいたか
let unlock = 0; // 結果のボタンが押せるようになる時刻
let pan = 1; // ふりむく、いきおい

function begin(m) {
  run.stop();
  mode = m;
  g = open(m.kind === 'week' ? EVENINGS[m.i] : anyEvening(m.no));
  show = new Map(g.kids.map((k) => [k.id, k.d]));
  bubbles = [];
  gone = [];
  ended = false;
  overAt = 0;
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('foot').hidden = false;
  $('chalk').innerHTML = PHRASE.map((q, i) => `${i === 6 ? '<br>' : ''}<i>${q}</i>`).join('');
  $('chalk').hidden = false;
  toWall();
  const fresh = m.kind === 'week' && m.i ? g.kids.find((k) => !EVENINGS.slice(0, m.i).some((e) => e.kids.includes(k.id))) : null;
  tell(fresh ? `${fresh.name}：${fresh.note}` : save.said ? `${g.ev.goal}人 つかまえたら 勝ち` : '');
  layout();
  if (!save.said) {
    FirstHand.show({ at: () => (g.phase === 'wall' && g.said < 2 && app.dataset.screen === 'play' ? $('next') : null), text: '1文字ずつ 言う' });
    $('live').textContent = '押すたびに、だるまさんがころんだを、1文字ずつ言います。';
  } else FirstHand.hide();
  cv.focus({ preventScroll: true });
}
function tell(text) {
  $('say').textContent = text;
  if (text) $('live').textContent = text;
}
function toWall() {
  app.dataset.view = 'wall';
  pan = 0;
  const rest = g.ev.chants - g.chant;
  const need = g.ev.goal - caughtOf(g).length;
  $('where').textContent = `${need > 0 ? `あと${need}人` : '勝ち'}・${rest ? `日ぐれまで ${rest + 1}回` : 'さいごの 1回'}`;
  chalk();
}
function chalk() {
  [...$('chalk').querySelectorAll('i')].forEach((q, i) => {
    q.classList.toggle('on', i < g.said);
    q.classList.toggle('now', i === g.said - 1);
  });
  $('next').firstElementChild.textContent = PHRASE[Math.min(9, g.said)];
  $('next').classList.toggle('last', g.said === 9);
}
let early = false; // 早口の指を、1つだけ待たせておく
function speak() {
  if (!g || g.over || app.dataset.screen !== 'play' || g.phase !== 'wall') return;
  sfx.wake();
  if (!say(g)) {
    early = true;
    return;
  }
  early = false;
  sfx.say(g.said - 1);
  if (g.said === 4) tell(''); // 前の回の1行はすこし残す
  if (g.said === 2 && !save.said) {
    save.said = true;
    FirstHand.hide();
    keep();
  }
  chalk();
  if (g.phase === 'turn') sfx.turn();
}
function looking() {
  app.dataset.view = 'look';
  pan = 0;
  stirred = new Map();
  tell('');
  const m = left(g).filter((k) => k.moved);
  if (!save.pointed && m.length) {
    const k = m[0];
    const p = () => {
      const q = placeOf(E, { ...k, d: show.get(k.id) });
      return [q.x, q.y + 6];
    };
    const box = document.createElement('i');
    box.id = 'hint';
    box.style.cssText = 'position:absolute;width:20px;height:20px;margin:-10px;pointer-events:none';
    $('hint')?.remove();
    $('play').append(box);
    FirstHand.show({
      at: () => {
        const [x, y] = p();
        box.style.left = `${x}px`;
        box.style.top = `${y}px`;
        return g.phase === 'look' && !k.out ? box : null;
      },
      text: 'うごいた子を 押す',
    });
  }
  if (!m.length && mode.kind === 'week' && !save.days[mode.i].won && mode.i < 2) tell(evenly() ? 'だれも うごいていない。\n同じ 速さだと、みんな 止まれる。\nとちゅうで 急に 早口に' : 'だれも うごいていない。\n前の回と ちがう 所で、速さを 変えて みる');
  $('live').textContent = m.length ? `ふりむいた。${left(g).map((k, i) => `${i + 1} ${k.name}${k.moved ? '、ゆれている' : ''}`).join('。')}` : 'ふりむいた。だれも うごいていない。';
}
/** いま言った 10文字は、だいたい同じ速さだったか */
function evenly() {
  const b = g.beats;
  const mean = b.reduce((x, y) => x + y, 0) / b.length;
  return Math.max(...b) < mean * 1.7 && Math.min(...b) > mean * 0.5;
}
function away() {
  if (!g || g.phase !== 'look' || g.over) return;
  face(g);
  turned();
}
/** 壁へむきなおったあと。 */
function turned() {
  FirstHand.hide();
  if (g.over) return;
  toWall();
  tell(thought(g));
}

/* ---- 「うごいた！」 ---- */
function pick(x, y) {
  let best = null;
  for (const k of left(g)) {
    const p = placeOf(E, { ...k, d: show.get(k.id) });
    const w = p.s * (k.two ? 0.62 : k.kame ? 0.95 : 0.36);
    const dx = Math.max(0, Math.abs(x - p.x) - w);
    const dy = Math.max(0, y - p.y, p.y - p.s * (k.id === 'tama' ? 1.65 : 1.05) - y);
    const far = Math.hypot(dx, dy);
    if (far < 26 && (!best || far < best.far || (far === best.far && k.d < best.k.d))) best = { k, far };
  }
  if (best) accuse(best.k);
}
function accuse(k) {
  const was = placeOf(E, { ...k, d: show.get(k.id) });
  const hit = point(g, k.id);
  if (hit === null) return;
  if (hit) {
    sfx.got();
    gone.push({ k, t: 0, from: was });
    bubbles.push({ k, text: k.two ? '「あっ」「あっ」' : 'あっ', t: 0, at: was });
    $('live').textContent = `${k.name}を つかまえた`;
    if (!save.pointed) {
      save.pointed = true;
      FirstHand.hide();
      keep();
    }
  } else if (k.kame) {
    bubbles = bubbles.filter((b) => b.k !== k);
    bubbles.push({ k, text: '……', t: 0 });
  } else {
    sfx.no();
    bubbles = bubbles.filter((b) => b.k !== k);
    bubbles.push({ k, text: 'うごいてないもん！', t: 0, no: true });
    $('live').textContent = `${k.name}は うごいていなかった。3歩 近づいた`;
  }
}

/* ---- おわり ---- */
function finish() {
  ended = true;
  FirstHand.hide();
  const n = caughtOf(g).length;
  const ok = won(g);
  if (mode.kind === 'week') {
    const d = save.days[mode.i];
    d.tries++;
    if (g.over !== 'touch') d.best = Math.max(d.best, n);
    d.won ||= ok;
  }
  save.total += n;
  keep();
  $('foot').hidden = true;
  const all = g.kids.filter((k) => !k.kame).length;
  $('endTitle').textContent = g.over === 'touch' ? 'タッチ！' : g.over === 'all' ? 'ぜんいん つかまえた' : `${n}人 つかまえた`;
  $('endLine').textContent = lineOf(n, all, ok);
  $('score').innerHTML = strip();
  const more = mode.kind === 'week' && ok && mode.i + 1 < EVENINGS.length;
  $('on').textContent = !ok ? 'もう一度' : more ? 'つぎの 夕方へ' : 'べつの 夕方へ';
  $('again').textContent = ok ? 'もう一度' : '夕方を えらぶ';
  // 「言う」と同じ場所に出るので、続けて押している指では すすまないように
  lock();
  $('end').hidden = false;
  tell('');
  $('live').textContent = `${$('endTitle').textContent}。${$('endLine').textContent}`;
  if (ok) sfx.win();
  else if (g.over === 'dusk') sfx.chime();
  report(n, all);
  $('more').hidden = !run.learn(g);
  $('more').textContent = 'いまの 言い方の 鬼から 逃げる';
}
function lock(sec = 1) {
  $('on').disabled = $('again').disabled = $('more').disabled = true;
  unlock = now + sec;
}
/** 同じ夕方に2回負けたら、つかまらなかった子のことを1つ。言うことは、tests/ugoitenaimon.test.ts が本当か確かめる。 */
function lesson(ok) {
  if (ok || mode.kind !== 'week' || save.days[mode.i].tries < 2) return '';
  const k = left(g).filter((q) => q.mem >= 0.6).sort((a, b) => b.mem - a.mem)[0];
  return k ? `${k.name}は前の回の リズムを おぼえている。\n1回 ゆっくり 言って、つぎの回を 早口に。` : '';
}
function lineOf(n, all, ok) {
  const tip = lesson(ok);
  if (tip) return `${g.over === 'touch' ? `${g.toucher.name}の 手がせなかに。` : `あと${g.ev.goal - n}人 つかまえれば 勝ち。`}\n${tip}`;
  if (g.over === 'touch') return g.toucher.kame ? '部長の 手がせなかに。\nうごいた ところはだれも 見ていない。' : `${g.toucher.name}の 手がせなかに とどいた。`;
  const rest = left(g).sort((a, b) => a.d - b.d);
  const near = rest[0];
  const how = near ? (near.kame ? `部長は あと${(near.d - TOUCH).toFixed(1)}m。うごいた ところはだれも 見ていない。` : `${near.name}があと${(near.d - TOUCH).toFixed(1)}mの 所まで 来ていた。`) : 'みんなで 手を つないで帰る。';
  const why = g.over === 'dusk' ? thought(g) : '';
  return `${ok ? how : `5時の チャイム。あと${g.ev.goal - n}人 つかまえれば 勝ち。\n${how}`}${why ? `\n${why}` : ''}`;
}
/** 自分の「だるまさんがころんだ」を、点のならびで。間があくほど、はなれる。 */
function strip() {
  const rows = g.log.slice(-10);
  const long = Math.max(2.2, ...rows.map((l) => l.beats.reduce((a, b) => a + b, 0)));
  const H = 17;
  const dots = rows
    .map((l, i) => {
      let x = 0;
      const y = i * H + 9;
      const at = [0, ...l.beats.map((b) => (x += b))].map((t) => 8 + (t / long) * 268);
      const who = l.caught.map((id, j) => `<circle cx="${304 + j * 15}" cy="${y}" r="6" fill="${COLOURS[id].hat && id !== 'non' ? COLOURS[id].hat : COLOURS[id].coat}"/>`).join('');
      return `<path d="M8 ${y}H${at.at(-1).toFixed(1)}" stroke="rgba(255,240,207,.28)" stroke-width="1.5"/>${at.map((q, j) => `<circle cx="${q.toFixed(1)}" cy="${y}" r="${j === 9 ? 5 : 3.2}" fill="${j === 9 ? SUN : CREAM}"/>`).join('')}${who}`;
    })
    .join('');
  return `<svg viewBox="0 0 390 ${rows.length * H + 2}" role="img" aria-label="あなたの、だるまさんがころんだの リズム。1段が1回">${dots}</svg><p class="key">1だんが 1回ぶん。点は、1字ずつ 言った ところ。右は つかまえた子</p>`;
}
function report(n, all) {
  try {
    const text = `うごいてないもん「${g.ev.name}」\n${g.over === 'touch' ? `${g.toucher.name}に タッチされた（つかまえたのは ${n}人）` : `${all}人のうち ${n}人 つかまえた`}`;
    let image;
    try {
      image = photo(n, all);
    } catch {
      /* 絵がなくても、字は送る */
    }
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
function photo(n, all) {
  const cc = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const p = cc.getContext('2d');
  const e = { ...eyeOf(1280, 800), hy: 330 };
  yard(p, e, duskOf(g));
  const line = g.kids;
  line.forEach((k, i) => {
    const x = 640 + (i - (line.length - 1) / 2) * Math.min(230, 1100 / line.length);
    const s = 300 * k.tall;
    const at = { x, y: 640, s };
    longShadow(p, e, at, k.two);
    p.save();
    p.translate(x, 640);
    p.scale(s, s);
    kid(p, k.id, { step: k.out ? 0 : 1.2, tilt: 0, t: 1, k: k.out ? 0 : 0.72, face: k.out ? 'cry' : '' });
    p.restore();
  });
  p.textAlign = 'center';
  p.fillStyle = CREAM;
  p.font = "400 104px 'Yuhi', sans-serif";
  p.fillText(g.over === 'touch' ? `${g.toucher.name}に タッチされた` : `${all}人のうち ${n}人`, 640, 142, 1200);
  p.font = "400 46px 'Yuhi', sans-serif";
  p.fillText(`${g.ev.name}`, 640, 752);
  return cc.toDataURL('image/jpeg', 0.86);
}
$('on').onclick = () => {
  if (run.on) return run.act();
  if (!won(g)) begin(mode);
  else if (mode.kind === 'week' && mode.i + 1 < EVENINGS.length) begin({ kind: 'week', i: mode.i + 1 });
  else begin(any());
};
$('again').onclick = () => (run.on ? run.again() : won(g) ? begin(mode) : days());
$('more').onclick = () => (run.on ? run.send($('more')) : run.own());
const any = () => ({ kind: 'any', no: 1 + Math.floor(Math.random() * 9998) });

/* ---- 絵 ---- */
function layout() {
  px = Math.min(2.5, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * px);
  cv.height = Math.round(innerHeight * px);
  W = wallOf(innerWidth, innerHeight);
  E = eyeOf(innerWidth, innerHeight);
  back = null;
  c.setTransform(px, 0, 0, px, 0, 0);
  if (run.on) run.layout();
}
addEventListener('resize', () => app.dataset.screen === 'play' && layout());
/** 動かないうしろの絵は、1回につき1枚かいて、使いまわす。 */
let back = null;
function ground(kind) {
  const d = Math.round(duskOf(g) * 100) / 100;
  if (!back || back.kind !== kind || back.d !== d) {
    const cc = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height });
    const p = cc.getContext('2d');
    p.scale(px, px);
    if (kind === 'wall') wall(p, W, d);
    else yard(p, E, d);
    back = { kind, d, cc };
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(back.cc, 0, 0);
  c.setTransform(px, 0, 0, px, 0, 0);
}
/** うごきの大きさ。後の夕方ほど、小さい。 */
const strength = () => (mode.kind === 'week' ? [1.5, 1.35, 1.2, 1.1, 1, 0.9][mode.i] : 1);
/** うごきはじめた子を おぼえる（ゆれと土ぼこりは、そこから数える） */
function watch() {
  for (const k of g.kids) {
    if (k.out || k.kame || !k.moved) continue;
    const kind = k.hops > 0 ? 'hop' : k.stirred === 'balloon' && k.v <= CREEP ? 'balloon' : 'body';
    const was = stirred.get(k.id);
    if (!was || (kind === 'hop' && was.kind !== 'hop')) stirred.set(k.id, { at: g.pt, kind });
  }
}
/** ゆれ。止まりきれずに、大きく2〜3回 */
const wobble = (u) => (u > 0 && u < 1.8 ? Math.sin(u * 12) * Math.exp(-u * 1.7) : 0);
/** ふりむかれた子の、からだのようす。うごいていない子は、ぴくりともしない。 */
function pose(k) {
  const t = g.pt;
  if (g.phase !== 'look') return { step: k.step, tilt: Math.sin(k.step) * 0.05, flap: 0, drift: k.v ? -0.16 + Math.sin(k.step) * 0.08 : 0, t: g.t };
  const m = stirred.get(k.id);
  if (!m) return { step: k.step, tilt: 0, flap: 0, drift: 0, t: 0 };
  const a = strength();
  const u = t - m.at;
  const fade = Math.max(0, 1 - u / 1.8);
  let tilt = 0;
  let flap = 0;
  let drift = k.sway ? wobble(u) * 0.55 * a : 0;
  if (k.tipAt && t < k.tipAt) tilt = Math.max(0, t - k.tipAt + TIP) * 0.6 * a + Math.sin(t * 40) * 0.03;
  else if (m.kind !== 'balloon') tilt = wobble(u) * 0.25 * a;
  if (m.kind !== 'balloon') flap = fade * Math.min(1, a);
  return { step: k.step, tilt, flap, drift, t: g.t };
}
/** 影は、からだに すこし おくれて ゆれる */
function lag(k) {
  const m = g.phase === 'look' && stirred.get(k.id);
  return m && m.kind !== 'balloon' ? wobble(g.pt - m.at - 0.16) * 0.55 * strength() : 0;
}
/** 足もとの土ぼこり。からだが うごいた子だけ */
function dust(k, p) {
  const m = stirred.get(k.id);
  if (!m || m.kind === 'balloon') return;
  const u = g.pt - m.at;
  if (u < 0 || (k.tipAt && g.pt < k.tipAt)) return;
  const a = strength();
  const s = Math.max(p.s, 80) * (k.two ? 1.4 : 1);
  const out = 1 - Math.exp(-u * 3.5);
  c.fillStyle = '#ffe0a8';
  c.globalAlpha = Math.max(0, 0.75 - u * 0.32);
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const n = Math.floor(i / 2);
    const x = p.x + side * s * (0.12 + out * (0.08 + n * 0.09) * a);
    const y = p.y - s * (0.005 + out * (n % 2 ? 0.09 : 0.03) * a + (i % 3) * 0.012);
    c.beginPath();
    c.arc(x, y, s * (0.018 + out * 0.028) * a * (1 - n * 0.13) * (i % 3 ? 1 : 1.35), 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}
const word = (text, x, y, size, col, edge = INK) => {
  c.font = `400 ${size}px 'Yuhi', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.26;
  c.strokeStyle = edge;
  const w = c.measureText(text).width / 2 + 8;
  const at = clamp(x, w, innerWidth - w);
  c.strokeText(text, at, y);
  c.fillStyle = col;
  c.fillText(text, at, y);
};
/** つかまえた子は、足もとに、手をつないでならぶ。 */
function slot(i) {
  const side = i % 2 ? 1 : -1;
  const n = Math.floor(i / 2);
  return { x: innerWidth / 2 + side * (Math.min(innerWidth * 0.44, 260) - n * 46), y: innerHeight - 22, s: 62 };
}
/** 日がくれたら、つかまえた子と手をつないで、夕日の前に。 */
function parade() {
  const top = innerHeight - $('end').offsetHeight;
  const n = gone.length;
  const wide = gone.map((q) => (q.k.two ? 1.25 : 0.62));
  const all = wide.reduce((a, b) => a + b, 0);
  const s = Math.min(170, (innerWidth - 24) / all, (top - 70) * 0.5);
  const y = Math.min(top - 26, E.hy + s * 1.05);
  let x = innerWidth / 2 - (all * s) / 2;
  gone.forEach((q, i) => {
    const at = { x: x + (wide[i] * s) / 2, y, s: s * q.k.tall * 0.8 };
    x += wide[i] * s;
    longShadow(c, E, at, q.k.two);
    c.save();
    c.translate(at.x, at.y - (calm || !won(g) ? 0 : Math.abs(Math.sin(now * 5 + i * 0.9)) * s * 0.07));
    c.scale(at.s, at.s);
    kid(c, q.k.id, { step: 0, tilt: 0, flap: won(g) ? 0.5 : 0, t: now * 0.35 + i, face: won(g) ? 'say' : 'cry', k: 0.05 });
    c.restore();
  });
}
/** タッチした子が、夕日を せにして、すぐ そこに 立っている。 */
function tagged() {
  const k = g.toucher;
  const top = innerHeight - $('end').offsetHeight;
  const s = Math.min((top - 90) / (k.kame ? 0.9 : k.id === 'tama' ? 1.8 : 1.25), (innerWidth * (k.kame || k.two ? 0.4 : 0.8)) / (k.two ? 1 : 0.9));
  const y = top - 18;
  c.save();
  c.translate(innerWidth / 2, y);
  c.scale(s, s);
  kid(c, k.id, { step: 1.5, tilt: -0.08, flap: calm ? 0.4 : Math.max(0, 1 - (overAt - 1.8)) * 0.6 + 0.3, t: overAt, face: 'say', k: 0.05 });
  c.restore();
}
function line() {
  if (ended) return g.over === 'touch' ? tagged() : parade();
  gone.forEach((q, i) => {
    const to = slot(i);
    const k = calm ? 1 : clamp((q.t - 0.45) / 0.5);
    if (g.phase === 'look' || g.over === 'all' ? false : k < 1) q.t = 9;
    const e = k * k * (3 - 2 * k);
    const s = (q.from.s + (to.s * (q.k.two ? 0.8 : q.k.tall / 1.3) - q.from.s) * e) * 1;
    c.save();
    c.translate(q.from.x + (to.x - q.from.x) * e, q.from.y + (to.y - q.from.y) * e - Math.sin(e * Math.PI) * 60);
    c.scale(s, s);
    kid(c, q.k.id, { step: e < 1 ? g.t * 12 : 0, tilt: 0, flap: 0, t: g.t, face: e < 1 ? 'oops' : 'cry', k: 0.05 });
    c.restore();
  });
}
const strides = new Map();
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - now);
  now = t;
  if (app.dataset.screen !== 'play') return;
  if (unlock && now > unlock && !$('end').hidden) {
    unlock = 0;
    $('on').disabled = $('again').disabled = $('more').disabled = false;
  }
  if (run.on) return run.frame($('sheet').hidden ? dt : 0);
  if (!g || !W) return;
  if (!g.over) {
    acc += dt;
    while (acc >= 1 / 60 && !g.over) {
      const was = g.phase;
      const tips = was === 'look' ? g.kids.filter((k) => k.tipAt).length : 0;
      tick(g, 1 / 60);
      acc -= 1 / 60;
      if (early && g.phase === 'wall') speak();
      if (was === 'turn' && g.phase === 'look') looking();
      if (was === 'look' && g.phase === 'wall') turned();
      if (was === 'look' && tips > g.kids.filter((k) => k.tipAt).length) sfx.hop();
    }
  } else {
    g.pt += dt;
    g.t += dt;
    overAt += dt;
    if (!ended && overAt > (g.over === 'dusk' ? 0.1 : g.over === 'touch' ? 1.9 : 1.15)) finish();
  }
  if (g.over === 'touch' && !g.tapped) {
    g.tapped = true;
    sfx.touch();
    $('chalk').hidden = true;
  } else if (!g.over) $('chalk').hidden = false;
  for (const k of g.kids) {
    const d = show.get(k.id);
    show.set(k.id, d + (k.d - d) * Math.min(1, dt * (d - k.d > 0.4 ? 5 : 30)));
    const n = Math.floor(k.step / Math.PI);
    if (strides.get(k.id) !== n && !k.out && g.phase === 'wall') sfx.step(clamp(1 - k.d / 13));
    strides.set(k.id, n);
  }
  gone.forEach((q) => (q.t += dt));
  pan = Math.min(1, pan + dt / 0.16);
  const dusk = duskOf(g);
  // 負けたときは、ふりかえった広場で、だれが タッチしたかを見せる
  if (app.dataset.view === 'wall' && !(ended && g.over === 'touch')) {
    ground('wall');
    for (const k of left(g).sort((a, b) => b.d - a.d)) {
      if (k === g.toucher) continue;
      castShadow(c, W, k, pose(k), dusk);
    }
    myShadow(c, W, t);
    if (g.toucher) {
      const k = g.toucher;
      const e = clamp(overAt / 0.18);
      castShadow(c, W, { ...k, lane: k.lane * (1 - e) + Math.sign(k.lane) * 0.26 * e, d: 0.8 }, { step: 1.5, tilt: -Math.sign(k.lane) * 0.12 * e, flap: 0.5, t: 0 }, dusk);
      if (overAt > 0.12) word('タッチ！', innerWidth / 2, W.base * 0.36, Math.min(84, innerWidth * 0.2), SUN);
    }
    if (g.phase === 'turn' && !calm) whip(clamp(g.pt / 0.24));
  } else {
    ground('look');
    if (g.phase === 'look') watch();
    const all = left(g).sort((a, b) => b.d - a.d);
    if (!ended) for (const k of all) longShadow(c, E, placeOf(E, { ...k, d: show.get(k.id) }), k.two || k.kame, lag(k));
    if (!ended) all.forEach((k) => {
      const p = placeOf(E, { ...k, d: show.get(k.id) });
      const hop = show.get(k.id) - k.d > 0.05 ? Math.abs(Math.sin(show.get(k.id) * 6)) * p.s * 0.12 : k.hops > 0 ? Math.abs(Math.sin(k.hops * 14)) * p.s * 0.05 : 0;
      const b = bubbles.find((q) => q.k === k);
      c.save();
      c.translate(p.x, p.y - hop);
      c.scale(p.s, p.s);
      kid(c, k.id, { ...pose(k), face: b?.no ? 'say' : '', k: 0.12 + dusk * 0.12 });
      c.restore();
      if (g.phase === 'look') dust(k, p);
      if (keys) word(String(g.kids.filter((q) => !q.out).indexOf(k) + 1), p.x, p.y + 16, 22, SUN);
    });
    $('back').style.setProperty('--rest', String(clamp(1 - g.pt / LOOK)));
  }
  line();
  bubbles = bubbles.filter((b) => (b.t += dt) < 1.3 && g.phase === 'look');
  for (const b of bubbles) {
    const p = b.at ?? placeOf(E, { ...b.k, d: show.get(b.k.id) });
    const pop = Math.min(1, 0.6 + b.t * 5);
    word(b.text, p.x, p.y - p.s * (b.k.id === 'tama' ? 1.75 : 1.15) - 16, (b.no ? 30 : 34) * pop, b.no ? CREAM : SUN);
  }
  if (pan < 1 && !calm) whip(1 - pan);
}
/** 首をまわすあいだの、流れる景色。 */
function whip(k) {
  c.globalAlpha = k * 0.85;
  for (let i = 0; i < 9; i++) {
    c.fillStyle = [SUN, '#f7944a', INK, '#ec7f3c', CREAM][i % 5];
    c.fillRect(0, (innerHeight / 9) * i + Math.sin(i * 7) * 14, innerWidth, innerHeight / 9 + 18);
  }
  c.globalAlpha = 1;
}

/* ---- 入力 ---- */
$('next').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  speak();
});
$('next').addEventListener('click', (e) => e.detail === 0 && speak());
$('back').onclick = away;
$('dash').addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('contextmenu', (e) => e.preventDefault());
$('dash').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  run.press(true);
});
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => run.press(false));
cv.addEventListener('pointerdown', (e) => {
  if (run.on) return run.press(true);
  if (!g || g.over) return;
  if (g.phase === 'wall') speak();
  else if (g.phase === 'look') pick(e.clientX, e.clientY);
});
// 結果が出たあとも 押しつづけていたら、手が 止まるまで 待つ
const stillBusy = () => unlock && (unlock = Math.max(unlock, now + 0.6));
addEventListener('pointerdown', stillBusy, true);
addEventListener('keydown', stillBusy, true);
addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (run.on && app.dataset.screen === 'play' && $('sheet').hidden && $('end').hidden) {
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') {
      if (e.key !== 'Enter' || document.activeElement?.tagName !== 'BUTTON' || document.activeElement === $('dash')) {
        e.preventDefault();
        if (!e.repeat) run.press(true);
      }
    }
    return;
  }
  if (app.dataset.screen !== 'play' || !g || g.over || !$('sheet').hidden) return;
  if (e.key === ' ' || (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON')) {
    e.preventDefault();
    keys = true;
    if (e.repeat) return;
    if (g.phase === 'wall') speak();
    else if (g.phase === 'look' && g.pt > 0.45) away();
  } else if (/^[1-7]$/.test(e.key) && g.phase === 'look') {
    keys = true;
    const k = left(g)[Number(e.key) - 1];
    if (k) accuse(k);
  } else if (e.key.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', () => run.press(false));
addEventListener('keyup', (e) => e.key === ' ' && app.dataset.screen === 'play' && !g?.over && e.preventDefault());

/* ---- 札 ---- */
function card(html, wire) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  wire?.();
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function days() {
  card(
    `<h2 id="cardTitle">夕方を えらぶ</h2><div class="days">${EVENINGS.map((ev, i) => {
      const d = save.days[i];
      const all = ev.kids.filter((id) => !KIDS[id].kame).length;
      return `<button class="day${d.won ? ' done' : ''}" data-i="${i}"${isOpen(i) ? '' : ' disabled'}><b>${ev.name}</b><span>${d.best ? `${all}人のうち ${d.best}人` : isOpen(i) ? `${all}人 来る` : 'まえの 日の あとで'}</span></button>`;
    }).join('')}<button class="day" data-any style="grid-column:1/-1"><b>べつの 夕方</b><span>来る子は 毎回ちがう。何回でも</span></button></div><button class="btn" data-close>とじる</button>`,
    () => {
      $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin({ kind: 'week', i: Number(b.dataset.i) })));
      $('card').querySelector('[data-any]').onclick = () => begin(any());
    },
  );
}
$('goList').onclick = days;
$('goRun').onclick = () => {
  sfx.wake();
  run.list();
};
$('goHelp').onclick = () =>
  card(`<h2 id="cardTitle">遊び方</h2><ul><li>押すたびに「だるまさんがころんだ」を 1文字 言う。10文字めで ふりむく。</li><li>かべの かげが、うしろの みんな。高く、くっきり してきたら、もう すぐ そこ。</li><li>ふりむいて うごいた子を 押すと、つかまえられる。うごいていない子を 押すと、3歩 近づかれる。</li><li>みんなは あなたの リズムを 聞いて、止まる ときを 決めている。</li><li>日が くれるまでに つかまえる。せなかに タッチされたら 負け。</li><li>「走る側」では、あなたが 走る。押しているあいだ 走り、はなすと 止まる。</li><li class="keys">キーボードはスペースで 1文字。ふりむいたら、数字で 指す。スペースで かべへ。走る側では、スペースを 押しているあいだ 走る。</li></ul><button class="btn" data-close>とじる</button>`);
const nextDay = () => {
  const i = save.days.findIndex((d) => !d.won);
  return i < 0 ? null : isOpen(i) ? i : 0;
};
$('go').onclick = () => {
  sfx.wake();
  const i = nextDay();
  begin(i === null ? any() : { kind: 'week', i });
};
function title() {
  app.dataset.screen = 'title';
  delete app.dataset.view;
  g = null;
  run.stop();
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const i = nextDay();
  $('goNote').textContent = i === null ? 'べつの 夕方' : i ? EVENINGS[i].name : '';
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
const run = runner({ $, app, cv, c, tell, word, card, read, write, slug: SLUG, calm, lock, layout });
shown();
title();
run.welcome();
requestAnimationFrame(frame);
