/** 便せん1枚: 本文を1字ずつます目に置き、1行の字数を変えると字が動いてならび直す。 */
export interface Sheet {
  show(text: string, width: number, names: { to: string; from: string }): void;
  fold(width: number): void;
  /** column 列目の、上から count 字に黄色を引く。 */
  mark(column: number, count: number): void;
  miss(column: number): void;
  /** 窓をあけたカード。のせると、窓から column 列目の count 字だけが、はっきり読める。 */
  card(column: number, count: number): void;
  cover(on: boolean): void;
  onPick(pick: (column: number) => void, step: (by: number) => void, signal: AbortSignal): void;
}

const el = (cls: string, text = ''): HTMLElement => {
  const node = document.createElement('p');
  node.className = cls;
  node.textContent = text;
  return node;
};

export function makeSheet(root: HTMLElement): Sheet {
  const to = el('tg-to');
  const from = el('tg-from');
  const grid = document.createElement('div');
  grid.className = 'tg-grid';
  const plain = el('sr-only');
  root.replaceChildren(to, plain, grid, from);
  const film = document.createElement('div');
  film.className = 'tg-film';
  film.setAttribute('aria-hidden', 'true');
  let cells: HTMLElement[] = [];
  let width = 12;
  let cursor = -1;

  const clear = () => cells.forEach((c) => c.classList.remove('is-hit', 'is-miss', 'is-at'));
  const fold = (w: number) => {
    width = w;
    clear();
    cursor = -1;
    grid.style.setProperty('--w', String(w));
    grid.style.setProperty('--rows', String(Math.ceil(cells.length / w)));
    cells.forEach((c, i) => {
      c.style.setProperty('--x', String(i % w));
      c.style.setProperty('--y', String(Math.floor(i / w)));
    });
  };
  const inColumn = (column: number) => cells.filter((_, i) => i % width === column);

  return {
    show(text, w, names) {
      to.textContent = names.to ? `${names.to}へ` : '';
      from.textContent = names.from ? `${names.from}より` : '';
      plain.textContent = text;
      cells = [...text].map((ch) => {
        const c = document.createElement('span');
        c.textContent = ch;
        c.setAttribute('aria-hidden', 'true');
        return c;
      });
      grid.replaceChildren(...cells, film);
      fold(w);
    },
    fold,
    mark(column, count) {
      clear();
      inColumn(column).slice(0, count).forEach((c, i) => {
        c.style.setProperty('--i', String(i));
        c.classList.add('is-hit');
      });
    },
    card(column, count) {
      grid.style.setProperty('--col', String(column));
      grid.style.setProperty('--count', String(count));
      grid.style.setProperty('--up', `${to.offsetHeight}px`);
      grid.style.setProperty('--down', `${from.offsetHeight}px`);
    },
    cover(on) {
      root.classList.toggle('is-covered', on);
    },
    miss(column) {
      clear();
      inColumn(column).forEach((c) => c.classList.add('is-miss'));
    },
    onPick(pick, step, signal) {
      grid.classList.add('is-live');
      grid.tabIndex = 0;
      grid.setAttribute('role', 'group');
      grid.setAttribute('aria-label', '手紙の本文。左右の矢印キーで列をえらび、Enter で決めます。上下の矢印キーで、1行の字数を変えます。');
      grid.addEventListener('click', (e) => {
        const box = grid.getBoundingClientRect();
        const column = Math.floor(((e.clientX - box.left) / box.width) * width);
        if (column >= 0 && column < width) pick(column);
      }, { signal });
      grid.addEventListener('keydown', (e) => {
        const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
        if (side) {
          cursor = (cursor + side + width) % width;
          cells.forEach((c, i) => c.classList.toggle('is-at', i % width === cursor));
        } else if (by) step(by);
        else if (e.key === 'Enter' && cursor >= 0) pick(cursor);
        else return;
        e.preventDefault();
      }, { signal });
    },
  };
}
