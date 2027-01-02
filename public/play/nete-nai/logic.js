/* 寝てないって言ってる: 決まりだけ。画面のことは何も知らない。時刻は0時からの分。 */
import { LEGS } from './talk.js';

export const START = 3 * 60 + 5;
export const DAWN = 5 * 60 + 10; // 日の出
export const DRIVE = 18; // 1区間の分
export const NAP = 15; // 自分たちで寄って寝る
export const LONG_NAP = 30; // 3回ふらついたら、ここまで
export const BUMPS = 3;
export const KM = 20; // 1区間の道のり
export const PARKS = ['小麦', '夜長', '月見台', '白波'];

export function rng(seed) {
  let a = (seed * 48271 + 11) % 2147483647 || 1;
  return () => ((a = (a * 48271) % 2147483647) / 2147483647);
}
export const begin = (seed, first = false) => ({ seed, first, rnd: rng(seed), leg: 0, clock: START, sleepy: 22, bumps: 0, dreams: 0, caught: 0, wrong: 0, naps: 0, forced: 0, said: [], over: false });

/** この区間の話。夢になる行は、眠いほど多い。はじめての人の1つめの夢は、いちばん変なもの */
export function plan(st) {
  const lines = LEGS[st.leg].map(([a, ok, zz, back]) => ({ a, b: ok, ok, zz, back, dream: false }));
  const can = lines.filter((l) => l.zz);
  const want = Math.min(can.length - 1, Math.max(2, Math.round(1.4 + st.sleepy / 22)));
  // 本当の話ばかり4つ以上つづかないように、えらびなおす
  const still = (picked) => lines.reduce(([run, most], l) => { const n = picked.includes(l) ? 0 : run + 1; return [n, Math.max(most, n)]; }, [0, 0])[1];
  let picked = [];
  for (let n = 0; n < 24 && (!picked.length || still(picked) > 3); n++) {
    const pool = [...can];
    picked = st.first && st.leg === 0 ? [pool.shift()] : [];
    while (picked.length < want) picked.push(pool.splice(Math.floor(st.rnd() * pool.length), 1)[0]);
  }
  for (const l of picked) Object.assign(l, { dream: true, b: l.zz });
  // 目は、はじめの2区間だけ正直。3つめからは、目をとじて本当の話もする。4つめからは、目をあけたまま寝る
  for (const l of lines) l.shut = l.dream ? !(st.leg >= 3 && st.rnd() < 0.6) : st.leg >= 2 && st.rnd() < 0.3;
  return lines;
}
/** 話の途中で「起きて！」を押した。into: 夢のつづきに入って何文字めか */
export function shout(st, line, into) {
  if (line.dream && into > 0) {
    st.caught++;
    st.dreams++;
    st.said.push(line.a + line.b);
    st.sleepy = Math.max(8, st.sleepy - 4);
    return 'caught';
  }
  st.wrong++;
  st.sleepy += 5; // へそを曲げて、だまる。だまると眠い
  return 'wrong';
}
/** 夢のまま話が終わった。白線のでこぼこをふんで、車がふるえる */
export function bump(st, line) {
  st.dreams++;
  st.bumps++;
  st.said.push(line.a + line.b);
  st.sleepy += 7;
  return st.bumps >= BUMPS;
}
export const forcedNap = (st) => { st.clock += LONG_NAP; st.sleepy = 16; st.bumps = 0; st.forced++; };
export const nap = (st) => { st.clock += NAP; st.sleepy = 14; st.bumps = 0; st.naps++; };
/** 区間の終わり */
export function arrive(st) {
  st.clock += DRIVE;
  st.sleepy = Math.min(96, st.sleepy + 15);
  st.leg++;
  st.over = st.leg >= LEGS.length;
  return st.over;
}
export const spare = (st) => DAWN - (st.clock + (LEGS.length - st.leg) * DRIVE);
export const inTime = (st) => st.clock <= DAWN;
export const hm = (min) => `${Math.floor(min / 60)}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
/** 送る1行は、いちばん変な寝言。長いものほど変 */
export const best = (st) => [...st.said].sort((a, b) => b.length - a.length)[0] ?? '';
