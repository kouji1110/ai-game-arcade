/* ロープの週: 画面と進みかた。しくみは rope.js、部屋の絵・音・手形は game.js のものを借りる */
import { FINALE, KEPT, LAST_DIARY, ROPED, SHORT, SUNDAY, WEEKS, morning, plans, routes, spare } from './rope.js';
import { act, best } from './logic.js';

const $ = (id) => document.getElementById(id);
const NAMES = { button: 'ボタン', cat: 'ねこ', vase: 'ツボ', pic: '絵', win: '窓', fire: 'ろうそく', cards: 'トランプの塔', ball: 'ふうせん' };
/** ロープの、左右の支えと高さ。床の物は柱、壁の物は鋲（びょう） */
const AT = { button: [14, 82, 366, 1], cards: [94, 170, 372, 1], cat: [176, 276, 366, 1], ball: [392, 468, 360, 1], pic: [142, 278, 168, 0], win: [12, 132, 132, 0], fire: [286, 362, 168, 0], vase: [284, 364, 276, 0] };
const KNOB = '#f2b52c';
function line(k, fresh = false) {
  const [a, b, y, floor] = AT[k];
  const sag = (b - a) * 0.3;
  const d = `M${a} ${y}Q${(a + b) / 2} ${y + sag * 2} ${b} ${y}`;
  const post = (x) => (floor ? `<path d="M${x} 408V${y}M${x - 9} 409H${x + 9}" stroke="#1b1210" stroke-width="6" stroke-linecap="round"/>` : '') + `<circle cx="${x}" cy="${y}" r="7" fill="${KNOB}" stroke="#1b1210" stroke-width="2"/>`;
  return `<g class="rope${fresh ? ' is-new' : ''}" data-rope="${k}"><g><path d="${d}" fill="none" stroke="#1b1210" stroke-width="12" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fbf0dc" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#7d2fa0" stroke-width="8" stroke-dasharray="7 9"/>${post(a)}${post(b)}</g></g>`;
}

export function ropeWeek({ svg, begin, over, title, report, save, keep, later, happen, paint, sfx, g, step }) {
  // days は、夜ごとにさわった順（絵の人も入る）
  const r = { week: 0, day: 0, days: [], back: 0 };
  const things = (list) => [...new Set(list)].filter((k) => k !== 'man');
  const week = () => WEEKS[r.week];
  const last = () => r.week === WEEKS.length;
  const roped = () => (last() ? FINALE : things(r.days.flat()));
  const next = () => Math.min(WEEKS.length, WEEKS.findIndex((_, i) => !save.rope.done.includes(i)) < 0 ? WEEKS.length : WEEKS.findIndex((_, i) => !save.rope.done.includes(i)));
  const put = (day = 0, days = []) => {
    Object.assign(r, { day, days });
    save.rope.at = last() ? null : { week: r.week, days, back: r.back };
    keep();
    begin(day, 'rope');
  };
  function open(w = next()) {
    const at = save.rope.at;
    r.week = w;
    r.back = 0;
    if (at?.week === w && at.days.length) {
      r.back = at.back;
      return put(at.days.length, at.days);
    }
    put();
  }
  const name = () => (last() ? '日曜の夜' : `${r.week + 1}週め　${r.day + 1}日め`);
  const night = () => (last() ? { items: FINALE, signs: [] } : { items: week().items, signs: week().nights[r.day], s: morning(week(), r.days) });
  /** 部屋ができたあと: ロープと、先の夜の貼り紙 */
  function dress() {
    const fresh = things(r.days.at(-1) ?? []);
    const all = roped().map((k) => line(k, !last() && fresh.includes(k))).join('');
    svg.querySelector('.night').insertAdjacentHTML('beforebegin', last() ? `<g class="thing" data-k="rope" tabindex="0" role="button" aria-label="ロープ">${all}<rect class="hit" x="176" y="350" width="100" height="60"/></g>` : `<g class="ropes">${all}</g>`);
    for (const k of roped()) {
      const t = svg.querySelector(`[data-k="${k}"]`);
      t.tabIndex = -1;
      t.setAttribute('aria-label', `${NAMES[k]}（ロープで、さわれない）`);
    }
    if (last()) return;
    const rest = week().nights.slice(r.day + 1);
    if (rest.length) $('signs').insertAdjacentHTML('beforeend', `<ol class="ahead" aria-label="このあとの貼り紙">${rest.map((ids, i) => `<li><b>${i ? `${r.day + i + 2}日め` : 'あした'}</b><span>${ids.map((id) => SHORT[id]).join('・')}</span></li>`).join('')}</ol>`);
  }
  const lastDay = () => !last() && r.day === week().nights.length - 1;
  const blocks = (k) => k !== 'man' && k !== 'rope' && roped().includes(k);
  function refuse(k) {
    const t = svg.querySelector(`[data-rope="${k}"]`);
    t?.classList.remove('is-shaken');
    void t?.getBoundingClientRect();
    t?.classList.add('is-shaken');
    sfx.touch();
    $('left').textContent = last() ? 'どの物にも、ロープ' : `${NAMES[k]}は、ロープがあってさわれない`;
  }
  /** 夜がおわった。さわった物に、ロープがつく */
  function won(way, n) {
    const touched = things(way);
    const said = (k) => (week().kept ? KEPT[k] : ROPED[k][r.week % 3]);
    const signs = week().nights[r.day].length;
    if (r.day < week().nights.length - 1) {
      const days = [...r.days, way];
      over(`<small class="day">${r.week + 1}週め ${r.day + 1}日めの朝</small><h2 id="cardTitle">館長の日誌</h2><div class="diary">${touched.map((k) => `<p>${said(k)}</p>`).join('')}</div>${r.week === 0 ? '<p>ロープのある物は、もう手ではさわれません。音や風は、とどきます。</p>' : ''}<button class="btn main" id="toNext">次の夜</button><button class="btn" id="toAgain">この夜をやりなおす</button>`);
      $('toNext').onclick = () => put(r.day + 1, days);
      $('toAgain').onclick = () => {
        again();
        begin(r.day, 'rope');
      };
      $('live').textContent = touched.map(said).join('');
      return;
    }
    const w = r.week;
    if (!save.rope.done.includes(w)) save.rope.done.push(w);
    if (!r.back && !save.rope.clean.includes(w)) save.rope.clean.push(w);
    save.rope.at = null;
    keep();
    const all = week().nights.flat().length;
    over(`<small class="day">${w + 1}週めの日曜</small><h2 id="cardTitle">${week().nights.length}晩、ぜんぶやぶった</h2><div class="diary">${SUNDAY[w].map((t) => `<p>${t}</p>`).join('')}</div><p>${r.back ? `やりなおしは、${r.back}回。` : '1回もやりなおさずに、やぶった。'}</p><button class="btn main" id="toNext">${w + 1 < WEEKS.length ? '次の週' : '日曜の夜'}</button><button class="btn" id="toHome">はじめの画面へ</button>`);
    $('toNext').onclick = () => open(w + 1);
    $('toHome').onclick = title;
    report(`さわった物が、つぎの日からロープでさわれなくなる美術館。\n${week().nights.length}晩で貼り紙${all}枚を、${r.back ? `${r.back}回やりなおして` : '1回もやりなおさずに'}やぶった`, week().nights.at(-1)[signs - 1], n, `${week().nights.length}晩、やぶった`);
  }
  /** 日曜の夜、ロープにさわった */
  function fall() {
    g.busy = g.over = true;
    svg.classList.add('fell');
    sfx.event('cards');
    const one = act(g.s, 'win');
    const two = act(one.s, 'ball');
    const log = [...one.log, ...two.log];
    log.forEach((e, i) => later(() => happen(e), 700 + i * step));
    later(() => {
      paint(two.s);
      save.rope.end = true;
      keep();
      $('app').classList.add('morning');
      sfx.clear();
    }, 1500 + log.length * step);
    later(() => {
      over(`<small class="day">月曜の朝</small><h2 id="cardTitle">館長の日誌</h2><div class="diary">${LAST_DIARY.map((t) => `<p>${t}</p>`).join('')}</div><button class="btn main" id="toHome">はじめの画面へ</button>`);
      $('toHome').onclick = title;
      report('館長が、ぜんぶの物にロープを張った。\nだから、ロープにさわった', 'press', 1, 'ロープにさわらないでください');
    }, 2900 + log.length * step);
  }
  /** 今夜はもう、どうやってもやぶれない（夜のはじめから） */
  function stuck() {
    $('left').textContent = 'ロープのない物だけでは、今夜はもうやぶれない';
    $('back').classList.add('call');
  }
  /** やりなおした数。0回で終えた週には、一覧で印がつく */
  function again() {
    if (g.touches && !last()) r.back += 1;
  }
  function yesterday() {
    if (!r.day || g.busy || g.over) return;
    r.back += 1;
    put(r.day - 1, r.days.slice(0, -1));
  }
  const start = () => morning(week(), r.days);
  /** はじめは「とっておく物」。2回めからは、さわる所 */
  function advice() {
    if (!plans(week(), r.day, roped(), start()).length) {
      if (r.day) $('back').classList.add('call');
      return r.day ? 'ヒント: 先の夜で足りなくなる。「きのうへ」' : '';
    }
    if (week().kept) return week().think[r.day] && `ヒント: ${week().think[r.day]}`;
    const s = spare(week(), r.day, roped());
    return s ? `ヒント: ${NAMES[s.k]}は、${s.day === r.day + 1 ? 'あした' : `${s.day + 1}日め`}にいる` : '';
  }
  /** 先の夜をこわさない、今夜ののこりのさわりかた。もう無理なら null */
  function way() {
    if (week().kept) return routes(week(), r.day, roped(), g.s, g.left).map((q) => q.way).sort((a, b) => a.length - b.length)[0] ?? null;
    const p = plans(week(), r.day, roped())[0];
    return best(g.s, g.left, 6, p ? week().items.filter((k) => !p[0].includes(k)) : roped());
  }
  const note = () => (lastDay() ? 'さいごの夜。ロープのない物は、ぜんぶ使える' : week().kept ? (r.day ? 'きのうの部屋の、つづき' : '今週は片づけない。部屋は、あしたもこのまま') : 'さわった物は、あしたからロープでさわれない');
  return { r, open, next, name, night, dress, blocks, refuse, won, fall, stuck, yesterday, advice, way, note, last, lastDay, again, roped, weeks: WEEKS.length };
}
