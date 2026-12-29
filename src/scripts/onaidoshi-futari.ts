/** 「2人の年」 at work. The sentences are fetched when somebody asks for two ages. */
import { futariHash, futariWords, nameOf, pairsOf, readFutari, type Pair, type Two } from '../lib/onaidoshi-futari';

export function startFutari(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-of2]');
  if (!root) return;
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-of2-${name}]`)!;
  const [nameA, ageA, nameB, ageB] = ['name-a', 'age-a', 'name-b', 'age-b'].map((n) => $<HTMLInputElement>(n)) as [HTMLInputElement, HTMLInputElement, HTMLInputElement, HTMLInputElement];
  let two: Two | undefined;
  let pairs: Pair[] = [];

  function half(side: 'a' | 'b', who: Two['a'], [slug, text]: Pair['a']): void {
    const li = $(side);
    const person = root!.querySelector<HTMLTemplateElement>(`template[data-slug='${slug}']`)!;
    const { hue, short, country, born } = person.dataset as Record<'hue' | 'short' | 'country' | 'born', string>;
    li.style.setProperty('--hue', hue);
    li.querySelector('b')!.textContent = `${who.age}歳`;
    li.querySelector('i')!.textContent = who.name;
    li.querySelector('q')!.textContent = text;
    li.querySelector('small')!.textContent = `${short}、${country}・${Number(born) + who.age}年`;
    li.querySelector('span')!.replaceChildren(person.content.cloneNode(true));
    li.querySelector('a')!.href = `${root!.dataset.of2}${slug}/#age-${who.age}`;
  }
  function draw(): void {
    if (!two) return;
    const pair = pairs[two.at % pairs.length];
    $('card').hidden = !pair;
    $('none').hidden = !!pair;
    if (!pair) return;
    half('a', two.a, pair.a);
    half('b', two.b, pair.b);
    const years = Math.abs(two.a.age - two.b.age);
    $('gap').hidden = !pair.same;
    $('gap').textContent = `同じ人の、${years}年ちがいです。`;
    $('other').hidden = pairs.length < 2;
    $('told').textContent = '';
  }
  async function show(next: Two): Promise<void> {
    const picks = (await import('../data/onaidoshi.json')).default as unknown as Parameters<typeof pairsOf>[0];
    if (signal.aborted) return;
    two = next;
    pairs = pairsOf(picks, two.a.age, two.b.age);
    draw();
    toCard();
  }
  function toCard(): void {
    $('card').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  $('form').addEventListener('submit', (event) => {
    event.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    void show({ a: { name: nameOf(nameA.value, 'わたし'), age: Number(ageA.value) }, b: { name: nameOf(nameB.value, 'あなた'), age: Number(ageB.value) }, at: 0 });
  }, { signal });
  $('other').addEventListener('click', () => {
    if (two) two.at = (two.at + 1) % pairs.length;
    draw();
    toCard();
  }, { signal });
  $('send').addEventListener('click', async () => {
    if (!two) return;
    const text = `${futariWords(two)}\n${location.origin}${location.pathname}${futariHash(two)}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        $('told').textContent = '文とリンクをコピーしました。トークに貼って送れます。';
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') $('told').textContent = text;
    }
  }, { signal });

  const open = () => {
    const came = readFutari(location.hash);
    if (!came) return;
    [nameA.value, ageA.value, nameB.value, ageB.value] = [came.a.name, String(came.a.age), came.b.name, String(came.b.age)];
    void show(came);
  };
  window.addEventListener('hashchange', open, { signal });
  open();
}
