import { PEOPLE, WANT, cardWord, dayNo, granted, run, wins } from './logic.js';
import { CARD, HUE, die, piece, pieceSvg, sign } from './draw.js';
import { AFTER, AFTER_MORE, CRY, SAD } from './words.js';
import { STAGES } from './stages.js';
import { MORE } from './more.js';
import { DAYS } from './days.js';
import { NEXT_YEAR } from './next-year.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'imouto-sugoroku';
const app = $('app');
const play = $('play');
const board = $('board');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAME = { ...Object.fromEntries(Object.entries(PEOPLE).map(([k, v]) => [k, v.name])), ana: 'あなた' };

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
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
const count = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 999) : 0);
/** won: 局ごとに、何回めにふって勝ったか（0 はまだ） */
const save = (() => {
  const d = read(`${SLUG}:save`) ?? {};
  return { won: STAGES.map((_, i) => count(d.won?.[i])), more: MORE.map((_, i) => count(d.more?.[i])), day: d.day?.date ? { date: String(d.day.date), won: count(d.day.won), rolls: count(d.day.rolls) } : null, told: d.told === true, looked: d.looked === true, year: d.year === true };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const done = () => save.won.filter(Boolean).length;
function keep() {
  write(`${SLUG}:save`, save);
  if (done()) write(`arcade:record:${SLUG}`, { label: `すごろく ${done()}／${STAGES.length}・1回で勝った ${save.won.filter((n) => n === 1).length}`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { kind: 'stage', i: 0 };
let q = null;
let where = []; // カードごとの、貼ったマス（0 は、まだ）
let who = 0; // 見ている人
let held = -1; // 手に持ったカード
let phase = 'set';
let rolls = 0;
let lesson = 9; // はじめての人だけ: 0 貼る、1 ふる
let trip = 0; // 動きのとちゅうで、よその画面へ行ったら増える
let quick = false;
let geo = null;

const putNow = () => Object.fromEntries(where.map((s, i) => [s, q.cards[i]]).filter(([s]) => Number(s) > 0));
const cardAt = (s) => where.indexOf(s);

/* ---- 紙の上の場所 ---- */
function fit() {
  if (!q || app.dataset.screen !== 'play') return;
  const box = $('table').getBoundingClientRect();
  const cells = q.n + 1;
  let best = null;
  for (let cols = 3; cols <= 9; cols++) {
    const rows = Math.ceil(cells / cols);
    const s = Math.min((box.width - 12) / cols, (box.height - 12) / rows, 128);
    if (!best || s >= best.s) best = { cols, rows, s };
  }
  const { cols, rows, s } = best;
  const W = cols * s + 12;
  const H = rows * s + 12;
  board.style.width = `${W}px`;
  board.style.height = `${H}px`;
  board.style.left = `${(box.width - W) / 2}px`;
  board.style.top = `${(box.height - H) / 2}px`;
  board.style.setProperty('--s', `${s * 0.86}px`);
  const at = [];
  for (let k = 0; k < cells; k++) {
    const r = Math.floor(k / cols);
    const c = r % 2 ? cols - 1 - (k % cols) : k % cols;
    // 手で書いたように、少しだけ曲がっている
    at.push({ x: 6 + (c + 0.5) * s, y: 6 + (r + 0.5) * s + Math.sin(k * 1.9 + r) * s * 0.055 });
  }
  geo = { s, at, W, H };
  paper();
  trail();
  tokens();
}
addEventListener('resize', fit);

const line = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
/** カードの絵。print は、はじめから刷ってあるマス */
const paste = (c, tilt = 0, print = false) => `<div class="paste${print ? ' print' : ''}" data-k="${c[0]}" style="--cc:${CARD[c[0]]};--r:${tilt}deg">${sign(c)}</div>`;
const PALE = ['#ffffff', '#fdf3c4', '#ffffff', '#e4f3d2'];
function paper() {
  const squares = geo.at.map((p, k) => {
    const cls = k === 0 ? 'start' : k === q.n ? 'goal' : '';
    const i = k ? cardAt(k) : -1;
    const fixed = q.fixed?.[k];
    const inner = k === 0 ? 'ふりだし' : k === q.n ? 'あがり' : i >= 0 ? `${paste(q.cards[i], ((k * 37) % 9) - 4)}<u>${k}</u>` : fixed ? `${paste(fixed, 0, true)}<u>${k}</u>` : `<em>${k}</em>`;
    const word = k === 0 ? 'ふりだし' : k === q.n ? 'あがり' : `${k}マスめ${i >= 0 ? `。${cardWord(q.cards[i])}。押すと、はがす` : fixed ? `。${cardWord(fixed)}。はがせない` : ''}`;
    return `<button class="square ${cls}${i >= 0 || fixed ? ' full' : ''}" data-s="${k}" aria-label="${word}" ${!cls && !fixed ? '' : 'tabindex="-1"'} style="left:${p.x}px;top:${p.y}px;--sq:${PALE[k % 4]};margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2)">${inner}</button>`;
  });
  board.innerHTML = `<svg><path d="${line(geo.at)}" fill="none" stroke="#20310f" stroke-width="${geo.s * 0.1}" stroke-linejoin="round" stroke-linecap="round" opacity=".28"/></svg>${squares.join('')}<svg id="trail"></svg>${q.who.map((w, i) => `<div class="token" data-i="${i}">${piece(w)}</div>`).join('')}`;
}

/** 見ている人が、いまの紙で、どこに止まるか。数字は、何回めの番か（休んだ分も数えるので、人どうしでくらべられる） */
function trail() {
  const el = $('trail');
  if (!el || phase !== 'set') return el && (el.innerHTML = '');
  const pc = HUE[q.who[who]];
  const r = run(q, putNow());
  const s = geo.s;
  let out = '';
  const seen = {};
  const arc = (a, b, bend, dash) => {
    const [p, t] = [geo.at[a], geo.at[b]];
    const [mx, my] = [(p.x + t.x) / 2, (p.y + t.y) / 2];
    const len = Math.hypot(t.x - p.x, t.y - p.y) || 1;
    const [nx, ny] = [(-(t.y - p.y) / len) * bend * s, ((t.x - p.x) / len) * bend * s];
    out += `<path d="M${p.x} ${p.y}Q${mx + nx} ${my + ny} ${t.x} ${t.y}" fill="none" stroke="${pc}" stroke-width="${s * 0.055}" stroke-linecap="round" ${dash ? `stroke-dasharray="${s * 0.02} ${s * 0.12}"` : ''} opacity=".85"/>`;
  };
  const badges = [];
  for (const l of r.log) {
    for (const st of l.steps) {
      // 先頭とかわられて、動かされた分も
      if (st.by === 'x' && st.other === who && l.i !== who) arc(st.to, st.from, 0.3, true);
      // 「みんな、ここへ」で、呼ばれた分も
      const came = st.came?.find(([j]) => j === who);
      if (came) arc(came[1], st.to, 0.3, true);
      if (l.i !== who) continue;
      if (st.from !== st.to) arc(st.from, st.to, st.by === 'roll' ? -0.32 : 0.35, st.by !== 'roll');
      if (st.by === 'roll') badges.push([st.to, l.round]);
    }
  }
  for (const [k, n] of badges) {
    if (k === q.n && seen[k]) continue;
    const j = (seen[k] = (seen[k] ?? 0) + 1) - 1;
    const x = geo.at[k].x + s * (0.34 - j * 0.31);
    const y = geo.at[k].y - s * 0.32;
    out += `<circle cx="${x}" cy="${y}" r="${s * 0.165}" fill="${pc}" stroke="#fffef4" stroke-width="2"/><text x="${x}" y="${y + s * 0.075}" font-size="${s * 0.22}" font-weight="900" fill="#fff" text-anchor="middle">${n}</text>`;
  }
  el.innerHTML = out;
}

/* ---- こま ---- */
let spot = []; // いまいるマス
const tokenEl = (i) => board.querySelector(`.token[data-i="${i}"]`);
function stand(i, k = spot[i]) {
  const same = spot.map((p, j) => (p === k ? j : -1)).filter((j) => j >= 0);
  const n = same.length;
  const j = same.indexOf(i);
  const off = n < 2 || j < 0 ? 0 : (j - (n - 1) / 2) * geo.s * Math.min(0.32, 0.8 / n);
  return { x: geo.at[k].x + off, y: geo.at[k].y + (n > 2 && j % 2 ? geo.s * 0.16 : 0) - geo.s * 0.06 };
}
const place = (el, p) => (el.style.transform = `translate(${p.x}px,${p.y}px)`);
function tokens() {
  q.who.forEach((_, i) => place(tokenEl(i), stand(i)));
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, still ? Math.min(ms, 240) : quick ? ms * 0.3 : ms));
function slide(i, from, to, ms, high) {
  const el = tokenEl(i);
  if (!el) return Promise.resolve();
  const dur = still ? 1 : quick ? ms * 0.35 : ms;
  return new Promise((ok) => {
    const t0 = performance.now();
    const me = trip;
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      ok();
    };
    setTimeout(end, dur + 400); // 画面が裏にあるときも、止まらない
    const f = (t) => {
      if (me !== trip || ended) return end();
      const u = Math.max(0, Math.min(1, (t - t0) / dur));
      const k = u * u * (3 - 2 * u);
      place(el, { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k - Math.sin(u * Math.PI) * high * geo.s });
      if (u < 1) requestAnimationFrame(f);
      else end();
    };
    requestAnimationFrame(f);
  });
}
let bubble = null;
function say(i, text) {
  bubble?.remove();
  bubble = null;
  if (!text) return;
  const p = stand(i);
  bubble = document.createElement('div');
  bubble.className = 'say';
  bubble.textContent = text;
  board.append(bubble);
  const w = bubble.offsetWidth;
  const h = bubble.offsetHeight;
  bubble.style.left = `${Math.max(4, Math.min(geo.W - w - 4, p.x - w / 2))}px`;
  bubble.style.top = `${p.y - geo.s * 0.42 - h < -14 ? p.y + geo.s * 0.4 : p.y - geo.s * 0.42 - h}px`;
}

/* ---- 上の人たち ---- */
function people(r) {
  $('people').innerHTML = q.who
    .map((w, i) => {
      const wants = q.wants.filter((x) => x[0] === w);
      const tell = wants.map((x) => `「${WANT[x[1]](x[2])}」`).join('');
      const mark = !wants.length ? '' : !r ? '<i class="wait" aria-hidden="true"></i>' : (wants.every((x) => granted(q, r, x)) ? '<i class="ok">○</i>' : '<i class="no">×</i>');
      const place = r ? `<i>${r.rank[i] ? `${r.rank[i]}番` : 'まだ'}</i>` : '';
      return `<button class="person" data-i="${i}" aria-pressed="${i === who}" style="--pc:${HUE[w]}">${piece(w)}<span class="wish"><b>${NAME[w]}</b>${tell}${place}${mark}</span><span class="dice" role="img" aria-label="出る目は ${q.rolls[i].join('、')}">${q.rolls[i].map((n) => die(n)).join('')}</span></button>`;
    })
    .join('');
  if (r) used(r.used);
}
function used(list, now = -1) {
  document.querySelectorAll('.person').forEach((el, i) => {
    el.querySelectorAll('.die').forEach((d, k) => {
      d.classList.toggle('used', k < list[i] - (i === now ? 1 : 0));
      d.classList.toggle('now', i === now && k === list[i] - 1);
    });
  });
}
$('people').onclick = (e) => {
  const b = e.target.closest('.person');
  if (!b || phase === 'go') return;
  if (phase === 'end') return edit(Number(b.dataset.i));
  who = Number(b.dataset.i);
  if (!save.looked) {
    save.looked = true;
    keep();
    teach();
  }
  look();
};
function look() {
  document.querySelectorAll('.person').forEach((el, i) => el.setAttribute('aria-pressed', String(i === who)));
  trail();
  tokens();
}

/* ---- カードを貼る ---- */
function tray() {
  const left = q.cards.map((c, i) => [c, i]).filter(([, i]) => !where[i]);
  $('tray').innerHTML = left.length
    ? left.map(([c, i]) => `<button class="paste${i === held ? ' held' : ''}" data-c="${i}" data-k="${c[0]}" aria-label="カード ${cardWord(c)}" aria-pressed="${i === held}" style="--cc:${CARD[c[0]]};--r:${((i * 5) % 7) - 3}deg">${sign(c)}</button>`).join('')
    : '<p>ぜんぶ貼った</p>';
  board.classList.toggle('aim', held >= 0);
  $('roll').disabled = left.length > 0;
  $('ask').disabled = !q.a;
  teach();
}
function grab(i) {
  held = i;
  if (i >= 0) sfx.peel();
  tray();
  if (q.cards[i] === 'w') tip('まだあがっていない全員が、来る');
  if (q.cards[i] === 'x') tip('いちばん前の人と、入れかわる');
}
function stick(i, s) {
  if (s < 1 || s >= q.n || q.fixed?.[s]) return false;
  const old = cardAt(s);
  const from = where[i];
  if (old === i) return true;
  if (old >= 0) where[old] = from || 0;
  where[i] = s;
  held = -1;
  sfx.stick();
  refresh();
  return true;
}
function refresh() {
  paper();
  trail();
  tokens();
  tray();
}
function peel(i) {
  where[i] = 0;
  sfx.peel();
  refresh();
}
const near = (x, y) => {
  const b = board.getBoundingClientRect();
  let best = -1;
  let far = geo.s * 0.75;
  geo.at.forEach((p, k) => {
    const d = Math.hypot(b.left + p.x - x, b.top + p.y - y);
    if (k > 0 && k < q.n && d < far && !q.fixed?.[k]) [best, far] = [k, d];
  });
  return best;
};
/** 引いて運ぶ。動かさずにはなしたら、手に持つ（トレイ）か、はがす（紙の上） */
let drag = null;
play.addEventListener('pointerdown', (e) => {
  if (phase !== 'set' || e.button > 0 || drag) return;
  const card = e.target.closest('.paste');
  if (!card || card.classList.contains('print')) return;
  const on = card.closest('.square');
  const i = on ? cardAt(Number(on.dataset.s)) : Number(card.dataset.c);
  if (i < 0 || (on && held >= 0)) return;
  drag = { i, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, on: !!on, el: card };
});
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
    drag.moved = true;
    window.FirstHand?.hide();
    drag.ghost = drag.el.cloneNode(true);
    drag.ghost.id = 'ghost';
    drag.ghost.style.setProperty('--c', `${Math.max(58, geo.s * 0.9)}px`);
    document.body.append(drag.ghost);
    drag.el.style.opacity = 0.25;
    held = drag.i;
    board.classList.add('aim');
  }
  // 指で運ぶときは、指の上に浮かせて、下のマスが見えるように
  const up = e.pointerType === 'mouse' ? 0 : 34;
  const size = drag.ghost.offsetWidth;
  drag.ghost.style.transform = `translate(${e.clientX - size / 2}px,${e.clientY - size / 2 - up}px) rotate(-4deg)`;
  const s = near(e.clientX, e.clientY - up);
  if (s !== drag.s) {
    board.querySelector('.over')?.classList.remove('over');
    if (s > 0) board.querySelector(`[data-s="${s}"]`)?.classList.add('over');
    drag.s = s;
  }
});
let ate = 0; // 運んだあとの click は、読まない
function drop(e, off) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (!d.moved) return;
  ate = performance.now();
  d.ghost.remove();
  held = -1;
  if (!off && d.s > 0) {
    if (!stick(d.i, d.s) || where[d.i] === d.s) refresh();
  } else if (!off && d.on && near(e.clientX, e.clientY) < 0) peel(d.i);
  else refresh();
}
addEventListener('pointerup', (e) => drop(e, false));
addEventListener('pointercancel', (e) => drop(e, true));
$('tray').onclick = (e) => {
  const b = e.target.closest('.paste');
  if (!b || phase !== 'set' || performance.now() - ate < 80) return;
  const i = Number(b.dataset.c);
  grab(held === i ? -1 : i);
};
board.onclick = (e) => {
  if (phase === 'go') return hurry();
  const b = e.target.closest('.square');
  if (!b || phase !== 'set' || performance.now() - ate < 80) return;
  const s = Number(b.dataset.s);
  if (held >= 0) stick(held, s);
  else if (cardAt(s) >= 0) peel(cardAt(s));
  else if (s > 0 && s < q.n && !q.fixed?.[s] && where.filter((x) => !x).length === 1) stick(where.indexOf(0), s); // のこり1枚なら、マスを押すだけ
  board.querySelector(`[data-s="${s}"]`)?.focus({ preventScroll: true });
};

/* ---- ふる ---- */
let game = null; // いま見せている1局
/** 1回押すと、はやく。もう1回で、さいごまで */
function hurry() {
  if (phase !== 'go') return;
  if (!quick) {
    quick = true;
    $('tray').innerHTML = '<p>もう1回押すと、結果へ</p>';
    return;
  }
  trip++;
  spot = [...game.at];
  say(0, '');
  settle();
  finish(game);
}
$('foot').addEventListener('click', (e) => {
  if (!e.target.closest('button')) hurry();
});
async function roll() {
  if (phase !== 'set' || where.some((s) => !s)) return;
  window.FirstHand?.hide();
  lesson = 9;
  save.told = true;
  phase = play.dataset.phase = 'go';
  quick = false;
  rolls++;
  if (mode.kind === 'daily') {
    save.day.rolls++;
  }
  keep();
  const me = ++trip;
  const r = (game = run(q, putNow()));
  spot = q.who.map(() => 0);
  people();
  document.querySelectorAll('.person').forEach((el) => el.setAttribute('aria-pressed', 'false'));
  fit();
  $('tools').hidden = true;
  $('tray').innerHTML = '<p>押すと、はやくなる</p>';
  const list = q.who.map(() => 0);
  await wait(350);
  for (const l of r.log) {
    if (me !== trip) return;
    const w = q.who[l.i];
    document.querySelectorAll('.person').forEach((el, i) => el.setAttribute('aria-pressed', String(i === l.i)));
    if (!l.roll) {
      say(l.i, w === 'bucho' ? 'ぐう' : '休み');
      await wait(520);
      continue;
    }
    list[l.i]++;
    used(list, l.i);
    sfx.dice();
    await wait(330);
    for (const st of l.steps) {
      if (me !== trip) return;
      if (st.by === 'roll') {
        say(l.i, '');
        const path = Math.abs(st.to - st.from);
        for (let k = 1; k <= path; k++) {
          const a = stand(l.i, st.from + k - 1);
          spot[l.i] = st.from + k;
          await slide(l.i, k === 1 ? a : { ...geo.at[st.from + k - 1], y: geo.at[st.from + k - 1].y - geo.s * 0.06 }, k === path ? stand(l.i) : { ...geo.at[st.from + k], y: geo.at[st.from + k].y - geo.s * 0.06 }, 130, 0.3);
          if (me !== trip) return;
          sfx.step(k);
        }
        settle();
        continue;
      }
      const el = board.querySelector(`[data-s="${st.from}"]`);
      el?.classList.remove('hit');
      void el?.offsetWidth;
      el?.classList.add('hit');
      const k = st.by[0];
      say(l.i, k === 'x' && st.other < 0 ? 'もう先頭' : k === 'w' && !st.came.length ? 'もう、いるよ' : CRY[w][k]);
      sfx.card(k);
      await wait(430);
      if (me !== trip) return;
      if (st.came?.length) {
        const a = st.came.map(([j, was]) => stand(j, was));
        st.came.forEach(([j]) => (spot[j] = st.to));
        await Promise.all(st.came.map(([j], n) => slide(j, a[n], stand(j), 520, 0.6)));
        if (me !== trip) return;
        settle();
      }
      if (st.from !== st.to) {
        const a = stand(l.i);
        spot[l.i] = st.to;
        const moves = [slide(l.i, a, stand(l.i), 430, k === 'f' ? 0.7 : 0.4)];
        if (k === 'x') {
          const b = stand(st.other, st.to);
          spot[st.other] = st.from;
          moves.push(slide(st.other, b, stand(st.other), 430, -0.4));
        }
        await Promise.all(moves);
        if (me !== trip) return;
        settle();
      }
    }
    if (l.rank) {
      say(l.i, l.rank === 1 || w !== 'imo' ? CRY[w].up : `${l.rank}番……`);
      sfx.up(l.rank);
      await wait(620);
    }
    await wait(150);
  }
  if (me !== trip) return;
  say(0, '');
  await wait(250);
  if (me === trip) finish(r);
}
const settle = () => q.who.forEach((_, i) => place(tokenEl(i), stand(i)));

function finish(r) {
  phase = play.dataset.phase = 'end';
  const won = mode.kind === 'year' || wins(q, r);
  people(r);
  document.querySelectorAll('.person').forEach((el) => el.setAttribute('aria-pressed', 'false'));
  let more = '';
  let head = '妹が勝った！';
  if (won) {
    sfx.win();
    if (mode.kind === 'stage') {
      const old = save.won[mode.i];
      if (!old || rolls < old) save.won[mode.i] = rolls;
      more = AFTER[mode.i];
    } else if (mode.kind === 'more') {
      const old = save.more[mode.i];
      if (!old || rolls < old) save.more[mode.i] = rolls;
      more = AFTER_MORE[mode.i];
    } else if (mode.kind === 'daily') {
      if (!save.day.won) save.day.won = save.day.rolls;
      daily();
      more = `${save.day.won}回めで。勝てる貼り方は、${q.ways}とおり`;
    } else {
      save.year = true;
      head = 'あなたが勝った';
      more = '妹「つよいね」';
    }
  } else {
    sfx.lose();
    head = 'なにか、ちがう';
    const w = r.over ? q.wants.find((x) => !granted(q, r, x)) : null;
    if (!w) more = SAD.over(q.who.filter((_, i) => !r.rank[i]).map((x) => NAME[x]).join('と'), q.rolls[0].length);
    else {
      const i = q.who.indexOf(w[0]);
      const t = SAD[w[1]];
      more = w[1] === 'last' ? t : w[0] === 'imo' ? t(r.rank[i]) : t(NAME[w[0]], r.used[i]);
    }
    if (rolls === 1 && mode.kind === 'stage' && mode.i === 0) more += '。兄に、止まらせよう';
  }
  keep();
  $('tray').innerHTML = '';
  $('tray').hidden = true;
  $('endLine').textContent = head;
  $('endMore').textContent = more;
  const on = $('on');
  const again = $('again');
  again.hidden = false;
  if (!won) {
    on.textContent = '貼りなおす';
    on.onclick = () => edit();
    again.textContent = 'もう一度見る';
    again.onclick = replay;
  } else {
    again.textContent = mode.kind === 'year' ? 'もう一度見る' : '貼りなおす';
    again.onclick = mode.kind === 'year' ? () => start(mode) : () => edit();
    const last = mode.kind === 'stage' && mode.i === STAGES.length - 1;
    const on2 = mode.kind === 'more' && mode.i < MORE.length - 1;
    on.textContent = on2 ? 'つぎの紙' : mode.kind !== 'stage' ? 'はじめの画面へ' : last ? '1年たつ' : 'つぎの紙';
    on.onclick = () => (on2 ? start({ kind: 'more', i: mode.i + 1 }) : mode.kind !== 'stage' ? title() : last ? start({ kind: 'year' }) : start({ kind: 'stage', i: mode.i + 1 }));
  }
  $('end').hidden = false;
  $('live').textContent = `${head}。${more}`;
  if (won) tell(r, head);
}
function edit(i = who) {
  trip++;
  phase = play.dataset.phase = 'set';
  who = Math.min(i, q.who.length - 1);
  spot = q.who.map(() => 0);
  $('end').hidden = true;
  $('tray').hidden = $('tools').hidden = false;
  held = -1;
  people();
  tray();
  fit();
}
function replay() {
  edit();
  rolls--;
  if (mode.kind === 'daily') save.day.rolls--;
  roll();
}
function daily() {
  const key = `arcade:daily:${SLUG}`;
  const list = read(key);
  const days = Array.isArray(list) ? list.filter((d) => typeof d === 'string') : [];
  if (!days.includes(today())) write(key, [...days, today()].slice(-400));
}

/** 送る絵: 着いた順に並んだ、こまたち。貼った場所は、かかない */
async function tell(r, head) {
  const day = today();
  const name = mode.kind === 'daily' ? `今日のすごろく ${Number(day.slice(5, 7))}/${Number(day.slice(8))}` : mode.kind === 'year' ? '1年後のすごろく' : mode.kind === 'more' ? `「ごはんだよ」の${mode.i + 1}枚め` : `${mode.i + 1}枚めの紙`;
  const times = mode.kind === 'year' ? '' : `${mode.kind === 'daily' ? save.day.won : rolls}回めで`;
  let image;
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const g = c.getContext('2d');
    g.fillStyle = '#cddc39';
    g.fillRect(0, 0, 1280, 800);
    const order = q.who.map((w, i) => [w, r.rank[i]]).sort((a, b) => a[1] - b[1]);
    const imgs = await Promise.all(
      order.map(async ([w]) => {
        const im = new Image();
        im.src = `data:image/svg+xml,${encodeURIComponent(pieceSvg(w))}`;
        await im.decode();
        return im;
      }),
    );
    await document.fonts.load("40px 'Maru'");
    g.textAlign = 'center';
    g.lineJoin = 'round';
    const text = (t, x, y, size, color) => {
      g.font = `${size}px 'Maru', sans-serif`;
      g.fillStyle = g.strokeStyle = color;
      g.lineWidth = size * 0.06;
      g.strokeText(t, x, y);
      g.fillText(t, x, y);
    };
    // 1番は大きく、うしろへ行くほど小さく
    let x = 330;
    const base = 620;
    order.forEach(([, n], k) => {
      const s = k ? 210 - k * 22 : 470;
      g.drawImage(imgs[k], x - s / 2, base - s, s, s);
      text(`${n}`, x, base + 72, k ? 44 : 70, '#20310f');
      x += k ? 192 - k * 8 : 385;
    });
    text(mode.kind === 'year' ? '……' : 'いちばん！', 330, 128, 74, '#20310f');
    text(head, 890, 190, 72, '#20310f');
    if (times) text(times, 890, 280, 50, '#8a3d00');
    image = c.toDataURL('image/jpeg', 0.86);
  } catch {
    image = undefined;
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `妹が勝つすごろく\n${name}\n${times ? `${times}、` : ''}${head}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}

/* ---- 部長に聞く: 1枚だけ、貼ってくれる ---- */
$('ask').onclick = () => {
  if (phase !== 'set' || !q.a) return;
  const want = Object.entries(q.a).map(([s, c]) => [Number(s), c]);
  // もう合っているカードは、そのまま
  const free = new Set(q.cards.map((_, i) => i));
  const rest = want.filter(([s, c]) => {
    const i = cardAt(s);
    if (i >= 0 && q.cards[i] === c) return free.delete(i), false;
    return true;
  });
  if (!rest.length) {
    who = 0;
    look();
    return tip('部長「……このまま、どうぞ」');
  }
  const [s, c] = rest[0];
  const i = [...free].find((k) => q.cards[k] === c);
  const old = cardAt(s);
  if (old >= 0) where[old] = 0;
  where[i] = s;
  held = -1;
  rolls++; // 聞くのも、1回に数える
  if (mode.kind === 'daily') save.day.rolls++;
  sfx.stick();
  refresh();
  board.querySelector(`[data-s="${s}"]`)?.classList.add('hit');
  tip('部長「……ここだった、気がします」');
};
let tipTimer = 0;
function tip(text) {
  document.querySelector('.say')?.remove();
  const el = document.createElement('div');
  el.className = 'say';
  el.textContent = text;
  el.style.cssText = 'left:50%;bottom:-4px;translate:-50% 0';
  $('table').append(el);
  $('live').textContent = text;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => el.remove(), 2200);
}

/* ---- はじめての人: 1つずつ、その場で ---- */
function teach() {
  const hand = window.FirstHand;
  // 2枚めで、人を押すと道が見えることを
  if (hand && mode.kind === 'stage' && mode.i === 1 && !save.looked && phase === 'set' && app.dataset.screen === 'play')
    return hand.show({ key: 'look', at: () => document.querySelectorAll('.person')[1], x: 0.75, text: '押すと、兄の止まるマス', side: 'down' });
  if (!hand || lesson > 5 || app.dataset.screen !== 'play' || phase !== 'set') return hand?.hide();
  if (where.some((s) => !s)) {
    const card = () => $('tray').querySelector('.paste');
    const mid = (el) => {
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    };
    who = q.who.indexOf('ani');
    // 兄が止まるマスのうち、まだ早いほう。答えではない
    return hand.show({ key: 'put', at: () => [{ ...mid(card()), y: card().getBoundingClientRect().top - 4 }, mid(board.querySelector(`[data-s="${q.rolls[who][0]}"]`))], text: '兄が止まるマスへ', side: 'up' });
  }
  hand.show({ key: 'roll', at: () => $('roll'), text: 'ふってみる' });
}

/* ---- 画面 ---- */
function start(m) {
  trip++;
  mode = m;
  sfx.wake();
  const n = dayNo(today());
  q = m.kind === 'stage' ? STAGES[m.i] : m.kind === 'more' ? MORE[m.i] : m.kind === 'daily' ? DAYS[((n % DAYS.length) + DAYS.length) % DAYS.length] : NEXT_YEAR;
  if (m.kind === 'daily' && save.day?.date !== today()) save.day = { date: today(), won: 0, rolls: 0 };
  where = q.cards.map(() => 0);
  who = 0;
  held = -1;
  rolls = 0;
  lesson = m.kind === 'stage' && m.i === 0 && !save.told ? 0 : 9;
  if (lesson === 0) who = 1;
  phase = play.dataset.phase = 'set';
  spot = q.who.map(() => 0);
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('tray').hidden = $('tools').hidden = false;
  $('where').textContent = m.kind === 'stage' ? `${m.i + 1}枚めの紙` : m.kind === 'more' ? `ごはんだよ ${m.i + 1}` : m.kind === 'daily' ? '今日のすごろく' : '1年後';
  people();
  fit();
  tray();
  if (m.kind === 'year') {
    // 来年は、妹が作った。ふるだけ
    $('tray').innerHTML = '<p>妹が作った、すごろく</p>';
    $('ask').hidden = true;
    $('roll').disabled = false;
  } else $('ask').hidden = false;
}
function title() {
  trip++;
  window.FirstHand?.hide();
  q = null;
  drag = null;
  app.dataset.screen = 'title';
  $('sheet').hidden = true;
  const i = next();
  $('goNote').textContent = done() ? (done() < STAGES.length ? `${i + 1}枚め` : 'もう一度') : '';
  const day = save.day?.date === today() ? save.day : null;
  $('dayNote').textContent = day?.won ? `${day.won}回めで勝った` : '';
}
const next = () => {
  const i = save.won.findIndex((n) => !n);
  return i < 0 ? 0 : i;
};
function open(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('button')?.focus({ preventScroll: true });
}
$('go').onclick = () => start({ kind: 'stage', i: next() });
$('goDaily').onclick = () => start({ kind: 'daily' });
$('goList').onclick = () => {
  open(
    `<h2 id="cardTitle">どの紙にする？</h2><div class="picks">${STAGES.map((_, i) => `<button data-i="${i}" ${i && !save.won[i - 1] && !save.won[i] ? 'disabled' : ''}>${i + 1}<small>${save.won[i] ? `${save.won[i]}回め` : i && !save.won[i - 1] ? 'まだ' : 'これから'}</small></button>`).join('')}${save.year ? '<button data-year>1年後</button>' : ''}</div><h3>ごはんだよ</h3><div class="picks">${MORE.map((_, i) => { const open = i ? save.more[i - 1] || save.more[i] : save.won[2]; return `<button data-m="${i}" ${open ? '' : 'disabled'}>${i + 1}<small>${save.more[i] ? `${save.more[i]}回め` : open ? 'これから' : i ? 'まだ' : '3のあと'}</small></button>`; }).join('')}</div><button class="btn" data-close>とじる</button>`,
  );
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => start({ kind: 'stage', i: Number(b.dataset.i) })));
  $('card').querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => start({ kind: 'more', i: Number(b.dataset.m) })));
  const y = $('card').querySelector('[data-year]');
  if (y) y.onclick = () => start({ kind: 'year' });
};
$('goHelp').onclick = () =>
  open(
    '<h2 id="cardTitle">遊び方</h2><ul><li>カードをぜんぶマスに貼って、「ふってみる」。妹が1番で、みんなの望みもかなって、全員があがれば勝ち。</li><li>人を押すと、その人の止まるマスが見えます。数字は、何回めの番か。休むと、1つとびます。</li><li>ふる順番は、上の人から。「1回休み」では、サイコロの目はへりません。あがりは、ぴったりでなくてもいい。</li><li>カードで動いた先にカードがあれば、それもはたらきます。「先頭とかわる」は、いちばん前の人と入れかわるだけ。同じマスに2人いれば、上に名前のある人と。</li><li>「みんな、ここへ」は、まだあがっていない全員が、そのマスへ来ます。前にいた人は、もどされます。</li><li>「ビリからの、1番」は、みんなが1回ずつふり終えたとき、いちどでもいちばんうしろにいればいい。</li><li>貼ったカードは、押すとはがれます。引けば、よそへ動かせます。</li><li>「部長に聞く」と、1枚貼ってくれます。1回ふったのと同じに数えます。</li></ul><button class="btn" data-close>とじる</button>',
  );
$('home').onclick = title;
$('roll').onclick = roll;
function mute() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  shown();
}
function shown() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = mute;
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (held >= 0) grab(-1);
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return mute();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const go = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (go) {
    e.preventDefault();
    const s = Number(document.activeElement?.dataset?.s ?? 0);
    let k = s;
    do k += go;
    while (q.fixed?.[k]);
    board.querySelector(`[data-s="${Math.max(1, Math.min(q.n - 1, k))}"]`)?.focus();
  }
  if (e.key === ' ' && !e.target.closest('button')) e.preventDefault();
  if ((e.key === 'r' || e.key === 'R') && !$('roll').disabled) roll();
});
shown();
title();
