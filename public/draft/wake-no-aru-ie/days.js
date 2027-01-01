/**
 * わけのある家: the book of the house. Every state of a thing has the day it began and `why`, the earlier day that led to it
 * (null: nobody knows, or it was always so). Checked by tests/wake-no-aru-ie.test.ts. Times are days of January 2027.
 */
export const LINES = {
  11: 'ぬれた手袋を干した。',
  12: '手袋が片方ない。ねこは知らん顔。',
  13: '電球が切れた。買い置きはなし。',
  15: '電球をかえた。椅子はあとで片づける。',
  16: 'ねこが棚の上で寝ている。',
  17: 'かごが落ちて、毛糸が床じゅう。',
  18: '落ちてきた毛糸で、なくした片方を編む。',
  20: 'できた。青と赤で1組。',
  21: '毛糸くずを掃いたら、青いのが出てきた。',
  22: '赤が1つあまった。茶わんの寒さよけに。',
};
export const FIRST = 11;
export const LAST = 22;
const s = (day, as, why) => ({ day, as, why });
export const THINGS = {
  migi: { name: '青い手袋', states: [s(11, 'hung', null)] },
  ao: { name: 'もう片方の青い手袋', states: [s(11, 'hung', null), s(12, 'under', 11), s(21, 'found', 12), s(22, 'hung', 21)] },
  denkyu: { name: '電球', states: [s(11, 'on', null), s(13, 'off', null), s(15, 'on', 13)] },
  isu: { name: '椅子', states: [s(11, 'table', null), s(15, 'shelf', 13), s(18, 'table', 15)] },
  neko: { name: 'ねこ', states: [s(11, 'stove', null), s(12, 'sly', null), s(16, 'shelf', 15), s(17, 'floor', 16), s(18, 'stove', 17)] },
  kago: { name: '毛糸のかご', states: [s(11, 'top', null), s(17, 'fallen', 16), s(18, 'table', 17)] },
  aka: { name: '赤い手袋', states: [s(18, 'knit', 17), s(20, 'hung', 18), s(22, 'cup', 20)] },
  houki: { name: 'ほうき', states: [s(21, 'out', 18), s(22, 'gone', 21)] },
  chawan: { name: '茶わん', states: [s(11, 'sill', null)] },
};
/** What is said where a press leads nowhere, by thing and state; the others have always been there. */
export const QUIET = {
  'ao under': 'だれも、まだ気づいていない。',
  'neko sly': '知らん顔。',
  'denkyu off': '寿命。わけは、ここまで。',
  'chawan sill': '欠けた茶わんに、土が入れてある。',
};
/** Things of the room that never change: pressed, they only answer. */
export const ALWAYS = { mado: '外は、ずっと雪。', stove: 'やかんの湯が、わいている。', tana: '戸の中は、皿と本。' };
/** From the end of the thread the days run forward again: every one on which something happened. */
export const onward = (day) => Object.keys(LINES).map(Number).filter((d) => d > day);
/** What a thing is on a day, or null when it is not there yet. */
export const stateOn = (id, day) => THINGS[id].states.findLast((x) => x.day <= day) ?? null;
/** Where a press leads: the day it came to be so, or from that day on to what led to it. Null at the end of a thread. */
export function behind(id, day) {
  const now = stateOn(id, day);
  // Under the cupboard it is seen by whoever looks at the picture and by nobody in the house: a way out from there missed the lamp.
  if (!now || `${id} ${now.as}` in QUIET) return null;
  return now.day < day && now.day > FIRST ? now.day : now.why;
}
/** The last day on which a line was written: on the others nothing changed. */
export const lineOn = (day) => LINES[day] ?? '変わりなし。';
