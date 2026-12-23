import { phrases } from './engine';

/** Puts a caption on the screen so that lines only turn between phrases. The radio uses it too, without the player. */
export function setCaption(el: HTMLElement, text: string): void {
  el.replaceChildren(...text.split('\n').flatMap((line, i) => [
    ...(i ? [document.createElement('br')] : []),
    ...phrases(line).map((p) => Object.assign(document.createElement('span'), { className: 'film-phrase', textContent: p })),
  ]));
}
