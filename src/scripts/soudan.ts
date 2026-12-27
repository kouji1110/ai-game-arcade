/**
 * 「だれかに相談」 in the street at the end of a page (TownEdge.astro). Who may stand there and what they say is in
 * lib/soudan.ts. Nothing is remembered: who has come out is known from the houses whose lights are on.
 * 「町の人に相談する」 puts the visitor's own trouble in the same place (scripts/soudan-you.ts), on every page and for everybody.
 */
import { MACHI_KEY, knowsTheTown, parseBeen, placeId } from '../lib/machi-been';
import { TOWNSPEOPLE, talkOf, type Townsman } from '../lib/soudan';
import { drawnOf } from '../lib/soudan-bodies';
import css from './soudan.css?inline';

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] => Object.assign(document.createElement(tag), { className, textContent: text });

/** Who has answered since this visitor came: it lasts as long as pages change without loading anew. */
const heard = new Set<string>();

/** Somebody standing before the houses, and what they say under their feet. */
export function place(side: 'a' | 'b') {
  const body = el('div', `sd-body is-${side}`);
  body.setAttribute('aria-hidden', 'true');
  const bubble = el('div', `sd-says is-${side}`);
  bubble.setAttribute('aria-live', 'polite');
  const say = (who: Townsman, name: string, words: string) => {
    if (body.dataset.who !== who.id) {
      body.dataset.who = who.id;
      body.innerHTML = `<svg viewBox="-42 -88 84 90">${drawnOf(who.id)}</svg>`;
    }
    bubble.replaceChildren(el('small', '', name), el('p', words.startsWith('（') ? 'is-seen' : '', words));
    for (const e of [body, bubble]) {
      e.classList.remove('is-new');
      void e.offsetWidth;
      e.classList.add('is-new');
    }
  };
  const leave = () => {
    delete body.dataset.who;
    body.replaceChildren();
    bubble.replaceChildren();
  };
  return { body, bubble, say, leave };
}

/** Two people before the houses, what they say, and what can be pressed. */
export function setStage(box: HTMLElement, a: ReturnType<typeof place>, b: ReturnType<typeof place>, ...under: Node[]): void {
  const street = el('div', 'sd-street');
  street.append(a.body, b.body);
  const said = el('div', 'sd-said');
  said.append(a.bubble, b.bubble);
  box.className = 'soudan';
  box.replaceChildren(el('style', '', css), street, said, ...under);
  box.hidden = false;
}

export function meet(town: HTMLElement, signal: AbortSignal): void {
  const own = town.querySelector<HTMLElement>('[data-soudan-you]');
  const tell = (again = false) => void import('./soudan-you').then(({ openYou }) => signal.aborted || openYou(town, signal, again));
  if (own) {
    own.hidden = false;
    own.addEventListener('click', () => tell(true), { signal });
  }
  addEventListener('hashchange', () => location.hash.startsWith('#soudan') && tell(), { signal });
  // Whoever came by a link to a talk finds that talk, not the one of the day.
  if (location.hash.startsWith('#soudan')) return tell();
  talkOfTheDay(town, () => tell(true));
}

function talkOfTheDay(town: HTMLElement, tell: () => void): void {
  const box = town.querySelector<HTMLElement>('[data-soudan]')!;
  const homes = new Map((town.querySelector<HTMLElement>('[data-town-row]')?.dataset.homes ?? '').split('\n').map((l) => l.split(' ') as [string, string]));
  let been = new Set<string>();
  try {
    been = new Set(parseBeen(localStorage.getItem(MACHI_KEY)));
  } catch {
    /* storage unavailable: only the house of this page is known */
  }
  if (!knowsTheTown([...been])) return;
  const here = town.dataset.townRef;
  const met = new Set(TOWNSPEOPLE.filter((p) => p.ref === here || been.has(homes.get(placeId(p.ref)) ?? '-')).map((p) => p.ref));
  const day = Math.floor((Date.now() + 9 * 36e5) / 864e5);
  let turn = 0;
  const next = () => talkOf(here, met, `${day}${location.pathname}`, turn++, heard);
  let talk = next()!;
  if (!talk) return;

  // One thing at a time asks to be pressed (nobody pressed the talk beside the yellow button of the lost thing): before their
  // own house people talk and the thing waits before another one; before any other they stay in until it is picked up.
  const lying = town.querySelector<HTMLElement>('[data-lost] .lost-lying:not(.is-pocket)');
  if (lying) {
    if (!TOWNSPEOPLE.some((p) => p.ref === here)) return;
    lying.closest<HTMLElement>('[data-lost]')!.hidden = true;
  }

  const a = place('a');
  const b = place('b');
  const go = el('p', 'sd-go');
  const ask = el('button', 'btn btn-hi', 'だれかに聞いてみる');
  ask.type = 'button';
  go.append(ask);
  let n = 0;
  const begin = () => {
    n = 0;
    a.say(talk.who, `${talk.who.name}の相談`, talk.who.ask);
    ask.textContent = 'だれかに聞いてみる';
  };
  ask.addEventListener('click', () => {
    if (n > talk.answers.length) {
      talk = next()!;
      go.replaceChildren(ask);
      b.leave();
      return begin();
    }
    if (n === talk.answers.length) {
      n++;
      a.say(talk.who, talk.who.name, talk.who.done);
      const mine = el('button', 'btn btn-quiet', 'わたしも相談する');
      mine.type = 'button';
      mine.addEventListener('click', tell);
      go.append(mine);
      if (talk.more) ask.textContent = 'ほかの人の相談';
      else ask.remove();
      return;
    }
    const { who, stranger } = talk.answers[n++]!;
    heard.add(who.id);
    b.say(who, stranger ? 'まだ会っていない人' : who.name, who.say);
    const home = homes.get(placeId(who.ref));
    if (stranger && home) b.bubble.append(Object.assign(el('a', 'sd-home', 'この人の家へ'), { href: home }));
    ask.textContent = n === talk.answers.length ? 'それで、どうする？' : 'ほかの人にも聞く';
  });
  begin();
  setStage(box, a, b, go);
}
