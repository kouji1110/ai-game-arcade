/** 「集合写真の並び方」を、天井から見た図。人・スマホ・歩く道は、写真と同じ数で置く（スマホまでが遠いときだけ、道を折って短くする）。 */
import { labelOf, walkPath, type Shot, type State } from '../lib/shugo-shashin';
import { LOOK } from './shashin-draw';

const NS = 'http://www.w3.org/2000/svg';
const INK = '#14181a';
function node(tag: string, at: Record<string, string | number>, text = ''): SVGElement {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(at)) n.setAttribute(k, String(v));
  if (text) n.textContent = text;
  return n;
}
/** スマホから前の列までを、この長さ（cm）より遠くは描かない。 */
const FAR = 200;

export function plan(box: HTMLElement, state: State, shot: Shot) {
  const cut = Math.max(0, shot.front - FAR);
  const half = Math.max(...shot.spots.map((s) => Math.abs(s.x) + s.sw / 2)) + 48;
  const w = Math.max(340, half * 2);
  // 図の1が何px かに合わせて、字はいつも13px から15px
  const wide = Math.max(280, box.clientWidth || 340);
  const f = ((wide > 480 ? 15 : 13) * w) / wide;
  const deep = Math.max(...shot.spots.map((s) => s.z)) - cut;
  const top = 18 + f * 2.2;
  const base = deep + top + 14;
  const svg = node('svg', { viewBox: `${-w / 2} 0 ${w} ${base + 34}`, role: 'img', 'aria-label': `上から見た図。スマホからいちばん前の列まで${(shot.front / 100).toFixed(1)}m` });
  const Y = (z: number) => base - Math.max(20, z - cut);

  const path = walkPath(shot);
  if (path.length) {
    const pts = path.map((p, i) => (i ? `${p.x},${Y(p.z)}` : `${p.x},${base - 26}`)).join(' ');
    svg.append(node('polyline', { points: pts, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '1 9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  }

  // スマホから前の列まで
  const row = Y(shot.front) + 18 + f * 1.1;
  const mid = (row + base - 16) / 2;
  svg.append(
    node('path', { d: cut ? `M0 ${row}V${mid - 8}l7 5l-14 6l7 5V${base - 18}` : `M0 ${row}V${base - 18}`, fill: 'none', stroke: INK, 'stroke-width': 3 }),
    node('path', { d: `M-7 ${row + 9}L0 ${row}L7 ${row + 9}`, fill: 'none', stroke: INK, 'stroke-width': 3 }),
    node('text', { x: -12, y: mid + f * 0.6, 'text-anchor': 'end', 'font-size': f * 1.7, 'font-weight': 800, fill: INK }, `${(shot.front / 100).toFixed(1)}m`),
    node('rect', { x: -15, y: base - 14, width: 30, height: 10, rx: 3, fill: INK }),
    node('text', { x: 0, y: base + 8 + f, 'text-anchor': 'middle', 'font-size': f, 'font-weight': 800, fill: INK }, `スマホ（高さ${shot.height}cm）`),
  );

  for (const s of [...shot.spots].sort((a, b) => b.z - a.z)) {
    const l = LOOK[state.people.find((p) => p.id === s.id)!.look]!;
    const y = Y(s.z);
    const name = [...labelOf(state.people, s.id)];
    const g = node('g', { transform: `translate(${s.x} ${y})` });
    if (s.pose === 'chair') g.append(node('rect', { x: -s.sw / 2 + 3, y: -17, width: s.sw - 6, height: 30, rx: 4, fill: '#8a5a33' }));
    g.append(
      node('ellipse', { cx: 0, cy: 0, rx: s.sw / 2, ry: s.pose === 'held' ? 6 : 11, fill: l.cloth }),
      node('circle', { cx: 0, cy: 1, r: s.r * 0.95, fill: l.hair }),
      node('circle', { cx: 0, cy: s.r * 0.95, r: 2.4, fill: l.skin }),
    );
    svg.append(g);
    if (s.pose === 'held') continue;
    // 長い名前は2段
    const per = Math.max(3, Math.floor(((s.sw + 3) / f) * 1.02));
    const lines = name.length <= per ? [name.join('')] : [name.slice(0, Math.ceil(name.length / 2)).join(''), name.slice(Math.ceil(name.length / 2)).join('')];
    lines.forEach((t, i) =>
      // 立つ列の名前は頭の後ろ。前に書くと、いすの人に重なる
      svg.append(node('text', { x: s.x, y: s.pose === 'stand' ? y - 16 - f * (lines.length - 1 - i) * 1.05 : y + 13 + f * (0.9 + i * 1.05), 'text-anchor': 'middle', 'font-size': f, 'font-weight': 800, fill: INK, stroke: 'var(--sg-floor)', 'stroke-width': f * 0.28, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, t)),
    );
  }
  box.replaceChildren(svg);
}
