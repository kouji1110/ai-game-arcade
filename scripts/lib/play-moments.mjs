/**
 * How to get to the moment of a game that is photographed for its page (scripts/play-shots.mjs has the list of moves).
 * A game without a line here is started with its largest button and photographed three and a half seconds later: most
 * games show their first move by themselves then, and that is the picture wanted.
 * null: no picture (every picture would tell too much).
 */
const ring = (x, y, rx, ry, from = 0) => Array.from({ length: 25 }, (_, i) => [x + rx * Math.cos(from + (i * Math.PI) / 12), y + ry * Math.sin(from + (i * Math.PI) / 12)]);
/** A body on two legs, with an eye and a tail, as somebody draws it. */
const animal = [
  ['drag', ring(190, 160, 78, 52), 24],
  ['drag', [[150, 206], [146, 290], [126, 292]], 120],
  ['drag', [[226, 206], [232, 290], [212, 292]], 120],
  ['drag', [[266, 146], [300, 118], [312, 88]], 120],
  ['drag', ring(150, 142, 5, 5), 12],
];

export const MOMENTS = {
  // The class: the first promise chosen, and whom it would reach.
  iikao: { moves: [['start'], ['wait', 400], ['css', '#cards [data-k="0"][data-side="-1"]'], ['css', '.kid', 6], ['wait', 300]] },
  // The first dream of the first night, a moment after the eyes have shut.
  'nete-nai': { moves: [['start'], ['until', '割れる'], ['wait', 500]] },
  // The band is in the cut house; the second peel, where nothing is taught any more.
  katsuramuki: { store: { 'katsuramuki:tries': 3 }, moves: [['start'], ...Array.from({ length: 9 }, () => ['hold', 195, 560, 330])] },
  // The evening of the 29th: the weather after the news, a pair no wish of this evening asks for.
  terebi: { store: { 'terebi:yoru': { night: 3, tries: [], airs: ['ryouri', 'tenki', 'news', 'taisou', 'jidai'], ends: [] } }, moves: [['start'], ['wait', 400], ['css', '[data-ch="news"]'], ['wait', 3500], ['css', '[data-ch="tenki"]'], ['wait', 6500]] },
  // The first day: the customer has got a chair out of an ice cream; the egg is chosen, its letters stand in the sights.
  // Tuesday: the goldfish has just become the manager, as the description says.
  'suberu-koto-ni': { store: { 'suberu-koto-ni:kami': { s: { day: 1, put: { inai: 'T' }, gone: [], sold: {}, week: [{ boss: null, away: true, trick: 'inai', put: { inai: 'T' } }] }, seen: [], slips: 0, ended: 0 } }, moves: [['start'], ['wait', 500], ['css', '.words [data-w=tencho]'], ['wait', 200], ['css', '#kamiTap [data-k=K]'], ['wait', 500]] },
  'tamago-mago': { moves: [['start'], ['wait', 400], ['css', '#uTana .shina:nth-child(1)'], ['css', '.tama:nth-child(1)'], ['wait', 500], ['css', '.hito:nth-child(1)'], ['wait', 300], ['css', '#uTana .shina:nth-child(2)'], ['wait', 300]] },
  'super-sniper': { moves: [['start'], ['wait', 500], ['css', '.word:nth-child(2)'], ['css', '.o[data-id="sniper"]'], ['wait', 900]] },
  // The rehearsal of the first talk is over; its script stands there with the answer that belongs to another question.
  'genba-no-mori': { store: { 'genba-no-mori:kiroku': { asks: {}, best: 0, shade: false, talk: { calls: { 0: 0 }, heard: ['0:20'] } } }, moves: [['start'], ['wait', 800]] },
  // Noon of the first day: 弟 has left a step in the tape, and it is just being pulled past it.
  'tape-no-hashi': { store: { 'tape-no-hashi:ie': { now: { day: 0, cast: ['otouto', 'baba', 'neko', 'chichi'], i: 1, log: [{ id: 'otouto', who: '弟', how: 'half', ok: true, end: '' }], long: 105, e: Array.from({ length: 40 }, (_, k) => (k < 16 ? 16 : 11)), fold: [16, 40], marks: [] } } }, moves: [['start'], ['wait', 600], ['drag', [[215, 385], [215, 420], [215, 470], [215, 540]], 700], ['wait', 300]] },
  // The third order: the song has ended, the father is walking to the shrine.
  'sanpun-hakarenai': { store: { 'sanpun-hakarenai:v1': { done: {}, folk: { got: { 0: 0, 1: 0 }, any: {}, stop: 0, call: 1, shrine: 0 } } }, moves: [['css', '#goFolk'], ['wait', 400], ['css', '#folkRows button:nth-child(2)'], ['css', '#folkWait'], ['wait', 2600], ['css', '#folkRows button:nth-child(3)'], ['css', '#folkDishes button'], ['css', '#folkWait'], ['wait', 1100]] },
  // The first street, with a comma set where it does not help: socks over the boots.
  uchidokoro: { moves: [['start'], ['wait', 500], ['press', '通りへ出る'], ['wait', 600], ['css', '.gap[data-at="5"]'], ['wait', 300], ['press', '歩かせる'], ['wait', 200], ['press', '歩かせる'], ['wait', 2200]] },
  'ichiman-nen': { moves: [['start'], ['wait', 1500], ...animal, ['wait', 600]] },
  'rakugaki-aruku': { moves: [['start'], ['wait', 1500], ...animal, ['wait', 600]] },
  // In the rain, with the umbrella over the other one.
  aiaigasa: { moves: [['start'], ['wait', 500], ['drag', [[150, 520], [200, 520], [216, 520]], 60], ['wait', 1300]] },
  'muzai-no-houga': { moves: [['press', '見本の裁判'], ['wait', 5000]] },
  // Not the puzzle of the day: its date would stand in the picture for ever.
  'yuki-no-ashiato': { moves: [['press', 'どんどん遊ぶ'], ['wait', 3500]] },
  // The second room: two who do what was pressed in the first, one of them about to lift a futon.
  'makura-nage': { store: { 'makura-nage:te': { lists: [['P', 'R', 'F', 'Z', 'P', 'L']], night: 1, last: null, best: 0 } }, moves: [['start'], ['wait', 3000], ['css', '#teDesk .pillow'], ['wait', 1200]] },
  // The harisen has just come down in front of a laughing hall.
  tsukkomi: { moves: [['start'], ['wait', 24500], ['drag', [[290, 760], [290, 760]], 40], ['wait', 1300]] },
  // The finger on the advertisement, the eyes on the page, the thumb on the word.
  oyayubi: { moves: [['start'], ['wait', 600], ['hold', 140, 680, 1500, true]] },
  // The first knock and what comes back.
  'kabe-don': { moves: [['start'], ['wait', 600], ['drag', [[190, 300], [190, 300]], 40], ['wait', 5600]] },
  // The page itself is the riddle: whoever opens it is to know nothing.
  tojinaide: null,
};
