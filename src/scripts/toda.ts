/** 「川に入ったのは私です」 (/mysteries/toda/): praise him, or lay one paper on one thing he said. One thing is held in the hand; the button at the foot does it. */
import { begin, HOMES, papersOf, praise, roomOf, saidOf, saysOf, show, spentPaper, stoneOf, unsaidOf, wayOf, type HomeId, type PaperId, type SayId, type Shown, type State } from '../lib/toda';

import { USO_KEY, parseUso } from '../lib/uso';

type Mode = 'show' | 'home';

export function todaPage(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-td]');
  if (!root) return;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-td-${name}]`)!;
  const tabs = (name: string) => [...$(name).querySelectorAll<HTMLButtonElement>('button')];
  const nameOf = (list: string, id: string) => tabs(list).find((b) => b.dataset.id === id)!.textContent!;
  const [voice, gap, stone, end, button, boast] = [$('voice'), $('gap'), $('stone'), $('end'), $<HTMLButtonElement>('do'), $('boast')];
  const [hello, how] = [voice.textContent!, gap.textContent!];
  let s: State = begin();
  let before: State | null = null;
  let mode: Mode = 'show';
  let say: SayId = 'dete';
  let paper: PaperId = 'shashin';
  let home: HomeId = HOMES[0]!.id;
  let hinted = '';
  let timer = 0;

  function drawStone(): void {
    // Only what is new is carved before one's eyes: a line that stood there already keeps its element.
    const lines = stoneOf(s);
    const old = new Map([...stone.children].map((p) => [p.textContent!, p]));
    stone.replaceChildren(...lines.map(({ text, off }) => {
      const p = old.get(text) ?? Object.assign(document.createElement('p'), { textContent: text, className: lines.length > 1 ? 'is-cut' : '' });
      if (old.has(text)) p.classList.remove('is-cut');
      p.classList.toggle('is-off', off);
      return p;
    }));
    stone.style.setProperty('--n', String(lines.length));
    stone.setAttribute('aria-label', `銘板。${lines.map(({ text, off }) => (off ? `${text}（線で消してある）` : text)).join('。')}`);
  }
  function draw(): void {
    const [says, papers] = [saysOf(s), papersOf(s)];
    if (!says.includes(say)) say = says[0]!;
    if (!papers.includes(paper)) paper = papers[0]!;
    for (const [name, open, now, kind] of [['says', says, say, 'say'], ['papers', papers, paper, 'paper']] as const) {
      const all = tabs(name);
      open.forEach((id) => $(name).append(all.find((b) => b.dataset.id === id)!));
      for (const b of all) {
        b.hidden = !(open as readonly string[]).includes(b.dataset.id!);
        b.setAttribute('aria-pressed', String(b.dataset.id === now));
        b.classList.toggle('is-spent', name === 'papers' && spentPaper(s, b.dataset.id as PaperId));
      }
      root!.querySelectorAll<HTMLElement>(`[data-${kind}]`).forEach((e) => (e.hidden = e.dataset[kind] !== now));
    }
    for (const b of tabs('homes')) {
      b.setAttribute('aria-pressed', String(b.dataset.id === home));
      b.classList.toggle('is-spent', s.homes.includes(b.dataset.id as HomeId));
    }
    boast.hidden = !s.homes.includes(home);
    boast.textContent = `「${saidOf(s, home).replace(/。$/, '')}」`;
    root!.querySelectorAll<HTMLElement>('[data-td-part]').forEach((e) => (e.hidden = e.dataset.tdPart !== mode));
    root!.querySelectorAll<HTMLElement>('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));

    const room = roomOf(s);
    const spent = mode === 'show' ? spentPaper(s, paper) : s.homes.includes(home) || room < 1;
    button.disabled = spent;
    button.textContent = mode === 'show'
      ? spent ? 'また逃げられます。先にほめます' : `「${nameOf('says', say)}」に「${nameOf('papers', paper)}」を出す`
      : s.homes.includes(home) ? 'もう聞きました' : room < 1 ? '石に、もう場所がありません' : 'こう言ってほめる';
    drawStone();
    $('day').textContent = s.end === 'lose' ? '銘板が立ちました' : s.end === 'win' ? '銘板を止めました' : room ? `石に彫れるのは、あと${room}行` : '石はいっぱい。つぎに逃げられたら、立ちます';
    $('desk').classList.toggle('is-over', !!s.end);
    end.hidden = !s.end;
    if (!s.end) return;
    $('end-title').textContent = s.end === 'win' ? '銘板を止めました' : '銘板が立ってしまいました';
    $('unsaid').hidden = s.end !== 'win';
    const unsaid = new Map(unsaidOf(s).map((u) => [u.id, u.say]));
    root!.querySelectorAll<HTMLDetailsElement>('[data-unsaid]').forEach((d) => {
      const text = unsaid.get(d.dataset.unsaid as HomeId);
      d.hidden = !text;
      d.querySelector('blockquote')!.textContent = `「${(text ?? '').replace(/。$/, '')}」`;
    });
    $('win').hidden = $('truth').hidden = s.end !== 'win';
    $('lose').hidden = s.end !== 'lose';
  }
  /** Solved: the wall of /mysteries/ and あなたの部屋 know it as they know the other cases. */
  function keep(): void {
    try {
      const all = parseUso(localStorage.getItem(USO_KEY));
      localStorage.setItem(USO_KEY, JSON.stringify({ ...all, toda: { tries: (all.toda?.tries ?? 0) + 1, hints: 0, done: 'found' } }));
    } catch {
      // Private windows: nothing is kept.
    }
  }
  function tell(text: string, note = '', kind = ''): void {
    voice.textContent = text.replace(/。$/, '');
    gap.textContent = note;
    gap.hidden = !note;
    gap.dataset.kind = kind;
  }
  const up = () => root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  function take(r: Shown): void {
    before = s;
    s = r.state;
    root!.dataset.face = r.face;
    if (s.fallen.length > before.fallen.length && saysOf(s)[0] === 'ageta') paper = 'shoubou';
    tell(r.say, r.note, r.how);
    draw();
    up();
    // The last answer is read first, then the end comes up by itself: a tester nearly left without seeing it.
    if (s.end === 'win') keep();
    if (s.end) timer = window.setTimeout(() => end.scrollIntoView({ behavior: 'smooth', block: 'start' }), 5200);
  }

  $('desk').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.mode) mode = b.dataset.mode as Mode;
    else if (b.closest('[data-td-says]')) say = b.dataset.id as SayId;
    else if (b.closest('[data-td-papers]')) paper = b.dataset.id as PaperId;
    else if (b.closest('[data-td-homes]')) home = b.dataset.id as HomeId;
    else return;
    draw();
  });
  button.addEventListener('click', () => {
    const r = mode === 'show' ? show(s, say, paper) : praise(s, home);
    // What comes after a praise is nearly always a paper.
    mode = 'show';
    take(r);
  });
  $('hint').addEventListener('click', () => {
    const k = wayOf(s)![0]!;
    const open = s.homes.includes(k.door);
    const key = `${k.paper} ${open}`;
    const pair = `「${nameOf('says', k.say)}」と「${nameOf('papers', k.paper)}」`;
    const more = hinted === key;
    tell(voice.textContent!, open
      ? `${pair}。もう逃げられません。`
      : more ? `先に「${nameOf('homes', k.door)}」とほめておきます。` : `${pair}が合いません。いま見せたら、何と言って逃げるでしょう。`, 'hint');
    hinted = key;
    up();
  });
  $('why').addEventListener('click', () => {
    $('because').hidden = false;
    $('why').hidden = true;
  });
  const back = (to: State, text: string, note: string) => {
    clearTimeout(timer);
    [s, before, hinted] = [to, null, ''];
    root.dataset.face = 'calm';
    tell(text, note);
    draw();
    up();
  };
  $('undo').addEventListener('click', () => back(before ?? begin(), '……何の話でしたっけ', '1つ前にもどりました。'));
  root.querySelectorAll('[data-td-again]').forEach((b) => b.addEventListener('click', () => {
    $('because').hidden = true;
    $('why').hidden = false;
    root.querySelectorAll<HTMLDetailsElement>('[data-unsaid]').forEach((d) => (d.open = false));
    [mode, say, paper, home] = ['show', 'dete', 'shashin', HOMES[0]!.id];
    back(begin(), hello, how);
  }));
  // Whoever moves the page or presses something is reading already: it must not slide away under the finger.
  for (const e of ['pointerdown', 'wheel', 'touchstart', 'keydown'] as const) window.addEventListener(e, () => clearTimeout(timer), { signal, passive: true });
  signal.addEventListener('abort', () => clearTimeout(timer));
  draw();
}
