/*
 * 歩いてとどく年賀状: 絵と、覚えた歩きかたと、一言を、リンクの # のうしろに入れる。サーバーには何も送らない。
 * 送られたリンクは、ずっと開けるようにする。形を変えるときは VERSION を上げて、前の読みかたを残す。
 */
import { FORMS, reader, writer } from './bits.js';
import { INKS } from './draw.js';
import { MAX_STROKES, PAPER, buildRig, usable } from './rig.js';
import { geneLength } from './sim.js';

const VERSION = 1;
/** 時刻は、ここからの分で書く。 */
const FROM = Date.UTC(2026, 11, 1);
const MINUTE = 60000;
export const LONGEST = { to: 12, from: 12, say: 60, name: 10 };
/** 書ける線の点の数。 */
const MOST = 63;

/** 改行のほかの、見えない字を消して、長さをそろえる。絵文字のとちゅうで切らない。 */
export function clean(text, most, lines = false) {
  let out = '';
  for (const ch of String(text ?? '').replace(/\r\n?/g, '\n').replace(lines ? /[^\P{C}\n]/gu : /\p{C}/gu, '')) {
    if (out.length + ch.length > most) break;
    out += ch;
  }
  return lines ? out.replace(/\n{2,}/g, '\n').trim() : out.trim();
}

/** 線の点を、見た目が変わらないところまでへらす。まるは、始めと終わりをつないでおく。 */
export function slim(strokes) {
  const far = (p, a, b) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.sqrt((p[0] - a[0] - dx * u) ** 2 + (p[1] - a[1] - dy * u) ** 2);
  };
  const cut = (pts, most) => {
    if (pts.length < 3) return pts;
    let k = 0;
    let worst = -1;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = far(pts[i], pts[0], pts[pts.length - 1]);
      if (d > worst) [k, worst] = [i, d];
    }
    // 長くまっすぐな所にも点は残らないが、線のかたちは変わらない
    return worst <= most ? [pts[0], pts[pts.length - 1]] : [...cut(pts.slice(0, k + 1), most).slice(0, -1), ...cut(pts.slice(k), most)];
  };
  return usable(strokes).map((s) => {
    const pts = s.pts.map((p) => [Math.max(0, Math.min(511, Math.round(p[0]))), Math.max(0, Math.min(511, Math.round(p[1])))]);
    let most = 0.9;
    let out = cut(pts, most);
    while (out.length > MOST) out = cut(pts, (most += 0.3));
    return { c: s.c, w: s.w ?? 1, pts: out };
  });
}

const GENE = [[1000, 0, 10], [1000, 0, 10], [1000, 0.35, 10]]; // 大きさ・ずれ・くせ。千分の1まで、そのまま
/**
 * card: { strokes, genes, name, to, from, say, color, depart, due, trips, walked, back }
 * depart と due はミリ秒、walked はこれまでに歩いた長さ（m）、back は返事かどうか。
 */
export function pack(card) {
  const w = writer(FORMS.link);
  const text = (t) => {
    w.put(t.length, 6);
    for (let i = 0; i < t.length; i++) {
      const v = t.charCodeAt(i);
      const kana = v >= 0x3000 && v < 0x3100;
      w.bit(kana);
      w.put(kana ? v - 0x3000 : v, kana ? 8 : 16);
    }
  };
  w.put(VERSION, 6);
  w.bit(card.back);
  w.put(card.color, 3);
  const start = Math.round((card.depart - FROM) / MINUTE);
  w.put(start, 24);
  w.put(Math.round((card.due - FROM) / MINUTE) - start, 20);
  w.put(card.trips - 1, 6);
  w.num(card.walked / 100);
  text(clean(card.name, LONGEST.name));
  text(clean(card.to, LONGEST.to));
  text(clean(card.from, LONGEST.from));
  text(clean(card.say, LONGEST.say, true));
  w.put(card.strokes.length - 1, 4);
  for (const s of card.strokes) {
    w.put(s.c, 4);
    w.bit(s.w !== 1);
    if (s.w !== 1) w.put(s.w * 20, 6);
    w.put(s.pts.length, 6);
    w.put(s.pts[0][0], 9);
    w.put(s.pts[0][1], 9);
    const steps = s.pts.slice(1).flatMap((p, i) => [p[0] - s.pts[i][0], p[1] - s.pts[i][1]]);
    const wide = Math.ceil(Math.log2(Math.max(1, ...steps.map((v) => (v < 0 ? -v : v + 1))))) + 1;
    w.put(wide, 4);
    for (const v of steps) w.put(v + 2 ** (wide - 1), wide);
  }
  const n = geneLength(buildRig(card.strokes));
  w.bit(card.genes.length > n);
  w.put((card.genes[0] - 0.5) * 1000, 11);
  for (let i = 1; i < n; i++) {
    const [per, low, bits] = GENE[(i - 1) % 3];
    w.put((card.genes[i] + low) * per, bits);
  }
  for (let i = n; i < card.genes.length; i++) w.put((card.genes[i] + 0.6) * 1000, 11);
  return w.end();
}

const milli = (v) => Math.round(v * 1000) / 1000;
/** リンクの # のうしろから読む。読めなければ null。 */
export function unpack(hash) {
  const code = /^#?([\w-]{40,6000})$/.exec(hash || '')?.[1];
  if (!code) return null;
  try {
    const r = reader(FORMS.link, code);
    if (r.put(6) !== VERSION) return null;
    const text = () => String.fromCharCode(...Array.from({ length: r.put(6) }, () => (r.bit() ? 0x3000 + r.put(8) : r.put(16))));
    const back = !!r.bit();
    const color = r.put(3);
    const start = r.put(24);
    const depart = FROM + start * MINUTE;
    const due = depart + r.put(20) * MINUTE;
    const trips = r.put(6) + 1;
    const walked = r.num() * 100;
    const [name, to, from, say] = [text(), text(), text(), text()];
    const strokes = Array.from({ length: r.put(4) + 1 }, () => {
      const c = r.put(4);
      const w = r.bit() ? r.put(6) / 20 : 1;
      const n = r.put(6);
      const pts = [[r.put(9), r.put(9)]];
      const wide = r.put(4);
      while (pts.length < n) {
        const p = pts[pts.length - 1];
        pts.push([p[0] + r.put(wide) - 2 ** (wide - 1), p[1] + r.put(wide) - 2 ** (wide - 1)]);
      }
      return { c, w, pts };
    });
    if (strokes.length > MAX_STROKES || strokes.some((s) => s.c >= INKS.length || s.w < 0.3 || s.w > 3 || s.pts.length < 2 || s.pts.some(([x, y]) => x < 0 || y < 0 || x > PAPER.w || y > PAPER.h))) return null;
    const rig = buildRig(strokes);
    if (!rig?.hinges.length) return null;
    const touch = !!r.bit();
    const n = geneLength(rig);
    const genes = [milli(0.5 + r.put(11) / 1000)];
    for (let i = 1; i < n; i++) {
      const [per, low, bits] = GENE[(i - 1) % 3];
      genes.push(milli(r.put(bits) / per - low));
    }
    if (touch) while (genes.length < geneLength(rig, 'touch')) genes.push(milli(r.put(11) / 1000 - 0.6));
    return { back, color, depart, due, trips, walked, name: clean(name, LONGEST.name) || 'らくがき', to: clean(to, LONGEST.to), from: clean(from, LONGEST.from), say: clean(say, LONGEST.say, true), strokes, genes };
  } catch {
    return null;
  }
}
