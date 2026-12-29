/** 「川に入ったのは私です」 (/mysteries/toda/): one saying and one paper lie open; the button lays the one on the other. */
import { begin, hintOf, show, stoneOf, type State } from '../lib/toda';

export function todaPage(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-td]');
  if (!root) return;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-td-${name}]`)!;
  const tabs = (name: string) => [...$(name).querySelectorAll<HTMLButtonElement>('button')];
  const [voice, gap, stone, end, button] = [$('voice'), $('gap'), $('stone'), $('end'), $<HTMLButtonElement>('show')];
  const [hello, how] = [voice.textContent!, gap.textContent!];
  let s: State = begin();
  let say = s.says[0]!;
  let paper = s.papers[0]!;
  let fresh = new Set<string>();
  let hinted = '';
  let timer = 0;

  function draw(): void {
    if (!s.says.includes(say)) say = s.says[0]!;
    for (const [name, open, now, kind] of [['says', s.says, say, 'say'], ['papers', s.papers, paper, 'paper']] as const) {
      const box = $(name);
      const all = tabs(name);
      // The order of the state is the order on the counter: an excuse stands where the saying stood.
      open.forEach((id) => box.append(all.find((b) => b.dataset.id === id)!));
      for (const b of all) {
        b.hidden = !open.includes(b.dataset.id!);
        b.setAttribute('aria-pressed', String(b.dataset.id === now));
        b.classList.toggle('is-new', fresh.has(b.dataset.id!));
      }
      root!.querySelectorAll<HTMLElement>(`[data-${kind}]`).forEach((e) => (e.hidden = e.dataset[kind] !== now));
    }
    const tabOf = (name: string, id: string) => tabs(name).find((b) => b.dataset.id === id)!.textContent!;
    button.textContent = `「${tabOf('says', say)}」に「${tabOf('papers', paper)}」を出す`;
    // Only what is new is carved before one's eyes: a line that stood there already keeps its element.
    const lines = stoneOf(s);
    const old = new Map([...stone.children].map((p) => [p.textContent!, p]));
    stone.replaceChildren(...lines.map(({ text, off }) => {
      const p = old.get(text) ?? Object.assign(document.createElement('p'), { textContent: text, className: old.size > 0 && lines.length > 1 ? 'is-cut' : '' });
      if (old.has(text)) p.classList.remove('is-cut');
      p.classList.toggle('is-off', off);
      return p;
    }));
    stone.style.setProperty('--n', String(lines.length));
    stone.setAttribute('aria-label', `銘板。${lines.map(({ text, off }) => (off ? `${text}（線で消してある）` : text)).join('。')}`);
    $('day').textContent = s.end === 'lose' ? '銘板が立ちました' : s.end === 'win' ? '銘板は立ちません' : `銘板が立つまで、あと${s.day}日`;
    $('desk').classList.toggle('is-over', !!s.end);
    end.hidden = !s.end;
    if (!s.end) return;
    $('end-title').textContent = s.end === 'win' ? '銘板は立ちませんでした' : '銘板が立ちました';
    $('win').hidden = s.end !== 'win';
    $('lose').hidden = s.end !== 'lose';
  }
  function tell(text: string, note = '', kind = ''): void {
    voice.textContent = text.replace(/。$/, '');
    gap.textContent = note;
    gap.hidden = !note;
    gap.dataset.kind = kind;
  }
  const up = () => root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });

  $('desk').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('.td-tabs button');
    if (!b) return;
    fresh.delete(b.dataset.id!);
    if (b.closest('[data-td-says]')) say = b.dataset.id!;
    else paper = b.dataset.id!;
    draw();
  });
  button.addEventListener('click', () => {
    const before = s;
    const r = show(s, say, paper);
    s = r.state;
    root.dataset.face = r.face;
    const added = [...s.says, ...s.papers].filter((id) => !before.says.includes(id) && !before.papers.includes(id));
    fresh = new Set([...fresh, ...added]);
    const excuse = s.says.find((id) => added.includes(id));
    if (excuse) {
      say = excuse;
      fresh.delete(excuse);
    }
    tell(r.say, [r.gap, r.next].filter(Boolean).join(' '), r.how);
    draw();
    up();
    // The last answer is read first, then the end comes up by itself: a tester nearly left without seeing it.
    if (s.end) timer = window.setTimeout(() => end.scrollIntoView({ behavior: 'smooth', block: 'start' }), 4200);
  });
  $('hint').addEventListener('click', () => {
    const [a, b] = hintOf(s);
    const name = (list: string, id: string) => tabs(list).find((t) => t.dataset.id === id)!.textContent!;
    const key = `${a} ${b}`;
    tell(voice.textContent!, hinted === key ? `「${name('says', a)}」の話に、「${name('papers', b)}」を。` : `「${name('says', a)}」の話が、あやしいです。`, 'hint');
    hinted = key;
    up();
  });
  $('why').addEventListener('click', () => {
    $('because').hidden = false;
    $('why').hidden = true;
  });
  $('again').addEventListener('click', () => {
    clearTimeout(timer);
    [s, fresh, hinted] = [begin(), new Set(), ''];
    [say, paper] = [s.says[0]!, s.papers[0]!];
    root.dataset.face = 'calm';
    $('because').hidden = true;
    $('why').hidden = false;
    tell(hello, how);
    draw();
    up();
  });
  signal.addEventListener('abort', () => clearTimeout(timer));
  draw();
}
