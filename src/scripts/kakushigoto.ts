/** 「かくしごとは数字に出る」 (docs/works/stories.md): say a word beside somebody who has nothing to report, and watch their number. */
import { MOST, SAMPLES, TRIES, calmWords, cut, hashOf, lowerOf, readHash, readSeen, replyWords, roundOf, seenHash, sendWords, topOf, turnWords, type Reply, type Round, type Secret, type Seen } from '../lib/kakushigoto';

const PUMPED = 190;

export function startKakushigoto(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kg]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-kg-${name}]`)!;
  const touch = matchMedia('(pointer: coarse)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const [secret, jump, little, answer] = ['kg-secret', 'kg-jump', 'kg-little', 'kg-answer'].map((id) => document.getElementById(id) as HTMLInputElement) as [HTMLInputElement, HTMLInputElement, HTMLInputElement, HTMLInputElement];
  const calm = [...root.querySelectorAll<HTMLInputElement>('[data-kg-calm]')];

  let now: Secret = SAMPLES[0]!;
  let round: Round = roundOf(now);
  let sample = 0;
  /** 'sample' somebody of the town, 'friend' came by link, 'own' the hider looks at it first. */
  let from: 'sample' | 'friend' | 'own' = 'sample';
  let said: { word: string; upper: number }[] = [];
  let guess = '';
  let frame = 0;
  /** What to send back with a secret of one's own. */
  let reply: Reply | undefined;

  const who = () => (from === 'sample' ? SAMPLES[sample]!.who : from === 'own' ? 'あなた' : '友だち');
  const face = (upper: number) => {
    $('up').textContent = String(upper);
    $('low').textContent = String(lowerOf(upper));
    $('machine').setAttribute('aria-label', `血圧計。上は${upper}`);
  };
  const lead = (after: string) => {
    const b = document.createElement('b');
    b.textContent = who();
    $('lead').replaceChildren(b, after);
  };

  /** One line of the notebook. */
  function write(day: string, upper: number | undefined, words: string, kind = ''): void {
    const li = document.createElement('li');
    li.className = kind;
    for (const [name, text] of [['kg-day', day], ['kg-num', upper === undefined ? '' : String(upper)], ['kg-say', words]] as const) {
      const span = document.createElement('span');
      span.className = name;
      span.textContent = text;
      li.append(span);
    }
    $('book').append(li);
  }

  function begin(): void {
    cancelAnimationFrame(frame);
    root!.classList.remove('is-pumping');
    round = roundOf(now);
    said = [];
    guess = '';
    answer.value = '';
    root!.dataset.arm = from === 'sample' ? SAMPLES[sample]!.arm : 'friend';
    lead('は、きょうも「とくになし」と言っています。');
    face(round.calm);
    $('book').replaceChildren();
    write('きのう', round.calm, 'とくになし');
    $('words').replaceChildren(...round.words.map((w) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.kgWord = w.word;
      b.textContent = w.word;
      return b;
    }));
    $('count').textContent = `となりで言うことばを選んでください（${TRIES}回）`;
    $('home').hidden = true;
    $('ask').hidden = false;
    $('guess').hidden = true;
    $('after').hidden = true;
    $('told').textContent = '';
    const back = now.reply;
    $('reply').hidden = !back || from !== 'friend';
    if (back) $('reply').textContent = `返事がきました。「${back.word}」で${back.upper}まで上がったのを見て、答えは「${back.guess || '分からない'}」。こんどは、相手がかくしています。`;
  }

  /** The cuff fills, then the number falls until it stops: early, when something is being hidden. */
  function measure(upper: number, done: () => void): void {
    if (still.matches) {
      face(upper);
      done();
      return;
    }
    root!.classList.add('is-pumping');
    const start = performance.now();
    const step = (t: number) => {
      const s = (t - start) / 1000;
      const v = s < 0.8 ? 60 + (PUMPED - 60) * (s / 0.8) : s < 1.1 ? PUMPED : PUMPED - (s - 1.1) * 30;
      if (s >= 1.1 && v <= upper) {
        root!.classList.remove('is-pumping');
        face(upper);
        done();
        return;
      }
      if (s >= 1.1) root!.classList.remove('is-pumping');
      $('up').textContent = String(Math.round(v));
      $('low').textContent = '--';
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  /** The friend's answer has come home: all of it is there at once, and one's own number climbs again. */
  function cameHome(s: Seen): void {
    from = 'own';
    now = SAMPLES[sample]!;
    begin();
    root!.dataset.arm = 'friend';
    const top = topOf(s.said);
    const lines = $('book');
    lines.replaceChildren();
    write('きのう', s.calm, 'とくになし');
    s.said.forEach((w, i) => write(`${i + 1}日め`, w.upper, `「${w.word}」　とくになし`, w.upper >= s.calm + 10 ? 'is-high' : ''));
    $('ask').hidden = true;
    $('home').hidden = false;
    $('theirs').textContent = s.guess ? `「${s.guess}」` : '分からない';
    const b = document.createElement('b');
    b.textContent = `「${top.word}」`;
    $('lead').replaceChildren('友だちが、あなたの血圧をはかりました。', ...(top.upper >= s.calm + 10 ? [b, `で${top.upper - s.calm}上がっています。`] : ['ほとんど上がっていません。']));
    face(s.calm);
    measure(top.upper, () => {});
  }

  function say(b: HTMLButtonElement): void {
    const w = round.words.find((x) => x.word === b.dataset.kgWord);
    if (!w || said.includes(w) || said.length >= TRIES) return;
    said.push(w);
    const n = said.length;
    const all = [...$('words').querySelectorAll('button')];
    all.forEach((x) => (x.disabled = true));
    lead(`のとなりで「${w.word}」と言ってみました。`);
    measure(w.upper, () => {
      write(`${n}日め`, w.upper, `「${w.word}」　とくになし`, w.upper >= round.calm + 10 ? 'is-high' : '');
      const d = w.upper - round.calm;
      lead(d > 30 ? `は「とくになし」と言っています。${d}も上がりました。` : d > 9 ? `の数字が、${d}上がりました。` : 'の数字は、きのうとほとんど同じです。');
      if (n < TRIES) {
        $('count').textContent = `となりで言うことばを選んでください（あと${TRIES - n}回）`;
        all.forEach((x) => (x.disabled = said.some((y) => y.word === x.dataset.kgWord)));
        all.find((x) => !x.disabled)?.focus({ preventScroll: true });
      } else {
        $('ask').hidden = true;
        $('guess').hidden = false;
        if (!touch) answer.focus({ preventScroll: true });
      }
    });
  }

  function tell(): void {
    guess = cut(answer.value, MOST.guess);
    answer.blur();
    $('guess').hidden = true;
    const top = topOf(said);
    reply = from === 'friend' ? { word: top.word, upper: top.upper, guess } : undefined;
    if (guess) write('答え', undefined, guess, 'is-guess');
    write('4日め', round.after, now.secret, 'is-told');
    if (guess) lead(`の、本当のことです。あなたの答え「${guess}」は、当たっていましたか。`);
    else lead('の、本当のことです。');
    face(round.after);
    // Whoever has heard a secret has one.
    write('あなた', round.yours, 'とくになし', 'is-you');
    $('after').hidden = false;
    $('answer').hidden = from !== 'friend';
    $('more').hidden = from === 'own';
    $('write').textContent = from === 'own' ? '書いたところへもどる' : 'わたしのかくしごとを書く';
    $('book').querySelector('.is-told')?.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
  }

  async function send(text: string, told: HTMLElement): Promise<void> {
    try {
      if (navigator.share && touch) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        told.textContent = 'コピーしました。トークに貼って送れます。';
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') told.textContent = text;
    }
  }
  const shuffle = () => calmWords([secret.value, jump.value, little.value].map((v) => v.trim())).forEach((w, i) => (calm[i]!.value = w));

  /** What the form says, or undefined after telling what is wrong with it. */
  function written(): Secret | undefined {
    const form = $<HTMLFormElement>('form');
    if (!form.reportValidity()) return undefined;
    const [s, j, l] = [cut(secret.value, MOST.secret), cut(jump.value, MOST.word), cut(little.value, MOST.word)];
    const spare = calmWords([j, l, ...calm.map((c) => c.value.trim())]);
    const plain = calm.map((c, i) => cut(c.value, MOST.word) || spare[i]!);
    const words = [j, ...(l ? [l] : []), ...plain];
    if (!s || !j) $('sent').textContent = 'かくしていることと、どきっとすることばを書いてください。';
    else if (new Set(words).size < words.length) $('sent').textContent = '同じことばが2つあります。1つを変えてください。';
    else return { secret: s, jump: j, ...(l && { little: l }), plain, ...(reply && { reply }) };
    return undefined;
  }
  const toTop = () => $('lead').scrollIntoView({ block: 'center', behavior: 'instant' });
  const toForm = () => {
    $('form').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
    if (!touch) secret.focus({ preventScroll: true });
  };

  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.kgWord) say(b);
    else if ('kgWrite' in b.dataset) toForm();
    else if ('kgAnswer' in b.dataset) {
      if (reply) void send(`${replyWords(reply)}\n${location.origin}${location.pathname}${seenHash({ calm: round.calm, said, guess })}`, $('told'));
    } else if ('kgTurn' in b.dataset) void send(`${turnWords}\n${location.origin}${location.pathname}#kaku`, $('asked'));
    else if ('kgMore' in b.dataset) {
      if (from === 'sample') sample = (sample + 1) % SAMPLES.length;
      from = 'sample';
      now = SAMPLES[sample]!;
      begin();
      toTop();
    } else if ('kgShuffle' in b.dataset) shuffle();
    else if ('kgLook' in b.dataset) {
      const mine = written();
      if (!mine) return;
      from = 'own';
      now = mine;
      begin();
      toTop();
    }
  });
  $('guess').addEventListener('submit', (e) => {
    e.preventDefault();
    tell();
  });
  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    $('sent').textContent = '';
    const mine = written();
    if (mine) void send(`${sendWords(mine.reply)}\n${location.origin}${location.pathname}${hashOf(mine)}`, $('sent'));
  });

  function open(): void {
    const home = readSeen(location.hash);
    if (home) {
      cameHome(home);
      return;
    }
    const came = readHash(location.hash);
    if (!came) return;
    from = 'friend';
    now = came;
    begin();
  }
  window.addEventListener('hashchange', open, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));
  shuffle();
  begin();
  open();
}
