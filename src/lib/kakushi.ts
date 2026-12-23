/**
 * 「本音を、たてにかくす手紙」: 文のならべ方だけで、本音を手紙の「たて」に入れる。
 * 1行 width 字で折ると、本音の字がどれも column 列目に来る。つまり本文の column + i * width 字目が、本音の i 字目。
 * 文は、書いてあるもの（kakushi-bank.ts）を選んでならべるだけで、作りかえない。
 * リンクに入るのは「何行目の文か」と本音と名前だけ。# のうしろに置くので、サーバーには届かない。
 */
import { BANK, type VoiceId } from './kakushi-bank.ts';

export type { VoiceId };
export const MIN_WIDTH = 6;
export const MAX_WIDTH = 12;
export const MAX_HONNE = 8;
export const MAX_NAME = 10;
const MIN_HIDDEN = 7; // 本音が出る幅は、これ以上

interface Part {
  line: number;
  /** forms(line) の何番目か */
  form: number;
  /** つなぎ言葉。0 はなし、1 からが joints の番号 + 1 */
  joint: number;
}

export interface Letter {
  voice: VoiceId;
  opener: number;
  parts: Part[];
  closer: number;
  honne: string;
  width: number;
  column: number;
  to: string;
  from: string;
}

/** 決まった種から、いつも同じ乱数の列を作る。 */
export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** カタカナはひらがなにし、ひらがなと「ー」だけを残す（長さは切らない）。 */
export function toHonne(raw: string): string {
  const kana = raw.normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return [...kana].filter((c) => /[ぁ-んー]/.test(c)).join('');
}

/** ひらがなにできない字（漢字など）が入っているか。 */
export function hasOther(raw: string): boolean {
  return /[^ぁ-んァ-ヶー\s、。！!？?・~〜]/.test(raw.normalize('NFKC'));
}

export function cleanName(raw: string): string {
  return [...raw.replace(/\s+/g, ' ').trim()].slice(0, MAX_NAME).join('');
}

/** 「、」を1つ、または全部ぬいた言い方も使う。同じ文でも字の位置が変わり、入れられる本音がぐっと増える。 */
function forms(line: string): string[] {
  const parts = line.split('、');
  const oneLess = parts.slice(1).map((_, i) => parts.slice(0, i + 1).join('、') + parts.slice(i + 1).join('、'));
  return [...new Set([line, parts.join(''), ...oneLess])];
}

const partText = (voice: VoiceId, p: Part): string => (p.joint ? BANK[voice].joints[p.joint - 1] : '') + forms(BANK[voice].lines[p.line])[p.form];

/** 手紙の本文。 */
export function letterText(l: Letter): string {
  const { openers, closers } = BANK[l.voice];
  return openers[l.opener] + l.parts.map((p) => partText(l.voice, p)).join('') + closers[l.closer];
}

/** 1行 width 字で折る。 */
export function fold(text: string, width: number): string[][] {
  const chars = [...text];
  const out: string[][] = [];
  for (let i = 0; i < chars.length; i += width) out.push(chars.slice(i, i + width));
  return out;
}

/** 列を上から下へ読んだもの。 */
export const columnText = (text: string, width: number, column: number): string => fold(text, width).map((row) => row[column] ?? '').join('');

type Piece = Part & { chars: string[] };

function pieces(voice: VoiceId, honne: string): Piece[] {
  const { lines, joints } = BANK[voice];
  const out: Piece[] = [];
  lines.forEach((text, line) => {
    if (honne.length > 1 && text.replaceAll('、', '').includes(honne)) return; // 横に読めてしまう
    forms(text).forEach((body, form) => {
      for (let joint = 0; joint <= joints.length; joint++) {
        out.push({ line, form, joint, chars: [...((joint ? joints[joint - 1] : '') + body)] });
      }
    });
  });
  return out;
}

/** 本文の at 字目から chars を置いたとき、本音の字とぶつからないか。 */
function fits(chars: string[], at: number, honne: string[], width: number, column: number): boolean {
  let i = Math.max(0, Math.ceil((at - column) / width));
  for (let k = column + i * width; k < at + chars.length && i < honne.length; k += width, i++) {
    if (chars[k - at] !== honne[i]) return false;
  }
  return true;
}

function arrange(all: Piece[], voice: VoiceId, honne: string[], width: number, column: number, rand: () => number): Pick<Letter, 'opener' | 'parts'> | null {
  const goal = column + (honne.length - 1) * width + 1; // ここまで書けば、本音は全部入る
  // うしろから「ここから始めて、最後まで行けるか」を調べておく
  const next: Piece[][] = [];
  const reaches = (at: number): boolean => at >= goal || next[at].length > 0;
  for (let at = goal - 1; at > 0; at--) {
    next[at] = all.filter((p) => reaches(at + p.chars.length) && fits(p.chars, at, honne, width, column));
  }
  const starts = BANK[voice].openers
    .map((text, opener) => ({ opener, chars: [...text] }))
    .filter((o) => reaches(o.chars.length) && fits(o.chars, 0, honne, width, column));
  if (!starts.length) return null;

  for (let turn = 0; turn < 24; turn++) {
    const start = starts[Math.floor(rand() * starts.length)];
    const used = new Set<number>();
    const parts: Part[] = [];
    let at = start.chars.length;
    let joints = 0;
    const put = (p: Piece) => {
      used.add(p.line);
      if (p.joint) joints++;
      parts.push({ line: p.line, form: p.form, joint: p.joint });
      at += p.chars.length;
    };
    while (at < goal) {
      const last = parts.at(-1)?.line ?? -9;
      const rest = next[at].filter((p) => !used.has(p.line) && (!p.joint || joints < 2));
      if (!rest.length) break;
      // すぐ次の文が置けるなら、それを選ぶ（話がつながる）。次に、つなぎ言葉のない文
      const follow = rest.filter((p) => p.line > last && p.line <= last + 2 && !p.joint);
      const plain = rest.filter((p) => !p.joint);
      const pool = follow.length ? follow : plain.length && rand() < 0.85 ? plain : rest;
      put(pool[Math.floor(rand() * pool.length)]);
    }
    if (at < goal) continue;
    // 本音の終わりが、手紙の終わりにならないように、もう1文
    const tail = all.filter((p) => !used.has(p.line) && !p.joint && !p.form);
    put(tail.find((p) => p.line === parts.at(-1)!.line + 1) ?? tail[Math.floor(rand() * tail.length)]);
    return { opener: start.opener, parts };
  }
  return null;
}

/** 本音を入れた手紙を作る。入らないときは null。同じ seed なら同じ手紙。 */
export function makeLetter(voice: VoiceId, honne: string, seed: number): Letter | null {
  const chars = [...honne];
  if (chars.length < 2 || chars.length > MAX_HONNE) return null;
  const rand = mulberry(seed);
  const all = pieces(voice, honne);
  const spots: [number, number][] = [];
  for (let w = MIN_HIDDEN; w <= MAX_WIDTH; w++) for (let c = 0; c < w; c++) spots.push([w, c]);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  for (const [width, column] of spots) {
    const found = arrange(all, voice, chars, width, column, rand);
    if (found) return { voice, ...found, closer: Math.floor(rand() * BANK[voice].closers.length), honne, width, column, to: '', from: '' };
  }
  return null;
}

/* ---- リンク ---- */

const VOICES: VoiceId[] = ['hito', 'neko'];
const KANA = 0x3040;

function toBase64Url(bytes: number[]): string {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export function encodeLetter(l: Letter): string {
  const utf8 = (s: string) => {
    const b = [...new TextEncoder().encode(s)];
    return [b.length, ...b];
  };
  const honne = [...l.honne].map((c) => c.charCodeAt(0) - KANA);
  const parts = l.parts.flatMap((p) => {
    const n = p.line * 128 + p.form * 16 + p.joint;
    return [n >> 8, n & 255];
  });
  return toBase64Url([1, VOICES.indexOf(l.voice), l.width, l.column, l.opener, l.closer, honne.length, ...honne, l.parts.length, ...parts, ...utf8(l.to), ...utf8(l.from)]);
}

/** リンクから手紙にもどす。こわれている・本音が合わないものは null。 */
export function decodeLetter(code: string): Letter | null {
  if (!/^[\w-]{10,400}$/.test(code)) return null;
  try {
    const bytes = [...atob(code.replaceAll('-', '+').replaceAll('_', '/'))].map((c) => c.charCodeAt(0));
    let at = 0;
    const one = () => {
      if (at >= bytes.length) throw new Error('short');
      return bytes[at++];
    };
    const many = <T>(n: number, read: () => T): T[] => Array.from({ length: n }, read);
    const name = () => cleanName(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(many(one(), one))));
    if (one() !== 1) return null;
    const voice = VOICES[one()];
    const [width, column, opener, closer] = many(4, one);
    const honne = String.fromCharCode(...many(one(), () => one() + KANA));
    const parts = many(one(), () => {
      const n = one() * 256 + one();
      return { line: n >> 7, form: (n >> 4) & 7, joint: n & 15 };
    });
    const letter: Letter = { voice, opener, parts, closer, honne, width, column, to: name(), from: name() };
    const text = letterText(letter);
    const size = [...honne].length;
    if (text.includes('undefined') || size < 2 || size > MAX_HONNE || toHonne(honne) !== honne) return null;
    if (width < MIN_HIDDEN || width > MAX_WIDTH) return null;
    return columnText(text, width, column).startsWith(honne) ? letter : null;
  } catch {
    return null;
  }
}
