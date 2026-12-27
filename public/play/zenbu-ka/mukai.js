// むかいあって: スマホをふたりのあいだに置く。むこうの人の側は、さかさまに出す。
// マウスのパソコンでは左と右にならび、キーボードで取る。
import { cardSvg } from './art.js';
import { letters, lengthOf, upperOf } from './logic.js';
import { CARDS } from './words.js';
import { newTable, call, press, clear, turn, settledAt, chase, closest, gapText, SIDES } from './mukai-logic.js';

const BY = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const KEYS = ['UIOPJKL;', 'QWERASDF'];
const CODES = [
  ['KeyU', 'KeyI', 'KeyO', 'KeyP', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'],
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF'],
];
const BACK = '<svg class="ura" viewBox="0 0 120 168" aria-hidden="true"><path fill="#d63a26" d="M0 0h120v168H0z"/><path d="M12 12h96v144H12z" fill="none" stroke="#fbf3e0" stroke-width="3"/><path d="M60 52v64M34 84h52" stroke="#fbf3e0" stroke-width="3"/></svg>';

export function createMukai({ $, app, palm, slap, calm, readOut, nowT, hush, unlock, title }) {
  const root = $('mukai');
  const side = (s) => root.querySelector(`[data-side='${s}']`);
  const part = (s, name) => side(s).querySelector(`.${name}`);
  let t = null;
  let phase = 'off'; // wait ふたりを待つ・read・after・end・away
  let ready = [false, false];
  let told = [false, false];
  let took = 0; // さいごに取られた時刻。おそかったほうに、差を言う
  let timers = [];
  const later = (fn, sec) => timers.push(setTimeout(fn, Math.max(0, sec * 1000)));
  const still = () => (timers.forEach(clearTimeout), (timers = []));
  const keys = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

  function gate(s, big, small, button, extra = '') {
    const g = part(s, 'm-gate');
    g.hidden = false;
    g.innerHTML = `<h2>${big}</h2><p>${small}</p>${extra}<button class="btn main">${button}</button>`;
    g.querySelector('button').addEventListener('click', () => {
      if (ready[s]) return;
      unlock();
      ready[s] = true;
      slap();
      if (ready[0] && ready[1]) return begin();
      g.querySelector('button').textContent = '相手を待っています';
      g.querySelector('button').classList.remove('main');
    });
  }
  function open() {
    still();
    hush();
    t = newTable();
    ready = [false, false];
    told = [false, false];
    phase = 'wait';
    app.dataset.screen = 'mukai';
    root.toggleAttribute('data-keys', keys());
    for (const s of SIDES) {
      line(s, '', '');
      part(s, 'm-note').textContent = '';
      const who = root.hasAttribute('data-keys') ? (s ? '左の人' : '右の人') : 'こちら側の人';
      gate(s, who, `読まれた歌の絵を、自分の側で先に取る。<br />勝っているほうは、リードした枚数だけ<br />自分のカードが裏返ります。${root.hasAttribute('data-keys') ? '<br />カードの字のキーで取ります。' : ''}`, '準備できた');
    }
    counts();
    deal();
  }
  function begin() {
    // もう1回: 新しい絵をならべてから始める
    if (phase === 'end') {
      t = newTable();
      told = [true, true];
      counts();
      deal();
    }
    for (const s of SIDES) part(s, 'm-gate').hidden = true;
    phase = 'after';
    note(0, '絵をよく見て', 1.6);
    note(1, '絵をよく見て', 1.6);
    later(next, 2);
  }

  /* ---------- 見せる ---------- */
  function deal() {
    for (const s of SIDES) {
      part(s, 'm-cards').replaceChildren(
        ...t.seats[s].map((id, i) => {
          const b = document.createElement('button');
          b.className = 'm-card';
          b.dataset.at = i;
          b.tabIndex = -1;
          b.setAttribute('aria-label', `${s ? 'むこう' : '手前'}の絵 ${i + 1}`);
          b.innerHTML = `<span class="m-flip"><span class="m-face"></span>${BACK}</span><kbd>${KEYS[s][i]}</kbd>`;
          return b;
        }),
      );
    }
    paint();
    layout();
  }
  function paint() {
    for (const s of SIDES)
      part(s, 'm-cards')
        .querySelectorAll('.m-card')
        .forEach((b, i) => {
          const id = t.seats[s][i];
          b.classList.toggle('is-gone', !id);
          b.classList.toggle('is-down', !!id && t.down[s].has(id));
          b.classList.remove('is-this', 'is-no');
          if (id && b.dataset.card !== id) {
            b.querySelector('.m-face').innerHTML = cardSvg(id, 'aria-hidden="true"');
            if (!calm && phase === 'after') b.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], 260);
          }
          b.dataset.card = id ?? '';
        });
  }
  function layout() {
    if (!t || app.dataset.screen !== 'mukai') return;
    const box = part(0, 'm-half').getBoundingClientRect();
    const gap = Math.max(5, Math.min(12, box.width * 0.014));
    let best = { w: 0 };
    for (const cols of [2, 4, 8]) {
      const rows = 8 / cols;
      const w = Math.min((box.width - 16 - gap * (cols - 1)) / cols, ((box.height - 16 - gap * (rows - 1)) / rows) * (120 / 168), 170);
      if (w > best.w + 0.5) best = { w, cols };
    }
    root.style.setProperty('--w', `${best.w}px`);
    root.style.setProperty('--cols', best.cols);
    root.style.setProperty('--gap', `${gap}px`);
  }
  const line = (s, up, low) => {
    part(s, 'm-up').innerHTML = up;
    part(s, 'm-low').innerHTML = low;
  };
  function counts() {
    for (const s of SIDES) part(s, 'm-point').textContent = t.points[s];
  }
  function note(s, text, sec = 2) {
    const n = part(s, 'm-note');
    n.textContent = text;
    n.classList.remove('is-on');
    void n.offsetWidth;
    n.classList.add('is-on');
    n.style.animationDuration = `${sec}s`;
  }
  const cardOf = (s, id) => part(s, 'm-cards').querySelector(`[data-card='${id}']`);
  function hand(s, el, ok) {
    if (calm || !el) return;
    const d = document.createElement('span');
    d.className = 'm-palm';
    d.innerHTML = palm(s ? '#6fb3c4' : '#f7cfa6');
    el.append(d);
    d.animate([{ transform: 'translateY(50%) scale(1.2)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1, offset: 0.75 }, { transform: 'none', opacity: 0 }], ok ? 700 : 480).finished.then(() => d.remove(), () => d.remove());
  }

  /* ---------- 読む ---------- */
  function put(id, k) {
    const at = k < upperOf(id) ? 'm-up' : 'm-low';
    for (const s of SIDES) part(s, at).append(letters(id)[k]);
  }
  async function next() {
    still();
    turn(t);
    paint();
    counts();
    let news = false;
    for (const s of SIDES) {
      line(s, '', '');
      if (!told[s] && t.down[s].size) {
        told[s] = news = true;
        note(s, 'リードしたので、1枚裏返り', 1.7);
      }
    }
    const id = call(t);
    phase = 'ready';
    // はじめて裏返ったことを言うあいだは、読まない
    if (news && !(await new Promise((ok) => later(() => ok(phase === 'ready'), 1.7)))) return;
    if (!(await readOut(id, put))) return;
    if (phase !== 'ready') return;
    phase = 'read';
    later(nobody, lengthOf(id) + 6);
  }
  function grab(s, el) {
    const id = el?.dataset.card;
    if (!id) return;
    if (phase === 'after' && id === took?.id && s !== took.side) {
      const now = nowT();
      const late = now - took.at;
      chase(t, s, id, now);
      if (late < 2 && !t.out[s]) note(s, `${gapText(late)}秒おそかった！`);
      took = null;
      return;
    }
    if (phase !== 'read') return;
    const at = nowT();
    const r = press(t, s, id, at);
    if (!r) return;
    slap(r.right);
    hand(s, el, r.right);
    counts();
    if (!r.right) {
      el.classList.remove('is-no');
      void el.offsetWidth;
      el.classList.add('is-no');
      note(s, r.gave ? 'お手つき。1枚わたして、休み' : 'お手つき。この歌は休み');
      if (r.gave) note(1 - s, '1枚もらった！', 1.4);
      if (t.out[0] && t.out[1]) (still(), later(nobody, 0.9));
      return;
    }
    took = { id, side: s, at };
    show();
    note(s, r.blind ? '裏のまま取った！' : '取った！');
  }
  /** 歌と、その絵を見せる。1こまおいて、つぎへ。 */
  function show() {
    const id = t.reading;
    const key = settledAt(t);
    phase = 'after';
    still();
    hush();
    const up = letters(id).slice(0, upperOf(id)).map((c, i) => (i === key - 1 ? `<b>${c}</b>` : c)).join('');
    for (const s of SIDES) {
      line(s, up, `${BY[id].text[1]}　${BY[id].text[2]}`);
      const el = cardOf(s, id);
      el?.classList.add('is-this');
      el?.classList.remove('is-down');
    }
    later(tidy, Math.max(2.1, Math.min(4, lengthOf(id) - nowT() + 0.6)));
  }
  function nobody() {
    if (phase !== 'read') return;
    took = null;
    show();
    for (const s of SIDES) note(s, 'だれも取れなかった');
  }
  function tidy() {
    if (clear(t)) return next();
    paint();
    finish();
  }
  /** いちばんの接戦。両側に、それぞれの人から見た言い方で出す。 */
  function recap(s) {
    const c = closest(t.log);
    if (!c) return '';
    const who = root.hasAttribute('data-keys') ? (c.side ? '左の人' : '右の人') : c.side === s ? 'あなた' : '相手';
    const read = letters(c.id).slice(0, c.k).join('');
    const tail = c.kind === 'near' ? `${gapText(c.late)}秒の差` : c.kind === 'early' ? `${c.need}文字めで決まる歌` : `たった${c.k}文字`;
    const head = c.kind === 'near' ? 'いちばんの接戦' : 'だれも追いつけなかった1枚';
    return `<figure class="m-best">${cardSvg(c.id, 'aria-hidden="true"')}<figcaption><b>${head}</b><span>「${read}」で${who}が取った</span><em>${tail}</em></figcaption></figure>`;
  }
  function finish() {
    phase = 'end';
    still();
    ready = [false, false];
    const [a, b] = t.points;
    for (const s of SIDES) {
      line(s, '', '');
      part(s, 'm-note').classList.remove('is-on');
      const d = t.points[s] - t.points[1 - s];
      const blind = t.log.filter((x) => x.side === s && x.blind).length;
      gate(s, d > 0 ? `${d}枚差で勝ち` : d < 0 ? `${-d}枚差で負け` : 'ひきわけ', `${t.points[s]}対${t.points[1 - s]}${blind ? `。裏のまま取ったのが${blind}枚` : ''}`, 'もう1回', recap(s));
    }
    counts();
    report(a, b);
  }
  function report(a, b) {
    try {
      parent.postMessage({ type: 'arcade:result', slug: 'zenbu-ka', text: `ぜんぶ「か」のかるた、むかいあって勝負。\n${Math.max(a, b)}対${Math.min(a, b)}${a === b ? 'でひきわけ' : ''}。リードすると、自分のカードが裏返る。` }, location.origin);
    } catch {
      /* 送る相手がいない */
    }
  }

  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.m-card');
    if (el) (e.preventDefault(), grab(Number(el.closest('[data-side]').dataset.side), el));
  });
  addEventListener('keydown', (e) => {
    if (app.dataset.screen !== 'mukai' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    for (const s of SIDES) {
      const i = CODES[s].indexOf(e.code);
      if (i >= 0 && ['read', 'after'].includes(phase)) grab(s, part(s, 'm-cards').children[i]);
    }
  });
  $('mHome').addEventListener('click', () => title());
  addEventListener('resize', layout);
  return {
    open,
    layout,
    stop() {
      still();
      phase = 'off';
    },
    /** 画面を閉じているあいだは読まない。もどったら、同じ歌を読みなおす。 */
    away(gone) {
      if (gone && ['ready', 'read'].includes(phase)) (still(), hush(), (phase = 'away'));
      else if (!gone && phase === 'away') reread();
    },
  };
  async function reread() {
    phase = 'ready';
    for (const s of SIDES) line(s, '', '');
    if (!(await readOut(t.reading, put)) || phase !== 'ready') return;
    phase = 'read';
    later(nobody, lengthOf(t.reading) + 6);
  }
}
