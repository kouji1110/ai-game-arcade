import { FAR, HOLE, MOON_R, ORDER, PLUS, WATER, ana, believable, edges, fits, kame, outline, over, place, plus, reach, sizeOf, tooSoon } from '../../lib/damashie/ana';
import { SHEET } from '../../lib/damashie/draw';

type Step = 'ready' | 'turn' | 'run' | 'done';

/** 「目の穴の形をはかる」: a window of its own, so that the sheet is as wide as the device and nothing else is to be seen. */
export function measure(signal: AbortSignal): void {
  const open = document.querySelector<HTMLButtonElement>('[data-ana-open]');
  const desk = document.querySelector<HTMLElement>('[data-ana]');
  if (!open || !desk) return;
  const find = <T extends HTMLElement>(name: string) => desk.querySelector<T>(`[data-ana-${name}]`)!;
  const [canvas, say, press, shut] = [find<HTMLCanvasElement>('sheet'), find('say'), find<HTMLButtonElement>('press'), find<HTMLButtonElement>('close')];
  const c = canvas.getContext('2d')!;
  let step: Step = 'ready';
  let at = 0;
  let from = 0;
  let again = 0;
  let id = 0;
  let found: { out: number[]; in: number[] } = { out: [], in: [] };

  const paper = () => {
    const r = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(canvas.clientWidth * r), Math.round(canvas.clientHeight * r)];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    c.setTransform(w / SHEET.w, 0, 0, h / SHEET.h, 0, 0);
  };
  const empty = () => {
    c.fillStyle = WATER;
    c.fillRect(0, 0, SHEET.w, SHEET.h);
    plus(c);
  };
  const now = () => ORDER[at]!;
  /** The word stands at the ＋ itself: the eye may not leave it. */
  const hint = (text: string) => {
    c.fillStyle = '#17211f';
    c.font = '800 34px "Hiragino Sans", "Noto Sans JP", sans-serif';
    c.textAlign = 'left';
    c.fillText(text, 14, PLUS.y + 76);
  };
  const result = () => {
    if (!believable(found.out, found.in)) {
      ana(c, 0, 0);
      const head = document.createElement('strong');
      head.textContent = '穴の形になりませんでした。';
      say.replaceChildren(head, 'とちゅうで頭が動くか、目が＋からはなれると、うまくはかれません。ひじをついて、もう一度どうぞ。');
      return;
    }
    const line = outline(edges(found.out, found.in));
    const size = sizeOf(line);
    c.fillStyle = WATER;
    c.fillRect(0, 0, SHEET.w, SHEET.h);
    const [xs, ys] = [line.map((p) => p[0]), line.map((p) => p[1])];
    const [left, right, top, below] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    // Near: the hole as large as the sheet allows, with a row of full moons under it
    c.save();
    const near = Math.min(2.4, 700 / (below - top + 50), 940 / (right - left));
    c.translate(500, 360);
    c.scale(near, near);
    c.translate(-(left + right) / 2, -(top + below + 40) / 2);
    c.beginPath();
    for (const [x, y] of line) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = '#17211f';
    c.fill();
    c.save();
    c.clip();
    kame(c, HOLE.x, HOLE.y);
    c.restore();
    for (let i = 0; i < size.moons; i++) {
      c.beginPath();
      c.arc((left + right) / 2 + MOON_R * (2 * i + 1 - size.moons), below + 28, MOON_R * 0.92, 0, 7);
      c.fillStyle = '#fff6c9';
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = '#17211f';
      c.stroke();
    }
    c.restore();
    const head = document.createElement('strong');
    head.textContent = `あなたの右目の穴には、満月が横に${size.moons}こ入ります。`;
    say.replaceChildren(head, `10m先なら横${size.at10m}cm。${fits(size.at10m)}が、すっぽりかくれる大きさです。（横 約${size.wide.toFixed(1)}度、たて 約${size.tall.toFixed(1)}度）`);
  };
  const tell = () => {
    press.disabled = false;
    if (step === 'ready') {
      say.textContent = '左目をつぶって、右目で＋を見つめます。カメが消えるまで顔を画面に近づけて、消えたら頭をそこで止めてください。スマホなら15cm、パソコンなら50cmくらいです。';
      press.textContent = 'カメが消えた';
    } else if (step === 'turn') {
      say.textContent = now().way === 'out' ? 'カメのいた所から黒い点が出ていきます。＋を見たまま、点が見えたらすぐに押してください。8回です。' : 'こんどは逆です。外から点が入ってきます。＋を見たまま、点が消えたらすぐに押してください。8回です。';
      press.textContent = 'はじめる';
    } else if (step === 'run') {
      press.textContent = now().way === 'out' ? '見えた' : '消えた';
      say.textContent = `＋を見たまま。のこり ${8 - (at % 8)}回`;
    } else press.textContent = 'もう一度はかる';
  };
  const draw = (time: number) => {
    paper();
    if (step === 'ready') ana(c, 0, 0);
    else if (step === 'done') result();
    else {
      empty();
      if (step === 'run') {
        const { way, ray } = now();
        const t = (time - from) / 1000 - 0.9;
        hint(way === 'out' ? '見えたら押す' : '消えたら押す');
        if (t >= 0) {
          if (over(way, t)) {
            // Never seen, or never gone: the dot has reached the end. Once more, then the end counts.
            if (again++ < 1) from = time;
            else take(way === 'out' ? FAR : 0);
          } else {
            const [x, y] = place(ray, reach(way, t));
            c.beginPath();
            c.arc(x, y, 9, 0, 7);
            c.fillStyle = '#17211f';
            c.fill();
          }
        }
      }
    }
    if (step === 'run') id = requestAnimationFrame(draw);
  };
  const redraw = () => {
    cancelAnimationFrame(id);
    id = requestAnimationFrame(draw);
  };
  function take(r: number) {
    const { way, ray } = now();
    found[way][ray] = r;
    again = 0;
    at++;
    from = performance.now();
    if (at === ORDER.length) step = 'done';
    else if (at === ORDER.length / 2) step = 'turn';
    tell();
  }
  const go = () => {
    if (step === 'ready') step = 'turn';
    else if (step === 'turn') {
      step = 'run';
      from = performance.now();
    } else if (step === 'run') {
      const { way } = now();
      const t = (performance.now() - from) / 1000 - 0.9;
      if (t < 0) return;
      const r = reach(way, t);
      if (tooSoon(way, r)) from = performance.now();
      else take(r);
    } else {
      [step, at, found] = ['ready', 0, { out: [], in: [] }];
    }
    tell();
    redraw();
  };
  const close = () => {
    if (desk.hidden) return;
    cancelAnimationFrame(id);
    desk.hidden = true;
    document.documentElement.style.overflow = '';
    delete document.documentElement.dataset.busy;
    open.focus();
  };
  open.addEventListener('click', () => {
    [step, at, again, found] = ['ready', 0, 0, { out: [], in: [] }];
    desk.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.dataset.busy = '';
    tell();
    redraw();
    press.focus({ preventScroll: true });
  });
  // At once when the finger comes down: a click waits until it is lifted.
  press.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    press.focus({ preventScroll: true });
    go();
  });
  // From the keyboard (and screen readers) only: a finger has been counted already.
  press.addEventListener('click', (e) => {
    if (e.detail === 0) go();
  });
  shut.addEventListener('click', close);
  desk.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key !== 'Tab') return;
    e.preventDefault();
    (document.activeElement === press ? shut : press).focus();
  });
  window.addEventListener('resize', () => !desk.hidden && step !== 'run' && redraw(), { signal });
  signal.addEventListener('abort', close);
}
