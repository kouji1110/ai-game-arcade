import { QUESTIONS, askText, backText, pack, pairOf, unpack, type Answer, type Letter } from '../../lib/atete';
import { thing } from './art';

/** `ask` I choose · `laid` it lies under the bowl, to be sent · `guess` and `own` with a letter in hand · `open` both bowls up. */
type Phase = 'ask' | 'laid' | 'guess' | 'own' | 'open';

export function initAtete(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-atete]');
  if (!root) return;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-at-${name}]`)!;
  const [step, big, sub, happen, table, choices, main, again, other, note, beside, words] = ['step', 'big', 'sub', 'happen', 'table', 'choices', 'main', 'again', 'other', 'note', 'beside', 'words'].map((n) => $(n));
  const picture = root.querySelector<SVGElement>('[data-at-thing]')!;
  const seats = { a: root.querySelector<HTMLElement>('[data-at-seat="a"]')!, b: root.querySelector<HTMLElement>('[data-at-seat="b"]')! };
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-at-choice]')];

  let phase: Phase = 'ask';
  let q = 0;
  let mine: Answer = 0;
  let guess: Answer = 0;
  let letter: Letter | null = null;
  let timers: number[] = [];
  /** The same four buttons ask twice: a double tap must not answer both. */
  let ready = 0;
  const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  signal.addEventListener('abort', () => timers.forEach(clearTimeout));

  /** Only how many: what was asked and answered never leaves the link. */
  const count = (kind: string) => {
    void fetch('/api/atete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind }), keepalive: true }).catch(() => {});
  };
  const seat = (at: 'a' | 'b', who: string, answer: string | null, up = false) => {
    seats[at].hidden = false;
    seats[at].querySelector('[data-at-who]')!.textContent = who;
    // An answer nobody may know yet is not in the page at all.
    seats[at].querySelector('[data-at-slip]')!.textContent = answer ?? '';
    seats[at].classList.toggle('is-up', up);
  };
  const say = (small: string, large: string, more = '') => {
    step!.textContent = small;
    big!.textContent = large;
    sub!.textContent = more;
    sub!.hidden = !more;
  };

  function show(next: Phase): void {
    timers.forEach(clearTimeout);
    timers = [];
    phase = next;
    ready = performance.now() + 350;
    root!.dataset.phase = next;
    const one = QUESTIONS[q]!;
    root!.style.setProperty('--at-ground', one.ground);
    root!.classList.toggle('is-light', !!one.light);
    note!.replaceChildren();
    happen!.hidden = true;
    choices!.hidden = !['ask', 'guess', 'own'].includes(next);
    buttons.forEach((b, i) => (b.textContent = one.answers[i]!));
    main!.hidden = next !== 'laid' && next !== 'open';
    again!.hidden = next !== 'laid';
    beside!.hidden = next !== 'laid';
    words!.hidden = next !== 'laid';
    other!.hidden = false;
    other!.textContent = 'ほかの問いにする';
    table!.hidden = next === 'ask';
    seats.b.hidden = true;
    if (next !== 'open') picture.innerHTML = thing(q);

    if (next === 'ask') say('答えを1つえらんで、だれかに当ててもらう', one.ask);
    if (next === 'laid') {
      say('かくしました', 'だれに当ててもらう？', '相手が答えると、返事のリンクが作れます。');
      seat('a', 'あなたの答え', null);
      words!.textContent = askText(q);
      main!.textContent = 'リンクを送る';
    }
    if (next === 'guess') {
      say(handed ? 'スマホをわたしてください。出した人の答えは、どれだと思う？' : '送った人の答えが、かくれています。どれだと思う？', one.ask);
      seat('a', handed ? '出した人の答え' : '送った人の答え', null);
      other!.hidden = true;
    }
    if (next === 'own') {
      say(`予想は「${one.answers[guess]}」。では、`, 'あなたなら、どうする？', one.ask);
      seat('a', handed ? '出した人の答え' : '送った人の答え', null);
      other!.hidden = true;
    }
    if (next === 'open' && letter) open(letter);
  }

  function open(got: Letter): void {
    const one = QUESTIONS[q]!;
    const back = got.kind === 'back';
    const b = back ? got.b : mine;
    const thought = back ? got.guess : guess;
    const hit = thought === got.a;
    const end = pairOf(q, got.a, b);
    const quick = still.matches;
    say(one.ask, 'せーの');
    picture.innerHTML = thing(q);
    const [left, right] = back ? ['あなたの答え', '相手の答え'] : [handed ? '出した人の答え' : '送った人の答え', 'あなたの答え'];
    seat('a', left!, null);
    seat('b', right!, null);
    main!.hidden = true;
    other!.hidden = true;
    later(quick ? 0 : 900, () => {
      seat('a', left!, one.answers[got.a], true);
      seat('b', right!, one.answers[b], true);
    });
    later(quick ? 0 : 1700, () => {
      say(
        one.ask,
        back ? (hit ? '相手は、当てました！' : '相手は、はずれ！') : hit ? '当たり！' : 'はずれ！',
        hit ? '' : back ? `相手の予想は「${one.answers[thought]}」でした。` : `${handed ? '出した人' : '送った人'}は「${one.answers[got.a]}」。あなたの予想は「${one.answers[thought]}」でした。`,
      );
    });
    later(quick ? 0 : 2700, () => {
      picture.innerHTML = thing(q, end.end);
      $('where').textContent = `${one.where}`;
      $('say').textContent = end.say;
      happen!.hidden = false;
      main!.hidden = false;
      main!.textContent = back ? 'こんどは、ほかの問いを送る' : handed ? 'つぎの問いへ' : 'わたしの答えも、相手に見せる';
      other!.hidden = back || handed;
      other!.textContent = 'こんどは、わたしが出す';
    });
  }

  async function send(text: string, code: string): Promise<void> {
    const url = `${location.origin}${location.pathname}#${code}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text, url });
        note!.textContent = '返事は、待たなくて大丈夫です。';
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      note!.textContent = 'リンクをコピーしました。LINEやメールに貼って送ってください。';
    } catch {
      const box = Object.assign(document.createElement('textarea'), { value: `${text}\n${url}`, readOnly: true, rows: 4 });
      box.setAttribute('aria-label', '送るリンク');
      note!.replaceChildren('下をコピーして送ってください。', box);
      box.focus({ preventScroll: true });
      box.select();
    }
  }

  /** The one to guess sits beside: the phone is handed over, no link. */
  let handed = false;
  const nextQuestion = () => {
    letter = null;
    handed = false;
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    q = (q + 1) % QUESTIONS.length;
    show('ask');
    window.scrollTo({ top: 0 });
  };
  const salt = () => Math.floor(Math.random() * 32);

  buttons.forEach((button, i) =>
    button.addEventListener('click', () => {
      if (performance.now() < ready) return;
      const answer = i as Answer;
      if (phase === 'ask') {
        mine = answer;
        show('laid');
        main!.focus({ preventScroll: true });
      } else if (phase === 'guess') {
        guess = answer;
        show('own');
      } else if (phase === 'own') {
        mine = answer;
        show('open');
        if (!handed) count('both');
      }
    }, { signal }),
  );
  main!.addEventListener('click', () => {
    if (phase === 'laid') {
      count('sent');
      void send(askText(q), pack({ kind: 'ask', q, a: mine }, salt()));
    } else if (phase === 'open' && letter?.kind === 'ask' && !handed) {
      void send(backText(guess === letter.a), pack({ kind: 'back', q, a: letter.a, guess, b: mine }, salt()));
    } else nextQuestion();
  }, { signal });
  beside!.addEventListener('click', () => {
    letter = { kind: 'ask', q, a: mine };
    handed = true;
    window.scrollTo({ top: 0 });
    show('guess');
  }, { signal });
  again!.addEventListener('click', () => show('ask'), { signal });
  other!.addEventListener('click', nextQuestion, { signal });

  const read = () => {
    if (!location.hash) return;
    handed = false;
    letter = unpack(location.hash);
    if (!letter) {
      show('ask');
      // What stood behind the # is never written out.
      note!.textContent = 'このリンクは、ひらけませんでした。とちゅうで切れているかもしれません。';
      return;
    }
    q = letter.q;
    show(letter.kind === 'ask' ? 'guess' : 'open');
    count(letter.kind === 'ask' ? 'open' : 'back');
  };
  window.addEventListener('hashchange', read, { signal });
  read();
}
