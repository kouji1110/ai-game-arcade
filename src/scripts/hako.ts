/** あと何cm切れば、安く送れる？ (/tools/hako/). Sums: src/lib/hako.ts. */
import { BOXES, LIMITS, answer, cm, tidy, tooHigh, trim, type Box } from '../lib/hako';
import { boxPicture } from './hako-draw';

export function initHako(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-hako]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-hk-${name}]`)!;
  const view = $<SVGSVGElement>('box');
  const cutBtn = $<HTMLButtonElement>('cut');
  const keys = Object.keys(LIMITS) as (keyof Box)[];
  let box: Box = { ...BOXES[0]! };
  let pick = 0;
  let isCut = false;
  let now = box.h;
  let frame = 0;

  const target = () => (isCut ? (answer(box).cuts[pick]?.left ?? box.h) : box.h);
  function draw() {
    const { width, height } = view.getBoundingClientRect();
    if (!width || !height) return;
    view.setAttribute('viewBox', `0 0 ${width} ${height}`);
    view.innerHTML = boxPicture(box, now, answer(box).cuts[pick]?.left, width, height);
  }
  function move() {
    cancelAnimationFrame(frame);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) now = target();
    const step = () => {
      const gap = target() - now;
      now = Math.abs(gap) < 0.15 ? target() : now + gap * 0.16;
      draw();
      if (now !== target()) frame = requestAnimationFrame(step);
    };
    step();
  }
  function tell() {
    const a = answer(box);
    pick = Math.min(pick, Math.max(0, a.cuts.length - 1));
    const cut = a.cuts[pick];
    const size = a.size ? `${a.size}サイズ` : '200サイズより大きい箱';
    $('now').textContent = `いまは3つの辺の合計${cm(a.sum)}cmで${size}`;
    const big = $('big');
    if (cut) big.innerHTML = `<b>${cm(cut.off)}cm</b>切れば<b>${cut.size}サイズ</b>`;
    else if (a.stuck === 'smallest') big.textContent = 'もういちばん小さいサイズ';
    else if (a.stuck === 'floor') big.textContent = '切っても下がらない箱です';
    else big.innerHTML = `中身があと<b>${cm(tooHigh(box))}cm</b>低ければ`;
    $('why').textContent = cut
      ? `高さ${cm(box.h)}cmの箱を${cm(cut.left)}cmにします。`
      : a.stuck === 'smallest' ? 'これ以上は、切っても送料は変わりません。'
      : a.stuck === 'floor' ? 'たてとよこだけで、もう大きすぎます。底の小さい箱に入れかえたほうが下がります。'
      : '中身を寝かせるか詰めかえると、1つ下のサイズに切れます。';
    $('room').textContent = a.room >= 0.5 ? `切らないなら、あと${cm(a.room)}cm高い箱でも同じサイズです。` : '';
    const picks = $('picks');
    picks.hidden = a.cuts.length < 2;
    picks.innerHTML = a.cuts.map((c, i) => `<button type="button" data-hk-pick="${i}" aria-pressed="${i === pick}">${c.size}まで下げる</button>`).join('');
    cutBtn.disabled = !cut;
    cutBtn.textContent = isCut && cut ? '切る前にもどす' : '切ってみる';
    const steps = $('steps');
    steps.hidden = !cut;
    if (cut) {
      const more = trim(box, cut);
      steps.innerHTML = [
        '中身を入れたまま、箱のふたを開けて立てます。',
        `4つのかどを箱の上のふちから<b>${cm(cut.off)}cm</b>下まで、まっすぐ切ります。`,
        `切った所と切った所を定規でむすび、カッターの背で軽くなぞります。切らずに折り目だけ付けます。`,
        more > 0 ? `内側にたおします。ふたが<b>${cm(more)}cm</b>ずつ長すぎるので、その分を切りおとして、テープでとめます。` : '内側にたおすと、新しいふたになります。重なる分はそのままテープでとめます。',
        `できあがりの高さは<b>${cm(cut.left)}cm</b>。出す前に、3つの辺をもう1度はかってください。`,
      ].map((t) => `<li>${t}</li>`).join('');
    }
    root!.querySelectorAll<HTMLButtonElement>('[data-hk-try]').forEach((b, i) => {
      const t = BOXES[i]!;
      b.setAttribute('aria-pressed', String(keys.every((k) => t[k] === box[k])));
    });
  }
  function show(from?: HTMLInputElement) {
    for (const k of keys) {
      const range = root!.querySelector<HTMLInputElement>(`[data-hk-range="${k}"]`)!;
      const field = root!.querySelector<HTMLInputElement>(`[data-hk-num="${k}"]`)!;
      if (k === 'inside') range.max = String(box.h - 1);
      if (range !== from) range.value = String(box[k]);
      if (field !== from) field.value = cm(box[k]);
    }
    tell();
    move();
  }
  const set = (next: Box, from?: HTMLInputElement) => {
    box = tidy(next);
    isCut = false;
    now = box.h;
    show(from);
  };
  root.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    const k = (el.dataset.hkRange ?? el.dataset.hkNum) as keyof Box | undefined;
    if (!k || el.value === '' || !Number.isFinite(Number(el.value))) return;
    // While a number is being typed it may still be too small ("3" of "35").
    if (el.dataset.hkNum && (Number(el.value) < LIMITS[k][0] || Number(el.value) > LIMITS[k][1])) return;
    set({ ...box, [k]: Number(el.value) }, el);
  }, { signal });
  root.addEventListener('change', (e) => {
    if ((e.target as HTMLElement).dataset.hkNum) show();
  }, { signal });
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.hkTry) {
      pick = 0;
      set({ ...BOXES[Number(b.dataset.hkTry)]! });
    } else if (b.dataset.hkPick) {
      pick = Number(b.dataset.hkPick);
      show();
      $('picks').querySelectorAll('button')[pick]?.focus();
    } else if (b === cutBtn) {
      isCut = !isCut;
      tell();
      move();
    } else if (b.dataset.hkStep) {
      const [k, d] = b.dataset.hkStep.split(':') as [keyof Box, string];
      set({ ...box, [k]: box[k] + Number(d) });
    }
  }, { signal });
  const seen = new ResizeObserver(draw);
  seen.observe(view);
  signal.addEventListener('abort', () => {
    seen.disconnect();
    cancelAnimationFrame(frame);
  });
  show();
}
