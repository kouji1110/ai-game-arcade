/** 「かくしごとは数字に出る」 (docs/works/stories.md): say a word beside somebody who has nothing to report, and watch their number. */
import { MOST, TRIES, calmWords, cut, hashOf, lowerOf, readHash, readSeen, replyWords, roundOf, seenHash, sendWords, topOf, turnWords, type Reply, type Round, type Secret, type Seen } from '../lib/kakushigoto';
import { ABOUT_YOU, ASKED, TOWN, YOU, besides, neighbour, strays, triesFor, type Who } from '../lib/kakushigoto-town';

const PUMPED = 190;

export function startKakushigoto(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kg]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-kg-${name}]`)!;
  const touch = matchMedia('(pointer: coarse)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const [secret, jump, little, answer] = ['kg-secret', 'kg-jump', 'kg-little', 'kg-answer'].map((id) => document.getElementById(id) as HTMLInputElement) as [HTMLInputElement, HTMLInputElement, HTMLInputElement, HTMLInputElement];
  const calm = [...root.querySelectorAll<HTMLInputElement>('[data-kg-calm]')];

  let now: Secret = TOWN[0]!;
  let round: Round = roundOf(now);
  /** Whose arm of the five is in the cuff, how many of their secrets have found the one who knows, and how often it was measured for that. */
  let sample = 0;
  const heard = new Set<string>();
  let found = 0;
  let asked = 0;
  /** The last question is about the visitor. */
  let last = false;
  /** 'sample' somebody of the town, 'friend' came by link, 'own' the hider looks at it first. */
  let from: 'sample' | 'friend' | 'own' = 'sample';
  let said: { word: string; upper: number }[] = [];
  let guess = '';
  let frame = 0;
  /** What to send back with a secret of one's own. */
  let reply: Reply | undefined;

  const tries = () => (from === 'sample' ? triesFor(sample) : TRIES);
  const who = () => (from === 'sample' ? TOWN[sample]!.who : from === 'own' ? 'あなた' : '友だち');
  const face = (upper: number) => {
    $('up').textContent = String(upper);
    $('low').textContent = String(lowerOf(upper));
    $('machine').setAttribute('aria-label', `血圧計。上は${upper}`);
  };
  const lead = (after: string, name = who()) => {
    const b = document.createElement('b');
    b.textContent = name;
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
    // Only what goes back to a friend has to fit into a link.
    answer.maxLength = from === 'sample' ? 40 : MOST.guess;
    root!.dataset.arm = from === 'sample' ? TOWN[sample]!.id : 'friend';
    last = false;
    $('who').hidden = true;
    $('label').textContent = '何をかくしていると思いますか';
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
    $('count').textContent = `となりで言うことばを選んでください（${tries()}回）`;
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
    now = TOWN[sample]!;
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
    if (!w || said.includes(w) || said.length >= tries()) return;
    said.push(w);
    heard.add(w.word);
    const n = said.length;
    const all = [...$('words').querySelectorAll('button')];
    all.forEach((x) => (x.disabled = true));
    lead(`のとなりで「${w.word}」と言ってみました。`);
    measure(w.upper, () => {
      write(`${n}日め`, w.upper, `「${w.word}」　とくになし`, w.upper >= round.calm + 10 ? 'is-high' : '');
      const d = w.upper - round.calm;
      lead(d > 30 ? `は「とくになし」と言っています。${d}も上がりました。` : d > 9 ? `の数字が、${d}上がりました。` : 'の数字は、きのうとほとんど同じです。');
      if (n < tries()) {
        $('count').textContent = `となりで言うことばを選んでください（あと${tries() - n}回）`;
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
    guess = cut(answer.value, answer.maxLength);
    answer.blur();
    $('guess').hidden = true;
    if (last) {
      tellYou();
      return;
    }
    const top = topOf(said);
    reply = from === 'friend' ? { word: top.word, upper: top.upper, guess } : undefined;
    if (guess) write('予想', undefined, guess, 'is-guess');
    write(`${tries() + 1}日め`, round.after, now.secret, 'is-told');
    if (guess) lead(`の、本当のことです。あなたの予想「${guess}」は、当たっていましたか。`);
    else lead('の、本当のことです。');
    const small = from === 'sample' && TOWN[sample]!.stray && said.find((w) => w.word === now.little);
    if (small) $('lead').append(`「${small.word}」で上がったわけは、言いませんでした。`);
    face(round.after);
    // Whoever has heard a secret has one.
    const first = from !== 'sample' || sample === 0;
    if (first) write('あなた', round.yours, 'とくになし', 'is-you');
    $('turn-line').hidden = !first;
    $('next').hidden = from !== 'sample';
    $('next').textContent = sample + 1 < TOWN.length ? `つぎは、${TOWN[sample + 1]!.who}（${sample + 2}/${TOWN.length}）` : '5人の話をならべる';
    $('after').hidden = false;
    $('answer').hidden = from !== 'friend';
    $('more').hidden = from !== 'friend';
    $('mine').className = from === 'sample' ? 'kg-second' : 'btn btn-hi';
    $('mine').textContent = from === 'own' ? '書いたところへもどる' : 'わたしのかくしごとを書く';
    $('book').querySelector('.is-told')?.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
  }

  /** All five have spoken: what they said stands in the notebook, and one secret after the other looks for the one who knows it. */
  function together(): void {
    $('after').hidden = true;
    $('who').hidden = false;
    $('book').replaceChildren();
    for (const n of TOWN) {
      const li = document.createElement('li');
      li.className = 'is-page';
      li.dataset.of = n.id;
      const b = document.createElement('b');
      b.textContent = n.who;
      const p = document.createElement('p');
      p.textContent = n.secret;
      li.append(b, p);
      $('book').append(li);
    }
    found = asked = 0;
    ask();
    toTop();
  }
  function ask(): void {
    const about = neighbour(ASKED[found]!);
    $('lead').textContent = `${about.about}ことを、ほかの4人のだれかが知っていて、だまっています。`;
    $('whom').textContent = `だれのとなりで「${about.jump}」と言いますか（${found + 1}/${ASKED.length}）`;
    $('people').replaceChildren(...TOWN.filter((n) => n !== about).map((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.kgBeside = n.id;
      b.textContent = n.who;
      return b;
    }));
    $('people').hidden = false;
    for (const li of $('book').children) li.classList.toggle('is-asked', (li as HTMLElement).dataset.of === about.id);
    $('on').hidden = true;
  }
  function beside(b: HTMLButtonElement): void {
    const about = neighbour(ASKED[found]!);
    const listener = neighbour(b.dataset.kgBeside as Who);
    const all = [...$('people').querySelectorAll('button')];
    all.forEach((x) => (x.disabled = true));
    b.dataset.tried = '';
    asked++;
    root!.dataset.arm = listener.id;
    lead(`のとなりで「${about.jump}」と言ってみました。`, listener.who);
    const m = besides(about, listener);
    measure(m.upper, () => {
      if (!m.knows) {
        lead(`の数字は、${m.upper}のまま動きません。知らないようです。`, listener.who);
        all.forEach((x) => (x.disabled = 'tried' in x.dataset));
        return;
      }
      lead(`の数字が、${m.upper - m.calm}上がりました。「${about.hush}」`, listener.who);
      const p = document.createElement('p');
      p.className = 'kg-hush';
      p.textContent = `${listener.who}が知っていました。「${about.hush}」`;
      $('book').querySelector(`[data-of='${about.id}']`)!.append(p);
      found++;
      $('people').hidden = true;
      $('whom').textContent = `「${about.jump}」を知っていたのは、${listener.who}`;
      $('on').hidden = false;
      $('on').textContent = found < ASKED.length ? 'つぎのかくしごとへ' : '残った数字を見る';
      $('on').focus({ preventScroll: true });
    });
  }
  /** Three jumps are left over. */
  function leftOver(): void {
    last = true;
    $('who').hidden = true;
    $('lead').textContent = `${asked}回はかって、5つともつながりました。でも、だれもわけを言わなかった数字が3つ残っています。`;
    $('book').replaceChildren();
    for (const s of strays()) {
      write('', s.upper, `「${s.word}」　${s.who}${heard.has(s.word) ? '' : '（あなたが言わなかったことば）'}`, 'is-high');
      face(s.upper);
    }
    $('label').textContent = '5人は、まだ何をだまっていると思いますか';
    answer.value = '';
    $('guess').hidden = false;
    toTop();
  }
  function tellYou(): void {
    $('book').replaceChildren();
    if (guess) write('予想', undefined, guess, 'is-guess');
    for (const [id, words] of ABOUT_YOU) {
      const n = neighbour(id);
      write('', roundOf(n).after, `${n.who}「${words}」`);
    }
    write('あなた', YOU, 'とくになし', 'is-you');
    $('lead').textContent = '5人がだまっていたのは、あなたのことでした。';
    root!.dataset.arm = 'friend';
    face(roundOf(TOWN[0]!).calm);
    measure(YOU, () => {});
    $('after').hidden = false;
    $('turn-line').hidden = false;
    $('next').hidden = true;
    $('more').hidden = false;
    $('more').textContent = '5人を、はじめからはかる';
    $('mine').className = 'btn btn-hi';
    sample = TOWN.length;
    toTop();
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
    $('form').hidden = false;
    $('form').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
    if (!touch) secret.focus({ preventScroll: true });
  };

  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.kgWord) say(b);
    else if (b.dataset.kgBeside) beside(b);
    else if ('kgOn' in b.dataset) {
      if (found < ASKED.length) {
        ask();
        toTop();
      } else leftOver();
    } else if ('kgNext' in b.dataset && sample + 1 >= TOWN.length) together();
    else if ('kgWrite' in b.dataset) toForm();
    else if ('kgAnswer' in b.dataset) {
      if (reply) void send(`${replyWords(reply)}\n${location.origin}${location.pathname}${seenHash({ calm: round.calm, said, guess })}`, $('told'));
    } else if ('kgTurn' in b.dataset) void send(`${turnWords}\n${location.origin}${location.pathname}#kaku`, $('asked'));
    else if ('kgMore' in b.dataset || 'kgNext' in b.dataset) {
      sample = 'kgNext' in b.dataset ? sample + 1 : 0;
      from = 'sample';
      now = TOWN[sample]!;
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
  // How a secret is made gives away how it is found: the form waits until somebody wants to write.
  $('form').hidden = location.hash !== '#kaku';
  begin();
  open();
}
