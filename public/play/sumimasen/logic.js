/**
 * 「あっ、すみません」の廊下。画面のことは何も知らない。くじは使わない。
 *
 * 廊下は、よこ w 列、たて h 段。自分は下から上へ行く。1回に1歩（上・左・右）か、止まるか。
 * 自分が動くのと同時に、みんなも1歩動く。
 *
 *   yoke   よける人。目の前（2歩まで）に来ると、自分と同じほうによける。止まると、横へよけてくれる
 *   douzo  ゆずる人。2歩まで近づくと、立ち止まって「どうぞ」。通りすぎるまで動かない
 *   sumaho スマホの人。前を見ていない。まっすぐ来て、ぶつかる
 *   daisha 台車。2列ぶんの幅で、まっすぐ来る
 *   mane   まねする子。遠くにいても、自分と同じことをする
 *   hanashi 話の長い人。同じ列へ寄ってきて、となりまで来たらつかまる
 *   ueki   動かない物
 *
 * up: true の人は、自分と同じ向きに歩いている。向かいから来た人と、2人でよけあうことがある。
 */
export const KINDS = ['yoke', 'douzo', 'sumaho', 'daisha', 'mane', 'hanashi', 'ueki'];
export const MOVES = { u: [0, 1], l: [-1, 0], r: [1, 0], s: [0, 0] };
const SEES = 2;

export const wide = (p) => (p.kind === 'daisha' ? 2 : 1);
const covers = (p, x, y) => p.y === y && x >= p.x && x < p.x + wide(p);

export function begin(stage) {
  return {
    w: stage.w,
    h: stage.h,
    goal: stage.goal,
    left: stage.steps,
    me: { x: stage.me, y: 0 },
    people: stage.people.map((p, id) => ({ id, kind: p.kind, x: p.x, y: p.y, up: p.up === true, side: p.side ?? 1, does: 'walk', gone: false })),
    end: '',
    by: -1,
  };
}

/** 自分がその歩を踏めるか。人や物のいる所へは入れない（だれかが同時にどいてくれる、とはあてにしない）。 */
export function can(s, m) {
  if (s.end) return false;
  const [dx, dy] = MOVES[m];
  const x = s.me.x + dx;
  const y = s.me.y + dy;
  if (m === 's') return true;
  if (y === s.h) return x === s.goal;
  if (x < 0 || x >= s.w) return false;
  return !s.people.some((p) => !p.gone && covers(p, x, y));
}

/** 1歩。前の形はそのまま残し、新しい形を返す。 */
export function step(s, m) {
  if (!can(s, m)) return s;
  const [dx, dy] = MOVES[m];
  const from = s.me;
  const me = { x: from.x + dx, y: from.y + dy };
  const people = s.people.map((p) => ({ ...p, does: 'walk' }));
  const out = { ...s, me, people, left: s.left - 1 };
  if (me.y === s.h) {
    out.end = 'ok';
    return out;
  }
  const free = (p, x, y) => {
    if (x < 0 || x + wide(p) > s.w || y >= s.h) return false;
    return !people.some((q) => q !== p && !q.gone && Array.from({ length: wide(p) }, (_, i) => covers(q, x + i, y)).some(Boolean));
  };
  const go = (p, x, y) => {
    if (!free(p, x, y)) return false;
    p.x = x;
    p.y = y;
    return true;
  };
  // 向かいあってよけあう2人は、いっしょに動く
  const danced = new Set();
  for (const p of people) {
    if (p.gone || danced.has(p) || p.kind !== 'yoke') continue;
    const d = p.up ? 1 : -1;
    const q = people.find((o) => !o.gone && o !== p && o.kind === 'yoke' && o.up !== p.up && o.x === p.x && (o.y - p.y) * d > 0 && (o.y - p.y) * d <= SEES);
    if (!q || people.some((o) => !o.gone && o !== p && o !== q && covers(o, p.x, (p.y + q.y) / 2) && Math.abs(p.y - q.y) === 2)) continue;
    danced.add(p).add(q);
    p.does = q.does = 'dance';
    const lead = p.id < q.id ? p : q;
    for (const side of [lead.side, -lead.side]) {
      const x = lead.x + side;
      if (free(p, x, p.y) && free(q, x, q.y)) {
        p.x = q.x = x;
        lead.side = side;
        break;
      }
    }
  }
  // 先を行く人から順に
  const order = people.filter((p) => !p.gone && !danced.has(p) && p.kind !== 'ueki').sort((a, b) => (a.up === b.up ? (a.up ? b.y - a.y : a.y - b.y) : a.up ? 1 : -1) || a.id - b.id);
  for (const p of order) {
    const d = p.up ? 1 : -1;
    const ahead = (from.y - p.y) * d;
    const between = () => Array.from({ length: Math.max(0, ahead - 1) }, (_, i) => p.y + d * (i + 1)).some((y) => people.some((q) => q !== p && !q.gone && covers(q, p.x, y)));
    if (p.kind === 'yoke' && from.x === p.x && ahead > 0 && ahead <= SEES && !between()) {
      if (dx) {
        p.does = 'same';
        go(p, p.x + dx, p.y);
      } else if (dy) p.does = 'stop';
      else {
        p.does = 'aside';
        if (go(p, p.x + p.side, p.y) || go(p, p.x - p.side, p.y)) continue;
        p.does = 'stop';
      }
      continue;
    }
    if (p.kind === 'douzo') {
      const meets = (ahead > 0 && ahead <= SEES) || people.some((q) => q !== p && !q.gone && q.up !== p.up && q.kind !== 'ueki' && (q.y - p.y) * d > 0 && (q.y - p.y) * d <= SEES);
      if (meets) {
        p.does = 'douzo';
        continue;
      }
    }
    if (p.kind === 'mane') {
      p.does = m === 's' ? 'stop' : dx ? 'same' : 'walk';
      if (m !== 's') go(p, p.x + dx, p.y + (dy ? d : 0));
      if (p.y < 0) p.gone = true;
      continue;
    }
    if (p.kind === 'hanashi' && !s.met?.includes(p.id) && ahead > 0 && p.x !== me.x) {
      p.does = 'walk';
      if (go(p, p.x + Math.sign(me.x - p.x), p.y)) continue;
    }
    if (!go(p, p.x, p.y + d)) {
      // 向かいの人がいて進めない「よける人」は、横へよける
      const ny = p.y + d;
      const q = people.find((o) => o !== p && !o.gone && Array.from({ length: wide(p) }, (_, i) => covers(o, p.x + i, ny)).some(Boolean));
      if (p.kind === 'yoke' && q && (q.kind === 'ueki' || q.up !== p.up) && (go(p, p.x + p.side, p.y) || go(p, p.x - p.side, p.y))) p.does = 'aside';
      else p.does = 'stop';
    }
    if (p.y < 0) p.gone = true;
  }
  for (const [i, p] of people.entries()) {
    if (p.gone || out.end) continue;
    const was = s.people[i];
    const swapped = covers(was, me.x, me.y) && covers(p, from.x, from.y);
    if (covers(p, me.x, me.y) || swapped) {
      out.end = 'bump';
      out.by = p.id;
    } else if (!s.met && p.kind === 'hanashi' && Math.abs(p.x - me.x) + Math.abs(p.y - me.y) === 1 && p.y >= me.y) {
      out.end = 'talk';
      out.by = p.id;
    }
  }
  if (!out.end && out.left <= 0) out.end = 'late';
  return out;
}

export const run = (stage, moves) => [...moves].reduce(step, begin(stage));

const key = (s) => `${s.me.x},${s.me.y}|${s.people.map((p) => (p.gone ? '-' : `${p.x},${p.y},${p.side}`)).join('|')}`;

/** いまの形から、いちばん短い道。まにあわなければ null */
export function solve(s, most = s.left) {
  let edge = [{ s: { ...s, left: 99 }, way: '' }];
  const seen = new Set([key(s)]);
  for (let n = 0; n < most && edge.length; n += 1) {
    const next = [];
    for (const e of edge)
      for (const m of 'ulrs') {
        if (!can(e.s, m)) continue;
        const t = step(e.s, m);
        if (t.end === 'ok') return e.way + m;
        if (t.end) continue;
        const k = key(t);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ s: t, way: e.way + m });
      }
    edge = next;
  }
  return null;
}

/** いま踏んでもまだまにあう歩 */
export const good = (s) => [...'ulrs'].filter((m) => can(s, m)).filter((m) => ((t) => t.end === 'ok' || (!t.end && solve(t) !== null))(step(s, m)));

/** 考えずに歩く人: 進めるなら進み、ドアの列へ寄り、だめなら横、それもだめなら待つ。 */
export function hurry(stage) {
  let s = begin(stage);
  let way = '';
  while (!s.end) {
    const to = Math.sign(s.goal - s.me.x);
    const want = s.me.y === s.h - 1 && to ? (to < 0 ? 'l' : 'r') : 'u';
    const m = [want, to <= 0 ? 'l' : 'r', to <= 0 ? 'r' : 'l', 's'].find((k) => can(s, k));
    s = step(s, m);
    way += m;
  }
  return { end: s.end, way };
}
