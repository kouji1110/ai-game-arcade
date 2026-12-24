/**
 * 「だれかに相談」 in the street at the end of a page (TownEdge.astro). Who may stand there and what they say is in
 * lib/soudan.ts. Nothing is remembered: who has come out is known from the houses whose lights are on.
 */
import { MACHI_KEY, knowsTheTown, parseBeen, placeId } from '../lib/machi-been';
import { TOWNSPEOPLE, talkOf, type Townsman } from '../lib/soudan';
import { drawnOf } from '../lib/soudan-bodies';
import css from './soudan.css?inline';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] => Object.assign(document.createElement(tag), { className, textContent: text });

/** Who has answered since this visitor came: it lasts as long as pages change without loading anew. */
const heard = new Set<string>();

/** Somebody standing before the houses, and what they say under their feet. */
function place(side: 'a' | 'b') {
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

export function meet(town: HTMLElement): void {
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
  // own house people talk and the thing lies there quietly; before any other they stay in until it is picked up.
  const lying = town.querySelector<HTMLElement>('[data-lost] .lost-lying:not(.is-pocket)');
  if (lying) {
    if (!TOWNSPEOPLE.some((p) => p.ref === here)) return;
    lying.classList.add('is-pocket');
    lying.querySelector('.btn')!.className = 'btn btn-quiet';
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
      b.leave();
      return begin();
    }
    if (n === talk.answers.length) {
      n++;
      a.say(talk.who, talk.who.name, talk.who.done);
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
  const street = el('div', 'sd-street');
  street.append(a.body, b.body);
  const said = el('div', 'sd-said');
  said.append(a.bubble, b.bubble);
  box.className = 'soudan';
  box.replaceChildren(el('style', '', css), street, said, go);
  box.hidden = false;
}
