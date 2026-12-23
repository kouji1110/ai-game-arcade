import { INKS, creature, road, stroke } from './draw.js';
import { ROUNDS, SHOWN, practice } from './practice.js';
import { raceOf } from './race.js';
import { RESIDENTS, genesOf } from './residents.js';
import { MAX_STROKES, PAPER, buildRig, lengthOf } from './rig.js';
import { COURSES, FPS, PRAISES, RUN, courseOf, createSim, geneLength, praiseOf, run } from './sim.js';

const SLUG = 'rakugaki-aruku';
const $ = (id) => document.getElementById(id);
const app = $('app');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ymd = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
const BARN = 24;

/* ---- 記録 ---- */
const okStrokes = (v) => Array.isArray(v) && v.length > 0 && v.length <= MAX_STROKES && v.every((s) => Array.isArray(s?.pts) && s.pts.length > 1 && s.pts.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)));
function load() {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(`${SLUG}:save`)) || {};
  } catch {
    /* 記録なしで遊べる */
  }
  const pets = (Array.isArray(d.pets) ? d.pets : []).filter((p) => p && okStrokes(p.strokes) && buildRig(p.strokes)).map((p) => ({ id: Number(p.id) || 1, name: String(p.name || '').slice(0, 10), strokes: p.strokes, learned: p.learned && typeof p.learned === 'object' ? p.learned : {} }));
  return { pets: pets.slice(0, BARN), next: Number(d.next) || pets.length + 1, race: d.race && typeof d.race === 'object' ? d.race : {}, best: Number(d.best) || 0, mute: d.mute === true };
}
const save = load();
function keep() {
  try {
    localStorage.setItem(`${SLUG}:save`, JSON.stringify(save));
    if (save.best > 0) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `10秒で ${save.best.toFixed(1)}m・小屋に ${save.pets.length}ひき`, updatedAt: Date.now() }));
  } catch {
    /* 同上 */
  }
}
function markDaily(day) {
  try {
    const key = `arcade:daily:${SLUG}`;
    const list = JSON.parse(localStorage.getItem(key) ?? '[]');
    localStorage.setItem(key, JSON.stringify([...new Set([...(Array.isArray(list) ? list : []), day])].sort().slice(-400)));
  } catch {
    /* 同上 */
  }
}

/* ---- 音 ---- */
let ac;
function tone(freq, at = 0, len = 0.1, type = 'triangle', vol = 0.12) {
  if (save.mute) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  } catch {
    /* 音なしで遊べる */
  }
}
const cheer = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.2));

/* ---- 画面 ---- */
function show(name) {
  app.dataset.screen = name;
  stopWork();
  mode = null;
  if (name === 'title') refreshTitle();
  if (name === 'draw') paintPaper();
  if (name === 'barn') paintBarn();
}
function fit(canvas) {
  const r = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [Math.round(canvas.clientWidth * r), Math.round(canvas.clientHeight * r)];
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  return { c: canvas.getContext('2d'), w: canvas.clientWidth, h: canvas.clientHeight, r };
}
function refreshTitle() {
  $('barnCount').textContent = save.pets.length ? ` ${save.pets.length}ひき` : '';
  const done = save.race[ymd()];
  $('raceNote').textContent = done ? `きょうは ${done.place}着` : `${raceOf(ymd()).course.name}・相手3人`;
}

/* ---- かく ---- */
let strokes = [];
let color = 1;
let pen = null;
let editing = null; // 直しているときは、その子
let past = [];
const TIPS = {
  empty: 'まるをかいて、下に線を2本。それだけで歩けます。',
  small: '小さすぎて、立てません。もう少し大きく。',
  stiff: 'かたい体ができました。線をつけると、足になります。',
  full: '線は16本までです。',
};
function paintPaper() {
  const { c, w, r } = fit($('paper'));
  const k = (w / PAPER.w) * r;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(k, 0, 0, k, 0, 0);
  c.fillStyle = '#f3e3d3';
  c.fillRect(0, 262, PAPER.w, 40);
  const rig = strokes.length ? buildRig(strokes) : null;
  if (!strokes.length && !pen) {
    c.save();
    c.globalAlpha = 0.16;
    for (const s of [{ c: 0, pts: ring(180, 120, 66, 48) }, { c: 0, pts: [[156, 160], [146, 256]] }, { c: 0, pts: [[204, 160], [214, 256]] }]) {
      c.setLineDash([12, 12]);
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      s.pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.stroke();
    }
    c.restore();
  }
  if (rig) {
    const sim = still(rig);
    c.save();
    c.translate(sim.mid, sim.low);
    creature(c, rig, sim);
    // 曲がる所を、点で見せる
    for (const j of new Set(rig.hinges.map((h) => h[1]))) {
      c.beginPath();
      c.arc(sim.x[j], sim.y[j], 5.5, 0, 7);
      c.fillStyle = '#ffe500';
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = INKS[0];
      c.stroke();
    }
    c.restore();
  } else for (const s of strokes) stroke(c, s.pts, INKS[s.c], false);
  if (pen && pen.pts.length > 1) stroke(c, pen.pts, INKS[pen.c], false);
  const n = rig ? new Set(rig.hinges.map((h) => h[1])).size : 0;
  const ready = n > 0;
  $('tip').textContent = !strokes.length ? TIPS.empty : !rig ? TIPS.small : !ready ? TIPS.stiff : strokes.length >= MAX_STROKES ? TIPS.full : `曲がる所が ${n}か所。黄色い点が、ひざやつけ根になります。`;
  $('toStage').setAttribute('aria-disabled', String(!ready));
  $('undo').setAttribute('aria-disabled', String(!past.length));
  $('clear').setAttribute('aria-disabled', String(!strokes.length));
}
const ring = (x, y, rx, ry) => Array.from({ length: 40 }, (_, i) => [x + rx * Math.cos((i / 39) * 6.2832), y + ry * Math.sin((i / 39) * 6.2832)]);
const still = (rig) => {
  return createSim(rig, [1, ...Array(geneLength(rig) - 1).fill(0)], COURSES[0]);
};
function at(e) {
  const b = $('paper').getBoundingClientRect();
  const v = (n, max) => Math.round(Math.max(6, Math.min(max - 6, n)));
  return [v(((e.clientX - b.left) / b.width) * PAPER.w, PAPER.w), v(((e.clientY - b.top) / b.height) * PAPER.h, 262)];
}
const change = (next) => {
  past.push(strokes);
  past = past.slice(-40);
  strokes = next;
  paintPaper();
};
$('paper').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (pen || strokes.length >= MAX_STROKES) return;
  $('paper').setPointerCapture(e.pointerId);
  pen = { id: e.pointerId, c: color, pts: [at(e)] };
});
$('paper').addEventListener('pointermove', (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  for (const q of e.getCoalescedEvents?.() || [e]) {
    const p = at(q);
    const last = pen.pts[pen.pts.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 4) pen.pts.push(p);
  }
  paintPaper();
});
const lift = (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  const { c, pts } = pen;
  pen = null;
  if (pts.length > 1 && lengthOf(pts) >= 8) {
    change([...strokes, { c, pts }]);
    tone(300 + strokes.length * 40, 0, 0.08);
  } else paintPaper();
};
$('paper').addEventListener('pointerup', lift);
$('paper').addEventListener('pointercancel', lift);
const NAMES = ['くろ', 'あか', 'あお', 'きいろ', 'みどり'];
INKS.forEach((ink, i) => {
  const b = document.createElement('button');
  b.style.setProperty('--c', ink);
  b.setAttribute('aria-label', NAMES[i]);
  b.setAttribute('aria-pressed', String(i === color));
  b.onclick = () => {
    color = i;
    [...$('crayons').children].forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
  };
  $('crayons').append(b);
});
const undo = () => {
  if (!past.length) return;
  strokes = past.pop();
  paintPaper();
};
$('undo').onclick = undo;
$('clear').onclick = () => strokes.length && change([]);
let lent = Math.floor(Math.random() * 7);
$('borrow').onclick = () => {
  const r = RESIDENTS[lent++ % (RESIDENTS.length - 1)];
  change(r.strokes.map((s) => ({ c: s.c, pts: s.pts.map((p) => p.slice()) })));
};
function openPaper(pet = null) {
  editing = pet;
  strokes = pet ? pet.strokes : [];
  past = [];
  show('draw');
}
$('goDraw').onclick = () => openPaper();
$('barnDraw').onclick = () => openPaper();
$('toStage').onclick = () => {
  if ($('toStage').getAttribute('aria-disabled') === 'true') return;
  if (editing) {
    const before = JSON.stringify(editing.strokes);
    if (before !== JSON.stringify(strokes)) {
      const rig = buildRig(strokes);
      editing.strokes = strokes;
      // 関節の数が同じなら、覚えたことをたたき台にする。ちがえば、はじめから
      for (const [k, v] of Object.entries(editing.learned)) if (v.g.length !== geneLength(rig)) delete editing.learned[k];
      if (inBarn(editing)) keep();
    }
    openStage(editing);
  } else openStage({ id: 0, name: '', strokes, learned: {} });
};

/* ---- 練習と本番 ---- */
let mode = null; // idle / train / real / done / race
let pet = null;
let rig = null;
let course = COURSES[0];
let praise = PRAISES[0];
let actors = []; // { rig, sim, ghost }
let clock = 0;
let work = null;
let notes = [];
let shownRound = 0;
let bestShown = 0;
let lastStats = null;
let race = null;
let blink = 0;
const inBarn = (p) => save.pets.includes(p);
const keyOf = () => `${praise.id}:${course.id}`;

function stopWork() {
  work?.stop();
  work = null;
}
/** 練習をはじめる。Worker が使えないときは、画面の合間に少しずつ。 */
function startWork(data, onNote) {
  let live = true;
  const slow = async () => {
    let t = performance.now();
    const rest = async () => {
      if (performance.now() - t < 7) return;
      await new Promise((ok) => setTimeout(ok, 0));
      t = performance.now();
    };
    for await (const n of practice(data, rest)) {
      if (!live) return;
      onNote(n);
    }
  };
  let worker = null;
  let heard = false;
  try {
    worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      heard = true;
      if (live) onNote(e.data);
    };
    worker.onerror = () => {
      worker.terminate();
      if (live && !heard) slow();
    };
    worker.postMessage(data);
  } catch {
    slow();
  }
  return { stop: () => {
    live = false;
    worker?.terminate();
  } };
}
function openStage(p) {
  show('stage');
  pet = p;
  rig = buildRig(p.strokes);
  race = null;
  idle();
}
const learned = () => {
  const v = pet.learned[keyOf()];
  return v && Array.isArray(v.g) && v.g.length === geneLength(rig) ? v : null;
};
function idle() {
  mode = 'idle';
  const known = learned();
  actors = [{ rig, sim: createSim(rig, [1, ...Array(geneLength(rig) - 1).fill(0)], course), still: true }];
  $('where').textContent = pet.name || 'なまえは、まだない';
  $('big').textContent = '';
  $('small').textContent = '';
  $('shout').textContent = known ? `「${praise.name}」を、この道で ${known.n}回練習しました。` : 'まだ、立ちかたしか知りません。何をしたら、ほめますか？';
  const chips = (list, now, kind) => `<div class="chips" role="group">${list.map((x) => `<button class="chip" data-${kind}="${x.id}" aria-pressed="${x === now}">${x.name}</button>`).join('')}</div>`;
  $('panel').innerHTML = `<h2>これをしたら、ほめる</h2>${chips(PRAISES, praise, 'praise')}<h2>練習する道</h2>${chips(COURSES, course, 'course')}
    <button class="btn main big" id="train">${known ? 'もう30回、練習する' : '30回、練習する'}</button>`;
  $('panel').querySelectorAll('[data-praise]').forEach((b) => (b.onclick = () => {
    praise = praiseOf(b.dataset.praise);
    idle();
    $('panel').querySelector(`[data-praise="${praise.id}"]`).focus({ preventScroll: true });
  }));
  $('panel').querySelectorAll('[data-course]').forEach((b) => (b.onclick = () => {
    course = courseOf(b.dataset.course);
    idle();
    $('panel').querySelector(`[data-course="${course.id}"]`).focus({ preventScroll: true });
  }));
  $('train').onclick = train;
}
function train() {
  stopWork();
  const known = learned();
  notes = [];
  shownRound = 0;
  bestShown = 0;
  mode = 'train';
  // 練習のたびに、ちがうことを試す
  const seed = 1 + (known ? known.n : 0) * 131 + (pet.id || 1) * 17;
  work = startWork({ strokes: pet.strokes, course: course.id, praise: praise.id, seed, from: known ? known.g : null }, (n) => notes.push(n));
  $('shout').textContent = '';
  $('panel').innerHTML = '<button class="btn" id="skip">とばして、本番へ</button>';
  let hurry = false;
  $('skip').onclick = () => {
    hurry = true;
    $('skip').textContent = 'いそいで練習しています…';
  };
  actors = [];
  clock = 0;
  const base = known ? known.n : 0;
  train.tick = () => {
    const end = notes.find((n) => n.round === ROUNDS);
    if (end && (hurry || shownRound === ROUNDS) && (hurry || clock > 3.6)) return learn(end.best, base + ROUNDS);
    const wait = clock > 3.3 || !actors.length;
    const next = notes.find((n) => n.round > shownRound);
    if (wait && next) {
      shownRound = next.round;
      const hero = createSim(rig, next.hero.genes, course);
      actors = [...next.ghosts.map((g) => ({ rig, sim: createSim(rig, g, course), ghost: true })), { rig, sim: hero, hero: true }];
      clock = 0;
      const got = praise.show(next.hero);
      const rec = got > bestShown + 0.3;
      if (rec) bestShown = got;
      $('small').textContent = `${base + next.round}回目の練習`;
      if (next.round === 1 && !base) $('shout').textContent = 'どうすれば進むのか、まだ何も分かりません。';
      else $('shout').textContent = rec ? 'いままでで、いちばん！' : '';
      if (rec && next.round > 1) tone(660, 0, 0.14), tone(880, 0.09, 0.2);
    } else if (clock > RUN && actors.length) {
      actors = [];
    }
    $('big').textContent = actors.length ? `${base + shownRound}回目` : '…';
    $('small').textContent = `${praise.name}、ほめる`;
  };
  train.tick();
}
function learn(best, n) {
  stopWork();
  const before = learned();
  const better = !before || best.score >= before.s;
  pet.learned[keyOf()] = { g: better ? best.genes : before.g, m: praise.show(better ? best : before.r), s: better ? best.score : before.s, n, r: better ? { m: best.m, up: best.up, air: best.air } : before.r };
  if (!inBarn(pet)) {
    pet.full = save.pets.length >= BARN;
    if (!pet.full) {
      pet.id = save.next++;
      pet.name ||= `らくがき${pet.id}ごう`;
      save.pets.push(pet);
    }
  }
  if (praise.id === 'far' || praise.id === 'stand') save.best = Math.max(save.best, pet.learned[keyOf()].r.m);
  keep();
  real();
}
function real() {
  const known = learned();
  lastStats = known.r;
  mode = 'real';
  clock = -1.2;
  actors = [{ rig, sim: createSim(rig, known.g, course), hero: true }];
  $('where').textContent = pet.name || 'なまえは、まだない';
  $('shout').textContent = '本番です。10秒。';
  $('small').textContent = '';
  $('panel').innerHTML = '';
}
const pick = (list, seed) => list[Math.abs(Math.floor(seed * 10)) % list.length];
function remark(r) {
  if (praise.id === 'jump') return r.air < 0.4 ? 'とんだ、と言えばとんでいます。' : r.up < 0.6 ? 'とぶのは上手。着地は、これから。' : pick(['着地のことは、まだほめられていません。', 'とんでいるあいだ、本人もおどろいています。'], r.air);
  if (praise.id === 'back') return -r.m < 1 ? 'うしろが、どっちか分かっていないようです。' : '前より速いかもしれません。前は、見えていません。';
  if (r.m < 0.6) return pick(['足をばたばたしたことは、おぼえました。', '今日は、ここまで。線をもう1本たすと、変わるかも。'], r.m);
  if (r.up < 0.45) return '「立て」とは、だれも言っていません。頭を下にしたほうが速いと、自分で気づきました。';
  if (r.up < 0.7) return pick(['歩くというより、ころがり方がうまくなりました。', '立っている時間より、たおれている時間のほうが速い子です。'], r.m);
  if (r.air > 0.9) return '歩くより、とんだほうが早いと気づきました。';
  return pick(['ちゃんと歩いています。だれにも教わっていません。', 'どこへ行くのかは、本人も知りません。', 'この歩きかたは、世界でこの子だけです。'], r.m);
}
function finish() {
  mode = 'done';
  const r = lastStats;
  const v = praise.show(r);
  $('big').textContent = `${v.toFixed(1)}m`;
  $('small').textContent = `${praise.unit}・${course.name}`;
  $('shout').textContent = remark(r);
  if (v > 1) cheer();
  const n = learned().n;
  const hint = praise.id === 'far' && r.up < 0.6 ? '「立って歩いたら」をほめてみる' : 'ほめかたを変える';
  $('panel').innerHTML = `${pet.full ? '<p>小屋がいっぱいで、この子は残せません。小屋で1ぴき出すと、入れます。</p>' : `<div class="name"><label for="nm">なまえ</label><input id="nm" maxlength="10" autocomplete="off" enterkeyhint="done" value="${esc(pet.name)}" /></div>`}
    <div class="grid"><button class="btn" id="other">${hint}</button><button class="btn" id="again">もう一度見る</button><button class="btn" id="fix">絵を直す</button><button class="btn" id="toRace">今日のかけっこへ</button></div>
    <button class="btn main big" id="more">もう30回、練習する</button>`;
  const nm = $('nm');
  if (nm) nm.onchange = () => {
    pet.name = nm.value.trim().slice(0, 10) || pet.name;
    $('where').textContent = pet.name;
    keep();
  };
  $('other').onclick = () => {
    if (hint.startsWith('「')) praise = PRAISES[1];
    idle();
  };
  $('again').onclick = real;
  $('fix').onclick = () => openPaper(pet);
  $('toRace').onclick = () => openRace(pet);
  $('more').onclick = train;
  const title = pet.name || 'らくがき';
  const did = praise.id === 'jump' ? `${v.toFixed(1)}m とびました` : praise.id === 'back' ? `10秒で、うしろへ ${v.toFixed(1)}m` : `10秒で ${v.toFixed(1)}m 歩きました`;
  send(`「${title}」が、${did}\n（${course.name}・練習 ${n}回）`, () => photo(did, `練習 ${n}回・${course.name}`));
}

/* ---- 送る絵 ---- */
function send(text, draw) {
  const msg = { type: 'arcade:result', slug: SLUG, text };
  try {
    msg.image = draw();
  } catch {
    /* 文字だけ送る */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* サイトの外で遊んでいるとき */
  }
}
function photo(line, sub, genes = learned().g) {
  const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const c = cv.getContext('2d');
  c.fillStyle = '#ff9f7a';
  c.fillRect(0, 0, 1280, 800);
  c.fillStyle = '#e9744c';
  c.fillRect(0, 640, 1280, 160);
  const sim = createSim(rig, genes, COURSES[0]);
  const size = 1.15;
  for (let i = 0; i < 120; i++) sim.step();
  for (const [x, k, ghost] of [[210, 0.62, '#f08a63'], [450, 0.8, '#f08a63'], [860, size, '']]) {
    for (let i = 0; i < 24; i++) sim.step();
    c.save();
    c.translate(x, 640);
    c.scale(k * 1.15, k * 1.15);
    c.translate(-sim.center(), 0);
    creature(c, rig, sim, { ghost });
    c.restore();
  }
  c.fillStyle = INKS[0];
  c.font = `900 66px ${FONT}`;
  c.fillText((pet.name || 'らくがき').slice(0, 10), 60, 110);
  c.font = `900 46px ${FONT}`;
  c.fillText(line, 60, 180);
  c.font = `800 32px ${FONT}`;
  c.fillText(sub, 60, 730);
  return cv.toDataURL('image/jpeg', 0.86);
}

/* ---- かけっこ ---- */
/** その道でいちばん速い動かしかた。ほかの道で覚えたことも、試してみる。 */
function fastest(p, on) {
  const r = buildRig(p.strokes);
  let best = null;
  for (const [k, v] of Object.entries(p.learned)) {
    if (!Array.isArray(v?.g) || v.g.length !== geneLength(r)) continue;
    const m = run(r, v.g, on).m;
    if (!best || m > best.m) best = { g: v.g, m, here: k.endsWith(`:${on.id}`) };
  }
  return best;
}
function openRace(p = null) {
  show('stage');
  race = { ...raceOf(ymd()), day: ymd() };
  course = race.course;
  mode = 'lineup';
  race.runner = p && Object.keys(p.learned).length ? p : null;
  const able = save.pets.filter((x) => Object.keys(x.learned).length).slice().reverse();
  race.runner ??= able[0] || null;
  lineup(able);
}
function lineup(able) {
  mode = 'lineup';
  clock = 0;
  const mine = race.runner && fastest(race.runner, course);
  const lane = (r, g, name, me) => ({ rig: r, sim: createSim(r, g, course), name, me, still: true, g });
  actors = race.rivals.map((id) => {
    const r = RESIDENTS.find((x) => x.id === id);
    return lane(buildRig(r.strokes), genesOf(id, course.id), r.name);
  });
  if (mine) actors.push(lane(buildRig(race.runner.strokes), mine.g, race.runner.name, true));
  $('where').textContent = '今日のかけっこ';
  $('big').textContent = course.name;
  $('small').textContent = '10秒で、いちばん遠くへ行った子の勝ち';
  $('shout').textContent = '';
  if (!race.runner) {
    $('panel').innerHTML = '<p id="noRunner"><b>走る子が、まだいません。まず1ぴき、かいてください。</b></p><button class="btn main big" id="first">かく</button>';
    $('first').onclick = () => openPaper();
    return;
  }
  $('panel').innerHTML = `${able.length > 1 ? `<div class="pick" role="group" aria-label="走る子">${able.map((p) => petCard(p, p === race.runner)).join('')}</div>` : ''}
    ${mine.here ? '' : `<button class="btn" id="here">この道は初めて。先に練習する</button>`}
    <button class="btn main big" id="go">よーい、どん</button>`;
  paintCards($('panel'));
  $('panel').querySelectorAll('.pet').forEach((b) => (b.onclick = () => {
    race.runner = save.pets.find((p) => p.id === Number(b.dataset.id));
    lineup(able);
  }));
  if ($('here')) $('here').onclick = practiceHere;
  $('go').onclick = () => {
    mode = 'race';
    clock = -1.6;
    actors.forEach((a) => (a.still = false));
    $('panel').innerHTML = '';
    $('small').textContent = '';
    [0, 0.55, 1.1].forEach((t) => tone(440, t, 0.12));
    tone(880, 1.6, 0.35);
  };
}
function practiceHere() {
  const [p, on] = [race.runner, course];
  course = on;
  praise = PRAISES[0];
  openStage(p);
  train();
}
function goal() {
  mode = 'goal';
  const order = actors.map((a) => ({ a, m: Math.max(0, a.sim.distance() / 100) })).sort((x, y) => y.m - x.m);
  const place = order.findIndex((o) => o.a.me) + 1;
  const old = save.race[race.day];
  save.race[race.day] = { place: old ? Math.min(old.place, place) : place };
  save.race = Object.fromEntries(Object.entries(save.race).slice(-60));
  keep();
  markDaily(race.day);
  if (place === 1) cheer();
  $('big').textContent = `${place}着`;
  $('small').textContent = `${course.name}・10秒`;
  const beat = order[place - 2];
  $('panel').innerHTML = `<ol class="places">${order.map((o, i) => `<li${o.a.me ? ' class="me"' : ''}><b>${i + 1}</b>${esc(o.a.name)}<span>${o.m.toFixed(1)}m</span></li>`).join('')}</ol>
    <div class="grid"><button class="btn" id="redo">ほかの子で走る</button><button class="btn" id="back">はじめの画面へ</button></div>
    <button class="btn main big" id="drill">${place === 1 ? 'もっと速くする' : `「${esc(beat.a.name)}」に勝つ練習をする`}</button>`;
  $('redo').onclick = () => openRace(race.runner);
  $('back').onclick = () => show('title');
  $('drill').onclick = practiceHere;
  const [name, m] = [race.runner.name, order[place - 1].m];
  pet = race.runner;
  rig = buildRig(pet.strokes);
  send(`今日のかけっこ（${course.name}）\n「${name}」が ${m.toFixed(1)}m で ${place}着`, () => {
    const g = actors.find((a) => a.me).g;
    return photo(`今日のかけっこ ${place}着`, `${course.name}・10秒で ${m.toFixed(1)}m`, g);
  });
}
$('goRace').onclick = () => openRace();

/* ---- 小屋 ---- */
const petCard = (p, on) => {
  const m = Math.max(0, ...Object.entries(p.learned).filter(([k]) => /^(far|stand):/.test(k)).map(([, v]) => v.m));
  return `<button class="pet" data-id="${p.id}"${on === undefined ? '' : ` aria-pressed="${on}"`}><canvas></canvas><b>${esc(p.name)}</b><small>${m ? `${m.toFixed(1)}m` : 'とくわざあり'}</small></button>`;
};
function thumb(canvas, list) {
  const r = buildRig(list);
  const { c, w, h, r: dpr } = fit(canvas);
  const sim = still(r);
  const k = Math.min((w - 12) / Math.max(60, r.box.x1 - r.box.x0 + 20), (h - 10) / Math.max(60, r.box.y1 - r.box.y0 + 20));
  c.setTransform(k * dpr, 0, 0, k * dpr, (w / 2) * dpr, (h - 6) * dpr);
  c.translate(0, -6);
  creature(c, r, sim);
}
const paintCards = (box) => box.querySelectorAll('.pet[data-id]').forEach((b) => thumb(b.querySelector('canvas'), save.pets.find((p) => p.id === Number(b.dataset.id)).strokes));
function paintBarn() {
  $('shelf').innerHTML = `<h2>あなたのらくがき${save.pets.length ? `（${save.pets.length}ひき）` : ''}</h2>${save.pets.length ? save.pets.slice().reverse().map((p) => petCard(p)).join('') : '<p>まだ、だれもいません。かいて練習した子が、ここに来ます。</p>'}
    <h2>先輩たち（かけっこの相手）</h2>${RESIDENTS.map((r) => `<button class="pet" data-old="${r.id}"><canvas></canvas><b>${r.name}</b></button>`).join('')}`;
  paintCards($('shelf'));
  $('shelf').querySelectorAll('[data-old]').forEach((b) => {
    const r = RESIDENTS.find((x) => x.id === b.dataset.old);
    thumb(b.querySelector('canvas'), r.strokes);
    b.onclick = () => dialog(r.name, [r.say], [['この絵を借りて、かきたす', () => {
      openPaper();
      change(r.strokes.map((s) => ({ c: s.c, pts: s.pts.map((p) => p.slice()) })));
    }]]);
  });
  $('shelf').querySelectorAll('[data-id]').forEach((b) => {
    const p = save.pets.find((x) => x.id === Number(b.dataset.id));
    b.onclick = () => dialog(p.name, Object.entries(p.learned).map(([k, v]) => {
      const [a, z] = k.split(':');
      return `${courseOf(z).name}・「${praiseOf(a).short}」 ${v.m.toFixed(1)}m（練習 ${v.n}回）`;
    }), [['練習する', () => openStage(p)], ['絵を直す', () => openPaper(p)], ['小屋から出す（消える）', () => {
      save.pets = save.pets.filter((x) => x !== p);
      keep();
      paintBarn();
    }]]);
  });
}
$('goBarn').onclick = () => show('barn');
let opener = null;
function dialog(title, lines, buttons) {
  opener = document.activeElement;
  $('card').innerHTML = `<h2 id="cardTitle">${esc(title)}</h2><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul><div class="side">${buttons.map((b, i) => `<button class="btn${i ? '' : ' main'}" data-i="${i}">${b[0]}</button>`).join('')}<button class="btn" data-close>とじる</button></div>`;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
    closeDialog();
    buttons[b.dataset.i][1]();
  }));
  $('card').querySelector('[data-close]').onclick = closeDialog;
  $('card').querySelector('button').focus();
}
function closeDialog() {
  $('sheet').hidden = true;
  opener?.focus?.();
}
$('sheet').onclick = (e) => e.target === $('sheet') && closeDialog();
$('goHelp').onclick = () => dialog('遊び方', ['まるなど、閉じた形は「かたい体」。線は「曲がる足」になります。', '練習では、でたらめな動きを毎回18とおり試して、ほめられたものだけを残します。', 'あなたが決めるのは、何をほめるか。言っていないことは、覚えません。', '道が変わると、練習もやり直し。今日のかけっこの道で練習すると、勝ちやすくなります。'], [['かく', () => openPaper()]]);

/* ---- もどる・音・キー ---- */
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => show(b.dataset.go)));
$('leave').onclick = () => {
  if (race || inBarn(pet)) return show('title');
  editing = null;
  strokes = pet.strokes;
  return show('draw');
};
const sound = () => {
  $('sound').setAttribute('aria-pressed', String(!save.mute));
};
$('sound').onclick = () => {
  save.mute = !save.mute;
  sound();
  keep();
};
addEventListener('keydown', (e) => {
  if (e.target.matches?.('input') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && !$('sheet').hidden) closeDialog();
  else if (e.key.toLowerCase() === 'z' && app.dataset.screen === 'draw') undo();
  else if (e.key.toLowerCase() === 'm') $('sound').click();
  if (/^(Arrow|Page| $)/.test(e.key) && !e.target.matches?.('button')) e.preventDefault();
});

/* ---- 描く ---- */
const COLORS = { ground: '#e9744c', mark: '#a9452a' };
let camera = 0;
function paintStage() {
  const { c, w, h, r } = fit($('view'));
  c.setTransform(r, 0, 0, r, 0, 0);
  c.fillStyle = '#ff9f7a';
  c.fillRect(0, 0, w, h);
  if (race) return paintRace(c, w, h);
  const wide = w > h;
  const panel = $('panel').offsetHeight;
  // 地面の線は、下のボタンのすぐ上。横長では、絵を左に寄せる
  const floor = wide ? h * 0.8 : Math.max(h * 0.42, h - panel - Math.max(54, h * 0.08));
  const k = Math.min(1.25, (wide ? h : Math.min(h * 0.62, floor * 0.92)) / (wide ? 470 : 400), w / 400, Math.max(60, floor - $('shout').offsetTop - $('shout').offsetHeight) / (rig.box.y1 - rig.box.y0 + 50));
  const hero = actors.find((a) => !a.ghost);
  const x = hero ? hero.sim.center() : camera;
  camera = mode === 'idle' ? 0 : camera + (x - camera) * 0.16;
  if (Math.abs(x - camera) > 160) camera = x;
  const mid = wide && panel > 40 ? w * 0.3 : w * 0.5;
  c.save();
  c.translate(mid, floor);
  c.scale(k, k);
  c.translate(-camera, -course.y(camera));
  const view = { x0: camera - mid / k - 20, x1: camera + (w - mid) / k + 20 };
  road(c, course, view, course.y(camera) + (h - floor) / k + 60, COLORS, mode === 'train' && praise.id !== 'jump' && praise.id !== 'back' ? bestShown : 0);
  if (course.id === 'kori') {
    c.fillStyle = '#bfe3ee';
    c.fillRect(view.x0, 0, view.x1 - view.x0, 9);
  }
  if (view.x0 < 0) {
    c.fillStyle = INKS[0];
    c.fillRect(-3, course.y(0), 6, 30);
  }
  for (const a of actors) creature(c, a.rig, a.sim, { ghost: a.ghost ? '#f28a62' : '', blink: blink > 0 });
  c.restore();
}
function paintRace(c, w, h) {
  const top = $('meter').offsetTop + $('meter').offsetHeight + 6;
  const wide = w > h;
  const right = wide && $('panel').offsetHeight > 60 ? Math.min(480, w * 0.48) : 0;
  const bottom = wide ? h - 8 : h - $('panel').offsetHeight - 22;
  const n = actors.length || 1;
  const lane = Math.max(40, (bottom - top) / n);
  const k = Math.min(0.62, lane / 330);
  const room = (w - right) / k;
  const me = actors.find((a) => a.me) || actors[0];
  const lead = Math.max(...actors.map((a) => a.sim.center()));
  const want = Math.max(room * 0.34, Math.min(lead - room * 0.18, me.sim.center() + room * 0.28));
  camera = mode === 'lineup' ? room * 0.34 : camera + (want - camera) * 0.12;
  actors.forEach((a, i) => {
    const y = top + lane * (i + 1);
    c.save();
    c.beginPath();
    c.rect(0, y - lane, w, lane + 0.5);
    c.clip();
    if (a.me) {
      c.fillStyle = '#ffb596';
      c.fillRect(0, y - lane, w, lane);
    }
    c.translate((w - right) / 2, y - lane * 0.2);
    c.scale(k, k);
    // 坂でも、走る子が段からはみ出さないように、その子の足もとに合わせる
    const own = Math.max(camera - room / 2, Math.min(camera + room / 2, a.sim.center()));
    c.translate(-camera, -course.y(own));
    road(c, course, { x0: camera - room / 2 - 40, x1: camera + room / 2 + (right / k) + 40 }, course.y(own) + 400, COLORS, 0, { each: 5, size: 13 / k, drop: 22 });
    if (course.id === 'kori') {
      c.fillStyle = '#bfe3ee';
      c.fillRect(camera - room, 0, room * 3, 12);
    }
    creature(c, a.rig, a.sim, { blink: blink > 0 });
    c.restore();
    c.fillStyle = INKS[0];
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.font = `800 13px ${FONT}`;
    const m = Math.max(0, a.sim.distance() / 100);
    const gone = a.sim.center() < camera - room / 2;
    c.fillText(`${gone ? '← ' : ''}${a.name}${mode === 'lineup' ? '' : `　${m.toFixed(1)}m`}`, 12, y - lane + 6);
  });
}
/* はじめの画面: 先輩たちが、ほんとうに歩いている */
const cast = [['kumo', 0.27, 0.64, 0.8], ['inu', 0.6, 0.96, 1.05], ['dai', 0.76, 0.4, 0.62]].map(([id, x, y, k]) => {
  const r = RESIDENTS.find((q) => q.id === id);
  const body = buildRig(r.strokes);
  const sim = createSim(body, genesOf(id, 'poster') || genesOf(id, 'hiroba'), COURSES[0]);
  for (let i = 0; i < 100; i++) sim.step();
  return { rig: body, sim, x, y, k, cam: sim.center() };
});
function paintArt(move) {
  const { c, w, h, r } = fit($('art'));
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, w, h);
  const s = Math.min(w / 460, h / 420);
  for (const a of [cast[2], cast[0], cast[1]]) {
    if (move) a.sim.step();
    a.cam += (a.sim.center() - a.cam) * 0.2;
    const y = a.y * h;
    c.fillStyle = '#e9744c';
    c.fillRect(-60, y, w + 160, a === cast[1] ? h : 9 * s);
    c.save();
    c.translate(a.x * w, y);
    c.scale(s * a.k, s * a.k);
    c.translate(-a.cam, 0);
    creature(c, a.rig, a.sim, { blink: blink > 0 });
    c.restore();
  }
}

/* ---- 時計 ---- */
let before = 0;
let due = 0;
let feet = [];
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - before) / 1000 || 0);
  before = now;
  blink = blink > 0 ? blink - dt : Math.random() < dt / 3.5 ? 0.13 : 0;
  due = Math.min(4, due + dt * FPS);
  const screen = app.dataset.screen;
  if (screen === 'title') {
    let moved = false;
    while (due >= 1) {
      due--;
      if (!calm.matches && !moved) paintArt(true);
      moved = true;
    }
    if (!moved || calm.matches) paintArt(false);
    return;
  }
  if (screen !== 'stage') return;
  while (due >= 1) {
    due--;
    if (mode === 'train' || mode === 'real' || mode === 'race') clock += 1 / FPS;
    const going = mode === 'train' || ((mode === 'real' || mode === 'race') && clock >= 0);
    if (going) for (const a of actors) if (!a.still && a.sim.frame < RUN * FPS) a.sim.step();
    if (going) step();
  }
  if (mode === 'train') train.tick();
  else if (mode === 'real') {
    const s = actors[0].sim;
    const v = praise.id === 'jump' ? (real.air = Math.max(clock < 0.3 ? 0 : real.air || 0, s.gap() / 100)) : (praise.id === 'back' ? -1 : 1) * (s.distance() / 100);
    $('big').textContent = clock < 0 ? 'よーい' : `${v.toFixed(1)}m`;
    $('small').textContent = clock < 0 ? '' : `のこり ${Math.max(0, Math.ceil(RUN - clock))}秒`;
    if (clock >= 0) $('shout').textContent = '';
    if (s.frame >= RUN * FPS) finish();
  } else if (mode === 'race') {
    $('big').textContent = clock < -0.05 ? 'よーい' : clock < 0.6 ? 'どん！' : `のこり${Math.max(0, Math.ceil(RUN - clock))}秒`;
    if (actors[0].sim.frame >= RUN * FPS) goal();
  }
  paintStage();
}
/** 足が地面についた音。 */
function step() {
  const a = actors.find((q) => q.hero || q.me);
  if (!a) return;
  const t = a.sim.touching;
  for (let i = 0; i < t.length; i++) {
    if (t[i] && !feet[i] && a.sim.frame - (step.at || 0) > 5) {
      tone(150 + (i % 5) * 34, 0, 0.05, 'sine', 0.1);
      step.at = a.sim.frame;
    }
    feet[i] = t[i];
  }
  if (a.sim.frame < (step.at || 0)) step.at = 0;
}
addEventListener('resize', () => {
  if (app.dataset.screen === 'draw') paintPaper();
  if (app.dataset.screen === 'barn') paintBarn();
});
sound();
refreshTitle();
requestAnimationFrame(frame);
