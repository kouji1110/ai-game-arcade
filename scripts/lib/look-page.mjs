/** What looks broken on the page that is open. Runs inside the browser (scripts/look-regular.mjs), so it may use nothing from outside. */
export const look = () => {
  const seen = [];
  const nameOf = (el) => (el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/)[0]}` : el.id ? `#${el.id}` : `${el.parentElement?.className && typeof el.parentElement.className === 'string' ? `.${el.parentElement.className.trim().split(/\s+/)[0]} > ` : ''}${el.tagName.toLowerCase()}`);
  const say = (kind, el, text) => {
    const name = nameOf(el);
    if (!seen.some((s) => s.kind === kind && s.name === name)) seen.push({ kind, name, text });
  };
  const words = (el) => el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24);
  const style = new Map();
  const css = (el) => style.get(el) ?? style.set(el, getComputedStyle(el)).get(el);
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && css(el).visibility !== 'hidden' && !el.closest('[hidden],details:not([open]) > :not(summary),svg') && !el.parentElement?.closest('canvas'); };
  const all = [...document.querySelectorAll('body *')].filter(shown);
  const main = document.querySelector('main') ?? document.body;
  const floats = (el, how = /fixed|sticky/) => { for (let e = el; e; e = e.parentElement) if (how.test(css(e).position)) return true; return false; };
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
  const range = document.createRange();
  /** Where the letters really show: without what a box around them hides. */
  const rectsOf = (node) => {
    range.selectNodeContents(node);
    let box = { left: -1e6, right: 1e6, top: -1e6, bottom: 1e6 };
    for (let e = node.nodeType === 3 ? node.parentElement : node; e && e !== document.body; e = e.parentElement) {
      if (css(e).overflowX === 'visible') continue;
      const r = e.getBoundingClientRect();
      box = { left: Math.max(box.left, r.left), right: Math.min(box.right, r.right), top: Math.max(box.top, r.top), bottom: Math.min(box.bottom, r.bottom) };
    }
    return [...range.getClientRects()].map((r) => {
      const [left, right, top, bottom] = [Math.max(r.left, box.left), Math.min(r.right, box.right), Math.max(r.top, box.top), Math.min(r.bottom, box.bottom)];
      return { left, right, top, bottom, width: right - left, height: bottom - top };
    }).filter((r) => r.width > 1 && r.height > 1);
  };
  /** Rects that stand side by side are one line. */
  const linesOf = (rects) => rects.toSorted((a, b) => a.top - b.top).reduce((rows, r) => {
    const row = rows.at(-1);
    if (row && Math.min(row.bottom, r.bottom) - Math.max(row.top, r.top) > Math.min(row.bottom - row.top, r.height) * 0.45) Object.assign(row, { top: Math.min(row.top, r.top), bottom: Math.max(row.bottom, r.bottom), left: Math.min(row.left, r.left), right: Math.max(row.right, r.right) });
    else rows.push({ ...r });
    return rows;
  }, []);

  // Not innerWidth: a phone zooms out to what sticks out, and innerWidth grows with it
  const screenWide = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > screenWide + 1) {
    const out = all.filter((el) => main.contains(el) && el.getBoundingClientRect().right > screenWide + 1);
    say('wide', out.at(-1) ?? document.body, `${document.documentElement.scrollWidth}px`);
  }

  // ---- letters: columns too narrow, words cut off, a last line of one letter
  const texts = [];
  for (const el of all) {
    const c = css(el);
    const mine = own(el);
    if (!mine.length) continue;
    const lines = mine.flatMap(rectsOf);
    if (c.writingMode !== 'horizontal-tb') continue;
    const size = parseFloat(c.fontSize);
    if (lines.length) texts.push({ el, c, size, lines });
    if (!main.contains(el)) continue;
    const rows = Map.groupBy(lines, (r) => Math.round(r.top / 4));
    const widest = Math.max(0, ...[...rows.values()].map((row) => Math.max(...row.map((r) => r.right)) - Math.min(...row.map((r) => r.left))));
    const letters = mine.reduce((n, t) => n + t.textContent.trim().length, 0);
    if (rows.size >= 3 && widest < size * 5.2 && letters > 6) say('sliver', el, `${rows.size}行「${words(el)}」`);
    if (c.overflowX === 'hidden' && c.textOverflow !== 'ellipsis' && c.webkitLineClamp === 'none' && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + size)) say('cut', el, `「${words(el)}」`);
    // Words that go on past the edge of the screen, or of a box around them that hides the rest and does not scroll.
    range.selectNodeContents(mine[0]);
    const whole = (el.matches('a,button') && c.display !== 'inline' ? [el.getBoundingClientRect()] : [...range.getClientRects()]).filter((r) => r.width > 1);
    for (let e = el; e && whole.length; e = e.parentElement) {
      const k = css(e);
      if (/auto|scroll/.test(k.overflowX) || k.position === 'fixed' || k.textOverflow === 'ellipsis' && k.overflowX !== 'visible') break;
      const box = e === document.body ? { left: 0, right: innerWidth } : k.overflowX === 'visible' ? undefined : e.getBoundingClientRect();
      if (!box || whole.every((r) => r.right < box.right + 4 && r.left > box.left - 4)) continue;
      // Nothing of it to be seen at all is a slide that waits, not a mistake.
      // The lines of ことばでさがす run out of the window on purpose.
      if (!el.closest('.sg-rows') && whole.some((r) => r.left < box.right - 4 && r.right > box.left + 4)) say('cut', el, `「${words(el)}」`);
      break;
    }
    if (/^(block|flex|grid|list-item|inline-block|table-cell)$/.test(c.display) && !el.querySelector('br,ruby,wbr') && [...el.querySelectorAll('*')].every((k) => css(k).display.startsWith('inline') && shown(k))) {
      const rows = linesOf(rectsOf(el));
      const last = rows.at(-1);
      if (rows.length > 1 && last.right - last.left < size * 1.35) say('alone', el, `さいごの行に1字「${el.textContent.trim().replace(/\s+/g, ' ').slice(-20)}」`);
    }
  }

  // ---- letters too close in colour to what is under them
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const paint = new Map();
  const rgba = (color) => {
    if (!paint.has(color)) {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      const d = pen.getImageData(0, 0, 1, 1).data;
      paint.set(color, [d[0], d[1], d[2], d[3] / 255]);
    }
    return paint.get(color);
  };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const light = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const pictures = all.filter((el) => /^(IMG|CANVAS|VIDEO|IFRAME|PICTURE)$/.test(el.tagName)).concat([...document.querySelectorAll('svg')].filter((s) => s.checkVisibility())).map((el) => ({ el, r: el.getBoundingClientRect() })).filter((p) => p.r.width > 60);
  /** Words laid over a coloured thing that is no parent of theirs (a strip beside them, a ::before): what is under them cannot be read from the parents. */
  const onSomething = (el, x, y) => {
    const painted = (k) => k.content !== 'none' && (rgba(k.backgroundColor)[3] > 0 || k.backgroundImage !== 'none');
    for (let e = el; e; e = e.parentElement) {
      if (e !== document.body && ['::before', '::after'].some((w) => painted(getComputedStyle(e, w)))) return true;
      if (rgba(css(e).backgroundColor)[3] === 1) break;
    }
    const [sx, sy] = [scrollX, scrollY];
    scrollTo({ top: y + sy - innerHeight / 2, behavior: 'instant' });
    const under = document.elementsFromPoint(x + sx - scrollX, y + sy - scrollY);
    scrollTo({ top: sy, left: sx, behavior: 'instant' });
    return under.some((e) => !e.contains(el) && !el.contains(e) && (e.closest('svg') || rgba(css(e).backgroundColor)[3] > 0));
  };
  for (const { el, c, size, lines } of texts) {
    let seeing = 1;
    let known = true;
    const layers = [];
    for (let e = el; e && known; e = e.parentElement) {
      const k = css(e);
      seeing *= Number(k.opacity);
      if (k.backgroundImage !== 'none') known = false;
      const bg = rgba(k.backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] === 1) break;
    }
    const mid = lines[0];
    const x = mid.left + mid.width / 2;
    const y = mid.top + mid.height / 2;
    if (!known || seeing < 0.05 || el.getAnimations().length || c.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || el.closest('[aria-hidden="true"],:disabled') || pictures.some((p) => p.r.left < x && p.r.right > x && p.r.top < y && p.r.bottom > y)) continue;
    const ground = layers.reverse().reduce((under, layer) => over(layer, under), rgba(css(document.body).backgroundColor));
    const ink = rgba(c.color);
    const letter = over([ink[0], ink[1], ink[2], ink[3] * seeing], ground);
    const [hi, lo] = [light(letter), light(ground)].toSorted((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    const big = size >= 24 || (size >= 18.6 && Number(c.fontWeight) >= 700);
    if (ratio < (big ? 3 : 4.5) && !onSomething(el, x, y)) say('faint', el, `${ratio.toFixed(1)}:1（${size.toFixed(0)}px）「${words(el)}」`);
  }

  // ---- one thing on top of another
  const spots = texts.filter((t) => !floats(t.el) && !t.el.closest('ruby') && css(t.el).opacity !== '0').flatMap((t) => t.lines.map((r) => {
    // The letters themselves: a line's own box is a third taller.
    const air = Math.max(0, (r.height - t.size) / 2);
    return { el: t.el, r: { left: r.left, right: r.right, top: r.top + air, bottom: r.bottom - air, height: r.height - air * 2 } };
  })).toSorted((a, b) => a.r.top - b.r.top);
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length && spots[j].r.top < spots[i].r.bottom - 4; j++) {
      const [a, b] = [spots[i], spots[j]];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 4 && h > Math.min(a.r.height, b.r.height) * 0.4) say('over', a.el, `「${words(a.el)}」と ${nameOf(b.el)}「${words(b.el)}」`);
    }
  }

  // ---- what a finger has to hit
  if (matchMedia('(hover: none)').matches) {
    for (const el of all) {
      if (!el.matches('a[href],button,select,summary,input:not([type="hidden"]),[role="button"]') || floats(el) && !el.closest('header')) continue;
      const c = css(el);
      const inText = c.display === 'inline' && own(el.parentElement).length;
      const from = el.matches('input') ? (el.closest('label') ?? el) : el;
      const box = from.getBoundingClientRect();
      const wing = ['::before', '::after'].map((p) => getComputedStyle(from, p)).filter((p) => p.content !== 'none' && p.position === 'absolute').map((p) => parseFloat(p.height) || 0);
      const kids = [...from.children].filter(shown).map((k) => k.getBoundingClientRect().height);
      const h = Math.max(box.height, ...wing, ...(c.display === 'inline' ? kids : []));
      if (!inText && box.width > 2 && h < 43.5) say('small', el, `高さ ${Math.round(h)}px「${words(el) || el.getAttribute('aria-label') || el.type || ''}」`);
    }
  }

  // ---- a card far taller than its neighbours, and long stretches with nothing in them
  for (const el of all) {
    if (!main.contains(el) || css(el).display !== 'grid' || el.children.length < 3) continue;
    const kids = [...el.children].filter(shown).map((k) => {
      // How far down its own contents reach, not the stretched cell.
      const box = k.getBoundingClientRect();
      const inside = [...k.querySelectorAll('*')].filter(shown).map((c) => c.getBoundingClientRect().bottom);
      return { k, top: Math.round(box.top), w: Math.round(box.width / 12), h: inside.length ? Math.max(...inside) - box.top : 0 };
    });
    // Cards of one kind and one width, that is; not a picture beside its words.
    const rows = Map.groupBy(kids.filter((x) => x.h > 0 && /^(LI|ARTICLE|A)$/.test(x.k.tagName)), (x) => `${x.top} ${x.w}`);
    for (const row of rows.values()) {
      if (row.length < 2) continue;
      const hs = row.map((x) => x.h).toSorted((a, b) => a - b);
      const usual = hs[Math.floor((hs.length - 1) / 2)];
      if (hs.at(-1) - usual > 72 && hs.at(-1) > usual * 1.3) say('gap', el, `ふつう ${Math.round(usual)}px、いちばん高いもの ${Math.round(hs.at(-1))}px「${words(row.find((x) => x.h === hs.at(-1)).k)}」`);
    }
  }
  const things = all.filter((el) => own(el).length || /^(IMG|CANVAS|VIDEO|IFRAME|INPUT|SELECT|TEXTAREA|HR)$/.test(el.tagName)).concat([...document.querySelectorAll('svg')].filter((s) => s.checkVisibility())).filter((el) => main.contains(el) && !floats(el, /fixed/))
    .map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.height > 1).toSorted((a, b) => a.r.top - b.r.top);
  let low = { el: main, b: main.getBoundingClientRect().top };
  for (const { el, r } of things) {
    // In the sea and under the microscope the distance is the thing itself.
    if (document.querySelector('.zk-sea, .zmi-list')) break;
    // Meant to be empty: the half screen after a story, the snow of 歩いてとどく年賀状, and the place of the ruler of いくつもの一生, which floats.
    if (!el.closest('#after, .an, .lw-all') && r.top - low.b > (innerWidth < 700 ? 150 : 190)) say('empty', el, `${Math.round(r.top - low.b)}px あいたあとの「${words(el)}」（上は ${nameOf(low.el)}）`);
    if (r.bottom > low.b) low = { el, b: r.bottom };
  }

  // ---- a title that lies against the button above it
  for (const el of main.querySelectorAll('.back')) {
    const pill = el.querySelector('a')?.getBoundingClientRect();
    const title = main.querySelector('h1')?.getBoundingClientRect();
    if (pill?.height && title?.height && title.top >= pill.bottom - 6 && title.top - pill.bottom < 6 && title.left < pill.right) say('close', el, `題まで ${Math.round(title.top - pill.bottom)}px`);
  }

  // ---- the way in and out
  if (document.querySelectorAll('.doors a[aria-current]').length > 1) say('door', document.querySelector('.doors'), '印が2つ以上');
  const back = [...document.querySelectorAll('main .back')].find((el) => shown(el) && el.getBoundingClientRect().top < 400);
  if (back && document.querySelector('.rooms')) say('twice', back, `入口の列と、戻るリンク「${words(back)}」`);
  return seen;
};
