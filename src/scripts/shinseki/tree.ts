/** 家系図の絵: 畳の上の座布団と、水引のひも。 */
import type { Tree, Seat } from '../../lib/shinseki-tree';

const NS = 'http://www.w3.org/2000/svg';
/** 座布団の大きさと、席の間かく（絵の中の単位）。 */
const SIZE = 74;
const STEP_X = 94;
const STEP_Y = 102;
const FONT = 16;
/** 字が 13px より小さくならない、いちばん小さい倍率。 */
const MIN_SCALE = 13 / FONT;
const MAX_SCALE = 2.1;

const make = <K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string> = {}): SVGElementTagNameMap[K] => {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
};

/** 座布団の字を、4字くらいで折る。「の」の後ろを先に。 */
export function lines(label: string, width = 4): string[] {
  const out: string[] = [];
  let line = '';
  for (const piece of label.split(/(?<=の|、)/)) {
    if (line && line.length + piece.length > width) {
      out.push(line);
      line = '';
    }
    line += piece;
    while (line.length > width) {
      const cut = line.length === width + 1 && line.endsWith('の') ? width - 1 : width;
      out.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line) out.push(line);
  return out;
}

/** 上から見た座布団: ふくらんだ四角、ぬい目、四すみの房。 */
const H = SIZE / 2;
const SHAPE = `M${-H + 6} ${-H + 3}Q0 ${-H - 3} ${H - 6} ${-H + 3}Q${H - 3} ${-H + 3} ${H - 3} ${-H + 6}Q${H + 3} 0 ${H - 3} ${H - 6}Q${H - 3} ${H - 3} ${H - 6} ${H - 3}Q0 ${H + 3} ${-H + 6} ${H - 3}Q${-H + 3} ${H - 3} ${-H + 3} ${H - 6}Q${-H - 3} 0 ${-H + 3} ${-H + 6}Q${-H + 3} ${-H + 3} ${-H + 6} ${-H + 3}Z`;
const TASSELS = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  .map(([x, y]) => `M${x! * (H - 4)} ${y! * (H - 4)}l${x! * 6} ${y! * 2}M${x! * (H - 4)} ${y! * (H - 4)}l${x! * 5} ${y! * 5}M${x! * (H - 4)} ${y! * (H - 4)}l${x! * 2} ${y! * 6}`)
  .join('');

function cushion(): SVGGElement {
  const move = make('g', { class: 'sk-seat' });
  const body = make('g', { class: 'sk-cush' });
  body.append(
    make('path', { class: 'sk-tassel', d: TASSELS }),
    make('path', { class: 'sk-zabu', d: SHAPE }),
    make('path', { class: 'sk-stitch', d: SHAPE, transform: 'scale(0.86)' }),
    make('text', { 'text-anchor': 'middle' }),
  );
  move.append(body);
  return move;
}

export interface Drawing {
  draw(tree: Tree, stepOf: (seat: Seat) => number | null): void;
  fit(): void;
}

export function drawing(svg: SVGSVGElement): Drawing {
  const world = make('g', { class: 'sk-world' });
  const cordLayer = make('g');
  const seatLayer = make('g');
  world.append(cordLayer, seatLayer);
  svg.replaceChildren(world);
  const seats = new Map<string, SVGGElement>();
  const cords = new Map<string, SVGGElement>();
  let tree: Tree | null = null;

  const fit = () => {
    if (!tree) return;
    const { width, height } = svg.getBoundingClientRect();
    if (!width || !height) return;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const xs = tree.seats.map((s) => s.col * STEP_X);
    const ys = tree.seats.map((s) => s.row * STEP_Y);
    const pad = H + 8;
    const box = { l: Math.min(...xs) - pad, r: Math.max(...xs) + pad, t: Math.min(...ys) - pad, b: Math.max(...ys) + pad };
    const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, width / (box.r - box.l), height / (box.b - box.t)));
    const here = tree.seats.find((s) => s.key === tree!.here)!;
    /** 入りきるなら、まん中。入らなければ、いまの人が見える所。 */
    const centre = (lo: number, hi: number, room: number, at: number) =>
      hi - lo <= room ? (lo + hi) / 2 : Math.min(hi - room / 2, Math.max(lo + room / 2, at));
    const cx = centre(box.l, box.r, width / scale, here.col * STEP_X);
    const cy = centre(box.t, box.b, height / scale, here.row * STEP_Y);
    world.style.transform = `translate(${width / 2 - cx * scale}px, ${height / 2 - cy * scale}px) scale(${scale})`;
  };

  const draw = (next: Tree, stepOf: (seat: Seat) => number | null) => {
    const before = tree?.seats.find((s) => s.key === tree!.here);
    tree = next;
    const keep = new Set<string>();
    for (const seat of next.seats) {
      keep.add(seat.key);
      let node = seats.get(seat.key);
      const x = seat.col * STEP_X;
      const y = seat.row * STEP_Y;
      if (!node) {
        node = cushion();
        seats.set(seat.key, node);
        seatLayer.append(node);
        // 前の人の席から、すべって出てくる。
        const body = node.firstElementChild as SVGGElement;
        body.style.setProperty('--from-x', `${before ? (before.col * STEP_X - x) * 0.6 : 0}px`);
        body.style.setProperty('--from-y', `${before ? (before.row * STEP_Y - y) * 0.6 : -30}px`);
      }
      node.style.transform = `translate(${x}px, ${y}px)`;
      node.dataset.kind = seat.kind;
      node.dataset.who = seat.sex ?? 'x';
      node.toggleAttribute('data-here', seat.key === next.here);
      const step = stepOf(seat);
      if (step === null || seat.key === next.here) {
        node.removeAttribute('tabindex');
        node.removeAttribute('role');
        node.removeAttribute('data-step');
        node.removeAttribute('aria-label');
      } else {
        node.setAttribute('tabindex', '0');
        node.setAttribute('role', 'button');
        node.setAttribute('aria-label', `${seat.label}にもどる`);
        node.dataset.step = String(step);
      }
      const parts = lines(seat.label, seat.label.length > 12 ? 5 : 4);
      const text = node.querySelector('text')!;
      // 長い字は、はみ出さないように少しつめる。
      text.replaceChildren(
        ...parts.map((part, i) => {
          const span = make('tspan', { x: '0', y: String((i - (parts.length - 1) / 2) * (FONT + 1) + FONT * 0.36) });
          span.textContent = part;
          if (part.length > 4) {
            span.setAttribute('textLength', String(SIZE - 8));
            span.setAttribute('lengthAdjust', 'spacingAndGlyphs');
          }
          return span;
        }),
      );
    }
    for (const [key, node] of seats) {
      if (keep.has(key)) continue;
      node.remove();
      seats.delete(key);
    }

    const tied = new Set<string>();
    for (const cord of next.cords) {
      tied.add(cord.key);
      let node = cords.get(cord.key);
      if (!node) {
        node = make('g', { class: `sk-cord sk-${cord.kind}` });
        const names = cord.kind === 'blood' ? ['sk-red', 'sk-core'] : ['sk-red sk-one', 'sk-edge sk-two', 'sk-white sk-two'];
        node.append(...names.map((name) => make('path', { class: name, pathLength: '1' })));
        cords.set(cord.key, node);
        cordLayer.append(node);
      }
      const d = `M${cord.points.map(([c, r]) => `${c * STEP_X} ${r * STEP_Y}`).join('L')}`;
      for (const path of node.children) path.setAttribute('d', d);
    }
    for (const [key, node] of cords) {
      if (tied.has(key)) continue;
      node.remove();
      cords.delete(key);
    }
    fit();
  };

  return { draw, fit };
}
