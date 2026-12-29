import { BLANK, ROOM, flat, fold, good, isTrue, mirror, pack, paper, read, see, turn, unfold, unpack, walk } from './logic.js';
import { HUH, STAGES as FIRST, start } from './stages.js';
import { MORE } from './toshi.js';
import { face, nameOf } from './people.js';
import { lay, print, sheetOf, show } from './sheet.js';
import { hush, sfx, sound } from './sound.js';
import { URA, mostBack, packUra, split, unpackUra, uraOf } from './ura.js';
import { table } from './ura-play.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'otta-dake';
const app = $('app');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- 記録 ---- */
const load = (k) => {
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
// 紙は通し番号。はじめの16枚と年の暮れの7枚は、別の名前で覚える（番号で覚えるので、混ぜない）
const STAGES = [...FIRST, ...MORE];
const TOSHI = FIRST.length;
const PACKS = [
  { key: `${SLUG}:kiroku`, from: 0, to: TOSHI },
  { key: `${SLUG}:kiroku-toshi`, from: TOSHI, to: STAGES.length },
];
const packOf = (i) => PACKS[i < TOSHI ? 0 : 1];
const save = (() => {
  const [a, b] = PACKS.map((p) => load(p.key));
  const d = {
    done: STAGES.map((_, i) => (i < TOSHI ? a?.done?.[i] : b?.done?.[i - TOSHI])),
    found: STAGES.map((_, i) => (i < TOSHI ? a?.found?.[i] : b?.found?.[i - TOSHI])),
  };
  return {
    done: d.done.map((v) => v === 1),
    // たのまれたのとはちがうけれど、読めてしまった読みかた
    found: STAGES.map((s, i) => (Array.isArray(d.found[i]) ? d.found[i].filter((t) => Object.hasOwn(s.also, t)) : [])),
  };
})();
/* ---- 裏紙の12枚（ura.js・ura-play.js）。画面の置き場所は同じで、紙だけがちがう ---- */
const URA_KEY = `${SLUG}:kiroku-ura`;
const uraSave = (() => {
  const d = load(URA_KEY);
  return {
    done: URA.map((_, i) => d?.done?.[i] === 1),
    found: URA.map((u, i) => (Array.isArray(d?.found?.[i]) ? d.found[i].filter((t) => Object.hasOwn(u.also, t)) : [])),
  };
})();
const uraOn = () => app.dataset.mode === 'ura';
const uraNext = () => Math.max(0, uraSave.done.indexOf(false));
sound.on = load(`${SLUG}:muted`) !== true;
const cleared = (p = { from: 0, to: STAGES.length }) => save.done.slice(p.from, p.to).filter(Boolean).length;
const isAll = (p) => cleared(p) === p.to - p.from;
let last = 0; // さいごに開いた紙
/** つづき。年の暮れの紙を先に選んだ人には、そちらのつづき */
function nextUp() {
  const p = isAll(PACKS[0]) || (last >= TOSHI && !isAll(PACKS[1])) ? PACKS[1] : PACKS[0];
  const i = save.done.indexOf(false, p.from);
  return i < 0 || i >= p.to ? 0 : i;
}
// 1枚はとばせる。年の暮れの紙は、はじめの紙を1枚折ると選べる
const isFree = (i) => {
  const { from } = packOf(i);
  if (save.done[i]) return true;
  if (from && !cleared(PACKS[0])) return false;
  return i < from + 2 || save.done[i - 1] || save.done[i - 2];
};
const odd = () => [...save.found, ...uraSave.found].reduce((n, f) => n + f.length, 0);
const folded = () => cleared() + uraSave.done.filter(Boolean).length;
function keep() {
  for (const p of PACKS) if (cleared(p) || save.found.slice(p.from, p.to).some((f) => f.length)) write(p.key, { done: save.done.slice(p.from, p.to).map(Number), found: save.found.slice(p.from, p.to) });
  if (uraSave.done.some(Boolean) || uraSave.found.some((f) => f.length)) write(URA_KEY, { done: uraSave.done.map(Number), found: uraSave.found });
  if (folded()) write(`arcade:record:${SLUG}`, { label: `${folded()}枚折った・別の読みかた${odd()}こ`, updatedAt: Date.now() });
}

/* ---- いまの紙 ---- */
let no = 0; // -1 とどいた紙、-2 自分で作る紙
let stage = null;
let leg = 0; // then のある紙の、2度め
let sheet = null;
let s = null;
let how = []; // 折ったときの引きかた { axis, n, d }。ひらくときに、逆にたどる
let tries = 0;
let won = false;
let huh = 0;
let hinting = false;

const cv = $('paper');
const pen = cv.getContext('2d');
let W = 0;
let H = 0;
let off = null; // 紙の左上（まん中へ寄っていくとちゅう）
let drag = null;
let move = null; // 動いているあいだの { axis, n, d }
let anim = 0;
let cur = null; // キーボードの場所 { x, y, held, axis, d }

/** いま、たのまれていること。2度めなら then のほう */
const now = () => (leg ? { ...stage, opens: false, ...stage.then } : stage);
function begin(i, st = STAGES[i]) {
  stop();
  ura.stop();
  app.dataset.mode = 'ori';
  no = i;
  leg = 0;
  if (i >= 0) last = i;
  stage = st;
  sheet = sheetOf(stage);
  s = start(stage);
  how = stage.opens ? [{ axis: 'y', n: 1 + stage.way[0][2] + 1, d: 0 }] : [];
  tries = 0;
  won = false;
  hinting = false;
  cur = null;
  move = drag = null;
  app.dataset.screen = 'play';
  $('over').hidden = true;
  $('count').textContent = i >= TOSHI ? `年の暮れ ${i - TOSHI + 1} / ${MORE.length}` : i >= 0 ? `${i + 1} / ${TOSHI}` : i === -1 ? 'とどいた紙' : '自分の紙';
  asks();
  size();
  foot();
  guide();
}
function asks() {
  mood('calm');
  react('');
  $('ask').replaceChildren(...now().ask.map(row));
  $('live').textContent = `${nameOf(now().who)}「${now().ask.join('')}」紙の字: ${spoken()}`;
}
/** 同じ紙で、もう1度。紙は折れたまま */
function second() {
  leg = 1;
  won = false;
  asks();
  foot();
  (stage.then.who ? sfx.grab : sfx.open)();
  $('open').focus({ preventScroll: true });
}
function row(t) {
  const e = document.createElement('span');
  e.textContent = t;
  return e;
}
const spoken = () => (stage.steps ? '地図' : stage.rest ? '予定表' : read(stage.cells, s).replaceAll('/', '、'));
function mood(m) {
  $('face').innerHTML = face(now().who, m);
  $('face').classList.remove('hop');
  if (m !== 'calm') {
    void $('face').offsetWidth;
    $('face').classList.add('hop');
  }
}
function react(text) {
  $('re').hidden = !text;
  $('re').replaceChildren(...(Array.isArray(text) ? text.map(row) : [text]));
}
function foot() {
  const left = stage.folds - s.log.length;
  const half = won && !leg && !!stage.then;
  const { opens } = now();
  const total = no >= 0 ? Object.keys(stage.also).length : 0;
  const got = no >= 0 ? save.found[no].length : 0;
  $('left').textContent = won
    ? half ? '' : no === TOSHI - 1 ? `つぎは、年の暮れの紙が${MORE.length}枚` : total ? `別の読みかた ${got} / ${total}` : ''
    : no === -2 ? (s.log.length ? `${s.log.length}回折った` : '好きに折ってください')
    : opens ? (stage.then ? '折られて、とどいた紙' : 'もう折れない紙') : left ? `あと${left}回 折れる` : 'もう折れない。ひらいてやりなおす';
  $('open').disabled = !s.log.length;
  $('open').hidden = won && no !== -2;
  $('open').textContent = opens ? 'ひらく' : '1つひらく';
  $('open').classList.toggle('call', !won && (opens || s.log.length >= stage.folds) && no !== -2);
  $('hint').hidden = won;
  $('hint').textContent = no === -2 ? '字を直す' : 'ヒント';
  $('hint').disabled = !!opens;
  $('next').hidden = !(won || (no === -2 && s.log.length));
  $('next').textContent = no === -2 ? '送る' : no === -1 ? 'お返しの紙を作る' : half ? stage.then.go : no === TOSHI - 1 ? '年の暮れの紙へ' : no + 1 < STAGES.length ? '次の人' : '自分の紙を折る';
  // 勝ったあとは、同じ紙をもう1度
  $('again').hidden = !won || half || no === -2;
}
const again = Object.assign(document.createElement('button'), { className: 'btn', id: 'again', textContent: 'もう1度', hidden: true });
$('next').before(again);
again.onclick = () => (uraOn() ? ura.again() : begin(no, stage));
const ura = table({ $, FirstHand, calm, done: uraSave.done, found: uraSave.found, keep, make: (st) => makeUra(st), send: (st) => sendUra(st) });

/* ---- 紙をかく ---- */
function size() {
  const r = $('desk').getBoundingClientRect();
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  [W, H] = [r.width, r.height];
  if (!W || !H || !sheet) return;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  sheet.view = dpr;
  const k = Math.min((W - 26) / sheet.w, (H - 26) / sheet.h, 74);
  sheet.pic = null;
  print(sheet, Math.max(8, Math.floor(k * dpr)));
  off = home();
  draw();
}
const spots = (axis) => lay(axis === 'x' ? sheet.X : sheet.Y, s);
/** 紙がまん中にあるときの左上（画面のキャンバスの px） */
const home = () => ({ x: (cv.width - spots('x').total * sheet.k) / 2, y: (cv.height - spots('y').total * sheet.k) / 2 });
function draw() {
  if (!sheet?.pic) return;
  pen.clearRect(0, 0, cv.width, cv.height);
  const grip = move ? { axis: move.axis, n: move.n } : null;
  // つまんだだけのときは、その行と列に色をつけて、どちらへ引けるかを見せる
  const reach = drag && !drag.axis && !full() ? { x: drag.ux, y: drag.uy, side: many('x'), up: many('y') } : null;
  show(pen, sheet, s, { ox: off.x, oy: off.y, pull: move, grip: won || move?.auto ? null : grip, reach });
  tell();
  if (cur && document.activeElement === cv && !won) cursor();
}
const many = (a) => spots(a).filter((q) => q.u.axis).length > 1;
/** 引いているあいだ、いま放すとどうなるかを、紙の下に */
let telling = false;
function tell() {
  const on = !!move && !move.auto && !busy && !!move.k && !won;
  if (on) $('left').textContent = `放すと、${move.k}${move.list[0].u.axis === 'rows' ? '行' : stage.cells.length > 1 ? '列' : '字'}かくれる`;
  else if (telling && !busy) foot();
  telling = on;
}
function cursor() {
  const [x, y] = [spots('x').find((q) => q.n === cur.x), spots('y').find((q) => q.n === cur.y)];
  if (!x || !y) return;
  const k = sheet.k;
  const [dx, dy] = [move?.axis === 'x' ? move.d : 0, move?.axis === 'y' ? move.d : 0];
  for (const [w, c] of [[k * 0.16, '#ffffff'], [k * 0.08, '#14181a']]) {
    pen.strokeStyle = c;
    pen.lineWidth = w;
    pen.strokeRect(off.x + (x.dst + dx) * k, off.y + (y.dst + dy) * k, x.size * k, y.size * k);
  }
}
function stop() {
  cancelAnimationFrame(anim);
  anim = 0;
}
function run(ms, step, end) {
  stop();
  if (calm) ms = 1;
  const t0 = performance.now();
  const f = (t) => {
    const u = Math.min(1, Math.max(0, (t - t0) / ms));
    step(u * u * (3 - 2 * u));
    draw();
    if (u < 1) anim = requestAnimationFrame(f);
    else {
      anim = 0;
      end?.();
    }
  };
  anim = requestAnimationFrame(f);
}
function settle(end) {
  const [a, b] = [off, home()];
  run(240, (u) => (off = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }), end);
}

/* ---- つまんで、引く ---- */
/** n 番の目盛りを dir（-1 は左や上へ）に引いたとき、下にかくれていく目盛り。近い順 */
function under(axis, n, dir) {
  const all = spots(axis);
  const words = all.filter((q) => q.u.axis);
  const list = words.filter((q) => (dir < 0 ? q.n < n : q.n > n));
  if (dir < 0) list.reverse();
  if (list.length === words.length) list.pop(); // 1列は残す
  return list;
}
const sum = (list, k) => list.slice(0, k).reduce((a, q) => a + q.size, 0);
/** d だけ引いたら、何列かくれるか */
function count(list, d) {
  let k = 0;
  while (k < list.length && Math.abs(d) > sum(list, k) + list[k].size / 2) k += 1;
  return k;
}
function pull(axis, n, d) {
  const dir = d < 0 ? -1 : 1;
  const list = under(axis, n, dir);
  const most = sum(list, list.length);
  const far = Math.abs(d) > most ? most + Math.min(0.35, (Math.abs(d) - most) * 0.15) : Math.abs(d);
  const k = count(list, d);
  if (move && k !== move.k && k) sfx.tick(k);
  move = { axis, n, d: dir * far, k, list };
}
function drop() {
  const m = move;
  if (!m) return;
  const k = Math.min(m.k, m.list.length);
  const goal = Math.sign(m.d) * sum(m.list, k);
  const from = m.d;
  busy = true;
  run(110, (u) => (move = { ...m, d: from + (goal - from) * u }), () => {
    busy = false;
    move = null;
    if (!k) return draw();
    const hid = m.list.slice(0, k).map((q) => q.u.i);
    const axis = m.list[0].u.axis;
    const next = fold(s, axis, Math.min(...hid), Math.max(...hid));
    if (!next) return draw();
    // 紙は、引かれなかったほうが動いていない
    const old = off;
    s = next;
    off = home();
    if (m.d < 0) off = m.axis === 'x' ? { x: old.x, y: old.y } : { x: old.x, y: old.y };
    else off = m.axis === 'x' ? { x: old.x + goal * sheet.k, y: old.y } : { x: old.x, y: old.y + goal * sheet.k };
    how.push({ axis: m.axis, n: m.n, d: goal });
    if (cur) fix();
    sfx.crease();
    settle();
    judge();
  });
}
let busy = false;
const full = () => no !== -2 && (!!now().opens || s.log.length >= stage.folds);
function refuse() {
  sfx.stuck();
  react(now().opens ? (stage.then ? '折るんじゃなくて、あけるんです。' : 'もう、折ってあります。') : 'もう折れない。1つひらいてください。');
  $('live').textContent = $('re').textContent;
  $('open').classList.remove('shake');
  if (calm) return;
  const o = off;
  run(240, (u) => (off = { x: o.x + Math.sin(u * 19) * (1 - u) * sheet.k * 0.12, y: o.y }), () => (off = home(), draw()));
}
function open() {
  if (!s.log.length || busy || drag || (won && no !== -2)) return;
  FirstHand.hide();
  const h = how.pop();
  const before = s;
  s = unfold(s);
  const list = spots(h.axis);
  // もどすときの引きかた。はじめから折ってあった紙は、かくれていた長さから
  const gone = before.log.at(-1);
  const back = list.filter((q) => q.u.axis === gone.axis && before[gone.axis][q.u.i] === before.log.length);
  const len = back.reduce((a, q) => a + q.size, 0);
  const dir = h.d > 0 ? 1 : -1;
  const old = off;
  const a = dir < 0 ? old : { x: old.x - (h.axis === 'x' ? len * sheet.k : 0), y: old.y - (h.axis === 'y' ? len * sheet.k : 0) };
  const b = home();
  sfx.open();
  busy = true;
  run(stage.opens ? 1500 : 260, (u) => {
    move = { axis: h.axis, n: h.n, d: dir * len * (1 - u), auto: true };
    off = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  }, () => {
    busy = false;
    move = null;
    off = home();
    if (cur) fix();
    draw();
    if (now().opens && good(now(), s)) return win();
  });
  mood('calm');
  react('');
  foot();
  $('live').textContent = `ひらいた。${spoken()}`;
}

/* ---- お客さんが読む ---- */
function judge() {
  tries += 1;
  hinting = false;
  FirstHand.hide();
  const t = read(stage.cells, s);
  if (no === -2) {
    mood('glad');
    react(t.length > 24 ? 'ふむふむ。' : `『${t.replaceAll('/', '、')}』になりました。`);
    foot();
    return;
  }
  if (good(now(), s)) return stage.then && !leg ? half() : win();
  mood('huh');
  let tag = '';
  let line;
  if (stage.sums) {
    const n = see(stage.cells, s).filter((r) => isTrue(r.join('').replaceAll('　', ''))).length;
    line = n ? `${n}つ合った。3つとも合わせたいんです。` : '1つも合ってません。';
  } else if (stage.rest) {
    const all = see(stage.cells, s).flat();
    const work = all.filter((c) => c !== '休').length;
    line = work ? `まだ『仕事』が${work}つ見えます。` : `ぜんぶ休み。でも、${all.length}日だけ。`;
  } else if (stage.steps) {
    const n = walk(see(stage.cells, s));
    const has = (c) => see(stage.cells, s).flat().includes(c);
    line = !has('家') ? 'うちが、なくなりました。' : !has('店') ? '店が、なくなりました。' : !has('婆') ? 'ばあちゃんの家が、なくなりました。' : n < 99 ? `${n}歩になった。もっと近く。` : full() ? '道が、切れました。' : 'いまは、道が切れてます。あと1回で、つながりますか。';
  } else if (stage.swap && Object.hasOwn(stage.swap, t)) {
    line = stage.swap[t];
  } else if (Object.hasOwn(stage.also, t)) {
    line = stage.also[t];
    if (!save.found[no].includes(t)) {
      save.found[no].push(t);
      keep();
      sfx.found();
      tag = `別の読みかたを見つけた ${save.found[no].length} / ${Object.keys(stage.also).length}`;
    }
  } else if (odds(t)) {
    line = odds(t);
  } else {
    line = t.length > 18 ? 'うーん。声に出して読めません。' : HUH[huh % HUH.length].replace('{t}', t.replaceAll('/', '、'));
    huh += 1;
  }
  react(line);
  foot();
  if (tag) $('left').textContent = tag;
  $('live').textContent = `${spoken()}。${line}`;
}
/** 左右や縦横で同じにする紙: どこがちがうかを、読んで聞かせる */
function odds(t) {
  if (stage.mirror) {
    const line = t.split('/').find((l) => mirror(l) !== l);
    return line && `左から『${line}』、右からは『${mirror(line)}』。`;
  }
  if (!stage.square) return '';
  const grid = see(stage.cells, s);
  if (grid.length < 2 || grid[0].length < 2) return '';
  if (grid.length !== grid[0].length) return `横が${grid[0].length}文字、縦が${grid.length}文字。同じ数にしたい。`;
  const down = turn(grid).map((l) => l.join('').replaceAll(BLANK, ''));
  const i = grid.findIndex((l, n) => l.join('') !== down[n]);
  return i < 0 ? '' : `横は『${grid[i].join('')}』、縦は『${down[i]}』。`;
}
/** then のある紙の、1度めができた。進むのはボタンで */
function half() {
  won = true;
  mood('glad');
  const said = stage.ok[read(stage.cells, s)];
  $('ask').replaceChildren();
  react(said);
  sfx.win();
  cur = null;
  foot();
  waitNext();
  $('live').textContent = `できました。${spoken()}。${nameOf(stage.who)}「${said.join('')}」`;
}
/** 折った指がそのままボタンに当たらないよう、少し待つ */
function waitNext() {
  $('next').disabled = true;
  const from = stage;
  setTimeout(() => {
    if (from !== stage) return;
    $('next').disabled = false;
    if (document.activeElement === cv || document.activeElement === document.body) $('next').focus({ preventScroll: true });
  }, 500);
}
function win() {
  won = true;
  const { opens, ok, who } = now();
  mood(stage.opens ? 'calm' : 'glad');
  const t = read(stage.cells, s);
  const said = ok[t] ?? Object.values(ok)[0];
  $('ask').replaceChildren();
  react(said);
  (opens ? sfx.last : sfx.win)();
  if (no >= 0) {
    save.done[no] = true;
    keep();
  }
  cur = null;
  foot();
  waitNext();
  $('live').textContent = `できました。${spoken()}。${nameOf(who)}「${said.join('')}」`;
  const own = no < 0;
  const text = own ? '折っただけです\nとどいた紙を、折って読みました' : `折っただけです\n${no < TOSHI ? `${no + 1}枚め` : `年の暮れの${no - TOSHI + 1}枚め`}「${nameOf(stage.who)}」の紙を${stage.then?.did ?? (stage.opens ? 'ひらいた' : `${s.log.length}回で折れた`)}${!stage.then && tries > stage.folds ? `（${tries}回ためした）` : ''}\n別の読みかたは、ぜんぶで${odd()}こ`;
  let image;
  try {
    if (!own) image = photo();
  } catch {
    /* 写真なしで送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
/** 折りあがった紙を、作業台の上で */
function photo() {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const p = c.getContext('2d');
  p.fillStyle = '#8fae9f';
  p.fillRect(0, 0, 1280, 800);
  const [w, h] = [spots('x').total, spots('y').total];
  const big = { ...sheet, pic: null, k: 0 };
  const k = Math.floor(Math.min(1080 / w, 620 / h, 210));
  print(big, k);
  p.translate(640, 400);
  p.rotate(-0.025);
  show(p, big, s, { ox: (-w * k) / 2, oy: (-h * k) / 2 });
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- 指とマウス ---- */
function unitAt(axis, px) {
  const all = spots(axis);
  const v = px / sheet.k;
  return (all.find((q) => v < q.dst + q.size) ?? all.at(-1)).n;
}
cv.addEventListener('pointerdown', (e) => {
  if (won || busy || drag || !sheet || !e.isPrimary) return;
  stop();
  off = home();
  const r = cv.getBoundingClientRect();
  const d = sheet.view;
  const [x, y] = [(e.clientX - r.left) * d - off.x, (e.clientY - r.top) * d - off.y];
  cur = null;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ux: unitAt('x', x), uy: unitAt('y', y), axis: null };
  cv.setPointerCapture(e.pointerId);
  cv.classList.add('held');
  sfx.grab();
  draw();
});
cv.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
  if (!drag.axis) {
    if (Math.hypot(dx, dy) < 7) return;
    if (full()) {
      lift(e);
      return refuse();
    }
    let axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    const words = (a) => spots(a).filter((q) => q.u.axis).length;
    if (words(axis) < 2 && words(axis === 'x' ? 'y' : 'x') > 1) axis = axis === 'x' ? 'y' : 'x';
    drag.axis = axis;
    FirstHand.hide();
  }
  const d = ((drag.axis === 'x' ? dx : dy) * sheet.view) / sheet.k;
  pull(drag.axis, drag.axis === 'x' ? drag.ux : drag.uy, d || -0.001);
  draw();
});
function lift(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  drag = null;
  cv.classList.remove('held');
  if (e?.type === 'pointercancel') {
    move = null;
    draw();
  } else if (move) drop();
  else draw();
}
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);

/* ---- キーボード ---- */
function fix() {
  for (const a of ['x', 'y']) {
    const all = spots(a);
    if (!all.some((q) => q.n === cur[a])) cur[a] = all[Math.min(all.length - 2, 1)].n;
  }
}
function keys(e) {
  const by = { ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1] }[e.key];
  if (won || busy) return;
  if (!cur) {
    cur = { x: 1, y: 1 };
    if (by) return draw();
  }
  if (e.key === ' ' || e.key === 'Enter') {
    if (cur.held) {
      const m = move;
      cur.held = false;
      if (m) drop();
      else draw();
      return;
    }
    if (full()) return refuse();
    cur.held = true;
    cur.axis = null;
    cur.k = 0;
    sfx.grab();
    move = { axis: 'x', n: cur.x, d: 0, k: 0, list: [] };
    $('live').textContent = 'つまんだ。矢印で引く。';
    return draw();
  }
  if (!by) return;
  const [axis, step] = by;
  if (!cur.held) {
    const all = spots(axis);
    const i = all.findIndex((q) => q.n === cur[axis]);
    cur[axis] = all[Math.max(0, Math.min(all.length - 1, i + step))].n;
    return draw();
  }
  if (cur.axis !== axis) [cur.axis, cur.k] = [axis, 0];
  cur.k += step;
  const list = under(axis, cur[axis], cur.k < 0 ? -1 : 1);
  cur.k = Math.max(-list.length, Math.min(list.length, cur.k));
  const d = Math.sign(cur.k) * sum(list, Math.abs(cur.k));
  move = { axis, n: cur[axis], d, k: Math.abs(cur.k), list };
  if (cur.k) sfx.tick(Math.abs(cur.k));
  draw();
}
cv.addEventListener('blur', () => {
  if (cur?.held) move = null;
  cur = null;
  if (sheet?.pic) draw();
});

/* ---- 手本の指 ---- */
/** 折る列（from〜to）を消すとき、つまむ所と着く所を、画面の点で */
function path(axis, from, to) {
  const scr = sheet.X.some((u) => u.axis === axis) ? 'x' : 'y';
  const all = spots(scr);
  const hid = all.filter((q) => q.u.axis === axis && q.u.i >= from && q.u.i <= to);
  if (!hid.length) return null;
  const [lo, hi] = [Math.min(...hid.map((q) => q.n)), Math.max(...hid.map((q) => q.n))];
  // 先のほうに字が残っていれば、それをつまむ。なければ、紙のはし
  const g = all.find((q) => q.n > hi);
  const len = hid.reduce((a, q) => a + q.size, 0);
  const other = spots(scr === 'x' ? 'y' : 'x').filter((q) => q.u.axis);
  const o = other[Math.floor((other.length - 1) / 2)];
  const r = cv.getBoundingClientRect();
  const pt = (v) => {
    const [a, b] = [(v * sheet.k) / sheet.view, ((o.dst + o.size / 2) * sheet.k) / sheet.view];
    return scr === 'x' ? { x: r.left + off.x / sheet.view + a, y: r.top + off.y / sheet.view + b } : { x: r.left + off.x / sheet.view + b, y: r.top + off.y / sheet.view + a };
  };
  return lo <= hi ? [pt(g.dst + Math.min(g.size, 1) / 2), pt(g.dst + Math.min(g.size, 1) / 2 - len)] : null;
}
function lead(way, text) {
  FirstHand.show({ key: `${no}${way}`, text, side: 'down', at: () => (app.dataset.screen === 'play' && !won && !busy && !drag && !move && $('over').hidden ? path(...way) : null) });
}
function guide() {
  FirstHand.hide();
  if (no === 0 && !save.done[0]) lead(stage.way[0], '「い」をつまんで左へ');
  else if (no === 2 && !save.done[2]) lead(['rows', 1, 2], '上下にも折れる');
}
$('hint').onclick = () => {
  if (uraOn()) return ura.hint();
  if (no === -2) return make(stage.lines.join('\n'));
  if (won || busy || now().opens) return;
  if (no === -1) {
    const [first, end] = [stage.answer[0], stage.answer.at(-1)];
    return react(`残る字は、『${first}』ではじまって『${end}』で終わります。`);
  }
  // 折ったあとの紙からではなく、ひらいた紙から、次の1回を見せる
  const key = (w) => w.join();
  const mine = s.log.map((l) => key([l.axis, l.from, l.to]));
  const fine = mine.every((m) => now().way.some((w) => key(w) === m));
  if (!fine) {
    react('ヒント: いったん全部ひらくと、出ます。');
    while (s.log.length) s = unfold(s);
    how = [];
    off = home();
    sfx.open();
    foot();
    draw();
  }
  const w = now().way.find((q) => !s.log.some((l) => key([l.axis, l.from, l.to]) === key(q)));
  if (!fine) react(stage.folds > 1 ? `ヒント: はじめは、この折りかた。` : 'ヒント: この折りかた。');
  else react(s.log.length ? 'ヒント: 次は、この折りかた。' : stage.folds > 1 ? 'ヒント: はじめは、この折りかた。' : 'ヒント: この折りかた。');
  mood('calm');
  hinting = true;
  if (w) lead(w, '');
};
$('open').onclick = () => (uraOn() ? ura.turn() : open());
$('next').onclick = () => {
  if (uraOn()) return ura.next();
  if (no === -2) return send();
  if (no === -1) return make('');
  if (won && !leg && stage.then) return second();
  if (no + 1 < STAGES.length) begin(no + 1);
  else make('');
};

/* ---- 自分の紙 ---- */
const TRY = ['仕事に行きたくない', '食べませんでした', 'べつにすきじゃない'];
const clean = (t) =>
  t.replaceAll('\r', '').split('\n').map((l) => [...l.replaceAll(' ', '　').trimEnd()].slice(0, ROOM.cols).join('')).slice(0, ROOM.rows);
function make(text) {
  FirstHand.hide();
  over(`<h2 id="cardTitle">自分の紙を折る</h2><button class="btn" id="toUra">裏紙を書く（裏の字が、表に出る紙）</button><p>1行10文字、5行まで。書いてから折ると、折る前の紙をリンクで送れます。相手は、折って読みます。</p><textarea id="words" rows="5" maxlength="60" aria-label="紙に書く言葉"></textarea><div class="tries">${TRY.map((t, i) => `<button data-try="${i}">${t}</button>`).join('')}</div><p id="makeSay" role="status"></p><button class="btn main" id="write">この紙を折る</button><button class="btn" data-close>とじる</button>`);
  $('words').value = text;
  $('toUra').onclick = () => makeUra();
  $('card').querySelectorAll('[data-try]').forEach((b) => (b.onclick = () => ($('words').value = TRY[Number(b.dataset.try)])));
  $('write').onclick = () => {
    const lines = clean($('words').value);
    while (lines.length && !lines.at(-1).replaceAll('　', '')) lines.pop();
    if (lines.join('').replaceAll('　', '').length < 2) return ($('makeSay').textContent = '2文字より長く書いてください。');
    begin(-2, { who: 'hai', look: 'memo', folds: 4, lines, cells: paper(lines), way: [], also: {}, ok: {}, ask: ['4回まで折れます。', '読ませたい言葉だけ、残してください。'] });
  };
}
/* 自分の裏紙: 読ませたい言葉を2つに分けて、うしろを裏のはじめに書いておく。残りの字を、うその文になるように足す */
const TRY_URA = [['おこってない', 2, 'います。', 'しょの話です'], ['大好き', 1, '物だ', 'のうは']];
function makeUra(st) {
  FirstHand.hide();
  const words = st ? Object.keys(st.ok)[0] : '';
  let r = st ? st.way[1] : 1;
  over(`<h2 id="cardTitle">自分の裏紙を書く</h2><p>1. 折ったあとに読ませたい言葉（3〜8文字）</p><input id="uWords" maxlength="16" autocomplete="off" aria-label="読ませたい言葉" /><div class="tries">${TRY_URA.map((t, i) => `<button data-try="${i}">見本${i + 1}</button>`).join('')}</div><div id="uRest" hidden><p>2. どこから裏に書く？ 字を押すと変わります</p><div id="uCut"></div><p>3. つづきを足して、べつの文にする</p><label class="uSide"><small>表</small><b id="uF0"></b><input id="uF" autocomplete="off" aria-label="表のつづき" /></label><small class="uLeft" id="uFn"></small><label class="uSide back"><small>裏</small><b id="uB0"></b><input id="uB" autocomplete="off" aria-label="裏のつづき" /></label><small class="uLeft" id="uBn"></small></div><p id="makeSay" role="status"></p><button class="btn main" id="write">この紙を折ってみる</button><button class="btn" data-close>とじる</button>`);
  const chars = (id) => [...$(id).value.replaceAll(' ', '　').trim()];
  const words2 = () => chars('uWords').slice(0, 8);
  const draw2 = () => {
    const w = words2();
    $('uRest').hidden = w.length < 3;
    if (w.length < 3) return;
    r = Math.max(1, Math.min(r, mostBack(w.join(''))));
    const cut = split(w.join(''), r);
    $('uCut').replaceChildren(
      ...w.map((ch, i) => {
        const b = document.createElement('button');
        b.textContent = ch;
        b.className = i >= w.length - r ? 'is-back' : '';
        b.disabled = w.length - i > mostBack(w.join('')) || i === 0;
        b.setAttribute('aria-label', `「${ch}」から裏に書く`);
        b.onclick = () => ((r = w.length - i), draw2());
        return b;
      }),
    );
    $('uF0').textContent = cut.front;
    $('uB0').textContent = cut.back;
    for (const [id, room] of [['uF', cut.roomFront], ['uB', cut.roomBack]]) {
      const left = room - chars(id).length;
      $(`${id}n`).textContent = left < 0 ? `${-left}文字 多い` : left ? `あと${left}文字まで` : 'ぴったり';
      $(`${id}n`).classList.toggle('over', left < 0);
    }
  };
  if (st) {
    const cut = split(words, r);
    $('uWords').value = words;
    $('uF').value = [...st.lines[0]].slice([...cut.front].length).join('');
    $('uB').value = [...st.ura[0]].slice([...cut.back].length).join('');
  }
  $('uWords').oninput = $('uF').oninput = $('uB').oninput = draw2;
  $('card').querySelectorAll('[data-try]').forEach((b) => (b.onclick = () => {
    const [w, n, f, k] = TRY_URA[Number(b.dataset.try)];
    r = n;
    $('uWords').value = w;
    $('uF').value = f;
    $('uB').value = k;
    draw2();
  }));
  $('write').onclick = () => {
    const say = (t) => ($('makeSay').textContent = t);
    const w = words2();
    if (w.length < 3) return say('読ませたい言葉を、3文字より長く書いてください。');
    const cut = split(w.join(''), r);
    const [f, k] = [chars('uF'), chars('uB')];
    if (f.length > cut.roomFront || k.length > cut.roomBack) return say('つづきが長すぎます。');
    if (!f.length || !k.length) return say('表と裏のつづきを書いてください。');
    const paperNow = uraOf(cut.front + f.join(''), cut.back + k.join(''), r);
    if (!unpackUra(packUra(paperNow.lines[0], paperNow.ura[0], r)) || !Object.hasOwn(paperNow.ok, w.join(''))) return say('折っても、うまく読めません。表を最後まで書いてみてください。');
    $('over').hidden = true;
    startUra(-2, { ...paperNow, ask: ['書けました。まず、折ってみてください。', `右のはしを引いて、『${w.join('')}』。`] });
  };
  draw2();
}
const sendUra = (st) => handOver(`ura=${packUra(st.lines[0], st.ura[0], st.way[1])}`, '裏に字のある紙を1枚、送ります。右のはしを折って読んでください。', '相手に見えるのは、折る前の表と裏です。答えは出ません。');
async function send() {
  const t = read(stage.cells, s);
  if (t === read(stage.cells, flat(stage.cells))) return react('字のない所しか折れていません。');
  handOver(`ori=${pack(stage.lines, s)}`, `紙を1枚、送ります。${s.log.length}回折って読んでください。`, '相手に見えるのは、折る前の紙です。答えは出ません。');
}
function handOver(hash, text, note) {
  const base = new URL('../../games/otta-dake/', location.href).href.replace(/[?#].*$/, '');
  const url = `${base}#${hash}`;
  over('<h2 id="cardTitle">この紙を送る</h2><p id="sendSay"></p><input id="url" readonly aria-label="紙のリンク" /><button class="btn main" id="sendIt">リンクを送る</button><button class="btn" data-close>とじる</button>');
  $('sendSay').textContent = note;
  $('url').value = url;
  $('sendIt').onclick = async () => {
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      $('sendSay').textContent = 'リンクをコピーしました。トークなどに貼ってください。';
    } catch (err) {
      if (err?.name === 'AbortError') return;
      $('url').focus();
      $('url').select();
      $('sendSay').textContent = '上のリンクをコピーして、送ってください。';
    }
  };
}
const came = (() => {
  const from = (h) => /#(?:ori|ura)=[\w-]+/.exec(h)?.[0].slice(1);
  let h = from(location.hash);
  try {
    h ??= from(parent.location.hash);
  } catch {
    /* サイトの外 */
  }
  const [kind, letter] = h ? h.split('=') : [];
  if (kind === 'ura') {
    const st = unpackUra(letter);
    return st && { ...st, isUra: true, ask: ['あなたに、裏紙がとどいています。', `右のはしを折って、${[...Object.keys(st.ok)[0]].length}文字にしてください。`] };
  }
  const got = letter ? unpack(letter) : null;
  if (!got) return null;
  const n = [...got.answer.replaceAll('/', '')].length;
  return { ...got, who: 'hai', look: 'memo', way: [], also: {}, ok: { [got.answer]: ['読めました。それが、言いたかったこと。', 'わたしは、運んだだけです。'] }, ask: ['あなたに、紙がとどいています。', `${got.folds}回折って、${n}文字にしてください。`] };
})();

/* ---- 重ねて出す紙 ---- */
let backTo = null;
function over(html) {
  backTo = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').scrollTop = 0;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = shut));
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function shut() {
  $('over').hidden = true;
  backTo?.focus?.({ preventScroll: true });
}
function list() {
  const paperOf = (q, i) => {
    const free = isFree(i);
    const n = i - packOf(i).from + 1;
    const all = Object.keys(q.also).length;
    return `<button data-i="${i}" class="${save.done[i] ? 'done' : ''}"${free ? '' : ' disabled'} aria-label="${i < TOSHI ? '' : '年の暮れの'}${n}枚め ${free ? nameOf(q.who) : 'まだ'}${save.done[i] ? ' 折れた' : ''}">${free ? face(q.who, save.done[i] ? 'glad' : 'calm') : ''}${n}<small>${save.done[i] && all ? `別 ${save.found[i].length}/${all}` : ''}</small></button>`;
  };
  const rows = PACKS.map((p, k) => `<h3>${k ? `年の暮れの${p.to - p.from}枚` : `はじめの${p.to}枚`}</h3>${k && !cleared(PACKS[0]) ? '<p>はじめの紙を1枚折ると、えらべます。</p>' : ''}<div class="papers">${STAGES.slice(p.from, p.to).map((q, i) => paperOf(q, i + p.from)).join('')}</div>`);
  if (isAll(PACKS[0])) rows.reverse();
  const uraRow = `<h3>裏紙の${URA.length}枚</h3><div class="papers">${URA.map((q, i) => {
    const free = i < 2 || uraSave.done[i] || uraSave.done[i - 1] || uraSave.done[i - 2];
    const all = Object.keys(q.also).length;
    return `<button data-u="${i}" class="${uraSave.done[i] ? 'done' : ''}"${free ? '' : ' disabled'} aria-label="裏紙の${i + 1}枚め ${free ? nameOf(q.who) : 'まだ'}${uraSave.done[i] ? ' 折れた' : ''}">${free ? face(q.who, uraSave.done[i] ? 'glad' : 'calm') : ''}${i + 1}<small>${uraSave.done[i] && all ? `別 ${uraSave.found[i].length}/${all}` : ''}</small></button>`;
  }).join('')}</div>`;
  if (uraOn()) rows.unshift(uraRow);
  else rows.push(uraRow);
  over(`<h2 id="cardTitle">紙をえらぶ</h2>${rows.join('')}<p>「別」は、たのまれたのとはちがうけれど、ちゃんと読めてしまう折りかた。</p><button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => startUra(Number(b.dataset.u))));
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i))));
}
function startUra(i, st) {
  stop();
  sheet = null;
  ura.begin(i, st);
}
$('goUra').onclick = () => {
  sfx.wake();
  startUra(uraNext());
};
$('goList').onclick = list;
$('goMake').onclick = () => make('');
$('goHelp').onclick = () =>
  over('<h2 id="cardTitle">遊び方</h2><ul><li>紙の字を指でつまんで、横か縦に引く。引いた分だけ、あいだの字が下にかくれて、紙が折れる。放すとかくれる所は、赤くなる。</li><li>折れる回数は、紙ごとに決まっている。何度でもひらいて、やりなおせる。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul><li>折れるのは、紙の全部。1行めの字をかくすと、下の行の同じ列もかくれる。</li><li>紙のはしをつまめば、はしの字もかくせる。</li><li>「裏紙を折る」は、紙のはしを引く。紙が手前へ折れて、裏の字が表に出る。下の「裏を見る」で、裏だけも読める。裏を上にしたまま折れる紙もある。</li><li>たのまれたのとはちがう読みかたも、見つけると残る。</li></ul><p>キーボード: 矢印で場所、スペースでつまむ、矢印で引く、もう1度スペースで折る。Z で1つひらく。</p></details><button class="btn" data-close>とじる</button>');
$('go').onclick = () => {
  sfx.wake();
  if (came && !came.read) {
    came.read = true;
    return came.isUra ? startUra(-1, came) : begin(-1, came);
  }
  begin(nextUp());
};
function title() {
  stop();
  ura.stop();
  FirstHand.hide();
  app.dataset.screen = 'title';
  $('over').hidden = true;
  const n = cleared();
  $('goNote').textContent = came && !came.read ? 'あなたに1枚とどいています' : n === STAGES.length ? `別の読みかた ${odd()}こ` : n ? (nextUp() < TOSHI ? `${nextUp() + 1}枚め` : `年の暮れの${nextUp() - TOSHI + 1}枚め`) : '';
  const u = uraSave.done.filter(Boolean).length;
  $('uraNote').textContent = u === URA.length ? 'ぜんぶ折れた' : u ? `${uraNext() + 1}枚め` : '裏の字が表に出る';
  $('go').focus({ preventScroll: true });
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  marks();
}
function marks() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) {
    if (e.key === 'Escape') shut();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('over').hidden) shut();
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !$('over').hidden) return;
  const on = document.activeElement;
  if (uraOn()) {
    const p = $('uraPaper');
    if (e.key === 'z' || e.key === 'Z') return ura.flatten();
    if (!e.key.startsWith('Arrow') && !(on === p && e.key === ' ')) return;
    e.preventDefault();
    p.focus({ preventScroll: true });
    return e.key === ' ' ? ura.turn() : ura.keys(e);
  }
  if (e.key === 'z' || e.key === 'Z') return open();
  const arrow = e.key.startsWith('Arrow');
  if (arrow || (on === cv && (e.key === ' ' || e.key === 'Enter'))) {
    e.preventDefault();
    if (on !== cv) {
      if (won) return;
      cv.focus({ preventScroll: true });
    }
    keys(e);
  }
});
new ResizeObserver(() => (uraOn() ? app.dataset.screen === 'play' && ura.size() : app.dataset.screen === 'play' && sheet && !drag && !busy && size())).observe($('desk'));
document.fonts?.ready.then(() => app.dataset.screen === 'play' && (uraOn() ? ura.size() : sheet && size()));
for (const f of ["600 40px 'Klee'", "900 40px 'Kaku'"]) document.fonts?.load(f, 'あ会0').then(() => app.dataset.screen === 'play' && (uraOn() ? ura.size() : sheet && !drag && !busy && size())).catch(() => {});
marks();
title();
