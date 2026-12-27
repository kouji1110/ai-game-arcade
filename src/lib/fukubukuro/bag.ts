/**
 * 「3つ詰めて、友だちに福袋」 (/tools/fukubukuro/): three works of this site with a word to each, in a link. Everything
 * is in the part after the #, which no browser sends to a server. The shop slips in a fourth thing nobody wants; whoever
 * gets the bag may pass it on in the one they send back, and it remembers through whose hands it went.
 *
 * People hold these links: never change what a place in the list means; new useless things only at the end of DUDS.
 */
export const NOTE_MAX = 30;
export const NAME_MAX = 10;
export const SLOTS = 3;
/** Names the useless thing remembers, the last ones; `n` keeps the whole count. */
const HANDS_MAX = 6;

export interface Packed {
  /** The address of the work without the slashes at its ends: games/otta-dake. */
  ref: string;
  note: string;
}
export interface Dud {
  /** Its place in DUDS. */
  id: number;
  /** How often it was passed on by a person. */
  n: number;
  /** Who passed it on, the last of them at the end. */
  hands: string[];
}
export interface Bag {
  from: string;
  to: string;
  paper: number;
  /** YYYY-MM-DD: stays shut until that day begins in Japan. */
  until?: string;
  things: Packed[];
  dud: Dud;
}

export const PAPERS = [
  { name: '水玉', wall: '#f3c9b6', paper: '#c8321f', print: '#fff3dc', side: '#98210f' },
  { name: '市松', wall: '#cfe3d0', paper: '#1f6b4a', print: '#f6e9c8', side: '#124a32' },
  { name: '青海波', wall: '#f2dfa6', paper: '#24407e', print: '#f7ecd2', side: '#162b5a' },
  { name: 'しま', wall: '#cfdcec', paper: '#e39a2d', print: '#fff6de', side: '#b06e10' },
] as const;

/** What nobody wants. `say` is what the shop has to say for it. */
export const DUDS = [
  { name: '片方だけの手ぶくろ', say: '右手用です。左手のことは聞かないでください。' },
  { name: 'どこのか分からない鍵', say: 'どこかの家が、これで開きます。' },
  { name: '穴のあいたおたま', say: '汁はすくえません。具だけになります。' },
  { name: 'ただの石', say: 'すこし温かいのは、前の人がにぎっていたからです。' },
  { name: '延長コードの先っぽ', say: 'どこにもつながっていません。' },
  { name: 'かさの柄', say: '雨の日に、気持ちだけ持てます。' },
  { name: '3時で止まった時計', say: 'おやつの時間には、まちがいなく合います。' },
  { name: '消しかすを丸めたもの', say: 'ここまで育てるのに、2学期ぶんかかっています。' },
  { name: '木ぼりの、たぶんクマ', say: 'くわえていたサケは、見つかっていません。' },
  { name: 'お弁当のしょうゆ入れ', say: 'まだ半分入っています。' },
  { name: '知らない人たちの記念写真', say: 'だれも知りませんが、みんな、いい顔です。' },
  { name: '左足だけの長ぐつ', say: '右足は、もっと遠くまで行ったそうです。' },
  { name: '1本あまったねじ', say: '棚を組み立てたら残りました。棚は、いまのところ無事です。' },
  { name: '合う入れものがないふた', say: '入れもののほうは、よその家で元気です。' },
  { name: 'パズルの1ピース', say: '空の、いちばん青いところです。' },
  { name: 'とっくに切れた割引券', say: '平成9年までは、10円引きでした。' },
] as const;

const clip = (s: unknown, max: number): string => (typeof s === 'string' ? [...s.replace(/[\s\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim()].slice(0, max).join('') : '');
const REF = /^[a-z]+(?:\/[a-z0-9-]+){0,3}$/;
const whole = (v: unknown, below: number): number => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < below ? (v as number) : 0);
const DAY = /^20\d\d-[01]\d-[0-3]\d$/;

/** Whatever came in, made into a bag that can be shown; undefined when there is nothing in it. */
export function tidy(raw: Partial<Bag>): Bag | undefined {
  const things = (Array.isArray(raw.things) ? raw.things : [])
    .filter((t): t is Packed => !!t && typeof t.ref === 'string' && REF.test(t.ref))
    .slice(0, SLOTS)
    .map((t) => ({ ref: t.ref, note: clip(t.note, NOTE_MAX) }));
  if (things.length === 0) return undefined;
  const dud = raw.dud;
  return {
    from: clip(raw.from, NAME_MAX),
    to: clip(raw.to, NAME_MAX),
    paper: whole(raw.paper, PAPERS.length),
    ...(typeof raw.until === 'string' && DAY.test(raw.until) && { until: raw.until }),
    things,
    dud: { id: whole(dud?.id, DUDS.length), n: whole(dud?.n, 1000), hands: (Array.isArray(dud?.hands) ? dud.hands : []).map((h) => clip(h, NAME_MAX)).filter(Boolean).slice(-HANDS_MAX) },
  };
}

export function toHash(bag: Bag): string {
  const list = [1, bag.from, bag.to, bag.paper, bag.until ?? 0, bag.things.map((t) => (t.note ? [t.ref, t.note] : [t.ref])), [bag.dud.id, bag.dud.n, bag.dud.hands]];
  const bytes = new TextEncoder().encode(JSON.stringify(list));
  return `#f=${btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
}
export function fromHash(hash: string): Bag | undefined {
  const code = /^#f=([\w-]{8,4000})$/.exec(hash)?.[1];
  if (!code) return undefined;
  try {
    const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    const list: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(list) || list[0] !== 1) return undefined;
    const [, from, to, paper, until, things, dud] = list as unknown[];
    return tidy({
      from: from as string,
      to: to as string,
      paper: paper as number,
      until: until as string,
      things: (Array.isArray(things) ? things : []).map((t) => ({ ref: Array.isArray(t) ? t[0] : '', note: Array.isArray(t) ? t[1] : '' })),
      dud: Array.isArray(dud) ? { id: dud[0], n: dud[1], hands: dud[2] } : undefined,
    });
  } catch {
    return undefined;
  }
}

/** The useless thing in the bag that goes back: one pair of hands more. */
export const passOn = (dud: Dud, by: string): Dud => ({ id: dud.id, n: dud.n + 1, hands: [...dud.hands, clip(by, NAME_MAX) || 'だれか'].slice(-HANDS_MAX) });

/** The more often it was passed on, the better it is kept. */
export const careOf = (n: number): 0 | 1 | 2 | 3 | 4 => (n >= 6 ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0);
export const CARE = [
  '店がだまって入れた、いらないものです。',
  'また来ました。荷物のラベルが付いています。',
  'いつのまにか、リボンがかかっています。',
  'とうとう、箱に入りました。',
  '家宝です。もう、だれにも捨てられません。',
] as const;
/** 「ゆみ → たけし → あなた」. */
export const roadOf = (dud: Dud): string => (dud.n > dud.hands.length ? ['…'] : []).concat(dud.hands, 'あなた').join(' → ');

/** 「ゆみ」 is ゆみさん; 「田中さん」「けんちゃん」「母」「部長」 stay as written. */
export const called = (name: string): string => (!name || /(?:さん|サン|ちゃん|くん|君|さま|様|殿|先生|先輩|長|っち|[母父兄姉弟妹]|ママ|パパ|じいじ|ばあば|[!！?？])$/.test(name) ? name : `${name}さん`);

/** Closed until that morning, Japan time. */
export const shutAt = (bag: Pick<Bag, 'until'>, now: number): boolean => !!bag.until && now < Date.parse(`${bag.until}T00:00:00+09:00`);

/** What it sounds like when the bag is shaken, by the kind of thing. */
export const SOUND: Readonly<Record<string, string>> = { ゲーム: 'カタカタ', 小説: 'パサッ', 絵: 'シャラン', ツール: 'ガチャ', 一生: 'コトン', ミステリー: 'ギィ…', 実験室: 'ポコポコ', 図鑑: 'ゴトン', ページ: 'カサカサ' };
