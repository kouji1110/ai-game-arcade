/**
 * 町の人がかいた、あなたの似顔絵 (/machi/nigaoe/): a sheet folded in five. Five people of the town draw one part each,
 * every one with a tool of their own, and nobody sees what the others drew. None of them has ever seen the visitor's
 * face: what they go by is only what this browser has kept (the houses opened, the last works, the favourites …), so
 * every line here has to be true of it. Pure; the shapes are in nigaoe-draw.ts, the tools in scripts/machi/nigaoe.ts.
 */
import type { PlaceKind } from './machi';
import { hashString } from './next-picks';
import { ALWAYS, TOWNSPEOPLE, type Townsman } from './soudan';

export interface Opened {
  ref: string;
  title: string;
  kind: PlaceKind;
  /** The district it stands in: its id and its name. */
  at: string;
  area: string;
}
export interface Facts {
  /** The houses opened, in the order they were. */
  opened: readonly Opened[];
  /** Pictures of the last works opened, the newest first. */
  recent: number;
  favs: number;
  /** Has left something of their own: a note or a vote. */
  spoke: boolean;
  /** Days on which a daily puzzle was solved. */
  solved: number;
  /** The hour in Japan, 0 to 23. */
  hour: number;
}

export const PARTS = ['head', 'eyes', 'mouth', 'body', 'feet'] as const;
export type Part = (typeof PARTS)[number];
export const PART_NAMES: Readonly<Record<Part, string>> = { head: '頭', eyes: '目と耳', mouth: '鼻と口', body: '服', feet: '足もと' };

export const TOOLS = { crayon: 'クレヨン', pencil: 'えんぴつ', pen: 'ボールペン', brush: '筆', marker: 'マジック', scissors: '切り紙' } as const;
export type Tool = keyof typeof TOOLS;
/** What each of them has at hand. Who is not here does not draw. */
export const ARTISTS: Readonly<Record<string, Tool>> = {
  ai: 'pen', kisha: 'pen', kanji: 'pen', madoguchi: 'pen', yakin: 'pen', denwa: 'pen',
  shougakusei: 'crayon', kodomo: 'crayon', daruma: 'crayon', mofumofu: 'crayon', yukidaruma: 'crayon',
  sokuryo: 'pencil', daiku: 'pencil', suiri: 'pencil', kansoku: 'pencil', jikken: 'pencil', kagiya: 'pencil',
  kane: 'brush', okami: 'brush', shougi: 'brush', geta: 'brush', tsuri: 'brush', santa: 'brush',
  pan: 'marker', oden: 'marker', chouchou: 'marker', kasa: 'marker', josetsu: 'marker', ayamari: 'marker',
  hako: 'scissors', fukuwarai: 'scissors', hitsuji: 'scissors', neko: 'scissors', mikan: 'scissors', gasshou: 'scissors',
};

/** What somebody coming out of that house still holds in the hand. */
export const HELD: Readonly<Record<string, string>> = {
  'story:mikan-ga-hitotsu': 'mikan', 'art:kotatsu-no-mikan': 'mikan', 'page:lab/mikan/': 'mikan',
  'game:kousui-kakuritsu': 'kasa', 'story:shuuten-no-wasuremono-01': 'kasa', 'art:shiranai-teiryujo': 'kasa', 'page:lab/kasa/': 'kasa',
  'game:takoage': 'tako', 'game:hinata-neko': 'neko', 'game:hiza-neko': 'neko', 'game:mae-neko-yoko-sakana': 'neko',
  'game:sekken-suberi': 'sekken', 'game:cake-wa-buji': 'cake', 'game:kitta-hito': 'cake',
  'page:tools/kakizome/': 'fude', 'art:me-wo-tsuburu': 'fude', 'page:tools/tegami/': 'fude', 'game:yofuke-oden': 'oden', 'game:poi-ichimai': 'poi',
  'game:kotei-yukigassen': 'yuki', 'art:furitsumoru': 'yuki', 'game:yuki-okanaide': 'yuki',
  'game:zenbu-ka': 'card', 'game:kinou-no-jibun': 'card', 'page:lab/kiru/': 'card',
  'game:yosoku-henkan': 'phone', 'game:nagadenwa': 'phone', 'game:kidoku-tsukezu': 'phone', 'story:tonari-no-wifi': 'phone',
  'art:rousoku': 'candle', 'page:shinbun/': 'paper', 'art:mumeito-sokuryozu': 'paper', 'game:kairanban': 'paper',
  'game:rakugaki-aruku': 'pencil', 'game:ichiman-nen': 'pencil', 'story:tameshigaki': 'pencil',
  'page:tools/kagi/': 'key', 'story:keshita-kadouka': 'key', 'game:warete-kara': 'plate', 'game:monkiri-gata': 'crest', 'page:tools/katagami/': 'crest',
  'game:gesokuban': 'geta', 'page:radio/': 'radio', 'page:tools/pochibukuro/': 'pochi', 'page:tools/otoshidama/': 'pochi',
};
/** Houses one leaves with a full mouth. */
export const FOOD = ['game:tabeta-no-wa', 'game:yofuke-oden', 'game:kitta-hito', 'game:cake-wa-buji', 'game:nagashi-somen', 'game:jubako-zume', 'game:otsuri', 'story:mikan-ga-hitotsu', 'art:kotatsu-no-mikan', 'page:lab/soba/', 'page:lab/mikan/', 'story:matsutake-no-basho', 'story:kanpai-no-mae-ni-sanpun'];
/** What the ground of a district is made of. */
export const GROUND: Readonly<Record<string, 'snow' | 'road' | 'grass' | 'sea' | 'deep'>> = {
  touge: 'snow', yama: 'snow', jinja: 'grass', gakkou: 'grass', akichi: 'grass', kawa: 'grass', umi: 'sea', kojima: 'sea', ryuhyo: 'sea', fune: 'sea', kujira: 'sea', shizunda: 'sea', kaitei: 'deep', chika: 'road', shiwa: 'road', mae: 'road', fukaeki: 'road', yu: 'road', manaka: 'road', uragawa: 'grass',
};

export interface Drawn {
  part: Part;
  /** Which of the shapes of nigaoe-draw.ts. */
  shape: string;
  /** What the hand holds (only the body). */
  held?: string;
  /** Large ears: somebody who has been at the radio (only the eyes). */
  ears?: boolean;
  by: Townsman;
  tool: Tool;
  /** What the one who drew it says about it, at most 44 letters. */
  say: string;
}

const HEADS: Readonly<Record<PlaceKind, readonly [shape: string, say: string]>> = {
  遊ぶ: ['run', 'ゲームの家からかけ足で出てきました。髪はそのときの形です。'],
  読む: ['book', '本の家ばかり回っていたので、屋根も本にしておきました。'],
  見る: ['beret', '絵を見て歩く人だと聞きました。帽子はわたしからです。'],
  使う: ['helmet', '道具の家ばかり回っていたので、工事の人だと思いました。'],
};
const short = (title: string) => ([...title].length > 14 ? `${[...title].slice(0, 13).join('')}…` : title);

/** Each of these gives everything that is true, the most telling first: whoever draws it anew goes by the next. */
type Choice = readonly [shape: string, say: string, held?: string];
function heads({ opened }: Facts): Choice[] {
  if (!opened.length) return [['plain', 'まだどの家でも見ていません。髪型は勘です。']];
  const count = (k: PlaceKind) => opened.filter((o) => o.kind === k).length;
  const [a, b] = (['遊ぶ', '読む', '見る', '使う'] as const).map((k) => [k, count(k)] as const).sort((x, y) => y[1] - x[1]);
  const both: Choice = ['pile', `${WHO[a![0]]}人にも、${WHO[b![0]]}人にも見えました。帽子が、1つに決まりません。`];
  const even = opened.length >= 4 && a![1] === b![1];
  return [...(even ? [both] : []), HEADS[a![0]], ...(b![1] && !even ? [both] : [])];
}
const WHO: Readonly<Record<PlaceKind, string>> = { 遊ぶ: '遊ぶ', 読む: '読む', 見る: '絵を見る', 使う: '道具を使う' };

function eyes({ opened, hour }: Facts): [string, string] {
  const n = opened.length;
  if (hour >= 23 || hour < 4) return ['sleepy', `いま、夜中の${hour === 0 ? '0' : hour === 23 ? '11' : hour}時です。目は半分しめておきました。`];
  if (hour < 7) return ['wink', `いま、朝の${hour}時です。片方の目はまだ寝ていると思います。`];
  if (n < 4) return ['dot', n ? `まだ${n}軒でしか見ていないので、遠くて、目は点です。` : '遠くにいるので、目は点に見えます。'];
  if (n < 15) return ['round', `${n}軒回ったあとの目です。きょろきょろしています。`];
  if (n < 40) return ['big', `${n}軒も見て回ったので、目が大きくなりました。`];
  return ['town', `${n}軒見た人の目です。よく見ると、町がうつっています。`];
}
function mouths({ opened, favs, spoke, solved }: Facts): Choice[] {
  const ate = opened.findLast((o) => FOOD.includes(o.ref));
  const all: Choice[] = [];
  if (spoke) all.push(['talk', '町に何か言っていった人です。口はあけておきました。']);
  if (ate) all.push(['eat', `『${short(ate.title)}』の帰りです。口に何か入っていますよね。`]);
  if (favs) all.push(['smile', `お気に入りが${favs}つあるそうです。だから、わらっています。`]);
  if (solved) all.push(['think', '毎日の問題を解く人です。考えると、口がこうなります。']);
  return all.length ? all : [['shut', 'だまって通る人です。口は、1本の線でかけました。']];
}
function bodies({ opened, recent }: Facts): Choice[] {
  const things = opened.filter((o) => HELD[o.ref]).reverse().filter((o, i, all) => all.findIndex((x) => HELD[x.ref] === HELD[o.ref]) === i);
  const cloth = recent > 1 ? `服は、最近開いた${recent}つをぬい合わせました。` : recent ? '服はさっき開いた作品の布です。' : '服の柄はこれから開くもので決まります。';
  const shape = recent ? 'patches' : 'blank';
  return things.length ? things.map((o) => [shape, `${cloth}手のものは『${short(o.title)}』から。`, HELD[o.ref]]) : [[shape, cloth]];
}
function grounds({ opened }: Facts): Choice[] {
  if (!opened.length) return [['road', '町にはまだ足あとがありません。足は想像です。']];
  const areas = new Map<string, { n: number; name: string }>();
  for (const o of opened) areas.set(o.at, { n: (areas.get(o.at)?.n ?? 0) + 1, name: o.area });
  return [...areas].sort((a, b) => b[1].n - a[1].n).slice(0, 4).map(([at, { name, n }]) => {
    const ground = GROUND[at] ?? 'road';
    const how = { snow: '雪に足がうまっていました。', road: '歩くのが速くて、風が起きていました。', grass: 'くつに草がついていました。', sea: 'ズボンがぬれていました。', deep: 'どうやって息をしているのでしょう。' }[ground];
    return [ground, `「${name}」で、${n}回見かけました。${how}`];
  });
}

/**
 * The five parts. `turn`: how often the visitor has said that it is not like them; others come then. Whoever lives in a
 * house the visitor has opened comes first. Two never use the same tool, or the folds would not show.
 */
export function portraitOf(facts: Facts, turn = 0): Drawn[] {
  const met = new Set(facts.opened.map((o) => o.ref));
  const seed = `${facts.opened[0]?.ref ?? ''}/${turn}/`;
  const order = TOWNSPEOPLE.filter((p) => ARTISTS[p.id])
    .map((p) => ({ p, k: (met.has(p.ref) || (p.id === ALWAYS && turn === 0) ? 0 : 2 ** 32) + hashString(seed + p.id) }))
    .sort((a, b) => a.k - b.k)
    .map(({ p }) => p);
  const used = new Set<Tool>();
  const five = order.filter((p) => used.size < PARTS.length && !used.has(ARTISTS[p.id]!) && used.add(ARTISTS[p.id]!));
  // Who holds which part changes, too
  five.sort((a, b) => hashString(`${seed}${a.id}!`) - hashString(`${seed}${b.id}!`));
  return [heads(facts), [eyes(facts)], mouths(facts), bodies(facts), grounds(facts)].map((all: readonly Choice[]) => all[turn % all.length]!).map(([shape, say, held], i) => ({
    part: PARTS[i]!, shape, say, by: five[i]!, tool: ARTISTS[five[i]!.id]!,
    ...(held && { held }),
    ...(i === 1 && met.has('page:radio/') && { ears: true }),
  }));
}
