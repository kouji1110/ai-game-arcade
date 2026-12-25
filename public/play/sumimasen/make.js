/**
 * じゃまする側の画面。人のカードを選び、廊下を押して置く。「歩かせる」と、急ぐ人がいちばん短い道を歩く。
 * 決まりは jama.js。はじめの画面・紙・音・記録は game.js から借りる。
 */
import { begin, step } from './logic.js';
import { CH, CW, at, paint, person, plant, cart, size } from './draw.js';
import { CARDS, FIRST, JAMA, SPOTS, aiPut, blame, fits, nextGoal, pack, praise, spent, stageOf, straight, wayOf } from './jama.js';
import { sfx } from './sound.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const cv = $('floor');
const c = cv.getContext('2d');
const PACE = 330;
const esc = (id) => `<b>${CARDS[id].full}</b>`;

export function maker({ still, save, keep, sheet, title, walk, post }) {
  let hall = JAMA[0];
  let put = []; // { c, x, y, side }
  let hold = -1; // 手に持っているカード
  let spot = { x: 1, y: 3 }; // キーボードで見ている場所
  let keys = false;
  let s = null;
  let was = null;
  let t0 = 0;
  let way = null; // 歩いているあいだの、のこりの道
  let state = 'put'; // put 置く / walk 歩いている / end 着いた
  let steps = 0;
  let trail = [];
  let live = 0; // いまの置き方で、急ぐ人が歩く歩数。0 は通れない
  let view = { k: 1, x: 0, y: 0, dpr: 1, side: 0 };

  const best = (h) => save.jama[h.id]?.n ?? 0;
  const ai = JAMA.map((h) => wayOf(h, aiPut(h) ?? [])?.length ?? 0);
  const aiOf = (h) => ai[JAMA.indexOf(h)];
  const say = (html) => {
    $('makeLine').innerHTML = html;
  };

  function layout() {
    const r = $('floorBox').getBoundingClientRect();
    if (!r.width || !s) return;
    const dpr = Math.min(2.5, devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.height * dpr);
    const z = size(s);
    const k = Math.min(r.width / (z.w + 28), r.height / z.h, 1.7);
    const x = (r.width - z.w * k) / 2;
    view = { k, x, y: r.height - z.h * k, dpr, side: x / k + 2 };
  }
  const reset = () => {
    s = was = begin(stageOf(hall, put));
    t0 = -9999;
  };

  /** 置き方が変わるたびに、すぐ数える。のびたら、その場で記録になる */
  function count() {
    const was0 = live;
    live = wayOf(hall, put)?.length ?? 0;
    trail = spent(hall, put);
    $('makeSteps').textContent = live ? String(live) : '×';
    const record = live > best(hall) && put.length > 0;
    if (record) {
      save.jama[hall.id] = { n: live, put: put.map((p) => ({ ...p })) };
      keep();
    }
    return { was0, record };
  }
  function news(before = '') {
    const { was0, record } = count();
    reset();
    look();
    const goal = nextGoal(hall, live);
    const aim = goal ? `つぎの目標は${goal}歩${goal === aiOf(hall) ? '（運営のAIの記録）' : ''}。` : '運営のAIの記録に追いついた！';
    if (!live) {
      const b = blame(hall, put);
      sfx.no();
      return say(`${before}<b>だれも通れない。</b>これは数えない。<br>${b ? `${esc(b.c)}をどけるか動かすと通れる。` : '2人いじょう動かさないと通れない。'}`);
    }
    const d = was0 ? live - was0 : 0;
    say(`${before}<b>${live}歩</b>${d > 0 ? `（${d}歩ふえた）` : d < 0 ? `（${-d}歩へった）` : was0 ? '（変わらない）' : ''}。${record && d > 0 ? '新記録。' : ''}<br>${aim}`);
  }

  function open(h, given = null) {
    const first = !given && !JAMA.some((q) => best(q)) && h === JAMA[0];
    hall = h;
    put = (given ?? save.jama[h.id]?.put ?? (first ? FIRST : [])).map((p) => ({ ...p }));
    state = 'put';
    hold = -1;
    live = 0;
    spot = { x: Math.min(1, h.w - 1), y: 3 };
    $('sheet').hidden = true;
    app.dataset.screen = 'make';
    $('makePlace').textContent = h.name;
    cards();
    toPut();
    if (first) say(`もう2人います。下からあと1人えらんで置く。<br><b>赤い字</b>は、急ぐ人がそこでつかう歩数。`);
    else news(h.say);
    layout();
  }
  function toPut() {
    state = 'put';
    way = null;
    reset();
    $('makePut').hidden = false;
    $('makeEnd').hidden = true;
    count();
    look();
  }

  /** 人のカード。絵は、廊下と同じ人 */
  function cards() {
    $('cards').innerHTML = CARDS.map((k, i) => (hall.off.includes(k.id) ? '' : `<button class="card" data-c="${i}"><canvas width="112" height="112" aria-hidden="true"></canvas><span>${k.name}</span></button>`)).join('');
    for (const b of $('cards').children) {
      const k = CARDS[Number(b.dataset.c)];
      const d = b.querySelector('canvas').getContext('2d');
      const z = k.kind === 'daisha' ? 0.82 : 1.25;
      d.setTransform(z, 0, 0, z, k.kind === 'daisha' ? 56 - (CW / 2) * z : 56, 104);
      if (k.kind === 'ueki') plant(d);
      else if (k.kind === 'daisha') cart(d, 0);
      else person(d, { kind: k.kind, back: k.up, small: k.kind === 'mane' ? 0.85 : 1 });
      b.onclick = () => pick(Number(b.dataset.c));
    }
  }
  function look() {
    for (const b of $('cards').children) {
      const i = Number(b.dataset.c);
      const on = put.some((p) => p.c === i);
      b.dataset.on = on ? '1' : '';
      b.setAttribute('aria-pressed', String(hold === i));
      b.setAttribute('aria-label', `${CARDS[i].full}。${CARDS[i].note}${on ? '。廊下にいる' : ''}`);
    }
    const mine = put.find((p) => p.c === hold);
    $('away').disabled = !mine;
    $('turn').disabled = !mine || CARDS[hold].kind !== 'yoke';
    $('walk').disabled = !put.length || !live;
    $('walk').textContent = '歩くのを見る';
  }
  function pick(i) {
    if (state !== 'put') return;
    hold = hold === i ? -1 : i;
    look();
    if (hold < 0) return say('');
    const there = put.some((p) => p.c === i);
    if (!there && put.length >= SPOTS) return say(`置けるのは${SPOTS}人まで。廊下のだれかを押して、どけてから。`);
    say(`${esc(i)}　${CARDS[i].note}。`);
  }
  function tapCell(x, y) {
    if (state !== 'put') return;
    const on = put.find((p) => p.y === y && (p.x === x || (CARDS[p.c].kind === 'daisha' && p.x + 1 === x)));
    if (on && on.c !== hold) {
      hold = on.c;
      sfx.step();
      look();
      say(`${esc(on.c)}　${CARDS[on.c].kind === 'yoke' ? '赤い矢印は、よけるほう。' : `${CARDS[on.c].note}。`}空いた所を押すと動く。`);
      return;
    }
    if (on && CARDS[hold].kind === 'yoke') return turn();
    if (hold < 0) return say(put.length < SPOTS ? '先に、下から人を選ぶ。' : '廊下の人を押すと、動かしたり、どけたりできる。');
    const mine = put.find((p) => p.c === hold);
    if (!mine && put.length >= SPOTS) return say(`置けるのは${SPOTS}人まで。`);
    // 台車は、押した所が右はしなら1つ左へ
    const x2 = CARDS[hold].kind === 'daisha' ? Math.min(x, hall.w - 2) : x;
    if (!fits(hall, put, hold, x2, y, hold)) {
      sfx.no();
      return say(y < 1 ? '急ぐ人のいる段には置けない。' : 'そこには置けない。');
    }
    if (mine) Object.assign(mine, { x: x2, y });
    else put.push({ c: hold, x: x2, y, side: 1 });
    // 置いたら手をはなす。つぎに押した所へ、同じ人が動いてしまわないように
    hold = -1;
    sfx.step();
    news();
  }
  function turn() {
    const p = put.find((q) => q.c === hold);
    if (!p) return;
    p.side = -p.side;
    sfx.step();
    news(`${p.side > 0 ? '右' : '左'}へよける。`);
  }
  function away() {
    put = put.filter((p) => p.c !== hold);
    sfx.step();
    hold = -1;
    news();
  }

  function go() {
    if (state !== 'put' || !put.length || !live) return;
    hold = -1;
    const found = wayOf(hall, put);
    $('makePut').hidden = true;
    reset();
    state = 'walk';
    steps = 0;
    way = [...found];
    $('makeSteps').textContent = '0';
    say('急ぐ人が、いちばん短い道を歩いています。');
    $('makeEnd').hidden = false;
    $('makeEnd').innerHTML = '<button class="btn" id="skip">最後まで飛ばす</button>';
    $('skip').onclick = () => {
      while (way.length) one();
      t0 = -9999;
      arrive();
    };
    layout();
    t0 = performance.now();
  }
  function one() {
    was = s;
    s = step(s, way.shift());
    steps += 1;
    $('makeSteps').textContent = String(steps);
  }
  const toEdit = () => {
    toPut();
    say('廊下の人を押すと、動かしたり、どけたりできる。');
    layout();
  };
  function arrive() {
    state = 'end';
    sfx.door();
    const b = blame(hall, put);
    const goal = nextGoal(hall, steps);
    say(`<b>${steps}歩かかりました。</b>${praise(steps - straight(hall))}<br>${b ? `${esc(b.c)}がいないと${b.n}歩。` : 'だれか1人ぬいても、同じ歩数で通れる。'}${goal ? `つぎの目標は${goal}歩。` : steps > aiOf(hall) ? '運営のAIの記録をこえた！' : '運営のAIの記録とならんだ！'}`);
    end([['ならべなおす', toEdit, 'main'], ['友だちに歩かせる', send], ['自分で歩く', () => walk(stageOf(hall, put, steps + 2), { own: () => open(hall, put) })], ['ほかの廊下', halls]]);
    let image = null;
    try {
      image = photo();
    } catch {
      /* 絵なしで送る */
    }
    post(`あっ、すみません（じゃまする側・${hall.name}）\n人を${put.length}人おいて、トイレまで${steps}歩かけさせました。\nだれもいなければ${straight(hall)}歩です。`, image);
  }
  function end(list) {
    $('makeEnd').hidden = false;
    $('makeEnd').innerHTML = list.map(([name, , main], i) => `<button class="btn ${main ?? ''}" data-i="${i}">${name}</button>`).join('');
    for (const b of $('makeEnd').children) b.onclick = list[Number(b.dataset.i)][1];
    layout();
    $('makeEnd').firstElementChild.focus({ preventScroll: true });
  }
  async function send() {
    const url = `${new URL('../../games/sumimasen/', location.href).href.replace(/[?#].*$/, '')}${pack(hall, put)}`;
    const text = `廊下をつくりました。急いでトイレまで歩いてください。いちばん短い道は${steps}歩です。`;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      say('<b>リンクをコピーしました。</b>開いた人は、この廊下を歩くことになります。');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      sheet('<h2 id="cardTitle">このリンクを送る</h2><p><input id="roukaUrl" readonly aria-label="送るリンク" /></p>');
      $('roukaUrl').value = url;
      $('roukaUrl').select();
    }
  }
  function photo() {
    const p = document.createElement('canvas');
    p.width = 1280;
    p.height = 800;
    const d = p.getContext('2d');
    const z = begin(stageOf(hall, put));
    const { w, h } = size(z);
    const k = 800 / h;
    d.setTransform(k, 0, 0, k, (1280 - w * k) / 2, 0);
    paint(d, z, z, 1, { side: 700, look: hall.look, arrows: true });
    return p.toDataURL('image/jpeg', 0.86);
  }

  function halls() {
    sheet(`<h2 id="cardTitle">じゃまする廊下</h2><p>人を3人おいて、トイレへ急ぐ人をできるだけ長く歩かせます。急ぐ人は、いつもいちばん短い道を知っています。</p><div class="halls wideHalls">${JAMA.map((h, i) => `<button data-j="${i}" class="${best(h) ? 'done' : ''}">${h.name}<small>${best(h) ? `${best(h)}歩` : `だれもいなければ${straight(h)}歩`}・AIの記録 ${ai[i]}歩</small></button>`).join('')}</div>`);
    for (const b of $('card').querySelectorAll('[data-j]')) b.onclick = () => open(JAMA[Number(b.dataset.j)]);
  }

  function frame(now) {
    if (!s) return;
    let t = 1;
    if (state === 'walk') {
      const pace = still ? 1 : PACE;
      t = Math.min(1, (now - t0) / (pace * 0.62));
      if (now - t0 >= (still ? 420 : PACE)) {
        if (way.length) {
          one();
          sfx.step();
          t0 = now;
          t = still ? 1 : 0;
        } else arrive();
      }
    }
    const { k, x, y, dpr, side } = view;
    c.setTransform(k * dpr, 0, 0, k * dpr, x * dpr, y * dpr);
    const cells = [];
    if (state === 'put' && hold >= 0 && (put.length < SPOTS || put.some((p) => p.c === hold))) for (let cy = 1; cy < hall.h; cy += 1) for (let cx = 0; cx < hall.w; cx += 1) if (fits(hall, put, hold, Math.min(cx, CARDS[hold].kind === 'daisha' ? hall.w - 2 : cx), cy, hold)) cells.push({ x: cx, y: cy });
    const mine = state === 'put' ? put.find((p) => p.c === hold) : null;
    paint(c, was, s, Math.max(0, t), { side, look: hall.look, arrows: state !== 'walk', cells, trail: state === 'put' ? trail : [], pick: mine ? { ...mine, wide: CARDS[mine.c].kind === 'daisha' ? 2 : 1 } : null, cursor: keys && state === 'put' ? spot : null });
  }

  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state !== 'put') return;
    keys = false;
    const r = cv.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left - view.x) / view.k / CW);
    const [, foot] = at(s, 0, 0);
    const y = Math.floor((foot + 14 - (e.clientY - r.top - view.y) / view.k) / CH);
    if (x >= 0 && x < hall.w && y < hall.h) tapCell(x, Math.max(0, y));
  });
  function key(e) {
    if (e.key === 'Escape') return title();
    if (document.activeElement !== cv || state !== 'put') return;
    const m = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (m) {
      e.preventDefault();
      keys = true;
      spot = { x: Math.max(0, Math.min(hall.w - 1, spot.x + m[0])), y: Math.max(1, Math.min(hall.h - 1, spot.y + m[1])) };
      const p = put.find((q) => q.x === spot.x && q.y === spot.y);
      $('live').textContent = `${spot.y}段目、左から${spot.x + 1}列目${p ? `、${CARDS[p.c].full}` : ''}`;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      keys = true;
      tapCell(spot.x, spot.y);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      away();
    }
  }
  $('turn').onclick = turn;
  $('away').onclick = away;
  $('walk').onclick = go;
  $('makeHome').onclick = title;
  $('makeList').onclick = halls;
  return { frame, layout, key, halls, start: () => (JAMA.some((h) => best(h)) ? halls() : open(JAMA[0])), total: () => JAMA.reduce((a, h) => a + best(h), 0), stop: () => { state = 'put'; way = null; } };
}
