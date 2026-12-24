/**
 * 上から見た部屋の絵（SVG の文字列）。ページでも、ビルドのときも、画像の保存でも使う。
 * 部屋の色は `var(--ft-…)` で、変数のないところ（保存する画像）では明るい色になる。
 * 布団の柄と寝ている人の色は、絵の色。
 */
import {
  GRID,
  doorSpan,
  furnitureRect,
  headSign,
  type HeadMode,
  type Kind,
  type Layout,
  type Person,
  type Room,
  type Slot,
  type State,
  type Walk,
} from '../lib/futon';

const c = (name: string, fallback: string) => `var(--ft-${name},${fallback})`;
const fill = (name: string, fallback: string) => `style="fill:${c(name, fallback)}"`;
const n = (v: number) => Math.round(v * 10) / 10;
const rect = (x: number, y: number, w: number, h: number, rx: number, attrs: string) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" ${attrs}/>`;

const QUILTS = [
  { base: '#3f6fa8', ink: '#dbe7f5', pattern: 'stripes' },
  { base: '#d0624a', ink: '#fbe3da', pattern: 'dots' },
  { base: '#5b8a5a', ink: '#e3efd9', pattern: 'checks' },
  { base: '#e2a33c', ink: '#fff3d6', pattern: 'waves' },
  { base: '#7d68ad', ink: '#ece4fa', pattern: 'dots' },
  { base: '#2f8c99', ink: '#d5f0f2', pattern: 'checks' },
  { base: '#b85578', ink: '#f9dfe8', pattern: 'stripes' },
  { base: '#56657a', ink: '#e1e6ee', pattern: 'waves' },
] as const;
const HAIR = ['#2b211d', '#4a2f22', '#1d1d24', '#6b4a32', '#8d8a86', '#3a2a2a'];
const SKIN = ['#f4cfae', '#eec29c', '#f7d9bd', '#e3b18a'];

export type Pose = 'back' | 'arm' | 'foot' | 'side' | 'kick' | 'banzai';
const POSES: Pose[] = ['back', 'side', 'foot', 'arm', 'kick', 'back', 'arm', 'side'];
const HAIRS = ['short', 'long', 'bob', 'spiky', 'bun', 'part', 'thin', 'curly'] as const;
const KID_HAIRS = ['bob', 'spiky', 'short', 'long', 'curly'] as const;

export function lookOf(person: Person, index: number) {
  const baby = person.kind === 'b';
  return {
    quilt: QUILTS[index % QUILTS.length]!,
    hair: baby ? ('thin' as const) : person.kind === 'k' ? KID_HAIRS[index % KID_HAIRS.length]! : HAIRS[(index * 3) % HAIRS.length]!,
    // Grey hair is for grown-ups only.
    hairColor: person.kind === 'a' ? HAIR[(index * 5 + 1) % HAIR.length]! : HAIR[index % 4]!,
    skin: SKIN[index % SKIN.length]!,
    pose: baby ? ('banzai' as const) : POSES[(index * 3 + 1) % POSES.length]!,
    flip: index % 2 === 0 ? 1 : -1,
  };
}

function pattern(kind: (typeof QUILTS)[number]['pattern'], ink: string, x: number, y: number, w: number, h: number): string {
  let out = '';
  if (kind === 'stripes') {
    for (let v = y + 14; v < y + h - 8; v += 24) out += rect(x, v, w, 7, 0, `fill="${ink}" opacity=".55"`);
  } else if (kind === 'dots') {
    let row = 0;
    for (let v = y + 14; v < y + h - 8; v += 22, row++) {
      for (let u = x + (row % 2 ? 22 : 11); u < x + w - 7; u += 22) out += `<circle cx="${n(u)}" cy="${n(v)}" r="4.5" fill="${ink}" opacity=".75"/>`;
    }
  } else if (kind === 'checks') {
    const size = w / 4;
    for (let row = 0; row * size < h - size; row++) {
      for (let col = row % 2; col < 4; col += 2) out += rect(x + col * size, y + row * size, size, size, 0, `fill="${ink}" opacity=".3"`);
    }
  } else {
    for (let v = y + 18; v < y + h - 10; v += 26) {
      let d = `M${n(x + 6)} ${n(v)}`;
      const step = (w - 12) / 4;
      for (let i = 0; i < 4; i++) d += `q${n(step / 2)} ${i % 2 ? 10 : -10} ${n(step)} 0`;
      out += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round" opacity=".65"/>`;
    }
  }
  return out;
}

function headArt(look: ReturnType<typeof lookOf>, r: number, pose: Pose, open: boolean): string {
  const { hair, hairColor: h, skin } = look;
  const behind: Record<(typeof HAIRS)[number], string> = {
    short: `<circle cy="${n(-r * 0.2)}" r="${n(r * 1.08)}" fill="${h}"/>`,
    long: `<path d="M${n(-r * 1.15)} 0C${n(-r * 1.3)} ${n(-r * 1.7)} ${n(r * 1.3)} ${n(-r * 1.7)} ${n(r * 1.15)} 0C${n(r * 2)} ${n(r * 0.6)} ${n(r * 1.4)} ${n(r * 1.7)} ${n(r * 0.7)} ${r}C0 ${n(r * 1.3)} ${n(-r * 1.9)} ${n(r * 1.8)} ${n(-r * 1.15)} 0Z" fill="${h}"/>`,
    bob: `<path d="M${n(-r * 1.3)} ${n(r * 0.7)}C${n(-r * 1.5)} ${n(-r * 1.8)} ${n(r * 1.5)} ${n(-r * 1.8)} ${n(r * 1.3)} ${n(r * 0.7)}Z" fill="${h}"/>`,
    spiky: `<path d="M${-r} 0L${n(-r * 1.4)} ${n(-r * 0.7)}L${n(-r * 0.7)} ${n(-r * 0.8)}L${n(-r * 0.7)} ${n(-r * 1.6)}L0 ${n(-r * 1.1)}L${n(r * 0.5)} ${n(-r * 1.7)}L${n(r * 0.75)} ${n(-r * 0.85)}L${n(r * 1.45)} ${n(-r * 0.8)}L${r} 0Z" fill="${h}"/>`,
    bun: `<circle cy="${n(-r * 1.25)}" r="${n(r * 0.5)}" fill="${h}"/><circle cy="${n(-r * 0.2)}" r="${n(r * 1.08)}" fill="${h}"/>`,
    part: `<circle cy="${n(-r * 0.25)}" r="${n(r * 1.12)}" fill="${h}"/>`,
    thin: '',
    curly: [-1, -0.5, 0, 0.5, 1].map((a) => `<circle cx="${n(a * r)}" cy="${n(-r * 0.75 + a * a * r * 0.55)}" r="${n(r * 0.48)}" fill="${h}"/>`).join(''),
  };
  const fringe: Partial<Record<(typeof HAIRS)[number], string>> = {
    short: `<path d="M${-r} ${n(-r * 0.2)}C${n(-r * 0.7)} ${n(-r * 1.2)} ${n(r * 0.7)} ${n(-r * 1.2)} ${r} ${n(-r * 0.2)}C${n(r * 0.3)} ${n(-r * 0.65)} ${n(-r * 0.3)} ${n(-r * 0.45)} ${-r} ${n(-r * 0.2)}Z" fill="${h}"/>`,
    bob: `<path d="M${-r} ${n(-r * 0.25)}C${n(-r * 0.8)} ${n(-r * 1.3)} ${n(r * 0.8)} ${n(-r * 1.3)} ${r} ${n(-r * 0.25)}L${n(-r)} ${n(-r * 0.4)}Z" fill="${h}"/>`,
    part: `<path d="M0 ${-r}C${n(-r * 0.3)} ${n(-r * 0.4)} ${n(-r * 0.7)} ${n(-r * 0.2)} ${-r} 0C${n(-r * 1.1)} ${n(-r)} ${n(-r * 0.4)} ${n(-r * 1.2)} 0 ${-r}C${n(r * 0.4)} ${n(-r * 1.2)} ${n(r * 1.1)} ${-r} ${r} 0C${n(r * 0.7)} ${n(-r * 0.2)} ${n(r * 0.3)} ${n(-r * 0.4)} 0 ${-r}Z" fill="${h}"/>`,
    thin: `<path d="M-2 ${n(-r)}q-2 -7 5 -8" fill="none" stroke="${h}" stroke-width="2.4" stroke-linecap="round"/>`,
    long: `<path d="M${-r} ${n(-r * 0.15)}C${n(-r * 0.6)} ${n(-r * 1.1)} ${n(r * 0.9)} ${n(-r * 1.2)} ${r} ${n(-r * 0.3)}C${n(r * 0.2)} ${n(-r * 0.7)} ${n(-r * 0.4)} ${n(-r * 0.3)} ${-r} ${n(-r * 0.15)}Z" fill="${h}"/>`,
  };
  const eye = (x: number) =>
    `<path d="M${n(x - r * 0.18)} ${n(r * 0.05)}q${n(r * 0.18)} ${n(r * 0.18)} ${n(r * 0.36)} 0" fill="none" stroke="#3a2a22" stroke-width="2" stroke-linecap="round"/>`;
  const mouth = open
    ? `<ellipse cy="${n(r * 0.52)}" rx="${n(r * 0.13)}" ry="${n(r * 0.18)}" fill="#8a3f3a"/>`
    : `<path d="M${n(-r * 0.16)} ${n(r * 0.48)}q${n(r * 0.16)} ${n(r * 0.1)} ${n(r * 0.32)} 0" fill="none" stroke="#8a3f3a" stroke-width="1.8" stroke-linecap="round"/>`;
  const face =
    pose === 'side'
      ? `<g transform="translate(${n(r * 0.28)} 0)">${eye(-r * 0.3)}${eye(r * 0.3)}${mouth}</g><circle cx="${n(-r * 0.62)}" cy="${n(r * 0.2)}" r="${n(r * 0.22)}" fill="${skin}" stroke="#c98f6d" stroke-width="1.5"/>`
      : `${eye(-r * 0.4)}${eye(r * 0.4)}${mouth}<circle cx="${n(-r * 0.6)}" cy="${n(r * 0.34)}" r="${n(r * 0.17)}" fill="#ef8f7c" opacity=".45"/><circle cx="${n(r * 0.6)}" cy="${n(r * 0.34)}" r="${n(r * 0.17)}" fill="#ef8f7c" opacity=".45"/>`;
  return `${behind[hair]}<circle r="${r}" fill="${skin}"/>${face}${fringe[hair] ?? ''}`;
}

/** 頭を上にした w×l の布団と、そこで寝ている人。 */
function sleeper(kind: Kind, w: number, l: number, look: ReturnType<typeof lookOf>, index: number): string {
  const r = kind === 'a' ? 17 : kind === 'k' ? 16 : 12;
  const { quilt, pose, flip, skin } = look;
  const mid = w / 2;
  const headY = kind === 'b' ? 27 : 36;
  const lean = pose === 'side' ? flip * w * 0.08 : pose === 'kick' ? -flip * 3 : 0;
  const top = headY + r * 0.95;
  const qx = kind === 'b' ? 10 : 6;
  const qw = w - qx * 2;
  const short = pose === 'foot' ? 26 : 8;
  const qh = l - top - short;
  const turn = pose === 'kick' ? flip * 9 : pose === 'side' ? -flip * 3 : 0;
  let out = rect(1.5, 1.5, w - 3, l - 3, 10, `${fill('shiki', '#fbf8f0')} stroke="#8a8474" stroke-width="1.5"`);
  out += rect(mid - w * 0.3, headY - r - 8, w * 0.6, r * 2 + 4, 9, 'fill="#ffffff" stroke="#c9c2b0" stroke-width="1.5"');
  if (pose === 'foot') {
    out += `<ellipse cx="${n(mid + flip * w * 0.16)}" cy="${n(l - short + 7)}" rx="7" ry="13" fill="${skin}" transform="rotate(${flip * 18} ${n(mid + flip * w * 0.16)} ${n(l - short + 7)})"/>`;
  }
  const arm = (side: number, x: number, y: number) => {
    const sx = mid + side * qw * 0.22;
    return `<path d="M${n(sx)} ${n(top + 14)}Q${n((sx + x) / 2)} ${n(y + 14)} ${n(x)} ${n(y)}" fill="none" stroke="${quilt.base}" stroke-width="${kind === 'b' ? 9 : 14}" stroke-linecap="round"/><circle cx="${n(x)}" cy="${n(y)}" r="${kind === 'b' ? 5.5 : 7.5}" fill="${skin}"/>`;
  };
  out += `<g transform="rotate(${turn} ${n(mid)} ${n(top + qh / 2)})">`;
  out += rect(qx, top, qw, qh, 13, `fill="${quilt.base}"`);
  out += pattern(quilt.pattern, quilt.ink, qx + 3, top + 14, qw - 6, qh - 18);
  // 体のふくらみ
  const bend = pose === 'side' ? flip * w * 0.24 : 0;
  out += `<path d="M${n(mid + lean)} ${n(top + 24)}Q${n(mid + bend)} ${n(top + qh * 0.55)} ${n(mid - bend * 0.3)} ${n(top + qh - 16)}" fill="none" stroke="#ffffff" stroke-width="${n(w * 0.24)}" stroke-linecap="round" opacity=".13"/>`;
  out += rect(qx, top, qw, 14, 7, 'fill="#ffffff" opacity=".92"');
  out += '</g>';
  if (pose === 'arm') out += arm(flip, mid + flip * (w / 2 - 6), top + 40);
  if (pose === 'banzai') out += arm(-1, mid - r - 11, headY - 4) + arm(1, mid + r + 11, headY - 4);
  const tilt = pose === 'side' ? flip * 14 : ((index * 37) % 13) - 6;
  out += `<g transform="translate(${n(mid + lean)} ${headY}) rotate(${tilt}) scale(${pose === 'side' ? flip : 1} 1)">${headArt(look, r, pose, index % 5 === 2)}</g>`;
  return out;
}

/** 布団の場所と頭の向きに合わせる。中身は「頭が上」で描く。 */
function place(slot: Slot, sign: -1 | 1): { at: string; w: number; l: number } {
  const { x, y, w, h } = slot;
  if (slot.axis === 'y') {
    return sign === -1 ? { at: `translate(${n(x)} ${n(y)})`, w, l: h } : { at: `translate(${n(x + w)} ${n(y + h)}) rotate(180)`, w, l: h };
  }
  return sign === -1 ? { at: `translate(${n(x)} ${n(y + h)}) rotate(-90)`, w: h, l: w } : { at: `translate(${n(x + w)} ${n(y)}) rotate(90)`, w: h, l: w };
}

/** 畳。[列, 行, 幅, 高さ]（短い辺が1） */
const MATS: Record<number, [number, number, number, number][]> = {
  4.5: [[0, 0, 2, 1], [2, 0, 1, 2], [1, 2, 2, 1], [0, 1, 1, 2], [1, 1, 1, 1]],
  6: [[0, 0, 1, 2], [1, 0, 2, 1], [1, 1, 2, 1], [0, 2, 2, 1], [0, 3, 2, 1], [2, 2, 1, 2]],
  8: [[0, 0, 1, 2], [1, 0, 2, 1], [3, 0, 1, 2], [1, 1, 2, 1], [0, 2, 1, 2], [1, 2, 1, 2], [2, 2, 2, 1], [2, 3, 2, 1]],
  10: [[0, 0, 2, 1], [2, 0, 2, 1], [0, 1, 1, 2], [1, 1, 2, 1], [3, 1, 1, 2], [1, 2, 2, 1], [0, 3, 1, 2], [1, 3, 1, 2], [2, 3, 2, 1], [2, 4, 2, 1]],
};

function tatami(room: Room, jo: State['jo']): string {
  const { w, h } = room;
  let mats: [number, number, number, number][];
  if (jo) {
    const [cols, rows] = GRID[jo];
    mats = MATS[jo]!.map(([x, y, mw, mh]) => [(x * w) / cols, (y * h) / rows, (mw * w) / cols, (mh * h) / rows]);
  } else {
    mats = [];
    for (let row = 0; row * 88 < h; row++) {
      for (let x = row % 2 ? -88 : 0; x < w; x += 176) {
        const from = Math.max(0, x);
        mats.push([from, row * 88, Math.min(w, x + 176) - from, Math.min(88, h - row * 88)]);
      }
    }
  }
  return (
    rect(0, 0, w, h, 0, fill('mat', '#dcd9ac')) +
    mats
      .map(([x, y, mw, mh]) => {
        const wide = mw >= mh;
        const edge = fill('heri', '#7c8653');
        return (
          rect(x, y, mw, mh, 0, `fill="none" style="stroke:${c('seam', '#b9b57f')}" stroke-width="1.5"`) +
          (wide
            ? rect(x, y, mw, 3.5, 0, edge) + rect(x, y + mh - 3.5, mw, 3.5, 0, edge)
            : rect(x, y, 3.5, mh, 0, edge) + rect(x + mw - 3.5, y, 3.5, mh, 0, edge))
        );
      })
      .join('')
  );
}

export const PAD = 24;

function walls(room: Room): string {
  const { w, h } = room;
  const t = 11;
  const d = doorSpan(room);
  const wall = fill('wall', '#2f2d29');
  const flat = d.side === 'top' || d.side === 'bottom';
  let out = '';
  for (const side of ['top', 'bottom'] as const) {
    const y = side === 'top' ? -t : h;
    if (d.side === side) out += rect(-t, y, d.a + t, t, 0, wall) + rect(d.b, y, w - d.b + t, t, 0, wall);
    else out += rect(-t, y, w + t * 2, t, 0, wall);
  }
  for (const side of ['left', 'right'] as const) {
    const x = side === 'left' ? -t : w;
    if (d.side === side) out += rect(x, 0, t, d.a, 0, wall) + rect(x, d.b, t, h - d.b, 0, wall);
    else out += rect(x, 0, t, h, 0, wall);
  }
  // 開いたふすま（半分だけ戸が残っている）と名前
  const half = (d.b - d.a) * 0.3;
  const out0 = d.side === 'top' || d.side === 'left' ? -t + 2 : (flat ? h : w) + 3;
  const paper = 'fill="#f4efe0" stroke="#4a3f30" stroke-width="1.5"';
  out += flat ? rect(d.a, out0, half, 6, 1, paper) : rect(out0, d.a, 6, half, 1, paper);
  const mid = (d.a + d.b) / 2 + half / 2;
  // 左右の壁では、たて書きにする。
  const label = (x: number, y: number, t: string) =>
    `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" font-size="17" font-weight="800" ${fill('ink', '#0f1014')}>${t}</text>`;
  if (flat) out += label(mid, d.side === 'top' ? -7 : h + 18, '入口');
  else {
    const x = d.side === 'left' ? -13 : w + 14;
    out += label(x, mid - 4, '入') + label(x, mid + 14, '口');
  }
  return out;
}

export interface Scene {
  room: Room;
  jo: State['jo'];
  layout: Layout | undefined;
  people: Person[];
  head: HeadMode;
  selected?: number;
  walk?: Walk | null;
  /** 道の点を動かす */
  moving?: boolean;
  /** 豆電球の明かり（ページの絵だけ。保存する画像には入れない） */
  glow?: boolean;
}

export function viewBox(room: Room): string {
  return `${-PAD} ${-PAD} ${room.w + PAD * 2} ${room.h + PAD * 2}`;
}

export function drawRoom(scene: Scene): string {
  const { room, layout, people } = scene;
  const font = Math.round(Math.min(27, Math.max(19, Math.max(room.w, room.h) * 0.058)));
  let out = tatami(room, scene.jo);
  if (scene.glow) {
    for (const k of [0.5, 0.37, 0.23]) out += `<ellipse cx="${n(room.w / 2)}" cy="${n(room.h / 2)}" rx="${n(room.w * k)}" ry="${n(room.h * k)}" fill="#ffd27a" opacity=".1"/>`;
  }
  for (const f of room.furniture) {
    const r = furnitureRect(room, f);
    out += rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 5, `${fill('wood', '#8a5f3c')} stroke="#3d2a1a" stroke-width="2"`);
    out +=
      r.w >= r.h
        ? `<path d="M${n(r.x + r.w / 3)} ${n(r.y + 5)}v${n(r.h - 10)}M${n(r.x + (r.w * 2) / 3)} ${n(r.y + 5)}v${n(r.h - 10)}" stroke="#3d2a1a" stroke-width="2"/>`
        : `<path d="M${n(r.x + 5)} ${n(r.y + r.h / 3)}h${n(r.w - 10)}M${n(r.x + 5)} ${n(r.y + (r.h * 2) / 3)}h${n(r.w - 10)}" stroke="#3d2a1a" stroke-width="2"/>`;
    if (Math.min(r.w, r.h) >= 24) {
      out += `<text x="${n(r.x + r.w / 2)}" y="${n(r.y + r.h / 2 + 6)}" text-anchor="middle" font-size="17" font-weight="800" fill="#fff" stroke="#3d2a1a" stroke-width="4" paint-order="stroke">家具</text>`;
    }
  }
  out += walls(room);
  if (!layout) return out;

  let labels = '';
  layout.slots.forEach((slot, i) => {
    const person = people[i]!;
    const spot = place(slot, headSign(slot, scene.head));
    const look = lookOf(person, i);
    const chosen = scene.selected === i;
    out += `<g class="ft-person" data-person="${i}"><g transform="${spot.at}">${sleeper(slot.kind, spot.w, spot.l, look, i)}</g>`;
    if (chosen) out += rect(slot.x + 3, slot.y + 3, slot.w - 6, slot.h - 6, 11, `fill="none" style="stroke:${c('pick', '#ffe500')}" stroke-width="7"`);
    out += '</g>';
    // 名前と、またぐ人数の丸
    const count = slot.kind === 'b' ? null : layout.cross[i]!;
    const text = person.name;
    const size = [...text].length * font * 0.95 + 14;
    const badge = count === null ? 0 : font * 1.35;
    // 横向きの布団では、顔（まくら側の60cm）にかからない幅にする。
    const room1 = slot.axis === 'x' ? slot.w - 62 : slot.w - 6;
    const wide = Math.min(size + badge, Math.max(room1, 64));
    const squeeze = wide < size + badge;
    const fs = squeeze ? Math.floor(font * (wide / (size + badge))) : font;
    const bw = squeeze ? badge * (fs / font) : badge;
    const cx = slot.x + slot.w / 2;
    const cy = slot.axis === 'y' ? slot.y + slot.h * (headSign(slot, scene.head) === -1 ? 0.68 : 0.32) : slot.y + slot.h / 2;
    const foot = headSign(slot, scene.head) === -1;
    const lx = slot.axis === 'y' ? cx - wide / 2 : foot ? slot.x + slot.w - 3 - wide : slot.x + 3;
    const height = fs * 1.5;
    labels += `<g class="ft-person" data-person="${i}">${rect(lx, cy - height / 2, wide, height, height / 2, 'fill="#0f1014"')}`;
    if (count !== null) {
      labels += `<circle cx="${n(lx + height / 2)}" cy="${n(cy)}" r="${n(height / 2 - 2)}" fill="${count ? '#ffe500' : '#ffffff'}"/><text x="${n(lx + height / 2)}" y="${n(cy + fs * 0.36)}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#0f1014">${count > 11 ? '！' : count}</text>`;
    }
    labels += `<text x="${n(lx + bw + (wide - bw) / 2 - (count === null ? 0 : 3))}" y="${n(cy + fs * 0.36)}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#fff">${text}</text></g>`;
  });
  // 道の点は名前の下に、番号と歩く人は名前の上に描く。
  const walk = scene.walk;
  if (walk && walk.points.length > 1) {
    const d = walk.points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');
    out += `<g class="ft-walk" pointer-events="none"><path d="${d}" fill="none" stroke="#0f1014" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 19"/><path d="${d}" fill="none" stroke="#ffe500" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 19"/></g>${labels}<g class="ft-walk" pointer-events="none">`;
    walk.at.forEach(([x, y], i) => {
      out += `<circle cx="${n(x)}" cy="${n(y)}" r="15" fill="#ffe500" stroke="#0f1014" stroke-width="3"/><text x="${n(x)}" y="${n(y + 7)}" text-anchor="middle" font-size="20" font-weight="800" fill="#0f1014">${i + 1}</text>`;
    });
    if (scene.moving) {
      let length = 0;
      for (let i = 1; i < walk.points.length; i++) length += Math.hypot(walk.points[i]![0] - walk.points[i - 1]![0], walk.points[i]![1] - walk.points[i - 1]![1]);
      out += `<g><circle r="14" fill="#0f1014" stroke="#ffe500" stroke-width="5"/><animateMotion dur="${n(Math.max(2.4, length / 95))}s" repeatCount="indefinite" path="${d}"/></g>`;
    }
    out += '</g>';
  } else out += labels;
  return out;
}

/* ---- ページの絵だけの、入口の外の廊下とトイレの戸 ---- */

/** 壁の内がわから、廊下の向こうの壁の外まで */
const HALL = 86;
const EDGE = 14;

/** 廊下のぶん、入口の辺だけ広くした絵のはんい。 */
export function houseViewBox(room: Room): string {
  const side = room.door.side;
  const pad = (s: typeof side) => (s === side ? HALL : EDGE);
  return `${-pad('left')} ${-pad('top')} ${room.w + pad('left') + pad('right')} ${room.h + pad('top') + pad('bottom')}`;
}

/** 入口の外。廊下は絵の外まで続き、夜中の道は戸を出てトイレへ向かう。 */
export function drawHall(room: Room, walk?: Walk | null): string {
  const d = doorSpan(room);
  const flat = d.side === 'top' || d.side === 'bottom';
  // u は壁ぞい、v は壁から外へ。
  const at = (u: number, v: number): [number, number] =>
    d.side === 'bottom' ? [u, room.h + v] : d.side === 'top' ? [u, -v] : d.side === 'left' ? [-v, u] : [room.w + v, u];
  const box = (u0: number, u1: number, v0: number, v1: number, rx: number, attrs: string) => {
    const [ax, ay] = at(u0, v0);
    const [bx, by] = at(u1, v1);
    return rect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay), rx, attrs);
  };
  const length = flat ? room.w : room.h;
  const mid = (d.a + d.b) / 2;
  const dir = mid > length / 2 ? -1 : 1;
  const goal = Math.min(length - 32, Math.max(32, mid + dir * 150));
  let out = box(-3000, 3000, 0, 76, 0, 'fill="#55392a"');
  for (const v of [30, 53]) out += box(-3000, 3000, v, v + 1.5, 0, 'fill="#3b261b"');
  for (let u = -960, i = 0; u < 1600; u += 73, i++) {
    const [from, to] = [[0, 30], [30, 53], [53, 76]][i % 3]!;
    out += box(u, u + 1.5, from!, to!, 0, 'fill="#3b261b"');
  }
  out += box(-3000, 3000, 76, HALL, 0, fill('wall', '#2f2d29'));
  // トイレの戸と名前
  out += box(goal - 30, goal + 30, 73, HALL + 2, 2, 'fill="#e8d6ae" stroke="#2a1c12" stroke-width="2"');
  const [kx, ky] = at(goal + 20, 80);
  out += `<circle cx="${n(kx)}" cy="${n(ky)}" r="3.5" fill="#2a1c12"/>`;
  const sign = flat ? 57 : 41;
  const end = at(goal, sign);
  if (walk && walk.points.length) {
    const last = walk.points[walk.points.length - 1]!;
    // 戸の、トイレに近いほうの端から出て、廊下を「トイレ」の名前まで
    const out0 = dir > 0 ? d.b - 10 : d.a + (d.b - d.a) * 0.3 + 8;
    const path = [last, at(out0, 2), at(out0, sign - 12), at(out0 + dir * 12, sign), at(goal - dir * (flat ? 38 : 22), sign)]
      .map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`)
      .join('');
    out += `<path d="${path}" fill="none" stroke="#ffe500" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 17"/>`;
  }
  out += rect(end[0] - 31, end[1] - 13, 62, 26, 13, 'fill="#f4efe0"');
  out += `<text x="${n(end[0])}" y="${n(end[1] + 6)}" text-anchor="middle" font-size="17" font-weight="800" fill="#1b140e">トイレ</text>`;
  return out;
}
