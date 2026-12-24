/** 「この行列、あと何分？」の画面の動き。計算は ../lib/gyouretsu、絵は ./gyouretsu-scene。 */
import {
  chanceBy,
  clampRows,
  clockText,
  deadlineAt,
  minutesText,
  newQueue,
  parseQueue,
  passedRows,
  predict,
  press,
  rowsFromSteps,
  sendText,
  undo,
  type Queue,
} from '../lib/gyouretsu';
import { GYOURETSU_KEY } from '../lib/storage-keys';
import { drawScene, type Frame, type Moment } from './gyouretsu-scene';

/** 1回進む動きの長さ（ミリ秒） */
const STEP_TIME = 900;

export function initGyouretsu(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-gyouretsu]');
  if (!root) return;
  const q = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-gr-${name}]`)!;
  const stage = q('stage');
  const canvas = q<HTMLCanvasElement>('canvas');
  const g = canvas.getContext('2d')!;
  const range = q<HTMLInputElement>('range');
  const until = q<HTMLInputElement>('until');
  const steps = q<HTMLInputElement>('steps');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let saved: string | null = null;
  try {
    saved = localStorage.getItem(GYOURETSU_KEY);
  } catch {
    /* 保存できない設定でも使える */
  }
  let state: Queue = parseQueue(saved, Date.now());
  let frame: Frame | null = null;
  let anim = 0;
  /** 動いているときの、始まりの時刻と進んだ列の数 */
  let moving: { from: number; k: number } | null = null;

  const keep = () => {
    try {
      localStorage.setItem(GYOURETSU_KEY, JSON.stringify(state));
    } catch {
      /* 保存できなくてもよい */
    }
  };

  const moment = (now: number): Moment => {
    const passed = passedRows(state);
    const rest = { rows: state.rows, passed, leaving: null, walk: 0 };
    if (!moving) return rest;
    const t = (now - moving.from) / STEP_TIME;
    if (t >= 1) {
      moving = null;
      return rest;
    }
    // はじめにおじぎ、そのあとみんなで前へ
    const u = Math.max(0, (t - 0.35) / 0.65);
    const eased = u * u * (3 - 2 * u);
    return { rows: state.rows + moving.k * (1 - eased), passed, leaving: Math.min(1, t / 0.8), walk: u };
  };

  const paint = () => {
    anim = 0;
    if (!frame) return;
    drawScene(g, frame, moment(performance.now()));
    if (moving) anim = requestAnimationFrame(paint);
  };
  const redraw = () => {
    if (!anim) anim = requestAnimationFrame(paint);
  };

  const measure = () => {
    const box = stage.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const top = q('top').getBoundingClientRect();
    const panel = q('panel').getBoundingClientRect();
    // 広い画面では、文字と操作は左に寄る。絵は高さいっぱいを使う
    const wide = box.width >= 900;
    const left = wide ? Math.max(top.right, panel.right) - box.left : 0;
    frame = {
      width: box.width,
      height: box.height,
      top: wide ? 16 : top.bottom - box.top - 18,
      bottom: wide ? box.height - 40 : panel.top - box.top - 4,
      center: wide ? left + (box.width - left) / 2 : box.width / 2,
      span: wide ? Math.min(320, (box.width - left) * 0.3) : box.width * 0.29,
    };
    cancelAnimationFrame(anim);
    paint();
  };

  const answer = () => {
    const now = Date.now();
    const p = predict(state, now);
    const big = q('big');
    const sub = q('sub');
    const lines = (node: HTMLElement, ...parts: string[]) =>
      node.replaceChildren(
        ...parts.map((t) => {
          const span = document.createElement('span');
          span.textContent = t;
          return span;
        }),
      );
    const n = state.presses.length;
    big.classList.toggle('is-time', !!p || state.rows === 0);
    if (state.rows === 0) {
      const waited = n ? state.presses.at(-1)![0] - state.presses[0]![0] : 0;
      lines(big, '着きました。');
      const parts = [waited >= 30_000 ? `${minutesText(waited / 1000)}ならびました。` : 'おつかれさまでした。'];
      if (state.first && n) {
        const off = Math.round((state.presses.at(-1)![0] - state.first) / 60_000);
        parts.push(off === 0 ? 'はじめの見こみと、ほぼ同じでした。' : `はじめの見こみより、${minutesText(Math.abs(off) * 60)}${off < 0 ? '早く' : 'おそく'}着きました。`);
      }
      lines(sub, ...parts);
    } else if (p) {
      const [low, high] = [minutesText(p.low), minutesText(p.high)];
      lines(big, `あと ${minutesText(p.median)}`, p.median < 45 ? 'かからない' : 'くらい');
      lines(sub, `${clockText(now + p.median * 1000)}ごろ`, ...(low === high ? [] : [`（早くて${low}、おそくて${high}）`]));
    } else if (n) {
      lines(big, 'もう1回で、', '時間が出ます');
      lines(sub, 'つぎに列が進んだら、また押してください。');
    } else {
      lines(big, '前に何列', 'いますか');
      lines(sub, '数を合わせて、列が進んだら黄色いボタン。', '前が見えないときは、自分が進むたびに。');
    }

    const chance = q('chance');
    const deadline = deadlineAt(state.until, now);
    chance.hidden = deadline === null || state.rows === 0;
    chance.classList.remove('is-low');
    if (deadline !== null && state.rows > 0) {
      const c = chanceBy(state, now, deadline);
      const time = clockText(deadline);
      if (deadline <= now) lines(chance, `${time}は、すぎました。`);
      else if (c === null) lines(chance, `${time}に間にあうかは、`, '2回押すと出ます。');
      else {
        const percent = c > 0.99 ? '99%以上' : c < 0.01 ? '1%未満' : `${Math.round(c * 100)}%`;
        chance.classList.toggle('is-low', c < 0.3);
        lines(chance, `${time}に間にあう見こみ ${percent}`, ...(c < 0.3 ? ['いま帰るほうがよさそうです'] : []));
      }
    }
    q('msg').textContent = sendText(state, now);
  };

  const render = () => {
    const done = state.rows === 0;
    q('rows').textContent = String(state.rows);
    range.value = String(state.rows);
    q('count').hidden = done;
    q('go').textContent = done ? 'もう一度ならぶ' : '1列すすんだ';
    q<HTMLButtonElement>('undo').disabled = state.presses.length === 0;
    q<HTMLButtonElement>('many').disabled = done;
    canvas.setAttribute('aria-label', done ? '夜の参道を歩いて、拝殿の前に着いた絵' : `夜の参道に、前に${state.rows}列の人がならんでいる絵`);
    answer();
  };

  const changed = () => {
    keep();
    render();
    redraw();
  };
  const set = (rows: number) => {
    moving = null;
    state = { ...state, rows: clampRows(rows) };
    changed();
  };
  const many = (open: boolean) => {
    q('many-box').hidden = !open;
    q('many').setAttribute('aria-expanded', String(open));
    q('small').hidden = open;
  };
  const advance = (k: number) => {
    const next = press(state, Date.now(), k);
    if (next === state) return;
    const went = state.rows - next.rows;
    state = next;
    moving = still ? null : { from: performance.now(), k: went };
    navigator.vibrate?.(15);
    changed();
  };
  const reset = () => {
    moving = null;
    state = newQueue();
    until.value = '';
    changed();
    measure();
  };

  q('go').addEventListener('click', () => {
    if (state.rows > 0) advance(1);
    // 着いた直後の二度押しで、結果が消えないように
    else if (Date.now() - (state.presses.at(-1)?.[0] ?? 0) > 3000) reset();
  });
  q('less').addEventListener('click', () => set(state.rows - 1));
  q('more').addEventListener('click', () => set(state.rows + 1));
  range.addEventListener('input', () => set(Number(range.value)));
  q('undo').addEventListener('click', () => {
    moving = null;
    state = undo(state);
    changed();
  });
  q('many').addEventListener('click', () => many(true));
  q('many-box').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-gr-k]');
    if (!b) return;
    many(false);
    advance(Number(b.dataset.grK));
  });
  q('jump').addEventListener('click', () => {
    until.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    until.focus({ preventScroll: true });
  });
  until.value = state.until;
  until.addEventListener('input', () => {
    state = { ...state, until: until.value };
    changed();
  });
  q('until-clear').addEventListener('click', () => {
    until.value = '';
    state = { ...state, until: '' };
    changed();
  });
  q('reset').addEventListener('click', () => {
    reset();
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  });

  const counted = () => {
    const n = Number(steps.value.normalize('NFKC').replace(/[^\d]/g, ''));
    return n > 0 ? rowsFromSteps(n) : 0;
  };
  steps.addEventListener('input', () => {
    const rows = counted();
    q('steps-say').textContent = rows ? `約${rows}列です。` : '';
    q<HTMLButtonElement>('steps-use').disabled = !rows;
  });
  q('steps-use').addEventListener('click', () => {
    if (!counted()) return;
    set(counted());
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  });

  q('send').addEventListener('click', async () => {
    const text = sendText(state, Date.now());
    const said = q('said');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      said.textContent = 'コピーしました。LINEなどに貼れます。';
    } catch {
      window.prompt('この文をコピーしてください', text);
    }
  });

  // 絵の上を横になぞっても、数が変わる（縦になぞれば、ページが動く）
  let drag: { x: number; y: number; rows: number; on: boolean } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (state.rows > 0) drag = { x: e.clientX, y: e.clientY, rows: state.rows, on: false };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    drag.on ||= Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.5;
    if (!drag.on) return;
    const rows = clampRows(drag.rows + (e.clientX - drag.x) / 12);
    if (rows !== state.rows) set(rows);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) canvas.addEventListener(type, () => (drag = null));

  // 時刻で計るので、画面が消えていても、もどったときに正しくなる
  const tick = window.setInterval(answer, 5000);
  document.addEventListener('visibilitychange', () => !document.hidden && (answer(), redraw()), { signal });
  const sizes = new ResizeObserver(measure);
  sizes.observe(stage);
  sizes.observe(q('panel'));
  sizes.observe(q('top'));
  signal.addEventListener('abort', () => {
    window.clearInterval(tick);
    cancelAnimationFrame(anim);
    sizes.disconnect();
  });

  render();
  measure();
}
