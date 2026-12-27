import { DRAW, SHEET } from '../../lib/damashie/draw';
import { ENOUGH, LEVELS, ROUND, SEEDS, askedOf, eye, fromHash, score, setOf, toHash, turned } from '../../lib/damashie/hontou';
import { MORE } from '../../lib/damashie/medameshi-pics';
import { MEDAMESHI_KEY } from '../../lib/storage-keys';

const HOW = ['ちがいは、はっきり', 'ちがいは少しだけ', 'ちがいはほんの少し'] as const;
const PAINT: typeof DRAW = { ...DRAW, ...MORE };

/** 「目だめし」: ten pictures, each fooling or honest; press which, and the picture shows it by itself. */
export function medameshi(signal: AbortSignal) {
  const root = document.querySelector<HTMLElement>('[data-md]')!;
  const el = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-md-${name}]`)!;
  const canvas = el<HTMLCanvasElement>('canvas');
  const c = canvas.getContext('2d')!;
  const [a, b, next, flip] = [el<HTMLButtonElement>('a'), el<HTMLButtonElement>('b'), el<HTMLButtonElement>('next'), el<HTMLButtonElement>('flip')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let open = 0;
  try {
    const kept = Number(JSON.parse(localStorage.getItem(MEDAMESHI_KEY) ?? '{}').open);
    if (kept > 0 && kept < LEVELS.length) open = Math.floor(kept);
  } catch { /* a new eye */ }
  const dare = fromHash(location.hash);
  let level = dare?.level ?? open;
  let seed = dare?.seed ?? Math.floor(Math.random() * SEEDS);
  let friend = dare?.said ?? null;
  let old = !!dare?.old;
  let set = setOf({ seed, old });
  let said: boolean[] = [];
  let at = 0;
  let again = false;

  let [knob, goal, t, last, id] = [0, 0, 0, 0, 0];
  const paint = () => {
    const r = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [Math.max(200, Math.round(canvas.clientWidth * r)), Math.max(150, Math.round(canvas.clientHeight * r))];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    c.setTransform(w / SHEET.w, 0, 0, h / SHEET.h, 0, 0);
    const { slug, real } = set[at]!;
    PAINT[slug]!(c, knob, t, real ? LEVELS[level]! : 0);
  };
  const tick = (now: number) => {
    const d = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    t += d;
    knob = still ? goal : goal > knob ? Math.min(goal, knob + d / 1.6) : Math.max(goal, knob - d / 0.8);
    paint();
    if (knob !== goal || askedOf(set[at]!.slug).moves) id = requestAnimationFrame(tick);
    else id = 0;
  };
  const wake = () => {
    cancelAnimationFrame(id);
    last = 0;
    if (!root.dataset.over && !document.hidden) id = requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange', wake, { signal });
  const box = new ResizeObserver(() => root.dataset.over || paint());
  box.observe(canvas);
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(id);
    box.disconnect();
  });

  function ask() {
    const q = askedOf(set[at]!.slug);
    [knob, goal, t] = [0, 0, 0];
    el('count').textContent = `${at + 1} / ${set.length}`;
    el('ask').textContent = q.ask;
    el('say').textContent = at ? '' : friend ? `友だちが答えた10枚と同じです。何枚かは、ほんとうにちがいます。` : again ? 'さっきと答えが逆になっている絵があります。' : '見えたとおりに、ほんとうにちがう絵もまざっています。';
    [a.textContent, b.textContent] = q.as;
    a.hidden = b.hidden = false;
    next.hidden = flip.hidden = true;
    wake();
  }
  function answer(real: boolean) {
    if (said.length > at) return;
    said.push(real);
    const { slug, real: truth } = set[at]!;
    const word = real === truth ? '当たり。' : real ? 'だまされました。' : 'うたがいすぎました。';
    const head = document.createElement('b');
    head.textContent = word;
    el('say').replaceChildren(head, askedOf(slug).tell[truth ? 1 : 0]);
    a.hidden = b.hidden = true;
    next.hidden = flip.hidden = false;
    next.textContent = at === set.length - 1 ? '結果を見る' : '次の絵';
    next.focus({ preventScroll: true });
    goal = 1;
    flip.textContent = '元の絵';
    wake();
  }
  function end() {
    root.dataset.over = '1';
    cancelAnimationFrame(id);
    const mine = score(set, said);
    const theirs = friend && score(set, friend);
    el('end').hidden = false;
    el('level').textContent = HOW[level]!;
    el('score').textContent = `10枚中 ${mine.right}枚`;
    const parts = [mine.fooled && `だまされたのが${mine.fooled}枚`, mine.doubted && `うたがいすぎたのが${mine.doubted}枚`].filter(Boolean).join('、');
    el('eye').textContent = `${eye(mine)}です。${parts && `${parts}。`}${theirs ? `友だちは${theirs.right}枚で、${eye(theirs)}。` : ''}`;
    el('list').replaceChildren(...set.map((r, i) => {
      const q = askedOf(r.slug);
      const li = document.createElement('li');
      const [name, mark] = [document.createElement('span'), document.createElement('b')];
      name.textContent = q.ask;
      mark.textContent = said[i] === r.real ? '○' : said[i] ? 'だまされた' : 'うたがいすぎ';
      const more = document.createElement('small');
      more.textContent = `答えは「${q.as[r.real ? 1 : 0]}」${friend ? `。友だちは${friend[i] === r.real ? '○' : friend[i] ? 'だまされた' : 'うたがいすぎ'}` : ''}`;
      li.append(name, mark, more);
      return li;
    }));
    const up = mine.right >= ENOUGH && level + 1 < LEVELS.length;
    if (up && level + 1 > open) {
      open = level + 1;
      try {
        localStorage.setItem(MEDAMESHI_KEY, JSON.stringify({ open }));
      } catch { /* open until the page is left */ }
    }
    el('again').textContent = up ? 'ちがいがもっと小さい10枚へ' : 'ちがう10枚で、もう1回';
    el('again').dataset.to = String(up ? level + 1 : level);
    el('easy').hidden = level === 0;
    el('sent').textContent = '';
    scrollTo({ top: 0 });
    el('score').focus({ preventScroll: true });
  }
  function begin(to: number) {
    level = to;
    seed = turned(set);
    old = false;
    again = true;
    friend = null;
    set = setOf({ seed, old });
    said = [];
    at = 0;
    delete root.dataset.over;
    el('end').hidden = true;
    if (location.hash) history.replaceState(history.state, '', location.pathname);
    ask();
    scrollTo({ top: 0 });
  }
  a.addEventListener('click', () => answer(false));
  b.addEventListener('click', () => answer(true));
  next.addEventListener('click', () => {
    at += 1;
    if (at < set.length) return ask();
    at = set.length - 1;
    end();
  });
  flip.addEventListener('click', () => {
    goal = goal ? 0 : 1;
    flip.textContent = goal ? '元の絵' : '答えを見る';
    wake();
  });
  el('again').addEventListener('click', () => begin(Number(el('again').dataset.to)));
  el('easy').addEventListener('click', () => begin(0));
  el('send').addEventListener('click', async () => {
    const { right } = score(set, said);
    const url = `${location.origin}${location.pathname}${toHash({ level, seed, said, old })}`;
    const text = `だまし絵の中にほんとうにちがう絵がまざっています。わたしは${ROUND}枚中${right}枚でした。同じ10枚で、どうぞ。`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      el('sent').textContent = 'リンクをコピーしました。メッセージに貼って送れます。';
    } catch (e) {
      if ((e as Error).name !== 'AbortError') el('sent').textContent = url;
    }
  });
  ask();
}
