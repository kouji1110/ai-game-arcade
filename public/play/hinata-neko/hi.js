/*
 * ひなたねこ「日がまわる」: 盤の上にかかる日。押すと朝と夕方が入れかわり、横へ動かすと、指についてくる。
 * 窓の光（hikari）は盤より横に長い1枚で、朝は左へ引いてあり、夕方までに右へすべる。
 */
const CELL = 40;
const still = matchMedia('(prefers-reduced-motion: reduce)');

export function openSun(el, { can, at, turned }) {
  const sun = el.querySelector('.ohi');
  let p = null;
  let pane = null;
  let when = 0;
  let t = 0;
  let frame = 0;
  const put = (v) => {
    t = v;
    // 空の弧（M12 40 Q100 -8 188 40）の上の点
    const x = 12 + 176 * t;
    const y = 40 * (1 - t) ** 2 - 16 * t * (1 - t) + 40 * t * t;
    sun.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    pane?.setAttribute('transform', `translate(${(-(1 - t) * p.shift * CELL).toFixed(2)} 0)`);
    at(t);
  };
  const glide = () => {
    cancelAnimationFrame(frame);
    if (still.matches) return put(when);
    const from = t;
    const began = performance.now();
    const ms = 250 + 600 * Math.abs(when - from);
    const go = (now) => {
      const k = Math.min(1, Math.max(0, now - began) / ms);
      put(from + (when - from) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2));
      if (k < 1) frame = requestAnimationFrame(go);
    };
    frame = requestAnimationFrame(go);
  };
  const turn = (to, byHand = false) => {
    const changed = when !== to;
    when = to;
    el.setAttribute('aria-checked', String(!!when));
    el.dataset.when = when ? 'yuu' : 'asa';
    if (changed) turned(when, byHand);
    glide();
  };
  let hold = null;
  el.addEventListener('pointerdown', (e) => {
    if (!can()) return;
    hold = { x: e.clientX, moved: false };
    try {
      el.setPointerCapture(e.pointerId);
    } catch (err) {}
  });
  el.addEventListener('pointermove', (e) => {
    if (!hold) return;
    if (!hold.moved && Math.abs(e.clientX - hold.x) < 8) return;
    hold.moved = true;
    cancelAnimationFrame(frame);
    const box = el.querySelector('svg').getBoundingClientRect();
    put(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)));
  });
  let dragged = false;
  const up = () => {
    dragged = !!hold?.moved;
    if (dragged) turn(t > 0.5 ? 1 : 0, true);
    hold = null;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  // 押しただけ、または Enter・スペース
  el.addEventListener('click', () => {
    if (dragged) dragged = false;
    else if (can()) turn(1 - when, true);
  });
  return {
    /** 盤が始まる。日がまわらない盤では、帯ごと出さない。 */
    start(puzzle) {
      p = puzzle;
      pane = null;
      hold = null;
      cancelAnimationFrame(frame);
      el.hidden = !p.views;
      if (!p.views) return;
      when = 0;
      turned(0, false);
      el.setAttribute('aria-checked', 'false');
      el.dataset.when = 'asa';
      put(0);
    },
    pane(g) {
      if (!p.views) return;
      pane = g;
      put(t);
    },
    turn,
    press: () => turn(1 - when, true),
    /** call = 日のほうを見てほしいとき。finger = 押す指も。 */
    show(call, finger) {
      if (el.hidden) return;
      el.classList.toggle('call', call);
      el.classList.toggle('finger', call && finger);
    },
  };
}
