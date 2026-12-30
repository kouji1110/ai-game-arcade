import { UCHI_KEY } from '../../lib/storage-keys';
import { type Mine, MOST, KINDS, PEOPLE, firstFree, hide, kindOf, ownSeconds, pairSeconds, pairWords, read, roundSeconds, roundWords, tidy, write } from '../../lib/saigo/uchi';
import { askOf, readLink, startOf } from '../../lib/saigo/mon';
import { num } from '../../lib/saigo/pen';
import { dayOf } from '../../lib/saigo';

type Shown = { n: number; wall: string; say: string; art: string };

const kept = (): Mine[] => {
  try {
    return read(localStorage.getItem(UCHI_KEY) ?? '');
  } catch {
    return [];
  }
};
const keep = (list: readonly Mine[]) => {
  try {
    if (list.length) localStorage.setItem(UCHI_KEY, write(list));
    else localStorage.removeItem(UCHI_KEY);
  } catch {
    // A browser that keeps nothing: the numbers last as long as the page.
  }
};
const picture = (s: { wall: string; art: string }) => `<svg viewBox="0 0 400 400" aria-hidden="true" style="background:${s.wall}">${s.art}</svg>`;

/** Hands a line and its link over: the phone's own sheet, or the clipboard. */
export async function hand(text: string, url: string, told: HTMLElement): Promise<void> {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text, url });
    else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      told.textContent = 'コピーしました。貼りつけて送れます。';
    }
  } catch (error) {
    if ((error as Error).name !== 'AbortError') told.textContent = `送れませんでした。このアドレスを送ってください。 ${url}`;
  }
}

/** 「うちの数字」: the place where they are chosen, and what the minute shows of them (one's own, or those of the friend who sent the link). */
export function ownNumbers(root: HTMLElement, signal: AbortSignal, changed: () => void, look: () => void) {
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-sg-${name}]`)!;
  let mine = kept();
  const link = readLink(location.hash);
  /** A minute of two that came back: the reader's own numbers and the friend's. */
  const came = link.with;
  const sent = came ? [] : (link.own ?? []);
  /** A minute that goes from hand to hand: everybody who had it before. */
  const round = link.round ?? [];
  /** Which of them the reader already is; -1 for somebody new. */
  const myPlace = () => round.findIndex((p) => write(p) === write(mine));
  const mayJoin = () => round.length > 0 && round.length < PEOPLE && myPlace() < 0;
  /** What runs, when it is a minute of all of them. */
  let hands: { all: readonly (readonly Mine[])[]; me: number; mine: boolean } | undefined;
  const roundUrl = (all: readonly (readonly Mine[])[]) => `${location.origin}${location.pathname}#g=${all.map(hide).join('.')}`;
  /** Whose numbers run together, when two people's do. */
  let pair: { them: readonly Mine[]; me: readonly Mine[] } | undefined;
  let friend = sent.length > 0 && write(sent) !== write(mine);
  let seconds = ownSeconds(friend ? sent : mine);
  const list = $('own');
  const met = $('found');

  /** From now on the minute holds one's own numbers, not the friend's. */
  const takeMine = () => {
    friend = false;
    pair = undefined;
    hands = undefined;
    seconds = ownSeconds(mine);
    $('lead').textContent = '60から1まで、1秒に1つ。答えだと思う数字が来たら、押します。1分で8問。';
  };
  const words = () => {
    const { m, d } = dayOf(Date.now());
    const midnight = m === 12 ? `\n${d === 31 ? '今夜' : '大みそか'}の23時59分に開くと、0で新年です。` : '';
    return `わたしのことを${mine.length}問（${mine.map((m) => askOf(m.id)).join('、')}）。${startOf(mine)}から1秒ずつへっていくから、これだと思う数字で押して。${midnight}`;
  };
  const paint = () => {
    list.innerHTML = mine.map((m) => {
      const k = kindOf(m.id)!;
      return `<li data-id="${m.id}"><span class="sg-own-pic">${picture({ wall: k.wall, art: k.art(m.n) })}</span>
        <b>${k.ask}</b>
        <span class="sg-own-n"><button type="button" data-by="-1" aria-label="${k.ask}を1へらす">−</button><input type="number" inputmode="numeric" min="1" max="60" value="${m.n}" aria-label="${k.ask}（1から60）" /><i>${k.unit}</i><button type="button" data-by="1" aria-label="${k.ask}を1ふやす">＋</button></span>
        <button type="button" class="sg-own-off" data-off aria-label="${k.ask}をやめる">やめる</button></li>`;
    }).join('');
    $('ready').hidden = !mine.length;
    $('both').hidden = !sent.length && !mayJoin();
    $('look').hidden = sent.length > 0 || round.length > 0;
    $('pass').hidden = sent.length > 0 || round.length > 0;
    $('post').hidden = round.length > 0;
    $('letter').hidden = !mine.length || round.length > 0;
    $('text').textContent = words();
    $('answers').textContent = `答え（相手には見えません）：${mine.map((m) => `${kindOf(m.id)!.ask} ${m.n}`).join('、')}`;
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-sg-kind]')) b.hidden = mine.some((m) => m.id === b.dataset.sgKind);
    $('kinds').hidden = mine.length >= MOST;
    $('told').textContent = mine.length >= MOST ? '5つ入りました。どれかをやめると、ほかの数字を入れられます。' : '';
  };
  const save = (next: Mine[]) => {
    mine = tidy(next);
    keep(mine);
    takeMine();
    paint();
    changed();
  };
  /** The next number that is free in the direction pressed; at the end it stays where it is. */
  const stepFrom = (m: Mine, by: number) => {
    const others = mine.filter((x) => x !== m);
    for (let n = m.n + by; n >= 1 && n <= 60; n += by) if (firstFree(others, n) === n) return n;
    return m.n;
  };
  const change = (id: string, n: number, focus: string) => {
    save(mine.map((m) => (m.id === id ? { id, n } : m)));
    list.querySelector<HTMLElement>(`[data-id="${id}"] ${focus}`)?.focus({ preventScroll: true });
  };

  root.querySelectorAll<HTMLButtonElement>('[data-sg-kind]').forEach((b) => b.addEventListener('click', () => {
    const k = KINDS.find((x) => x.id === b.dataset.sgKind);
    if (!k || mine.length >= MOST) return;
    save([...mine, { id: k.id, n: firstFree(mine, k.first) }]);
    const row = list.querySelector<HTMLElement>(`[data-id="${k.id}"]`);
    row?.querySelector<HTMLElement>('[data-by="1"]')?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }));
  list.addEventListener('click', (event) => {
    const b = (event.target as Element).closest('button');
    const m = mine.find((x) => x.id === b?.closest<HTMLElement>('[data-id]')?.dataset.id);
    if (!b || !m) return;
    if (b.hasAttribute('data-off')) {
      save(mine.filter((x) => x !== m));
      root.querySelector<HTMLElement>(`[data-sg-kind="${m.id}"]`)?.focus({ preventScroll: true });
    } else change(m.id, stepFrom(m, Number(b.dataset.by)), `[data-by="${b.dataset.by}"]`);
  });
  list.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    const m = mine.find((x) => x.id === input.closest<HTMLElement>('[data-id]')?.dataset.id);
    if (!m) return;
    const asked = Math.max(1, Math.min(60, Math.round(Number(input.value)) || m.n));
    const n = firstFree(mine.filter((x) => x !== m), asked);
    change(m.id, n, 'input');
    if (n !== asked) $('told').textContent = `${asked}にはもう2つあります。${n}にしました。`;
    else if (Number(input.value) > 60) $('told').textContent = '入れられるのは、1から60までです。';
  });

  // The picture follows the typing; the number itself is taken when the field is left.
  list.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    const row = input.closest<HTMLElement>('[data-id]');
    const n = Number(input.value);
    if (row && Number.isInteger(n) && n >= 1 && n <= 60) row.querySelector('svg')!.innerHTML = kindOf(row.dataset.id!)!.art(n);
  });

  const send = async (told: HTMLElement) => {
    if (!mine.length) return;
    const text = words();
    const url = `${location.origin}${location.pathname}#m=${hide(mine)}`;
    await hand(text, url, told);
  };
  $('post').addEventListener('click', () => void send($('told')));
  $('look').addEventListener('click', () => {
    takeMine();
    look();
  });
  /** Two people's numbers in one minute, begun no higher than they need. */
  const together = (them: readonly Mine[], me: readonly Mine[]) => {
    friend = false;
    hands = undefined;
    pair = { them, me };
    seconds = pairSeconds(them, me);
    look();
  };
  /** The minute of everybody so far, with the reader's own when they are new and have put some in. */
  const everybody = () => {
    const add = mayJoin() && mine.length > 0;
    const all = add ? [...round, mine] : round;
    const me = add ? round.length : myPlace();
    friend = false;
    pair = undefined;
    hands = { all, me, mine: add };
    seconds = roundSeconds(all, me);
    look();
  };
  $('both').addEventListener('click', () => (round.length ? everybody() : together(sent, mine)));
  $('pass').addEventListener('click', () => void hand(`わたしの数字を${mine.length}つ入れました。あなたの数字も足して、つぎの人に回してください。${PEOPLE}人まで、同じ1分の中に出てきます。`, roundUrl([mine]), $('told')));
  // The same tab may be given another link while the page is open.
  window.addEventListener('hashchange', () => { if (/^#[umqg]=/.test(location.hash)) location.reload(); }, { signal });

  takeMineOrFriend();
  paint();
  if (sent.length) {
    // What the friend put in stands first: the same thing put in by both can be compared.
    $('kinds').prepend(...sent.map((m) => root.querySelector(`[data-sg-kind="${m.id}"]`)!));
    $('mine-lead').textContent = '友だちと同じことを入れると、2人をくらべられます。5つまで。';
    $('post').classList.replace('btn-hi', 'btn-quiet');
  }
  if (came) {
    $('lead').textContent = 'あなたの数字と友だちの数字が、同じ1分に出てきます。';
    $('two').hidden = false;
    root.classList.add('is-two');
    $('two').addEventListener('click', () => together(came, link.own!));
  }
  if (round.length) {
    const many = round.length;
    $('lead').textContent = many === 1 ? '回ってきた1分です。あなたの数字を足して、つぎの人へ。' : `${many}人の数字が入った、回ってきた1分です。だれの数字か、分かりますか。`;
    $('two').hidden = false;
    $('two').textContent = many === 1 ? 'まず見てみる' : `${many}人の1分を見る`;
    $('both').textContent = `${many + 1}人の1分を見る`;
    root.classList.add('is-two');
    $('two').addEventListener('click', everybody);
    $('to').hidden = !mayJoin();
    if (mayJoin()) {
      $('to').textContent = 'わたしの数字も入れる';
      const had = [...new Set(round.flat().map((m) => m.id))];
      $('kinds').prepend(...had.map((id) => root.querySelector(`[data-sg-kind="${id}"]`)!));
      $('mine-title').textContent = `${many + 1}人めの数字を入れる`;
      $('mine-lead').textContent = '前の人と同じことを入れると、くらべられます。5つまで。';
    }
  }
  function takeMineOrFriend() {
    if (!friend) return takeMine();
    $('lead').textContent = `送ってくれた人のことで、${sent.length}問。${startOf(sent)}から1まで数えるあいだに、答えだと思う数字で押します。`;
    $('to').hidden = true;
  }

  const toChoose = () => document.getElementById('sg-mine-title')!.scrollIntoView({ block: 'start', behavior: 'smooth' });
  return {
    get fromFriend() { return friend; },
    /** The numbers the link brought, whoever they belong to. */
    sent,
    /** The number the count begins with when one only looks. */
    get from() { return pair ? startOf([...pair.them, ...pair.me]) : hands ? startOf(hands.all.flat()) : 60; },
    get big() { return pair ? '2人の1分でした。' : hands && `${hands.all.length}人の1分でした。`; },
    /** What is sent after the minute of two; nothing at any other time. */
    get letter() {
      if (hands) return { text: hands.all.length < PEOPLE ? `${hands.all.length}人の数字が入りました。つぎは、あなたの番です。` : `${PEOPLE}人の数字が、同じ1分に入りました。`, url: roundUrl(hands.all) };
      return pair && { text: 'あなたの数字とわたしの数字を、同じ1分に入れました。', url: `${location.origin}${location.pathname}#m=${hide(pair.them)}&w=${hide(pair.me)}` };
    },
    /** Whether this minute of two was made here, and is still to be sent. */
    get toSend() { return (!!pair && !came) || !!hands; },
    /** The minute that runs holds the reader's own numbers. */
    get within() { return !hands || hands.me >= 0; },
    get sendWords() { return hands ? (hands.all.length < PEOPLE ? 'つぎの人に回す' : 'みんなに送る') : '2人の1分を送る'; },
    /** After the friend's questions: straight into the minute of two, or to the place where one's own are chosen. */
    get makeWords() { return mayJoin() ? 'わたしの数字も入れる' : !sent.length ? '自分の問題を作る' : mine.length ? '2人の数字をいっしょに見る' : '自分の数字も入れる'; },
    toMine: () => sent.length && mine.length ? together(sent, mine) : toChoose(),
    toChoose,
    /** In the minute of two nothing else is shown: works between them only puzzled a tester. What stands at this second instead of a work. A friend's numbers are not shown before the minute begins. */
    at: (n: number, before: boolean): Shown | undefined => (before && friend ? undefined : seconds.get(n) ?? ((pair || hands) && n > 0 ? { n, wall: '#2c3a63', say: '', art: num(200, 280, 230, '#7f8fc0', n) } : undefined)),
    /** It is gone in a second: a small copy stays in the corner. */
    found: (s: Shown) => {
      if (!s.say || met.querySelector(`[data-n="${s.n}"]`)) return;
      met.hidden = false;
      met.insertAdjacentHTML('beforeend', `<li data-n="${s.n}">${picture(s)}<span>${s.say}</span></li>`);
    },
    forget: () => {
      met.replaceChildren();
      met.hidden = true;
    },
    atZero: () => {
      if (pair) return pairWords(pair.them, pair.me);
      if (hands) return roundWords(hands.all, hands.me);
      if (!seconds.size) return '';
      return `${[...seconds.values()].sort((a, b) => b.n - a.n).map((s) => s.say).join('。')}。`;
    },
  };
}
