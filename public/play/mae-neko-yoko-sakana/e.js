// 絵で作る: a drawing of 24×24 cells for each wall. The sums; the screens are in e-play.js.

/** Cells across and down. Even with a fat finger one can tell a teapot from a snail; more would only make the link longer. */
export const SIDE = 24;
/** Fewer cells than this are a slip of the finger, not a drawing. */
export const LEAST = 14;

export const blank = () => new Uint8Array(SIDE * SIDE);
export const inkOf = (pad) => pad.reduce((n, v) => n + v, 0);

/** The pen from one point to the next, in cells: whatever has its middle within r of the line. */
export function stroke(pad, x0, y0, x1, y1, r, on = 1) {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const len = dx * dx + dy * dy;
  for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - r)); y <= Math.min(SIDE - 1, Math.max(y0, y1) + r); y++)
    for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - r)); x <= Math.min(SIDE - 1, Math.max(x0, x1) + r); x++) {
      const t = len ? Math.max(0, Math.min(1, ((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / len)) : 0;
      if (Math.hypot(x + 0.5 - x0 - t * dx, y + 0.5 - y0 - t * dy) <= r) pad[y * SIDE + x] = on;
    }
  return pad;
}

/** 中をぬる: fills the white around a cell. False when it is not closed in (it would run out over the edge). */
export function fill(pad, x, y) {
  const at = y * SIDE + x;
  if (pad[at]) return false;
  const seen = new Set([at]);
  const todo = [at];
  while (todo.length) {
    const i = todo.pop();
    const [cx, cy] = [i % SIDE, Math.floor(i / SIDE)];
    for (const [nx, ny] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]]) {
      if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE) return false;
      const k = ny * SIDE + nx;
      if (!pad[k] && !seen.has(k)) (seen.add(k), todo.push(k));
    }
  }
  for (const i of seen) pad[i] = 1;
  return true;
}

/** The drawing as rows of '#', cut out and made as large as it goes, as a letter is. Null when there is hardly anything. */
export function rowsOf(pad) {
  if (inkOf(pad) < LEAST) return null;
  let [l, r, t, b] = [SIDE, -1, SIDE, -1];
  pad.forEach((v, i) => {
    if (!v) return;
    l = Math.min(l, i % SIDE);
    r = Math.max(r, i % SIDE);
    t = Math.min(t, Math.floor(i / SIDE));
    b = Math.max(b, Math.floor(i / SIDE));
  });
  const side = Math.max(r - l + 1, b - t + 1);
  const left = (l + r + 1 - side) / 2;
  // It stands on the ground: what holds the other drawing above it is then only a string
  const top = b + 1 - side;
  return Array.from({ length: SIDE }, (_, y) =>
    Array.from({ length: SIDE }, (_, x) => {
      const cx = Math.floor(left + ((x + 0.5) * side) / SIDE);
      const cy = Math.floor(top + ((y + 0.5) * side) / SIDE);
      return cx >= 0 && cy >= 0 && cx < SIDE && cy < SIDE && pad[cy * SIDE + cx] ? '#' : '.';
    }).join(''),
  );
}

/** Two drawings in the link: one bit a cell and nothing else. */
export function packPads(a, b) {
  const bits = [...a, ...b];
  let bytes = '';
  for (let i = 0; i < bits.length; i += 8) bytes += String.fromCharCode(bits.slice(i, i + 8).reduce((n, v) => n * 2 + v, 0));
  return btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_');
}
export function unpackPads(code) {
  if (!new RegExp(`^[A-Za-z0-9_-]{${(SIDE * SIDE) / 3}}$`).test(code ?? '')) return null;
  const bytes = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  const bits = Uint8Array.from({ length: bytes.length * 8 }, (_, i) => (bytes.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1);
  const pads = [bits.slice(0, SIDE * SIDE), bits.slice(SIDE * SIDE)];
  return pads.every((p) => inkOf(p) >= LEAST) ? pads : null;
}

/* ---------- みんなで当てる ---------- */
/** The people are called after shadows the game already has; no topic may be one of them. */
export const PEOPLE = [
  ['neko', 'ねこ'],
  ['inu', 'いぬ'],
  ['usagi', 'うさぎ'],
  ['kame', 'カメ'],
  ['zou', 'ぞう'],
  ['kujira', 'くじら'],
];
/** What two shadows can be told apart by: an outline. Nothing that needs a colour or a face. */
export const TOPICS = `だるま もち 凧 こま 門松 絵馬 おにぎり だんご みかん りんご バナナ すいか さくらんぼ きのこ にんじん だいこん ケーキ アイス ドーナツ たいやき やかん なべ フライパン スプーン フォーク はし ちゃわん コップ びん きゅうす
かさ 長ぐつ くつした 手ぶくろ 帽子 めがね ズボン シャツ リボン ネクタイ かばん はさみ えんぴつ かぎ 電球 ろうそく 時計 いす つくえ 電話 テレビ 扇風機 そうじ機 ほうき バケツ はしご かなづち のこぎり ドライバー
家 お城 橋 トンネル 信号 電柱 煙突 鳥居 富士山 火山 雲 雷 月 星 雪だるま 雪の結晶 木 切り株 葉っぱ 花 サボテン たけのこ
車 バス 自転車 電車 飛行機 ヘリコプター 船 ヨット ロケット 気球 救急車
さかな たこ いか かに えび くらげ さめ ペンギン あひる にわとり ふくろう へび かたつむり ちょうちょ とんぼ くも きりん らくだ うま ぶた ねずみ さる
おばけ 鬼 ロボット 手 足あと 耳 鼻 ひげ 骨 歯 目玉 人さし指 ピアノ ギター ラッパ たいこ 鐘 うちわ 風船 サイコロ ボール 旗 王冠 剣 弓矢 つりざお じょうろ 蛇口 トイレ おふろ ベッド まくら`
  .split(/\s+/);

/** Who draws together, round by round: everybody draws twice, or more often when there are few. The first draws the left wall. */
export function roundsFor(n) {
  const k = { 2: 4, 3: 6 }[n] ?? n;
  return Array.from({ length: k }, (_, i) => [i % n, (i + 1) % n]);
}
/** Three topics nobody has been offered yet. */
export function threeOf(used, rnd = Math.random) {
  const free = TOPICS.filter((w) => !used.has(w));
  const out = [];
  while (out.length < 3 && free.length) out.push(free.splice(Math.floor(rnd() * free.length), 1)[0]);
  out.forEach((w) => used.add(w));
  return out;
}

/** What the people wrote themselves: each word once, short, never one of the shadows the people are called after. */
export const OWN = 3;
export const LONGEST = 12;
export const cleanTopic = (t) => String(t ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, LONGEST);
/**
 * Three topics for the one who draws: up to two of `written` ({ word, by }), never one of their own (drawn by lot);
 * the rest from the list. What is not chosen goes back, so nobody's word is lost by being offered.
 */
export function offer({ written, used, who }, rnd = Math.random) {
  const free = written.filter((w) => w.by !== who && !used.has(w.word));
  const own = [];
  while (own.length < 2 && free.length) own.push(free.splice(Math.floor(rnd() * free.length), 1)[0].word);
  const more = threeOf(new Set([...used, ...written.map((w) => w.word)]), rnd).slice(0, 3 - own.length);
  return [...own, ...more];
}

/** How long the shadows take to come together, in seconds, and from how far: half a quarter turn. Further round, the walls would show the two drawings changed over. */
export const SPIN = 17;
export const FAR = -Math.PI / 4;
/** Quickly through the first noise, slower and slower where it begins to be something. */
export const yawAt = (t) => (t >= SPIN ? 0 : FAR * (1 - t / SPIN) ** 1.6);

/** Right while it still turns: two points; once it stands: one. Whoever drew it gets one either way. */
export function award(points, { who, by, right, turning }) {
  const next = [...points];
  if (right) {
    next[who] += turning ? 2 : 1;
    next[by] += 1;
  }
  return next;
}
export function winners(points) {
  const top = Math.max(...points);
  return points.flatMap((p, i) => (p === top ? [i] : []));
}
