/** 「買いもの」 under 「実家のしおり」: the meals of the stay on one side, the list for the shop on the other. Sums: src/lib/jikka-shiori-kaimono.ts. */
import { DAYS, dayName, type State } from '../lib/jikka-shiori';
import { AISLES, DISHES, SIZES, TIMES, asText, listOf, mealsOf, readKept, type Eaters, type Kept } from '../lib/jikka-shiori-kaimono';

const KEY = 'tool:jikka-shiori:kaimono';
const shortDay = (i: number) => `${DAYS[i]!.month}/${DAYS[i]!.date}`;

/** Returns what to call when people or days of the booklet have changed. */
export function initKaimono(box: HTMLElement, booklet: () => State, signal: AbortSignal): () => void {
  const $ = <T extends Element = HTMLElement>(name: string) => box.querySelector<T>(`[data-km-${name}]`)!;
  let kept: Kept = readKept(null);
  try {
    kept = readKept(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    /* the usual meals */
  }
  let who: Eaters = { a: 0, k: 0 };
  let counted = '';
  let drawn = '';

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(kept));
    } catch {
      /* it still works until the page is closed */
    }
  };
  const meals = () => mealsOf(booklet().from, booklet().to, kept.menu);
  const lines = () => listOf(meals(), who, kept.wish);
  const step = (name: string, words: string, n: number, least: number, most: number) =>
    `<div class="km-step"><span>${words}</span><button type="button" data-km="${name}.-1" aria-label="${words}をへらす"${n <= least ? ' disabled' : ''}>−</button><b class="num">${n}</b><button type="button" data-km="${name}.1" aria-label="${words}をふやす"${n >= most ? ' disabled' : ''}>＋</button></div>`;

  const list = () => {
    const all = lines();
    const have = new Set(kept.have);
    $('steps').innerHTML = step('a', 'おとな', who.a, 0, 30) + step('k', '子ども', who.k, 0, 30) + step('mochi', 'おもち（1人1回）', kept.wish.mochi, 1, 9) + step('mikan', 'みかん（1人1日）', kept.wish.mikan, 0, 9);
    $('sizes').innerHTML = SIZES.map((s, i) => `<button type="button" data-km="size.${i}" aria-pressed="${i === kept.wish.size}">${s.name}</button>`).join('');
    $('list').innerHTML = who.a + who.k
      ? AISLES.map((aisle, i) => {
          const here = all.filter((l) => l.aisle === i);
          return here.length
            ? `<h4>${aisle}</h4><ul>${here
                .map((l) => `<li><button type="button" data-km="have.${l.id}" aria-pressed="${have.has(l.id)}"><i aria-hidden="true"></i><span>${l.name}${l.today ? `<small>${l.days.map(shortDay).join('・')}に買う</small>` : ''}</span><b>${l.amount}</b></button></li>`)
                .join('')}</ul>`
            : '';
        }).join('')
      : '<p>おとなか子どもの人数を入れると、ここに出ます。</p>';
    $('left').textContent = `${who.a + who.k}人・${meals().filter((m) => DISHES.find((d) => d.id === m.dish)!.parts.length).length}食ぶん`;
  };
  const menu = () => {
    const { from, to } = booklet();
    drawn = `${from}-${to}`;
    const all = meals();
    $('menu').innerHTML = [...new Set(all.map((m) => m.day))]
      .map((day) => `<fieldset><legend>${dayName(day)}</legend>${all
        .filter((m) => m.day === day)
        .map((m) => `<label><span>${TIMES[m.time]}</span><select data-km-meal="${day}.${m.time}">${DISHES.map((d) => `<option value="${d.id}"${d.id === m.dish ? ' selected' : ''}>${d.name}</option>`).join('')}</select></label>`)
        .join('')}</fieldset>`)
      .join('');
  };
  const refresh = () => {
    const s = booklet();
    const now = { a: s.people.filter((p) => p.kind === 'a').length, k: s.people.filter((p) => p.kind === 'k').length };
    if (`${now.a}.${now.k}` !== counted) {
      counted = `${now.a}.${now.k}`;
      // What was counted by hand holds until other people come into the booklet.
      who = kept.who?.of === counted ? { a: kept.who.a, k: kept.who.k } : now;
    }
    if (drawn !== `${s.from}-${s.to}`) menu();
    list();
  };

  box.addEventListener('click', (event) => {
    const b = (event.target as Element).closest<HTMLElement>('[data-km], [data-km-send]');
    if (!b) return;
    if ('kmSend' in b.dataset) return void send();
    const [what, v = ''] = b.dataset.km!.split('.');
    if (what === 'a' || what === 'k') {
      who = { ...who, [what]: Math.max(0, Math.min(30, who[what] + Number(v))) };
      kept.who = { ...who, of: counted };
    } else if (what === 'mochi') kept.wish.mochi = Math.max(1, Math.min(9, kept.wish.mochi + Number(v)));
    else if (what === 'mikan') kept.wish.mikan = Math.max(0, Math.min(9, kept.wish.mikan + Number(v)));
    else if (what === 'size') kept.wish.size = Number(v);
    else if (what === 'have') {
      kept.have = kept.have.includes(v) ? kept.have.filter((id) => id !== v) : [...kept.have, v];
      b.setAttribute('aria-pressed', String(kept.have.includes(v)));
      return save();
    }
    save();
    list();
    box.querySelector<HTMLElement>(`[data-km="${b.dataset.km}"]`)?.focus({ preventScroll: true });
  }, { signal });
  box.addEventListener('change', (event) => {
    const f = event.target as HTMLSelectElement;
    if (!f.dataset.kmMeal) return;
    kept.menu[f.dataset.kmMeal] = f.value;
    save();
    list();
  }, { signal });

  const send = async () => {
    const said = $('said');
    const text = asText(lines(), new Set(kept.have), `買いもの（${who.a + who.k}人ぶん）`, shortDay, meals());
    said.textContent = '';
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        said.textContent = 'コピーしました。トークかメモに貼ってください。';
      }
    } catch (error) {
      if ((error as DOMException)?.name !== 'AbortError') said.textContent = 'うまくいきませんでした。もう一度押してください。';
    }
  };
  return refresh;
}
