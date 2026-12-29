/**
 * 「机に置くと、立つ」: what has to be drawn flat on a phone so that a thing seems to stand on it, for an eye that looks
 * from the side. All lengths in millimetres; the ground is the glass of the phone, x to the right, y away from the
 * eye, z up, and 0 is where the thing stands. The pictures are made by scripts/tatsu-render.py with the same numbers.
 */
export const DIST = 450;
/** The part of the ground a picture shows. */
export const SHEET = { w: 76, y0: -45, y1: 125 } as const;
export const SHEET_H = SHEET.y1 - SHEET.y0;

export const EYES = [
  { deg: 58, name: '立って' },
  { deg: 42, name: 'すわって' },
  { deg: 34, name: 'かがんで' },
] as const;
export type Deg = (typeof EYES)[number]['deg'];
export const SEAT: Deg = 42;

export interface Eye {
  /** How far in front of the thing the eye is, and how high. */
  d: number;
  h: number;
}
export const eyeAt = (deg: number): Eye => {
  const a = (deg * Math.PI) / 180;
  return { d: DIST * Math.cos(a), h: DIST * Math.sin(a) };
};

/** Where on the glass a point of the thing is drawn: where the line from the eye through it meets the ground. */
export function flat(eye: Eye, x: number, y: number, z: number): { x: number; y: number; k: number } {
  const k = eye.h / (eye.h - z);
  return { x: x * k, y: (y + eye.d) * k - eye.d, k };
}

export interface Item {
  id: string;
  name: string;
  /** The colour of the picture where no shadow falls: the rest of the screen has it too. */
  ground: string;
  /** Room it needs: in front of 0, to each side, and its highest point (y, z). */
  front: number;
  side: number;
  top: readonly [y: number, z: number];
  alt: string;
  /** What is sent to a friend with it. */
  say: string;
}
export const ITEMS: readonly Item[] = [
  { id: 'cup', name: '水のコップ', ground: '#ffffff', front: 24, side: 25, top: [20, 46], alt: '水の入ったガラスのコップ', say: 'スマホの上に水のコップを置いておきました。こぼさずに持ち上げられる？' },
  { id: 'mochi', name: 'かがみもち', ground: '#da4733', front: 32, side: 30, top: [12, 46], alt: '赤い台の上の、みかんがのったかがみもち', say: 'かがみもちを送ります。スマホを机に置いて、かざってくれる？' },
  { id: 'kame', name: '穴からカメ', ground: '#ffe723', front: 32, side: 28, top: [2, 46], alt: '四角い穴のふちに手をかけて、顔を出したカメ', say: 'スマホに穴があいて、カメが出てきました。そっちにも出る？' },
  { id: 'cha', name: '茶柱', ground: '#b8a9db', front: 26, side: 27, top: [19, 38], alt: '湯のみに入ったお茶と、まん中に立った茶柱', say: '茶柱が立ちました。スマホの上です。そっちでも立つ？' },
  { id: 'pins', name: '画びょう', ground: '#c3e0ee', front: 27, side: 30, top: [38, 26], alt: '針を上に向けて立っている画びょう7個', say: 'スマホの上に画びょうが7個立っています。さわれる？' },
  { id: 'ji', name: '自分の字', ground: '#f6ecd6', front: 24, side: 29, top: [22, 31], alt: '机の上に立っている字', say: '' },
];
export const itemOf = (id: string | undefined): Item => ITEMS.find((i) => i.id === id) ?? ITEMS[0]!;

/**
 * How large to show it on a screen of `w` × `h` CSS pixels with `perMm` pixels to the millimetre, `above` of them kept
 * free for the buttons. Smaller or larger than life is still right: the eye only has to be as much nearer or farther.
 */
export function fitTo(item: Item, deg: number, w: number, h: number, perMm: number, above: number): { px: number; foot: number } {
  const eye = eyeAt(deg);
  const need = item.front + flat(eye, 0, ...item.top).y;
  const px = Math.min(perMm * 2, (h - above) / need, w / 2 / item.side, Math.max(perMm, w / SHEET.w));
  // What is left over goes above and below it, but never so much that the picture ends before the screen does.
  const spare = Math.max(0, h - above - need * px);
  return { px, foot: item.front * px + Math.min(spare * 0.4, (-SHEET.y0 - item.front) * px) };
}

export const JI_MAX = 8;
/** Letters for the stage: one line of up to 8, without spaces, addresses or signs nobody can see. */
export const cleanJi = (raw: string): string =>
  [...raw.normalize('NFC').replace(/[\s\p{C}/\\<>]/gu, '')].slice(0, JI_MAX).join('');
/** Up to four letters stand in one row, more in two, the first row behind the second. */
export function rowsOf(text: string): string[] {
  const all = [...text];
  if (all.length <= 4) return [text];
  const cut = Math.ceil(all.length / 2);
  return [all.slice(0, cut).join(''), all.slice(cut).join('')];
}

/** The end of the address: `#cup`, `#ji=あけおめ`. */
export const hashOf = (id: string, text: string): string => (id === 'ji' ? `#ji=${encodeURIComponent(text)}` : `#${id}`);
export function readHash(hash: string): { id: string; text: string } | undefined {
  const [id, raw = ''] = hash.replace(/^#/, '').split('=', 2);
  if (!ITEMS.some((i) => i.id === id)) return undefined;
  if (id !== 'ji') return { id: id!, text: '' };
  try {
    const text = cleanJi(decodeURIComponent(raw));
    return text ? { id, text } : undefined;
  } catch {
    return undefined;
  }
}
