/** となり町の看板: day and night for every sign by itself, or for the whole street. */
export function hang(root: HTMLElement, signal: AbortSignal) {
  const signs = [...root.querySelectorAll<HTMLElement>('.kb-sign')];
  const turn = root.querySelector<HTMLButtonElement>('[data-kb-turn]')!;
  const say = root.querySelector<HTMLElement>('[data-kb-say]')!;
  const phone = matchMedia('(max-width: 720px)');
  const first = say.textContent!;
  let night = false;
  let told: HTMLElement | undefined;
  const wants = new WeakMap<HTMLElement, boolean>();

  const picture = (src: string, name: string) => {
    const img = new Image();
    img.src = src;
    img.alt = '';
    img.className = name;
    return img;
  };
  const label = (sign: HTMLElement, dark: boolean) => {
    const { day, dark: left, seen } = sign.dataset;
    if (day) sign.setAttribute('aria-label', dark ? `看板「${day}」。夜は「${left}」だけ光っています。${seen}` : `看板「${day}」。押すと夜になります`);
  };
  /** Evening for one sign: both pictures first, or a lamp would fail before it burns. */
  async function darken(sign: HTMLElement, wait: number) {
    if (wants.get(sign)) return;
    wants.set(sign, true);
    label(sign, true);
    const day = sign.querySelector('img')!;
    const d = day.dataset;
    const [lit, dark] = [picture((phone.matches && d.litPhone) || d.lit!, 'kb-lit'), picture((phone.matches && d.nightPhone) || d.night!, 'kb-night')];
    try {
      await Promise.all([lit.decode(), dark.decode()]);
    } catch {
      // No picture, no night for this one.
      wants.set(sign, false);
      label(sign, false);
      return;
    }
    if (signal.aborted || !wants.get(sign)) return;
    sign.querySelectorAll('.kb-lit, .kb-night').forEach((e) => e.remove());
    sign.classList.remove('is-dawn');
    sign.style.setProperty('--wait', `${wait}s`);
    (day.closest('picture') ?? day).after(lit, dark);
    sign.classList.add('is-failing');
    dark.addEventListener('animationend', () => sign.classList.replace('is-failing', 'is-night'), { once: true });
  }
  function lighten(sign: HTMLElement) {
    if (!wants.get(sign)) return;
    wants.set(sign, false);
    label(sign, false);
    sign.classList.remove('is-failing', 'is-night');
    sign.classList.add('is-dawn');
    setTimeout(() => wants.get(sign) || sign.querySelectorAll('.kb-lit, .kb-night').forEach((e) => e.remove()), 600);
  }
  function tell(sign?: HTMLElement) {
    told?.classList.remove('is-told');
    told = sign;
    if (!sign) return;
    sign.classList.add('is-told');
    // The bar grows with the words: the sign that was pressed must not end up under it.
    requestAnimationFrame(() => sign.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    const { day, dark, say: words, go, goLabel } = sign.dataset;
    const name = document.createElement('b');
    name.textContent = day === dark ? day! : `${day} → ${dark}`;
    say.replaceChildren(name, words!);
    if (go) {
      const a = document.createElement('a');
      a.href = go;
      a.textContent = `「${goLabel}」へ`;
      say.append(' ', a);
    }
  }

  // At night the lamps of a sign fail when somebody comes by, not before.
  const io = new IntersectionObserver((seen) => {
    if (!night) return;
    let n = 0;
    for (const s of seen) if (s.isIntersecting) void darken(s.target as HTMLElement, 0.7 + (n++ % 5) * 0.28);
  }, { threshold: 0.35 });
  signs.forEach((s) => io.observe(s));
  signal.addEventListener('abort', () => io.disconnect());

  turn.addEventListener('click', () => {
    night = !night;
    turn.textContent = night ? '朝にする' : '夜にする';
    turn.setAttribute('aria-pressed', String(night));
    tell();
    say.textContent = night ? '電球がだいぶ切れています。看板を押すと町の人の話。' : first;
    if (night) signs.forEach((s) => (io.unobserve(s), io.observe(s)));
    else signs.forEach(lighten);
  });
  root.addEventListener('click', (e) => {
    const sign = (e.target as Element).closest<HTMLElement>('.kb-wall .kb-sign');
    if (!sign) return;
    // Pressed once it tells, pressed again it is day there; by day one press makes it night.
    if (wants.get(sign) && sign === told) {
      lighten(sign);
      tell();
      say.textContent = first;
      return;
    }
    void darken(sign, 0.8);
    tell(sign);
  });
}
