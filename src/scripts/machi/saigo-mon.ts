import { MON_KEY } from '../../lib/storage-keys';
import { type Mon, SETS, UNPRESSED, exactIn, furthest, heapArt, heapSay, heaps, inHeap, nameOf, nextSet, off, offAll, readLink, setOfDay, startOf, withOwn, writePresses } from '../../lib/saigo/mon';
import { type Mine, THINGS, hide, kindOf } from '../../lib/saigo/uchi';

const done = (): number => {
  try {
    return Number(localStorage.getItem(MON_KEY)) || 0;
  } catch {
    return 0;
  }
};
const HOLD = 2;

interface Outside {
  /** The numbers of the friend who sent the link. */
  sent: readonly Mine[];
  /** The second that stands on the wall. */
  seconds: () => number;
  now: () => number;
  running: () => boolean;
  pressed: () => void;
}

/**
 * The five questions under the wall. Pressing too early leaves one waiting until the count comes to the truth; pressing too late is
 * told at once. Whoever has not pressed yet is told nothing.
 */
export function questions(root: HTMLElement, signal: AbortSignal, out: Outside) {
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-sg-${name}]`)!;
  const list = $('mon');
  const stripNumber = $('strip-n');
  const stripSay = $('strip-say');
  const link = readLink(location.hash);
  let set = 0;
  let mons: Mon[] = [];
  let presses: number[] = [];
  /** Where the friend pressed on the same five. */
  let friend: readonly number[] = [];
  /** The first round of a link is the friend's; after it one's own go on. */
  let linked = link.set !== undefined || out.sent.length > 0;
  let ownRound = false;
  /** A line of news stays on the strip for two seconds. */
  let news = { say: '', until: -1 };
  let over = false;
  /** The number the count begins with. */
  let start = 60;

  const size = (m: Mon, n: number) => `<b>${n}</b>${m.unit}`;
  const paint = () => {
    const at = out.seconds();
    list.innerHTML = mons.map((m, i) => {
      if (m.thing && !over) return '';
      const mine = presses[i]!;
      const known = over || (mine > 0 && at <= m.n);
      const theirs = friend[i] && (over || at <= friend[i]!) ? (over ? `友だちは${friend[i]}` : `<small>友だちは${friend[i]}</small>`) : '';
      const miss = off(m, mine);
      const right = !mine ? `<span class="sg-you">${over ? `押さず ${UNPRESSED}ずれ` : `？${m.unit}`}</span>` : `<span class="sg-you">${size(m, mine)}</span>`;
      const truth = known ? `<span class="sg-true${miss ? '' : ' is-exact'}">${miss ? '本当は' : 'ぴったり'}<b>${m.n}</b></span>` : '';
      if (over) {
        // The count as a line, its beginning at the left: how far apart the press and the truth were.
        const x = (n: number) => ((start - n) / start) * 100;
        const bar = `<i class="sg-bar">${mine ? `<s style="left:${Math.min(x(mine), x(m.n))}%;width:${(miss / start) * 100}%"></s><u style="left:${x(mine)}%"></u>` : ''}<em style="left:${x(m.n)}%"></em></i>`;
        return `<li class="sg-one"><span class="sg-ask">${m.own ? '<i>送った人</i>' : ''}${m.ask}</span>${right}${truth}${m.tell || theirs ? `<small class="sg-tell">${theirs ? `${theirs}　` : ''}${m.tell}</small>` : ''}${bar}</li>`;
      }
      const inside = `<span class="sg-ask">${m.own ? '<i>送った人</i>' : ''}${m.ask}${theirs}</span>${right}${truth}`;
      return `<li><button type="button" class="sg-one${mine ? ' is-pressed' : ''}" data-i="${i}"${mine ? ' aria-disabled="true"' : ''}>${inside}</button></li>`;
    }).join('');
  };
  const tell = (say: string) => {
    news = { say, until: out.seconds() - HOLD };
    stripSay.textContent = say;
    $('strip').classList.add('is-news');
  };
  const press = (i: number) => {
    const m = mons[i];
    const at = out.seconds();
    if (!m || presses[i] || over) return;
    if (!out.running()) {
      stripSay.textContent = 'まだです。数えはじめてから押します。';
      return;
    }
    if (at < 1) return;
    presses[i] = at;
    out.pressed();
    paint();
    list.querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus({ preventScroll: true });
    if (at === m.n) tell('ぴったり！');
    else if (at < m.n) tell(`もう${m.n - at}秒前に通りすぎていました。`);
    else tell(`${at}${m.unit}で決まり。答えはまだ先です。`);
  };
  list.addEventListener('click', (event) => {
    const b = (event.target as Element).closest<HTMLElement>('[data-i]');
    if (b) press(Number(b.dataset.i));
  });
  window.addEventListener('keydown', (event) => {
    if (!out.running() || event.repeat || event.metaKey || event.ctrlKey || event.altKey || (event.target as Element).closest?.('input')) return;
    const i = Number(event.key) - 1;
    if (i >= 0 && i < mons.length && !list.hidden) press(i);
  }, { signal });

  /** The heap on the wall at the second `n`: from when it flies in until it is pressed and the truth has come, or the next one. */
  const heapAt = (n: number): number => {
    const i = mons.findLastIndex((m) => m.from !== undefined && n <= m.from);
    return i >= 0 && !(presses[i]! > 0 && n < mons[i]!.n - 1) ? i : -1;
  };
  /** Of the friend's questions the one to talk about: the furthest off, else one never pressed; -1 when all were known. */
  const worst = (): number => {
    const own = mons.slice(0, out.sent.length);
    const k = furthest(own, presses);
    return k >= 0 && off(own[k]!, presses[k]!) ? k : own.findIndex((_, i) => !presses[i]);
  };
  const heapsHere = () => mons.filter((m) => m.thing).length;
  const answersToOwn = () => presses.slice(0, out.sent.length);
  return {
    /** Lays out five new questions: those of the link first, tonight's at the real last minute. */
    lay: (tonight: boolean) => {
      ownRound = linked && out.sent.length > 0;
      set = linked && link.set !== undefined ? link.set : tonight ? setOfDay(out.now()) : nextSet(done(), out.now());
      friend = linked && link.set !== undefined ? link.presses! : [];
      start = ownRound && !tonight ? startOf(out.sent) : 60;
      mons = ownRound ? withOwn(out.sent, SETS[set]!, start) : [...SETS[set]!];
      mons = [...mons, ...heaps(mons, start)];
      presses = mons.map(() => 0);
      news = { say: '', until: -1 };
      over = false;
      list.classList.toggle('has-friend', friend.length > 0);
      paint();
    },
    get start() { return start; },
    focus: () => list.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }),
    /** A second begins. */
    at: (n: number, heap?: { ask: string; open: boolean }) => {
      stripNumber.textContent = String(n);
      if (!out.running()) {
        stripSay.textContent = `答えの数字が来たら、下の行を押します。${heapsHere() ? `途中で数える絵も${heapsHere()}つ出ます。` : ''}`;
        $('strip').classList.remove('is-news');
        return;
      }
      const came = mons.findIndex((m, i) => m.n === n && presses[i]! > n);
      if (came >= 0) tell(`いま来ました。${mons[came]!.ask}、${n}${mons[came]!.unit}`);
      else if (n <= news.until || news.until < 0) {
        stripSay.textContent = heap?.open ? heap.ask : '';
        $('strip').classList.toggle('is-news', !!heap?.open);
      }
      if (came >= 0 || friend.includes(n)) paint();
    },
    get fromFriend() { return ownRound; },
    /** The wall was pressed: the heap that lies on it is answered. */
    pressWall: () => {
      const i = heapAt(out.seconds());
      if (i >= 0 && !presses[i]) press(i);
      else if (out.running()) tell('答えは下の行を押します。');
    },
    /** Everything is pressed and every truth has come: nothing is left to wait for. */
    settled: (n: number) => mons.every((m, i) => presses[i]! > 0 && m.n > n),
    /** The heap of this second: `key` stays the same as long as the same things are on the wall. */
    heap: (n: number, wide: number, still: boolean) => {
      const i = out.running() && n > 0 ? heapAt(n) : -1;
      const m = mons[i];
      return m && {
        n,
        key: `${set}.${i}`,
        way: m.way!,
        wall: THINGS[m.thing!].wall,
        say: '',
        art: () => heapArt(m, wide, m.from! - n, still),
        here: inHeap(m, n),
        ask: heapSay(m, n),
        open: !presses[i],
      };
    },
    /** The picture of a friend's own number, once it can no longer help. */
    own: (n: number) => {
      const i = mons.findIndex((m, k) => m.own && m.n === n && presses[k]! > 0);
      if (i < 0) return undefined;
      const k = kindOf(mons[i]!.own!)!;
      return { n, wall: k.wall, say: k.say(n), art: k.art(n) };
    },
    over: () => {
      over = true;
      paint();
      if (link.set === undefined || !linked) {
        try {
          if (!ownRound) localStorage.setItem(MON_KEY, String(done() + 1));
        } catch {
          // A browser that keeps nothing meets the same five again.
        }
      }
      const far = furthest(mons, presses);
      const sum = offAll(mons, presses);
      const theirs = friend.length ? offAll(mons, friend) : -1;
      const exact = exactIn(mons, presses);
      const all = `${mons.length}問のちがいを足すと、${sum}。`;
      const small = far < 0 ? '1つも押しませんでした。' : theirs >= 0 ? `${all}友だちは${theirs}。${sum < theirs ? 'あなたのほうが近い。' : sum > theirs ? '友だちのほうが近い。' : '引き分けです。'}` : exact ? `${all}ぴったりが${exact}つ。` : all;
      // What a friend asked is about the two of them, not about points.
      if (ownRound) {
        const k = worst();
        const m = mons[k];
        if (!m) return { big: 'ぜんぶ、知っていました。', small: '送ってくれた人の問題はどれもぴったりです。' };
        return { big: `${m.tell}。`, small: presses[k] ? `あなたは${presses[k]}${m.unit}だと思っていました。` : '押さないまま終わりました。' };
      }
      return { big: nameOf(sum, exact), small };
    },
    /** What is sent after the five, and where it leads. The next round is no longer the friend's. */
    letter: () => {
      const far = furthest(mons, presses);
      const base = location.origin + location.pathname;
      if (ownRound) {
        const own = out.sent.map((_, i) => ({ m: mons[i]!, at: presses[i]!, ask: `「${mons[i]!.ask.replace('あなた', 'わたし')}」` }));
        const known = own.filter(({ m, at }) => at === m.n);
        const line = own.filter((o) => !known.includes(o)).map(({ m, at, ask }) => (at ? `${ask}は${at}${m.unit}だと思っていました。本当は${m.n}${m.unit}。` : `${ask}は押せませんでした。`)).join('')
          + (known.length === own.length ? 'ぜんぶ、ぴったりでした。' : known.length ? `${known.map((o) => o.ask).join('と')}は、ちゃんと知っていました。` : '');
        return { text: `問題、やりました。${line}`, url: `${base}#m=${hide(out.sent)}&g=${writePresses(answersToOwn())}` };
      }
      const line = far < 0 ? '' : `「${mons[far]!.ask}」、わたしは${presses[far]}${mons[far]!.unit}で押しました。`;
      return { text: `わたしは「${nameOf(offAll(mons, presses), exactIn(mons, presses))}」でした。${line}60から1秒ずつ数えて、答えの数字が来たら押すクイズです。1分で8問、あなたは？`, url: `${base}#q=${set}.${writePresses(presses)}` };
    },
    /** The link of somebody who answered the questions made of my numbers. */
    answered: () => {
      if (!link.presses || !out.sent.length) return undefined;
      // Read by the one who asked: in the words the question was made with, and no word about who sent it.
      mons = withOwn(out.sent, []).map(({ own, ...m }) => ({ ...m, ask: kindOf(own!)!.ask }));
      presses = mons.map((_, i) => link.presses![i] ?? 0);
      over = true;
      start = presses.some((n) => n > startOf(out.sent)) ? 60 : startOf(out.sent);
      paint();
      linked = false;
      const sum = offAll(mons, presses);
      root.classList.add('is-answer');
      return { big: sum ? `ちがいを足すと、${sum}。` : 'ぜんぶ、ぴったり。', small: '送った問題に友だちが押した数字です。' };
    },
    /** After the round of a link one goes on with one's own. */
    leaveLink: () => { linked = false; },
  };
}
