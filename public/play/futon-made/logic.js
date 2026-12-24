/*
 * 息だけの決まり。画面のことは知らない。
 * 押しているあいだ吸い、はなすと吐く。道は、息の高さ b（0〜1）をそのままつないだもの。
 * 返事（un）は、吸っているときに来れば、のみこめる。声は、吐くときにしか出ないから。
 * 笑い（fu）となみだ（gu）は、吐いているときに来れば、寝息にまぎれる。
 */
export const DT = 1 / 60;
export const IN = 2.1; // 空っぽから、いっぱいまで（秒）
export const OUT = 2.6;
export const LIVES = 3;
const STUCK = 1.7; // 息が止まっていると思われるまで
const HASTY = 0.55; // これより短い息は、はあはあ
export const UP = { un: true, fu: false, gu: false };

/** 台本を、時刻のついた言葉と、上がってくるものに。 */
export function timetable(lines, lead = 3.4) {
  const says = [];
  const marks = [];
  let t = lead;
  for (const [who, text, o = {}] of lines) {
    says.push({ t, who, text, s: !!o.s });
    let end = t + Math.max(2.3, 1.3 + text.length * 0.15);
    if (o.k) {
      const at = t + Math.max(1.5, 0.8 + text.length * 0.09);
      const w = o.w ?? 0.5;
      marks.push({ t: at, k: o.k, l: o.l, w });
      end = Math.max(end, at + w / 2 + 0.9);
      for (const [d, k, l, ew = 0.5] of o.e ?? []) {
        marks.push({ t: at + d, k, l, w: ew });
        end = Math.max(end, at + d + ew / 2 + 0.7);
      }
    }
    t = end;
  }
  return { says, marks, end: t + 1 };
}

/** kind: はじめの夜。帯の中は半分より少なくても通れて、息は止まらず、3回までうたがわれてよく、はじめの話は、かならず聞ける */
export function open(table, kind = false) {
  return {
    ...table,
    marks: table.marks.map((m) => ({ ...m, good: 0, all: 0, r: 0 })),
    says: table.says.map((s) => ({ ...s, told: 0 })),
    t: 0, b: 0.15, v: 0, hold: false, since: 9, stuck: 0, hasty: 0, auto: 0,
    lives: kind ? 4 : LIVES, kind,
    slips: 0, run: 0, passed: 0, last: true, over: '', road: [0.15], events: [],
  };
}
export const rising = (w) => w.v > 0.12 && w.b < 0.985;
export const falling = (w) => w.v < -0.1 && w.b > 0.015;

/** 押す・はなす */
export function press(w, on) {
  if (w.over || w.hold === on) return;
  if (w.since < HASTY) {
    w.hasty += 1;
    if (w.hasty >= 4) {
      w.hasty = 0;
      slip(w, 'hasty');
    }
  } else if (w.since > 0.9) w.hasty = Math.max(0, w.hasty - 1);
  w.hold = on;
  w.auto = 0;
  w.since = 0;
}
function slip(w, why, mark) {
  // はじめの夜は、つづけて2つは数えない（1回のつまずきで、目がいくつもあかないように）
  if (w.kind && w.why && w.t - w.why.t < 3) {
    w.last = false;
    w.stuck = Math.min(0, w.stuck);
    return;
  }
  w.slips += 1;
  w.run = 0;
  w.last = false;
  w.why = { why, mark, t: w.t };
  w.events.push({ k: 'slip', why, mark });
  if (w.slips >= w.lives) {
    w.over = 'caught';
    w.events.push({ k: 'over' });
  }
}
/** 息だけを1コマ進める（練習でも使う） */
export function breathe(w) {
  // はじめの夜は、いっぱい・からっぽのままでいると、体がかってに息をする
  if (w.kind && w.stuck > 0.45) {
    w.auto = w.b > 0.5 ? -1 : 1;
    w.stuck = 0;
  }
  const to = (w.auto ? w.auto > 0 : w.hold) ? 1 / IN : -1 / OUT;
  w.v += (to - w.v) * Math.min(1, DT / 0.09);
  w.b += w.v * DT;
  if (w.b >= 1 || w.b <= 0) {
    w.b = Math.min(1, Math.max(0, w.b));
    if (w.b > 0 === w.v > 0) w.v = 0;
  }
  w.since += DT;
  w.stuck = rising(w) || falling(w) ? 0 : w.stuck + DT;
}
export function step(w) {
  if (w.over) return;
  w.t += DT;
  breathe(w);
  if (w.stuck > STUCK) {
    w.stuck = 0;
    slip(w, 'stuck');
    if (w.over) return;
  }
  if (Math.floor(w.t * 20) >= w.road.length) w.road.push(Math.round(w.b * 100) / 100);
  for (const m of w.marks) {
    if (m.r || w.t < m.t - m.w / 2) continue;
    if (w.t <= m.t + m.w / 2) {
      m.all += 1;
      if (UP[m.k] ? rising(w) : falling(w)) m.good += 1;
      else if (!rising(w) && !falling(w)) m.flat = (m.flat ?? 0) + 1;
      continue;
    }
    if (m.good / m.all >= (w.kind ? 0.4 : 0.6)) {
      m.r = 1;
      w.last = true;
      w.passed += 1;
      w.run += 1;
      if (w.run >= 4 && w.slips > 0) {
        w.run = 0;
        w.slips -= 1;
        w.events.push({ k: 'calm' });
      }
      w.events.push({ k: 'pass', mark: m });
    } else {
      m.r = -1;
      slip(w, 'mark', m);
      if (w.over) return;
    }
  }
  for (const s of w.says) {
    if (s.told || w.t < s.t) continue;
    s.told = s.s && !w.last && !(w.kind && s === w.says.find((q) => q.s)) ? -1 : 1;
    w.events.push({ k: 'say', say: s });
  }
  if (w.t >= w.end) {
    w.over = 'home';
    w.events.push({ k: 'over' });
  }
}
/** 手本の道。切りかえる時刻（guide.js）から、息の高さを 20 分の1秒ごとに。 */
export function guideRoad(turns, end) {
  const w = { b: 0.15, v: 0, hold: false, since: 0, stuck: 0 };
  const out = [w.b];
  let n = 0;
  for (let t = DT; t < end; t += DT) {
    while (n < turns.length && t >= turns[n]) {
      w.hold = !w.hold;
      n += 1;
    }
    breathe(w);
    if (Math.floor(t * 20) >= out.length) out.push(w.b);
  }
  return out;
}
/** うまくのみこんだ・にがしたところの息を、前後ごと切りとる。いちばん長く合っていたものから */
export function keepsake(w, k) {
  const m = w.marks.filter((q) => q.r > 0 && UP[q.k] === UP[k]).toSorted((a, b) => b.good / b.all - a.good / a.all)[0];
  if (!m) return null;
  const at = Math.round(m.t * 20);
  const cut = w.road.slice(Math.max(0, at - 44), at + 44);
  return cut.length > 60 ? cut : null;
}
/**
 * 先を見て、いつ切りかえるかを決める人。5秒先までの坂を頭の中で走らせて、いちばん合うものをえらぶ（テストと、手本に使う）。
 * かえすのは、いまから何秒あとに切りかえるか。
 */
const GRID = [0.75, 1.05, 1.35, 1.7, 2.05, 2.4];
export function plan(w, see = 5, slow = 0) {
  const near = w.marks.filter((m) => !m.r && m.t - m.w / 2 < w.t + see);
  const first = [0, 0.2, 0.4, 0.65, 0.9, 1.2, 1.5, 1.9, 2.3].filter((d) => w.since + d >= 0.7);
  let best = null;
  for (const a of first) for (const b of GRID) for (const c of GRID) for (const d of GRID) {
    const at = [a, a + b, a + b + c, a + b + c + d];
    let y = w.b;
    // slow: ゆったりした息をえらぶ強さ（手本の点線に使う）
    let cost = slow * [w.since + a, b, c, d].reduce((s, q) => s + Math.max(0, 2.1 - q) ** 2, 0);
    let n = 0;
    let still = 0;
    let up = w.hold;
    const hit = near.map(() => 0);
    for (let t = 0; t < Math.min(see, at[3] + 0.7); t += 0.05) {
      if (n < 4 && t >= at[n]) {
        up = !up;
        n += 1;
      }
      const was = y;
      y = Math.min(1, Math.max(0, y + (up ? 0.05 / IN : -0.05 / OUT)));
      const moves = y !== was;
      still = moves ? 0 : still + 0.05;
      if (still > 0.3) cost += still > 1.2 ? 3 : 0.12;
      near.forEach((m, i) => {
        if (Math.abs(w.t + t - m.t) <= m.w / 2 + (slow ? 0.24 : 0.1) && !(moves && up === UP[m.k])) hit[i] += 0.05;
      });
    }
    cost += hit.reduce((s, h) => s + h * 12, 0);
    if (!best || cost < best.cost - 1e-9) best = { cost, wait: a };
  }
  return best ? best.wait : 0.1;
}
