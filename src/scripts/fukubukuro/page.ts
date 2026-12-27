import { bagArt, dudArt } from '../../lib/fukubukuro/art';
import { called, CARE, DUDS, NOTE_MAX, PAPERS, SLOTS, SOUND, careOf, fromHash, passOn, roadOf, shutAt, tidy, toHash, type Bag, type Dud } from '../../lib/fukubukuro/bag';
import { LIKED, find, known, three, type Ware } from '../../lib/fukubukuro/shelf';
import { parseLast } from '../../lib/last-seen';
import { MACHI_KEY, parseBeen } from '../../lib/machi-been';
import { FAV_KEY, RECENT_KEY } from '../../lib/storage-keys';

const STEP = 12;
const NEW_YEAR = '2027-01-01';
const COUNT = ['1つめ', '2つめ', '3つめ'];

const el = <K extends 'a' | 'article' | 'b' | 'button' | 'div' | 'em' | 'h3' | 'img' | 'input' | 'label' | 'li' | 'p' | 'small' | 'span' | 'strong' | 'textarea'>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const node: HTMLElementTagNameMap[K] = document.createElement(tag);
  Object.assign(node, props);
  node.append(...kids);
  return node;
};
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
/** A few letters for a link, to remember how far this bag was unpacked. */
const mark = (hash: string): string => {
  let h = 5381;
  for (const c of hash) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return `tool:fukubukuro:${h.toString(36)}`;
};

export function initFukubukuro(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-fk]');
  if (!root) return;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-fk-${name}]`)!;
  const form = $<HTMLFormElement>('form');
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const told = $('told');

  const wares: Promise<Ware[]> = fetch('/tools/fukubukuro.json', { signal }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('shelf'))));
  wares.catch(() => {
    if (!signal.aborted) told.textContent = '棚が読みこめませんでした。電波のいいところで、開きなおしてください。';
  });

  // ---- packing
  let slots: ({ ware: Ware; note: string } | undefined)[] = [];
  let paper = 0;
  /** What came in the bag this one answers. */
  let carried: Dud | undefined;
  let carry = true;
  let own: Dud;
  let at = 0;

  const paintBag = (hop = false) => {
    const filled = slots.filter(Boolean).length;
    root.style.setProperty('--fk-wall', PAPERS[paper]!.wall);
    const bag = $('bag');
    bag.innerHTML = bagArt(paper, filled, false);
    if (hop) {
      bag.classList.remove('fk-hop');
      void bag.offsetWidth;
      bag.classList.add('fk-hop');
    }
  };
  const paintSlots = () => {
    $('slots').replaceChildren(
      ...Array.from({ length: SLOTS }, (_, i) => {
        const got = slots[i];
        if (!got) return el('li', {}, el('button', { type: 'button', className: 'fk-empty', textContent: `＋ ${COUNT[i]}を選ぶ`, onclick: () => openShelf(i) }));
        const note = el('input', { value: got.note, maxLength: NOTE_MAX, placeholder: 'ひとこと（なぜこれか）', autocomplete: 'off', oninput: () => (got.note = note.value) });
        note.setAttribute('aria-label', `${got.ware.t}に付けるひとこと`);
        const away = el('button', { type: 'button', className: 'fk-away', textContent: '出す', onclick: () => { slots[i] = undefined; changed(); } });
        away.setAttribute('aria-label', `${got.ware.t}を袋から出す`);
        return el('li', { className: 'fk-in' }, el('img', { src: got.ware.p, alt: '' }), el('span', {}, el('small', { textContent: got.ware.k }), el('a', { href: `/${got.ware.r}/`, target: '_blank', textContent: got.ware.t })), away, note);
      }),
    );
    const filled = slots.filter(Boolean).length;
    $('three').hidden = filled === SLOTS;
    $('three').textContent = filled ? 'のこりはおまかせ' : 'おまかせで3つ入れる';
    const line = $('carry');
    line.hidden = !carried;
    if (carried) {
      const box = el('input', { type: 'checkbox', checked: carry, onchange: () => (carry = box.checked) });
      line.replaceChildren(el('label', {}, box, `もらった「${DUDS[carried.id]!.name}」を、こっそり入れて返す`));
    }
  };
  const changed = (hop = false) => {
    told.textContent = '';
    paintSlots();
    paintBag(hop);
  };

  const startPacking = (answer?: Bag) => {
    slots = [];
    carried = answer?.dud;
    carry = true;
    own = { id: Math.floor(Math.random() * DUDS.length), n: 0, hands: [] };
    paper = answer ? (answer.paper + 1) % PAPERS.length : 0;
    form.reset();
    if (answer) {
      field('to').value = answer.from;
      field('from').value = answer.to;
      $('lead').textContent = `${answer.from ? `${called(answer.from)}に` : ''}お返しを3つ。`;
    }
    $('until').hidden = Date.now() >= Date.parse(`${NEW_YEAR}T00:00:00+09:00`);
    root.querySelectorAll('[data-fk-paper]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === paper)));
    $('got').hidden = true;
    $('shelf').hidden = true;
    $('pack').hidden = false;
    changed();
  };

  root.querySelectorAll<HTMLElement>('[data-fk-paper]').forEach((button, i) =>
    button.addEventListener('click', () => {
      paper = i;
      root.querySelectorAll('[data-fk-paper]').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      paintBag(true);
    }),
  );
  $('three').addEventListener('click', async () => {
    const list = await wares.catch(() => []);
    const more = three(list, slots.flatMap((s) => (s ? [s.ware.r] : [])), Math.random);
    for (let i = 0; i < SLOTS; i++) {
      if (slots[i]) continue;
      const ware = more.shift();
      if (ware) slots[i] = { ware, note: '' };
    }
    changed(true);
  });

  // ---- the shelf
  let kind = 'liked';
  let shown = STEP;
  const been = async () => {
    let favs: unknown = [];
    try {
      favs = JSON.parse(read(FAV_KEY) ?? '[]');
    } catch {
      /* none */
    }
    const paths = [...parseLast(read(RECENT_KEY)).map((x) => x.href), ...(Array.isArray(favs) ? favs.map((f) => `games/${f}`) : []), ...parseBeen(read(MACHI_KEY)).toReversed()];
    return known(await wares.catch(() => []), paths);
  };
  const paintShelf = async () => {
    const all = await wares.catch(() => []);
    const word = $<HTMLInputElement>('word').value;
    const mine = await been();
    const list = word ? find(all, '', word) : kind === 'been' ? mine : kind === 'liked' ? known(all, LIKED) : find(all, kind, '');
    const taken = slots.flatMap((s, i) => (s && i !== at ? [s.ware.r] : []));
    const open = list.filter((w) => !taken.includes(w.r));
    root.querySelector<HTMLElement>('[data-fk-kind="been"]')!.hidden = mine.length === 0;
    root.querySelectorAll<HTMLElement>('[data-fk-kind]').forEach((b) => b.setAttribute('aria-pressed', String(!word && b.dataset.fkKind === kind)));
    $('wares').replaceChildren(
      ...open.slice(0, shown).map((w) =>
        el('li', {}, el('button', { type: 'button', onclick: () => { slots[at] = { ware: w, note: slots[at]?.note ?? '' }; closeShelf(true); } }, el('img', { src: w.p, alt: '', loading: 'lazy' }), el('span', {}, el('em', { textContent: w.k }), el('strong', { textContent: w.t }), el('small', { textContent: w.s })))),
      ),
      ...(open.length ? [] : [el('li', { className: 'fk-none', textContent: 'その言葉では、見つかりませんでした。' })]),
    );
    $('more').hidden = open.length <= shown;
  };
  const openShelf = async (slot: number) => {
    at = slot;
    shown = STEP;
    $<HTMLInputElement>('word').value = '';
    kind = (await been()).length >= 3 ? 'been' : 'liked';
    $('shelf-title').textContent = `${COUNT[slot]}を選ぶ`;
    $('shelf').hidden = false;
    $('pack').hidden = true;
    await paintShelf();
    $('shelf-title').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };
  const closeShelf = (took: boolean) => {
    $('shelf').hidden = true;
    $('pack').hidden = false;
    changed(took);
    window.scrollTo({ top: 0 });
    $('slots').querySelectorAll<HTMLElement>('li')[at]?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
  };
  root.querySelectorAll<HTMLElement>('[data-fk-kind]').forEach((b) =>
    b.addEventListener('click', () => {
      kind = b.dataset.fkKind!;
      $<HTMLInputElement>('word').value = '';
      shown = STEP;
      void paintShelf();
    }),
  );
  $('word').addEventListener('input', () => {
    shown = STEP;
    void paintShelf();
  });
  $('more').addEventListener('click', () => {
    shown += STEP * 2;
    void paintShelf();
  });
  $('back').addEventListener('click', () => closeShelf(false));

  // ---- sending
  /** Phones open their own list of ways to send; elsewhere the link is copied, and the button says so. */
  const sheet = 'share' in navigator && !!navigator.share && matchMedia('(pointer: coarse)').matches;
  $('go').textContent = sheet ? '福袋をとじて送る' : '福袋をとじて、リンクをコピー';
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const from = field('from').value;
    const bag = tidy({
      from,
      to: field('to').value,
      paper,
      ...(field('until').checked && !$('until').hidden && { until: NEW_YEAR }),
      things: slots.flatMap((s) => (s ? [{ ref: s.ware.r, note: s.note }] : [])),
      dud: carried && carry ? passOn(carried, from) : own,
    });
    if (!bag || bag.things.length < SLOTS) {
      told.textContent = `あと${SLOTS - (bag?.things.length ?? 0)}つ入れると、送れます。`;
      return;
    }
    $('bag').innerHTML = bagArt(paper, SLOTS, true);
    const text = `${bag.to ? `${called(bag.to)}へ、` : ''}福袋です。3つ入っています。`;
    const url = `${location.origin}${location.pathname}${toHash(bag)}`;
    if (sheet) {
      try {
        await navigator.share({ text, url });
        told.textContent = '送りました。いらないものが何だったかは、もらった人に聞いてください。';
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          paintBag();
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      told.textContent = '福袋のリンクをコピーしました。LINEやメールに貼って送ってください。';
      told.scrollIntoView({ block: 'nearest' });
    } catch {
      const box = el('textarea', { value: `${text}\n${url}`, readOnly: true, rows: 4 });
      box.setAttribute('aria-label', '送るリンク');
      told.replaceChildren('下をコピーして送ってください。', box);
      box.focus({ preventScroll: true });
      box.select();
      told.scrollIntoView({ block: 'nearest' });
    }
  });

  // ---- a bag that came
  const openBag = async (bag: Bag) => {
    const key = mark(location.hash);
    $('pack').hidden = true;
    $('shelf').hidden = true;
    $('got').hidden = false;
    root.style.setProperty('--fk-wall', PAPERS[bag.paper]!.wall);
    $('whose').textContent = `${bag.to ? `${called(bag.to)}へ、` : ''}${bag.from ? `${called(bag.from)}から` : ''}${bag.to || bag.from ? '' : 'あなたに'}福袋です`;
    const total = bag.things.length + 1;
    let out = Math.min(total, Math.max(0, Number(read(key)) || 0));
    const take = $<HTMLButtonElement>('take');
    const shake = $('shake');
    const table = $('table');
    const place = $('out');
    const say = $('say');
    const picture = $('got-bag');
    place.replaceChildren();
    table.replaceChildren();
    picture.innerHTML = bagArt(bag.paper, total - out, out === 0, 'fk-got');
    // The bag stands there at once; what is in it comes when the shelf has been read.
    const list = await wares.catch(() => undefined);
    if (signal.aborted) return;
    const things = bag.things.map((t) => ({ ...t, ware: list?.find((w) => w.r === t.ref) }));
    const shut = () => shutAt(bag, Date.now());

    const small = (i: number): HTMLElement => {
      if (i === bag.things.length) {
        const pictureOf = el('span', { className: 'fk-dud' });
        pictureOf.innerHTML = dudArt(bag.dud.id, careOf(bag.dud.n));
        return el('li', {}, el('div', {}, pictureOf, el('strong', { textContent: DUDS[bag.dud.id]!.name })));
      }
      const { ware, ref } = things[i]!;
      return el('li', {}, el('a', { href: `/${ref}/` }, ...(ware ? [el('img', { src: ware.p, alt: '' })] : []), el('strong', { textContent: ware?.t ?? 'もう店にないもの' })));
    };
    const large = (i: number): HTMLElement => {
      if (i === bag.things.length) {
        const pictureOf = el('div', { className: 'fk-dud' });
        const care = careOf(bag.dud.n);
        pictureOf.innerHTML = dudArt(bag.dud.id, care);
        return el(
          'article', { className: 'fk-thing is-dud' }, pictureOf,
          el('div', {},
            el('p', { className: 'fk-kind', textContent: CARE[care] }),
            el('h3', { textContent: DUDS[bag.dud.id]!.name }),
            el('p', { textContent: DUDS[bag.dud.id]!.say }),
            ...(bag.dud.n ? [el('p', { className: 'fk-road', textContent: `${bag.dud.n + 1}人めの持ち主です。${roadOf(bag.dud)}` })] : []),
          ),
        );
      }
      const { ware, note, ref } = things[i]!;
      return el(
        'article', { className: 'fk-thing' }, ...(ware ? [el('img', { src: ware.p, alt: '' })] : []),
        el('div', {},
          el('p', { className: 'fk-kind', textContent: ware?.k ?? '' }),
          el('h3', { textContent: ware?.t ?? 'もう店にないもの' }),
          note ? el('p', { className: 'fk-note', textContent: `${bag.from ? called(bag.from) : '送った人'}「${note}」` }) : '',
          el('p', { textContent: ware?.s ?? '' }),
          el('a', { className: 'fk-open', href: `/${ref}/`, textContent: '開いてみる' }),
        ),
      );
    };
    const paint = (fresh: boolean) => {
      picture.innerHTML = bagArt(bag.paper, total - out, out === 0, 'fk-got');
      picture.classList.toggle('fk-some', out > 0);
      picture.classList.toggle('fk-flat', out === total);
      place.replaceChildren(...(out ? [large(out - 1)] : []));
      if (fresh) place.firstElementChild?.classList.add('fk-rise');
      table.replaceChildren(...Array.from({ length: Math.max(0, out - 1) }, (_, i) => small(i)));
      shake.hidden = out === total;
      take.hidden = shut();
      take.textContent = out === 0 ? '1つめを取り出す' : out < bag.things.length ? `${COUNT[out]}を取り出す` : out < total ? 'まだ何か入っています' : 'お返しの福袋を詰める';
      say.textContent = shut()
        ? '元日の朝になると、あきます。ふるのは、いつでも。'
        : out === 0 ? '中身は、取り出すまで分かりません。' : out < bag.things.length ? `あと${bag.things.length - out}つ。あしたの楽しみに残しても、つづきからです。` : out < total ? '袋の底に、まだ何かあります。' : 'これで、ぜんぶです。';
    };
    let words: number[] = [];
    shake.onclick = () => {
      picture.classList.remove('fk-shake');
      void picture.offsetWidth;
      picture.classList.add('fk-shake');
      words.forEach(clearTimeout);
      picture.querySelectorAll('.fk-sound').forEach((s) => s.remove());
      const left = things.slice(out).map((t) => SOUND[t.ware?.k ?? ''] ?? 'ゴソ');
      const sounds = [...left, 'スカ…'];
      words = sounds.map((s, i) => window.setTimeout(() => picture.append(el('b', { className: `fk-sound at-${i}`, textContent: s })), 90 + i * 170));
      say.textContent = left.length ? '「スカ…」は、何の音でしょう。' : 'まだ「スカ…」が残っています。';
    };
    take.onclick = () => {
      if (shut()) return;
      if (out === total) {
        history.pushState(null, '', location.pathname);
        startPacking(bag);
        window.scrollTo({ top: 0 });
        return;
      }
      out++;
      try {
        localStorage.setItem(key, String(out));
      } catch {
        /* it opens from the beginning next time */
      }
      paint(true);
    };
    paint(false);
  };

  const look = () => {
    const bag = fromHash(location.hash);
    if (bag) void openBag(bag);
    else {
      startPacking();
      if (location.hash.startsWith('#f=')) told.textContent = 'この福袋は、リンクが途中で切れているようです。もう一度送ってもらってください。';
    }
  };
  window.addEventListener('hashchange', look, { signal });
  window.addEventListener('popstate', look, { signal });
  look();
}
