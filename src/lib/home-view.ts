/**
 * 見る on the home page: the four small pictures under the film. One corner each (図鑑, 実験室, だまし絵, ギャラリー), and
 * what stands in each changes every three hours, picked by the clock of the visitor: nothing is kept in the browser.
 * The works are chosen by hand, the ones worth opening from a picture alone. The first of each list is what a browser
 * without JavaScript gets. Seven of each: there are eight slots to a day, so somebody who comes at the same hour every
 * day still meets all seven (8 and 7 share no factor).
 */
export const VIEWS = {
  /** [volume, slug]: 宇宙 is '', the others are the folder of the volume under /zukan/. */
  zukan: [
    ['umi', 'kushikurage'],
    ['', 'iapetus'],
    ['umi', 'demenigisu'],
    ['mikuro', 'phage'],
    ['', 'hexagon'],
    ['umi', 'mendako'],
    ['mikuro', 'rinpun'],
  ],
  lab: ['monty-hall', 'daikon', 'gacha', 'saikoro', 'kasa', 'michi', 'senkyo'],
  damashie: ['tama', 'sankaku', 'neko', 'rouka', 'kage', 'takoyaki', 'kao'],
  /** [slug of public/art/, the line under it on a computer] */
  art: [
    ['madogawa-no-seki', '夜の飛行機の窓で明かりを1つ押すと、そこにいる人が分かります。'],
    ['mizutamari', '水たまりにだけ、いまはもうない町が映っています。'],
    ['ekimae-machiawase', '人はすまして立っています。影だけが本音で動きます。'],
    ['kumori-garasu', '指でふいた所だけ、外の通りがくっきり見えます。'],
    ['me-wo-tsuburu', '押して目をつぶっているあいだだけ、置き物が動きます。'],
    ['kirikabu', '年輪を1本なぞると、その年にあったことが読めます。'],
    ['koori-no-shita', '氷にうつった枝だけ、もう咲いています。'],
  ],
} as const;

export const VIEW_HOURS = 3;
const SLOT_MS = VIEW_HOURS * 3_600_000;
const JST_MS = 9 * 3_600_000;

/** The number of the three hours `now` falls in, counted in Japan time. */
export const viewSlot = (now: number): number => Math.floor((now + JST_MS) / SLOT_MS);

/** Which of `length` things stands in that slot. */
export const viewAt = (slot: number, length: number): number => (length > 0 ? ((slot % length) + length) % length : 0);
