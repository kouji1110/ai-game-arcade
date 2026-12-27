/** 上から消す: one minute on the whole pass. Ring a car behind the red, it leaves room, the red goes out there. */
import { DT } from './sim.js';
import { nightOf } from './ue-days.js';
import { ROADS, WEEK, calm as still, better, createUe, over, playUe, ring, stepUe, tail, won as wonBy, worth } from './ue.js';
import { LOOK, drawMap, drawRows, layRoad, paintLand } from './ue-map.js';

const $ = (id) => document.getElementById(id);
/** Seconds of the road to a second of the clock; while a finger rests on a car, and when nothing more can happen. */
const PACE = 2.2;
const SLOW = 0.35;
const RUSH = 14;
/** While nothing is red and no animal is near the road, and when the night is lost with no call left. */
const IDLE = 6;
/** With no call left there is nothing to do but look on. */
const ALONE = 4;
const YES = ['はーい、前あけます', 'え、わたし？', 'いそいでないので、いいですよ', '足、はなしました', 'うしろの人、ごめんね', 'ゆっくり行くの、得意です', 'ちょうど歌ってたところ', 'ちょうど休みたかった', 'トイレは平気です', 'まかせて'];
const SAFE = 'もう安心。みんな峠をこえる';
const LORRY = ['大きいので、長くあけますよ', 'はい。しばらくゆっくり行きます', 'うしろ、長くなりますけど'];
/** The nights that bring something new say what it is; the others count. */
const NEW = { 1: '車に指をおくと、赤の何台うしろか出る。5台くらいがいい', 5: '電話は1本、動物は2回。大きいトラックは、ふつうの車の2倍、長くあけてくれる', 6: '救急車を止めないで。電話は1本だけ。赤は、うしろにしか伝わらない', 7: '救急車を止めないで。動物は3回、電話は1本。トラックがいる' };

const DAILY = ['救急車を止めないで。電話は1本だけ。赤は、うしろにしか伝わらない', '', '', '', '', '', 'トラックは、ふつうの車の2倍、長くあけてくれる。電話は1本だけ'];

/** api: { show, tone, squeal, knock, chime, wake, title, read, write, send, calm } from game.js */
export function makeUe(api) {
  const cv = $('ueView');
  const g = cv.getContext('2d');
  const slug = 'jutai-wo-kesu';
  let won = api.read(`${slug}:ue`, []);
  if (!Array.isArray(won)) won = [];
  let s = null;
  let lay = null;
  let land = null;
  let usual = null;

  const next = () => Math.max(0, ROADS.findIndex((_, i) => !Number.isFinite(won[i])));
  /** 今日の夜: { day, stood, ok }, the best of the day. */
  const daily = () => {
    const d = api.read(`${slug}:ue-day`, null);
    return d?.day === api.today() && Number.isFinite(d.stood) ? d : null;
  };
  const weekOf = (day) => new Date(`${day}T00:00:00Z`).getUTCDay();
  const cleared = () => ROADS.filter((_, i) => Number.isFinite(won[i])).length;

  /** day: 今日の夜 of that date; its land and side go by the day of the week (i). */
  function start(i, day = '') {
    api.wake();
    const road = day ? nightOf(day) : ROADS[i];
    const run = createUe(road);
    usual = playUe(road);
    s = { i, day, run, acc: 0, pick: -1, held: null, pops: [], teach: !day && i === 0 && !Number.isFinite(won[0]) ? 'wait' : '', hint: -1, waves: 0, said: '', until: 0, at: [], end: 0, crossed: 0 };
    api.show('ue');
    say(s.teach ? '動物が道をわたります。見ていて' : day && !cleared() ? '赤が出たら、5台くらいうしろの車に指をおいて、はなすと電話' : ((day ? DAILY : NEW)[i] || `動物は${road.animals.length}回、電話は${road.calls}本。どの赤に使う？`), 9);
    lay = null;
    size();
    hud();
    cv.focus({ preventScroll: true });
  }
  function size() {
    if (!s) return;
    const w = innerWidth;
    const h = innerHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (!w || !h || (lay && lay.w === w && lay.h === h && cv.width === Math.round(w * dpr))) return;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    lay = Object.assign(layRoad(w, h, 82, $('ueFoot').offsetHeight + 16, ROADS[0].length, s.i % 2 > 0), { dpr });
    land = paintLand(lay, dpr, s.i);
  }
  function say(text, sec = 5) {
    s.until = s.run.t + sec * PACE;
    if (s.said === text) return;
    s.said = text;
    $('ueSay').textContent = text;
  }
  function hud() {
    const { run } = s;
    $('ueStood').textContent = `${run.stood}台`;
    $('ueStood').classList.toggle('over', !wonBy(run));
    $('ueMost').textContent = run.road.keep < 0 ? `${run.road.most}台まで` : wonBy(run) ? '救急車を止めない' : '救急車が止まった';
    const n = $('ueCalls');
    if (n.dataset.n !== String(run.calls)) {
      n.dataset.n = String(run.calls);
      n.setAttribute('aria-label', `電話 のこり${run.calls}本`);
      [...n.children].forEach((e, k) => {
        e.hidden = k >= run.road.calls;
        e.classList.toggle('used', k >= run.calls);
      });
    }
  }

  /** The car nearest to a point of the screen. */
  function nearest(x, y) {
    let best = -1;
    let far = 46;
    for (const c of s.run.cars) {
      if (c.home) continue;
      const p = lay.at(c.x);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < far) [best, far] = [c.no, d];
    }
    return best;
  }
  function call(no) {
    if (s.end) return;
    if (no < 0) return s.run.calls ? say('車の上に指をおいて、はなすと電話', 4) : undefined;
    if (s.teach === 'stop' && no !== s.hint) return say('黄色い輪の車を押して', 9);
    const { run } = s;
    const red = tail(run);
    if (run.calls && red < 0 && !run.animals.some((a) => a.state !== 'gone' && a.t - run.t < LOOK)) {
      s.pops.push({ no, text: '何かありました？', u: 0 });
      return say('まだ何も起きていない。動物が見えてからかけよう', 4);
    }
    if (run.cars[no].keep) {
      s.pops.push({ no, text: 'いそいでます！', u: 0 });
      return say('救急車には、たのめない', 4);
    }
    if (!ring(s.run, no)) {
      if (!s.run.calls) say('もう電話がない。見まもろう', 4);
      return;
    }
    s.at.push({ no, red, from: run.red?.from ?? -1 });
    s.helped = true;
    s.pops.push({ no, text: run.cars[no].lorry ? LORRY[no % LORRY.length] : YES[(no * 3 + s.i + s.run.rung.length) % YES.length], u: 0 });
    api.tone(880, 0.1, 0.07);
    api.tone(1175, 0.14, 0.07, 'sine', 0.12);
    // Whoever rings before being told how needs no telling.
    if (s.teach === 'wait') s.teach = 'done';
    if (s.teach === 'stop') {
      s.teach = 'done';
      s.hint = -1;
      say('前にすきまができていく。ここで赤が消える', 7);
    }
    hud();
  }

  function tick() {
    const { run } = s;
    stepUe(run);
    for (const e of run.events) {
      if (e.type === 'cross') {
        s.crossed = run.t;
        s.waves++;
        api.squeal();
      } else if (e.type === 'stood') api.knock(run.stood);
      else if (e.type === 'home' && !still(run)) api.tone(520, 0.08, 0.02);
    }
    // First road: the clock stops once, just when a call helps.
    if (s.teach === 'wait' && s.crossed && run.t - s.crossed > 2.6 && run.red) {
      s.teach = 'stop';
      s.hint = tail(run) + 5;
      say('ブレーキがうしろへ伝わっていく。赤の5台うしろの、黄色い輪の車に電話しよう', 99);
    }
    for (const e of run.events) {
      if (e.type !== 'gone') continue;
      if (e.n >= 32 || (e.reached < 2 && !s.helped)) continue;
      say(s.helped ? '赤が消えた！' : '赤が自分で消えた', 3);
      if (s.helped) s.pops.push({ no: Math.min(e.n + 1, run.cars.length - 1), text: 'ここで赤が消えた', u: 0, dark: true });
      if (!s.helped) continue;
      s.helped = false;
      api.tone(660, 0.3, 0.08);
      api.tone(990, 0.4, 0.08, 'sine', 0.12);
    }
  }

  function frame(dt, now) {
    if (!s || !lay) return;
    const { run } = s;
    const done = still(run);
    const lost = !wonBy(run);
    const keep = run.road.keep >= 0;
    const near = run.red || run.cars.some((c) => c.brake > 0 && c.no) || run.animals.some((a) => a.state !== 'gone' && a.t - run.t < LOOK);
    const pace = s.held !== null ? SLOW : done ? RUSH : lost && keep ? RUSH : (lost && !run.calls) || !near ? IDLE : run.calls ? PACE : ALONE;
    if (s.teach !== 'stop') {
      s.acc += dt * pace;
      while (s.acc >= DT && !over(run)) {
        s.acc -= DT;
        tick();
      }
      if (!done && (run.t > s.until || s.said === SAFE) && s.said) say('', 0);
      if (done) say(lost ? (keep ? '救急車が止まってしまった' : 'きょうの峠は、だいぶ止まった') : SAFE, 9);
      else if (lost && keep) say('救急車が止まった。さいごまで早送り', 9);
      else if (lost && !run.calls) say(`${run.road.most}台をこえた。さいごまで早送り`, 9);
    }
    for (const q of s.pops) q.u += dt;
    s.pops = s.pops.filter((q) => q.u < 2.4);
    hud();
    g.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0);
    const look = s.pick >= 0 && s.held !== null ? [{ no: s.pick, text: run.cars[s.pick].keep ? '救急車' : run.red ? (s.pick > run.red.n ? `${run.cars[s.pick].lorry ? 'トラック。' : ''}赤の${s.pick - run.red.n}台うしろ` : '赤はもうすぎた') : 'まだ赤がない', dark: true }] : [];
    drawMap(g, lay, land, run, { pick: s.pick, hint: s.hint, now, calm: api.calm, pops: [...s.pops, ...look] });
    if (over(run) && !s.end) finish();
  }

  function finish() {
    s.end = 1;
    const { run, i } = s;
    const ok = wonBy(run);
    const keep = run.road.keep;
    const name = s.day ? `今日の夜（${Number(s.day.slice(5, 7))}/${Number(s.day.slice(8))}）` : `${i + 1}つめの夜`;
    $('ueNight').textContent = name;
    if (s.day) {
      // Only the ambulance decides a Sunday, so a night that was won always goes before one that was lost.
      // What the day before came to, kept aside when a new day begins.
      const old = api.read(`${slug}:ue-day`, null);
      if (old?.day < s.day) api.write(`${slug}:ue-before`, old);
      const was = daily();
      if (!was || (ok && !was.ok) || (ok === was.ok && run.stood < was.stood)) api.write(`${slug}:ue-day`, { day: s.day, stood: run.stood, ok });
    } else if (ok) {
      won[i] = Math.min(won[i] ?? 99, run.stood);
      api.write(`${slug}:ue`, won);
    }
    $('ueHead').textContent = keep >= 0 ? (ok ? '救急車は止まらなかった' : '救急車が止まった') : run.stood ? `止まったのは${run.stood}台` : '1台も止まらなかった';
    $('ueLine').textContent = ok ? (s.day || i + 1 < ROADS.length ? (keep < 0 ? 'みんな、夕ごはんに間にあった' : '病院まで、一度も止まらずに着いた') : '峠はもう大丈夫。8つの夜ぜんぶ、走りきった') : keep >= 0 ? '電話は、救急車より前で出た赤に使おう' : `${run.road.most}台までなら、間にあった`;
    const cars = (q) => q.cars.map((c) => c.stood);
    const box = $('ueRows');
    const w = box.clientWidth || Math.min(innerWidth, 560) - 68;
    // Each call by itself: what the same evening would have been without it.
    const saved = worth(run);
    $('ueTold').replaceChildren(
      ...(saved.length ? saved : [null]).map((n, k) => {
        const li = document.createElement('li');
        li.textContent = n === null ? '電話を1本もかけなかった' : `${run.road.calls > 1 ? `${k + 1}本めの` : ''}電話：${told(run, k, n)}`;
        return li;
      }),
    );
    if (run.calls && run.rung.length) {
      const li = document.createElement('li');
      li.textContent = `電話が${run.calls}本のこっていた`;
      if (!ok) $('ueTold').append(li);
    }
    const before = s.day && api.read(`${slug}:ue-before`, null);
    if (before?.day < s.day && Number.isFinite(before.stood)) {
      const li = document.createElement('li');
      li.textContent = eve(before, s.day);
      $('ueTold').append(li);
    }
    const row = $('ueButtons');
    row.replaceChildren();
    const add = (text, act, main) => {
      const b = document.createElement('button');
      b.className = `btn${main ? ' main' : ''}`;
      b.textContent = text;
      b.onclick = act;
      row.append(b);
    };
    const { day } = s;
    if (day) {
      if (ok) add(cleared() < ROADS.length ? `${next() + 1}つめの夜へ` : '自分で運転する', () => (cleared() < ROADS.length ? start(next()) : api.drive()), true);
      else if (!cleared()) add('1つめの夜から', () => start(0));
    } else if (ok && i + 1 < ROADS.length) add('つぎの夜へ', () => start(i + 1), true);
    else if (ok) add('自分で運転する', () => api.drive(), true);
    add('もう一度', () => start(i, day), !ok);
    add('はじめへ', api.title);
    api.show('ueEnd');
    const rows = [{ name: `あなた：${run.stood}台`, cars: cars(run) }, { name: `電話しない夜：${usual.stood}台`, cars: cars(usual) }];
    const dpr = Math.min(3, devicePixelRatio || 1);
    const wide = box.clientWidth || w;
    box.width = wide * dpr;
    box.height = 132 * dpr;
    const c = box.getContext('2d');
    c.scale(dpr, dpr);
    drawRows(c, wide, 132, rows, keep);
    api.offer(row, row.querySelector('.main'));
    api.chime(ok ? 9 : 0);
    api.send(`${s.day ? `渋滞を消す1台 ${name}` : `「上から消す」${name}`}\n${keep < 0 ? '' : ok ? '救急車は止まらなかった。' : '救急車が止まった。'}止まった車は${run.stood}台（電話しなければ${usual.stood}台）`, () => photo(rows, keep));
  }
  /** The night before, in one line: another road, so only told, never scored. */
  function eve(b, day) {
    const near = Date.parse(day) - Date.parse(b.day) === 864e5;
    const kind = WEEK[weekOf(b.day)];
    return `${near ? 'きのう' : `前（${Number(b.day.slice(5, 7))}/${Number(b.day.slice(8))}）`}の${kind.startsWith('救急車') ? (b.ok ? '夜は救急車を通した' : '夜は救急車が止まった') : `夜は${b.stood}台${b.ok ? 'で間にあった' : '止まった'}`}`;
  }
  /** What a call did, and when it did little, which car would have been the right one at that very moment. */
  function told(run, k, n) {
    const { no, red } = s.at[k];
    const did = n > 0 ? `${n}台を助けた` : n < 0 ? `かえって${-n}台ふえた` : '変わらなかった';
    if (n > 5) return did;
    if (red < 0) return `${did}。赤が出る前だった`;
    if (run.road.keep >= 0 && s.at[k].from > run.road.keep) return `${did}。でも、救急車よりうしろの赤だった`;
    const b = better(run, k, red);
    const where = no > red ? `赤の${no - red}台うしろ` : '赤がすぎた車';
    return b.saved > Math.max(0, n) + 3 ? `${where}で、${did}。${b.behind}台うしろ${run.cars[red + b.behind].lorry ? 'のトラック' : ''}なら${b.saved}台` : n > 0 ? did : `${did}。もっと早くかけよう`;
  }
  function photo(rows, keep) {
    const p = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const c = p.getContext('2d');
    c.fillStyle = '#0c0c14';
    c.fillRect(0, 0, 1280, 800);
    c.fillStyle = '#ffb52e';
    c.textBaseline = 'middle';
    c.font = "900 66px -apple-system, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
    c.fillText($('ueHead').textContent, 80, 130, 1120);
    c.translate(80, 250);
    c.scale(2.6, 3.1);
    drawRows(c, 430, 150, rows, keep);
    return p.toDataURL('image/jpeg', 0.86);
  }

  /* ---------- hands: rest a finger on a car (the clock slows), let go to ring it ---------- */
  cv.addEventListener('pointerdown', (e) => {
    if (!s || s.end || s.held !== null) return;
    e.preventDefault();
    api.wake();
    s.held = e.pointerId;
    s.pick = s.run.calls ? nearest(e.clientX, e.clientY) : -1;
    if (!s.run.calls) say('もう電話がない。見まもろう', 4);
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      /* a finger that is already gone */
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (s && s.held === e.pointerId && s.run.calls) s.pick = nearest(e.clientX, e.clientY);
    else if (s && s.held === null && e.pointerType === 'mouse') s.pick = s.run.calls ? nearest(e.clientX, e.clientY) : -1;
  });
  const up = (ring) => (e) => {
    if (!s || s.held !== e.pointerId) return;
    s.held = null;
    if (ring) call(s.pick);
    s.pick = -1;
  };
  cv.addEventListener('pointerup', up(true));
  cv.addEventListener('pointercancel', up(false));
  cv.addEventListener('keydown', (e) => {
    if (!s || s.end) return;
    const step = { ArrowRight: -1, ArrowUp: -1, ArrowLeft: 1, ArrowDown: 1 }[e.key];
    if (step) {
      e.preventDefault();
      s.pick = s.pick < 0 ? (s.hint >= 0 ? s.hint : Math.min(33, tail(s.run) + 5)) : Math.max(0, Math.min(33, s.pick + step));
    } else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault();
      call(s.pick < 0 && s.hint >= 0 ? s.hint : s.pick);
    }
  });
  addEventListener('resize', size);
  $('ueQuit').onclick = api.title;
  return { start, today: () => start(weekOf(api.today()), api.today()), daily, kind: () => WEEK[weekOf(api.today())], frame, next, cleared, stop: () => (s = null), get state() { return s; }, roads: ROADS.length, best: () => won, call };
}
