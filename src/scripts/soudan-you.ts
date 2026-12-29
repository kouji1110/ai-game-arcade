/**
 * 「町の人に相談する」 (TownEdge.astro): the visitor's own trouble, three people of the town, whose word to follow, and
 * a link with which a friend adds an answer. Words and rules in lib/soudan-you.ts. Loaded when it is pressed or when a
 * link to a talk (`#soudan?…`) was opened. Nothing is stored and nothing is sent.
 * The talk can also be sent as one picture (scripts/soudan-picture.ts).
 */
import type { Townsman } from '../lib/soudan';
import { FRIEND_BODY, YOU } from '../lib/soudan-bodies';
import { HASH, MAX_TROUBLE, ROUNDS, SAMPLES, THEN, THEN_FRIEND, cleanTrouble, fromHash, isGrave, letter, panel, toHash, type Case } from '../lib/soudan-you';
import { el, place, setStage } from './soudan';
import css from './soudan-you.css?inline';

const button = (className: string, text: string, run: () => void) => {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', run);
  return b;
};
const FRIEND: Townsman = { id: 'friend', name: '友だち', ref: '', ask: '', say: '', done: '' };

export function openYou(town: HTMLElement, signal: AbortSignal, again: boolean): void {
  const box = town.querySelector<HTMLElement>('[data-soudan]')!;
  town.querySelector<HTMLElement>('[data-lost]')!.hidden = true;
  town.querySelector<HTMLElement>('[data-soudan-you]')!.hidden = true;
  const came = again ? undefined : fromHash(location.hash);
  const a = place('a');
  const b = place('b');
  const under = el('div', 'sy');
  setStage(box, a, b, el('style', '', css), under);
  box.classList.add('is-you');

  /** The visitor (or the friend who asks) on the left. */
  const paper = (body: HTMLElement, friend: boolean) => {
    body.innerHTML = `<svg viewBox="-42 -88 84 90">${friend ? FRIEND_BODY : YOU}</svg>`;
  };
  const mine = (name: string, words: string) => {
    a.say({ ...FRIEND, id: 'you' }, name, words);
    paper(a.body, name.startsWith('友だち'));
  };
  const theirs = (who: Townsman, words = who.say) => {
    b.say(who, who.name, words);
    if (who.id === FRIEND.id) paper(b.body, who === FRIEND);
  };
  const show = (...nodes: Node[]) => under.replaceChildren(...nodes);
  const row = (...nodes: Node[]) => {
    const p = el('p', 'sy-go');
    p.append(...nodes);
    return p;
  };

  /** One field and one yellow button: a trouble, or what a friend would say. */
  const field = (label: string, press: string, then: (words: string) => void, samples: readonly string[] = []) => {
    const form = el('form', 'sy-form');
    const input = Object.assign(el('input', 'sy-in'), { type: 'text', maxLength: MAX_TROUBLE, autocomplete: 'off', enterKeyHint: 'done' });
    const name = el('label', 'sy-label', label);
    input.id = 'soudan-you';
    name.htmlFor = input.id;
    const no = el('p', 'sy-no');
    no.setAttribute('role', 'status');
    const send = el('button', 'btn btn-hi', press);
    send.type = 'submit';
    const line = el('div', 'sy-line');
    line.append(input, send);
    form.append(name, line, no);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const words = cleanTrouble(input.value);
      if (!words) {
        no.textContent = input.value.trim() ? 'アドレスや電話番号は書けません。' : '何か1つ書いてください。';
        return input.focus({ preventScroll: true });
      }
      if (isGrave(words)) return listen();
      input.blur();
      then(words);
    });
    if (samples.length) {
      const chips = el('div', 'sy-chips');
      chips.append(...samples.map((s) => button('sy-chip', s, () => then(s))));
      form.append(chips);
    }
    return form;
  };

  /** Nobody jokes about this. */
  const listen = () => {
    a.leave();
    b.leave();
    const words = el('div', 'sy-listen');
    words.append(
      el('p', '', 'ここにいるのは、冗談しか言えない人たちです。これは、ちゃんと聞いてくれる人に話してください。'),
      Object.assign(el('a', 'btn btn-hi', 'よりそいホットライン　0120-279-338'), { href: 'tel:0120279338' }),
      el('p', 'sy-small', '24時間、無料。岩手・宮城・福島からは 0120-279-226。'),
      Object.assign(el('a', 'sy-link', 'ほかの電話やSNSの相談先（厚生労働省）'), { href: 'https://www.mhlw.go.jp/mamorouyokokoro/', target: '_blank', rel: 'noopener' }),
    );
    show(words, row(button('btn btn-quiet', '町の人へもどる', write)));
  };

  const send = (talk: Case, press: string) => {
    const done = el('span', 'sy-sent');
    done.setAttribute('role', 'status');
    const go = button('btn btn-hi', press, async () => {
      const url = `${location.origin}${import.meta.env.BASE_URL}${toHash(talk)}`;
      const text = letter(talk);
      try {
        if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text, url }));
        await navigator.clipboard.writeText(`${text}\n${url}`);
        done.textContent = 'コピーしました。LINEやメールに貼りつけてください。';
      } catch (e) {
        if ((e as Error).name !== 'AbortError') done.textContent = 'コピーできませんでした。';
      }
    });
    return { go, done };
  };

  const write = () => {
    b.leave();
    mine('あなたの相談', '……。');
    show(field(`いま困っていること（${MAX_TROUBLE}字まで）`, '聞いてみる', (t) => ask({ trouble: t, who: panel(t) }, 0), SAMPLES), el('p', 'sy-small', '書いたことは、どこにも送られません。'));
  };

  /** One after another, each after a press, as in the talk of the day. */
  const ask = (talk: Case, round: number, name = 'あなたの相談', then: () => void = () => choose(talk, round)) => {
    b.leave();
    mine(name, talk.trouble);
    let n = 0;
    const go = button('btn btn-hi', '', () => (n === talk.who.length ? then() : step()));
    const step = () => {
      theirs(talk.who[n++]);
      go.textContent = n < talk.who.length ? `ほかの人にも聞く（あと${talk.who.length - n}人）` : name === 'あなたの相談' ? 'だれの言うとおりにする？' : 'それで、どうした？';
    };
    step();
    show(...(name === 'あなたの相談' ? [] : [el('p', 'sy-label sy-from', '友だちから相談が届いています。町の3人の次に、あなたの答えを送れます。')]), row(go));
  };

  const choose = (talk: Case, round: number) => {
    b.leave();
    const list = el('div', 'sy-who');
    const people: [Townsman, string][] = talk.who.map((p) => [p, p.say]);
    if (talk.friend) people.unshift([FRIEND, talk.friend]);
    for (const [p, words] of people) {
      const one = button('sy-one', '', () => (p === FRIEND ? followFriend(talk) : follow({ ...talk, took: p, friend: undefined }, round)));
      one.append(el('small', '', p.name), el('span', '', words));
      list.append(one);
    }
    const { go, said } = picture({ ...talk, took: undefined });
    show(el('p', 'sy-label', 'だれの言うとおりにしますか'), list, row(go), said);
  };

  /** The talk as one picture: the phone's share sheet takes it, a computer saves it. */
  const picture = (talk: Case, followed = false) => {
    const said = el('span', 'sy-sent');
    said.setAttribute('role', 'status');
    // Drawn as soon as the button stands there: a phone opens its share sheet only right after a tap.
    const file = import('./soudan-picture')
      .then(({ talkPicture }) => talkPicture(talk, followed))
      .then((blob) => blob && new File([blob], 'tonari-soudan.png', { type: 'image/png' }))
      .catch(() => undefined);
    const go = button('btn btn-quiet', '画像で送る', async () => {
      const made = await file;
      if (signal.aborted) return;
      if (!made) return void (said.textContent = '画像を作れませんでした。');
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [made] })) {
        try {
          return void (await navigator.share({ files: [made], text: `町の人に相談したら、こう言われた。\n${location.origin}${import.meta.env.BASE_URL}${toHash(talk)}` }));
        } catch (e) {
          if ((e as Error).name === 'AbortError') return;
        }
      }
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(made), download: made.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      said.textContent = '画像を保存しました。';
    });
    return { go, said };
  };

  const others = (talk: Case, round: number) => (round + 1 < ROUNDS ? [button('btn btn-quiet', '別の3人に聞く', () => ask({ trouble: talk.trouble, who: panel(talk.trouble, round + 1) }, round + 1))] : []);
  const follow = (talk: Case, round: number) => {
    theirs(talk.took!);
    mine('それから', THEN[talk.took!.id]);
    const { go, done } = send(talk, '友だちにも聞く');
    const shot = picture(talk);
    show(row(go, shot.go, ...others(talk, round), button('btn btn-quiet', '別の相談', write)), done, shot.said);
  };
  const followFriend = (talk: Case) => {
    theirs(FRIEND, talk.friend);
    mine('それから', THEN_FRIEND);
    const shot = picture({ ...talk, took: undefined }, true);
    show(row(button('btn btn-hi', '別の相談', write), shot.go), shot.said);
  };

  /** A friend's talk: listen to it, then say what you would say. */
  const visit = (talk: Case) =>
    ask(talk, 0, '友だちの相談', () => {
      if (talk.took) {
        theirs(talk.took);
        mine('友だちの、それから', THEN[talk.took.id]);
      }
      show(
        field('あなたなら、何と言いますか', 'この答えにする', (friend) => {
          mine('友だちの相談', talk.trouble);
          theirs({ ...FRIEND, name: 'あなた' }, friend);
          const { go, done } = send({ ...talk, friend }, '答えを友だちに送る');
          // What the asker followed is left out: the answer is the news here.
          const shot = picture({ ...talk, took: undefined, friend });
          show(row(go, shot.go, button('btn btn-quiet', 'わたしも相談する', write)), done, shot.said);
        }),
        row(button('btn btn-quiet', '答えずに、自分の相談をする', write)),
      );
    });

  if (!came) write();
  else if (isGrave(came.trouble) || isGrave(came.friend ?? '')) listen();
  else if (came.friend) {
    // It has come home: the friend's word first, then whose to follow.
    mine('あなたの相談', came.trouble);
    theirs(FRIEND, came.friend);
    show(row(button('btn btn-hi', 'だれの言うとおりにする？', () => choose(came, 0))));
  } else visit(came);
  void document.fonts.ready.then(() => signal.aborted || box.scrollIntoView({ block: 'start', behavior: again ? 'smooth' : 'auto' }));
  if (again && location.hash.startsWith(HASH)) history.replaceState(history.state, '', location.pathname + location.search);
}
