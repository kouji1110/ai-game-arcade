/** Begun in the middle of a life (#age-30, #scene-30): from that year on, each name says once who that is. */
export function lifeWho(signal: AbortSignal): void {
  const list = document.querySelector<HTMLElement>('[data-life-slug]');
  if (!list) return;
  const tell = () => {
    const age = Number(/^#(?:age|scene)-(\d+)$/.exec(location.hash)?.[1] ?? 0);
    const told = new Set<string>();
    for (const year of list.querySelectorAll<HTMLElement>('li[data-age]')) {
      const after = age > 0 && Number(year.dataset.age) >= age;
      for (const n of year.querySelectorAll<HTMLElement>('[data-who]')) {
        const key = `${n.textContent}${n.dataset.who}`;
        n.classList.toggle('is-told', after && !told.has(key) && !('said' in n.dataset));
        if (after) told.add(key);
      }
    }
  };
  tell();
  window.addEventListener('hashchange', tell, { signal });
}
