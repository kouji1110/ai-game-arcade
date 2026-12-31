import { WADAI_KEY } from '../lib/storage-keys';
import { MOST, OWN, SCENES, addMine, bestHash, bestScene, clean, dropMine, fromBestHash, fromHash, inside, left, markOf, read, sceneOf, seasonOf, toggleGood, turn, type Kept, type Scene } from '../lib/wadai';

const INK = '#1d1c2a';
const COLOURS = ['#cf3f2b', '#2f7a5f', '#3f7fae', '#e2813a', '#a85a86'];
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** One capsule, half colour and half clear, round (0, 0). */
export const capsule = (colour: string, r = 25) =>
  `<circle r="${r}" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M${-r} 0a${r} ${r} 0 0 0 ${2 * r} 0z" fill="${colour}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M${-r * 0.5} ${-r * 0.3}q${r * 0.12} ${-r * 0.32} ${r * 0.44} ${-r * 0.36}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".3"/>`;

export function initWadai(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-wadai]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-wd-${name}]`)!;
  const stage = $('stage');
  const go = $<HTMLButtonElement>('go');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let kept: Kept = clean(null);
  try {
    const raw = localStorage.getItem(WADAI_KEY);
    kept = clean(raw);
    const today = new Date();
    if (!raw) kept.scene = seasonOf(today.getMonth() + 1, today.getDate());
  } catch {
    /* works without */
  }
  const save = () => {
    try {
      localStorage.setItem(WADAI_KEY, JSON.stringify(kept));
    } catch {
      /* works without */
    }
  };
  let scene: Scene = sceneOf(kept.scene) ?? SCENES[0]!;
  let now = -1;
  let busy = false;
  /** The machine of what went well, while it is in use: its marks, and what came out of it (forgotten with the page). */
  let best: { marks: string[]; kept: Kept; theirs: boolean } | null = null;
  /** What the machine in front goes by. */
  const store = (): Kept => best?.kept ?? kept;
  const markNow = () => (best ? best.marks[now] : markOf(scene, kept, now));

  const heap = (jolt = false) => {
    const n = Math.min(17, Math.ceil((left(scene, store()).length / inside(scene, store()).length) * 17));
    // Rows from the bottom of the globe, as they would lie.
    const spots = [[-60, 82], [-20, 90], [22, 90], [62, 80], [-88, 46], [-42, 46], [2, 50], [46, 46], [90, 42], [-66, 8], [-22, 8], [24, 8], [70, 6], [-46, -28], [0, -30], [46, -30], [0, -68]] as const;
    $<SVGGElement>('heap').innerHTML = spots
      .slice(0, n)
      .map(([x, y], i) => {
        const [dx, dy] = jolt ? [(Math.random() - 0.5) * 16, -Math.random() * 14] : [0, 0];
        return `<g transform="translate(${x + dx} ${y + dy}) rotate(${(i * 67 + (jolt ? Math.random() * 90 : 0)) % 360})">${capsule(COLOURS[i % 5]!)}</g>`;
      })
      .join('');
  };
  const count = () => {
    const n = left(scene, store()).length;
    $('left').textContent = `${best ? `${scene.name}　` : ''}${n ? `のこり${n}個` : 'からっぽ。つぎで、また満タン'}`;
  };
  /** What came out of this machine, the last one first. Pressing one opens it again. */
  let all = false;
  const past = () => {
    const came = [...(store().came[scene.id] ?? [])].reverse();
    $('past').hidden = !came.length;
    $('past-name').textContent = scene.name;
    $('past-list').replaceChildren(
      ...(all ? came : came.slice(0, 5)).map((at) => {
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: read(scene, store(), at)?.topic ?? '' });
        b.addEventListener('click', () => {
          if (busy) return;
          open(at);
          toStage();
        });
        const li = document.createElement('li');
        li.append(b);
        return li;
      }),
    );
    $('past-all').hidden = all || came.length <= 5;
    $('past-all').textContent = `${came.length}個ぜんぶ見る`;
  };
  /** What went well, the last one first. Pressing one opens it. */
  let allBest = false;
  const praised = () => {
    $('best').hidden = !kept.good.length;
    $('best-n').textContent = `${kept.good.length}個`;
    const marks = [...kept.good].reverse();
    $('best-list').replaceChildren(
      ...(allBest ? marks : marks.slice(0, 5)).map((mark) => {
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: bestScene([mark], kept.mine, '').topics[0]?.split('|')[0] ?? '' });
        b.addEventListener('click', () => {
          if (busy) return;
          fill(kept.good, false);
          open(kept.good.indexOf(mark));
          toStage();
        });
        const li = document.createElement('li');
        li.append(b);
        return li;
      }),
    );
    $('best-all').hidden = allBest || marks.length <= 5;
    $('best-all').textContent = `${marks.length}個ぜんぶ見る`;
    $('best-go').hidden = kept.good.length < 2;
    $('best-send').hidden = !kept.good.some((m) => !m.startsWith('='));
  };
  const toStage = () => {
    stage.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    $('paper').focus({ preventScroll: true });
  };
  /** Only these in the machine: one's own, or those of a friend. */
  const fill = (marks: readonly string[], theirs: boolean) => {
    best = { marks: [...marks], kept: { came: {}, mine: [], scene: 'best', good: [] }, theirs };
    close();
    paint(bestScene(best.marks, kept.mine, theirs ? '友だちが盛り上がったお題' : '盛り上がったお題'));
  };
  const show = (id: string) => {
    best = null;
    kept = { ...kept, scene: sceneOf(id)?.id ?? kept.scene };
    paint(sceneOf(id) ?? scene);
  };
  const paint = (next: Scene) => {
    all = false;
    scene = next;
    $('tag').hidden = !best;
    if (best) $('tag').replaceChildren(...[best.theirs ? '友だちが' : '', '盛り上がったお題', `${best.marks.length}個だけ`].filter(Boolean).map((t) => Object.assign(document.createElement('span'), { textContent: t })));
    stage.style.setProperty('--wall', scene.wall);
    stage.dataset.ink = ['#20325c', '#cf3f2b', '#2f7a5f', '#5b2a4e', '#3d2b1f'].includes(scene.wall) ? 'light' : 'dark';
    root.querySelectorAll<HTMLButtonElement>('[data-wd-scene]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wdScene === scene.id)));
    heap();
    count();
    past();
  };
  const close = () => {
    stage.dataset.state = 'ready';
    $('paper').hidden = true;
    go.textContent = '回す';
    $('good').hidden = true;
    now = -1;
  };
  const open = (at: number) => {
    const t = read(scene, store(), at);
    if (!t) return;
    now = at;
    $('good').hidden = false;
    $('good').setAttribute('aria-pressed', String(kept.good.includes(markNow()!)));
    $('from').textContent = scene.name;
    $('topic').textContent = t.topic;
    $('who').textContent = pick(scene.who);
    $('more').textContent = t.more;
    $('more').hidden = true;
    $('push').hidden = !t.more;
    $('said').textContent = '';
    $('paper').hidden = false;
    stage.dataset.state = 'open';
    go.textContent = 'もう1回まわす';
  };

  const roll = async () => {
    if (busy) return;
    busy = true;
    close();
    const drawn = turn(scene, store());
    const keep = (next: Kept) => { if (best) best.kept = next; else kept = next; };
    if (left(scene, store()).length === 0) {
      keep({ ...store(), came: { ...store().came, [scene.id]: [] } });
      heap();
    }
    if (!calm.matches) {
      const colour = pick(COLOURS);
      stage.dataset.state = 'turning';
      navigator.vibrate?.([20, 130, 20, 130, 20]);
      for (let i = 0; i < 6 && !signal.aborted; i += 1) {
        heap(true);
        await wait(130);
      }
      $<SVGGElement>('drop').innerHTML = capsule(colour);
      stage.dataset.state = 'falling';
      navigator.vibrate?.(35);
      await wait(620);
    }
    busy = false;
    if (signal.aborted) return;
    keep(drawn.kept);
    if (!best) save();
    heap();
    count();
    past();
    open(drawn.at);
    $('paper').focus({ preventScroll: true });
  };

  const mine = () => {
    $('mine').replaceChildren(
      ...kept.mine.map((text, i) => {
        const li = document.createElement('li');
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: '取り出す' });
        b.setAttribute('aria-label', `「${text}」を取り出す`);
        b.addEventListener('click', () => {
          kept = dropMine(kept, i);
          // The machine of what went well may have held it.
          if (best && !best.theirs) { close(); show(kept.scene); } else if (now >= OWN) close();
          save();
          mine();
          praised();
          heap();
          count();
          past();
        });
        li.append(Object.assign(document.createElement('span'), { textContent: text }), b);
        return li;
      }),
    );
  };

  go.addEventListener('click', () => void roll());
  $('knob').addEventListener('click', () => void roll());
  root.querySelectorAll<HTMLButtonElement>('[data-wd-scene]').forEach((b) =>
    b.addEventListener('click', () => {
      if (busy) return;
      close();
      show(b.dataset.wdScene!);
      save();
    }),
  );
  $('good').addEventListener('click', () => {
    kept = toggleGood(kept, markNow()!);
    $('good').setAttribute('aria-pressed', String(kept.good.includes(markNow()!)));
    save();
    praised();
    if (kept.good.includes(markNow()!)) $('left').textContent = '下の「盛り上がったお題」に入れました';
    else count();
  });
  $('best-all').addEventListener('click', () => {
    allBest = true;
    praised();
  });
  $('best-go').addEventListener('click', () => {
    if (busy) return;
    fill(kept.good, false);
    toStage();
    go.focus({ preventScroll: true });
  });
  $('best-send').addEventListener('click', () => {
    const n = kept.good.filter((m) => !m.startsWith('=')).length;
    void send(`盛り上がったお題${n}個のガチャ`, bestHash(kept.good), $('best-said'));
  });
  $('push').addEventListener('click', () => {
    $('more').hidden = false;
    $('push').hidden = true;
  });
  $('past-all').addEventListener('click', () => {
    all = true;
    past();
  });
  const send = async (text: string, hash: string, said: HTMLElement) => {
    const url = location.origin + location.pathname + hash;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      said.textContent = 'コピーしました';
    } catch (error) {
      if ((error as Error).name !== 'AbortError') said.textContent = 'コピーできませんでした';
    }
  };
  $('send').addEventListener('click', () => {
    const t = read(scene, store(), now);
    const mark = markNow();
    if (t && mark) void send(`「${t.topic}」\nあなたなら、何て答える？（ガチャで出たお題）`, mark.startsWith('=') ? '' : `#${mark}`, $('said'));
  });
  $<HTMLFormElement>('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const field = $<HTMLInputElement>('field');
    const before = kept.mine.length;
    kept = addMine(kept, field.value);
    if (kept.mine.length > before) {
      field.value = '';
      $('added').textContent = '入れました';
      save();
      mine();
      heap();
      count();
    } else $('added').textContent = before >= MOST ? `入るのは${MOST}個までです` : field.value.trim() ? 'もう入っています' : '';
  });

  const sent = fromHash(location.hash);
  show(sent?.scene.id ?? kept.scene);
  mine();
  praised();
  if (sent) open(sent.at);
  const theirs = fromBestHash(location.hash);
  if (theirs.length) fill(theirs, true);
}
