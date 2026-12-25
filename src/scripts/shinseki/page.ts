import { QUICK, STEPS, answer, canStep, degreeText, meetText, pathWords, percent, readHash, shared, shareText, writeHash, type Sex, type Step } from '../../lib/shinseki';
import { layout } from '../../lib/shinseki-tree';
import { drawing } from './tree';

export function startShinseki(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-sk]');
  if (!root) return;
  const el = <T extends Element = HTMLElement>(name: string): T => root.querySelector<T>(`[data-sk-${name}]`)!;
  const svg = el<SVGSVGElement>('svg');
  const picture = drawing(svg);
  const status = el('status');
  let { path, me }: { path: Step[]; me: Sex } = readHash(location.hash);
  // The page of one relative opens with that way already drawn.
  if (!location.hash && root.dataset.skFrom) path = readHash(`#p=${root.dataset.skFrom}`).path;
  let timer = 0;

  const text = (name: string, value: string) => {
    const node = el(name);
    node.textContent = value;
    node.hidden = !value;
  };

  const render = () => {
    const a = answer(path, me);
    const { world, name, back } = a;
    const start = path.length === 0;
    root.toggleAttribute('data-start', start);
    text('way', start ? '下の言葉を押すと、家系図がのびます。' : `わたしの${pathWords(path)}は`);
    text('name', name.label);
    text('yomi', name.yomi ?? '');
    el('name').classList.toggle('sk-long', name.label.length > 7);
    text('formal', name.kind === 'spouse' ? '' : (name.formal ?? (name.noName && !start ? name.label.length > 10 ? '決まった呼び名はありません。そのとおりに言えばじゅうぶんです。' : `決まった呼び名はありません。「${name.label}」でじゅうぶんです。` : '')));
    text('degree', degreeText(name));
    const share = shared(name);
    text('dna', share === null || start ? '' : `血のつながり 平均${percent(share)}`);
    // 相手から見たわたし。
    el('back').hidden = start || name.kind === 'self';
    el('back-word').textContent = back.label;
    const formal = back.formal?.startsWith('いとこちがい') || back.formal?.startsWith('またいとこ') ? back.formal.split(/[（。]/)[0] : '';
    el('back-formal').textContent = formal ? `（${formal}）` : '';
    text('note', a.note);
    el('quick').hidden = !start;

    text('call', name.call);
    text('meet', meetText(world, name));
    el('more-facts').hidden = start || name.kind === 'self';

    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-step-key]')) button.disabled = !canStep(world, button.dataset.stepKey as Step);
    el('full').hidden = STEPS.some((s) => canStep(world, s));
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-sk-undo], [data-sk-reset]')) button.disabled = start;
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-sex]')) button.setAttribute('aria-pressed', String(button.dataset.sex === me));

    picture.draw(layout(world), (seat) => {
      const i = seat.id === null ? -1 : world.walk.indexOf(seat.id);
      return i < 0 ? null : i;
    });
    svg.setAttribute('aria-label', start ? '家系図。いまは、わたしだけです。' : `家系図。わたしの${pathWords(path)}は、${name.label}。`);
  };

  const go = (next: Step[], keepTimer = false) => {
    if (!keepTimer) clearTimeout(timer);
    status.textContent = '';
    path = next;
    const hash = writeHash(path, me);
    history.replaceState(history.state, '', `${location.pathname}${location.search}${hash}`);
    render();
  };

  /** 1つずつ押したように、のばしていく。 */
  const play = (steps: readonly Step[]) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go([...steps]);
    let n = 0;
    const next = () => {
      n += 1;
      go(steps.slice(0, n), true);
      if (n < steps.length) timer = window.setTimeout(next, 420);
    };
    clearTimeout(timer);
    next();
  };

  root.addEventListener(
    'click',
    (e) => {
      const target = (e.target as Element).closest<HTMLElement | SVGElement>('button, [data-step]');
      if (!target) return;
      const d = target.dataset;
      if (d.stepKey) go([...path, d.stepKey as Step]);
      else if (d.step !== undefined) go(path.slice(0, Number(d.step)));
      else if (d.quick !== undefined) play(QUICK[Number(d.quick)]!.path);
      else if (d.skUndo !== undefined) go(path.slice(0, -1));
      else if (d.skReset !== undefined) go([]);
      else if (d.sex) {
        me = me === d.sex ? null : (d.sex as Sex);
        go(readHash(writeHash(path, me)).path);
      } else if (d.skSend !== undefined) void send();
    },
    { signal },
  );
  svg.addEventListener(
    'keydown',
    (e) => {
      const seat = (e.target as Element).closest<SVGElement>('[data-step]');
      if (!seat || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      go(path.slice(0, Number(seat.dataset.step)));
    },
    { signal },
  );

  const send = async () => {
    const message = shareText(answer(path, me));
    const url = location.href;
    try {
      if (navigator.share) {
        await navigator.share({ text: message, url });
        return;
      }
      await navigator.clipboard.writeText(`${message}\n${url}`);
      status.textContent = 'コピーしました。';
    } catch (error) {
      if ((error as Error).name !== 'AbortError') status.textContent = '送れませんでした。';
    }
  };

  window.addEventListener(
    'hashchange',
    () => {
      ({ path, me } = readHash(location.hash));
      render();
    },
    { signal },
  );
  const watch = new ResizeObserver(() => picture.fit());
  watch.observe(svg);
  signal.addEventListener('abort', () => {
    watch.disconnect();
    clearTimeout(timer);
  });

  render();
  root.dataset.ready = '';
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('sk-live')));
}
