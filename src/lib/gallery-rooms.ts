import { bodyOf } from './bus/bodies';

/**
 * The rooms of the gallery (/gallery/): which picture hangs where and how large, and who of the town stands before it.
 * The people are the riders of 3番バス (`src/lib/bus/bodies.ts`), one to a room, somebody else every hour.
 */
export interface Hung {
  id: string;
  /** Width by height of its thumbnail. */
  ratio: number;
  /** Who comes to see it, and what they say to themselves: at most 22 letters, never how the work goes on. */
  who: string;
  says: string;
  /** On a phone: over the whole width, or beside two others. */
  phone?: 'wide' | 'tall';
}
export interface Room {
  id: string;
  name: string;
  note: string;
  /** Side by side on the wall; how wide each column is on a window of 1560 (with 56 between them: 1480 in all, or the pictures touch the edges). */
  columns: readonly { wide: number; works: readonly Hung[] }[];
}

export const hungIn = (room: Room): Hung[] => room.columns.flatMap((c) => [...c.works]);

const PLACES: Room = {
  id: 'iku',
  name: '行ってみる',
  note: '番号を変えると、ちがう場所に着きます。',
  columns: [
    { wide: 304, works: [
      { id: 'shiranai-teiryujo', ratio: 4 / 3, who: 'yakin', says: '夜勤明けです。ここで待たせてください。', phone: 'wide' },
      { id: 'yakan-kara', ratio: 4 / 3, who: 'okami', says: 'お湯、わいてますよ。', phone: 'wide' },
    ] },
    { wide: 238, works: [
      { id: 'furitsumoru', ratio: 3 / 4, who: 'yukidaruma', says: '雪のことなら、わたしに聞いて。', phone: 'tall' },
      { id: 'domino', ratio: 4 / 3, who: 'yakin', says: 'さわってないのに、倒れていくんです。', phone: 'wide' },
    ] },
    { wide: 238, works: [
      { id: 'mumeito-sokuryozu', ratio: 4 / 3, who: 'sokuryo', says: 'この島、測りに行きたいなあ。' },
      { id: 'toji-no-kage', ratio: 4 / 3, who: 'kansoku', says: '影の長さ、合っています。' },
    ] },
    { wide: 238, works: [{ id: 'madogawa-no-seki', ratio: 3 / 4, who: 'denwa', says: 'あ、うちの明かりだ。もう切るね。', phone: 'tall' }] },
    { wide: 238, works: [{ id: 'nakunatta-kuni', ratio: 3 / 4, who: 'kisha', says: 'この国の人に話を聞きたかった。', phone: 'tall' }] },
  ],
};
const HOMES: Room = {
  id: 'kurashi',
  name: 'だれかの暮らし',
  note: '知らない人のことがすこし分かります。',
  columns: [
    { wide: 170, works: [
      { id: 'kumori-garasu', ratio: 4 / 3, who: 'shougakusei', says: 'ここ、名前かいてもいい？' },
      { id: 'dareka-no-hikidashi', ratio: 1, who: 'kagiya', says: 'そのかぎ、うちで作ったやつだ。' },
    ] },
    { wide: 215, works: [{ id: 'machi-1440', ratio: 3 / 4, who: 'kansoku', says: 'わたしの番は何時何分だろう。', phone: 'tall' }] },
    { wide: 300, works: [{ id: 'danchi-monohoshi', ratio: 4 / 3, who: 'okami', says: '洗濯物を見れば、何人家族か分かります。', phone: 'wide' }] },
    { wide: 175, works: [{ id: 'neko-no-ue', ratio: 3 / 4, who: 'nimotsu', says: 'お届け先が、さっきと ちがう所にあります。', phone: 'tall' }] },
    { wide: 175, works: [{ id: 'awase-kagami', ratio: 3 / 4, who: 'kagiya', says: '奥の奥まで、かぎは開いています。', phone: 'tall' }] },
    { wide: 165, works: [{ id: 'ekimae-machiawase', ratio: 1, who: 'futari', says: 'わたしたちの影も何か言ってる？', phone: 'tall' }, { id: 'osaki-ni', ratio: 3 / 4, who: 'yakin', says: 'これから出勤です。', phone: 'tall' }] },
  ],
};
const HANDS: Room = {
  id: 'sawaru',
  name: 'さわると変わる',
  note: '美術館ですが、さわってください。',
  columns: [
    { wide: 285, works: [{ id: 'hodoite-amu', ratio: 1, who: 'hitsuji', says: 'それ、もとは、わたしです。' }, { id: 'kaigara-no-nikki', ratio: 4 / 3, who: 'kasa', says: '貝にも寒い冬があったのね。' }] },
    { wide: 270, works: [
      { id: 'jimen-no-danmen', ratio: 4 / 3, who: 'inu', says: 'うちの犬がほりたがっています。' },
      { id: 'suna-no-niwa', ratio: 4 / 3, who: 'kakashi', says: '足あとを付けたのは、わたしではない。' },
    ] },
    { wide: 215, works: [{ id: 'yuki-no-michi', ratio: 3 / 4, who: 'koori', says: '空の高い所で生まれたんだって。', phone: 'tall' }] },
    { wide: 215, works: [{ id: 'rousoku', ratio: 3 / 4, who: 'hoshi', says: '火を見ると、だまってしまうね。', phone: 'tall' }] },
    { wide: 285, works: [{ id: 'kirikabu', ratio: 1, who: 'daiku', says: 'いい木だ。立っているときに会いたかった。' }] },
  ],
};
const LIGHT: Room = {
  id: 'hikari',
  name: '写真ではありません',
  note: '光の進みかたを、1本ずつ計算して描きました。どれも3枚ずつあります。',
  columns: [
    { wide: 480, works: [
      { id: 'yama-no-asa', ratio: 16 / 10, who: 'moufu', says: '見ているだけで、寒い。' },
      { id: 'kotatsu-no-mikan', ratio: 4 / 3, who: 'mikan', says: 'うちのみかんのほうが、あまいよ。' },
    ] },
    { wide: 330, works: [
      { id: 'koori-no-shita', ratio: 4 / 3, who: 'koori', says: '上にのったら、割れるかな。' },
      { id: 'asa-no-mizu', ratio: 4 / 3, who: 'hansode', says: '水を1杯、ください。' },
    ] },
    { wide: 420, works: [
      { id: 'ameagari-nijuniji', ratio: 4 / 3, who: 'kasa', says: 'かさを忘れた人が、3人はいるね。' },
      { id: 'oki-no-asa', ratio: 16 / 10, who: 'tsuri', says: 'この波なら、つれる。' },
    ] },
  ],
};
export const ROOMS: readonly Room[] = [PLACES, HOMES, HANDS, LIGHT];

/** What stands on two walls at once: one of the rooms and the ten. */
const again = (id: string, phone?: Hung['phone']): Hung => ({ ...ROOMS.flatMap(hungIn).find((h) => h.id === id)!, phone });
/**
 * まずこの10点: the wall everybody sees, chosen by hand (weekly review of 2027-01-01, as on /games/, /stories/ and /tools/); all the rooms
 * lie behind one button. Pictures one understands at a glance and that do something when touched, and two traced from light. It stays ten.
 */
export const TEN_WALL: Room = {
  id: 'mazu',
  name: 'まずこの10点',
  note: '',
  columns: [
    { wide: 320, works: [again('domino', 'wide'), again('koori-no-shita', 'wide')] },
    { wide: 205, works: [
      { id: 'mizutamari', ratio: 3 / 4, who: 'okami', says: 'この水たまり、昔もここにあったわ。', phone: 'tall' },
      again('hodoite-amu'),
    ] },
    { wide: 205, works: [again('neko-no-ue', 'tall'), again('awase-kagami', 'tall')] },
    { wide: 320, works: [again('kumori-garasu', 'wide'), again('kotatsu-no-mikan')] },
    { wide: 205, works: [
      again('madogawa-no-seki', 'tall'),
      { id: 'me-wo-tsuburu', ratio: 3 / 4, who: 'shougakusei', says: '見てないよ。ほんとだよ。', phone: 'tall' },
    ] },
  ],
};

/** The wall of works nobody has chosen a room for yet: they hang there by themselves. */
export function arrivals(works: readonly { id: string; data: { aspectRatio: string } }[]): Room {
  const placed = new Set(ROOMS.flatMap(hungIn).map((h) => h.id));
  const fresh = works.filter((w) => !placed.has(w.id));
  const columns = fresh.map(({ id, data }) => {
    const [a = 4, b = 3] = data.aspectRatio.split(':').map(Number);
    return { wide: Math.min(400, 1200 / fresh.length), works: [{ id, ratio: a / b, who: 'nimotsu', says: 'お届けものです。' }] };
  });
  return { id: 'todoita', name: '届いたばかり', note: 'まだ部屋が決まっていません。', columns };
}

export const GUARD = { who: 'motobuchou', says: '閉館です。でも、見ていっていいですよ。' } as const;

/** Somebody standing on (0, 0) in a box as large as anybody of them needs. They look to the left. */
export const visitorSvg = (who: string): string => `<svg viewBox="-36 -78 72 80" aria-hidden="true">${bodyOf(who)}</svg>`;
