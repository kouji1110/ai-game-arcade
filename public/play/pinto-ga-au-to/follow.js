/** 撮りかた [何番めの物（マイナスなら、その目盛りの、だれもいない所）, 何秒] の列のとおりに撮る（テストと、撮りかたをさがす道具が使う。ゲームは読まない） */
import { begin, judge, place, step } from './logic.js';

const DT = 1 / 60;
export function follow(st, way) {
  let s = begin(st);
  let seconds = 0;
  for (const [i, sec] of way) {
    for (let t = 0; t < sec; t += DT) {
      s = step(st, { ...s, aim: i < 0 ? -i : place(st.things[i], s.t[i]).u }, DT);
      seconds += DT;
    }
  }
  return { state: s, result: judge(st, s), seconds };
}
