/**
 * 観覧車を回す (/machi/kanransha/mawasu/): the visitor holds the button of the wheel and never sees the town.
 * Riders tell what they see from where the wheel stands, each as their trade makes them see it. From two
 * people's words for one thing one works out what it is, and sends up whoever has lost something. In the end the
 * visitor rides and sees what it all was. Pure: the wheel, who sees what, and every word.
 * The screen is src/scripts/machi/kanransha-mawasu.ts, the town src/components/MawasuTown.astro.
 */

/* ---------- the wheel ---------- */
/** Six gondolas: at every stop one of them stands at the platform, the others at the five places. */
export const STEPS = 6;
export const PLACES = ['乗り場', '右の下', '右の上', 'てっぺん', '左の上', '左の下'] as const;
/** Steps a second, at its fastest; how it speeds up and brakes (steps a second, each second). */
export const VMAX = 1.1;
export const ACC = 2.2;
export const DEC = 2.4;
/** While it glides to its place after the button is let go it never goes slower than this. */
const CREEP = 0.12;

export interface Wheel {
  /** Steps made since the evening began. */
  at: number;
  v: number;
  /** The step at which it will stand, once the button has been let go. */
  goal: number | null;
}
/** Where it stands if the button is let go now: always at a whole step, and never where it already stood. */
export function goalOf(w: Pick<Wheel, 'at' | 'v'>): number {
  return Math.max(Math.ceil(w.at + 1e-6), Math.ceil(w.at + (w.v * w.v) / (2 * DEC) - 0.12));
}
export function step(w: Wheel, held: boolean, dt: number): Wheel {
  if (held) {
    const v = Math.min(VMAX, w.v + ACC * dt);
    return { at: w.at + ((w.v + v) / 2) * dt, v, goal: null };
  }
  if (w.goal === null && w.v === 0) return w;
  const goal = w.goal ?? goalOf(w);
  const left = goal - w.at;
  const v = Math.max(CREEP, Math.min(VMAX, w.v + ACC * dt, Math.sqrt(2 * DEC * Math.max(0, left))));
  return left <= v * dt ? { at: goal, v: 0, goal: null } : { at: w.at + v * dt, v, goal };
}

/* ---------- who ---------- */
export type RiderId = 'pan' | 'yubin' | 'tokei' | 'haha';
export const RIDER_IDS: readonly RiderId[] = ['pan', 'yubin', 'tokei', 'haha'];
export const NAMES: Record<RiderId, string> = { pan: 'パン屋', yubin: '郵便屋', tokei: '時計屋', haha: '赤ちゃんを抱いた人' };
type Five = readonly [string, string, string, string, string];

export interface Search {
  who: string;
  /** What is lost, as the head of the page of notes. */
  lost: string;
  /** Said at the platform before it begins. */
  ask: readonly string[];
  riders: readonly RiderId[];
  /** Who has not been there before says one thing about themselves. */
  hello: string;
  /** Stops until it is dark. After that only whoever is looking may go up. */
  stops: number;
  /** Where the lost thing is at the first stop (1 to 5). */
  at: number;
  /** It goes one place on at every stop, against the wheel. */
  walks: boolean;
  /** What each rider says at the five places, from 右の下 round to 左の下. */
  told: Partial<Record<RiderId, Five>>;
  /** For what walks: what each says who has it before their eyes, the first time and later. */
  met?: Partial<Record<RiderId, readonly [string, string]>>;
  /** What whoever looks for it calls down from each place; null where it really is, in a search that stands still. */
  wrong: readonly (string | null)[];
  found: string;
  after: string;
}

/** Said by 郵便屋 with the eyes shut, whenever the father is somewhere up there. */
export const EYES_SHUT: readonly number[] = [2, 3, 4];
const HEARD = '目をつぶっています。「もしもし、いま上を見てる」と聞こえます。';

export const SEARCHES: readonly Search[] = [
  {
    who: '男の子',
    lost: '風船',
    ask: ['風船が飛んでっちゃった。', '赤くて、丸くて、ひもが1本。ぼくが乗ったら、どこで止めれば見える？'],
    riders: ['pan', 'yubin'],
    hello: 'パン屋は、何でもパンに見えます。郵便屋は、高い所では目をつぶります。',
    stops: 5,
    at: 4,
    walks: false,
    told: {
      pan: [
        '赤くて丸い物が、ひもでさがっています。焼きすぎです。',
        'チョココロネが立って回っています。だれも食べません。',
        'メロンパンが3つあります。1つが家より大きいです。',
        '長いパンのてっぺんに、さくらんぼが1つのっています。',
        '屋根の上に、白いお皿があります。何ものっていません。',
      ],
      yubin: [
        '赤い洗濯物です。そでが8本あります。',
        '目をつぶっています。はさみの音がします。',
        '目をつぶっています。カモメが何か言いました。',
        '目をつぶっています。ぽふ、ぽふ、と何か軽い物が当たっています。',
        '八百屋の屋根に、大きなお皿です。表札はありません。',
      ],
    },
    wrong: [
      '赤い！ 丸い！ ……タコだった。足が8本あった。',
      'しましまの棒が回ってる。とこ屋さんだった。',
      '丸いけど、ガスのタンクだった。3つもいらない。',
      null,
      'お皿じゃなくて、テレビのアンテナだった。',
    ],
    found: 'あった！ おふろ屋さんのえんとつに、ひっかかってる！',
    after: 'おふろ屋さんが、番台のさおで取ってくれました。',
  },
  {
    who: 'おばあさん',
    lost: 'ねこ',
    ask: ['うちのねこがいないんです。', '白くて、丸くて、寝ています。夕方の町は、白い物だらけですけどね。'],
    riders: ['pan', 'yubin', 'tokei'],
    hello: '時計屋が来ました。何でも、時間をはかります。',
    stops: 5,
    at: 5,
    walks: false,
    told: {
      pan: [
        '白くて長い生地が、さおに12本たれています。よくのびています。',
        '白いロールパンが、かごに山もりです。湯気が出ています。',
        'まん中のメロンパンに、白いクリームがひとしぼりあります。',
        '長いパンから、白いわたあめが出ています。つかめません。',
        '屋根の白いお皿に、大福がのっています。だれかの食べ残しです。',
      ],
      yubin: [
        '白いくつ下が12。ぜんぶ右足です。',
        '目をつぶっています。「熱くないですか」と聞こえます。',
        '目をつぶっています。カモメの寝言が聞こえます。',
        '目をつぶっています。おけの音と、演歌です。',
        '八百屋の屋根のお皿に、毛布が届いています。受け取りはまだです。',
      ],
      tokei: [
        '白いふりこが12本。ぜんぶ、ばらばらにゆれています。',
        '白い筒が9本。3分に1本ずつへっています。',
        '丸いタンクの上に白い物が1つ。10秒ごとに首が回ります。',
        '白くて丸い物が、4秒に1回ふくらみます。',
        '白い文字盤のまん中が、4秒に1回ふくらみます。針はありません。',
      ],
    },
    wrong: [
      'くつ下ですね。うちのねこは、ほしても干からびません。',
      'とこ屋さんのおしぼりです。うちのより、あたたかそう。',
      'カモメですね。呼んだら返事をしました。うちのは、しません。',
      'けむりです。うちのは重いので、空へは行けません。',
      null,
    ],
    found: 'いました。テレビのアンテナに、ぴったり入っています。',
    after: '八百屋さんは、1週間テレビが映らなくて困っていたそうです。',
  },
  {
    who: '女の子',
    lost: 'お父さん',
    ask: ['お父さんが、まいごです。しましまの服で、長いパンを持って、電話しています。', 'お父さんもわたしをさがして、輪の5つの場所をぐるぐる歩いています。止まるたびに1つ、いつも同じ向き。'],
    riders: ['pan', 'yubin', 'tokei', 'haha'],
    hello: '赤ちゃんを抱いた人が来ました。小さい声で話します。',
    stops: 5,
    at: 5,
    walks: true,
    told: {
      pan: [
        '細長いパンを、海にひたして待っている人がいます。',
        'チョココロネは、まだ売れ残っています。',
        'メロンパンが3つ。1つもへっていません。',
        '長いパンから、わたあめが出ています。できたてです。',
        '長くて白いパンを持った人が、電話で値切られています。',
      ],
      yubin: [
        '長い棒を持った人が、海からの返事を待っています。',
        '目をつぶっています。「前髪は残して」と聞こえます。',
        '目をつぶっています。いま、いちばん上ですね。言わないでください。',
        '目をつぶっています。「せっけん貸して」と聞こえます。',
        '八百屋の人です。大根と電話を、1本ずつ持っています。',
      ],
      tokei: [
        '長い棒の先が、12秒に1回しずみます。本人は寝ています。',
        'しましまの物が、同じ所で回っています。ねじなら、もうしまっています。',
        '船のえんとつが、しましまです。1分に親指1本ぶん進みます。',
        'けむりの出かたが、いつもより4分おそいです。',
        '電話の人は、20分前から同じ所にいます。右手の物が太いです。',
      ],
      haha: [
        'つりの人です。糸を持ったまま、自分が先に寝ました。',
        'しましまの人が、ずっと立っています。ひざがじょうぶです。',
        '大きい頭が3つ、ならんで寝ています。うらやましいです。',
        '白いけむりが、空の背中をとんとんしています。',
        '電話をしながら、大根を抱っこしています。首がすわっています。',
      ],
    },
    met: {
      pan: ['フランスパンで背中をかいている人がいます。もう売れません。', '背中をかいたフランスパンが、こっちへ来ました。先が少しへっています。'],
      yubin: ['1軒ずつ、中をのぞいている人がいます。配達ではなさそうです。', 'さっき1軒ずつのぞいていた人です。こんどは、ごみ箱を見ています。'],
      tokei: ['しましまの人が、1分に120歩で歩いています。電話はつながっていません。', 'しましまの人です。1分に140歩になりました。'],
      haha: ['しましまの人が、だれかを呼んでいます。泣きそうなのは、あの人のほうです。', 'さっき呼んでいた人です。声が、かれてきました。'],
    },
    wrong: [
      '長いの持ってる。でも、しましまじゃない。つりの人。',
      'しましま、いた！ ……とこ屋さんの棒だった。',
      'しましまの船がいる。お父さんは、あんなに大きくない。',
      'けむりだけ。お父さん、おふろに入ってる場合じゃない。',
      '電話してる！ 長いの持ってる！ ……大根だった。',
    ],
    found: 'お父さん、いた！ おーい、上！ 上！',
    after: 'お父さんは最初に「どこに行ってたの」と言いました。女の子も同じことを言いました。',
  },
];
/** How many more stops there are after somebody went up in vain. */
export const MORE = 2;

/* ---------- an evening ---------- */
export type Aboard = RiderId | 'seeker';
export interface Told {
  search: number;
  who: Aboard;
  place: number;
  text: string;
  /** The stop at which it was said, from 1. */
  stop: number;
}
export interface Evening {
  search: number;
  /** Who sits in which gondola: the step at which each got in. */
  seats: readonly { who: Aboard; from: number }[];
  /** The step at which the wheel stands. */
  at: number;
  stops: number;
  left: number;
  /** Where the lost thing is now. */
  lost: number;
  notes: readonly Told[];
  /** What was called down at this stop. */
  now: readonly Told[];
  tries: number;
  found: boolean;
  /** Found before it was dark for the first time. */
  light: boolean;
}

export const begin = (search: number): Evening => {
  const s = SEARCHES[search]!;
  return { search, seats: [], at: 0, stops: 0, left: s.stops, lost: s.at, notes: [], now: [], tries: 0, found: false, light: false };
};
/** Where somebody is who got in at step `from`: 0 the platform, 3 the top. */
export const placeOf = (from: number, at: number): number => (((at - from) % STEPS) + STEPS) % STEPS;
export const atPlatform = (e: Evening): Aboard | null => e.seats.find((s) => placeOf(s.from, e.at) === 0)?.who ?? null;
export const isAboard = (e: Evening, who: Aboard): boolean => e.seats.some((s) => s.who === who);

/** Whether `who` can get in now: the gondola at the platform is empty, and in the dark only the one who looks goes up. */
export function canBoard(e: Evening, who: Aboard): boolean {
  if (e.found || atPlatform(e) || isAboard(e, who)) return false;
  return who === 'seeker' || (e.left > 0 && !isAboard(e, 'seeker') && SEARCHES[e.search]!.riders.includes(who));
}
export const board = (e: Evening, who: Aboard): Evening => (canBoard(e, who) ? { ...e, seats: [...e.seats, { who, from: e.at }] } : e);
/** Whoever has got in and not gone up yet may get out again. */
export const unboard = (e: Evening, who: Aboard): Evening => ({ ...e, seats: e.seats.filter((s) => s.who !== who || s.from !== e.at) });
/** The wheel turns only with somebody in it; in the dark only for the one who looks. */
export const canTurn = (e: Evening): boolean => !e.found && (isAboard(e, 'seeker') || (e.left > 0 && e.seats.length > 0));

const before = (place: number): number => (place === 1 ? 5 : place - 1);

function say(e: Evening, who: RiderId, place: number): string {
  const s = SEARCHES[e.search]!;
  if (s.walks && place === e.lost && s.met?.[who]) {
    if (who === 'yubin' && EYES_SHUT.includes(place)) return HEARD;
    const met = s.met[who]!;
    return met[e.notes.some((n) => n.who === who && met.includes(n.text)) ? 1 : 0];
  }
  return s.told[who]![place - 1]!;
}

/** The wheel has come to stand at step `at`: what is lost walks on, everybody up there calls down, whoever is at the platform gets out. */
export function stand(e: Evening, at: number): Evening {
  if (at <= e.at) return e;
  const s = SEARCHES[e.search]!;
  const next: Evening = { ...e, at, stops: e.stops + 1, left: Math.max(0, e.left - 1), lost: s.walks ? before(e.lost) : e.lost };
  const now: Told[] = [];
  let { tries, found, left } = next;
  let seats = e.seats.filter((x) => placeOf(x.from, at) !== 0);
  for (const seat of seats) {
    const place = placeOf(seat.from, at);
    if (seat.who === 'seeker') {
      tries += 1;
      found = place === next.lost;
      if (!found) left = Math.max(left, MORE);
      now.unshift({ search: e.search, who: 'seeker', place, text: found ? s.found : (s.wrong[place - 1] ?? ''), stop: next.stops });
    } else now.push({ search: e.search, who: seat.who, place, text: say(next, seat.who, place), stop: next.stops });
  }
  // One look is all there is: whoever looked is let out and may try again.
  seats = seats.filter((x) => x.who !== 'seeker');
  return { ...next, seats, left, tries, found, light: found && next.stops <= s.stops, now, notes: [...e.notes, ...now] };
}

/* ---------- the end ---------- */
/** What 部長 says, who holds the button when the visitor rides, at each place. */
export const BUCHOU: Five = [
  'タコだ。わたしは最初から分かっていた。聞かれなかっただけだ。',
  'とこ屋の棒だ。食べた人がいないのは、そのためだ。',
  'ガスのタンクだ。会議室にしては、窓がない。',
  '銭湯のえんとつだ。さくらんぼは、もう取れた。',
  'アンテナだ。ねこは、あれから毎日入っている。八百屋はラジオにした。',
];
/** The most the wheel may turn while somebody looks: the last place before the platform. */
export const limitOf = (e: Evening): number | null => {
  const s = e.seats.find((x) => x.who === 'seeker');
  return s ? s.from + 5 : null;
};

/** What the visitor may guess before the ride shows it: the three places whose secret the searches need not give away. */
export interface Guess { place: number; choices: readonly [string, string, string]; right: number }
export const GUESSES: readonly Guess[] = [
  { place: 1, choices: ['干した上着', '干したタコ', '風船の束'], right: 1 },
  { place: 2, choices: ['とこ屋の棒', '回る人形', 'パン屋の看板'], right: 0 },
  { place: 3, choices: ['ならんだ気球', 'お寺の屋根', 'ガスのタンク'], right: 2 },
];
export const guessOf = (place: number): Guess | null => GUESSES.find((g) => g.place === place) ?? null;

/** Which words are about the thing itself (the socks and the angler stand at the same place as the octopus). */
const about = (n: Pick<Told, 'search' | 'who' | 'place'>): boolean =>
  n.who !== 'seeker' && !(n.who === 'yubin' && EYES_SHUT.includes(n.place)) &&
  (n.search === 0 || (n.place === 2 && n.search === 2) || (n.place === 3 && n.search === 2 && n.who !== 'tokei') || (n.place === 5 && n.search === 1) || (n.place === 4 && n.search === 2));
const isMet = (text: string): boolean => SEARCHES.some((s) => Object.values(s.met ?? {}).some((m) => m.includes(text)));

/** What the visitor heard about the thing at a place: at most `max` people, each once. */
export function memory(notes: readonly Told[], place: number, max = 2): Told[] {
  const picked: Told[] = [];
  for (const n of notes) if (n.place === place && about(n) && !isMet(n.text) && picked.length < max && !picked.some((p) => p.who === n.who)) picked.push(n);
  return picked;
}
/** Whether somebody has already called down what it is. */
export const known = (notes: readonly Told[], place: number): boolean =>
  notes.some((n) => n.who === 'seeker' && n.place === place && (n.search < 2 || place === 2));

/** The riddles the visitor can send: words really heard, about a thing that can be guessed. */
export const riddles = (notes: readonly Told[]): Told[] =>
  [3, 1, 2].flatMap((place) => memory(notes, place, 4)).sort((a, b) => Number(b.who === 'pan') - Number(a.who === 'pan'));
export const riddleHash = (n: Told): string => `#nazo=${n.search}-${n.who}-${n.place}`;
/** The riddle in an address, or null when there is none such. */
export function readRiddle(hash: string): Told | null {
  const m = /^#nazo=([0-2])-(pan|yubin|tokei|haha)-([1-3])$/.exec(hash);
  if (!m) return null;
  const n = { search: Number(m[1]), who: m[2] as RiderId, place: Number(m[3]), stop: 0 };
  const text = SEARCHES[n.search]!.told[n.who]?.[n.place - 1];
  return text && about(n) ? { ...n, text } : null;
}
