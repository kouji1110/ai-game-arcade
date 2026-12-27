// 絵で作る: the drawing pad, and 「みんなで」, where two secret drawings become one piece of wood and everybody guesses its shadows.
import { blockOf } from './moji.js';
import { blank, fill, inkOf, LEAST, cleanTopic, LONGEST, offer, OWN, PEOPLE, roundsFor, rowsOf, SIDE, SPIN, stroke, threeOf, winners, award, yawAt } from './e.js';
import { PICTURES } from './pictures.js';

const DRAW = 45;
const MORE = 20;
/** 一度に見せる木は、ばらばらのほう（few）。答えが形から読めないように。 */
const seedOf = (pads) => [...pads[0], ...pads[1]].reduce((n, v, i) => (v ? (n * 131 + i) % 1000003 : n), 7);

const path = (rows) => rows.map((r, y) => [...r].map((c, x) => (c === '#' ? `M${x} ${y}h1.04v1.04h-1.04z` : '')).join('')).join('');
const pic = (rows, name = '') => `<svg viewBox="-1 -1 ${rows[0].length + 2} ${rows.length + 2}" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}><path d="${path(rows)}"/></svg>`;
const face = (i) => pic(PICTURES[PEOPLE[i][0]].rows);
/** What somebody typed goes into the page only through here. */
const esc = (t) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nameOf = (i) => PEOPLE[i][1];

export function createE({ $, view, play, go, say, calm, show, look, done, home }) {
  const box = $('kaku');
  const body = $('ateBody');
  const e = { on: false, free: false };
  let timer = 0;
  let party = null; // { n, rounds, at, points, used, works, now }

  const html = (at, text, on = {}) => {
    at.innerHTML = text;
    for (const [id, fn] of Object.entries(on)) at.querySelector(`[data-do='${id}']`)?.addEventListener('click', fn);
  };
  const page = (text, on) => {
    clearInterval(timer);
    html(box, text, on);
    go('kaku');
    box.querySelector('.btn.main')?.focus({ preventScroll: true });
  };

  /* ---------- 絵をかく板 ---------- */
  /** what: the words over the pad. limit: seconds, or 0. */
  function pad({ what, side, start, limit = 0, ok = 'できた' }) {
    return new Promise((ready) => {
      let cells = start ? Uint8Array.from(start) : blank();
      const past = [];
      let tool = 'pen';
      page(
        `<div class="k-head"><p class="k-what">${what}</p>${limit ? '<div class="k-time" aria-hidden="true"><i></i></div>' : ''}</div>
        <div class="k-pad ${side ? 'is-right' : 'is-left'}"><canvas aria-label="絵をかく所"></canvas></div>
        <p class="k-say" role="status" aria-live="polite">なぞってかく</p>
        <div class="k-tools"><div class="seg" role="group" aria-label="道具"><button data-tool="pen" aria-pressed="true">ペン</button><button data-tool="fill" aria-pressed="false">中をぬる</button><button data-tool="rub" aria-pressed="false">消す</button></div></div>
        <div class="row"><button class="btn" data-do="back">もどす</button><button class="btn main" data-do="ok">${ok}</button></div>`,
        {
          back() {
            if (!past.length) return;
            cells = past.pop();
            play('undo');
            paint();
          },
          ok: () => finish(),
        },
      );
      const cv = box.querySelector('canvas');
      const line = box.querySelector('.k-say');
      const g = cv.getContext('2d');
      const hint = (t) => (line.textContent = t);
      function paint() {
        const r = cv.getBoundingClientRect();
        const dpr = Math.min(3, devicePixelRatio || 1);
        const px = Math.max(1, Math.round(r.width * dpr));
        if (cv.width !== px) cv.width = cv.height = px;
        const q = px / SIDE;
        g.clearRect(0, 0, px, px);
        g.strokeStyle = 'rgb(138 122 99 / 0.28)';
        g.lineWidth = 1;
        g.beginPath();
        for (let k = 1; k < SIDE; k++) {
          g.moveTo(k * q, 0);
          g.lineTo(k * q, px);
          g.moveTo(0, k * q);
          g.lineTo(px, k * q);
        }
        g.stroke();
        g.fillStyle = '#1a1714';
        g.beginPath();
        cells.forEach((v, i) => v && g.rect((i % SIDE) * q - 0.3, Math.floor(i / SIDE) * q - 0.3, q + 0.6, q + 0.6));
        g.fill();
      }
      const fit = new ResizeObserver(() => (cv.isConnected ? paint() : fit.disconnect()));
      fit.observe(cv);
      for (const b of box.querySelectorAll('[data-tool]'))
        b.addEventListener('click', () => {
          tool = b.dataset.tool;
          for (const o of box.querySelectorAll('[data-tool]')) o.setAttribute('aria-pressed', String(o === b));
          hint({ pen: 'なぞってかく', fill: '線でかこんだ中を押す', rub: 'なぞって消す' }[tool]);
        });
      let last = null;
      const at = (ev) => {
        const r = cv.getBoundingClientRect();
        return [((ev.clientX - r.left) / r.width) * SIDE, ((ev.clientY - r.top) / r.height) * SIDE];
      };
      const to = ([x, y]) => {
        stroke(cells, last[0], last[1], x, y, tool === 'rub' ? 1.1 : 0.95, tool === 'rub' ? 0 : 1);
        last = [x, y];
        paint();
      };
      cv.addEventListener('pointerdown', (ev) => {
        if (last) return;
        ev.preventDefault();
        past.push(Uint8Array.from(cells));
        if (past.length > 60) past.shift();
        const p = at(ev);
        if (tool === 'fill') {
          const [x, y] = p.map((v) => Math.max(0, Math.min(SIDE - 1, Math.floor(v))));
          if (fill(cells, x, y)) play('glue');
          else {
            past.pop();
            play('no');
            hint(cells[y * SIDE + x] ? '白い所を押すと、中がぬれます' : '線にすき間があります。とじると中をぬれます');
          }
          return paint();
        }
        try {
          cv.setPointerCapture(ev.pointerId);
        } catch {
          /* 作りものの操作では捕まえられない */
        }
        last = p;
        to(p);
      });
      cv.addEventListener('pointermove', (ev) => {
        if (last) for (const one of ev.getCoalescedEvents?.() ?? [ev]) to(at(one));
      });
      for (const end of ['pointerup', 'pointercancel']) cv.addEventListener(end, () => (last = null));

      function finish(late) {
        if (!rowsOf(cells)) {
          if (late) until = performance.now() + MORE * 1000;
          play('no');
          return hint(late ? `もう${MORE}秒だけ。大きくかいてください` : inkOf(cells) < LEAST ? 'まだ小さすぎます。大きくかいてください' : '');
        }
        clearInterval(timer);
        fit.disconnect();
        play('done');
        ready(cells);
      }
      let until = performance.now() + limit * 1000;
      if (limit) {
        const bar = box.querySelector('.k-time i');
        timer = setInterval(() => {
          const left = Math.max(0, (until - performance.now()) / 1000);
          bar.style.width = `${Math.min(100, (left / limit) * 100)}%`;
          bar.classList.toggle('is-low', left < 10);
          if (!left) finish(true);
        }, 200);
      }
    });
  }

  /** ひとりで、または返事に。前と横を1枚ずつかいて、木にする。 */
  e.solo = async (had = null) => {
    party = null;
    e.on = true;
    $('name').textContent = '絵で作る';
    const a = await pad({ what: '左の壁にうつす絵', side: 0, start: had?.[0], ok: 'つぎは右' });
    const b = await pad({ what: '右の壁にうつす絵', side: 1, start: had?.[1], ok: '木にする' });
    if (e.on) look([a, b]);
  };

  /* ---------- みんなで ---------- */
  e.party = () => {
    e.on = true;
    e.free = false;
    party = null;
    $('name').textContent = 'みんなで';
    page(
      `<div class="k-rule"><h2>2人の絵が<br />1つの木になる</h2>
      <ol><li>2人が1枚ずつ、こっそり絵をかきます。</li><li>木がばらばらのまま回りだします。だんだん影がそろいます。</li><li>分かったら、だれでも早い者勝ち。かいた2人も、相手の絵を当てられます。</li></ol></div>
      <p class="k-ask">何人で遊びますか</p>
      <div class="k-count">${[2, 3, 4, 5, 6].map((n) => `<button class="btn" data-n="${n}">${n}人</button>`).join('')}</div>`,
    );
    for (const b of box.querySelectorAll('[data-n]')) b.addEventListener('click', () => people(Number(b.dataset.n)));
  };
  function people(n) {
    party = { n, rounds: roundsFor(n), at: 0, points: Array(n).fill(0), used: new Set(), written: [], works: [], now: null };
    page(
      `<p class="k-ask">だれがどの影か決めます</p>
      <div class="k-faces">${Array.from({ length: n }, (_, i) => `<div>${face(i)}<b>${nameOf(i)}の人</b></div>`).join('')}</div>
      <p class="k-note">${party.rounds.length}回あります。だいたい${Math.round((party.rounds.length * 130) / 60)}分です。</p>
      <div class="row"><button class="btn" data-do="own">お題も自分たちで</button><button class="btn main" data-do="go">はじめる</button></div>`,
      { go: round, own: write },
    );
  }
  /** お題を自分たちで: スマホを回して、1人ずつこっそり書く。書いた人には、そのお題は回らない。 */
  async function write() {
    const game = party;
    const tips = ['家にあるもの', 'この中のだれかの持ち物', 'きょう見たもの'];
    for (let who = 0; who < game.n; who++) {
      await new Promise((me) =>
        page(
          `<div class="k-hand">${face(who)}<h2>${nameOf(who)}の人へ</h2><p>スマホをわたしてください。<br />ほかの人は見ないで。</p></div>
          <div class="row"><button class="btn main" data-do="me">${nameOf(who)}の人です</button></div>`,
          { me },
        ),
      );
      if (party !== game) return;
      play('pick');
      await new Promise((next) => {
        page(
          `<form class="k-write"><p class="k-ask">かかせたいものは？<br /><small>影だけで当てるので、形のあるものを。1つでもいい</small></p>
          ${tips.map((t, i) => `<input type="text" maxlength="${LONGEST}" autocomplete="off" spellcheck="false" enterkeyhint="${i < OWN - 1 ? 'next' : 'done'}" placeholder="${t}" aria-label="お題${i + 1}" />`).join('')}
          <p class="k-say" role="status" aria-live="polite"></p>
          <button class="btn main">書けた</button></form>`,
        );
        const form = box.querySelector('form');
        const all = [...form.querySelectorAll('input')];
        all[0].focus({ preventScroll: true });
        form.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const empty = all[all.indexOf(document.activeElement) + 1];
          if (all.includes(document.activeElement) && empty && !empty.value && document.activeElement.value) return empty.focus();
          const words = all.map((x) => cleanTopic(x.value)).filter(Boolean);
          if (!words.length) {
            play('no');
            form.querySelector('.k-say').textContent = '1つは書いてください';
            return;
          }
          // 前の人と同じ言葉でも、だまって受けとる（言うと、前の人のお題が分かってしまう）
          for (const word of words) if (!game.written.some((w) => w.word === word)) game.written.push({ word, by: who });
          document.activeElement?.blur();
          next();
        });
      });
      if (party !== game) return;
    }
    page(
      `<div class="k-hand"><h2>そろいました</h2><p>だれのお題が、だれに回るかは、<br />お楽しみ。</p></div>
      <div class="row"><button class="btn main" data-do="go">はじめる</button></div>`,
      { go: round },
    );
  }
  async function round() {
    const game = party;
    const pair = game.rounds[game.at];
    const now = { pair, words: [], pads: [] };
    $('name').textContent = `${game.at + 1}回め（${game.rounds.length}回のうち）`;
    for (const side of [0, 1]) {
      const word = await topic(pair[side], side);
      if (party !== game) return;
      const cells = await pad({ what: `<b>${esc(word)}</b><span class="nb">をかく</span>`, side, limit: DRAW });
      if (party !== game) return;
      now.words.push(word);
      now.pads.push(cells);
    }
    page(
      `<div class="k-hand"><h2>スマホを<br />まん中に</h2><p>2人の絵が、1つの木になりました。<br />「わかった！」は、だれが押してもかまいません。</p></div>
      <div class="row"><button class="btn main" data-do="go">回しはじめる</button></div>`,
      { go: () => guess(now) },
    );
  }
  const topic = (who, side) =>
    new Promise((ready) => {
      const mine = party.written.length > 0;
      const three = mine ? offer({ written: party.written, used: party.used, who }) : threeOf(party.used);
      page(
        `<div class="k-hand">${face(who)}<h2>${nameOf(who)}の人へ</h2><p>スマホをわたしてください。<br />ほかの人は見ないで。</p></div>
        <div class="row"><button class="btn main" data-do="me">${nameOf(who)}の人です</button></div>`,
        {
          me() {
            play('pick');
            page(
              `<p class="k-ask">どれをかく？<br /><small>${side ? '右' : '左'}の壁の影になります。${DRAW}秒でかきます</small></p>
              <div class="k-topics">${three.map((w) => `<button class="btn" data-word>${esc(w)}</button>`).join('')}</div>`,
            );
            box.querySelectorAll('[data-word]').forEach((b, i) =>
              b.addEventListener('click', () => {
                party.used.add(three[i]);
                ready(three[i]);
              }),
            );
          },
        },
      );
    });

  /* 回っている木を当てる */
  function guess(now) {
    const rows = now.pads.map(rowsOf);
    const cut = blockOf(rows[0], rows[1], seedOf(now.pads));
    Object.assign(now, { rows, open: [true, true], t: 0, stopped: false, got: [null, null] });
    party.now = now;
    e.free = false;
    view.setBlock(cut.block);
    view.pitch = 0.42;
    now.sculpture = { block: cut.block, solid: cut.few };
    view.yaw = yawAt(0);
    go('ate');
    show(now.sculpture, view.yaw);
    play('turn');
    asking();
  }
  /** game.js の1こまごとに。回っているあいだは true。 */
  e.tick = (dt) => {
    const now = party?.now;
    if (!now || now.stopped || now.t >= SPIN) return false;
    now.t += dt;
    view.yaw = calm() ? yawAt(Math.floor(now.t / 3) * 3) : yawAt(now.t);
    if (now.t >= SPIN) {
      view.yaw = 0;
      play('glue');
      asking();
    }
    return true;
  };
  const sideName = (k) => (k ? '右' : '左');
  function asking() {
    const { now } = party;
    now.stopped = false;
    const still = now.t >= SPIN;
    say(still ? 'そろいました。いまからは1点' : now.t ? '' : 'そろう前に当てると2点');
    html(
      body,
      `<div class="row"><button class="btn main a-got" data-do="got">わかった！</button>${still ? '<button class="btn" data-do="none">答えを見る</button>' : ''}</div>`,
      {
        got() {
          now.stopped = true;
          play('pick');
          whoIsIt();
        },
        none() {
          now.stopped = true;
          now.open = [false, false];
          answer(null);
        },
      },
    );
  }
  function whoIsIt() {
    const { now, n } = party;
    say('');
    // のこっているのが自分のかいた影だけの人は、答えられない
    const may = (i) => now.open.some((o, k) => o && now.pair[k] !== i);
    html(
      body,
      `<p class="a-ask">先に、答えを声に出して。言ったのは？</p><div class="a-faces">${Array.from({ length: n }, (_, i) => `<button data-who="${i}" ${may(i) ? '' : 'disabled'}>${face(i)}<b>${nameOf(i)}</b></button>`).join('')}</div>
      <button class="a-line" data-do="no">まだだった</button>`,
      { no: asking },
    );
    for (const b of body.querySelectorAll('[data-who]'))
      b.addEventListener('click', () => {
        const who = Number(b.dataset.who);
        const sides = [0, 1].filter((k) => now.open[k] && now.pair[k] !== who);
        if (sides.length === 1) return judge(who, sides[0]);
        html(body, `<p class="a-ask">どちらの影？</p><div class="row"><button class="btn" data-do="l">左の影</button><button class="btn" data-do="r">右の影</button></div>`, { l: () => judge(who, 0), r: () => judge(who, 1) });
      });
  }
  function judge(who, k) {
    const { now } = party;
    const by = now.pair[k];
    html(
      body,
      `<p class="a-word">${sideName(k)}の影は「${esc(now.words[k])}」</p><p class="a-ask">かいたのは、${nameOf(by)}の人。${nameOf(who)}の人は当たってた？</p>
      <div class="row"><button class="btn" data-do="no">はずれ</button><button class="btn main" data-do="yes">当たり</button></div>`,
      { yes: () => settle(true), no: () => settle(false) },
    );
    const settle = (right) => {
      now.open[k] = false;
      party.points = award(party.points, { who, by, right, turning: now.t < SPIN });
      if (right) now.got[k] = who;
      play(right ? 'great' : 'no');
      if (now.open.some(Boolean)) {
        asking();
        say(`${right ? `${nameOf(who)}の人に${now.t < SPIN ? 2 : 1}点。` : 'もう当てられません。'}つぎは${sideName(k ? 0 : 1)}の影`);
      } else answer(right ? who : null);
    };
  }
  /** 2つとも終わった。影をそろえて、答えをならべる。 */
  function answer(who) {
    const { now } = party;
    say('');
    party.works.push({ words: now.words, pair: now.pair, pads: now.pads, rows: now.rows, got: now.got });
    party.now = null;
    party.at++;
    e.free = true;
    show(now.sculpture, 0);
    if (who === null) play('done');
    const last = party.at >= party.rounds.length;
    const from = (k) => {
      const by = party.written.find((w) => w.word === now.words[k])?.by;
      return by === undefined ? '' : `お題は${nameOf(by)}の人。`;
    };
    const credit = (k) => `<div><b>「${esc(now.words[k])}」</b><small>${from(k)}${nameOf(now.pair[k])}の人がかいて、${now.got[k] === null ? 'だれも当たらず' : `${nameOf(now.got[k])}の人が当てた`}</small></div>`;
    html(
      body,
      `<div class="a-both">${credit(0)}${credit(1)}</div><p class="a-points">${party.points.map((p, i) => `<span>${face(i)}${p}</span>`).join('')}</p>
      <div class="row"><button class="btn main" data-do="next">${last ? '結果を見る' : party.n === 2 ? 'つぎの絵へ' : 'つぎの2人へ'}</button></div>`,
      { next: last ? end : round },
    );
  }

  /* 終わり: 点と、できた木の棚 */
  function end() {
    const { points, works, n } = party;
    e.free = false;
    const top = winners(points);
    $('name').textContent = '結果';
    page(
      `<div class="k-end"><h2>${top.length === n ? 'みんな同じ点' : `${top.map((i) => `${nameOf(i)}の人`).join('と')}の勝ち`}</h2>
      <ul class="k-points">${points.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p).map(({ p, i }) => `<li>${face(i)}<b>${p}点</b></li>`).join('')}</ul>
      <p class="k-ask">できた木</p>
      <div class="k-shelf">${works.map((w, k) => `<button data-work="${k}" aria-label="${esc(w.words.join('と'))}の木を見る"><span>${pic(w.rows[0])}${pic(w.rows[1])}</span><b>${esc(w.words.join('と'))}</b><small>${w.got.filter((x) => x !== null).length ? '' : 'だれも当たらず。'}見る・送る</small></button>`).join('')}</div>
      <div class="row"><button class="btn" data-do="home">おわる</button><button class="btn main" data-do="again">もう1回</button></div></div>`,
      { home, again: () => people(n) },
    );
    box.scrollTop = 0;
    play('great');
    for (const b of box.querySelectorAll('[data-work]')) b.addEventListener('click', () => look(works[Number(b.dataset.work)].pads, works[Number(b.dataset.work)].words.join('と')));
    if (!party.sent) done(works, party.points.length);
    party.sent = true;
  }
  /** 棚から木を見に行って、もどってきた。 */
  e.back = () => {
    if (!party || party.at < party.rounds.length) return false;
    end();
    return true;
  };
  /** とちゅうでやめるときは、2回押す。 */
  let asked = 0;
  e.mayLeave = () => {
    if (!party || party.at >= party.rounds.length || (!party.works.length && !party.used.size && !party.written.length) || Date.now() - asked < 4000) return true;
    asked = Date.now();
    $('name').textContent = 'もう1度押すと、やめます';
    return false;
  };
  e.leave = () => {
    e.on = e.free = false;
    clearInterval(timer);
    party = null;
    box.replaceChildren();
    body.replaceChildren();
  };
  return e;
}
