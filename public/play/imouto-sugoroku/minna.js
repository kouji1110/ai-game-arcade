/*
 * みんなですごろく: 1台をまわして貼り、まん中に置いて遊ぶ。決まりは minna-logic.js
 */
import { cardWord } from './logic.js';
import { CARD, HUE, die, layout, piece, sign } from './draw.js';
import { photo } from './photo.js';
import { sfx } from './sound.js';
import { CRY, NAMES } from './words.js';
import { CELLS, EACH, HABIT, SEATS, awards, begin, cardOn, choose, hand, landing, lay, layAll, move, over } from './minna-logic.js';

const $ = (id) => document.getElementById(id);
const KEY = 'imouto-sugoroku:minna';
const HOW = { hito: '人', kage: 'おまかせ', nai: 'いない' };
const roll6 = () => 1 + Math.floor(Math.random() * 6);

export function minna({ app, still, title, open, read, write }) {
  const root = $('minna');
  const mat = $('mat');
  const board = $('mboard');
  const foot = $('mfoot');
  const cover = $('hand-over');
  const old = read(KEY);
  const seat = Object.fromEntries(SEATS.map((w) => [w, HOW[old?.[w]] ? old[w] : { imo: 'hito', ani: 'hito', bucho: 'kage' }[w] ?? 'nai']));
  let g = null;
  let geo = null;
  let trip = 0; // ほかの画面へ行ったら、とちゅうの動きをやめる
  let laying = null; // 貼っている人: { i, cards: [{ c, s }], held }
  let aim = []; // 2つの目で着くマス
  let shown = []; // こまの、見えているマス

  const phase = (p) => (root.dataset.phase = p);
  const wait = (ms) => new Promise((ok) => setTimeout(ok, still ? Math.min(ms, 500) : ms));
  const name = (i) => NAMES[g.who[i]];
  const human = (i) => seat[g.who[i]] === 'hito';

  /* ---- だれが遊ぶ？ ---- */
  function seats() {
    trip++;
    sfx.wake();
    app.dataset.screen = 'minna';
    phase('seats');
    cover.hidden = true;
    $('minnaWhere').textContent = 'だれが遊ぶ？';
    $('seats').innerHTML = SEATS.map(
      (w) => `<div class="seat" data-w="${w}" style="--pc:${HUE[w]}">${piece(w)}<div class="who"><b>${NAMES[w]}</b><small></small></div><div class="how" role="group" aria-label="${NAMES[w]}">${Object.entries(HOW).map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('')}</div></div>`,
    ).join('');
    foot.innerHTML = '<p class="hint"></p><button class="btn main" id="minnaGo">カードをくばる</button>';
    $('minnaGo').onclick = deal;
    look();
  }
  function look() {
    for (const el of $('seats').children) {
      const k = seat[el.dataset.w];
      el.dataset.how = k;
      el.querySelector('small').textContent = k === 'kage' ? HABIT[el.dataset.w] : '';
      el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    }
    const all = SEATS.filter((w) => seat[w] !== 'nai').length;
    const men = SEATS.filter((w) => seat[w] === 'hito').length;
    const ok = all > 1 && men > 0;
    foot.querySelector('.hint').textContent = !men ? '「人」を1人えらんでください' : all < 2 ? 'あと1人いります' : `1人${EACH[all]}枚ずつこっそり貼ります`;
    $('minnaGo').disabled = !ok;
  }
  $('seats').onclick = (e) => {
    const b = e.target.closest('.how button');
    if (!b) return;
    seat[b.closest('.seat').dataset.w] = b.dataset.k;
    write(KEY, seat);
    look();
  };

  /* ---- 貼る ---- */
  function deal() {
    trip++;
    // ふる順は、くじ引き
    const who = SEATS.filter((w) => seat[w] !== 'nai').map((w) => [Math.random(), w]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    g = begin(who);
    shown = who.map(() => 0);
    aim = [];
    laying = null;
    const each = EACH[who.length];
    who.forEach((_, i) => human(i) || layAll(g, i, hand(each, Math.random), Math.random));
    next(-1);
  }
  function next(last) {
    const i = g.who.findIndex((_, k) => k > last && human(k));
    if (i < 0) return ready();
    laying = { i, held: 0, cards: hand(EACH[g.who.length], Math.random).map((c) => ({ c, s: 0 })) };
    phase('lay');
    $('minnaWhere').textContent = `${name(i)}が貼る`;
    if (g.who.filter((_, k) => human(k)).length > 1) return pass(i);
    show();
  }
  function pass(i) {
    root.classList.add('hidden-mat');
    cover.hidden = false;
    cover.style.setProperty('--pc', HUE[g.who[i]]);
    cover.innerHTML = `${piece(g.who[i])}<h2>${name(i)}にわたす</h2><p>ほかの人はあっちを見ていて。</p><button class="btn main">わたしが${name(i)}</button>`;
    const b = cover.querySelector('button');
    b.onclick = () => {
      cover.hidden = true;
      show();
    };
    b.focus({ preventScroll: true });
  }
  function show() {
    root.classList.remove('hidden-mat');
    fit();
    tray();
  }
  function tray() {
    const left = laying.cards.map((x, k) => [x, k]).filter(([x]) => !x.s);
    if (laying.held < 0 || laying.cards[laying.held].s) laying.held = left[0]?.[1] ?? -1;
    foot.innerHTML = left.length
      ? `<p class="hint">${laying.cards.some((x) => x.s) ? 'マスを押すと、貼る' : 'ふまれるのは、どこ？　マスを押すと、貼る'}</p><div class="mtray">${left.map(([x, k]) => `<button class="paste${k === laying.held ? ' held' : ''}" data-c="${k}" data-k="${x.c[0]}" aria-pressed="${k === laying.held}" aria-label="カード ${cardWord(x.c)}" style="--cc:${CARD[x.c[0]]};--r:${((k * 5) % 7) - 3}deg">${sign(x.c)}</button>`).join('')}</div>`
      : `<p class="hint">自分のカードの場所をおぼえておく。</p><button class="btn main" id="minnaTurn">うらがえす</button>`;
    root.classList.toggle('aim', left.length > 0);
    const done = $('minnaTurn');
    if (done) {
      done.onclick = () => {
        for (const x of laying.cards) lay(g, laying.i, x.c, x.s);
        const { i } = laying;
        laying = null;
        sfx.card('b');
        next(i);
      };
      done.focus({ preventScroll: true });
    }
  }
  foot.addEventListener('click', (e) => {
    const b = e.target.closest('.mtray .paste');
    if (!b || !laying) return;
    laying.held = Number(b.dataset.c);
    sfx.peel();
    tray();
  });
  board.onclick = (e) => {
    const b = e.target.closest('.square');
    if (!b) return;
    const s = Number(b.dataset.s);
    if (laying) {
      const mine = laying.cards.find((x) => x.s === s);
      if (mine) {
        mine.s = 0;
        laying.held = laying.cards.indexOf(mine);
        sfx.peel();
      } else if (laying.held < 0 || s < 1 || s >= g.n) return;
      else if (cardOn(g, s)) return say(geo.at[s], 'もうだれかが貼った');
      else {
        laying.cards[laying.held].s = s;
        sfx.stick();
      }
      paper();
      tray();
      if (laying.cards.some((x) => !x.s)) board.querySelector(`[data-s="${s}"]`)?.focus({ preventScroll: true });
      return;
    }
    // 着くマスを押しても、選べる
    const k = aim.indexOf(s);
    if (k >= 0) foot.querySelector(`[data-die="${k}"]`)?.click();
  };

  /* ---- 紙 ---- */
  function fit() {
    if (!g || app.dataset.screen !== 'minna' || root.dataset.phase === 'seats') return;
    const box = mat.getBoundingClientRect();
    geo = layout(box.width, box.height, CELLS + 1);
    Object.assign(board.style, { width: `${geo.W}px`, height: `${geo.H}px`, left: `${(box.width - geo.W) / 2}px`, top: `${(box.height - geo.H) / 2}px` });
    board.style.setProperty('--s', `${geo.s * 0.86}px`);
    paper();
  }
  addEventListener('resize', fit);
  const back = '<div class="paste back"><b>？</b></div>';
  const face = (c, k, by) => `<div class="paste" data-k="${c[0]}" style="--cc:${CARD[c[0]]};--r:${((k * 37) % 9) - 4}deg">${sign(c)}</div>${by >= 0 ? `<span class="by">${piece(g.who[by])}</span>` : ''}`;
  function paper() {
    if (!geo) return;
    const squares = geo.at.map((p, k) => {
      const end = k === 0 ? 'ふりだし' : k === g.n ? 'あがり' : '';
      const mine = laying?.cards.find((x) => x.s === k);
      const card = end ? null : cardOn(g, k);
      const inner = end || (mine ? face(mine.c, k, -1) : card ? (card.open ? face(card.c, k, card.by) : back) : '');
      const word = end || `${k}マスめ${mine ? `。${cardWord(mine.c)}。押すと、はがす` : card ? (card.open ? `。${cardWord(card.c)}` : '。うらがえしのカード') : ''}`;
      const to = aim.indexOf(k);
      return `<button class="square ${k === 0 ? 'start' : end ? 'goal' : ''}${mine || card ? ' full' : ''}${to >= 0 ? ' to' : ''}" data-s="${k}" aria-label="${word}" ${laying && !end ? '' : 'tabindex="-1"'} style="left:${p.x}px;top:${p.y}px;margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2)">${inner}${end ? '' : inner ? `<u>${k}</u>` : `<em>${k}</em>`}</button>`;
    });
    const line = geo.at.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
    board.innerHTML = `<svg><path d="${line}" fill="none" stroke="#20310f" stroke-width="${geo.s * 0.1}" stroke-linejoin="round" stroke-linecap="round" opacity=".28"/></svg>${squares.join('')}${g.who.map((w, i) => `<div class="token" data-i="${i}">${piece(w)}</div>`).join('')}`;
    settle();
  }
  function stand(i) {
    const same = shown.map((p, j) => (p === shown[i] ? j : -1)).filter((j) => j >= 0);
    const j = same.indexOf(i);
    const n = same.length;
    const off = n < 2 ? 0 : (j - (n - 1) / 2) * geo.s * Math.min(0.32, 0.8 / n);
    return { x: geo.at[shown[i]].x + off, y: geo.at[shown[i]].y + (n > 2 && j % 2 ? geo.s * 0.16 : 0) - geo.s * 0.06 };
  }
  const token = (i) => board.querySelector(`.token[data-i="${i}"]`);
  const settle = () => g.who.forEach((_, i) => ((p) => (token(i).style.transform = `translate(${p.x}px,${p.y}px)`))(stand(i)));
  async function hop(list, ms, high) {
    // 着いた先へ、弧をえがいて
    await Promise.all(
      list.map(([i, to]) => {
        const a = stand(i);
        shown[i] = to;
        const b = stand(i);
        const el = token(i);
        if (!el || still) return null;
        const mid = `translate(${(a.x + b.x) / 2}px,${(a.y + b.y) / 2 - high * geo.s}px)`;
        const run = el.animate([{ transform: `translate(${a.x}px,${a.y}px)` }, { transform: mid }, { transform: `translate(${b.x}px,${b.y}px)` }], { duration: ms, easing: 'ease-in-out' });
        return Promise.race([run.finished.catch(() => {}), wait(ms + 300)]);
      }),
    );
    settle();
  }
  let bubble = null;
  let bubbleTimer = 0;
  function say(p, text) {
    bubble?.remove();
    clearTimeout(bubbleTimer);
    if (!text) return;
    bubble = document.createElement('div');
    bubble.className = 'say';
    bubble.textContent = text;
    board.append(bubble);
    const w = bubble.offsetWidth;
    const h = bubble.offsetHeight;
    bubble.style.left = `${Math.max(4, Math.min(geo.W - w - 4, p.x - w / 2))}px`;
    bubble.style.top = `${p.y - geo.s * 0.5 - h < -14 ? p.y + geo.s * 0.45 : p.y - geo.s * 0.5 - h}px`;
    bubbleTimer = setTimeout(() => bubble?.remove(), 1900);
  }

  /* ---- 上の列: だれの番か ---- */
  function row(now = -1) {
    $('row').innerHTML = g.who.map((w, i) => `<span class="man${i === now ? ' now' : ''}${g.rank[i] ? ' in' : ''}${g.rank[i] === 1 ? ' first' : ''}" style="--pc:${HUE[w]}">${piece(w)}<b>${g.rank[i] ? `${g.rank[i]}番` : g.rest[i] ? '休み' : NAMES[w]}</b></span>`).join('');
  }

  /* ---- 遊ぶ ---- */
  function ready() {
    laying = null;
    phase('go');
    root.classList.remove('hidden-mat', 'aim');
    $('minnaWhere').textContent = 'みんなですごろく';
    row();
    foot.innerHTML = `<h2>${name(0)}から</h2><p class="hint">スマホをまん中に置いて、みんなで見ます。</p><button class="btn main" id="minnaStart">はじめる</button>`;
    fit();
    const b = $('minnaStart');
    b.onclick = play;
    b.focus({ preventScroll: true });
  }
  const seen = (k) => {
    const c = cardOn(g, k);
    return k === g.n ? 'あがり' : !c ? `${k}のマス` : c.open ? cardWord(c.c) : `${k}の？をめくる`;
  };
  /** 2つの目を出して、選ばせる */
  function ask(i) {
    const dice = [roll6(), roll6()];
    aim = dice.map((d) => landing(g, i, d));
    paper();
    const mine = human(i);
    foot.innerHTML = `<h2><span class="now">${piece(g.who[i])}</span>${name(i)}の番</h2><div class="dice2">${(aim[0] === aim[1] ? dice.slice(0, 1) : dice).map((d, k) => `<button data-die="${k}" ${mine ? '' : 'disabled'} aria-label="${d} 進む。${seen(aim[k])}">${aim[0] === aim[1] ? `<i>${dice.map(die).join('')}</i>` : die(d)}<span>${seen(aim[k])}</span></button>`).join('')}</div>`;
    sfx.dice();
    $('live').textContent = `${name(i)}の番。${dice.join('と')}`;
    const me = trip;
    return new Promise((ok) => {
      const take = (k) => {
        foot.querySelectorAll('[data-die]').forEach((b, j) => {
          b.disabled = true;
          b.classList.toggle('left', j !== k);
        });
        aim = [aim[k]];
        paper();
        ok(dice[k]);
      };
      if (mine) {
        foot.querySelectorAll('[data-die]').forEach((b) => (b.onclick = () => take(Number(b.dataset.die))));
        foot.querySelector('[data-die]').focus({ preventScroll: true });
      } else wait(1000).then(() => me === trip && take(aim[0] === aim[1] ? 0 : choose(g, i, dice)));
    });
  }
  async function play() {
    const me = ++trip;
    for (let i = 0; !over(g); i = (i + 1) % g.who.length) {
      if (g.rank[i]) continue;
      row(i);
      if (g.rest[i]) {
        g.rest[i] = false;
        say(stand(i), g.who[i] === 'bucho' ? 'ぐう' : '休み');
        foot.innerHTML = `<h2><span class="now">${piece(g.who[i])}</span>${name(i)}は1回休み</h2>`;
        await wait(1000);
        if (me !== trip) return;
        continue;
      }
      const roll = await ask(i);
      if (me !== trip) return;
      await wait(human(i) ? 120 : 450);
      const steps = move(g, i, roll);
      for (const st of steps) {
        if (me !== trip) return;
        if (st.by === 'roll') {
          for (let k = st.from + 1; k <= st.to; k++) {
            await hop([[i, k]], 150, 0.3);
            if (me !== trip) return;
            sfx.step(k);
          }
          continue;
        }
        await flip(i, st, me);
      }
      if (me !== trip) return;
      aim = [];
      paper();
      if (g.rank[i]) {
        row(i);
        say(stand(i), g.rank[i] === 1 ? CRY[g.who[i]].up : `${g.rank[i]}番`);
        sfx.up(g.rank[i]);
        await wait(1100);
      }
      await wait(250);
      if (me !== trip) return;
    }
    finish();
  }
  /** カードをふんだ */
  async function flip(i, st, me) {
    const k = st.by[0];
    const el = board.querySelector(`[data-s="${st.card.s}"]`);
    el.querySelectorAll('.paste, .by').forEach((x) => x.remove());
    el.insertAdjacentHTML('afterbegin', face(st.card.c, st.card.s, st.card.by));
    el.classList.add('hit');
    sfx.card(k);
    const whose = st.card.by === i ? '自分' : name(st.card.by);
    foot.innerHTML = `<h2><span class="now">${piece(g.who[i])}</span>${cardWord(st.by)}</h2><p class="hint">${st.fresh ? `貼ったのは${whose}${st.card.by === i ? '。' : '！'}` : `${whose}のカード。2回めなので、はがれる`}</p>`;
    $('live').textContent = `${name(i)}、${cardWord(st.by)}。貼ったのは${whose}`;
    say(stand(i), k === 'x' && st.other < 0 ? 'もう先頭' : k === 'w' && !st.came.length ? 'もういるよ' : k === 'm' && !st.turned ? 'もう、ぜんぶ見えてる' : k === 'q' && st.sticker < 0 ? '貼った人は、もどれない' : k === 'q' && st.sticker === i ? 'わたしが貼ったんだった' : CRY[g.who[i]][k]);
    await wait(st.fresh ? 1500 : 1000);
    if (me !== trip) return;
    say(null, '');
    if (k === 'm') {
      paper();
      await wait(900);
    } else if (k === 'q') {
      if (st.sticker >= 0) await hop([[st.sticker, g.at[st.sticker]]], 560, 0.5);
    } else if (st.came?.length) await hop(st.came.map(([j]) => [j, st.to]), 560, 0.6);
    else if (k === 'x' && st.other >= 0) await hop([[i, st.to], [st.other, st.from]], 560, 0.5);
    else if (st.from !== st.to) await hop([[i, st.to]], 480, k === 'f' ? 0.7 : 0.4);
  }

  function finish() {
    phase('end');
    // のこったカードも、ぜんぶ表に
    for (const c of g.cards) c.open = true;
    aim = [];
    row();
    paper();
    sfx.win();
    const order = g.who.map((w, i) => [w, g.rank[i]]).sort((a, b) => a[1] - b[1]);
    const first = NAMES[order[0][0]];
    const lines = awards(g, name, cardWord);
    foot.innerHTML = `<h2>${first}が1番！</h2><p class="hint">${lines.join('<br>')}</p><div class="pair"><button class="btn" id="minnaSeats">人をかえる</button><button class="btn main" id="minnaAgain">もう1回</button></div>`;
    $('minnaSeats').onclick = seats;
    $('minnaAgain').onclick = deal;
    $('live').textContent = `${first}が1番。${lines.join('')}`;
    fit();
    tell(order, first, lines);
  }
  async function tell(order, first, lines) {
    const text = `みんなですごろく\n${order.map(([w, n]) => `${n}番 ${NAMES[w]}`).join('・')}\n${lines[0]}`;
    let image;
    try {
      image = await photo(order, 'いちばん！', [[`${first}が1番！`, 72, '#20310f'], ['みんなですごろく', 46, '#8a3d00']]);
    } catch {
      image = undefined;
    }
    try {
      parent.postMessage({ type: 'arcade:result', slug: 'imouto-sugoroku', text, ...(image ? { image } : {}) }, location.origin);
    } catch {
      /* ひとりで開いているとき */
    }
  }

  function leave() {
    if (root.dataset.phase === 'seats' || root.dataset.phase === 'end') return gone();
    open('<h2 id="cardTitle">やめますか？</h2><p>貼ったカードはなくなります。</p><button class="btn" id="minnaStop">やめる</button><button class="btn" data-close>つづける</button>');
    $('minnaStop').onclick = gone;
  }
  function gone() {
    trip++;
    title();
  }
  $('minnaHome').onclick = leave;
  return { seats, leave };
}
