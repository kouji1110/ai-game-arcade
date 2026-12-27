/* もうない店を、右: 画面と進みかた。道と言葉は streets.js、絵は plots.js、まがる決まりは logic.js */
import { DOODLE, KID, KID_HELLO, KID_LAST, KID_SAY, paper } from './kaeri.js';
import { ALL, clean, fresh, names, onward, turn, verdict } from './logic.js';
import { box, circ, line, poly, row } from './pen.js';
import { ART, PARK } from './plots.js';
import { hush, sfx, sound } from './sound.js';
import { ALL_SEEN, HELLO, LAST, PLOTS, STREETS, STROLL } from './streets.js';

const SLUG = 'mou-nai-mise';
const $ = (id) => document.getElementById(id);
const app = $('app');
const svg = $('scene');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    /* 覚えられない所では、覚えない */
  }
};
const was = load(`${SLUG}:kiroku`) ?? {};
const save = {
  /** 着いたことがあるか、いままでに見た昔の店 */
  done: was.done === true,
  all: Array.isArray(was.all) ? ALL.filter((id) => was.all.includes(id)) : [],
  best: Number.isInteger(was.best) ? was.best : null,
  now: was.now ? clean(was.now) : null,
  /** 帰り道を、ユイと歩いたことがあるか */
  kid: was.kid === true,
};
sound.on = load(`${SLUG}:muted`) !== true;
function keep() {
  if (!kid) for (const id of run.seen) if (!save.all.includes(id)) save.all.push(id);
  write(`${SLUG}:kiroku`, save);
  if (save.done) write(`arcade:record:${SLUG}`, { label: `昔の町を ${ALL.length}か所のうち ${save.all.length}か所見た`, updatedAt: Date.now() });
}

/* ---- 道 ---- */
const LANE = 46;
const TOP = 392;
const FOOT = 62;
let run = fresh();
let stroll = false;
/** 帰り道。道を言うのはユイで、昔のかわりにユイの絵が見える */
let kid = false;
/** ならんでいる場所 { id, x, w, el, r } r=むかしが見えている広さ(0..1) */
let lots = [];
let wide = 0;
let sel = null;
let busy = false;
let more = 0;
let timers = [];
let token = 0;
const later = (f, ms) => timers.push(setTimeout(f, calm ? Math.min(ms, 300) : ms));
const lotOf = (id) => lots.find((l) => l.id === id);
const cam = { x: 0, to: 0 };
const me = { x: 0, to: 0, deep: 0, step: 0 };

/** 角の路地。奥へ細くなる */
const lane = (x, c) => poly(c.a, x, 0, x + LANE, 0, x + LANE - 13, 58, x + 15, 58) + poly(c.b, x, 0, x + 15, 58, x + 15, 122, x, 178) + poly(c.c, x + LANE, 0, x + LANE - 13, 58, x + LANE - 13, 116, x + LANE, 166);
const DAY = { a: '#a5afb2', b: '#b4bebf', c: '#c4cccc' };
const DUSK = { a: '#7a4a40', b: '#5b3a4a', c: '#6e4450' };
const far = (x, w, c, seed) => {
  let s = '';
  for (let i = 0, p = x; p < x + w; i += 1) {
    const bw = 44 + ((i * 37 + seed * 13) % 40);
    s += box(p, 0, Math.min(bw, x + w - p), 210 + ((i * 53 + seed * 29) % 74), c);
    p += bw;
  }
  return s;
};
/** 夕方のひと切れ。空ごと変わる */
const dusk = (w, seed) => box(0, 190, w, 340, '#40386b') + box(0, 190, w, 124, '#8d4f73') + box(0, 0, w, 262, '#c96b63') + box(0, 0, w, 214, '#eb9560') + far(0, w, '#a3525c', seed) + row(4, (i) => circ((w * (i * 0.27 + 0.11 + ((seed * 7) % 5) * 0.02)) % w, 326 + ((i * 31 + seed * 17) % 52), 1.8, '#fff3cf')) + `<rect y="0" width="${w}" height="80" fill="#6a4038"/><rect y="0" width="${w}" height="13" fill="#8a5a4a"/>`;

function build(ids) {
  let x = 0;
  lots = ids.map((id) => {
    const w = ART[id].w + (id === 'uchi' ? 0 : LANE);
    const l = { id, x, w, a: ART[id].w, r: 0 };
    x += w;
    return l;
  });
  wide = x;
  const side = (from, to, seed) => {
    let s = '';
    for (let p = from, i = 0; p < to; i += 1) {
      const w = 150 + ((i * 47 + seed) % 70);
      const h = 120 + ((i * 61 + seed) % 90);
      s += box(p, 0, w, h, i % 2 ? '#ccd3d3' : '#c3cbcb') + poly('#b2bdbf', p - 6, h, p + w / 2, h + 40, p + w + 6, h);
      p += w + 26;
    }
    return s;
  };
  const defs = `<defs>${lots.map((l) => `<clipPath id="c-${l.id}"><rect y="-${TOP + 20}" width="${l.w + 1}" height="${TOP + 120}"/></clipPath><clipPath id="r-${l.id}"><circle cx="${l.a / 2}" cy="-90" r="0"/></clipPath>`).join('')}</defs>`;
  const sky = `<rect x="-1400" y="-${TOP + 40}" width="${wide + 2800}" height="${TOP + 60}" fill="#e4e8e8"/>${far(-1400, wide + 2800, '#d6dddd', 3)}<rect x="-1400" y="0" width="${wide + 2800}" height="120" fill="#8f9a9e"/><rect x="-1400" y="0" width="${wide + 2800}" height="13" fill="#b4bcbd"/>${side(-1400, -20, 11)}${side(wide + 14, wide + 1300, 29)}`;
  svg.innerHTML = `${defs}${sky}${lots
    .map(
      (l, i) => `<g class="plot" data-id="${l.id}" tabindex="0" role="button" aria-label="${PLOTS[l.id].now}" transform="translate(${l.x} 0)"><rect y="-${TOP}" width="${l.w}" height="${TOP + 70}" fill="#fff" fill-opacity="0"/><g clip-path="url(#c-${l.id})">${l.w > l.a ? lane(l.a, DAY) : ''}${ART[l.id].now()}<g class="old" clip-path="url(#r-${l.id})" display="none">${kid ? paper(l.w + 1, i) + ART[l.id].now() + (DOODLE[l.id]?.() ?? '') : dusk(l.w + 1, i + 2) + (l.w > l.a ? lane(l.a, DUSK) : '') + ART[l.id].old()}</g></g><g class="mark" fill="none" stroke="#c93a26" stroke-width="5" stroke-linecap="round"><path d="M6 24v14h${l.a - 12}v-14"/></g></g>`,
    )
    .join('')}<g id="me"></g>`;
  for (const l of lots) {
    l.el = svg.querySelector(`[data-id="${l.id}"]`);
    l.old = l.el.querySelector('.old');
    l.hole = svg.querySelector(`#r-${l.id} circle`);
  }
}
/** むかしをどこまで見せるか。1で、その場所の空まで夕方 */
function show(l, r) {
  l.r = r;
  l.old.setAttribute('display', r > 0 ? 'inline' : 'none');
  if (r >= 1) l.old.removeAttribute('clip-path');
  else l.old.setAttribute('clip-path', `url(#r-${l.id})`);
  l.hole.setAttribute('r', r * 520);
}
function bloom(l, to, ms = 1100) {
  const from = l.r;
  const t0 = performance.now();
  const key = (l.key = {});
  if (calm) return show(l, to);
  const f = (t) => {
    if (l.key !== key) return;
    const k = Math.min(1, Math.max(0, (t - t0) / ms));
    show(l, from + (to - from) * (1 - (1 - k) ** 2));
    if (k < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

/* うしろからついてくるユイ。黄色い帽子 */
const child = (s) => `<g transform="translate(-44 2)">${line('#33262b', 7, -4, 24, -4 + 7 * s, 3)}${line('#33262b', 7, 5, 24, 5 - 7 * s, 3)}${poly('#2f7fc4', -13, 18, 14, 18, 9, 50, -8, 50)}${line('#2f7fc4', 7, 8, 46, 20, 56 + 3 * s)}${circ(1, 61, 11, '#f0b98a')}${circ(0, 69, 12, '#f2b824', 7)}${box(0, 64, 18, 4, '#f2b824')}</g>`;
/* 歩く人。電話を耳にあてている */
function person() {
  const s = Math.sin(me.step) * (Math.abs(me.to - me.x) > 1 || me.deep ? 1 : 0);
  const d = me.to < me.x - 1 ? -1 : 1;
  const k = 1 - me.deep * 0.62;
  $('me').setAttribute('transform', `translate(${me.x.toFixed(1)} ${(34 - me.deep * 78).toFixed(1)}) scale(${(d * k).toFixed(3)} ${k.toFixed(3)})`);
  $('me').setAttribute('opacity', me.deep > 0.86 ? String((1 - me.deep) / 0.14) : '1');
  $('me').innerHTML = `<ellipse cx="0" cy="1" rx="26" ry="5" fill="#33262b" opacity=".28"/>${line('#33262b', 10, 0, 46, -10 * s, 24, -15 * s, 3)}${line('#4a3a42', 10, 0, 46, 10 * s, 24, 15 * s, 3)}${poly('#c93a26', -17, 38, 17, 38, 12, 86, -12, 86)}${line('#a82c1b', 8, -9, 80, -16, 60 + 3 * s, -10, 46 + 5 * s)}${circ(1, 103, 13, '#f0b98a')}<path fill="#33262b" d="M-13 -99Q-16 -120 1 -119Q15 -118 14 -106Q6 -112 -2 -108Q-6 -104 -5 -95Q-12 -94 -13 -99Z"/>${line('#f3d9a0', 9, -10, 88, 10, 87)}${kid ? line('#c93a26', 8, 9, 80, 16, 62, 11, 47) : line('#c93a26', 8, 9, 80, 21, 82, 14, 98)}${kid ? '' : box(10, 94, 6, 17, '#14181a')}${kid ? child(s) : ''}`;
}
let looping = false;
let last = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  cam.x += (cam.to - cam.x) * Math.min(1, dt * (cam.slow ? 1.7 : 6));
  if (Math.abs(cam.to - cam.x) < 0.4) cam.x = cam.to;
  if (cam.x === cam.to) cam.slow = false;
  const gap = me.to - me.x;
  const v = Math.max(230, Math.abs(gap) * 1.9) * dt;
  if (Math.abs(gap) <= v) me.x = me.to;
  else {
    me.x += Math.sign(gap) * v;
    me.step += dt * 11;
  }
  if (me.going) {
    me.deep = Math.min(1, me.deep + dt * 0.95);
    me.step += dt * 11;
  }
  look();
  person();
  if (cam.x !== cam.to || me.x !== me.to || (me.going && me.deep < 1)) requestAnimationFrame(frame);
  else looping = false;
}
function go() {
  if (calm) {
    cam.x = cam.to;
    me.x = me.to;
    look();
    person();
    return;
  }
  if (looping) return;
  looping = true;
  last = performance.now();
  requestAnimationFrame(frame);
}
const span = () => {
  const r = $('pic').getBoundingClientRect();
  return ((TOP + FOOT) * Math.max(1, r.width)) / Math.max(1, r.height);
};
/** 見える幅にあわせて、はしで止める */
const bound = (x) => {
  const h = span() / 2;
  return wide <= h * 2 - 40 ? wide / 2 : Math.max(h - 20, Math.min(wide + 20 - h, x));
};
function look() {
  const w = span();
  svg.setAttribute('viewBox', `${(cam.x - w / 2).toFixed(1)} -${TOP} ${w.toFixed(1)} ${TOP + FOOT}`);
  for (const l of lots) {
    const on = l.x < cam.x + w / 2 + 30 && l.x + l.w > cam.x - w / 2 - 30;
    if (on !== l.on) l.el.style.visibility = (l.on = on) ? '' : 'hidden';
  }
}

/* ---- 話 ---- */
function talk(list, then) {
  const k = ++token;
  $('lines').replaceChildren();
  list.forEach((s, i) =>
    later(() => {
      if (k !== token) return;
      const p = document.createElement('p');
      p.textContent = `「${s}」`;
      $('lines').append(p);
      if (i) sfx.voice();
    }, i * 1500),
  );
  sfx.voice();
  if (then) later(() => k === token && then(), (list.length - 1) * 1500 + 700);
}
const see = (s) => {
  $('see').textContent = s;
};
function buttons(...list) {
  $('btns').replaceChildren(
    ...list.map(([text, act, kind = '', off = false]) => {
      const b = document.createElement('button');
      b.className = `btn ${kind}`;
      b.textContent = text;
      b.disabled = off;
      b.onclick = act;
      return b;
    }),
  );
}
const street = () => (kid ? KID : STREETS)[run.at];
/** まよっているあいだ、言われた道はずっと出しておく */
const askLine = (on) => {
  $('ask').textContent = on ? `さがしているのは：${street().short}` : '';
};
function head() {
  $('where').textContent = stroll ? `昔の町 ${save.all.length} / ${ALL.length}` : `${street().name}　${run.at + 1} / ${(kid ? KID : STREETS).length}`;
}
function tools() {
  if (busy) return;
  const l = sel && lotOf(sel);
  const known = l && (stroll ? save.all : run.seen).includes(sel);
  if (stroll) return buttons(known ? [l.r > 0.5 ? 'いまを見る' : '昔を見る', () => flip(l), 'main'] : ['ここは昔、何だった？', remember, 'main', !sel]);
  const ask = ['もう少し聞く', askMore];
  if (known) buttons(ask, [l.r > 0.5 ? (kid ? 'ふつうに見る' : 'いまを見る') : kid ? 'ユイの絵を見る' : '昔を見る', () => flip(l)]);
  else buttons(ask, [street().goal === 'uchi' ? 'ここがその家' : 'この角をまがる', choose, 'main', !sel]);
}
function flip(l) {
  bloom(l, l.r > 0.5 ? 0 : 1, 700);
  l.r > 0.5 ? sfx.now() : sfx.old();
  later(tools, 740);
}
function pick(id, quiet = false) {
  if (busy) return;
  const l = lotOf(id);
  if (!l) return;
  sel = id;
  for (const o of lots) o.el.classList.toggle('on', o === l);
  me.to = l.x + (id === 'uchi' ? 205 : l.a + (kid ? 60 : 20));
  cam.slow = false;
  cam.to = bound(l.x + l.w / 2);
  const known = (stroll ? save.all : run.seen).includes(id);
  see(known && !kid ? `いまは${PLOTS[id].now}。昔は${PLOTS[id].was}。` : PLOTS[id].see);
  if (id === 'sanba' && !quiet && l.r < 0.5) {
    l.el.classList.remove('barking');
    void l.el.getBoundingClientRect();
    l.el.classList.add('barking');
    sfx.bark();
  } else if (!quiet) sfx.step();
  go();
  tools();
}
function askMore() {
  const s = street();
  run.asked += 1;
  talk([s.more[more % s.more.length]]);
  more += 1;
  askLine(true);
  keep();
}

/* ---- まがる ---- */
function choose() {
  if (busy || !sel) return;
  busy = true;
  buttons();
  const l = lotOf(sel);
  if (kid) return chooseKid(l);
  const { ok } = turn(run, sel);
  save.now = run;
  if (ok && sel === 'uchi') return arrive(l);
  keep();
  bloom(l, 1);
  sfx.old();
  see(`昔は、${PLOTS[l.id].was}。`);
  askLine(!ok);
  talk(PLOTS[l.id].say, () => {
    busy = false;
    if (ok) return buttons(['この角を入っていく', onNext, 'main']);
    tools();
  });
}
function onNext() {
  if (busy) return;
  busy = true;
  buttons();
  const l = lotOf(sel);
  me.to = l.x + (l.id === 'hashi' ? 166 : l.a + LANE / 2);
  sfx.walk();
  go();
  later(() => {
    me.going = true;
    go();
  }, calm ? 0 : 700);
  later(() => svg.classList.add('gone'), 1500);
  later(() => {
    if (kid) {
      if (run.at === KID.length - 1) return station();
      run.at += 1;
      enter();
      return hear();
    }
    onward(run);
    save.now = run;
    keep();
    enter();
    hear();
  }, 2050);
}
function enter() {
  timers.forEach(clearTimeout);
  timers = [];
  busy = false;
  sel = null;
  more = 0;
  Object.assign(me, { deep: 0, going: false });
  build(stroll ? ALL : street().plots);
  const had = stroll ? save.all : run.seen;
  for (const l of lots) if (had.includes(l.id)) show(l, 1);
  me.x = -40;
  me.to = 10;
  // 道のはしからはしまで、いちど見わたす
  cam.slow = !stroll;
  cam.to = bound(0);
  cam.x = calm || stroll ? cam.to : bound(wide);
  svg.classList.remove('gone');
  head();
  askLine(false);
  look();
  person();
  go();
  see('気になる所を押すと、近くで見られます。');
  tools();
}
function begin(fromStart) {
  sfx.ring();
  stroll = kid = false;
  run = !fromStart && save.now ? clean(save.now) : fresh();
  save.now = run;
  app.dataset.screen = 'play';
  $('over').hidden = true;
  enter();
  // はじめの1こと。道は、あいさつのあとで
  if (run.at === 0 && !run.seen.length) {
    talk(HELLO);
    see('');
    busy = true;
    buttons(['うん、聞いてる', () => ((busy = false), hear(), see('気になる所を押すと、近くで見られます。横になぞると、道の先まで見えます。'), tools()), 'main']);
  } else hear();
}
const hear = () => talk([street().ask]);

/* ---- 着いたあと ---- */
function arrive(l) {
  keep();
  sel = 'uchi';
  me.to = l.x + 205;
  cam.to = bound(l.x + PARK.tree - 40);
  go();
  askLine(false);
  see('小さな公園。葉の落ちた木が1本。');
  talk([LAST.first], () =>
    buttons(
      ...LAST.picks.map((p) => [
        p.say,
        () => {
          buttons();
          talk(p.back, () => buttons(['……', () => (buttons(), talk([LAST.tree], () => buttons([LAST.answer, fruit, 'main']))), 'main']));
        },
      ]),
    ),
  );
  const fruit = () => {
    buttons();
    see('てっぺんに、だいだい色の実が1つだけ。');
    me.to = l.x + PARK.tree - 56;
    go();
    talk([LAST.end[0]], () =>
      buttons([
        'うん、1つ',
        () => {
          buttons();
          bloom(l, 1, 1800);
          sfx.old();
          see('昔は、おばあちゃんの家。');
          talk([LAST.end[1]], () =>
            buttons([
              '鳥のぶん',
              () => {
                buttons();
                bloom(l, 0, 1500);
                see('');
                later(() => bird(l), 900);
                talk([LAST.end[2]], () => later(() => (talk([LAST.end[3]]), buttons([LAST.bye, finish, 'main'])), 2600));
              },
              'main',
            ]),
          );
        },
        'main',
      ]),
    );
  };
}
/** 鳥が来て、実をつつく */
function bird(l) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const [fx, fe] = PARK.fruit;
  const draw = (wing, peck) => `<g transform="rotate(${peck})"><path fill="#6b5a52" d="M-24 6Q-14 -12 4 -10Q16 -10 18 -2Q12 12 -6 11L-34 16L-24 6Z"/><path fill="#efe6d6" d="M-6 9Q8 9 14 1Q4 2 -6 9Z"/><circle cx="11" cy="-4" r="1.8" fill="#14181a"/><path fill="#d99a35" d="M17 -4l9 3-9 2z"/><path fill="#53453f" d="M-12 -3Q0 -8 6 -1L${-10} ${wing}Z"/></g>`;
  l.el.querySelector('.fruit').parentNode.insertBefore(g, l.old);
  const t0 = performance.now();
  sfx.bird();
  const f = (t) => {
    if (!g.isConnected) return;
    const k = calm ? 1 : Math.min(1, (t - t0) / 1500);
    const e = 1 - (1 - k) ** 3;
    const x = fx - 32 - (1 - e) * 330;
    const y = -fe - 4 - (1 - e) * 120 + Math.sin(k * Math.PI) * 30;
    const s = (t - t0) / 1000;
    const peck = k < 1 || calm ? 0 : Math.max(0, Math.sin(s * 7)) * (Math.sin(s * 1.3) > 0 ? 24 : 0);
    g.setAttribute('transform', `translate(${x} ${y})`);
    g.innerHTML = draw(k < 1 ? Math.sin(t / 45) * 24 : 9, peck);
    if (!calm) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
function finish() {
  buttons();
  sfx.done();
  save.done = true;
  save.best = save.best === null ? run.wrong : Math.min(save.best, run.wrong);
  const r = run;
  keep();
  save.now = null;
  write(`${SLUG}:kiroku`, save);
  $('lines').replaceChildren();
  const left = ALL.length - save.all.length;
  $('talk').scrollTop = 0;
  const h = document.createElement('p');
  h.textContent = r.wrong ? `おつかいは、これでおしまい。より道は ${r.wrong}回。` : 'おつかいは、これでおしまい。1回もまよわなかった。';
  $('lines').append(h);
  see(left ? `この町には、まだ昔の顔を見ていない所が ${left}か所あります。` : '23か所、ぜんぶの昔を見ました。');
  buttons(['昔の町を歩く', walk], ['帰り道', goHome, 'main']);
  photo(r).catch(() => undefined).then((image) => {
    if (app.dataset.screen !== 'play') return;
    try {
      const side = names(r.side);
      parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `「もうない店を、右」おばあちゃんの道案内で、着いた\n${verdict(r)}・聞きかえした ${r.asked}回${side.length ? `\n寄ったのは、もうない ${side.slice(0, 4).join('・')}${side.length > 4 ? '…' : ''}` : ''}`, ...(image ? { image } : {}) }, location.origin);
    } catch {
      /* 送れない所では、送らない */
    }
  });
}
/** 送る絵。寄り道した所だけ昔の姿で、答えの角は出さない */
async function photo(r) {
  const goals = STREETS.map((s) => s.goal);
  const ids = [...r.side.filter((id) => id !== 'uchi').slice(-3)];
  for (const id of ['photo', 'toko', 'shichi', 'futon']) if (ids.length < 3 && !ids.includes(id) && !goals.includes(id)) ids.push(id);
  let x = 0;
  const body = ids
    .map((id, i) => {
      const w = ART[id].w + LANE;
      const old = r.side.includes(id);
      const s = `<g transform="translate(${x} 0)"><clipPath id="p${i}"><rect y="-500" width="${w + 1}" height="620"/></clipPath><g clip-path="url(#p${i})">${old ? dusk(w + 1, i + 2) + lane(ART[id].w, DUSK) + ART[id].old() : lane(ART[id].w, DAY) + ART[id].now()}</g></g>`;
      x += w;
      return s;
    })
    .join('');
  const h = 640 * (x / 1280);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 ${-(h - 44)} ${x} ${h}" font-family="serif" font-weight="700"><rect y="-900" width="${x}" height="900" fill="#e4e8e8"/><rect width="${x}" height="120" fill="#8f9a9e"/><rect width="${x}" height="13" fill="#b4bcbd"/>${body}</svg>`)}`;
  await img.decode();
  await document.fonts.load('700 40px Decol', 'た');
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = '#fbeccb';
  g.fillRect(0, 0, 1280, 800);
  g.drawImage(img, 0, 160);
  g.fillStyle = '#33262b';
  g.font = '700 44px Decol, serif';
  g.fillText('「まず、たばこ屋さんの角をまがって」', 28, 70);
  g.font = '700 32px Decol, serif';
  g.fillStyle = '#c93a26';
  g.fillText(r.wrong ? `その店は、もうない。より道 ${r.wrong}回で着いた` : 'その店は、もうない。1回もまよわずに着いた', 46, 126);
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- 帰り道 ---- */
function goHome() {
  sfx.wake();
  stroll = false;
  kid = true;
  run = fresh();
  app.dataset.screen = 'play';
  enter();
  busy = true;
  see('公園にいた子が、ついてきた。');
  talk(KID_HELLO, () => buttons(['じゃあ、おねがい', () => ((busy = false), hear(), see('ユイの言う所をさがします。気になる所を押してみて。'), tools()), 'main']));
  buttons();
}
function chooseKid(l) {
  const ok = l.id === street().goal;
  if (!run.seen.includes(l.id)) {
    run.seen.push(l.id);
    if (!ok) run.wrong += 1;
  }
  bloom(l, 1);
  sfx.kid();
  see(ok ? `ユイには、${PLOTS[l.id].now}がこう見えている。` : `ユイの町では、ここは${PLOTS[l.id].now}ではないらしい。`);
  askLine(!ok);
  talk(KID_SAY[l.id], () => {
    busy = false;
    if (ok) buttons(['この角を入っていく', onNext, 'main']);
    else tools();
  });
}
/** 駅に着いた */
function station() {
  kid = false;
  build(['gas']);
  kid = true;
  Object.assign(me, { deep: 0, going: false, x: -30, to: 30 });
  svg.innerHTML = `<rect x="-900" y="-${TOP + 20}" width="2000" height="${TOP + 40}" fill="#e4e8e8"/>${far(-900, 2000, '#d6dddd', 3)}<rect x="-900" y="0" width="2000" height="120" fill="#8f9a9e"/><rect x="-900" y="0" width="2000" height="13" fill="#b4bcbd"/>${box(-110, 0, 390, 172, '#c3cbcb')}${poly('#63727b', -130, 172, -96, 214, 266, 214, 300, 172)}${box(16, 0, 138, 112, '#3e4b54')}${[34, 74, 114].map((x) => box(x, 0, 22, 44, '#a3b9c3')).join('')}${circ(85, 193, 14, '#f0f2ef')}${line('#3e4b54', 3, 85, 193, 85, 202)}${line('#3e4b54', 3, 85, 193, 91, 190)}<text x="85" y="-130" font-size="30" font-weight="700" text-anchor="middle" fill="#3e4b54">駅</text><g id="me"></g>`;
  lots = [];
  cam.to = cam.x = 85;
  svg.classList.remove('gone');
  $('where').textContent = '駅';
  askLine(false);
  see('');
  buttons();
  go();
  talk(KID_LAST.first, () =>
    buttons(
      ...KID_LAST.picks.map((p) => [
        p.say,
        () => {
          buttons();
          talk([p.back, ...KID_LAST.end], () => buttons([KID_LAST.bye, endHome, 'main']));
        },
      ]),
    ),
  );
}
function endHome() {
  save.kid = true;
  write(`${SLUG}:kiroku`, save);
  sfx.done();
  $('lines').replaceChildren();
  see(run.wrong ? `ユイは、まだ手をふっている。帰りのより道は ${run.wrong}回。` : 'ユイは、まだ手をふっている。帰りは1回もまよわなかった。');
  buttons(['はじめの画面へ', title], ['もう1回、駅から', () => begin(true), 'main']);
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `「もうない店を、右」帰り道は、6さいの子に教えてもらった\n目印は「${KID[0].short}」\n${verdict(run)}` }, location.origin);
  } catch {
    /* 送れない所では、送らない */
  }
}

/* ---- 着いたあとの町 ---- */
function walk() {
  sfx.wake();
  stroll = true;
  kid = false;
  run = fresh();
  app.dataset.screen = 'play';
  enter();
  talk([STROLL]);
}
function remember() {
  if (busy || !sel) return;
  busy = true;
  buttons();
  const l = lotOf(sel);
  if (!save.all.includes(sel)) save.all.push(sel);
  keep();
  head();
  bloom(l, 1);
  sfx.old();
  see(`昔は、${PLOTS[l.id].was}。`);
  const full = save.all.length === ALL.length;
  talk(full ? [...PLOTS[l.id].say, ALL_SEEN] : PLOTS[l.id].say, () => {
    busy = false;
    tools();
    if (full) sfx.done();
  });
}

/* ---- 押す・なぞる・キー ---- */
let drag = null;
svg.addEventListener('pointerdown', (e) => {
  drag = { id: e.pointerId, x: e.clientX, from: cam.to, moved: false };
});
addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const d = e.clientX - drag.x;
  if (!drag.moved && Math.abs(d) < 7) return;
  drag.moved = true;
  cam.slow = false;
  const r = $('pic').getBoundingClientRect();
  cam.to = bound(drag.from - (d * span()) / r.width);
  cam.x = cam.to;
  go();
  look();
});
addEventListener('pointerup', () => setTimeout(() => (drag = null)));
addEventListener('pointercancel', () => (drag = null));
svg.addEventListener('click', (e) => {
  if (drag?.moved) return;
  const p = e.target.closest?.('.plot');
  if (p) pick(p.dataset.id);
});
svg.addEventListener('focusin', (e) => {
  const l = lotOf(e.target.closest?.('.plot')?.dataset.id);
  if (l && !drag && e.target.matches(':focus-visible')) {
    cam.to = bound(l.x + l.w / 2);
    go();
  }
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return $('over').hidden ? app.dataset.screen === 'play' && title() : shut();
  if (!$('over').hidden || app.dataset.screen !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    const i = lots.findIndex((l) => l.id === sel);
    pick(lots[Math.max(0, Math.min(lots.length - 1, i < 0 ? 0 : i + (e.key === 'ArrowLeft' ? -1 : 1)))].id);
  } else if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.plot')) {
    e.preventDefault();
    const id = e.target.closest('.plot').dataset.id;
    if (id === sel) $('btns').querySelector('.main:not(:disabled)')?.click();
    else pick(id);
  } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button')) {
    e.preventDefault();
    $('btns').querySelector('.main:not(:disabled)')?.click();
  } else if (e.key === 'm' || e.key === 'M') toggle();
});
addEventListener('resize', () => {
  if (!lots.length) return;
  cam.x = cam.to = bound(sel ? lotOf(sel).x + lotOf(sel).w / 2 : cam.to);
  look();
});

/* ---- はじめの画面 ---- */
function title() {
  timers.forEach(clearTimeout);
  timers = [];
  token += 1;
  app.dataset.screen = 'title';
  const mid = save.now && (save.now.at || save.now.seen.length);
  $('go').querySelector('b').textContent = mid ? 'つづきから歩く' : '電話に出る';
  $('goNote').textContent = mid ? STREETS[save.now.at].name : save.done ? `昔の町 ${save.all.length} / ${ALL.length}` : '';
  $('goNote').hidden = !$('goNote').textContent;
  $('goWalk').hidden = $('goKid').hidden = !save.done;
  kid = false;
}
function help() {
  $('card').innerHTML = `<h2 id="cardTitle">遊び方</h2><p>おばあちゃんが、電話で道を教えてくれます。でも目印は、もうない店ばかり。</p><p>いまの町を見て、昔その店だった所をさがします。低い窓、2つならんだ入口、変わった形の取っ手。どこかに、なにかが残っています。</p><p>まちがえても、だいじょうぶ。そこが昔は何だったかを、話してくれます。</p><button class="btn main" id="shut">とじる</button>`;
  $('over').hidden = false;
  $('shut').onclick = shut;
  $('shut').focus({ preventScroll: true });
}
function shut() {
  $('over').hidden = true;
  $('goHelp').focus({ preventScroll: true });
}
function marks() {
  $('titleSound').textContent = `音 ${sound.on ? '入' : '切'}`;
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('sound').setAttribute('aria-pressed', String(sound.on));
}
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  marks();
  sfx.step();
}
$('go').onclick = () => begin(false);
$('goWalk').onclick = walk;
$('goKid').onclick = goHome;
$('goHelp').onclick = help;
$('titleSound').onclick = toggle;
$('sound').onclick = toggle;
$('home').onclick = title;
$('over').onclick = (e) => e.target === $('over') && shut();
marks();
title();
