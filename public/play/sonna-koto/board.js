/*
 * 一言を書いた6枚のふだ。変わったふだだけが、駅の案内板のように、ぱたっと返る。
 * 字の大きさは、ふだの大きさと言葉の長さから決める（どんなに長い言葉も、ふだから出ない）。
 */
import { FIELDS, JOIN, split, words } from './logic.js';
import { BIGGER } from './words.js';

export const FONT = "Fuda, -apple-system, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', sans-serif";
const pen = document.createElement('canvas').getContext('2d');
const wide = new Map();
/** 1px の字で書いたときの幅。 */
export function unit(text) {
  if (!wide.has(text)) {
    pen.font = `900 100px ${FONT}`;
    wide.set(text, pen.measureText(text).width / 100);
  }
  return wide.get(text);
}
export const forgetWidths = () => wide.clear();
const esc = (t) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
/** 「とても大きな」は小さく上の行に、もとの言葉は大きく。助詞は小さく続ける。 */
export function plate(field, word, w, h) {
  const [big, base] = field === 'who' || field === 'what' ? split(word) : [0, word];
  const join = JOIN[field];
  const room = w - Math.max(14, h * 0.32);
  const size = Math.min(h * (big ? 0.5 : 0.62), room / (unit(base) + unit(join) * 0.62));
  const over = big ? Math.min(h * 0.27, room / unit(BIGGER[big])) : 0;
  return `<span class="t">${big ? `<small style="font-size:${over.toFixed(1)}px">${BIGGER[big]}</small>` : ''}<span class="line" style="font-size:${size.toFixed(1)}px">${esc(base)}${join ? `<i>${join}</i>` : ''}</span></span>`;
}

export function makeBoard(el, { calm = () => false, onFlap = () => {} } = {}) {
  el.innerHTML = FIELDS.map((f) => `<div class="fuda" data-f="${f}"></div>`).join('');
  const cards = Object.fromEntries([...el.children].map((c) => [c.dataset.f, c]));
  let shown = null;
  let marked = [];
  let turn = 0;
  let flipping = 0;
  const boxes = () => FIELDS.map((f) => [f, cards[f].clientWidth, cards[f].clientHeight]);
  const still = (f, word, w, h) => {
    cards[f].innerHTML = `<div class="plate${marked.includes(f) ? ' hi' : ''}">${plate(f, word, w, h)}</div>`;
  };
  /** 大きさが変わったら、書きなおす。返っている間は待つ（途中で書きなおすと、止まって見える）。 */
  function lay() {
    if (!shown || flipping) return;
    for (const [f, w, h] of boxes()) if (w && h) still(f, shown[f], w, h);
  }
  /** 動きが終わるまで。画面が裏に回るなどして終わりの知らせが来なくても、時間がたてば進む。 */
  const move = (part, frames, duration, easing) => Promise.race([part.animate(frames, { duration, easing, fill: 'forwards' }).finished.catch(() => {}), new Promise((done) => setTimeout(done, duration + 120))]);
  /** 1枚を1回返す。上半分が前に倒れて、下半分になる。 */
  async function flap(f, from, to, w, h, ms, was) {
    const a = `<div class="plate${was ? ' hi' : ''}">${plate(f, from, w, h)}</div>`;
    const b = `<div class="plate hi">${plate(f, to, w, h)}</div>`;
    cards[f].innerHTML = `<div class="half up">${b}</div><div class="half down">${a}</div><div class="half up flap">${a}</div><div class="half down flap">${b}</div>`;
    const [, , fall, land] = cards[f].children;
    land.style.transform = 'rotateX(90deg)';
    await move(fall, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], ms * 0.45, 'ease-in');
    onFlap();
    await move(land, [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)', offset: 0.55 }, { transform: 'rotateX(22deg)', offset: 0.75 }, { transform: 'rotateX(0)' }], ms * 0.75, 'ease-out');
  }
  /** 数は、途中の数をぱらぱらと通っていく。 */
  function through(a, b) {
    const [p, q] = [parseInt(a, 10), parseInt(b, 10)];
    const n = Math.min(4, Math.abs(q - p));
    return Array.from({ length: n }, (_, i) => `${Math.round(p + ((q - p) * (i + 1)) / n)}こ`);
  }
  async function set(state, { flip = true } = {}) {
    const next = words(state);
    const before = shown;
    const old = marked;
    shown = next;
    marked = before && flip ? FIELDS.filter((f) => before[f] !== next[f]) : [];
    const me = ++turn;
    if (!before || !flip || calm()) {
      for (const [f, w, h] of boxes()) if (w && h) still(f, next[f], w, h);
      return;
    }
    flipping++;
    await Promise.all(boxes().map(async ([f, w, h]) => {
      if (!marked.includes(f)) return still(f, next[f], w, h);
      const steps = f === 'n' ? through(before.n, next.n) : [next[f]];
      let from = before[f];
      for (const [i, to] of steps.entries()) {
        if (turn !== me) return undefined;
        await flap(f, from, to, w, h, i === steps.length - 1 ? 420 : 120, i > 0 || old.includes(f));
        from = to;
      }
      if (turn === me) still(f, next[f], w, h);
      return undefined;
    }));
    flipping--;
    if (turn === me) lay();
  }
  const eye = new ResizeObserver(lay);
  eye.observe(el);
  return { set, lay, disconnect: () => eye.disconnect() };
}
