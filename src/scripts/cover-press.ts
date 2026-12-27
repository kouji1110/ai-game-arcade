/** Everybody presses the cover of a book first: it does what the button beside it does, or goes to where the words begin. */
export function pressCover(root: ParentNode, words: HTMLElement, signal: AbortSignal): void {
  const cover = root.querySelector<HTMLElement>('.bw-book');
  if (!cover) return;
  cover.classList.add('is-press');
  cover.addEventListener('click', () => {
    const opener = root.querySelector<HTMLButtonElement>('.bw-open');
    if (opener && !opener.hidden) opener.click();
    else words.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, { signal });
}
