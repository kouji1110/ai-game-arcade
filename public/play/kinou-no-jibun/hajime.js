/*
 * はじめの3日（12月19〜21日）: 1日は朝・昼・夜の3つだけ、手札はいつも同じ4枚、1枚ずつ。
 * 「きょうの出し方が、あしたの相手になる」を、最初の1分で2回味わってから、10日間へ行く。
 * 前は、1日めの12枚を出し終わるまで、自分と戦っていることが分からなかった（第665回）。画面のことは知らない。
 */
import { FIRST_PLAN, fresh, step, wins } from './logic.js';

export const FOUR = ['tanomu', 'tsuyoku', 'dosa', 'kotowaru'];
/** 朝・昼・夜（TIMES の何番めか） */
export const HOURS = [0, 2, 4];
export const DAYS = 3;
/** 12月18日の自分。どう出しても勝てる */
export const ZERO = ['tanomu', null, 'tanomu'];

/** 1日ぶん。mine と foe は3枚（null は何もしない） */
export function fight(mine, foe) {
  let [you, him] = [fresh(), fresh()];
  mine.forEach((k, i) => {
    const r = step(you, him, k ? [k] : [], foe[i] ? [foe[i]] : [], HOURS[i]);
    [you, him] = [r.you, r.foe];
  });
  return { you, foe: him, won: wins(you, him) };
}
export const ORDERS = FOUR.flatMap((a) => FOUR.flatMap((b) => FOUR.filter((c) => a !== b && b !== c && a !== c).map((c) => [a, b, c])));
/** その相手に勝てる、ぜんぶの出し方 */
export const answers = (foe) => ORDERS.filter((o) => fight(o, foe).won);
/** 10日間の1日めの相手: いつもの日に、さいごの3枚が入る */
export const firstFoe = (three) => FIRST_PLAN.map((cards, t) => (HOURS.includes(t) ? [three[HOURS.indexOf(t)], ...cards.slice(1)] : cards.slice()));
