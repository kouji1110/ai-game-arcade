/** 「同い年」 at work: a friend's sentence out of the link, and one's own into the next. */
import { hashOf, lineOf, pickHash, pickWords, readHash, readPick, wordsFor } from '../lib/onaidoshi-letter';

export function startOnaidoshi(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-on]');
  if (!root) return;
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-on-${name}]`)!;
  const [ageIn, lineIn, birthdayIn] = [$<HTMLInputElement>('age'), $<HTMLInputElement>('line'), $<HTMLInputElement>('birthday')];

  const came = readHash(location.hash);
  if (came?.birthday) $('cheer').hidden = false;
  if (came?.line) {
    $('said').textContent = `${root.dataset.on}歳のとき、わたしは${came.line}`;
    $('friend').hidden = false;
  }

  const send = async (text: string, told: HTMLElement) => {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        told.textContent = '文とリンクをコピーしました。トークに貼って送れます。';
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') told.textContent = text;
    }
  };

  // The sentence a friend picked comes first; each can be picked for the next friend.
  const rows = $('rows');
  const picks = [...rows.querySelectorAll<HTMLButtonElement>('[data-on-pick]')];
  const first = picks[readPick(location.hash) ?? 0]?.closest('li');
  if (first && first !== rows.firstElementChild) {
    first.querySelector('img')!.sizes = '(max-width: 760px) 96px, 300px';
    rows.prepend(first);
  }
  for (const [i, b] of picks.entries()) {
    b.addEventListener('click', () => void send(`${pickWords(Number(root.dataset.on), b.dataset.onText!)}\n${location.origin}${location.pathname}${pickHash(i)}`, $('told')), { signal });
  }

  const letter = () => ({ line: lineOf(lineIn.value), birthday: birthdayIn.checked });
  const age = () => (ageIn.checkValidity() && ageIn.value ? Number(ageIn.value) : Number(root.dataset.on));
  const preview = () => { $('preview').textContent = wordsFor(age(), letter()); };
  for (const el of [ageIn, lineIn, birthdayIn]) el.addEventListener('input', preview, { signal });
  preview();

  $<HTMLFormElement>('form').addEventListener('submit', (event) => {
    event.preventDefault();
    const told = $('sent');
    if (lineIn.value.trim() && !letter().line) {
      told.textContent = 'アドレスの入った文は送れません。';
      return;
    }
    const text = `${wordsFor(age(), letter())}\n${location.origin}${root.dataset.onSrc}${age()}/${hashOf(letter())}`;
    void send(text, told);
  }, { signal });
}
