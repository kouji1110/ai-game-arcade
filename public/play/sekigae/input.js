// 席替え: ドラッグとキーボードの操作。game.js から呼ぶ。
window.SekigaeInput = function (api) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const seatsEl = $('seats');
  const trayEl = $('tray');
  const cluesEl = $('clues');
  const S = api.sheets;
  let dragEndAt = 0;

  // ---------- ドラッグ ----------
  let drag = null;
  function dragTarget(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    return el.closest('.seat') || el.closest('#tray');
  }
  function onDown(e) {
    const cur = api.getCur();
    if (!cur || cur.solved || cur.review || (e.button !== undefined && e.button > 0) || drag) return;
    const el = e.target.closest('.seat, .tb');
    if (!el) return;
    const s = el.classList.contains('seat') ? api.occupants()[+el.dataset.seat] : el.dataset.s !== undefined ? +el.dataset.s : -1;
    if (s < 0 || cur.locked[s]) return;
    drag = { s, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, node: null, over: null };
  }
  function onMove(e) {
    const cur = api.getCur();
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 10) return;
      drag.on = true;
      cur.sel = drag.s;
      cur.dragS = drag.s;
      api.update();
      drag.node = document.createElement('div');
      drag.node.className = 'drag';
      drag.node.innerHTML = api.tokHtml(drag.s);
      document.body.appendChild(drag.node);
    }
    drag.node.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    const t = dragTarget(e.clientX, e.clientY);
    if (t !== drag.over) {
      if (drag.over) drag.over.classList.remove('over');
      drag.over = t;
      if (t) t.classList.add('over');
    }
  }
  function onUp(e) {
    const cur = api.getCur();
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    dragEndAt = performance.now();
    if (d.node) d.node.remove();
    if (d.over) d.over.classList.remove('over');
    cur.dragS = -1;
    const t = e.type === 'pointercancel' ? null : dragTarget(e.clientX, e.clientY);
    if (t && t.classList.contains('seat')) {
      if (!api.moveStudent(d.s, +t.dataset.seat)) api.update();
    } else if (t && cur.pos[d.s] >= 0) {
      api.moveStudent(d.s, -1);
    } else {
      cur.sel = -1;
      api.update();
    }
  }
  seatsEl.addEventListener('pointerdown', onDown);
  trayEl.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  // ---------- キーボード ----------
  function visible(el) {
    return el.offsetParent !== null && !el.closest('[hidden]');
  }
  function scopeEl() {
    return S.isOpen() ? $('sheet') : $(app.dataset.screen);
  }
  function firstFocus() {
    const sc = scopeEl();
    return sc.querySelector('.primary, .poster-btn.main') || (sc.id === 'play' ? trayEl.querySelector('button') || seatsEl.querySelector('button') : sc.querySelector('button'));
  }
  /** 矢印キー: いま選んでいるボタンから、その向きでいちばん近いボタンへ。 */
  function moveFocus(dx, dy) {
    const sc = scopeEl();
    const a = document.activeElement;
    if (!a || a === document.body || !sc.contains(a)) {
      const f = firstFocus();
      if (f) f.focus();
      return;
    }
    const r = a.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let best = null;
    let bestScore = 1e9;
    Array.prototype.forEach.call(sc.querySelectorAll('button'), (el) => {
      if (el === a || !visible(el)) return;
      const q = el.getBoundingClientRect();
      const x = q.left + q.width / 2 - cx;
      const y = q.top + q.height / 2 - cy;
      const along = dx ? x * dx : y * dy;
      const across = dx ? Math.abs(y) : Math.abs(x);
      if (along < 6) return;
      const score = along + across * 2.5;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    });
    if (best) {
      best.focus();
      if (best.scrollIntoView && cluesEl.contains(best)) best.scrollIntoView({ block: 'nearest' });
    }
  }
  window.addEventListener('keydown', (e) => {
    const cur = api.getCur();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (dir) {
      e.preventDefault();
      moveFocus(dir[0], dir[1]);
      return;
    }
    const onButton = e.target && e.target.tagName === 'BUTTON';
    if (k === ' ' && !onButton) e.preventDefault();
    if (S.isOpen()) {
      if (k === 'Escape') S.dismiss();
      else if ((k === 'Enter' || k === ' ') && !onButton) {
        const f = firstFocus();
        if (f) f.click();
      }
      return;
    }
    if (app.dataset.screen === 'title') {
      if ((k === 'Enter' || k === ' ') && !onButton) {
        const f = firstFocus();
        if (f) f.click();
      }
      return;
    }
    if (!cur || e.repeat) return;
    const low = k.length === 1 ? k.toLowerCase() : k;
    if (low === 'z') api.undo();
    else if (low === 'r') api.resetAll();
    else if (low === 'h') api.hint();
    else if (low === 'd') api.decide();
    else if (low === 'm') api.toggleSound();
    else if (k === 'Escape') {
      // えらんでいるものを外すだけ（Esc は全画面をやめるキーでもあるので、タイトルへはもどらない）
      cur.sel = -1;
      cur.focus = -1;
      api.update();
    } else if (k === 'Backspace' || k === 'Delete') {
      e.preventDefault();
      const b = e.target && e.target.closest ? e.target.closest('.seat') : null;
      const s = b ? api.occupants()[+b.dataset.seat] : cur.sel;
      if (s >= 0 && cur.pos[s] >= 0) api.moveStudent(s, -1);
      else api.nope(b || trayEl, 'はずす生徒がいません');
    }
  });

  return { justDragged: () => performance.now() - dragEndAt < 120 };
};
