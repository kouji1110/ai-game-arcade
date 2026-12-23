// 7人の頭の中。0番があなた、1〜6番が相手。
// 相手は、ほかの人の正体を知らない。「だれとだれがたぬきで、だれが何の役か」の420通りを全部ならべ、
// 聞いた話・票・おかみの話で、ありえない通りを消し、あやしい通りを重くして考える。
export const N = 7;
export const YOU = 0;
/** 口をはさめる回数（1日） */
export const CHANCES = 3;

/** たぬき2匹、鼻のきく人1人、寝ずの番1人のありえる組み合わせ、全部 */
export const WORLDS = (() => {
  const out = [];
  for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) for (let s = 0; s < N; s++) for (let g = 0; g < N; g++) {
    if (s !== g && s !== a && s !== b && g !== a && g !== b) out.push({ a, b, s, g });
  }
  return out;
})();
const isT = (w, x) => w.a === x || w.b === x;
const partner = (w, x) => (w.a === x ? w.b : w.a);

/** その通りだったとき、このできごとは、どれくらいありそうか */
export function weight(e, w) {
  const t = e.s !== undefined && isT(w, e.s);
  const xt = e.x !== undefined && e.x !== null && isT(w, e.x);
  const pal = t && e.x !== e.s && xt;
  switch (e.k) {
    case 'clue': {
      const n = e.set.filter((x) => isT(w, x)).length;
      return (e.how === 'one' ? n === 1 : e.how === 'trio' ? n >= 1 : n <= 1) ? 1 : 0;
    }
    case 'bath': return xt === e.t ? 1 : 0;
    case 'night': return xt ? 0 : 1;
    case 'nose': {
      if (w.s === e.s) return e.res.every((r) => isT(w, r.x) === r.t) ? 1 : 0.002;
      if (!t) return 0.01;
      return e.res.reduce((p, r) => p * (isT(w, r.x) ? (r.t ? 0.15 : 1.3) : 1), e.first ? 0.16 : 0.9);
    }
    case 'watch': return w.g === e.s ? 1 : t ? 0.25 : 0.03;
    case 'suspect': return t ? (pal ? 0.45 : 1.1) : xt ? 1.28 : 0.92;
    case 'trust': return t ? (pal ? 1.5 : 0.92) : xt ? 0.78 : 1.08;
    case 'vote': return t ? (pal ? 0.4 : 1.12) : xt ? 1.2 : 0.95;
    case 'wrong': return t ? 1.35 : 0.9;
    case 'right': return t ? 0.55 : 1.15;
    case 'spared': return t ? 1.55 : 0.85;
    case 'cover': return t ? 1.9 : 0.75;
    case 'flip': return t ? 1.5 : 0.85;
    case 'quiet': return t ? 1.35 : 0.92;
    case 'hunt': return xt ? 1.35 : 0.9;
    default: return 1;
  }
}
/** だれもが必ず頭に入れるもの。ほかは、聞きのがすことがある */
const HARD = new Set(['clue', 'bath', 'night', 'nose', 'watch']);

export function rngOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** つり合いを決める数。tests/yoyaku-gomei.test.ts が、勝つ割合を見る */
export const TUNE = { sway: 0.65, rival: 0.45, bluff: 0.22, shy: 0.45, clue1: 4, pal: 0.6, apart: 1.5, guard: 0.6, dull: 0.7, sure: 0.92,
  /** あなたがたぬきのとき、相手は少しぼんやりしている */
  easySway: 1, easyDull: 0.4 };

/** 6人の性格: 話をよく聞くか、票を見ているか、声の大きさ、思いこみの強さ */
export const MINDS = [
  { talk: 1, vote: 1, loud: 1, bias: 0 },
  { talk: 0.45, vote: 0.75, loud: 1, bias: 0.35 },
  { talk: 0.95, vote: 0.35, loud: 1.5, bias: 0.3 },
  { talk: 0.5, vote: 0.5, loud: 1.1, bias: 0.25 },
  { talk: 0.9, vote: 0.95, loud: 0.8, bias: 0.05 },
  { talk: 0.75, vote: 0.9, loud: 0.6, bias: 0.15 },
  { talk: 0.7, vote: 0.6, loud: 0.8, bias: 0.3 },
];

export function newGame({ seed = 1, want = 'any', place = 'ryokan', minds = MINDS } = {}) {
  const rnd = rngOf(seed);
  const roles = shuffle(['tanuki', 'tanuki', 'nose', 'watch', 'plain', 'plain', 'plain'], rnd);
  if (want !== 'any') {
    const ok = (r) => (want === 'tanuki' ? r === 'tanuki' : r !== 'tanuki');
    if (!ok(roles[YOU])) {
      const pool = roles.flatMap((r, i) => (i && ok(r) ? [i] : []));
      const j = pool[Math.floor(rnd() * pool.length)];
      [roles[YOU], roles[j]] = [roles[j], roles[YOU]];
    }
  }
  const g = {
    seed, rnd, roles, place, minds, easy: roles[YOU] === 'tanuki', alive: Array(N).fill(true), day: 1, ev: [], log: [], mood: [],
    /** 鼻のきく人がかいだもの、番をした相手 */
    sniffed: [], watched: [], att: Array.from({ length: N }, () => []),
    bias: minds.map((m) => Array.from({ length: N }, () => Math.exp((rnd() + rnd() - 1) * m.bias * 1.6))),
    fake: Array(N).fill(false), said: Array.from({ length: N }, () => new Set()), chat: Array(N).fill(false), cited: {}, over: null, how: Array(N).fill(''),
  };
  return g;
}
export const shuffle = (list, rnd) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
export const living = (g) => g.alive.flatMap((a, i) => (a ? [i] : []));
export const tanukis = (g) => g.roles.flatMap((r, i) => (r === 'tanuki' ? [i] : []));
export const roleHolder = (g, role) => g.roles.indexOf(role);

/** できごとを足す。聞きのがした人には、軽くしかひびかない */
export function add(g, e) {
  e.id = g.ev.length;
  e.day = g.day;
  g.ev.push(e);
  for (let i = 0; i < N; i++) {
    const care = ['vote', 'wrong', 'right', 'spared', 'flip'].includes(e.k) ? g.minds[i].vote : g.minds[i].talk;
    g.att[i][e.id] = HARD.has(e.k) || i === YOU || g.rnd() < care ? 1 : 0.2;
  }
  return e;
}
/** 言われて気づく */
export function point(g, id, to = null) {
  if (id === null || id === undefined) return;
  for (let i = 0; i < N; i++) if (to === null || to === i) g.att[i][id] = Math.max(g.att[i][id], 1.25);
}

/**
 * i番の人が考える、それぞれの人がたぬきである確率。
 * as: 'self' 自分の役のとおり / 'mask' たぬきが人のふりをして考える / 'crowd' だれでもない目
 */
export function belief(g, i, as = 'self', skip = -1) {
  const role = g.roles[i];
  const p = Array(N).fill(0);
  let sum = 0;
  const crowd = as === 'crowd';
  const evs = [];
  for (const e of g.ev) {
    if (e.id === skip) continue;
    const hard = HARD.has(e.k);
    if (!hard && !crowd && e.s === i) continue; // 自分の言ったことは、証拠にならない
    e.w ??= WORLDS.map((w) => weight(e, w));
    evs.push([e.w, hard || crowd ? 1 : g.att[i][e.id] * (e.soft ?? 1) * (i === YOU ? 1 : g.easy ? TUNE.easyDull : TUNE.dull)]);
  }
  for (let k = 0; k < WORLDS.length; k++) {
    const w = WORLDS[k];
    if (!crowd) {
      const t = isT(w, i);
      if (as === 'mask' ? t : (role === 'tanuki') !== t) continue;
      if (as === 'self') {
        if ((role === 'nose') !== (w.s === i) || (role === 'watch') !== (w.g === i)) continue;
        if (role === 'nose' && g.sniffed.some((r) => isT(w, r.x) !== r.t)) continue;
        if (role === 'watch' && g.watched.some((r) => r.saved && isT(w, r.x))) continue;
        if (role === 'tanuki' && !g.roles.every((r, x) => (r === 'tanuki') === isT(w, x))) continue;
      }
    }
    let q = crowd ? 1 : g.bias[i][w.a] * g.bias[i][w.b];
    for (const [ws, att] of evs) { q *= att === 1 ? ws[k] : ws[k] ** att; if (!q) break; }
    if (!q) continue;
    sum += q;
    p[w.a] += q;
    p[w.b] += q;
  }
  return sum ? p.map((v) => v / sum) : p.map((_, x) => (x === i ? 0 : 2 / (N - 1)));
}
/** 相手に見せる顔で考える */
export const face = (g, i, skip) => belief(g, i, g.roles[i] === 'tanuki' ? 'mask' : 'self', skip);

/** xをあやしむ（sign=1）／信じる（sign=-1）わけを、効いている順に */
export function reasons(g, i, x, sign, { as, min = 0.006, max = 3 } = {}) {
  const look = (skip) => (as === 'crowd' ? belief(g, i, 'crowd', skip) : face(g, i, skip));
  const now = look(-1)[x];
  const seen = new Set();
  return g.ev
    .filter((e) => e.s !== i && speakable(e, x, sign))
    .map((e) => ({ e, d: (now - look(e.id)[x]) * sign }))
    .filter((r) => r.d > min)
    .sort((a, b) => b.d - a.d)
    .filter(({ e }) => { const key = `${e.k}:${e.s}:${e.x}`; if (seen.has(key)) return false; seen.add(key); return true; })
    .slice(0, max)
    .map((r) => r.e);
}
/** そのわけを、xのこととして言葉にできるか */
function speakable(e, x, sign) {
  if (sign > 0) {
    if (e.k === 'clue') return e.set.includes(x) && e.how !== 'pair';
    if (e.k === 'nose') return e.s === x || e.res.some((r) => r.x === x && r.t);
    if (e.k === 'suspect' || e.k === 'vote') return e.x === x || (e.s === x && !e.open);
    if (e.k === 'hunt') return e.x === x;
    return ['wrong', 'spared', 'cover', 'flip', 'quiet'].includes(e.k) && e.s === x;
  }
  if (e.k === 'nose') return e.s === x || e.res.some((r) => r.x === x && !r.t);
  if (e.k === 'clue') return e.how === 'one' && !e.set.includes(x);
  if (e.k === 'watch') return e.s === x;
  if (e.k === 'trust') return e.x === x;
  return e.k === 'right' && e.s === x;
}

/* ---------- 話す ---------- */
const best = (p, ok) => p.reduce((m, v, x) => (ok(x) && (m < 0 || v > p[m]) ? x : m), -1);
const claims = (g) => g.ev.filter((e) => e.k === 'nose' && e.first);
export const claimers = (g) => claims(g).map((e) => e.s);
/** そのときの、みんな（相手だけ）のうたがい */
export function crowdOn(g) {
  const cpu = living(g).filter((i) => i !== YOU);
  const all = cpu.map((i) => [i, face(g, i)]);
  return Array.from({ length: N }, (_, x) => {
    const from = all.filter(([i]) => i !== x);
    return from.length ? from.reduce((s, [, p]) => s + p[x], 0) / from.length : 0;
  });
}

/** 1行を記録する。th は、そのとき本当に思っていたこと */
function line(g, o) {
  const tan = g.roles[o.s] === 'tanuki';
  const lie = tan && !['chat', 'unsure', 'askyou'].includes(o.act);
  if (o.s !== YOU) o.tic = g.rnd() < (lie ? 0.52 : 0.12) ? 2 : g.rnd() < 0.55 ? (g.rnd() < 0.5 ? 0 : 1) : -1;
  o.lie = lie;
  o.day = g.day;
  o.v = Math.floor(g.rnd() * 60);
  const p = belief(g, o.s, tan ? 'mask' : 'self');
  const top = best(p, (x) => x !== o.s && g.alive[x]);
  o.th = { top, p: p[top], why: o.why ?? '', pal: tan ? tanukis(g).find((x) => x !== o.s) : null };
  o.mood = crowdOn(g);
  g.log.push(o);
  return o;
}

/** たぬきの目あて: 人のふりで見てあやしい人。なかまは、なるべく言わない */
function mark(g, i) {
  const p = face(g, i);
  if (g.roles[i] !== 'tanuki') return { x: best(p, (x) => x !== i && g.alive[x]), p, why: '' };
  const pal = tanukis(g).find((x) => x !== i);
  const heat = belief(g, i, 'crowd');
  const sunk = g.alive[pal] && heat[pal] > 0.72;
  const score = p.map((v, x) => v + (x === pal ? (sunk ? 0.05 : -TUNE.pal) : 0.08) + g.rnd() * 0.08);
  const x = best(score, (y) => y !== i && g.alive[y]);
  return { x, p, why: x === pal ? 'bus' : 'push' };
}
const fresh = (g, i, key) => !g.said[i].has(key);
const note = (g, i, key) => g.said[i].add(key);

function suspectLine(g, i, { x, why }, extra = {}) {
  const rs = reasons(g, i, x, 1).filter((e) => fresh(g, i, `r${x}:${e.id}`));
  const r = rs[0] ?? null;
  note(g, i, `s${g.day}:${x}`);
  // 新しいわけがなくて、前にも言っていたら、くり返すだけ
  if (!r && !fresh(g, i, `any${x}`)) {
    const e = add(g, { k: 'suspect', s: i, x, soft: 0.6 });
    return line(g, { s: i, act: 'still', x, e: e.id, why, ...extra });
  }
  note(g, i, `any${x}`);
  // もう今日だれかが言ったわけなら、その人に「同じ」と言う
  const key = r && `${g.day}:${x}:${r.id}`;
  const first = key && g.cited[key];
  if (r) { note(g, i, `r${x}:${r.id}`); point(g, r.id); g.cited[key] ??= i; }
  const e = add(g, { k: 'suspect', s: i, x, ...(r ? {} : { soft: 0.6 }) });
  return line(g, { s: i, act: first && first !== i && first !== x ? 'agree' : 'suspect', y: first, x, r: r?.id ?? null, e: e.id, why, ...extra });
}
function trustLine(g, i, x, why = '') {
  const r = reasons(g, i, x, -1)[0] ?? null;
  note(g, i, `t${g.day}:${x}`);
  if (r) point(g, r.id);
  const e = add(g, { k: 'trust', s: i, x });
  return line(g, { s: i, act: 'trust', x, r: r?.id ?? null, e: e.id, why });
}
/** 鼻がきくと名のる。まだ言っていない結果だけを言う */
export function claimNose(g, i, res) {
  const told = g.ev.filter((e) => e.k === 'nose' && e.s === i);
  const e = add(g, { k: 'nose', s: i, res, first: !told.length });
  return line(g, { s: i, act: told.length ? 'nose2' : 'nose', res, e: e.id, why: g.roles[i] === 'tanuki' ? 'fake' : '' });
}
/** たぬきのうその結果: 人のふりで見てあやしい人をたぬきと言うか、だれかを人と言う */
function fakeResult(g, i) {
  const pal = tanukis(g).find((x) => x !== i);
  const told = new Set(g.ev.filter((e) => e.k === 'nose' && e.s === i).flatMap((e) => e.res.map((r) => r.x)));
  const p = belief(g, i, 'crowd');
  const others = living(g).filter((x) => x !== i && !told.has(x));
  if (!others.length) return null;
  const rival = claimers(g).find((x) => x !== i && g.alive[x] && !told.has(x));
  if (rival !== undefined && g.rnd() < 0.5) return { x: rival, t: true };
  const humans = others.filter((x) => x !== pal);
  if (humans.length && g.rnd() < 0.55) return { x: humans.toSorted((a, b) => p[b] - p[a])[0], t: true };
  if (others.includes(pal) && g.rnd() < 0.5) return { x: pal, t: false };
  return { x: pick(humans.length ? humans : others, g.rnd), t: false };
}

/** 次に話す人が、いま言うこと。1行ぶんの記録を返す */
export function speak(g, i) {
  const role = g.roles[i];
  const heat = belief(g, i, 'crowd');
  const rnd = g.rnd;
  const mine = g.ev.filter((e) => e.k === 'nose' && e.s === i);
  const rivals = claimers(g).filter((x) => x !== i);
  // 鼻のきく人
  if (role === 'nose') {
    const told = new Set(mine.flatMap((e) => e.res.map((r) => r.x)));
    const news = g.sniffed.filter((r) => !told.has(r.x) && g.alive[r.x]);
    const hit = news.some((r) => r.t);
    if (news.length && (mine.length || hit && rnd() < TUNE.shy || rivals.length || heat[i] > 0.45 || g.day >= 2 && rnd() < TUNE.shy)) return claimNose(g, i, news);
  }
  if (role === 'tanuki') {
    const pal = tanukis(g).find((x) => x !== i);
    const named = g.ev.some((e) => e.k === 'nose' && e.res.some((r) => r.x === i && r.t));
    if (mine.length && !mine.some((e) => e.day === g.day)) { const r = fakeResult(g, i); if (r) return claimNose(g, i, [r]); }
    if (!mine.length && !claimers(g).includes(pal) && (named && rnd() < 0.7 || rivals.length === 1 && rnd() < TUNE.rival || !rivals.length && rnd() < TUNE.bluff * (g.day > 1 ? 1 : 0.5))) {
      const r = fakeResult(g, i);
      const first = named ? { x: rivals[0], t: true } : r;
      if (first && first.x !== undefined && g.alive[first.x]) return claimNose(g, i, [first]);
    }
  }
  if (role === 'watch' && fresh(g, i, 'watch') && g.watched.length && (heat[i] > 0.5 || g.watched.some((r) => r.saved) && rnd() < 0.3)) {
    note(g, i, 'watch');
    const e = add(g, { k: 'watch', s: i });
    const last = g.watched.at(-1);
    return line(g, { s: i, act: 'watch', x: last.x, saved: last.saved, e: e.id });
  }
  // うたがわれたら、言いかえす
  const hits = g.ev.filter((e) => e.day === g.day && (e.k === 'suspect' && e.x === i || e.k === 'nose' && e.res.some((r) => r.x === i && r.t)));
  if (hits.length && fresh(g, i, `d${g.day}`) && rnd() < 0.85) {
    note(g, i, `d${g.day}`);
    return line(g, { s: i, act: 'defend', x: hits.at(-1).s, why: role === 'tanuki' ? 'cornered' : '' });
  }
  // 名のった人のことを、信じるか
  const c = claims(g).at(-1);
  if (c && c.s !== i && c.day === g.day && g.alive[c.s] && fresh(g, i, `c${c.id}`) && rnd() < 0.5) {
    note(g, i, `c${c.id}`);
    const p = face(g, i)[c.s];
    const pal = role === 'tanuki' && g.roles[c.s] === 'tanuki';
    if (p < 0.3 || pal) { add(g, { k: 'trust', s: i, x: c.s }); return line(g, { s: i, act: 'believe', x: c.s, why: pal ? 'pal' : '' }); }
    if (p > 0.45) { add(g, { k: 'suspect', s: i, x: c.s, soft: 0.7 }); return line(g, { s: i, act: 'doubt', x: c.s, why: role === 'tanuki' ? 'push' : '' }); }
  }
  if (g.day === 1 && !g.chat[i] && rnd() < 0.42) { g.chat[i] = true; return line(g, { s: i, act: 'chat' }); }
  // なかまを、さりげなくかばう
  if (role === 'tanuki') {
    const pal = tanukis(g).find((x) => x !== i);
    if (g.alive[pal] && heat[pal] > 0.4 && heat[pal] < 0.72 && fresh(g, i, 'cover') && rnd() < 0.3) { note(g, i, 'cover'); return trustLine(g, i, pal, 'cover'); }
  }
  const m = mark(g, i);
  const flat = m.p[m.x] < 0.4 && !reasons(g, i, m.x, 1).length;
  if (fresh(g, i, `s${g.day}:${m.x}`) && !flat) return suspectLine(g, i, m);
  const low = m.p.map((v) => -v);
  const y = best(low, (x) => x !== i && g.alive[x] && fresh(g, i, `t${g.day}:${x}`) && (role !== 'tanuki' || g.roles[x] !== 'tanuki'));
  if (y >= 0 && m.p[y] < 0.24 && rnd() < 0.6) return trustLine(g, i, y);
  if (!fresh(g, i, `s${g.day}:${m.x}`)) return line(g, { s: i, act: 'still', x: m.x, why: m.why });
  return line(g, { s: i, act: 'unsure', x: m.x });
}

/** その日、話す順番 */
export function order(g) {
  const cpu = living(g).filter((i) => i !== YOU);
  const key = () => new Map(cpu.map((i) => [i, g.rnd() ** (1 / g.minds[i].loud)]));
  const round = () => { const k = key(); return cpu.toSorted((a, b) => k.get(b) - k.get(a)); };
  const one = round();
  const two = round();
  if (two[0] === one.at(-1) && two.length > 1) two.push(two.shift());
  return [...one, ...two.slice(0, Math.max(2, two.length - 2))];
}

/* ---------- あなたが話す ---------- */
/** いちばん心が動いた人が、一言返す。動かなければ、そう言う */
function reaction(g, before, x, sign) {
  const cpu = living(g).filter((i) => i !== YOU && i !== x);
  if (!cpu.length) return null;
  const moved = cpu.map((i) => ({ i, d: (face(g, i)[x] - before.get(i)[x]) * sign })).toSorted((a, b) => b.d - a.d);
  const top = moved[0];
  if (top.d > 0.05) return line(g, { s: top.i, act: 'moved', x });
  const same = moved.map((m) => ({ i: m.i, p: face(g, m.i)[x] })).find((m) => (sign > 0 ? m.p > 0.5 : m.p < 0.2));
  return line(g, { s: same ? same.i : top.i, act: same ? 'same' : 'unmoved', x });
}
const heads = (g) => new Map(living(g).filter((i) => i !== YOU).map((i) => [i, face(g, i)]));
export function youSuspect(g, x, r) {
  const before = heads(g);
  if (r !== null) point(g, r);
  const e = add(g, { k: 'suspect', s: YOU, x, ...(r === null ? { soft: 0.6 } : { soft: 1.2 }) });
  const out = [line(g, { s: YOU, act: 'suspect', x, r, e: e.id })];
  note(g, YOU, `s${g.day}`);
  const re = reaction(g, before, x, 1);
  return re ? [...out, re] : out;
}
export function youTrust(g, x, r) {
  const before = heads(g);
  if (r !== null) point(g, r);
  const e = add(g, { k: 'trust', s: YOU, x, ...(r === null ? { soft: 0.6 } : { soft: 1.2 }) });
  const out = [line(g, { s: YOU, act: 'trust', x, r, e: e.id })];
  note(g, YOU, `s${g.day}`);
  const re = reaction(g, before, x, -1);
  return re ? [...out, re] : out;
}
export function youAsk(g, x) {
  const out = [line(g, { s: YOU, act: 'ask', x })];
  note(g, YOU, `s${g.day}`);
  const m = mark(g, x);
  if (m.p[m.x] < 0.36 && !reasons(g, x, m.x, 1).length) return [...out, line(g, { s: x, act: 'unsure', x: m.x })];
  return [...out, suspectLine(g, x, m)];
}
export function youClaim(g, res) { note(g, YOU, `s${g.day}`); return [claimNose(g, YOU, res)]; }
export function youWatch(g) {
  note(g, YOU, `s${g.day}`); note(g, YOU, 'watch');
  const last = g.watched.at(-1);
  const e = add(g, { k: 'watch', s: YOU });
  return [line(g, { s: YOU, act: 'watch', x: last?.x ?? null, saved: last?.saved ?? false, e: e.id })];
}

/* ---------- 票とお風呂 ---------- */
export function voteOf(g, i, among = null) {
  const ok = (x) => x !== i && g.alive[x] && (!among || among.includes(x));
  const p = face(g, i);
  if (g.roles[i] !== 'tanuki') return best(p.map((v) => (v > TUNE.sure ? v + 1 : v + g.rnd() * (g.easy ? TUNE.easySway : TUNE.sway))), ok);
  // たぬきは、票の集まりそうな人に、2匹でそろえる（そろうこと自体が、手がかりになる）
  const pal = tanukis(g).find((x) => x !== i);
  const heat = belief(g, i, 'crowd');
  const talk = heat.map((v) => v * 1.5);
  for (const e of g.ev) if (e.day === g.day && e.k === 'suspect' && e.s !== i && e.s !== pal) talk[e.x] += 1;
  const lost = living(g).length > 5 && heat[pal] > 0.8 && (!among || among.includes(pal));
  if (lost && ok(pal)) return pal;
  return best(talk.map((v, x) => v - (x === pal ? 99 : 0) - (living(g).length > 5 ? g.rnd() * TUNE.apart : 0)), ok);
}
/** votes: {だれ: だれに}。いちばん多い人（同じ数なら何人か）を返す */
export function count(votes) {
  const n = {};
  for (const x of Object.values(votes)) n[x] = (n[x] ?? 0) + 1;
  const max = Math.max(...Object.values(n));
  return { n, top: Object.keys(n).filter((x) => n[x] === max).map(Number) };
}
/** 票を開ける。yours は、あなたの票（いなければ null） */
export function vote(g, yours, among = null) {
  const votes = {};
  for (const i of living(g)) votes[i] = i === YOU ? yours : voteOf(g, i, among);
  for (const [s, x] of Object.entries(votes)) {
    const i = Number(s);
    add(g, { k: 'vote', s: i, x, ...(among ? { soft: 0.5 } : {}) });
    if (g.ev.some((e) => e.day === g.day && e.k === 'trust' && e.s === i && e.x === x)) add(g, { k: 'flip', s: i, x });
  }
  return { votes, ...count(votes) };
}
/** お湯に入れる。たぬきなら、しっぽがうく */
export function bathe(g, x, votes) {
  const t = g.roles[x] === 'tanuki';
  g.alive[x] = false;
  g.how[x] = 'bath';
  add(g, { k: 'bath', x, t });
  for (const [s, y] of Object.entries(votes)) {
    const i = Number(s);
    if (i === x) continue;
    if (y === x) add(g, { k: t ? 'right' : 'wrong', s: i, x });
    else if (t) add(g, { k: 'spared', s: i, x });
  }
  if (t) for (const e of g.ev.filter((v) => v.k === 'trust' && v.x === x && g.alive[v.s])) if (!g.ev.some((v) => v.k === 'cover' && v.s === e.s && v.x === x)) add(g, { k: 'cover', s: e.s, x });
  check(g);
  return t;
}
export function check(g) {
  const t = tanukis(g).filter((x) => g.alive[x]).length;
  const h = living(g).length - t;
  g.over = t === 0 ? 'people' : t >= h ? 'tanuki' : null;
  return g.over;
}

/* ---------- 夜 ---------- */
export function sniffTarget(g, i) {
  const p = belief(g, i);
  const done = new Set(g.sniffed.map((r) => r.x));
  return best(p.map((v) => v + g.rnd() * 0.1), (x) => x !== i && g.alive[x] && !done.has(x));
}
export function sniff(g, x) {
  const r = { x, t: g.roles[x] === 'tanuki', day: g.day };
  g.sniffed.push(r);
  return r;
}
export function watchTarget(g, i) {
  const p = belief(g, i);
  const c = claimers(g).filter((x) => x !== i && g.alive[x] && p[x] < 0.5);
  if (c.length && g.rnd() < TUNE.guard) return c[0];
  return best(p.map((v) => -v + g.rnd() * 0.3), (x) => x !== i && g.alive[x]);
}
/** たぬきがねらう人 */
export function huntTarget(g) {
  const ts = tanukis(g).filter((x) => g.alive[x]);
  const p = belief(g, ts[0], 'crowd');
  const score = p.map((v, x) => {
    if (!g.alive[x] || ts.includes(x) || (x === YOU && g.day === 1)) return -1;
    let s = (1 - v) + g.rnd() * 0.7;
    if (claimers(g).includes(x)) s += 1.1 * (1 - v);
    if (g.ev.some((e) => e.k === 'watch' && e.s === x)) s += 0.5;
    s += 0.35 * g.ev.filter((e) => ['suspect', 'vote'].includes(e.k) && e.s === x && ts.includes(e.x)).length;
    return s;
  });
  return best(score, (x) => score[x] >= 0);
}
/** 夜を1つ進める。you: あなたが選んだ相手（役がなければ null） */
export function night(g, you = null) {
  const holds = (role) => { const i = roleHolder(g, role); return g.alive[i] ? i : -1; };
  const meTan = g.roles[YOU] === 'tanuki' && g.alive[YOU];
  const target = meTan && you !== null ? you : huntTarget(g);
  const watcher = holds('watch');
  const nose = holds('nose');
  let guard = null;
  if (watcher >= 0) { guard = watcher === YOU ? you : watchTarget(g, watcher); }
  let found = null;
  if (nose >= 0) { const x = nose === YOU ? you : sniffTarget(g, nose); if (x !== null && x >= 0) found = sniff(g, x); }
  const saved = guard !== null && guard === target;
  if (guard !== null) g.watched.push({ x: guard, saved, day: g.day });
  g.day += 1;
  if (!saved) {
    g.alive[target] = false;
    g.how[target] = 'night';
    add(g, { k: 'night', x: target });
    const hated = new Set(g.ev.filter((e) => ['suspect', 'vote'].includes(e.k) && e.s === target && g.alive[e.x]).map((e) => e.x));
    for (const x of hated) add(g, { k: 'hunt', y: target, x });
  }
  for (const i of living(g)) if (i === YOU && g.day > 1 && !g.said[YOU].has(`s${g.day - 1}`)) add(g, { k: 'quiet', s: i });
  check(g);
  return { taken: saved ? null : target, saved, guard, found, target };
}
/** 最初の夜（きのう）、鼻のきく人は1人だけかいでいる */
export function firstNight(g, you = null) {
  const i = roleHolder(g, 'nose');
  if (i === YOU) return you === null ? null : sniff(g, you);
  return sniff(g, pick(living(g).filter((x) => x !== i), g.rnd));
}

/* ---------- おかみの話（いつも本当） ---------- */
export function clue(g) {
  const live = living(g);
  const n = (set) => set.filter((x) => g.roles[x] === 'tanuki').length;
  const before = belief(g, 0, 'crowd');
  let bestOf = null;
  for (let k = 0; k < 40; k++) {
    const how = g.day === 1 ? 'one' : pick(live.length > 4 ? ['trio', 'pair'] : ['pair'], g.rnd);
    const set = shuffle(live, g.rnd).slice(0, how === 'one' ? TUNE.clue1 : how === 'trio' ? 3 : 2).toSorted((a, b) => a - b);
    const t = n(set);
    if (how === 'one' ? t !== 1 : how === 'trio' ? t < 1 : t > 1) continue;
    if (g.ev.some((e) => e.k === 'clue' && e.how === how && String(e.set) === String(set))) continue;
    const e = { k: 'clue', how, set };
    g.ev.push({ ...e, id: -5 });
    const after = belief(g, 0, 'crowd');
    g.ev.pop();
    const gain = after.reduce((s, v, x) => s + Math.abs(v - before[x]), 0);
    const sure = live.some((x) => after[x] > 0.86 && before[x] <= 0.86);
    const score = (sure ? -2 : 0) + Math.min(gain, 0.9) + g.rnd() * 0.25;
    if (gain > 0.04 && (!bestOf || score > bestOf.score)) bestOf = { e, score };
  }
  return bestOf ? add(g, bestOf.e) : null;
}

/** 全部を自動で進める（つよさを確かめるため）。you は、あなたのかわりに動くか */
export function autoplay(opts) {
  const g = newGame(opts);
  firstNight(g, g.roles[YOU] === 'nose' ? 1 : null);
  while (!g.over && g.day < 8) {
    clue(g);
    for (const i of order(g)) speak(g, i);
    if (g.alive[YOU]) { const p = face(g, YOU); const x = best(p, (y) => y !== YOU && g.alive[y] && (g.roles[YOU] !== 'tanuki' || g.roles[y] !== 'tanuki')); youSuspect(g, x, reasons(g, YOU, x, 1)[0]?.id ?? null); }
    const pickYou = (among) => (g.alive[YOU] ? voteOf(g, YOU, among) : null);
    const r = vote(g, pickYou(null));
    if (r.top.length === 1) bathe(g, r.top[0], r.votes);
    if (g.over) break;
    const role = g.roles[YOU];
    night(g, g.alive[YOU] ? (role === 'nose' ? sniffTarget(g, YOU) : role === 'watch' ? watchTarget(g, YOU) : role === 'tanuki' ? huntTarget(g) : null) : null);
  }
  return g;
}
