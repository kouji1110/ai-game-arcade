/*
 * お絵描きの道具: 線の太さ、消しゴム、反対がわへうつす。
 * 「らくがきが、歩きだす」と「らくがきの、1万年後」で同じもの（tests/drawing-tools.test.ts が確かめる）。
 * 線は { pts, c, w }。w は太さ（1 がふつう。書いていなければ 1）。
 */
import { PAPER, isClosed, lengthOf, resample } from './rig.js';

export const WIDTHS = [
  { w: 0.5, name: 'ほそい' },
  { w: 1, name: 'ふつう' },
  { w: 1.7, name: 'ふとい' },
  { w: 2.6, name: 'ごんぶと' },
];
export const RUBBER = 13; // 消しゴムの半径

/** 点 p のまわりを消す。線は、そこで切れる。まるは、切れると、ただの線になる。何も消えなければ、同じ配列を返す。 */
export function erase(strokes, p, most, r = RUBBER) {
  let hit = false;
  const out = strokes.flatMap((s) => {
    const reach = r + 4 * (s.w ?? 1);
    const far = (q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > reach;
    const ring = isClosed(s.pts);
    const pts = resample(ring ? [...s.pts, s.pts[0]] : s.pts, 4);
    if (pts.every(far)) return [s];
    hit = true;
    const parts = [[]];
    for (const q of pts) {
      if (far(q)) parts[parts.length - 1].push(q.map(Math.round));
      else if (parts[parts.length - 1].length) parts.push([]);
    }
    // まるの、はじめと終わりはつながっている
    if (ring && parts.length > 1 && far(pts[0])) parts[0] = [...parts.pop(), ...parts[0].slice(1)];
    // 消えた所がせまいと、まだ「まる」に見えるので、ちゃんと開くまで両はしをけずる
    if (ring && parts.length === 1) while (parts[0].length > 4 && isClosed(parts[0])) parts[0] = parts[0].slice(1, -1);
    return parts.filter((q) => q.length > 1 && lengthOf(q) >= 24).map((q) => ({ ...s, pts: q }));
  });
  if (!hit) return strokes;
  while (out.length > most) out.splice(out.reduce((k, s, i) => (lengthOf(s.pts) < lengthOf(out[k].pts) ? i : k), 0), 1);
  return out;
}

/** さいごの線を、体のまん中で折り返した線。まん中の線なら null。 */
export function mirror(strokes) {
  const last = strokes[strokes.length - 1];
  if (!last) return null;
  const span = (list) => {
    const xs = list.flatMap((s) => s.pts.map((p) => p[0]));
    return (Math.min(...xs) + Math.max(...xs)) / 2;
  };
  const rings = strokes.filter((s) => s !== last && isClosed(s.pts)).sort((a, b) => lengthOf(b.pts) - lengthOf(a.pts));
  const axis = rings.length ? span([rings[0]]) : strokes.length > 1 ? span(strokes.slice(0, -1)) : PAPER.w / 2;
  if (Math.abs(span([last]) - axis) < 6) return null;
  return { ...last, pts: last.pts.map(([x, y]) => [Math.max(6, Math.min(PAPER.w - 6, Math.round(2 * axis - x))), y]) };
}

/** 太さと消しゴムのボタンをならべる。返すのは、いまえらんでいる道具。 */
export function toolRow(box, onChange) {
  const now = { w: 1, rubber: false };
  const mark = () => [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i < WIDTHS.length ? !now.rubber && now.w === WIDTHS[i].w : now.rubber)));
  const button = (html, name, press) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = html;
    b.setAttribute('aria-label', name);
    b.onclick = () => {
      press();
      mark();
      onChange(now);
    };
    box.append(b);
  };
  for (const { w, name } of WIDTHS) button(`<svg viewBox="0 0 48 32" aria-hidden="true"><path d="M8 20q8-12 16-4t16-4" stroke-width="${(w * 6.4).toFixed(1)}"/></svg>`, `線の太さ: ${name}`, () => Object.assign(now, { w, rubber: false }));
  button('けす', '消しゴム', () => (now.rubber = !now.rubber));
  mark();
  now.stop = () => {
    now.rubber = false;
    mark();
  };
  return now;
}
