/*
 * 紙を折る。字のならぶ紙（どの行も同じ字数）の、となりあう列か段を、いくつか続けて折りこむと見えなくなる。
 * 折るのは、いつも紙の全部: 1行めの字だけを消すことはできない。
 */
export const BLANK = '　';
/** 字の行から紙を作る。短い行は、うしろに空きを足す */
export function paper(lines) {
  const w = Math.max(...lines.map((l) => [...l].length));
  return lines.map((l) => [...l.padEnd(w, BLANK)]);
}
export const flat = (cells) => ({ cols: cells[0].map(() => 0), rows: cells.map(() => 0), log: [] });
const shown = (a) => a.flatMap((n, i) => (n ? [] : [i]));
/** axis: 'cols' か 'rows'。from から to まで（両はしも）の、いま見えている分を折りこむ */
export function fold(s, axis, from, to) {
  const n = s.log.length + 1;
  const hid = [];
  const next = s[axis].map((v, i) => (!v && i >= from && i <= to ? (hid.push(i), n) : v));
  if (!hid.length || next.every(Boolean)) return null;
  return { ...s, [axis]: next, log: [...s.log, { axis, from: hid[0], to: hid.at(-1) }] };
}
/** さいごに折った所を1つひらく */
export function unfold(s) {
  const n = s.log.length;
  if (!n) return s;
  const back = (a) => a.map((v) => (v === n ? 0 : v));
  return { cols: back(s.cols), rows: back(s.rows), log: s.log.slice(0, -1) };
}
export const see = (cells, s) => shown(s.rows).map((r) => shown(s.cols).map((c) => cells[r][c]));
/** いま読める字。空きと、字のない行はとばす */
export const read = (cells, s) =>
  see(cells, s)
    .map((r) => r.join('').replaceAll(BLANK, ''))
    .filter(Boolean)
    .join('/');

/* ---- 字のほかの、たのまれごと ---- */
const SUM = /^([1-9]\d*|0)([+−×])([1-9]\d*|0)=([1-9]\d*|0)$/;
export function isTrue(line) {
  const m = SUM.exec(line);
  if (!m) return false;
  const [a, b, c] = [m[1], m[3], m[4]].map(Number);
  return (m[2] === '+' ? a + b : m[2] === '−' ? a - b : a * b) === c;
}
/** 地図: 道のマスは、つながる向きの和（上1 右2 下4 左8）。家から店によって、ばあちゃんの家まで何歩か */
export const ROADS = '╵╶└╷│┌├╴┘─┴┐┤┬┼';
const mask = (ch) => ({ 家: 15, 店: 15, 婆: 15 })[ch] ?? ROADS.indexOf(ch) + 1;
export function walk(grid) {
  const find = (ch) => {
    for (let r = 0; r < grid.length; r += 1) for (let c = 0; c < grid[r].length; c += 1) if (grid[r][c] === ch) return [r, c];
    return null;
  };
  const steps = (a, b) => {
    const from = find(a);
    if (!from || !find(b)) return Infinity;
    const been = new Map([[from.join(), 0]]);
    const line = [from];
    while (line.length) {
      const [r, c] = line.shift();
      const d = been.get(`${r},${c}`);
      if (grid[r][c] === b) return d;
      for (const [bit, dr, dc, back] of [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]]) {
        const to = grid[r + dr]?.[c + dc];
        const key = `${r + dr},${c + dc}`;
        if (to === undefined || been.has(key) || !(mask(grid[r][c]) & bit) || !(mask(to) & back)) continue;
        been.set(key, d + 1);
        line.push([r + dr, c + dc]);
      }
    }
    return Infinity;
  };
  return steps('家', '店') + steps('店', '婆');
}
/** 右から読む／横と縦を入れかえる */
export const mirror = (line) => [...line].reverse().join('');
export const turn = (grid) => grid[0].map((_, c) => grid.map((r) => r[c]));
/** たのまれたとおりになったか。then のある紙では、stage に then のほうを重ねてから聞く */
export function good(stage, s) {
  const cells = stage.cells;
  if (stage.sums) return see(cells, s).every((r) => isTrue(r.join('').replaceAll(BLANK, '')));
  if (stage.rest) {
    const all = see(cells, s).flat();
    return all.length >= stage.rest && all.every((c) => c === '休');
  }
  if (stage.steps) return walk(see(cells, s)) <= stage.steps;
  return Object.hasOwn(stage.ok, read(cells, s));
}
/** n 回までの折りかたで着ける、ちがう紙を全部。['読める字', 折りかた] */
export function every(cells, n) {
  const seen = new Map();
  let now = [flat(cells)];
  seen.set(now[0].cols.join() + '|' + now[0].rows.join(), now[0]);
  for (let k = 0; k < n; k += 1) {
    const next = [];
    for (const s of now)
      for (const axis of ['cols', 'rows']) {
        const see1 = shown(s[axis]);
        for (let i = 0; i < see1.length; i += 1)
          for (let j = i; j < see1.length; j += 1) {
            const t = fold(s, axis, see1[i], see1[j]);
            if (!t) continue;
            const key = `${t.cols.map((v) => (v ? 1 : 0)).join()}|${t.rows.map((v) => (v ? 1 : 0)).join()}`;
            if (seen.has(key)) continue;
            seen.set(key, t);
            next.push(t);
          }
      }
    now = next;
  }
  return [...seen.values()];
}
/* ---- 自分で作った紙を、リンクにのせる ---- */
export const ROOM = { rows: 5, cols: 10 };
export function pack(lines, s) {
  const bits = (a) => a.map((v) => (v ? 1 : 0)).join('');
  const bytes = new TextEncoder().encode(JSON.stringify([lines, bits(s.cols), bits(s.rows), s.log.length]));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
export function unpack(text) {
  try {
    const raw = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
    const [lines, cols, rows, folds] = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    if (!Array.isArray(lines) || !lines.length || lines.length > ROOM.rows || !lines.every((l) => typeof l === 'string' && [...l].length <= ROOM.cols)) return null;
    const cells = paper(lines);
    const ok = (b, n) => typeof b === 'string' && b.length === n && /^[01]+$/.test(b) && b.includes('0');
    if (!ok(cols, cells[0].length) || !ok(rows, cells.length) || !(folds >= 1 && folds <= 4 && Number.isInteger(folds))) return null;
    const num = (b) => [...b].map(Number);
    const answer = read(cells, { cols: num(cols), rows: num(rows) });
    if (!answer || answer === read(cells, flat(cells))) return null;
    return { lines, cells, folds, answer, ok: { [answer]: [] } };
  } catch {
    return null;
  }
}
