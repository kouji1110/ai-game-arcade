import { EYES, type Eye, FAR, HOLE, MOON_R, ORDER, PLUS, WATER, ana, believable, compare, edges, fits, kame, mirror, outline, over, place, plus, reach, sizeOf, tooSoon } from '../../lib/damashie/ana';
import { SHEET } from '../../lib/damashie/draw';

type Step = 'ready' | 'turn' | 'run' | 'done';

/** 「目の穴の形をはかる」: a window of its own, so that the sheet is as wide as the device and nothing else is to be seen. */
export function measure(signal: AbortSignal): void {
  const open = document.querySelector<HTMLButtonElement>('[data-ana-open]');
  const desk = document.querySelector<HTMLElement>('[data-ana]');
  if (!open || !desk) return;
  const find = <T extends HTMLElement>(name: string) => desk.querySelector<T>(`[data-ana-${name}]`)!;
  const [canvas, say, press, shut, swap] = [find<HTMLCanvasElement>('sheet'), find('say'), find<HTMLButtonElement>('press'), find<HTMLButtonElement>('close'), find<HTMLButtonElement>('swap')];
  const c = canvas.getContext('2d')!;
  let step: Step = 'ready';
  let at = 0;
  let from = 0;
  let again = 0;
  let id = 0;
  let found: { out: number[]; in: number[] } = { out: [], in: [] };
  let eye: Eye = 'right';
  let failed = false;
  /** The holes measured while the page is open; kept in no storage. */
  let holes: Partial<Record<Eye, [number, number][]>> = {};

  const paper = () => {
    const r = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(canvas.clientWidth * r), Math.round(canvas.clientHeight * r)];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    c.setTransform(w / SHEET.w, 0, 0, h / SHEET.h, 0, 0);
  };
  /** Draws in the shapes of a right eye; for the left one, seen in a mirror. */
  const sided = (side: Eye, drawing: () => void) => {
    c.save();
    if (side === 'left') {
      c.translate(SHEET.w, 0);
      c.scale(-1, 1);
    }
    drawing();
    c.restore();
  };
  const water = () => {
    c.fillStyle = WATER;
    c.fillRect(0, 0, SHEET.w, SHEET.h);
  };
  const empty = () => {
    water();
    sided(eye, () => plus(c));
  };
  /** The hole in black, with the tortoise who fits into it. */
  const fill = (line: [number, number][]) => {
    c.beginPath();
    for (const [x, y] of line) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = '#17211f';
    c.fill();
    c.save();
    c.clip();
    kame(c, HOLE.x, HOLE.y);
    c.restore();
  };
  const now = () => ORDER[at]!;
  /** The word stands at the ＋ itself: the eye may not leave it. */
  const hint = (text: string) => {
    c.fillStyle = '#17211f';
    c.font = '800 34px "Hiragino Sans", "Noto Sans JP", sans-serif';
    c.textAlign = eye === 'left' ? 'right' : 'left';
    c.fillText(text, mirror(eye, 14), PLUS.y + 76);
  };
  const tellResult = (head: string, body: string) => {
    const strong = document.createElement('strong');
    strong.textContent = head;
    say.replaceChildren(strong, body);
  };
  const extent = (line: [number, number][]) => {
    const [xs, ys] = [line.map((p) => p[0]), line.map((p) => p[1])];
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), below: Math.max(...ys) };
  };
  /** Both holes about one ＋, each on its own side and as far from it as measured. */
  const together = (right: [number, number][], left: [number, number][]) => {
    water();
    const both = [['right', right], ['left', left]] as const;
    const reachOut = Math.max(...both.map(([, line]) => extent(line).right - PLUS.x));
    const s = Math.min(1, 470 / reachOut);
    c.save();
    c.translate(500, PLUS.y);
    c.scale(s, s);
    c.translate(-PLUS.x, -PLUS.y);
    plus(c);
    c.restore();
    for (const [side, line] of both) {
      const box = extent(line);
      c.save();
      // The mirror stands at the ＋.
      c.translate(500, PLUS.y);
      c.scale(side === 'left' ? -s : s, s);
      c.translate(-PLUS.x, -PLUS.y);
      fill(line);
      c.restore();
      const x = Math.min(870, Math.max(130, 500 + (side === 'left' ? -s : s) * ((box.left + box.right) / 2 - PLUS.x)));
      const y = PLUS.y + s * (box.below - PLUS.y) + 56;
      c.fillStyle = '#17211f';
      c.font = '800 44px "Hiragino Sans", "Noto Sans JP", sans-serif';
      c.textAlign = 'center';
      c.fillText(EYES[side].name, x, y);
      c.fillText(`満月${sizeOf(line).moons}こ`, x, y + 56);
    }
  };
  const result = () => {
    if (failed) {
      sided(eye, () => ana(c, 0, 0));
      tellResult('穴の形になりませんでした。', 'とちゅうで頭が動くか、目が＋からはなれると、うまくはかれません。ひじをついて、もう一度どうぞ。');
      return;
    }
    const { right, left } = holes;
    if (right && left) {
      together(right, left);
      tellResult(compare(right, left), '穴は＋の左右にはなれていて重なりません。片方の穴の所はもう片方の目に見えるので、両目では気づきにくいのです。');
      return;
    }
    const line = holes[eye]!;
    const size = sizeOf(line);
    water();
    const { left: from, right: to, top, below } = extent(line);
    // Near: the hole as large as the sheet allows, with a row of full moons under it
    sided(eye, () => {
      const near = Math.min(2.4, 700 / (below - top + 50), 940 / (to - from));
      c.translate(500, 360);
      c.scale(near, near);
      c.translate(-(from + to) / 2, -(top + below + 40) / 2);
      fill(line);
      for (let i = 0; i < size.moons; i++) {
        c.beginPath();
        c.arc((from + to) / 2 + MOON_R * (2 * i + 1 - size.moons), below + 28, MOON_R * 0.92, 0, 7);
        c.fillStyle = '#fff6c9';
        c.fill();
        c.lineWidth = 1.5;
        c.strokeStyle = '#17211f';
        c.stroke();
      }
    });
    tellResult(`あなたの${EYES[eye].name}の穴には、満月が横に${size.moons}こ入ります。`, `10m先なら横${size.at10m}cm。${fits(size.at10m)}が、すっぽりかくれる大きさです。（横 約${size.wide.toFixed(1)}度、たて 約${size.tall.toFixed(1)}度）`);
  };
  const tell = () => {
    press.disabled = false;
    const { name, shut: closed, other } = EYES[eye];
    swap.hidden = step !== 'ready';
    swap.textContent = `${EYES[other].name}にする`;
    if (step === 'ready') {
      say.textContent = `${closed}をつぶって、${name}で＋を見つめます。カメが消えるまで顔を画面に近づけて、消えたら頭をそこで止めてください。スマホなら15cm、パソコンなら50cmくらいです。`;
      press.textContent = 'カメが消えた';
    } else if (step === 'turn') {
      say.textContent = now().way === 'out' ? 'カメのいた所から黒い点が出ていきます。＋を見たまま、点が見えたらすぐに押してください。8回です。' : 'こんどは逆です。外から点が入ってきます。＋を見たまま、点が消えたらすぐに押してください。8回です。';
      press.textContent = 'はじめる';
    } else if (step === 'run') {
      press.textContent = now().way === 'out' ? '見えた' : '消えた';
      say.textContent = `＋を見たまま。のこり ${8 - (at % 8)}回`;
    } else press.textContent = failed || (holes.right && holes.left) ? 'もう一度はかる' : `${EYES[other].name}もはかる`;
  };
  const draw = (time: number) => {
    paper();
    if (step === 'ready') sided(eye, () => ana(c, 0, 0));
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
            c.arc(mirror(eye, x), y, 9, 0, 7);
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
    if (at === ORDER.length) {
      step = 'done';
      failed = !believable(found.out, found.in);
      if (!failed) holes[eye] = outline(edges(found.out, found.in));
    }
    else if (at === ORDER.length / 2) step = 'turn';
    tell();
  }
  const ready = () => {
    [step, at, again, failed, found] = ['ready', 0, 0, false, { out: [], in: [] }];
  };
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
      // After a failure the same eye again; after one eye the other; after both, from the start.
      if (!failed) {
        if (holes.right && holes.left) [holes, eye] = [{}, 'right'];
        else eye = EYES[eye].other;
      }
      ready();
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
    ready();
    // What was measured before is still here: both holes side by side, or the eye that is left.
    if (holes.right && holes.left) step = 'done';
    else eye = holes.right ? 'left' : 'right';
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
  swap.addEventListener('click', () => {
    eye = EYES[eye].other;
    tell();
    redraw();
  });
  desk.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const round = [press, shut, swap].filter((b) => !b.hidden);
    const here = round.indexOf(document.activeElement as HTMLButtonElement);
    round[(here + (e.shiftKey ? round.length - 1 : 1)) % round.length]!.focus();
  });
  window.addEventListener('resize', () => !desk.hidden && step !== 'run' && redraw(), { signal });
  signal.addEventListener('abort', close);
}
