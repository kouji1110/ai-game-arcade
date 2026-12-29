import { INKS, creature, road, stroke } from './draw.js';
import { litter } from './child.js';
import { LOTS, ROUNDS } from './practice.js';
import { raceOf } from './race.js';
import { RESIDENTS, genesOf } from './residents.js';
import { MAX_STROKES, PAPER, buildRig, lengthOf } from './rig.js';
import { COURSES, FPS, GOAL, PRAISES, RUN, AFTER, STEADY, canMix, courseOf, createSim, geneLength, measure, pokeSpeed, praiseOf, run, secondsOf, shovesOf } from './sim.js';
import { card, scene } from './stages-draw.js';
import { STAGES } from './stages.js';
import { RUBBER, erase, mirror, toolRow } from './tools.js';
import { TRIES, WAYS, again, factsOf, okWays, shortOf, watch, wayName } from './ways.js';
import { boxOf, createWall, metres as wayMetres } from './ways-draw.js';
import { startWork } from './work.js';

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
/** 親ゆずりの動き: of は親の名前、gen は何代目か、g は道とほめかたごとの動き、m は練習なしで進んだ長さ。 */
const okBorn = (b) => !!b && Array.isArray(b.of) && b.of.length === 2 && Number.isFinite(b.gen) && Number.isFinite(b.m) && !!b.g && typeof b.g === 'object' && Object.values(b.g).every((g) => Array.isArray(g) && g.every(Number.isFinite));
function load() {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(`${SLUG}:save`)) || {};
  } catch {
    /* 記録なしで遊べる */
  }
  const pets = (Array.isArray(d.pets) ? d.pets : []).filter((p) => p && okStrokes(p.strokes) && buildRig(p.strokes)).map((p) => ({ id: Number(p.id) || 1, name: String(p.name || '').slice(0, 10), strokes: p.strokes, learned: p.learned && typeof p.learned === 'object' ? p.learned : {}, ...(okBorn(p.born) && { born: p.born }), ...(p.ways && { ways: okWays(buildRig(p.strokes), p.ways) }), ...(Number(p.poke) > 0 && { poke: Math.floor(Number(p.poke)) }) }));
  return { pets: pets.slice(0, BARN), next: Number(d.next) || pets.length + 1, race: d.race && typeof d.race === 'object' ? d.race : {}, best: Number(d.best) || 0, stages: d.stages && typeof d.stages === 'object' ? d.stages : {}, mute: d.mute === true };
}
const save = load();
const starsOf = (id) => [0, 1, 2].map((i) => save.stages[id]?.stars?.[i] === true);
const allStars = () => STAGES.reduce((sum, q) => sum + starsOf(q.id).filter(Boolean).length, 0);
function keep() {
  try {
    localStorage.setItem(`${SLUG}:save`, JSON.stringify(save));
    if (save.best > 0) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `10秒で ${save.best.toFixed(1)}m・小屋に ${save.pets.length}ひき${allStars() ? `・星 ${allStars()}` : ''}`, updatedAt: Date.now() }));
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
  if (name !== 'stage' && name !== 'draw') quest = null;
  way = '';
  if (name === 'title') refreshTitle();
  if (name === 'stages') paintStages();
  if (name === 'draw') paintPaper();
  if (name === 'barn') paintBarn();
  if (name === 'nest') paintNest();
}
function fit(canvas) {
  const r = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [Math.round(canvas.clientWidth * r), Math.round(canvas.clientHeight * r)];
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  return { c: canvas.getContext('2d'), w: canvas.clientWidth, h: canvas.clientHeight, r };
}
function refreshTitle() {
  $('barnCount').textContent = save.pets.length ? ` ${save.pets.length}ひき` : '';
  $('starNote').textContent = allStars() ? `星 ${allStars()} / ${STAGES.length * 3}` : `みぞ、川、落ちる板。${STAGES.length}つ`;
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
  small: '小さすぎて立てません。もう少し大きく。',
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
  if (quest?.roof) ceiling(c, quest.roof[0].y);
  const rig = strokes.length ? buildRig(strokes) : null;
  if (!strokes.length && !pen) {
    c.save();
    c.globalAlpha = 0.16;
    const low = quest?.roof?.[0].y > -100; // 天井が低いステージの見本は天井の下に
    for (const s of low ? [{ pts: ring(180, 210, 72, 17) }, { pts: [[132, 222], [122, 256]] }, { pts: [[228, 222], [238, 256]] }] : [{ pts: ring(180, 120, 66, 48) }, { pts: [[156, 160], [146, 256]] }, { pts: [[204, 160], [214, 256]] }]) {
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
      knee(c, sim.x[j], sim.y[j], 5.5);
    }
    c.restore();
  } else for (const s of strokes) stroke(c, s.pts, INKS[s.c], false, false, undefined, s.w);
  if (pen && !pen.rubber && pen.pts.length > 1) stroke(c, pen.pts, INKS[pen.c], false, false, undefined, pen.w);
  if (pen?.rubber) rubber(c, pen.pts[0]);
  const n = rig ? new Set(rig.hinges.map((h) => h[1])).size : 0;
  const ready = n > 0;
  $('tip').textContent = !strokes.length ? TIPS.empty : !rig ? TIPS.small : !ready ? TIPS.stiff : strokes.length >= MAX_STROKES ? TIPS.full : `曲がる所が ${n}か所。黄色い点がひざやつけ根になります。`;
  $('toStage').setAttribute('aria-disabled', String(!ready));
  $('undo').setAttribute('aria-disabled', String(!past.length));
  $('flip').setAttribute('aria-disabled', String(!strokes.length || strokes.length >= MAX_STROKES));
  $('clear').setAttribute('aria-disabled', String(!strokes.length));
}
/** トンネルのステージの子をかくときは、天井の高さを紙に引く（紙の1目もりは、そのまま1cm）。 */
function ceiling(c, y) {
  c.save();
  c.strokeStyle = c.fillStyle = '#c2410c';
  c.lineWidth = 2;
  c.setLineDash([7, 6]);
  c.beginPath();
  c.moveTo(0, 262 + y);
  c.lineTo(PAPER.w, 262 + y);
  c.stroke();
  c.font = '800 13px "Hiragino Sans", "Noto Sans JP", sans-serif';
  c.fillText(`天井 ${-y}cm`, 8, 262 + y - 6);
  c.restore();
}
function knee(c, x, y, size) {
  c.beginPath();
  c.arc(x, y, size, 0, 7);
  c.fillStyle = '#ffe500';
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = INKS[0];
  c.stroke();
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
const pens = toolRow($('pens'), (now) => {
  $('tip').textContent = now.rubber ? 'こすった所が消えて、線はそこで切れます。' : now.w < 1 ? '細い線は軽い。でも、力は弱い。' : now.w > 1 ? '太い線は重くて、力が強い。' : 'ふつうの太さです。';
});
function rubber(c, p) {
  c.beginPath();
  c.arc(p[0], p[1], RUBBER, 0, 7);
  c.lineWidth = 2;
  c.strokeStyle = INKS[0];
  c.stroke();
}
function rub(p) {
  pen.pts = [p];
  strokes = erase(strokes, p, MAX_STROKES);
}
const change = (next) => {
  past.push(strokes);
  past = past.slice(-40);
  strokes = next;
  paintPaper();
};
$('paper').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (pen || (!pens.rubber && strokes.length >= MAX_STROKES)) return;
  $('paper').setPointerCapture(e.pointerId);
  pen = { id: e.pointerId, c: color, w: pens.w, rubber: pens.rubber, before: strokes, pts: [at(e)] };
  if (pen.rubber) rub(pen.pts[0]);
});
$('paper').addEventListener('pointermove', (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  for (const q of e.getCoalescedEvents?.() || [e]) {
    const p = at(q);
    if (pen.rubber) {
      rub(p);
      continue;
    }
    const last = pen.pts[pen.pts.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 4) pen.pts.push(p);
  }
  paintPaper();
});
const lift = (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  const { c, w, pts, rubber: gone, before } = pen;
  pen = null;
  if (gone) {
    if (before !== strokes) past = [...past, before].slice(-40);
    if (!strokes.length) pens.stop();
    return paintPaper();
  }
  if (pts.length > 1 && lengthOf(pts) >= 8) {
    change([...strokes, { c, w, pts }]);
    tone(300 + strokes.length * 40, 0, 0.08);
  } else paintPaper();
};
$('paper').addEventListener('pointerup', lift);
$('paper').addEventListener('pointercancel', lift);
const NAMES = ['くろ', 'あか', 'あお', 'きいろ', 'みどり', 'オレンジ', 'みずいろ', 'むらさき', 'ピンク', 'ちゃいろ'];
// 白（さいごの色）は、年賀状の羊のもの。白い紙では見えないので、ここには出さない
INKS.slice(0, NAMES.length).forEach((ink, i) => {
  const b = document.createElement('button');
  b.style.setProperty('--c', ink);
  b.setAttribute('aria-label', NAMES[i]);
  b.setAttribute('aria-pressed', String(i === color));
  b.onclick = () => {
    color = i;
    pens.stop();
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
$('flip').onclick = () => {
  if ($('flip').getAttribute('aria-disabled') === 'true') return;
  const twin = mirror(strokes);
  if (twin) change([...strokes, twin]);
  else $('tip').textContent = 'まん中の線なので、反対がわも同じです。';
};
$('clear').onclick = () => strokes.length && change([]);
let lent = Math.floor(Math.random() * 7);
$('borrow').onclick = () => {
  const r = RESIDENTS[lent++ % (RESIDENTS.length - 1)];
  change(r.strokes.map((s) => ({ c: s.c, w: s.w, pts: s.pts.map((p) => p.slice()) })));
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
      for (const [k, v] of Object.entries(editing.learned)) {
        if (!fits(k, v?.g, rig)) {
          delete editing.learned[k];
          continue;
        }
        // 体が変わると、同じ動きでも結果が変わる。はかりなおす
        const [a, z] = k.split(':');
        const now = measure(rig, v.g, courseOf(z), praiseOf(a));
        Object.assign(v, { r: now, s: now.bad ? -999 : praiseOf(a).of(now), m: praiseOf(a).show(now) });
      }
      delete editing.poke;
      if (editing.ways) editing.ways = again(rig, editing.ways);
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
let chosen = PRAISES[0]; // 最後に選んだほめかた
let sense = ''; // 何を感じるか: なし '' ・足のうら 'touch' ・体のかたむき 'tilt'
let actors = []; // { rig, sim, ghost }
let clock = 0;
let work = null;
let from = ''; // どの覚えた動きから始めたか（小屋に出す）
let notes = [];
let shownRound = 0;
let bestShown = 0;
let flagAt = 0;
let lastStats = null;
let race = null;
let quest = null; // いどんでいるステージ
let ends = []; // 前の回にだめだった所
let blink = 0;
let way = ''; // 集めた歩きかたを、1つだけ見ているとき
const inBarn = (p) => save.pets.includes(p);
/** 感じる子は、同じほめかたと道でも、べつに覚える。 */
const keyOf = () => `${praise.id}:${course.id}${sense ? `:${sense}` : ''}`;
const senseOf = (key) => ['touch', 'tilt'].find((q) => key.endsWith(`:${q}`)) || '';
const SENSED = { '': '', touch: '（足のうら）', tilt: '（かたむき）' };
const FEELS = { touch: '足のうらで感じる', tilt: 'かたむきを感じる' };
const fits = (key, g, r) => Array.isArray(g) && g.length === geneLength(r, senseOf(key));
const praised = (id) => (praise.two || [praise]).some((p) => p.id === id);
/** 前へ進むことをほめているか。旗と「さいこう」に使う。 */
const forward = () => !praised('back') && (praised('far') || praised('stand'));

function stopWork() {
  work?.stop();
  work = null;
}
function openStage(p) {
  show('stage');
  pet = p;
  rig = buildRig(p.strokes);
  race = null;
  ends = [];
  picked = '';
  if (quest) [course, praise, sense] = [quest, GOAL, ''];
  else if (course.stage || praise === GOAL) [course, praise] = [COURSES[0], PRAISES[0]];
  idle();
}
let begin = ''; // はじめかた: 空ならつづき、new ならまっさら、ほかは手本にする覚えた動き
let picked = ''; // 自分で選んだはじめかた。選んでいないのに、つづきが「まっさら」に変わらないように
const isWay = (key) => key.startsWith('way:');
const skill = (key) => {
  if (key === 'born') return '親ゆずり';
  if (isWay(key)) return `集めた「${wayName(key.slice(4))}」`;
  const [a, z] = key.split(':');
  return a === 'goal' ? `ステージ「${courseOf(z).name}」` : `${courseOf(z).name}の「${praiseOf(a).short}」${SENSED[senseOf(key)]}`;
};
/** この道とほめかたの、親ゆずりの動き。なければ、いちばん近いもの。 */
const gift = () => {
  const g = pet.born?.g || {};
  const keys = Object.keys(g).filter((k) => fits(k, g[k], rig));
  return g[[keyOf(), `far:${course.id}`, 'far:hiroba', ...keys].find((k) => keys.includes(k))] || null;
};
const learned = () => {
  const v = pet.learned[keyOf()];
  return v && fits(keyOf(), v.g, rig) ? v : null;
};
function idle() {
  mode = 'idle';
  const known = learned();
  actors = [{ rig, sim: createSim(rig, [1, ...Array(geneLength(rig) - 1).fill(0)], course), still: true }];
  $('where').textContent = pet.name || 'なまえは、まだない';
  $('big').textContent = '';
  $('small').textContent = '';
  if (quest) return questIdle(known);
  $('shout').textContent = known ? `「${praise.name}」をこの道で ${known.n}回練習しました。` : praise === STEADY ? '10秒に5回、横からつつきます。いつ、どちらから来るかは毎回ちがいます。' : sense === 'tilt' ? '体がかたむいたら、関節の曲げかたを変えられます。変えた関節は黄色く光ります。' : sense ? '足が地面についたら、関節の曲げかたを変えられます。変えた関節は黄色く光ります。' : praise.two ? '2つとも上手な子をいちばんほめます。' : Object.keys(pet.learned).length ? 'この組み合わせは初めてです。何をしたら、ほめますか？' : gift() ? '生まれたてです。親ゆずりの動きを知っています。' : 'まだ立ちかたしか知りません。何をしたら、ほめますか？';
  const chips = (list, now, kind) => `<div class="chips" role="group">${list.map((x) => `<button class="chip" data-${kind}="${x.id}" aria-pressed="${[now].flat().includes(x)}">${x.name}</button>`).join('')}</div>`;
  // ほかのほめかたや道で覚えた動きから、始めることもできる
  const others = Object.entries(pet.learned).filter(([key, v]) => key !== keyOf() && fits(key, v?.g, rig) && (!senseOf(key) || senseOf(key) === sense)).sort((p, q) => q[1].n - p[1].n).slice(0, 3);
  const starts = [...(known ? [{ id: '', name: 'つづきから' }] : gift() ? [{ id: 'born', name: '親ゆずりから' }] : []), { id: 'new', name: 'まっさらから' }, ...others.map(([key]) => ({ id: key, name: `${skill(key)}から` }))];
  begin = starts.find((q) => q.id === picked) || starts[0];
  const startWith = starts.length > 1 ? `<h2>はじめかた</h2>${chips(starts, begin, 'start')}` : '';
  begin = begin.id;
  const slid = [...$('panel').querySelectorAll('.chips')].map((q) => q.scrollLeft);
  $('panel').innerHTML = `<h2>ほめること（2つまで）</h2>${chips([...PRAISES, STEADY], praise.two || praise, 'praise')}<h2>練習する道</h2>${chips(COURSES, course, 'course')}${startWith}
    <div class="chips sense">${Object.entries(FEELS).map(([id, name]) => `<button class="chip" data-sense="${id}" aria-pressed="${sense === id}"><i aria-hidden="true"></i>${name}</button>`).join('')}<button class="chip" id="collect">歩きかたを集める</button>${known ? '<button class="chip" id="poke">つついてみる</button>' : ''}</div>
    ${known && !begin ? moreButtons() : `<button class="btn main big" id="train">${known ? '30回、練習する（きょうだいが生まれる）' : '30回、練習する'}</button>`}`;
  // 横に流したところは、選びなおしても、そのまま
  $('panel').querySelectorAll('.chips').forEach((q, i) => (q.scrollLeft = slid[i] || 0));
  $('panel').querySelectorAll('[data-start]').forEach((b) => (b.onclick = () => {
    picked = b.dataset.start;
    idle();
    $('panel').querySelector(`[data-start="${picked}"]`).focus({ preventScroll: true });
  }));
  $('panel').querySelectorAll('[data-praise]').forEach((b) => (b.onclick = () => {
    praise = choose(praiseOf(b.dataset.praise));
    idle();
    $('panel').querySelector(`[data-praise="${b.dataset.praise}"]`).focus({ preventScroll: true });
  }));
  $('panel').querySelectorAll('[data-course]').forEach((b) => (b.onclick = () => {
    course = courseOf(b.dataset.course);
    idle();
    $('panel').querySelector(`[data-course="${course.id}"]`).focus({ preventScroll: true });
  }));
  $('collect').onclick = openWays;
  if ($('poke')) $('poke').onclick = openPoke;
  $('panel').querySelectorAll('[data-sense]').forEach((b) => (b.onclick = () => {
    sense = sense === b.dataset.sense ? '' : b.dataset.sense;
    idle();
    $('panel').querySelector(`[data-sense="${b.dataset.sense}"]`).focus({ preventScroll: true });
  }));
  if ($('train')) $('train').onclick = () => train();
  else bindMore();
}
/** 押したほめかたを、足すか、はずす。2つあるときに3つめを押すと、先に選んだほうがはずれる。 */
function choose(p) {
  const now = praise.two || [praise];
  // つつく練習は、ほかとまぜない
  if (p === STEADY) return p;
  if (praise === STEADY) return (chosen = p);
  if (now.includes(p)) return now.length > 1 ? (chosen = now.find((q) => q !== p)) : p;
  const other = [chosen, ...now].find((q) => now.includes(q) && canMix(p, q));
  chosen = p;
  return other ? praiseOf(PRAISES.filter((q) => q === p || q === other).map((q) => q.id).join('+')) : p;
}
/** 60回ぶん、はっきりした伸びがない。 */
const stuck = (v) => !!v && v.n - (v.since ?? v.n) >= 60;
const moreButtons = (main = true) => `<div class="row two"><button class="btn big${main ? ' main' : ''}" id="more">もう30回練習</button><button class="btn big" id="lots">まとめて100回</button></div>`;
function bindMore() {
  $('more').onclick = () => train();
  $('lots').onclick = () => train(LOTS);
}
/** まっさらから。前に覚えたことは、もとの子に残る。 */
const restart = () => {
  begin = 'new';
  train();
};
let tries = 0; // 小屋に入れない子でも、やり直すたびにちがう練習になるように
function train(rounds = ROUNDS) {
  stopWork();
  let known = learned();
  const model = !quest && begin && begin !== 'new' ? (begin === 'born' ? { g: gift() } : isWay(begin) ? pet.ways[begin.slice(4)] : pet.learned[begin]) : null;
  if (begin && known && (!quest || begin === 'new')) {
    // 前に覚えたことは、もとの子に残す
    pet = { id: 0, name: inBarn(pet) ? `${pet.name.slice(0, 8)}・2` : '', strokes: pet.strokes, learned: model && !isWay(begin) ? { [begin]: model } : {}, ...(pet.ways && { ways: pet.ways }) };
    known = null;
    $('where').textContent = pet.name || 'なまえは、まだない';
  }
  from = model ? begin : known?.from || '';
  begin = picked = '';
  notes = [];
  shownRound = 0;
  bestShown = 0;
  flagAt = 0;
  mode = 'train';
  // 練習のたびに、ちがうことを試す
  const seed = 1 + (known ? known.n : 0) * 131 + (pet.id || save.next + 101 * tries++) * 17;
  work = startWork({ strokes: pet.strokes, course: course.id, praise: praise.id, seed, rounds, sense, floor: known?.s, from: quest ? taught(known) : known ? known.g : model ? model.g : null }, (n) => notes.push(n));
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
  const look = quest ? 5 : praise.shoves ? 4.6 : 3.3; // つつく練習は、2回つつくところまで見せる
  train.tick = () => {
    const end = notes.find((n) => n.round === rounds);
    if (end && (hurry || shownRound === rounds) && (hurry || clock > look + 0.3)) return learn(end.best, base + rounds, end.grew ? base + end.grew : known?.since ?? base);
    const wait = clock > look || !actors.length;
    const next = notes.find((n) => n.round > shownRound && (!quest || rounds === LOTS || QUEST_SHOWN.includes(n.round)));
    if (wait && next) {
      shownRound = next.round;
      const on = praise.shoves ? { ...course, shoves: shovesOf(next.round) } : course;
      const hero = createSim(rig, next.hero.genes, on);
      actors = [...next.ghosts.map((g) => ({ rig, sim: createSim(rig, g, on), ghost: true })), { rig, sim: hero, hero: true }];
      clock = 0;
      const got = praise.two ? praise.of(next.hero) : praise.show(next.hero);
      const rec = got > bestShown + (quest ? 3 : 0.3);
      if (rec) {
        bestShown = got;
        flagAt = forward() ? next.hero.m : 0;
      }
      $('small').textContent = `${base + next.round}回目の練習`;
      if (next.round === 1 && sense) $('shout').textContent = `${sense === 'tilt' ? 'この子は体のかたむきを感じます' : 'この子は足のうらで感じます'}。黄色い所が感じて曲げかたを変えた関節です。`;
      else if (next.round === 1 && from && !base) $('shout').textContent = from === 'born' ? '親ゆずりの動きから始めます。' : isWay(from) ? `${skill(from)}から始めます。` : `${skill(from)}で覚えた動きから始めます。`;
      else if (next.round === 1 && !base) $('shout').textContent = 'どうすれば進むのか、まだ何も分かりません。';
      else $('shout').textContent = rec ? 'いままでで、いちばん！' : '';
      if (quest) {
        const won = next.all.filter((q) => q.state === 'clear').length;
        const fell = next.all.filter((q) => q.state === 'fell').length;
        ends = [...new Set(next.all.filter((q) => q.state !== 'clear').map((q) => Math.round(q.x / 25) * 25))];
        $('shout').textContent = won ? `18ぴき中、${won}ぴきがクリア。` : fell ? `18ぴき中、${fell}ぴきが落ちました。` : `まだ、だれも着いていません。いちばん近い子で ${Math.round(got)}%。`;
      }
      if (rec && next.round > 1) tone(660, 0, 0.14), tone(880, 0.09, 0.2);
    } else if (clock > secondsOf(course) && actors.length) {
      actors = [];
    }
    $('big').textContent = actors.length ? `${base + shownRound}回目` : '…';
    $('small').textContent = `${praise.name}、ほめる`;
  };
  train.tick();
}
/** 小屋に入れる。いっぱいなら、入れない。 */
function settle() {
  if (inBarn(pet)) return;
  pet.full = save.pets.length >= BARN;
  if (pet.full) return;
  pet.id = save.next++;
  pet.name ||= `らくがき${pet.id}ごう`;
  save.pets.push(pet);
}
function learn(best, n, since) {
  stopWork();
  const before = learned();
  const better = !before || best.score >= before.s;
  pet.learned[keyOf()] = { g: better ? best.genes : before.g, m: praise.show(better ? best : before.r), s: better ? best.score : before.s, n, since, ...(from && { from }), r: better ? { m: best.m, up: best.up, air: best.air, ...(praise.shoves && { kept: best.kept }), ...(quest && { near: best.near, state: best.state, time: best.time }) } : before.r };
  settle();
  if (forward()) save.best = Math.max(save.best, pet.learned[keyOf()].r.m);
  keep();
  real();
}
function real() {
  const known = learned();
  if (praise.shoves) return openPoke();
  lastStats = known.r;
  mode = 'real';
  clock = -1.2;
  actors = [{ rig, sim: createSim(rig, known.g, course), hero: true }];
  $('where').textContent = quest ? `${quest.name}・${pet.name || 'らくがき'}` : pet.name || 'なまえは、まだない';
  ends = [];
  $('shout').textContent = quest ? '本番です。' : '本番です。10秒。';
  $('small').textContent = '';
  $('panel').innerHTML = '';
}
const pick = (list, seed) => list[Math.abs(Math.floor(seed * 10)) % list.length];
function remark(r) {
  if (praise.two) {
    const [a, b] = praise.two;
    const [p, q] = [a.part(r), b.part(r)];
    if (Math.min(p, q) >= 0.6) return '両方、できています。欲ばって、よかったようです。';
    return `「${(p < q ? a : b).short}」のほうは、これからです。`;
  }
  if (praise.id === 'jump') return r.air < 0.4 ? 'とんだ、と言えばとんでいます。' : r.up < 0.6 ? 'とぶのは上手。着地はこれから。' : pick(['着地のことは、まだほめられていません。', 'とんでいるあいだ、本人もおどろいています。'], r.air);
  if (praise.id === 'back') return -r.m < 1 ? 'うしろが、どっちか分かっていないようです。' : '前へ行くより速いかもしれません。行き先は見えていません。';
  if (r.m < 0.6) return pick(['足をばたばたしたことは、おぼえました。', '今日はここまで。線をもう1本たすと、変わるかも。'], r.m);
  if (r.up < 0.45) return '「立て」とはだれも言っていません。頭を下にしたほうが速いと、自分で気づきました。';
  if (r.up < 0.7) return pick(['歩くというより、ころがり方がうまくなりました。', '立っている時間より、たおれている時間のほうが速い子です。'], r.m);
  if (r.air > 0.9) return '歩くより、とんだほうが早いと気づきました。';
  return pick(['ちゃんと歩いています。だれにも教わっていません。', 'どこへ行くのかは本人も知りません。', 'この歩きかたは、世界でこの子だけです。'], r.m);
}
const STUCK = 'この子はもう伸びきったようです。絵を直すか、まっさらからやり直すと、変わるかもしれません。';
function finish() {
  mode = 'done';
  begin = '';
  if (way) return wayDone();
  if (quest) return questDone();
  const r = lastStats;
  const v = praise.show(r);
  $('big').textContent = `${v.toFixed(1)}m`;
  $('small').textContent = `${praise.unit}・${course.name}${praise.two && praised('jump') ? `・高さ ${r.air.toFixed(1)}m` : ''}`;
  $('shout').textContent = remark(r);
  if (v > 1) cheer();
  const n = learned().n;
  const old = stuck(learned());
  if (old) $('shout').textContent = STUCK;
  const hint = praise.id === 'far' && r.up < 0.6 ? '「立って歩いたら」をほめてみる' : 'ほめかたを変える';
  $('panel').innerHTML = `${pet.full ? '<p>小屋がいっぱいで、この子は残せません。小屋で1ぴき出すと、入れます。</p>' : `<div class="name"><label for="nm">なまえ</label><input id="nm" maxlength="10" autocomplete="off" enterkeyhint="done" value="${esc(pet.name)}" /></div>`}
    <div class="grid"><button class="btn" id="other">${old ? 'まっさらから' : hint}</button><button class="btn" id="again">もう一度見る</button><button class="btn${old ? ' main' : ''}" id="fix">絵を直す</button><button class="btn" id="toRace">今日のかけっこへ</button></div>
    <div class="row two"><button class="btn" id="poke">つついてみる</button><button class="btn" id="collect">歩きかたを集める</button></div>
    ${moreButtons(!old)}`;
  const nm = $('nm');
  if (nm) nm.onchange = () => {
    pet.name = nm.value.trim().slice(0, 10) || pet.name;
    $('where').textContent = pet.name;
    keep();
  };
  $('other').onclick = () => {
    if (old) return restart();
    if (hint.startsWith('「')) praise = chosen = PRAISES[1];
    idle();
  };
  $('again').onclick = real;
  $('fix').onclick = () => openPaper(pet);
  $('toRace').onclick = () => openRace(pet);
  $('collect').onclick = openWays;
  $('poke').onclick = openPoke;
  bindMore();
  const title = pet.name || 'らくがき';
  const did = praise.id === 'jump' ? `${v.toFixed(1)}m とびました` : `10秒で${praised('back') ? '、うしろへ' : ''} ${v.toFixed(1)}m${praised('back') ? '' : ' 歩きました'}${praised('jump') ? `・高さ ${r.air.toFixed(1)}m` : ''}`;
  send(`「${title}」が、${did}\n（${course.name}・練習 ${n}回）`, () => photo(did, `練習 ${n}回・${course.name}`));
}

/* ---- つつく ---- */
/** jab は、いまつついた所（絵にするため）。at は、つついたコマ。それから1秒半たって立っていれば、count が1ふえる。 */
let poke = { count: 0, at: -1, down: 0, jab: null };
function openPoke() {
  const known = learned();
  mode = 'poke';
  clock = -0.5;
  poke = { count: 0, at: -1, down: 0, jab: null };
  actors = [{ rig, sim: createSim(rig, known.g, course), hero: true }];
  for (let i = 0; i < 50; i++) actors[0].sim.step(); // 歩きだしたところから。立ちあがる途中でつつくと、練習とちがいすぎる
  $('where').textContent = pet.name || 'らくがき';
  $('big').textContent = '0回';
  $('small').textContent = 'つついても立っていた';
  $('shout').textContent = praise.shoves ? `練習では、20回つついて${known.r.kept}回 立っていました。本番はだんだん強くなります。` : '横からつついてみてください。だんだん強くなります。';
  $('panel').innerHTML = '<div class="row two"><button class="btn main big" id="fromL">左から つつく</button><button class="btn main big" id="fromR">右から つつく</button></div>';
  $('fromL').onclick = () => jab(1);
  $('fromR').onclick = () => jab(-1);
}
/** dir は、押す向き。1 なら、左から右へ。 */
function jab(dir) {
  if (mode !== 'poke' || clock < 0 || poke.at >= 0) return; // 1回ずつ。立っているかを見てから、次
  const { sim } = actors[0];
  sim.shove(dir * pokeSpeed(poke.count));
  poke.at = sim.frame;
  waiting(true);
  poke.jab = { dir, at: sim.frame };
  tone(dir > 0 ? 240 : 200, 0, 0.09, 'square', 0.08);
}
const waiting = (on) => $('panel').querySelectorAll('button').forEach((b) => b.setAttribute('aria-disabled', String(on)));
function pokeTick() {
  const { sim } = actors[0];
  const up = sim.standing();
  poke.down = up ? 0 : poke.down + 1;
  if (poke.at >= 0 && sim.frame >= poke.at + AFTER) {
    poke.at = -1;
    if (!up) return pokeEnd();
    poke.count++;
    waiting(false);
    $('big').textContent = `${poke.count}回`;
    $('shout').textContent = '';
    tone(520 + poke.count * 24, 0, 0.12);
  }
  if (poke.at < 0 && poke.down > AFTER) pokeEnd();
}
function pokeEnd() {
  mode = 'poked';
  const { count } = poke;
  const alone = !poke.jab;
  const past = pet.poke || 0;
  if (inBarn(pet) && count > (pet.poke || 0)) {
    pet.poke = count;
    keep();
  }
  tone(180, 0, 0.25, 'sine', 0.16);
  if (count > 4) cheer();
  const trained = praise.shoves;
  $('small').textContent = 'つついても立っていた';
  $('shout').textContent = alone ? '自分でころびました。立っていることをまだほめられていません。' : `${count + 1}回めで、ころびました。${past && count > past ? `いままでは${past}回でした。` : past > count ? `いちばん続いたのは${past}回です。` : trained ? '' : 'つつかれる練習はまだしていません。'}`;
  // つついていた指が、同じ所に出たボタンを押してしまわないように、少し待ってから出す
  $('panel').innerHTML = '';
  setTimeout(() => mode === 'poked' && pokeMenu(trained), 900);
  if (alone) return;
  const did = count ? `${count}回つついても立っていました` : '1回つついたら、ころびました';
  const n = learned().n;
  send(`「${pet.name || 'らくがき'}」は、${did}\n（練習 ${n}回）`, () => photo(did, `練習 ${n}回・${course.name}`));
}
function pokeMenu(trained) {
  $('panel').innerHTML = `<div class="grid"><button class="btn" id="again">もう一度つつく</button><button class="btn" id="other">ほかの練習</button></div>
    ${trained ? moreButtons() : '<button class="btn main big" id="steady">つつかれる練習をする（30回）</button>'}`;
  $('again').onclick = openPoke;
  $('other').onclick = () => {
    if (trained) praise = chosen = PRAISES[0];
    idle();
  };
  if (trained) bindMore();
  else $('steady').onclick = () => {
    const key = keyOf();
    praise = STEADY;
    // もう練習してあれば、つづきから。なければ、いまの動きから始める
    begin = learned() ? '' : key;
    train();
  };
}
$('view').addEventListener('pointerdown', (e) => {
  if (mode === 'poke') jab(e.clientX - $('view').getBoundingClientRect().left < heroAt ? 1 : -1);
});
let heroAt = 0; // その子が画面のどこに立っているか
/** つつくのは、かいたときのえんぴつ。 */
function pencil(c, sim, { dir, at }) {
  const t = (sim.frame - at) / 26;
  if (t < 0 || t > 1) return;
  const ys = [...sim.y];
  const [top, low] = [Math.min(...ys), Math.max(...ys)];
  const y = top + (low - top) * 0.22;
  const near = [...sim.x].filter((_, i) => Math.abs(sim.y[i] - y) < (low - top) * 0.3);
  const x = dir > 0 ? Math.min(...near) : Math.max(...near);
  c.save();
  c.translate(x - dir * (8 + 150 * t * t), y);
  c.scale(-dir, 1);
  c.rotate(-0.12);
  c.lineWidth = 5;
  c.lineJoin = 'round';
  c.strokeStyle = INKS[0];
  const part = (color, pts) => {
    c.beginPath();
    for (const p of pts) c.lineTo(...p);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.stroke();
  };
  part('#fdf0d8', [[0, 0], [34, -13], [34, 13]]);
  part('#ffe500', [[34, -13], [210, -13], [210, 13], [34, 13]]);
  part('#e5482f', [[210, -13], [236, -13], [236, 13], [210, 13]]);
  part(INKS[0], [[0, 0], [11, -4], [11, 4]]);
  c.restore();
}

/* ---- ステージ ---- */
const QUEST_SHOWN = [1, 6, 16, 30];
/** ほかの道やほめかたで覚えた動きも、手本にする。 */
function taught(known) {
  const own = Object.entries(pet.learned).filter(([key, v]) => v !== known && !senseOf(key) && fits(key, v?.g, rig)).map(([, v]) => v.g);
  const list = [...(known ? [known.g] : []), ...own, ...Object.values(pet.born?.g || {}).filter((g) => g.length === geneLength(rig)), ...Object.values(pet.ways || {}).filter((v) => v.m > 0).map((v) => v.g)];
  return list.length ? list : null;
}
const linesOf = (r) => r.ink.filter((q) => !q.deco).length;
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.100 1.200-6.400L2.800 9.500l6.400-.8z"/></svg>';
const stars = (got) => `<span class="stars" role="img" aria-label="星 ${got.filter(Boolean).length}つ">${got.map((g) => `<i class="${g ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
function paintStages() {
  $('quests').innerHTML = `<p>着きかたは自由。ころがっても、頭で走っても、着けばクリアです。</p>${STAGES.map((q, i) => `<button class="quest" data-q="${q.id}"><canvas></canvas><b>${i + 1}. ${q.name}</b><small>${q.task}</small>${stars(starsOf(q.id))}</button>`).join('')}`;
  $('quests').querySelectorAll('.quest').forEach((b) => {
    const { c, w, h, r } = fit(b.querySelector('canvas'));
    c.setTransform(r, 0, 0, r, 0, 0);
    card(c, b.dataset.q, w, h);
    b.onclick = () => openQuest(STAGES.find((q) => q.id === b.dataset.q));
  });
}
function openQuest(q, runner = null) {
  quest = q;
  const p = runner || save.pets.find((x) => x.learned[`goal:${q.id}`]) || save.pets[save.pets.length - 1];
  if (p) return openStage(p);
  return openPaper();
}
const conditions = (q) => ['クリア', `線 ${q.few}本まで`, `${q.fast}秒まで`];
function questIdle(known) {
  begin = '';
  $('where').textContent = `${quest.name}${inBarn(pet) ? `・${pet.name}` : ''}`;
  $('big').textContent = '';
  const got = starsOf(quest.id);
  $('shout').textContent = `${quest.task}。`;
  const others = save.pets.slice().reverse();
  $('panel').innerHTML = `<ul class="goals">${conditions(quest).map((t, i) => `<li class="${got[i] ? 'on' : ''}">${STAR}${t}</li>`).join('')}</ul>
    <div class="pick" role="group" aria-label="いどむ子"><button class="pet new" id="newPet"><b>この道のためにかく</b></button>${others.map((p) => petCard(p, p === pet)).join('')}</div>
    ${known?.r?.state === 'clear' ? '<button class="btn" id="watch">クリアしたところを見る</button>' : ''}
    ${known ? moreButtons() : '<button class="btn main big" id="train">30回、練習する</button>'}`;
  paintCards($('panel'));
  $('newPet').onclick = () => openPaper();
  $('panel').querySelectorAll('.pet[data-id]').forEach((b) => (b.onclick = () => openStage(save.pets.find((p) => p.id === Number(b.dataset.id)))));
  if ($('watch')) $('watch').onclick = real;
  if ($('train')) $('train').onclick = () => train();
  else bindMore();
}
function questDone() {
  const r = lastStats;
  const won = r.state === 'clear';
  const n = learned().n;
  const lines = linesOf(rig);
  const old = !won && stuck(learned());
  const now = [won, won && lines <= quest.few, won && r.time <= quest.fast];
  const before = starsOf(quest.id);
  if (won) {
    save.stages[quest.id] = { stars: before.map((b, i) => b || now[i]), time: Math.min(save.stages[quest.id]?.time ?? 99, r.time) };
    keep();
    cheer();
  }
  $('big').textContent = won ? 'クリア！' : `${Math.round(r.near * 100)}%`;
  $('small').textContent = won ? `${r.time.toFixed(1)}秒・線 ${lines}本・練習 ${n}回` : `${r.state === 'fell' ? '落ちました' : 'あと少し'}・練習 ${n}回`;
  if (!won && r.near < 0.8 && r.state !== 'fell') $('small').textContent = `ここまで来ました・練習 ${n}回`;
  $('shout').textContent = won ? (r.up < 0.45 ? 'ほとんど立っていませんが、着いたので、クリアです。' : now.every(Boolean) ? '星、3つ。言うことがありません。' : `次の星は、${now[1] ? `${quest.fast}秒までに着くこと` : `線を${quest.few}本までにすること`}。`) : old ? `${quest.hint}この絵のままでは、もう伸びないようです。` : quest.hint;
  const at = STAGES.indexOf(quest);
  const next = STAGES[at + 1];
  $('panel').innerHTML = `<ul class="goals">${conditions(quest).map((t, i) => `<li class="${now[i] || before[i] ? 'on' : ''}">${STAR}${t}</li>`).join('')}</ul>
    <div class="grid"><button class="btn" id="again">もう一度見る</button><button class="btn${old ? ' main' : ''}" id="fix">絵を直す</button><button class="btn" id="swap">ほかの子にする</button><button class="btn" id="${old ? 'anew' : 'list'}">${old ? 'まっさらから' : 'ほかのステージ'}</button></div>
    ${moreButtons(!won && !old)}${won ? `<button class="btn main big" id="go">${next ? `次は「${next.name}」` : 'ステージの一覧へ'}</button>` : ''}`;
  $('again').onclick = real;
  $('fix').onclick = () => openPaper(pet);
  $('swap').onclick = () => openStage(pet);
  bindMore();
  if ($('anew')) $('anew').onclick = restart;
  if ($('list')) $('list').onclick = () => show('stages');
  if ($('go')) $('go').onclick = () => (next ? openQuest(next, inBarn(pet) ? pet : null) : show('stages'));
  const line = won ? `「${quest.name}」を ${r.time.toFixed(1)}秒でクリア` : `「${quest.name}」の ${Math.round(r.near * 100)}%まで`;
  send(`${pet.name || 'らくがき'}が${line}\n（線 ${lines}本・練習 ${n}回）`, () => photo(line, `線 ${lines}本・練習 ${n}回`));
}
$('goStages').onclick = () => show('stages');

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
  const born = Object.entries(p.born?.g || {}).map(([, g]) => ['far:born', { g }]);
  const ways = Object.values(p.ways || {}).filter((v) => v.m > 0).map((v) => ['far:way', v]);
  for (const [k, v] of [...Object.entries(p.learned), ...born, ...ways]) {
    if (!fits(k, v?.g, r)) continue;
    const m = run(r, v.g, on).m;
    if (!best || m > best.m) best = { g: v.g, m, here: k.split(':')[1] === on.id, sense: senseOf(k) };
  }
  return best;
}
function openRace(p = null) {
  quest = null;
  show('stage');
  race = { ...raceOf(ymd()), day: ymd() };
  course = race.course;
  mode = 'lineup';
  const can = (x) => Object.keys(x.learned).length > 0 || !!x.born || Object.values(x.ways || {}).some((v) => v.m > 0);
  race.runner = p && can(p) ? p : null;
  const able = save.pets.filter(can).slice().reverse();
  race.runner ??= able[0] || null;
  lineup(able);
}
function lineup(able) {
  mode = 'lineup';
  clock = 0;
  const mine = race.runner && fastest(race.runner, course);
  race.sense = mine?.here ? mine.sense : '';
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
    $('panel').innerHTML = '<p id="noRunner"><b>走る子がまだいません。まず1ぴき、かいてください。</b></p><button class="btn main big" id="first">かく</button>';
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
  praise = chosen = PRAISES[0];
  sense = race.sense;
  course = on;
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
  const m = Math.max(0, ...Object.entries(p.learned).filter(([k]) => /^(far|stand)(\+stand|\+jump)?:/.test(k)).map(([, v]) => v.m));
  return `<button class="pet" data-id="${p.id}"${on === undefined ? '' : ` aria-pressed="${on}"`}><canvas></canvas><b>${esc(p.name)}</b><small>${m ? `${m.toFixed(1)}m` : p.born && !Object.keys(p.learned).length ? '生まれたて' : 'とくわざあり'}</small></button>`;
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
  $('shelf').innerHTML = `<h2>あなたのらくがき${save.pets.length ? `（${save.pets.length}ひき）` : ''}</h2>${save.pets.length ? save.pets.slice().reverse().map((p) => petCard(p)).join('') : '<p>まだ、だれもいません。かいて練習した子がここに来ます。</p>'}
    <h2>先輩たち（かけっこの相手）</h2>${RESIDENTS.map((r) => `<button class="pet" data-old="${r.id}"><canvas></canvas><b>${r.name}</b></button>`).join('')}`;
  paintCards($('shelf'));
  $('shelf').querySelectorAll('[data-old]').forEach((b) => {
    const r = RESIDENTS.find((x) => x.id === b.dataset.old);
    thumb(b.querySelector('canvas'), r.strokes);
    b.onclick = () => dialog(r.name, [r.say], [['この絵を借りてかきたす', () => {
      openPaper();
      change(r.strokes.map((s) => ({ c: s.c, w: s.w, pts: s.pts.map((p) => p.slice()) })));
    }]]);
  });
  $('shelf').querySelectorAll('[data-id]').forEach((b) => {
    const p = save.pets.find((x) => x.id === Number(b.dataset.id));
    b.onclick = () => dialog(p.name, [...(p.born ? [`「${p.born.of[0]}」と「${p.born.of[1]}」の子（${p.born.gen}代目）。練習なしでは ${metres(p.born.m)}`] : []), ...Object.entries(p.learned).map(([k, v]) => {
      const [a, z] = k.split(':');
      if (a === 'goal') return `ステージ「${courseOf(z).name}」 ${v.r?.state === 'clear' ? `${v.r.time.toFixed(1)}秒でクリア` : `${Math.round(v.m)}%`}（練習 ${v.n}回）`;
      if (a === 'steady') return `${courseOf(z).name}・「${STEADY.short}」${SENSED[senseOf(k)]} 20回つついて、${v.m}回 立っていた（練習 ${v.n}回）`;
      return `${courseOf(z).name}・「${praiseOf(a).short}」${SENSED[senseOf(k)]} ${v.m.toFixed(1)}m${a.includes('+') && a.includes('jump') && v.r ? `・高さ ${v.r.air.toFixed(1)}m` : ''}（練習 ${v.n}回${v.from ? `、${skill(v.from)}から` : ''}）`;
    }), ...(p.poke ? [`だんだん強くつついて、${p.poke}回まで 立っていた`] : [])], [['練習する', () => openStage(p)], [Object.keys(p.ways || {}).length ? `歩きかた集め（${Object.keys(p.ways).length} / ${WAYS.length}）` : '歩きかたを集める', () => {
      openStage(p);
      openWays();
    }], ['年賀状をとどけてもらう', () => window.open('../../tools/aruku-nenga/', '_top')], ['子どもをもうける', () => openNest(p)], ['絵を直す', () => openPaper(p)], ['小屋から出す（消える）', () => {
      save.pets = save.pets.filter((x) => x !== p);
      keep();
      paintBarn();
    }]]);
  });
}

/* ---- 2ひきの子ども ---- */
let pair = []; // 親2ひき。先に選んだほうが前
let kids = [];
/** 親になれる子: 自分の小屋の子と、先輩たち。skills は、覚えている動き（練習の多い順に6つまで）。 */
const parentOf = (p) => {
  const r = buildRig(p.strokes);
  const own = Object.entries(p.learned).filter(([k, v]) => !senseOf(k) && !k.startsWith('goal') && fits(k, v?.g, r)).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => [k, v.g]);
  const born = Object.entries(p.born?.g || {}).filter(([k, g]) => fits(k, g, r));
  const best = Object.values(p.ways || {}).reduce((a, b) => (b.m > (a?.m ?? 0) ? b : a), null);
  if (!own.length && !born.length && best) own.push(['far:hiroba', best.g]);
  return { key: `p${p.id}`, name: p.name || 'らくがき', strokes: p.strokes, gen: p.born?.gen || 1, skills: Object.fromEntries([...born, ...own].slice(-6)) };
};
const elderOf = (r) => ({ key: r.id, name: r.name, strokes: r.strokes, gen: 1, skills: { 'far:hiroba': genesOf(r.id, 'hiroba'), 'far:kaidan': genesOf(r.id, 'kaidan') } });
const mates = () => [...save.pets.slice().reverse().map(parentOf).filter((o) => Object.keys(o.skills).length), ...RESIDENTS.map(elderOf)];
function openNest(p = null) {
  quest = race = null;
  const all = mates();
  const has = (key) => all.find((o) => o.key === key);
  const first = (p && has(`p${p.id}`)) || pair.map((o) => has(o.key)).find(Boolean) || all[0];
  const second = [...pair.map((o) => has(o.key)), ...all].find((o) => o && o.key !== first.key);
  pair = p ? [first, second] : [pair[0] && has(pair[0].key) ? has(pair[0].key) : first, second];
  if (pair[0].key === pair[1].key) pair[1] = all.find((o) => o.key !== pair[0].key);
  show('nest');
}
function paintNest() {
  $('pair').innerHTML = pair.map((o, i) => `${i ? '<i>と</i>' : ''}<div><canvas></canvas><b>${esc(o.name)}</b></div>`).join('');
  $('pair').querySelectorAll('canvas').forEach((q, i) => thumb(q, pair[i].strokes));
  const all = mates();
  const slid = $('mates').scrollLeft;
  $('mates').innerHTML = all.map((o) => `<button class="pet" data-key="${o.key}" aria-pressed="${pair.some((q) => q.key === o.key)}"><canvas></canvas><b>${esc(o.name)}</b></button>`).join('');
  $('mates').scrollLeft = slid;
  $('mates').querySelectorAll('.pet').forEach((b) => {
    const o = all.find((q) => q.key === b.dataset.key);
    thumb(b.querySelector('canvas'), o.strokes);
    // 選ぶと、先に選んだほうと入れかわる
    b.onclick = () => {
      if (pair.some((q) => q.key === o.key)) return;
      pair = [pair[1], o];
      paintNest();
      $('mates').querySelector(`[data-key="${o.key}"]`).focus({ preventScroll: true });
    };
  });
}
$('goNest').onclick = () => openNest();
/** 卵が3つ。中で、体をつなぎ、動きを写している。 */
$('hatch').onclick = () => {
  const [seed, began] = [Math.floor(Math.random() * 1e6), performance.now()];
  const parents = pair.map(({ strokes: s, skills }) => ({ strokes: s, skills }));
  quest = null;
  show('stage');
  race = { nest: true };
  course = COURSES[0];
  mode = 'egg';
  clock = 0;
  kids = [];
  const still3 = { center: () => 0, distance: () => 0, frame: 0, touching: [] };
  actors = [0, 1, 2].map((i) => ({ egg: i, name: '', sim: still3, still: true }));
  $('where').textContent = `「${pair[0].name}」と「${pair[1].name}」の子`;
  $('big').textContent = '';
  $('small').textContent = '';
  $('shout').textContent = '';
  $('panel').innerHTML = '';
  const born = (list) => {
    if (mode !== 'egg') return;
    if (!list.length) {
      $('shout').textContent = 'この2ひきからは生まれませんでした。';
      $('panel').innerHTML = '<button class="btn main big" id="other2">ほかの親をえらぶ</button>';
      $('other2').onclick = () => show('nest');
      return;
    }
    kids = list;
    setTimeout(() => mode === 'egg' && stand(), Math.max(0, 1700 - (performance.now() - began)));
  };
  let worker = null;
  const here = () => setTimeout(() => born(litter(parents, seed)), 60);
  try {
    worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
    work = { stop: () => worker.terminate() };
    worker.onmessage = (e) => born(e.data);
    worker.onerror = () => {
      worker.terminate();
      here();
    };
    worker.postMessage({ parents, seed });
  } catch {
    here();
  }
};
/** 殻がわれて、そのまま10秒。1回も練習していない。 */
function stand() {
  stopWork();
  mode = 'hatch';
  clock = -1.4;
  camera = 0;
  actors = kids.map((k) => {
    const r = buildRig(k.strokes);
    return { rig: r, sim: createSim(r, k.g, COURSES[0]), name: '', shell: true };
  });
  tone(740, 0, 0.08), tone(988, 0.1, 0.16);
  $('shout').textContent = 'まだ、1回も練習していません。親ゆずりの動きです。';
  $('panel').innerHTML = '<button class="btn" id="skip">とばす</button>';
  $('skip').onclick = chooseKid;
}
const linesFrom = (k) => k.lines.map((n, i) => [n, i]).filter(([n]) => n).map(([n, i]) => `「${pair[i].name}」${n}本`).join('と');
const metres = (m) => (m < -0.05 ? `うしろへ ${(-m).toFixed(1)}m` : `${Math.max(0, m).toFixed(1)}m`);
function chooseKid() {
  mode = 'litter';
  $('big').textContent = '';
  $('small').textContent = '';
  $('shout').textContent = 'どの子を育てますか？';
  const best = kids.reduce((p, q) => (q.m > p.m ? q : p));
  const full = save.pets.length >= BARN;
  $('panel').innerHTML = `<div class="kids">${kids.map((k, i) => `<button class="kid" data-i="${i}"${full ? ' disabled' : ''}><canvas></canvas><span><b>${metres(k.m)}${k === best && k.m > 0.5 ? '<em>いちばん</em>' : ''}</b><small>体は「${esc(pair[k.core].name)}」</small><small>線は${esc(linesFrom(k))}</small><small>同じ体で、何も知らない子は <span>${metres(k.alone)}</span></small></span></button>`).join('')}</div>
    ${full ? '<p>小屋がいっぱいです。1ぴき出すと、この子たちも入れます。</p>' : ''}
    <button class="btn" id="reroll">もう一度、生まれるところから</button>`;
  $('panel').querySelectorAll('.kid').forEach((b) => {
    const k = kids[b.dataset.i];
    thumb(b.querySelector('canvas'), k.strokes);
    b.onclick = () => {
      const id = save.next++;
      const kid = { id, name: `らくがき${id}ごう`, strokes: k.strokes, learned: {}, born: { of: pair.map((o) => o.name), gen: Math.max(...pair.map((o) => o.gen)) + 1, g: k.skills, m: Math.round(k.m * 100) / 100 } };
      save.pets.push(kid);
      keep();
      race = null;
      cheer();
      openStage(kid);
    };
  });
  $('reroll').onclick = () => $('hatch').click();
}
$('goBarn').onclick = () => show('barn');

/* ---- 歩きかた集め ---- */
let wall = null;
let tried = 0;
let aim = ''; // ねらっているます
let close = null; // ねらったますに、いちばん近かった子
let hunting = false;
const got = () => Object.keys(pet.ways || {}).length;
const tallWall = () => $('wall').clientWidth < $('wall').clientHeight * 1.25;
function openWays() {
  course = COURSES[0];
  show('ways');
  hunting = false;
  tried = 0;
  aim = '';
  wall = createWall(rig);
  for (const [id, v] of Object.entries(pet.ways || {})) wall.put(id, v, -1e4, calm.matches);
  $('waysName').textContent = `歩きかた集め${pet.name ? `・${pet.name}` : ''}`;
  layWays();
  if (got()) waysRest();
  else hunt();
}
/** ますごとのボタン。絵は canvas が描く。 */
function layWays() {
  const [w, h] = [$('wall').clientWidth, $('wall').clientHeight];
  const part = (v, all) => `${((v / all) * 100).toFixed(3)}%`; // 上の文の長さで壁がのびちぢみしても、ずれない
  $('cells').innerHTML = WAYS.map(({ id }, i) => {
    const b = boxOf(i, w, h, tallWall());
    const v = pet.ways?.[id];
    return `<button data-way="${id}" style="left:${part(b.x, w)};top:${part(b.y, h)};width:${part(b.w, w)};height:${part(b.h, h)}" aria-label="${wayName(id)}・${v ? wayMetres(v.m) : 'まだいない'}"></button>`;
  }).join('');
  $('cells').querySelectorAll('button').forEach((b) => (b.onclick = () => {
    const id = b.dataset.way;
    if (pet.ways?.[id]) return openWay(id);
    if (hunting) return;
    $('waysSay').textContent = `「${wayName(id)}」は、まだいません。${EMPTY[id.split('-')[0]]}`;
    $('hunt').textContent = 'ここをねらって、ためす';
    aim = id;
    wall.aim(id);
  }));
}
const EMPTY = {
  up: '頭を高くしたまま、進む子です。',
  low: '頭を半分くらいまで下げて、進む子です。',
  down: '頭を地面の近くにおいて、進む子です。',
  roll: '10秒のあいだに、1回転より多く回る子です。',
  back: 'うしろへ進む子です。',
};
function hunt() {
  stopWork();
  $('waysSay').setAttribute('aria-live', 'off'); // ためしているあいだは、読み上げを止める
  hunting = true;
  tried = 0;
  close = null;
  pet.ways ||= {};
  const known = Object.entries(pet.learned).filter(([k, v]) => !senseOf(k) && fits(k, v?.g, rig)).map(([, v]) => v.g);
  work = startWork({ hunt: true, strokes: pet.strokes, seed: 1 + Math.floor(Math.random() * 1e6), found: pet.ways, known, aim }, (n) => {
    tried = n.tried;
    if (n.near) close = n.near;
    if (n.id) {
      const first = !pet.ways[n.id];
      pet.ways[n.id] = n.way;
      wall.put(n.id, n.way, first ? performance.now() : -1e4, calm.matches);
      if (first) tone(523 * 1.0595 ** (got() * 2 - 2), 0, 0.16);
    }
    if (tried >= TRIES || (aim && n.id === aim)) return waysRest(true);
    $('waysSay').textContent = aim ? `「${wayName(aim)}」をねらって、${tried}回ためしました。` : `${tried}回ためして、ちがう動きの子を${got()}ひき見つけました。`;
  });
  $('waysSay').textContent = 'でたらめに動かして、ちがう動きの子を1ぴきずつ残します。';
  $('hunt').textContent = 'ここで止める';
}
$('hunt').onclick = () => (hunting ? waysRest(true) : hunt());
function waysRest(ended = false) {
  stopWork();
  $('waysSay').setAttribute('aria-live', 'polite');
  hunting = false;
  const list = Object.entries(pet.ways);
  if (ended && list.length) {
    settle();
    save.best = Math.max(save.best, ...list.map(([, v]) => v.m));
    keep();
    if (!pet.full) $('waysName').textContent = `歩きかた集め・${pet.name}`;
  }
  layWays();
  $('hunt').textContent = list.length ? `もう${TRIES}回、ためす` : 'もう一度ためす';
  if (!list.length) return void ($('waysSay').textContent = 'まだ、1ぴきも進めません。足を1本たすと、変わるかもしれません。');
  const [far, v] = list.reduce((a, b) => (Math.abs(b[1].m) > Math.abs(a[1].m) ? b : a));
  const missed = aim && !pet.ways[aim] && close;
  const next = missed ? `「${wayName(aim)}」は、出ませんでした。${shortOf(close, aim)}` : aim && pet.ways[aim] ? `「${wayName(aim)}」が、${tried}回めで出ました！` : `${WAYS.length}のうち、${list.length}ひき。押すと、大きく見られます。${list.length < WAYS.length ? '空いた所を押すと、そこをねらえます。' : ''}`;
  $('waysSay').textContent = pet.full ? '小屋がいっぱいなので、残せません。1ぴき出すと、入れます。' : next;
  aim = '';
  wall.aim('');
  if (!ended) return;
  if (!missed) cheer();
  send(`「${pet.name || 'らくがき'}」の歩きかた、${WAYS.length}のうち${list.length}\nいちばん遠いのは「${wayName(far)}」${wayMetres(v.m)}`, wallPhoto);
}
$('waysBack').onclick = () => {
  if (inBarn(pet)) keep();
  openStage(pet);
};
function openWay(id) {
  show('stage');
  way = id;
  course = COURSES[0];
  mode = 'real';
  clock = -0.6;
  actors = [{ rig, sim: createSim(rig, pet.ways[id].g, course), hero: true }];
  $('where').textContent = pet.name || 'らくがき';
  $('shout').textContent = '';
  $('small').textContent = '';
  $('panel').innerHTML = '';
}
function wayDone() {
  const id = way;
  const { g, m } = pet.ways[id];
  $('big').textContent = `${Math.abs(m).toFixed(1)}m`;
  $('small').textContent = `${wayName(id)}・10秒で${m < 0 ? '、うしろへ' : ''}`;
  $('shout').textContent = factsOf(watch(rig, g));
  $('panel').innerHTML = `<div class="grid"><button class="btn" id="again">もう一度見る</button><button class="btn" id="toWall">ほかの歩きかた</button></div>
    <button class="btn main big" id="grow">この動きから、30回練習する</button>`;
  $('again').onclick = () => openWay(id);
  $('toWall').onclick = openWays;
  $('grow').onclick = () => {
    praise = chosen = praiseOf(m < 0 ? 'back' : 'far');
    sense = '';
    way = '';
    begin = `way:${id}`;
    train();
  };
}
/** 送る絵: 壁を、そのまま1枚に。 */
function wallPhoto() {
  const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const c = cv.getContext('2d');
  c.fillStyle = '#ff9f7a';
  c.fillRect(0, 0, 1280, 800);
  const all = createWall(rig);
  for (const [id, v] of Object.entries(pet.ways)) all.put(id, v, -1e4, true);
  c.fillStyle = INKS[0];
  c.font = `900 52px ${FONT}`;
  c.fillText(`${(pet.name || 'らくがき').slice(0, 10)}の歩きかた`, 40, 78);
  c.textAlign = 'right';
  c.fillText(`${got()} / ${WAYS.length}`, 1240, 78);
  c.translate(40, 108);
  c.scale(1.6, 1.6);
  all.paint(c, 750, 415, false, 0);
  return cv.toDataURL('image/jpeg', 0.86);
}
let opener = null;
function dialog(title, lines, buttons, more = []) {
  opener = document.activeElement;
  $('card').innerHTML = `<h2 id="cardTitle">${esc(title)}</h2><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>${more.length ? `<details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul>${more.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details>` : ''}<div class="side">${buttons.map((b, i) => `<button class="btn${i ? '' : ' main'}" data-i="${i}">${b[0]}</button>`).join('')}<button class="btn" data-close>とじる</button></div>`;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
    closeDialog();
    buttons[b.dataset.i][1]();
  }));
  $('card').querySelector('[data-close]').onclick = closeDialog;
  $('card').querySelector('button').focus({ preventScroll: true });
  $('card').scrollTop = 0;
}
function closeDialog() {
  $('sheet').hidden = true;
  opener?.focus?.();
}
$('sheet').onclick = (e) => void (e.target === $('sheet') && closeDialog()); // void: a false from here keeps 「くわしく」 shut
$('goHelp').onclick = () => dialog('遊び方', ['まるなど、閉じた形は「かたい体」。線は「曲がる足」になります。', '練習では、でたらめな動きを毎回18とおり試して、ほめられたものだけを残します。', 'あなたが決めるのは何をほめるか。言っていないことは、覚えません。'], [['かく', () => openPaper()]], ['太い線は重くて力が強く、細い線は軽くて力が弱い足になります。', '2つほめると、両方できる子が残ります。', '「足のうらで感じる」子は足がついたことを感じて、関節の曲げかたを変えます。13の絵で試したら、石段で平均1割ほど遠くへ行きました。ほかの道や、もう練習した子にあとから足したときは、ほとんど変わりません。', '「つついても、ころばなかったら」は、つつかれる練習です。いつ、どちらから来るかは毎回ちがうので、うごきを丸ごと覚えても通じません。', '「かたむきを感じる」子は体がかたむくと、関節の曲げかたを変えます。6つの絵で16とおり試すと、つつかれてこらえた回数は、つつく練習をした子が平均4.8回、かたむきも感じる子が5.0回。ほとんど変わりませんでした。つつく練習をしていない子は、1.8回です。', '道が変わると、練習もやり直し。前に覚えた動きから始めることもできます。どちらが早いかは、やってみないと分かりません。', '2ひきの子どもは足といっしょに、親が覚えた動きをもらいます。先輩どうしの子83ぴきで測ると、練習なしで進む長さは、まん中の子で 2.2m（何も知らない子は 0.2m）。でも28ぴきに30回練習させたら、差はほとんどなくなりました。', '「歩きかたを集める」では、いちばん遠くへ行く子だけでなく、ちがう動きの子も1ぴきずつ残します。頭の高さと、地面をはなれる長さで、15に分けます。', 'ステージはゴールに着けばクリア。だめなときは練習をふやすより、絵を変えるほうが早いこともあります。']);

/* ---- もどる・音・キー ---- */
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => show(b.dataset.go)));
$('leave').onclick = () => {
  if (way) return openWays();
  if (quest) return show('stages');
  if (race?.nest) return show('nest');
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
  else if (mode === 'poke' && /^Arrow(Left|Right)$/.test(e.key)) jab(e.key === 'ArrowRight' ? 1 : -1);
  else if (e.key.toLowerCase() === 'm') $('sound').click();
  if (/^(Arrow|Page| $)/.test(e.key) && !e.target.matches?.('button, summary')) e.preventDefault();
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
  if (course.stage) return paintQuest(c, w, h);
  const wide = w > h;
  const panel = $('panel').offsetHeight;
  // 地面の線は、下のボタンのすぐ上。横長では、絵を左に寄せる
  const floor = wide ? h * 0.8 : Math.max(h * 0.42, h - panel - Math.max(54, h * 0.08));
  const k = Math.min(1.25, (wide ? h : Math.min(h * 0.62, floor * 0.92)) / (wide ? 470 : 400), w / 400, Math.max(60, floor - $('shout').offsetTop - $('shout').offsetHeight) / (rig.box.y1 - rig.box.y0 + 80));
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
  road(c, course, view, course.y(camera) + (h - floor) / k + 60, COLORS, mode === 'train' ? flagAt : 0, { size: Math.max(22, 11 / k) });
  if (course.id === 'kori') {
    c.fillStyle = '#bfe3ee';
    c.fillRect(view.x0, 0, view.x1 - view.x0, 9);
  }
  if (view.x0 < 0) {
    c.fillStyle = INKS[0];
    c.fillRect(-3, course.y(0), 6, 30);
  }
  for (const a of actors) creature(c, a.rig, a.sim, { ghost: a.ghost ? '#f28a62' : '', blink: blink > 0 });
  if (hero) for (const j of hero.sim.felt()) knee(c, hero.sim.x[j], hero.sim.y[j], 8);
  if (hero) heroAt = mid + (hero.sim.center() - camera) * k;
  const last = mode === 'train' && hero?.hero && praise.shoves ? shovesOf(shownRound).filter(([at]) => at <= hero.sim.frame).pop() : null;
  const hit = mode === 'poke' || mode === 'poked' ? poke.jab : last && { dir: last[1] > 0 ? 1 : -1, at: last[0] };
  if (hero && hit) pencil(c, hero.sim, hit);
  c.restore();
}
let level = 0;
function paintQuest(c, w, h) {
  const wide = w > h;
  const panel = $('panel').offsetHeight;
  const floor = wide ? h * 0.78 : Math.max(h * 0.4, h - panel - Math.max(70, h * 0.12));
  const top = $('shout').offsetTop + $('shout').offsetHeight;
  const k = Math.max(0.3, Math.min(0.95, w / (wide ? 900 : 560), (floor - (wide ? 60 : top)) / (course.bell ? 370 : 300)));
  const hero = actors.find((a) => !a.ghost);
  const x = Math.min(hero ? hero.sim.center() : camera, (course.goal || 400) + 60);
  const ahead = (wide ? 0 : 90);
  camera = mode === 'idle' ? ahead + 60 : camera + (x + ahead - camera) * 0.12;
  if (Math.abs(x + ahead - camera) > 420) camera = x + ahead;
  // 穴や川では、地面の高さを追わない
  const y = course.y(x);
  if (y <= 0) level += (y - level) * 0.08;
  const mid = wide && panel > 40 ? w * 0.3 : w * 0.5;
  c.save();
  c.translate(mid, floor);
  c.scale(k, k);
  c.translate(-camera, -level);
  const view = { x0: camera - mid / k - 20, x1: camera + (w - mid) / k + 20 };
  scene(c, course, { ...view, bottom: level + (h - floor) / k + 60, world: hero?.sim.world, ends: mode === 'train' ? ends : [], time: calm.matches ? 0 : performance.now() / 1000, rung: hero?.sim.state === 'clear' });
  for (const a of actors) creature(c, a.rig, a.sim, { ghost: a.ghost ? '#f6b08f' : '', blink: blink > 0 });
  c.restore();
}
/** 卵は、両親の色のクレヨンで、ぐるぐるにぬってある。 */
const crayon = (o) => o.strokes.map((s) => s.c).sort((a, b) => o.strokes.filter((s) => s.c === b).length - o.strokes.filter((s) => s.c === a).length || b - a).find((q) => q !== 0) ?? 0;
function shell(c, i, half = 0) {
  const zig = [[-50, 0], [-30, -14], [-12, 6], [8, -12], [28, 8], [50, -4]];
  const edge = new Path2D();
  if (!half) edge.ellipse(0, 0, 50, 64, 0, 0, 7);
  else {
    for (const q of zig) edge.lineTo(...q);
    edge.ellipse(0, 0, 50, 64, 0, 0, Math.PI, half < 0);
    edge.closePath();
  }
  c.save();
  c.fillStyle = '#fffaf3';
  c.fill(edge);
  c.clip(edge);
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = 11;
  [crayon(pair[i % 2]), crayon(pair[1 - (i % 2)])].forEach((q, n) => {
    c.strokeStyle = INKS[q];
    c.beginPath();
    for (let x = -60; x <= 60; x += 12) c.lineTo(x, (n ? 24 : -22) + (x / 12) % 2 * 9 * (i === 1 ? -1 : 1));
    c.stroke();
  });
  c.restore();
  c.strokeStyle = INKS[0];
  c.lineWidth = 6;
  c.lineJoin = 'round';
  c.stroke(edge);
}
function egg(c, i, t) {
  c.save();
  const beat = Math.max(0, Math.sin(t * 7 + i * 1.7)) * Math.min(1, t);
  c.rotate(calm.matches ? 0 : Math.sin(t * 21 + i) * 0.16 * beat);
  c.translate(0, -64);
  shell(c, i);
  c.restore();
}
/** われた殻は、はじめの所に残る。 */
function shells(c, i) {
  for (const [x, turn, half] of [[-88, -0.5, 1], [82, 2.7, -1]]) {
    c.save();
    c.translate(x, half > 0 ? -52 : -28);
    c.rotate(turn * 0.6);
    shell(c, i, half);
    c.restore();
  }
}
function paintRace(c, w, h) {
  const above = $(race.nest ? 'shout' : 'meter');
  const top = above.offsetTop + above.offsetHeight + 6;
  const wide = w > h;
  const right = wide && $('panel').offsetHeight > 60 ? Math.min(480, w * 0.48) : 0;
  const bottom = wide ? h - 8 : h - $('panel').offsetHeight - 22;
  const n = actors.length || 1;
  const lane = Math.max(40, (bottom - top) / n);
  const tall = race.nest ? Math.max(200, ...actors.map((a) => (a.rig ? a.rig.box.y1 - a.rig.box.y0 : 0))) * 1.25 + 40 : 330;
  const k = Math.min(0.62, lane / tall);
  const room = (w - right) / k;
  const me = actors.find((a) => a.me) || actors[0];
  const lead = Math.max(...actors.map((a) => a.sim.center()));
  const want = Math.max(room * 0.34, Math.min(lead - room * 0.18, me.sim.center() + room * 0.28));
  camera = mode === 'lineup' || mode === 'egg' ? room * (race.nest ? 0.2 : 0.34) : camera + (want - camera) * 0.12;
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
    if (a.egg !== undefined) egg(c, a.egg, clock);
    else {
      if (a.shell) shells(c, i);
      creature(c, a.rig, a.sim, { blink: blink > 0 });
    }
    c.restore();
    if (a.egg !== undefined) return;
    c.fillStyle = INKS[0];
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.font = `800 13px ${FONT}`;
    const m = Math.max(0, a.sim.distance() / 100);
    const gone = a.sim.center() < camera - room / 2;
    c.fillText(`${gone ? '← ' : ''}${a.name}${mode === 'lineup' ? '' : `${a.name ? '　' : ''}${m.toFixed(1)}m`}`, 12, y - lane + 6);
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
let knock = 0;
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
  if (screen === 'ways') {
    while (due >= 1) {
      due--;
      if (!calm.matches) wall.step();
    }
    const { c, w, h, r } = fit($('wallArt'));
    c.setTransform(r, 0, 0, r, 0, 0);
    c.clearRect(0, 0, w, h);
    return wall.paint(c, w, h, tallWall(), performance.now(), blink > 0);
  }
  if (screen !== 'stage') return;
  while (due >= 1) {
    due--;
    if (['train', 'real', 'race', 'egg', 'hatch', 'poke'].includes(mode)) clock += 1 / FPS;
    const free = mode === 'poke' || mode === 'poked'; // つついているあいだは、時間切れなし
    const going = mode === 'train' || mode === 'poked' || (['real', 'race', 'hatch', 'poke'].includes(mode) && clock >= 0);
    if (going) for (const a of actors) if (!a.still && (free || a.sim.frame < secondsOf(race ? COURSES[0] : course) * FPS)) a.sim.step();
    if (going) step();
    if (going && mode === 'poke') pokeTick();
  }
  if (mode === 'egg' && Math.floor(clock / 0.3) !== knock) {
    knock = Math.floor(clock / 0.3);
    tone(150 + (knock % 3) * 40, 0, 0.05, 'sine', 0.1);
  }
  if (mode === 'train') train.tick();
  else if (mode === 'real') {
    const s = actors[0].sim;
    if (quest) {
      $('big').textContent = clock < 0 ? 'よーい' : s.state === 'clear' ? 'クリア！' : `${s.t.toFixed(1)}秒`;
      if (clock >= 0) $('shout').textContent = '';
      if (s.state ? s.t > s.at + 1.1 : s.frame >= secondsOf(course) * FPS) finish();
      return paintStage();
    }
    if (praised('jump')) real.air = Math.max(clock < 0.3 ? 0 : real.air || 0, s.gap() / 100);
    const v = !way && praise.id === 'jump' ? real.air : ((way ? pet.ways[way].m < 0 : praised('back')) ? -1 : 1) * (s.distance() / 100);
    $('big').textContent = clock < 0 ? 'よーい' : `${v.toFixed(1)}m`;
    $('small').textContent = clock < 0 ? '' : `のこり ${Math.max(0, Math.ceil(RUN - clock))}秒${!way && praise.two && praised('jump') ? `・高さ ${real.air.toFixed(1)}m` : ''}`;
    if (clock >= 0) $('shout').textContent = '';
    if (s.frame >= RUN * FPS) finish();
  } else if (mode === 'race') {
    $('big').textContent = clock < -0.05 ? 'よーい' : clock < 0.6 ? 'どん！' : `のこり${Math.max(0, Math.ceil(RUN - clock))}秒`;
    if (actors[0].sim.frame >= RUN * FPS) goal();
  } else if (mode === 'hatch') {
    $('small').textContent = `のこり${Math.min(RUN, Math.max(0, Math.ceil(RUN - clock)))}秒`;
    if (actors[0].sim.frame >= RUN * FPS) chooseKid();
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
  if (app.dataset.screen === 'nest') paintNest();
  if (app.dataset.screen === 'ways') layWays();
  if (app.dataset.screen === 'stages') paintStages();
});
sound();
refreshTitle();
requestAnimationFrame(frame);
