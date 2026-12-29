import * as L from './logic.js';
import * as A from './aisatsu.js';
import { FURI, HENJI, MATA, TRAIN_HENJI, kindOf } from './furi.js';
import { MEET, MIRROR, STAGES } from './stages.js';
import { CH, CW, at, paint, size } from './draw.js';
import { HELP } from './help.js';
import { maker } from './make.js';
import { JAMA, LINK, fits, stageOf, unpack, wayOf } from './jama.js';
import { hush, sfx, sound } from './sound.js';

/** 「あいさつして帰る」の形（met がある）は、aisatsu.js の決まりで動く */
const rule = (x) => (x.met ? A : L);
const { begin } = L;
const can = (x, m) => rule(x).can(x, m);
const step = (x, m) => rule(x).step(x, m);
const good = (x) => rule(x).good(x);
const solve = (x) => rule(x).solve(x);
const { BYE, HOME, TRAIN } = A;
const WORD = A.wordOn();

const $ = (id) => document.getElementById(id);
const SLUG = 'sumimasen';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOVE = still ? 1 : 190;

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
/** 廊下ごとに、いちばん少なかった歩数。met は会ったことのある人 */
const save = (() => {
  const d = read(`${SLUG}:rouka`) ?? {};
  return {
    best: Object.fromEntries(STAGES.map((s) => [s.id, Number.isInteger(d.best?.[s.id]) && d.best[s.id] > 0 ? d.best[s.id] : 0])),
    met: Array.isArray(d.met) ? d.met.filter((k) => k in MEET) : [],
    washed: d.washed === true,
    // あいさつして帰る: 廊下ごとの、いちばん少なかった歩数
    bye: Object.fromEntries([...BYE, ...HOME].map((b) => [b.id, Number.isInteger(d.bye?.[b.id]) && d.bye[b.id] > 0 ? Math.max(d.bye[b.id], b.best) : 0])),
    // いちばん新しい帰り道の、廊下ごとの気まずさ（n）、ごまかした回数（f）、だれと（k）、そのうち言いそびれた人（l）
    aw: Object.fromEntries([...BYE, ...HOME].flatMap((b) => (Number.isInteger(d.aw?.[b.id]?.n) && d.aw[b.id].n >= 0 ? [[b.id, { n: d.aw[b.id].n, f: Number(d.aw[b.id].f) || 0, k: Array.isArray(d.aw[b.id].k) ? d.aw[b.id].k.filter((k) => k in HENJI) : [], l: Array.isArray(d.aw[b.id].l) ? d.aw[b.id].l.filter((k) => k in HENJI) : [] }]] : []))),
    // じゃまする側: 廊下ごとの、いちばん長かった歩数と、そのときの置き方
    jama: Object.fromEntries(JAMA.flatMap((h) => {
      const put = Array.isArray(d.jama?.[h.id]?.put) ? d.jama[h.id].put : [];
      const ok = put.length > 0 && put.length <= 3 && put.every((p, i) => p && Math.abs(p.side) === 1 && fits(h, put.slice(0, i), p.c, p.x, p.y) && !put.slice(0, i).some((q) => q.c === p.c));
      const n = ok ? (wayOf(h, put)?.length ?? 0) : 0;
      return n ? [[h.id, { n, put }]] : [];
    })),
  };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const done = (n) => save.best[STAGES[n].id] > 0;
const reached = () => STAGES.filter((_, i) => done(i)).length;
const isOpen = (n) => n === 0 || done(n) || done(n - 1);
const shortest = STAGES.map((s) => solve(begin(s)).length);
/** 帰れた廊下。気まずくても、帰れたうちに入る */
const went = (b) => save.bye[b.id] > 0 || b.id in save.aw;
const byeDone = (list = BYE) => list.filter(went).length;
/** 駅から家までは、会社からの道を何本か帰ると開く */
const homeOpen = () => byeDone() >= A.HOME_AFTER || byeDone(HOME) > 0;
const byeOpen = (i, list = BYE) => (i === 0 ? list === BYE || homeOpen() : went(list[i]) || went(list[i - 1]));
function keep() {
  write(`${SLUG}:rouka`, save);
  const home = byeDone();
  const far = byeDone(HOME);
  const label = [reached() && `廊下 ${reached()}本・最短 ${STAGES.filter((s, i) => save.best[s.id] === shortest[i]).length}本`, home && `あいさつ ${home}/${BYE.length}`, far && `家まで ${far}/${HOME.length}`].filter(Boolean).join('・');
  if (label) write(`arcade:record:${SLUG}`, { label, updatedAt: Date.now() });
}

/* ---- いまの廊下 ---- */
let n = 0;
let past = [];
let s = null;
let was = null;
let t0 = 0;
let queue = [];
let words = [];
let fails = 0;
let demo = null;
let mirror = false;
let extra = null; // 友だちや自分がつくった廊下。{ stage, own?, friend? }
let bye = false; // あいさつして帰る
let asking = -1; // また会ってしまった人。ふりを選ぶまで、歩けない
let tale = null; // さいごに選んだふりと、その返事（送る文に使う）
let road = BYE; // その帰り道。BYE か HOME
let hall = null; // あいさつして帰る: 前の廊下の人もいる、いまの廊下
/** 前の廊下で気まずくなった人。つぎの廊下にもいる。言いそびれた人には、こんどは言える */
const tailTo = (list, i) => {
  const a = i ? save.aw[list[i - 1].id] : null;
  return a?.n ? a.k.map((kind) => ({ kind, old: !a.l.includes(kind) })) : [];
};
const WHO = { yoke: 'よける人', sumaho: 'スマホの人', douzo: 'ゆずる人', daisha: '台車', mane: 'まねする子', hanashi: '話の長い人', back: '同じほうへ帰る人' };
const here = () => (bye ? (hall ?? road[n]) : mirror ? MIRROR : (extra?.stage ?? STAGES[n]));
const lookOf = () => (s.end === 'train' ? TRAIN.look : here().look);
let risk = -1; // きれいに帰れない形になったとき、その原因の人
let pause = 0; // 返事を読むあいだ、ひとりでに歩かない
let nose = 0;
let first = false;
let opened = 0;
let view = { k: 1, x: 0, y: 0, dpr: 1, side: 0 };

const low = () => (mirror || !s || s.met ? 0 : Math.max(0, Math.min(1, (6 - s.left) / 4)));
function layout() {
  const r = $('hall').getBoundingClientRect();
  if (!r.width || !s) return;
  const dpr = Math.min(2.5, devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr);
  cv.height = Math.round(r.height * dpr);
  const z = size(s);
  const k = Math.min(r.width / (z.w + 28), r.height / z.h, 1.7);
  const x = (r.width - z.w * k) / 2;
  view = { k, x, y: r.height - z.h * k, dpr, side: x / k + 2 };
}
const settled = () => performance.now() - t0 >= MOVE;
function frame(now) {
  if (app.dataset.screen === 'play' && s) {
    const t = Math.min(1, (now - t0) / MOVE);
    if (t >= 1 && queue.length) act(queue.shift());
    else if (t >= 1 && now - t0 > MOVE + 90 && !demo && past.length && asking < 0 && now - t0 > pause && clearWay()) act(bye ? (solve(s)?.[0] ?? 'u') : 'u');
    const { k, x, y, dpr, side } = view;
    c.setTransform(k * dpr, 0, 0, k * dpr, x * dpr, y * dpr);
    const aim = t >= 1 && !s.end && !demo && asking < 0 ? [...(s.met ? 'ulrs' : 'ulr')].filter((m) => can(s, m)).map((m) => ({ mark: s.met ? omen(m) : '', own: m === 's', x: s.me.x + (m === 'l' ? -1 : m === 'r' ? 1 : 0), y: s.me.y + (m === 'u' ? 1 : 0) })) : null;
    paint(c, was, s, Math.max(0, t), { side, look: mirror ? 'mizu' : lookOf(), exit: bye, aim, say: t >= 0.5 || still ? words : [], clock: (now - t0 - MOVE) / 380, tight: low(), mirror, risk: bye ? risk : -1, goes: aim && s.met ? goesNow() : null });
  }
  if (app.dataset.screen === 'make') jama.frame(now);
  requestAnimationFrame(frame);
}

/** 床の矢印。形が変わったときだけ数えなおす */
let goesOf = null;
let goesAre = [];
function goesNow() {
  if (goesOf !== s) [goesOf, goesAre] = [s, A.goes(s)];
  return goesAre;
}
/** あいさつして帰る: いまその1歩をふんだら、どうなるか。床に小さく出す */
function omen(m) {
  const t = step(s, m);
  if (t.back.length || t.slip.length) return 'awk';
  return t.end && t.end !== 'ok' ? 'bad' : t.now.length ? 'hello' : '';
}
/** 前にもうだれもいなくて、ドアの列にいる。あとは歩くだけなので、ひとりでに歩く */
const clearWay = () => !mirror && !s.end && !(s.met && A.rest(s)) && (bye || s.me.x === s.goal) && s.left > 0 && !s.people.some((p) => !p.gone && (p.kind === 'ueki' ? !bye && p.y > s.me.y && p.x === s.goal : p.y >= s.me.y));

function open(i, { show = false, glass = false, made = null, home = false, list = BYE } = {}) {
  FirstHand.hide();
  if (i !== n || glass !== mirror || made !== extra || home !== bye || list !== road) fails = 0;
  extra = made;
  bye = home;
  road = list;
  n = i;
  mirror = glass;
  const old = home ? tailTo(list, i) : [];
  hall = old.length ? A.bring(list[i], old) : null;
  // 本当に置けた人だけ
  const came = hall ? hall.people.slice(list[i].people.length).map((p) => ({ name: WHO[p.up ? 'back' : p.kind], old: p.old })) : [];
  nose = 0;
  $('sheet').hidden = true;
  app.dataset.screen = 'play';
  const st = here();
  s = was = bye ? A.soft(st) : begin(st);
  asking = -1;
  pause = 0;
  risk = -1;
  tale = null;
  $('marks').hidden = !home;
  $('furi').hidden = true;
  $('leftWord').textContent = bye ? '人' : '歩';
  $('hall').dataset.bye = bye ? '1' : '';
  past = [];
  words = [];
  queue = [];
  t0 = -9999;
  opened = performance.now();
  demo = show ? [...solve(s)] : null;
  $('place').textContent = mirror ? st.name : extra ? (extra.friend ? '友だちの廊下' : '自分の廊下') : `${n + 1}　${st.name}`;
  $('panel').dataset.end = '';
  $('pad').hidden = false;
  $('after').hidden = true;
  $('left').hidden = mirror;
  const fresh = mirror || extra || bye ? null : st.people.map((p) => p.kind).find((k) => !save.met.includes(k));
  if (fresh) {
    save.met.push(fresh);
    write(`${SLUG}:rouka`, save);
  }
  // 1本目は、先に言わない。よけてみてから分かる
  $('line').textContent = mirror ? '帰ります。むこうから、だれか来ます。' : came.length && !show ? greetTail(came) : bye && !show ? st.tip : show ? 'お手本です。' : extra ? `いちばん短い道は${st.steps - 2}歩。あと${st.steps}歩のうちに。` : n === 0 ? '' : fresh ? MEET[fresh] : (st.people.some((p) => p.up) && n === 4 ? '後ろ向きの人は、同じほうへ歩いている' : '');
  first = n === 0 && !bye && !extra && !mirror && !done(0) && !show;
  // 前の廊下の人が、こちらに気づく
  if (came.length && !show) words = [{ id: s.people.length - 1, text: 'あ……' }];
  layout();
  look();
  cv.focus({ preventScroll: true });
  $('live').textContent = `${st.name}。${mirror ? '' : left()}${$('line').textContent}${tell()}`;
  if (first) FirstHand.show({ at: () => document.querySelector('[data-m="u"]'), text: 'ドアまで1歩ずつ', side: 'up' });
  if (show) setTimeout(play, 600);
}
/** 言いそびれた人がいるのに、全員に言えたとは言わない */
const allSaid = () => (s.lost?.length ? 'もう前にはだれもいません。ドアへ。' : '全員に言えました。だれにも会わずに、ドアへ。');
/** 前の廊下の人が、ここにもいることを言う */
function greetTail(came) {
  return came.map((p) => (p.old ? `さっき気まずくなった${p.name}が、ここにもいます。となりに来ると、また気まずい。` : `さっき言いそびれた${p.name}が、ここにもいます。こんどは言えます。`)).join('');
}
const left = () => (s.met ? `あいさつは、あと${A.rest(s)}人。` : `あと${s.left}歩。`);
function play() {
  if (!demo || s.end) return;
  if (!demo.length || asking >= 0) {
    // 3歩だけ見せて、あとは自分で
    demo = null;
    $('line').textContent = 'ここから、自分で。';
    return;
  }
  const m = demo.shift();
  act(m, true);
  if (!s.end) $('line').textContent = `${bye ? 'お手本' : `お手本　${past.length}歩め`}: ${{ u: '前へ', l: '左へ', r: '右へ', s: 'とまる' }[m]}`;
  setTimeout(play, 950);
}
/** あいさつして帰る: まだきれいに帰れる所から、3歩だけ見せる。ぜんぶ見せると、見て終わりになる */
function hint() {
  const all = [...past, s];
  let i = all.length - 1;
  while (i > 0 && (all[i].end || all[i].eased || A.awkward(all[i]) || !solve(all[i]))) i -= 1;
  const way = solve(all[i]);
  if (i < past.length) back(i);
  $('line').textContent = 'まだ気まずくならない所へもどって、3歩だけ見せます。';
  demo = [...way].slice(0, 3);
  setTimeout(play, 700);
}
const NAMES = { yoke: 'よける人', sumaho: 'スマホの人', douzo: 'ゆずる人', daisha: '台車', mane: 'まねする子', hanashi: '話の長い人', ueki: 'うえ木' };
/** 読み上げのための、いまの廊下 */
function tell() {
  const col = (x) => `左から${x + 1}列目`;
  const near = s.people.filter((p) => !p.gone && p.y >= s.me.y).sort((a, b) => a.y - b.y).map((p) => `${p.y === s.me.y ? 'となりの段' : `${p.y - s.me.y}段先`}、${col(p.x)}に${NAMES[p.kind]}`);
  return `自分は${col(s.me.x)}。${near.join('。')}。${s.goal >= 0 ? `ドアは${s.h - s.me.y}段先、${col(s.goal)}。` : ''}`;
}
function look() {
  $('again').textContent = 'はじめから';
  delete $('again').dataset.hint;
  if (bye && s.awk) $('place').textContent = A.awkward(s) ? `${n + 1}　気まずさ ${A.awkward(s)}` : `${n + 1}　${here().name}`;
  $('steps').textContent = String(s.met ? A.rest(s) : s.left);
  $('left').dataset.low = !s.met && s.left <= 4 ? '1' : '';
  $('left').dataset.all = s.met && !A.rest(s) ? '1' : '';
  for (const b of document.querySelectorAll('.way')) b.disabled = !!s.end || (b.dataset.m !== 's' && !(mirror && b.dataset.m === 'u') && !can(s, b.dataset.m));
  $('undo').disabled = !past.length;
  $('again').disabled = !past.length;
}

let tapped = -9999; // さいごに画面を押した時刻
addEventListener('pointerdown', () => (tapped = performance.now()), true);
/** その1歩で、だれが何を言うか */
const hides = (id) => s.people.some((p) => !p.gone && p.id !== id && p.y === s.people[id].y + 1 && Math.abs(p.x - s.people[id].x) < 1);
/** 自分のすぐうしろに人がいると、足の下の吹き出しで、その人がかくれる */
const covered = () => s.people.some((p) => !p.gone && p.y === s.me.y - 1 && Math.abs(p.x - s.me.x) < 1);
function talk() {
  if (s.met && s.now.length) {
    // すぐうしろの人の顔に吹き出しがかかる所では、自分だけが言う（うしろの人が言ったように見えるので）
    return [...s.now.filter((id) => !hides(id)).slice(0, 2).map((id) => ({ id, text: WORD })), { me: true, text: WORD }];
  }
  const out = [];
  for (const p of s.people) {
    if (p.gone) continue;
    const q = was.people[p.id];
    if (p.does === 'same' && p.kind === 'yoke') out.push({ id: p.id, text: past.length % 2 ? 'あっ' : 'すみません' });
    else if (p.does === 'aside' && Math.abs(p.y - s.me.y) <= 2) out.push({ id: p.id, text: 'どうも' });
    else if (p.does === 'douzo') out.push({ id: p.id, text: 'どうぞ' });
    else if (p.does === 'dance') out.push({ id: p.id, text: (past.length + (p.up ? 1 : 0)) % 2 ? 'あっ' : 'いえ' });
    else if (p.kind === 'hanashi' && !q.gone && !s.met?.includes(p.id) && p.y - s.me.y <= 4) out.push({ id: p.id, text: 'ねえねえ' });
  }
  // 吹き出しで人をかくさない: すぐうしろに人がいる所では、言わない
  const over = (x, y) => s.people.some((p) => !p.gone && p.y === y && (p.x === x || (p.kind === 'daisha' && p.x + 1 === x)));
  const clear = out.filter((o) => ((p) => !over(p.x, p.y + 1) && !(s.me.x === p.x && s.me.y === p.y + 1))(s.people[o.id])).slice(0, 2);
  // 自分が言うのは、自分とよけあったときだけ
  if (s.people.some((p) => p.kind === 'yoke' && p.does === 'same') && !over(s.me.x, s.me.y - 1)) clear.push({ me: true, text: past.length % 2 ? 'あっ' : 'すみません' });
  return clear;
}

function act(m, shown = false) {
  // 前の画面で続けて押していた指が、つぎの廊下で1歩使ってしまわないように
  if (!s || s.end || asking >= 0 || (demo && !shown) || performance.now() - opened < 350) return;
  if (!settled()) {
    if (queue.length < 2) queue.push(m);
    return;
  }
  if (mirror && m === 'u' && s.people[0].y - s.me.y <= 1) return bumpNose();
  if (!can(s, m)) {
    sfx.no();
    return;
  }
  FirstHand.hide();
  past.push(s);
  was = s;
  s = step(s, m);
  if (mirror) s = { ...s, end: '' };
  t0 = performance.now();
  words = mirror ? [] : talk();
  look();
  if (s.end) return finish();
  sfx.step();
  if (words.some((w) => w.me)) sfx.ah();
  else if (words.some((w) => w.text === 'どうも')) sfx.thanks();
  if (s.met && s.now.length) sfx.thanks();
  if (bye && !demo) $('line').textContent = A.rest(s) ? here().tip : allSaid(); // 前の1歩の文を残さない
  else if (past.length === 3 && !first) $('line').textContent = '';
  if (mirror) $('line').textContent = m === 's' ? 'むこうも、とまりました。' : m === 'u' ? 'むこうも、1歩来ました。' : 'また、同じほうに。';
  else if (first) teach(m);
  else if (bye && road === BYE && n === 0 && !demo) teachBye(m);
  else if (s.met && !A.rest(s) && A.rest(was)) $('line').textContent = allSaid();
  else if (m === 's' && s.people.some((p) => p.kind === 'yoke' && p.does === 'stop' && p.x === s.me.x && p.y > s.me.y && p.y - s.me.y <= 2)) $('line').textContent = '両どなりがふさがっていて、よけてもらえない。';
  else if (s.people.some((p) => p.kind === 'douzo' && p.does === 'walk' && was.people[p.id].does === 'douzo' && p.y < s.me.y)) $('line').textContent = 'となりに並んだので、ゆずる人が歩きだした。';
  else if (s.people.some((p) => p.does === 'dance') && !was.people.some((p) => p.does === 'dance')) $('line').textContent = 'むかいあった2人は、同じほうによけあって進めない。';
  // もうどう歩いても帰れない形になったら、すぐ言う（言わないと、気づかずに押しつづけて、やめてしまう）
  if (bye && !demo) again() || stuck();
  $('live').textContent = `${left()}${words.map((w) => w.text).join('。')}。${mirror ? $('line').textContent : tell()}`;
}
/** 1本目だけ。同じほうによけられてから、とまることを教える */
function teach(m) {
  const p = s.people[0];
  const facing = p.x === s.me.x && p.y > s.me.y && p.y - s.me.y <= 2;
  if (p.does === 'aside') $('line').textContent = 'とまると、赤い矢印のほうへよけてくれた。';
  else if (facing && p.does === 'same') {
    $('line').textContent = '同じほうによけてきた。';
    if (past.filter((q, i) => i && q.me.x !== past[i - 1].me.x).length + (m !== 'u' ? 1 : 0) >= 2) FirstHand.show({ at: () => $('stay'), text: 'とまってみる', side: 'up' });
  } else if (facing) $('line').textContent = '目の前に人。右か左へよける？';
}
/** また会った・言いそびれた。終わりにはしない。はじめてなら、ふりを選ぶ */
function again() {
  pause = 0;
  const name = (id) => NAMES[s.people[id].kind];
  if (s.slip.length) $('line').textContent = `${s.slip.map(name).join('と')}に言いそびれました。気まずさ＋1。`;
  if (!s.back.length) return s.slip.length > 0;
  const id = s.back.find((i) => !s.asked?.includes(i)) ?? s.back[0];
  const p = s.people[id];
  words = [...s.now.filter((i) => !hides(i)).map((i) => ({ id: i, text: WORD })), ...(hides(id) ? [] : [{ id, text: 'あ……' }]), ...(covered() && !hides(id) ? [] : [{ me: true, text: 'あ……' }])];
  sfx.bump();
  if (s.asked?.includes(id)) {
    $('line').textContent = MATA[s.hits[id] - 2];
    pause = 2600;
    return true;
  }
  asking = id;
  s = { ...s, asked: [...(s.asked ?? []), id] };
  $('line').textContent = p.up ? '「あ、同じほうなんですね」。どうごまかす？' : 'さっき言った人に、また会いました。どうごまかす？';
  choices();
  return true;
}
/** 出てきたボタンは、指が 0.8秒やすむまで押せない。矢印を続けて押していた指が、読む前に選んでしまわないように */
function quiet(box, least, then) {
  const from = performance.now();
  box.inert = true;
  const wake = () => {
    const wait = Math.max(from + least, tapped + 800) - performance.now();
    if (wait > 0) return setTimeout(wake, wait);
    box.inert = false;
    then?.();
  };
  wake();
}
/** ごまかしかたの3つのボタン。場所は、矢印のボタンの上にそのまま */
function choices() {
  queue = [];
  $('pad').hidden = true;
  $('furi').hidden = false;
  quiet($('furi'), 600);
}
function pretend(f) {
  if (asking < 0 || $('furi').inert) return;
  const id = asking;
  const train = s.end === 'train';
  const r = train ? { text: TRAIN_HENJI[f.id] } : HENJI[kindOf(s.people[id])][f.id];
  asking = -1;
  // 送る絵は、「あ……」の瞬間
  let pic = null;
  try {
    pic = photo();
  } catch {
    /* 絵なしで送る */
  }
  $('furi').hidden = true;
  $('live').textContent = r.text;
  tale = { did: f.did, text: r.text, pic };
  if (train) return trainEnd();
  if (r.ok) s = A.ease(s, id);
  words = [{ me: true, text: f.says }];
  $('pad').hidden = false;
  look();
  $('line').textContent = `${r.text}${r.ok ? '（ごまかせた）' : '（気まずさ＋1）'}`;
  t0 = performance.now() - MOVE;
  pause = 3200;
  r.ok ? sfx.thanks() : sfx.no();
  layout();
  cv.focus({ preventScroll: true });
}
$('furi').replaceChildren(
  ...FURI.map((f) => {
    const b = Object.assign(document.createElement('button'), { className: 'btn main', textContent: f.name });
    b.onclick = () => pretend(f);
    return b;
  }),
);
function stuck() {
  risk = -1;
  // 人にはさまれて、ドアまで行けない
  if (!A.alive(s)) return warn('ここからは、どう歩いてもぶつかります。1歩もどってください。');
  if (A.awkward(s) || solve(s)) return;
  risk = A.whose(s);
  const p = s.people[risk];
  warn(`どう歩いても、${p ? NAMES[p.kind] : 'だれか'}に${p && !s.met.includes(risk) ? '言いそびれる' : 'また会う'}形です。それでも帰れます。`);
}
/** 「はじめから」の所が、そのあいだだけ「3歩だけ見る」になる */
function warn(text) {
  $('line').textContent = text;
  $('again').textContent = '3歩だけ見る';
  $('again').dataset.hint = '1';
}
/** あいさつの1本目だけ。言ったあとに、よけるともう一度会うことを教える */
function teachBye(m) {
  const p = s.people[0];
  if (s.now.length) {
    $('line').textContent = '言えました。汗のしるしの所へ行くと、この人にまた会って気まずい。どうはなれる？';
    if (fails) FirstHand.show({ at: () => $('stay'), text: 'とまってみる', side: 'up' });
  } else if (s.met.length && p.does === 'aside') $('line').textContent = 'とまると、赤い三角のほうへよけてくれた。もう会わずに帰れる。';
  else if (m !== 'u') $('line').textContent = here().tip;
}
function bumpNose() {
  nose += 1;
  FirstHand.hide();
  sfx.bump();
  words = [{ me: true, text: 'あっ、すみません' }];
  t0 = performance.now() - MOVE;
  was = s;
  $('line').textContent = '鏡でした。';
  $('panel').dataset.end = 'ok';
  $('pad').hidden = true;
  $('after').hidden = false;
  $('model').hidden = true;
  $('on').textContent = '廊下をえらぶ';
  $('on').onclick = () => halls();
  $('other').textContent = 'はじめの画面へ';
  $('other').onclick = title;
  $('live').textContent = 'あっ、すみません。鏡でした。';
  s = { ...s, end: 'glass' };
  save.washed = true;
  keep();
  layout();
  post(`あっ、すみません\n廊下を${STAGES.length}本歩いて、トイレにまにあいました。\n帰りに、もう1人にあやまりました。`);
}

const WHY = {
  sumaho: 'どん。前を見ていない人でした。',
  daisha: 'どん。台車はよけてくれません。',
  douzo: 'どん。ゆずる前にぶつかりました。',
  mane: 'ごつん。まねする子も同じだけ動きました。',
  hanashi: '「そういえばさあ」…42分たちました。',
};
function whyBump() {
  const p = s.people[s.by];
  const q = was.people[s.by];
  if (WHY[p.kind]) return WHY[p.kind];
  if (q.x !== p.x) return `どん。${q.x < p.x ? '左' : '右'}からよけてきた人と、ぶつかりました。`;
  return p.up ? 'どん。同じほうへ歩いている人と、ぶつかりました。' : 'どん。むこうから来た人と、ぶつかりました。';
}
/** 失敗したとき、まだまにあった最後の所 */
function lastGood() {
  for (let i = past.length - 1; i > 0; i -= 1) if (bye ? A.alive(past[i]) : good(past[i]).length) return i;
  return 0;
}
function finish() {
  $('marks').hidden = true;
  const ok = s.end === 'ok';
  const st = here();
  queue = [];
  const steps = past.length;
  $('panel').dataset.end = ok ? 'ok' : 'no';
  $('pad').hidden = true;
  $('after').hidden = false;
  quiet($('after'), ok ? 1300 : 700, () => s?.end && $('on').focus({ preventScroll: true }));
  if (ok) $('left').dataset.low = '';
  if (ok && extra) {
    sfx.door();
    arrived(steps);
  } else if (ok && bye) {
    sfx.door();
    const awk = A.awkward(s);
    const clean = !awk && !s.eased;
    if (!demo) {
      const b = save.bye[st.id];
      if (clean) save.bye[st.id] = b ? Math.min(b, steps) : steps;
      save.aw[st.id] = { n: awk, f: s.eased, k: [...new Set(Object.keys(s.awk).filter((i) => s.awk[i]).sort((a, b) => s.awk[b] - s.awk[a]).map((i) => kindOf(s.people[i])))], l: [...new Set(s.lost.map((i) => kindOf(s.people[i])))] };
      keep();
    }
    const list = road;
    const last = n === list.length - 1;
    const over = steps - st.best;
    // 言えなかった人がいるのに、言えたときの話をしない
    const next = !last && !demo ? tailTo(list, n + 1).slice(0, A.TAIL).map((p) => WHO[p.kind]) : [];
    const lost = s.lost.length ? `${s.lost.map((i) => NAMES[s.people[i].kind]).join('と')}には、言えないままです。${next.length ? '' : '家で、ずっと気になります。'}` : '';
    // あいさつの言葉のとちゅうで、行が変わらないように
    const [head, tail] = st.after.split('{w}');
    if (lost || tail === undefined) $('line').textContent = lost || head;
    else {
      const all = document.createElement('span');
      all.append(head, Object.assign(document.createElement('b'), { textContent: WORD }), tail);
      $('line').replaceChildren(all);
    }
    if (next.length) $('line').append(Object.assign(document.createElement('span'), { className: 'tail', textContent: `${next.join('と')}は、つぎの廊下にもいます。` }));
    $('on').textContent = !last ? `つぎへ（${list[n + 1].name}）` : list === BYE ? '電車に乗る' : '廊下をえらぶ';
    $('on').onclick = () => (!last ? open(n + 1, { home: true, list }) : list === BYE ? train() : halls());
    $('other').textContent = demo ? '自分でやる' : awk ? `気まずさ0をめざす（いま${awk}）` : s.eased ? `ごまかさずに帰る（ごまかし${s.eased}回）` : over > 0 ? `もう一度（${steps}歩。あと${over}歩へらせる）` : `もう一度（${steps}歩。いちばん短い道）`;
    $('other').onclick = () => redo();
    // 気まずくないときも場所はあけておく（ある時だけ出すと、上の「つぎへ」がずれて、2人が「やり直し」を押した）
    $('model').hidden = false;
    $('model').textContent = 'もどって、3歩だけ見る';
    $('model').style.visibility = awk ? '' : 'hidden';
  } else if (ok) {
    sfx.door();
    if (n === STAGES.length - 1) sfx.flush();
    if (!demo) {
      const b = save.best[st.id];
      save.best[st.id] = b ? Math.min(b, steps) : steps;
      keep();
    }
    const over = steps - shortest[n];
    $('line').textContent = st.after;
    $('on').textContent = n === STAGES.length - 1 ? '手をあらって帰る' : `つぎの廊下（${STAGES[n + 1].name}）`;
    $('on').onclick = () => (n === STAGES.length - 1 ? open(n, { glass: true }) : open(n + 1));
    $('other').textContent = demo ? '自分でやる' : over > 0 ? `もう一度（${steps}歩。あと${over}歩へらせる）` : `もう一度（${steps}歩。いちばん短い道）`;
    $('other').onclick = () => open(n);
    $('model').hidden = true;
  } else {
    fails += 1;
    if (s.end === 'late') sfx.late();
    else sfx.bump();
    const g = lastGood();
    const why = s.end === 'late' ? `……まにあいませんでした。` : whyBump();
    $('line').textContent = `${why}${g && !bye ? `${g}歩めまでは、まにあう道でした。` : ''}`;
    $('on').textContent = !g ? 'もう一度' : bye ? `${past.length - g}歩まえへもどる` : `${g}歩めへもどる`;
    $('on').onclick = () => (g ? back(g) : redo());
    $('other').textContent = 'はじめから';
    $('other').onclick = redo;
    $('other').hidden = !g;
    // 出る前から場所をあけておく（あとから出ると、ほかのボタンが動いて、押すつもりのないお手本が始まった）
    $('model').hidden = false;
    $('model').textContent = bye ? '3歩だけ見る' : 'お手本を見る';
    $('model').style.visibility = !bye && fails < 3 ? 'hidden' : '';
  }
  if (ok) $('other').hidden = false;
  $('live').textContent = `${ok ? '着きました。' : ''}${$('line').textContent}`;
  layout();
  if (demo) return;
  if (bye) {
    const head = `あいさつして帰る（${road === HOME ? '駅から家まで ' : ''}${n + 1}つめ・${st.name}）`;
    if (tale) return post(`「${WORD}」と言って別れた人に、すぐまた会いました。\n${tale.did}\n${tale.text}`, tale.pic);
    return post(`${head}\n${!ok ? $('line').textContent : A.awkward(s) ? `気まずさ${A.awkward(s)}で帰りました。` : `${steps}歩で、だれとも気まずくならずに帰れました。`}`);
  }
  post(extra ? `あっ、すみません（${extra.friend ? '友だちの廊下' : '自分の廊下'}）\n${ok ? `${steps}歩でドアに着きました。` : `${$('line').textContent.split('。')[0]}。`}` : ok ? `あっ、すみません（${n + 1}本目・${st.name}）\n${steps}歩でドアに着きました。\n中は: ${st.after}` : `あっ、すみません（${n + 1}本目・${st.name}）\n${$('line').textContent.split('。')[0]}。`);
}
/** 電車の中。この帰り道で会った全員がいる。さいごに1回だけ、ふりを選ぶ */
function train() {
  s = was = { ...A.begin(TRAIN), me: { x: 1, y: 2 }, met: TRAIN.people.map((_, i) => i), end: 'train' };
  past = [];
  t0 = performance.now() - MOVE;
  words = [];
  tale = null;
  $('place').textContent = TRAIN.name;
  $('left').hidden = true;
  $('line').textContent = '電車の中。';
  $('panel').dataset.end = 'ok';
  $('after').inert = true;
  layout();
  setTimeout(() => {
    if (s.end !== 'train') return;
    const sum = BYE.reduce((a, b) => a + (save.aw[b.id]?.n ?? 0), 0);
    $('line').textContent = `${sum ? `ここまでの気まずさ、${sum}。` : 'だれとも気まずくならずに来ました。'}全員、乗っていました。`;
    $('live').textContent = $('line').textContent;
    words = [{ id: 0, text: 'あ……' }, { id: 7, text: 'あ……' }, { id: 3, text: 'あ' }];
    sfx.ah();
    $('after').hidden = true;
    asking = 0;
    choices();
  }, still ? 300 : 1500);
}
function trainEnd() {
  sfx.ah();
  words = [];
  $('line').textContent = tale.text;
  $('after').hidden = false;
  $('model').hidden = true;
  $('other').hidden = false;
  $('on').textContent = '駅から家まで歩く';
  $('on').onclick = () => open(0, { home: true, list: HOME });
  $('other').textContent = '廊下をえらぶ';
  $('other').onclick = halls;
  quiet($('after'), 900, () => $('on').focus({ preventScroll: true }));
  layout();
  post(`全員に「${WORD}」と言って会社を出たら、全員、同じ電車に乗っていました。\n${tale.did}\n${tale.text}`, tale.pic);
}
function post(text, drawn = null) {
  let image = drawn;
  try {
    image ??= photo();
  } catch {
    /* 絵なしで送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text.split('\n').slice(0, 4).join('\n').slice(0, 200), ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* 送れなくても遊べる */
  }
}
/** 送る絵: いま立っている廊下の、上のほう */
function photo() {
  const p = document.createElement('canvas');
  p.width = 1280;
  p.height = 800;
  const d = p.getContext('2d');
  const z = size(s);
  const k = Math.min(3, 800 / (4.6 * CH));
  const [, my] = at(s, s.me.x, s.me.y);
  const top = Math.max(0, Math.min(z.h - 800 / k, my - 800 / k + 60));
  d.setTransform(k, 0, 0, k, (1280 - z.w * k) / 2, -top * k);
  paint(d, s, s, 1, { side: 400, look: mirror ? 'mizu' : lookOf(), exit: bye, say: s.end === 'glass' || s.met ? words : s.end === 'ok' ? [] : [{ me: true, text: s.end === 'late' ? '……' : 'あっ、すみません' }], mirror });
  return p.toDataURL('image/jpeg', 0.86);
}
function back(i) {
  s = past[i];
  past.length = i;
  was = s;
  words = [];
  asking = -1;
  pause = 0;
  risk = -1;
  $('marks').hidden = !bye;
  $('furi').hidden = true;
  queue = [];
  t0 = -9999;
  $('panel').dataset.end = '';
  $('pad').hidden = false;
  $('after').hidden = true;
  $('line').textContent = bye ? here().tip : '';
  look();
  layout();
  cv.focus({ preventScroll: true });
  $('live').textContent = `もどりました。${left()}${tell()}`;
}

/* ---- だれかのつくった廊下 ---- */
/** いまの廊下を、はじめから */
function redo(show = false) {
  open(n, { glass: mirror, made: extra, show, home: bye, list: road });
}
function arrived(steps) {
  const least = extra.stage.steps - 2;
  $('line').textContent = demo ? 'お手本でした。' : steps > least ? `${steps}歩。まにあいました。いちばん短い道は${least}歩です。` : `${steps}歩。いちばん短い道です。`;
  const { own, friend } = extra;
  $('on').textContent = friend ? '仕返しの廊下をつくる' : '廊下へもどる';
  $('on').onclick = () => (friend ? jama.halls() : own());
  $('other').textContent = demo ? '自分でやる' : 'もう一度';
  $('other').onclick = () => redo();
  $('model').hidden = true;
}
let came = (() => {
  const mine = unpack(location.hash);
  if (mine) return mine;
  try {
    return parent.location.hash.startsWith(LINK) ? unpack(parent.location.hash) : null;
  } catch {
    return null; // サイトの外
  }
})();
/** スマホのページでは「遊ぶ」を押すまでゲームが見えないので、ページのボタンの下で言う */
try {
  const note = came && parent !== window && parent.document.querySelector('#play-cover .play-cover-note');
  if (note) note.textContent = '友だちのつくった廊下を歩く';
} catch {
  /* サイトの外 */
}

/* ---- はじめの画面と、紙 ---- */
const next = () => {
  const i = STAGES.findIndex((_, k) => !done(k));
  return i < 0 ? 0 : i;
};
function title() {
  FirstHand.hide();
  demo = null;
  $('sheet').hidden = true;
  app.dataset.screen = 'title';
  const all = reached() === STAGES.length;
  $('goNote').textContent = reached() ? (all ? `${STAGES.length}本ぜんぶ歩いた` : `${next() + 1}本目・${STAGES[next()].name}から`) : '';
  jama.stop();
  const count = (name, list) => (byeDone(list) && byeDone(list) < list.length ? `${name} ${byeDone(list)}/${list.length}` : name);
  $('goBye').textContent = count('あいさつして帰る', BYE);
  $('goHome').textContent = count('駅から家まで', HOME);
  $('goHome').hidden = !homeOpen();
  $('goJama').hidden = !reached() && !jama.total();
  if (came) {
    $('go').querySelector('b').textContent = '友だちの廊下を歩く';
    $('goNote').textContent = '';
  } else $('go').querySelector('b').textContent = 'トイレをさがす';
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('sound').setAttribute('aria-pressed', String(sound.on));
}
function sheet(html) {
  $('card').innerHTML = `${html}<button class="btn main" id="shut">とじる</button>`;
  $('sheet').hidden = false;
  $('card').scrollTop = 0;
  $('shut').onclick = () => ($('sheet').hidden = true);
  $('shut').focus({ preventScroll: true });
}
function halls() {
  const block = (title, list, key) => `<h3>${title}</h3><div class="halls">${list.map((b, i) => `<button data-${key}="${i}" class="${went(b) ? 'done' : ''}" ${byeOpen(i, list) ? '' : 'disabled'}>${i + 1}　${byeOpen(i, list) ? b.name : '？'}<small>${save.bye[b.id] ? `${save.bye[b.id]}歩${save.bye[b.id] === b.best ? '（最短）' : ''}` : went(b) ? (save.aw[b.id].n ? `気まずさ${save.aw[b.id].n}` : 'ごまかした') : byeOpen(i, list) ? 'まだ' : ''}</small></button>`).join('')}</div>`;
  const homes = block('あいさつして帰る', BYE, 'b') + (homeOpen() ? block('駅から家まで', HOME, 'h') : '');
  const toilets = `<h3>トイレをさがす</h3><div class="halls">${STAGES.map((st, i) => `<button data-i="${i}" class="${done(i) ? 'done' : ''}" ${isOpen(i) ? '' : 'disabled'}>${i + 1}　${isOpen(i) ? st.name : '？'}<small>${done(i) ? `${save.best[st.id]}歩${save.best[st.id] === shortest[i] ? '（最短）' : ''}` : isOpen(i) ? 'まだ' : ''}</small></button>`).join('')}</div>`;
  sheet(`<h2 id="cardTitle">廊下をえらぶ</h2>${bye ? homes + toilets : toilets + homes}`);
  for (const b of $('card').querySelectorAll('[data-i]')) b.onclick = () => open(Number(b.dataset.i));
  for (const b of $('card').querySelectorAll('[data-b]')) b.onclick = () => open(Number(b.dataset.b), { home: true });
  for (const b of $('card').querySelectorAll('[data-h]')) b.onclick = () => open(Number(b.dataset.h), { home: true, list: HOME });
}
const toggle = () => {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  hush();
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
};
const jama = maker({ still, save, keep, sheet, title, walk: (stage, more) => open(n, { made: { stage, ...more } }), post });
$('goJama').onclick = () => jama.start();
$('go').onclick = () => {
  if (!came) return open(next());
  const { hall, put } = came;
  const best = wayOf(hall, put).length;
  came = null;
  try {
    parent.history.replaceState(parent.history.state, '', parent.location.pathname);
  } catch {
    /* サイトの外 */
  }
  open(n, { made: { stage: stageOf(hall, put, best + 2), friend: true } });
};
$('goBye').onclick = () => {
  const i = BYE.findIndex((b) => !went(b));
  open(Math.max(0, i), { home: true });
};
$('goHome').onclick = () => {
  const i = HOME.findIndex((b) => !went(b));
  open(Math.max(0, i), { home: true, list: HOME });
};
$('goList').onclick = halls;
$('goHelp').onclick = () => sheet(HELP);
$('titleSound').onclick = $('sound').onclick = toggle;
$('home').onclick = title;
$('undo').onclick = () => past.length && back(past.length - 1);
$('again').onclick = () => ($('again').dataset.hint ? hint() : redo());
$('model').onclick = () => (bye ? hint() : redo(true));
for (const b of document.querySelectorAll('.way')) b.onclick = () => act(b.dataset.m);
$('sheet').addEventListener('click', (e) => e.target === $('sheet') && ($('sheet').hidden = true));

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!s || s.end) return;
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left - view.x) / view.k;
  const y = (e.clientY - r.top - view.y) / view.k;
  const [mx, my] = at(s, s.me.x, s.me.y);
  const dx = Math.round((x - mx) / CW);
  const dy = Math.round((my - 20 - y) / CH);
  if (dy >= 1 && Math.abs(dx) <= dy) act('u');
  else if (dx) act(dx < 0 ? 'l' : 'r');
  else if (dy === 0) act('s');
});
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!$('sheet').hidden) {
    if (e.key === 'Escape') $('sheet').hidden = true;
    return;
  }
  if (app.dataset.screen === 'make') return jama.key(e);
  if (app.dataset.screen !== 'play') return;
  if (asking >= 0 && FURI['123'.indexOf(e.key)] && e.key) return pretend(FURI['123'.indexOf(e.key)]);
  const m = { ArrowUp: 'u', ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 's', ' ': 's', w: 'u', a: 'l', d: 'r', s: 's' }[e.key];
  if (m) {
    if (e.key === ' ' && e.target.closest?.('button')) return;
    e.preventDefault();
    act(m);
  } else if (e.key === 'z' && past.length) back(past.length - 1);
  else if (e.key === 'r') redo();
  else if (e.key === 'm') toggle();
  else if (e.key === 'Escape') title();
});
addEventListener('resize', () => (layout(), jama.layout()));
document.addEventListener('visibilitychange', hush);
title();
requestAnimationFrame(frame);
