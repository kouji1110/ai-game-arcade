/*
 * 見ていないあいだの、島の時間。
 * 1万年をこえてしまってある島は、閉じているあいだも、ほんとうの1時間に1世代（100年）ずつ進む。
 * 計算は、次にひらいたときに、島の計算そのもの（evolve.js）でまとめて行う。だから、ここで見せるのは、ぜんぶ本当に起きたこと。
 * この端末の時計しか見ないので、進んでいた時計がもどったときは、そこから数えなおす。
 */
import { colorWord } from './names.js';
import { LAND } from './world.js';

export const HOUR = 3600e3;
/** いちどに進むのは、1日ぶん（2,400年）まで。それより長く来なければ、島は待っている。 */
export const MOST = 24;
/** 10万年をこえた島は、見ていないあいだは進まない（しまってある大きさが、きりなく増えないように）。 */
export const LAST = 1000;

/**
 * 島 p（{ at: さいごに進めた時刻, years: 何世代か }）は、いま、何世代ぶん待っているか。
 * at は、その分を進めたあとに、島に書いておく時刻。broken なら、時計がおかしいので、いまの時刻に書きなおす。
 */
export function since(p, now) {
  const at = p?.at;
  if (typeof at !== 'number' || !Number.isFinite(at) || at <= 0 || at > now) return { gens: 0, full: false, at: now, broken: true };
  const hours = Math.floor((now - at) / HOUR);
  const gens = Math.max(0, Math.min(hours, MOST, LAST - (Number(p.years) || 0)));
  const full = hours > MOST && gens === MOST;
  return { gens, full, at: hours > MOST ? now : at + hours * HOUR, broken: false };
}
/** gens のうち、done 世代までで見ることにしたときの、島に書いておく時刻。のこりは、次にひらいたときに進む。 */
export const partly = (time, done) => time.at - (time.gens - done) * HOUR;
/** 待っている島のうち、さいごに見たもの。run は、とちゅうの島（同じ島の続きなら、しまってあるほうは進めない）。 */
export function waiting(past, run, now) {
  const list = (Array.isArray(past) ? past : []).filter((p) => p?.id && p.id !== run?.id).map((p) => ({ p, ...since(p, now) })).filter((q) => q.gens > 0);
  return list[list.length - 1] ?? null;
}

const apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const log = (a, b) => (a > 0 && b > 0 ? Math.abs(Math.log(a / b)) : 0);
const dyed = (a, b) => (apart(a.h, b.h) / 180) * 1.4 * Math.min(1, (a.s + b.s) * 0.8) + Math.abs(a.l - b.l);
/** 2ひきの、見た目と動きのちがい。 */
export const unlike = (a, b) => log(a.h, b.h) * 1.4 + log(a.w, b.w) * 1.1 + Math.abs(a.strokes.length - b.strokes.length) * 0.3 + log(a.thick, b.thick) * 0.7 + log(a.mass, b.mass) * 0.5
  + dyed(a.tone, b.tone) + Math.min(1, Math.abs(a.v - b.v) / 2) * 0.3 + (a.fang > 0.35 === b.fang > 0.35 ? 0 : 0.8);

/** 暗くても、あざやかなら、クロではなく、その色で呼ぶ。 */
const color = (tone) => colorWord(tone.s > 0.45 ? { ...tone, l: Math.max(0.3, tone.l) } : tone);
const place = (home) => LAND[home].name.replace('吹きあげ', '');
const m = (v) => `${(v / 100).toFixed(1)}m`;
/** 変わったところを、大きい順に3つまで。[なに, 前, 後]。 */
export function changes(a, b) {
  const rows = [
    [log(a.h, b.h) * 1.4, '背', m(a.h), m(b.h)],
    [log(a.w, b.w) * 1.2, '長さ', m(a.w), m(b.w)],
    [log(a.mass, b.mass), '重さ', `${Math.round(a.mass)}kg`, `${Math.round(b.mass)}kg`],
    [Math.abs(a.strokes.length - b.strokes.length) * 0.4, '線', `${a.strokes.length}本`, `${b.strokes.length}本`],
    [Math.abs(a.v - b.v) * 0.9, '1秒に進む', m(a.v * 100), m(b.v * 100)],
    [dyed(a.tone, b.tone) * 1.5, '色', color(a.tone), color(b.tone)],
    [a.home === b.home ? 0 : 1.2, 'くらす所', place(a.home), place(b.home)],
    [a.fang > 0.35 === b.fang > 0.35 ? 0 : 2, 'きば', a.fang > 0.35 ? 'ある' : 'ない', b.fang > 0.35 ? 'ある' : 'ない'],
  ];
  return rows.filter(([k, , p, q]) => k > 0.12 && p !== q).sort((p, q) => q[0] - p[0]).slice(0, 3).map(([, ...row]) => row);
}

/**
 * 島を出たとき（gen0。年表は from 行めまで）から今までに、何があったか。isl は、進めおわった島。
 * most: いちばん姿が変わった1ぴき（生まれたばかりの子は、次の世代まで生きるか分からないので、ほかにいなければ）。
 * line は、島を出たときに本当にそこにいた先祖から、いまの子まで。
 */
export function awayStory(isl, gen0, from = 0) {
  const folk = [...isl.folk.values()];
  const back = (q) => {
    const line = [q];
    while (line[0].gen > gen0 && isl.book.get(line[0].mom)) line.unshift(isl.book.get(line[0].mom));
    return line;
  };
  const grown = folk.filter((q) => q.gen > gen0 && isl.kinds[q.kind].known).map((q) => {
    const line = back(q);
    return { kind: isl.kinds[q.kind], line, far: unlike(line[0], q), old: q.age > 0 };
  }).sort((a, b) => Number(b.old) - Number(a.old) || b.far - a.far || a.line.at(-1).id - b.line.at(-1).id);
  const most = grown[0] ?? null;
  const known = isl.kinds.filter((k) => k.known);
  return {
    years: isl.gen - gen0,
    most: most && { ...most, rows: changes(most.line[0], most.line.at(-1)) },
    born: known.filter((k) => k.alive && k.found > gen0).sort((a, b) => b.alive - a.alive),
    lost: known.filter((k) => !k.alive && k.died > gen0 && k.found <= gen0),
    // 島を出たあとに生まれて、もどる前に、いなくなった
    missed: known.filter((k) => !k.alive && k.died > gen0 && k.found > gen0),
    lines: isl.lines.slice(from),
  };
}
