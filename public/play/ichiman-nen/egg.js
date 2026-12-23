/*
 * たまご: 1ぴきを、リンクの # のうしろに入れて送る。サーバーには何も送らない。
 * はじめの形は JSON をそのまま文字にしたもの（かならず ey で始まる）で、900字ほどあった。いまの形は B で始まり、200字ほど。
 * 前に送られたリンクも、ずっと開けるようにする。
 */
import { FORMS, reader, writer } from './bits.js';
import { bodyOf, gaitLength, isRing } from './genome.js';
import { mended } from './names.js';
import { MAX_STROKES } from './rig.js';
import { PER } from './sim.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const okPoint = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v) && Math.abs(v) < 1000);
const okStroke = (s) => s && Array.isArray(s.pts) && s.pts.length > 1 && s.pts.length <= 40 && s.pts.every(okPoint) && [s.h, s.s, s.l].every(Number.isFinite) && (s.w === undefined || (s.w >= 0.3 && s.w <= 3));
export const okStrokes = (v) => Array.isArray(v) && v.length > 0 && v.length <= MAX_STROKES && v.every(okStroke);
const cleanName = (s) => mended(String(s || '')).replace(/[<>&"'\p{Cc}]/gu, '').slice(0, 10);

const VERSION = 1;
/** 動かしかた1つの、ビットの数と、はじまりと、はば。 */
const GAIT = [[8, 0, 0.75], [8, 0, 1], [7, -0.45, 0.9], [8, -0.8, 1.6]];

function body(q, scale) {
  return q.strokes.map((s) => ({ ...s, pts: s.pts.map((p) => p.map((v) => Math.round(v * scale) / scale)) }));
}
export function packEgg(q, name) {
  // 1cm ごとにまるめる。まるめて関節の数が変わる体だけ、1mm ごとに
  const joints = (scale) => {
    const rig = bodyOf(body(q, scale), q.face);
    return rig ? gaitLength(rig) : 0;
  };
  const fine = !!q.gait && joints(1) !== q.gait.length;
  const scale = fine ? 10 : 1;
  const w = writer(FORMS.link);
  w.put(VERSION, 6);
  const letters = [...cleanName(name)].filter((ch) => ch.length === 1);
  w.put(letters.length, 4);
  for (const ch of letters) {
    const v = ch.charCodeAt(0) - 0x3000;
    const kana = v >= 0 && v < 256;
    w.bit(kana);
    w.put(kana ? v : ch.charCodeAt(0), kana ? 8 : 16);
  }
  w.bit(q.face);
  w.bit(fine);
  w.put(q.strokes.length - 1, 4);
  let dye = '';
  for (const s of q.strokes) {
    const color = [Math.round((s.h / 360) * 127), Math.round(s.s * 31), Math.round(s.l * 31)];
    w.bit(String(color) === dye);
    if (String(color) !== dye) color.forEach((v, i) => w.put(v, i ? 5 : 7));
    dye = String(color);
    w.bit(s.w !== undefined);
    if (s.w !== undefined) w.put(s.w * 20, 6);
    const pts = s.pts.map((p) => p.map((v) => Math.round(v * scale)));
    const ring = isRing(s);
    if (ring) pts.pop();
    w.bit(ring);
    w.put(pts.length, 6);
    const steps = pts.slice(1).flatMap((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]);
    const wide = Math.max(1, Math.ceil(Math.log2(Math.max(1, ...steps.map((v) => (v < 0 ? -v : v + 1))))) + 1);
    w.signed(pts[0][0], 5);
    w.signed(pts[0][1], 5);
    w.put(wide, 4);
    for (const v of steps) w.put(v + 2 ** (wide - 1), wide);
  }
  w.bit(!!q.gait);
  if (q.gait) {
    w.put((q.gait.length - 1) / PER, 5);
    w.put((q.gait[0] - 0.4) * 100, 8);
    q.gait.slice(1).forEach((v, i) => {
      const [bits, low, range] = GAIT[i % PER];
      w.put(((v - low) / range) * (2 ** bits - 1), bits);
    });
  }
  return w.end();
}

function readNew(code) {
  const r = reader(FORMS.link, code);
  if (r.put(6) !== VERSION) return null;
  const name = Array.from({ length: r.put(4) }, () => String.fromCharCode(r.bit() ? 0x3000 + r.put(8) : r.put(16))).join('');
  const face = !!r.bit();
  const scale = r.bit() ? 10 : 1;
  let dye = null;
  const strokes = Array.from({ length: r.put(4) + 1 }, () => {
    if (!r.bit()) dye = { h: (r.put(7) / 127) * 360, s: r.put(5) / 31, l: r.put(5) / 31 };
    const w = r.bit() ? r.put(6) / 20 : undefined;
    const ring = r.bit();
    const n = r.put(6);
    let [x, y] = [r.signed(5), r.signed(5)];
    const wide = r.put(4);
    const pts = [[x / scale, y / scale]];
    for (let i = 1; i < n; i++) {
      x += r.put(wide) - 2 ** (wide - 1);
      y += r.put(wide) - 2 ** (wide - 1);
      pts.push([x / scale, y / scale]);
    }
    if (ring) pts.push(pts[0].slice());
    return { ...dye, ...(w !== undefined && { w }), pts };
  });
  let gait = null;
  if (r.bit()) {
    const n = r.put(5) * PER;
    const milli = (v) => Math.round(v * 1000) / 1000;
    gait = [milli(0.4 + r.put(8) / 100)];
    for (let i = 0; i < n; i++) {
      const [bits, low, range] = GAIT[i % PER];
      gait.push(milli(low + (r.put(bits) / (2 ** bits - 1)) * range));
    }
  }
  return { name, face, strokes, gait };
}
function readOld(code) {
  const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0))));
  return {
    name: d.n, face: !!d.f, gait: d.g,
    strokes: d.s.map(([h, s, l, ...p]) => ({ h: Number(h), s: s / 100, l: l / 100, ...(p.length % 2 && { w: p[p.length - 1] / 100 }), pts: Array.from({ length: Math.floor(p.length / 2) }, (_, i) => [Number(p[i * 2]), Number(p[i * 2 + 1])]) })),
  };
}
/** リンクの # のうしろから、たまごを読む。読めなければ null。 */
export function readEgg(hash) {
  const code = /tamago=([\w-]{20,9000})/.exec(hash || '')?.[1];
  if (!code) return null;
  try {
    const d = code.startsWith('ey') ? readOld(code) : readNew(code);
    if (!d) return null;
    const strokes = d.strokes.map((s) => ({ h: clamp(s.h, 0, 360), s: clamp(s.s, 0, 1), l: clamp(s.l, 0.1, 0.9), ...(s.w && { w: clamp(s.w, 0.35, 2.8) }), pts: s.pts }));
    if (!okStrokes(strokes)) return null;
    for (const s of strokes) if (isRing(s)) s.pts[s.pts.length - 1] = s.pts[0].slice();
    const rig = bodyOf(strokes, d.face);
    if (!rig) return null;
    const gait = Array.isArray(d.gait) && d.gait.length === gaitLength(rig) && d.gait.every((v) => Number.isFinite(v) && Math.abs(v) < 5) ? d.gait : null;
    return { name: cleanName(d.name) || 'たまごの子', strokes, gait, face: d.face, fang: 0 };
  } catch {
    return null;
  }
}
