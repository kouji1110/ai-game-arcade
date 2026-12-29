/** Runs in the game: buttons nobody can press (out: beyond the edge, under: under something else). */
export const reach = () => {
  const list = [];
  const words = (el) => (el.textContent.trim().replace(/\s+/g, ' ') || el.getAttribute('aria-label') || el.id).slice(0, 24);
  const scrolls = (el) => { for (let e = el.parentElement; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY + getComputedStyle(e).overflowX)) return true; return document.documentElement.scrollHeight > innerHeight + 2 && getComputedStyle(document.body).overflowY !== 'hidden'; };
  for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.disabled || el.closest('[inert]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || scrolls(el)) continue;
    if (r.left < -3 || r.top < -3 || r.right > innerWidth + 3 || r.bottom > innerHeight + 3) { list.push({ kind: 'out', text: `「${words(el)}」 ${Math.round(r.left)},${Math.round(r.top)}–${Math.round(r.right)},${Math.round(r.bottom)} / ${innerWidth}×${innerHeight}` }); continue; }
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (top && !el.contains(top) && !top.contains(el) && getComputedStyle(el).pointerEvents !== 'none' && !el.closest('label')?.contains(top)) list.push({ kind: 'under', text: `「${words(el)}」の上に ${top.id || top.className?.baseVal || top.className || top.tagName}` });
  }
  return list;
};
