/**
 * わけのある家: the book of the house. Every state of a thing has the day it began and `why`, the earlier day that led to it
 * (null: nobody knows, or it was always so). Checked by tests/wake-no-aru-ie.test.ts.
 * Days are counted from the winter solstice: 1 is 22 December 2026, 14 is 4 January 2027.
 */
const START = Date.UTC(2026, 11, 22);
/** The number of a day by its date; December belongs to 2026. */
export const at = (month, date) => (Date.UTC(month === 12 ? 2026 : 2027, month - 1, date) - START) / 86400000 + 1;
export const dateOf = (day) => {
  const d = new Date(START + (day - 1) * 86400000);
  return { month: d.getUTCMonth() + 1, date: d.getUTCDate() };
};
const book = [
  [12, 22, '冬至。ゆずの種を欠けた茶わんにまいた。'],
  [12, 23, '朝から大雪。手袋をして雪かき。'],
  [12, 24, 'ぬれた手袋を干した。'],
  [12, 25, '手袋が片方ない。ねこは知らん顔。'],
  [12, 26, '電球が切れた。買い置きはなし。'],
  [12, 28, '電球をかえた。椅子はあとで片づける。'],
  [12, 29, 'ねこが棚の上で寝ている。'],
  [12, 30, 'かごが落ちた。空いた所に鏡もち。'],
  [12, 31, '落ちてきた毛糸で、なくした片方を編む。'],
  [1, 1, '元日。掃除は休み。'],
  [1, 2, '編めた。青と赤で1組。'],
  [1, 3, '毛糸くずを掃いたら、青いのが出てきた。'],
  [1, 4, '赤が1つあまった。茶わんの寒さよけに。'],
];
export const LINES = Object.fromEntries(book.map(([m, d, line]) => [at(m, d), line]));
export const FIRST = 1;
export const LAST = at(1, 4);
const s = (m, d, as, ...from) => ({ day: at(m, d), as, why: from.length ? at(...from) : null });
/** `thread` is the colour of the line that is drawn between the days. */
export const THINGS = {
  mado: { name: '窓', thread: 'snow', states: [s(12, 22, 'bare'), s(12, 23, 'storm'), s(12, 24, 'white')] },
  yuzu: { name: 'ゆず', thread: 'yuzu', states: [s(12, 22, 'table'), s(12, 23, 'gone')] },
  chawan: { name: '茶わん', thread: 'yuzu', states: [s(12, 22, 'sown'), s(1, 4, 'capped', 12, 22)] },
  migi: { name: '青い手袋', thread: 'ao', states: [s(12, 24, 'hung', 12, 23)] },
  ao: { name: 'もう片方の青い手袋', thread: 'ao', states: [s(12, 24, 'hung', 12, 23), s(12, 25, 'under', 12, 24), s(1, 3, 'found', 12, 25), s(1, 4, 'hung', 1, 3)] },
  denkyu: { name: '電球', thread: 'aka', states: [s(12, 22, 'on'), s(12, 26, 'off'), s(12, 28, 'on', 12, 26)] },
  isu: { name: '椅子', thread: 'aka', states: [s(12, 22, 'table'), s(12, 28, 'shelf', 12, 26), s(12, 31, 'table')] },
  neko: { name: 'ねこ', thread: 'aka', states: [s(12, 22, 'stove'), s(12, 25, 'sly'), s(12, 29, 'shelf', 12, 28), s(12, 30, 'floor', 12, 29), s(12, 31, 'stove')] },
  kago: { name: '毛糸のかご', thread: 'aka', states: [s(12, 22, 'top'), s(12, 30, 'fallen', 12, 29), s(12, 31, 'table', 12, 30)] },
  mochi: { name: '鏡もち', thread: 'aka', states: [s(12, 30, 'top', 12, 29)] },
  aka: { name: '赤い手袋', thread: 'aka', states: [s(12, 31, 'knit', 12, 30), s(1, 2, 'hung', 12, 31), s(1, 4, 'cup', 1, 2)] },
  kuzu: { name: '毛糸くず', thread: 'aka', states: [s(12, 31, 'floor', 12, 30), s(1, 3, 'gone', 12, 31)] },
  houki: { name: 'ほうき', thread: 'aka', states: [s(1, 3, 'out', 12, 31), s(1, 4, 'gone')] },
};
/** What is said where a press leads nowhere, by thing and state; the others have always been there. */
export const QUIET = {
  'denkyu off': '寿命。わけは、ここまで。',
  'mado bare': '枝だけの木。まだ雪はない。',
  'mado storm': '雪のわけは、空にある。',
  'mado white': '雪は、まだとけない。',
  'neko sly': '知らん顔。',
  'neko stove': 'ねこは、あたたかい所にいる。',
  'chawan sown': '芽が出るのは、ずっと先。',
  'yuzu table': 'おふろに入れた残りの1つ。',
};
/** Under the cupboard the glove is seen by whoever looks at the picture and by nobody in the house. */
export const UNSEEN = 'だれも、まだ気づいていない。';
/** Things of the room that never change: pressed, they only answer. */
export const ALWAYS = { stove: 'やかんの湯が、わいている。', tana: '戸の中は、皿と本。' };
/** From the end of the thread the days run forward again: every one on which something happened. */
export const onward = (day) => Object.keys(LINES).map(Number).filter((d) => d > day);
/** What a thing is on a day, or null when it is not there yet. */
export const stateOn = (id, day) => THINGS[id].states.findLast((x) => x.day <= day) ?? null;
/** What a press that leads nowhere is answered with. */
export const quiet = (id, day) => {
  const { as } = stateOn(id, day);
  return id === 'ao' && as === 'under' ? UNSEEN : (QUIET[`${id} ${as}`] ?? `${THINGS[id].name}は、前からここにある。`);
};
/** Where a press leads: the day it came to be so, or from that day on to what led to it. Null at the end of a thread. */
export function behind(id, day) {
  const now = stateOn(id, day);
  // A way out from under the cupboard, while nobody has looked there, missed the lamp (four testers of four).
  if (!now || `${id} ${now.as}` in QUIET || (now.as === 'under' && day > now.day)) return null;
  return now.day < day && now.day > FIRST ? now.day : now.why;
}
/** The lines between the days, each once: [the day, the day that led to it, the thread]. */
export const ARCS = Object.values(THINGS)
  .flatMap(({ thread, states }) => states.filter((x) => x.why).map((x) => [x.day, x.why, thread]))
  .filter(([a, b], i, all) => all.findIndex(([c, d]) => a === c && b === d) === i);
/** The line of a day: on the others nothing changed. */
export const lineOn = (day) => LINES[day] ?? '変わりなし。';
