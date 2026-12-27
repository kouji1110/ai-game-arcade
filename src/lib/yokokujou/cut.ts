/** Which letters of the page a text is made of. No drawing here. */
import { BLOCKS, GLYPHS } from './paper';

/** Pieces of the 予告状: letters cut from the page (several in a row: one strip), a letter from a flyer, or an empty place. */
export type Piece = { kind: 'page'; text: string; ids: number[] } | { kind: 'flyer'; text: string; look: number } | { kind: 'gap'; text: ' ' } | { kind: 'line'; text: '\n' };
export const LONGEST = 80;
/** The most letters cut out in one strip. */
export const STRIP = 4;
export const FLYERS = 5;

/** What people type, in the shapes the page has. */
export const plain = (text: string): string =>
  [...text.normalize('NFKC').replace(/\r/g, '').replace(/[ \t　]+/g, ' ').replace(/\n{2,}/g, '\n').replace(/!/g, '！').replace(/\?/g, '？').replace(/,/g, '、').trimStart()].slice(0, LONGEST).join('');

const free = (text: string, used: ReadonlySet<number>, strips: boolean): number[][] => {
  const letters = [...text];
  return GLYPHS.filter((g) => g.ch === letters[0] && !used.has(g.id)).flatMap((g) => {
    if (letters.length > 1 && (!strips || BLOCKS[g.block]!.v)) return [];
    const run = letters.map((_, i) => GLYPHS[g.id + i]);
    return run.every((q, i) => q && q.block === g.block && q.ch === letters[i] && !used.has(q.id)) ? [run.map((q) => q!.id)] : [];
  });
};

/** Cut a whole text. `turn` chooses among the places a letter stands in; the same turn cuts the same way. */
export function cut(text: string, turn = 0): Piece[] {
  const letters = [...plain(text)];
  const used = new Set<number>();
  const out: Piece[] = [];
  const pick = (n: number, at: number) => (turn * 7 + at * 5 + turn * at) % n;
  for (let i = 0; i < letters.length; ) {
    const ch = letters[i]!;
    if (ch === '\n' || ch === ' ') {
      out.push(ch === ' ' ? { kind: 'gap', text: ' ' } : { kind: 'line', text: '\n' });
      i += 1;
      continue;
    }
    let done = false;
    // One turn in three takes every letter by itself.
    for (let n = Math.min(turn % 3 === 2 ? 1 : STRIP, letters.length - i); n > 0 && !done; n -= 1) {
      const some = free(letters.slice(i, i + n).join(''), used, true);
      if (!some.length) continue;
      const ids = some[pick(some.length, i)]!;
      ids.forEach((id) => used.add(id));
      out.push({ kind: 'page', text: letters.slice(i, i + n).join(''), ids });
      i += n;
      done = true;
    }
    if (done) continue;
    out.push({ kind: 'flyer', text: ch, look: pick(FLYERS, i) });
    i += 1;
  }
  return out;
}

export const usedOf = (pieces: readonly Piece[]): Set<number> => new Set(pieces.flatMap((p) => (p.kind === 'page' ? p.ids : [])));

/** Another cutting for one piece: a strip falls apart into letters; a letter comes from its next place, then from the flyers. */
export function again(pieces: readonly Piece[], at: number): Piece[] {
  const p = pieces[at];
  if (!p || p.kind === 'gap' || p.kind === 'line') return [...pieces];
  if (p.kind === 'page' && p.ids.length > 1) return pieces.flatMap((q, i): Piece[] => (i === at ? p.ids.map((id) => ({ kind: 'page', text: GLYPHS[id]!.ch, ids: [id] })) : [q]));
  const used = usedOf(pieces);
  const from = p.kind === 'page' ? p.ids[0]! : -1;
  const next = p.kind === 'flyer' && p.look < FLYERS - 1 ? undefined : free(p.text, used, false).find(([id]) => id! > from);
  const swap: Piece = next ? { kind: 'page', text: p.text, ids: next } : { kind: 'flyer', text: p.text, look: p.kind === 'flyer' ? (p.look + 1) % FLYERS : 0 };
  return pieces.map((q, i) => (i === at ? swap : q));
}

/** A letter cut out by hand, put at the end. */
export const add = (pieces: readonly Piece[], id: number): Piece[] => [...pieces, { kind: 'page', text: GLYPHS[id]!.ch, ids: [id] }];
export const textOf = (pieces: readonly Piece[]): string => pieces.map((p) => p.text).join('');

/** A number from 0 to 1 that is always the same for the same two numbers. */
export function chance(a: number, b: number): number {
  let n = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export interface Placed {
  at: number;
  /** Middle, size of one letter, turn in radians. */
  x: number;
  y: number;
  z: number;
  n: number;
  r: number;
}
/** Set the pieces in lines as large as the sheet allows. */
export function lay(pieces: readonly Piece[], w: number, h: number): Placed[] {
  const wide = (p: Piece, i: number) => (p.kind === 'gap' ? 0.5 : [...p.text].length * scale(i) + 0.14);
  const scale = (i: number) => 0.84 + chance(i, 3) * 0.36;
  const rowsAt = (z: number) => {
    const rows: { list: number[]; w: number }[] = [{ list: [], w: 0 }];
    pieces.forEach((p, i) => {
      if (p.kind === 'line') return void rows.push({ list: [], w: 0 });
      const len = wide(p, i) * z;
      let row = rows.at(-1)!;
      if (row.list.length && row.w + len > w && !/^[、。！？ー]$/.test(p.text)) rows.push((row = { list: [], w: 0 }));
      row.list.push(i);
      row.w += len;
    });
    return rows.filter((r) => r.list.length);
  };
  let z = Math.min(150, h);
  let rows = rowsAt(z);
  const lines = textOf(pieces).split('\n').filter((l) => l.trim()).length;
  // First without turning a line, then with.
  const fits = (turned: boolean) => rows.length * z * 1.32 <= h && rows.every((r) => r.w <= w) && (turned || rows.length <= lines);
  while (z > 62 && !fits(false)) rows = rowsAt((z -= 2));
  if (!fits(false)) for (z = 110, rows = rowsAt(z); z > 24 && !fits(true); ) rows = rowsAt((z -= 2));
  const step = Math.min(z * 1.62, h / Math.max(1, rows.length));
  const top = (h - step * rows.length) / 2;
  return rows.flatMap((row, k) => {
    let x = (w - row.w) / 2 + (chance(k, 9) - 0.5) * Math.min(60, Math.max(0, w - row.w));
    return row.list.flatMap((i): Placed[] => {
      const p = pieces[i]!;
      const len = wide(p, i) * z;
      x += len;
      if (p.kind === 'gap') return [];
      return [{ at: i, x: x - len / 2, y: top + step * (k + 0.5) + (chance(i, 5) - 0.5) * z * 0.16, z: scale(i) * z, n: [...p.text].length, r: (chance(i, 7) - 0.5) * ([...p.text].length > 2 ? 0.08 : 0.2) }];
    });
  });
}

export const SAMPLES = [
  { name: 'プリン', text: '今夜十二時\n冷蔵庫のプリンを\nいただきに参上\n怪盗カラメル' },
  { name: 'みかん', text: 'こたつのみかん\n最後の一つは\nもらった\n怪盗かわむき' },
  { name: '月曜の朝', text: '月曜の朝\nあなたのやる気を\n盗みに参る\n怪盗ふとん' },
  { name: '誕生日', text: '誕生日の夜\nケーキのいちごを\n一つ頂く\n怪盗フォーク' },
  { name: '早起き', text: '明日の朝六時\nあなたの眠りを\nいただきます\n怪盗めざまし' },
] as const;
/** For whoever got one: what the person whose pudding it is cuts out in return. */
export const REPLIES = [
  { name: '受けて立つ', text: '受けて立つ\n冷蔵庫の前で\nふとんを着て\n一晩中待っている' },
  { name: 'もう食べた', text: '怪盗へ\n一足おそい\nプリンは昨夜\n私が食べた' },
  { name: '半分こ', text: '怪盗へ\n半分なら\nあげるので\nスプーン持参で' },
  { name: '人ちがい', text: '怪盗へ\n家をまちがえて\nいませんか\nプリンは隣です' },
] as const;
