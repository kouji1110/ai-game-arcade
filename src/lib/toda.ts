/**
 * 「川に入ったのは私です」: what 戸田さん says, the papers that are left, and what he answers.
 * The core since 第620回: pressed, he always has an excuse ready; praised, he boasts, and a boast shuts the way that excuse would have gone.
 * The truth and the reasons: docs/works/mysteries/toda.md. Knows nothing of the screen.
 */
export type Face = 'calm' | 'proud' | 'thin' | 'away';
export type SayId = 'dete' | 'kutsu' | 'hoka' | 'ageta';
export type PaperId = 'shashin' | 'hashi' | 'hikae' | 'kyaku' | 'haitatsu' | 'techo' | 'shoubou';
export type HomeId = 'mono' | 'reji' | 'miokuri' | 'ashi' | 'kichin' | 'hitori' | 'boushi' | 'tsuri' | 'ochitsuki';
export interface Say { id: SayId; tab: string; text: string }
export interface Paper { id: PaperId; tab: string; title: string; from: string; kind: 'photo' | 'rows' | 'words'; rows?: [string, string][]; text?: string }
/** `carve`: the line he has cut into the stone. `real`: it is true, so it is not struck out in the end. */
export interface Home { id: HomeId; ask: string; say: string; carve: string; real?: true; /** Said instead when he has already boasted of this other thing: he may brag, but not say the opposite of a minute ago. */ after?: [HomeId, string] }
interface Knock { say: SayId; paper: PaperId; /** The boast that shuts his way out. */ door: HomeId; gap: string; fall: string; flee: string; carve: string; /** Said instead when this other boast has made the way out wider. */ wider?: [HomeId, string] }

export const SAYS: Say[] = [
  { id: 'dete', tab: '店を出た', text: '橋のほうで大きな声がしたので、すぐ店をとび出して、川に入りました。' },
  { id: 'kutsu', tab: '靴', text: '靴のまま入りましたから、右も左も流されて、それきりです。' },
  { id: 'hoka', tab: '運んだ', text: '子どもを川から上げて、店まで抱いて運んだのは私です。' },
  { id: 'ageta', tab: '119番', text: '119番も私がかけました。自分で助けて、自分でかけたんです。' },
];
export const PAPERS: Paper[] = [
  { id: 'shashin', tab: '写真', title: '新聞の写真', from: '3月13日の朝刊', kind: 'photo', text: '3月12日 16時19分、店の前。毛布の子どもと戸田さん。手前に長ぐつ。' },
  { id: 'hikae', tab: 'レジ', title: '店の控え', from: '3月12日のレジの紙', kind: 'rows', rows: [['15:41', 'おもり　2点　係 戸田'], ['15:57', 'えさ　1点　係 戸田'], ['16:25', 'お茶　1本　係 戸田']] },
  { id: 'hashi', tab: '橋', title: '橋のカメラ', from: '市が付けたもの。時計は消防と同じ', kind: 'rows', rows: [['15:53', '子どもが落ちる'], ['15:55', '男の人が川に入る'], ['15:59', '子どもを岸に上げる。遠くて顔は見えない']] },
  { id: 'kyaku', tab: 'お客', title: 'えさを買ったお客の話', from: 'きのう、電話で', kind: 'words', text: '3月12日ですよ。えさを包んでもらっていたら、橋のほうで大きな声がして、戸田さんは「なんだろうね」と言いました。それから、ゆっくりおつりを数えてくれました。' },
  { id: 'haitatsu', tab: '配達', title: '配達の紙', from: '木下（22歳）の3月12日', kind: 'rows', rows: [['15:50', '橋のたもとの家　配達ずみ'], ['16:31', 'つぎの家　28分おくれ'], ['メモ', '着がえに時間がかかったため']] },
  { id: 'techo', tab: '手帳', title: 'おばあさんの手帳', from: '3年前に亡くなった、子どもの祖母', kind: 'words', text: '男の人が川から上げてくれた。ぬれた帽子で顔は見えず。わたしは膝がわるいので、先に店へ行ってもらう。店に着くと、戸田さんが孫のゆいの横にいた。何度もお礼を言う。「いいえ」と言われる。' },
  { id: 'shoubou', tab: '通報', title: '119番の記録', from: '消防署　16時10分に受ける', kind: 'words', text: '「釣具店の戸田です。子どもが川に落ちたらしいです。息はしています」「川の、どのあたりですか」「ちょっと待って。……いま聞きました。橋の下だそうです」' },
];
export const HOMES: Home[] = [
  { id: 'reji', ask: 'りっぱなレジですね', say: '父の代からです。気むずかしくてね。ときどき、かってに進むんですよ。', carve: 'レジは 父の代から', real: true, after: ['kichin', '父の代からです。あの引き出しの音がね、いいんですよ。'] },
  { id: 'kichin', ask: 'きっちりした店ですね', say: '毎朝6時の時報で、店の時計をぜんぶ合わせます。レジもです。1分くるったことがありません。', carve: '時計は 一分も くるわず', real: true, after: ['reji', '毎朝6時の時報で、店の時計をぜんぶ合わせます。レジもです。くるったまま店をあけたことは、1日もありません。'] },
  { id: 'miokuri', ask: 'お客さんにやさしいですね', say: 'おつりを渡したら、角をまがるまで見送ります。何があってもです。1人も欠かしたことがありません。', carve: '客は 角まで 見送る', real: true },
  { id: 'ashi', ask: '足が速そうですね', say: '町内で3位です。川までなら2分ですよ。', carve: '足は 町内三位' },
  { id: 'mono', ask: 'ものを大事にしますね', say: 'はくものは、長ぐつ1足だけです。30年、ほかの靴は持ったことがありません。', carve: '長ぐつ一足で 三十年', real: true },
  { id: 'boushi', ask: '帽子、新品みたいですね', say: 'これ、20年めです。1回もぬらしたことがないんです。雨の日は、置いて出ます。', carve: '帽子は ぬらさず', real: true },
  { id: 'hitori', ask: '1人で助けたなんて、すごい', say: 'でしょう。橋のまわりには、おばあさんのほかに、だれもいませんでした。私だけです。', carve: 'たった一人で' },
  { id: 'tsuri', ask: '釣り、うまいんでしょう', say: '冬の川でも、腰までつかりますからね。ぬれるのには、なれてます。', carve: '釣りの腕も たしか' },
  { id: 'ochitsuki', ask: 'いつも落ちついてますね', say: 'あわてたことが、1回もないんです。人に電話するときも、自分の目で見たことしか言いません。', carve: '何があっても あわてず' },
];

export const KNOCKS: Knock[] = [
  { say: 'dete', paper: 'hikae', door: 'kichin', gap: '1分もくるわない時計で、15時57分。男の人が川に入った2分あとに、戸田さんは店でえさを売っている。', fall: '……すぐ、というのは、言いすぎました。', flee: 'ああ、レジの時計がね、進んでたんです。', carve: '店の時計は 進んでいた', wider: ['reji', '言ったでしょう。そのレジは、かってに進むんです。'] },
  { say: 'dete', paper: 'kyaku', door: 'miokuri', gap: '何があっても角まで見送る人は、声がしたからといって走り出せない。', fall: '……見送りましたよ。あのお客も、角まで。', flee: 'そのおつりを渡して、それから走ったんです。', carve: 'おつりを渡してから 走った', wider: ['ashi', 'おつりを渡して、それから走ったんです。2分あれば着きますから。'] },
  { say: 'kutsu', paper: 'shashin', door: 'mono', gap: '1足しかない長ぐつが、流されずに足もとにある。', fall: '……よく写ってますね、長ぐつ。', flee: '流されたから、店でべつのにはきかえたんです。', carve: '靴をなくしても 笑った' },
  { say: 'hoka', paper: 'haitatsu', door: 'hitori', gap: 'だれもいなかったはずの橋のたもとに、着がえるほどぬれた人がいた。', fall: '……配達の人は、数えてませんでした。', flee: 'ああ、いましたね。見てただけですよ。川のそばは、はねるんです。', carve: '見ている人の 前で' },
  { say: 'hoka', paper: 'techo', door: 'boushi', gap: '川から上げた人の帽子は、ぬれていた。戸田さんの帽子は、1回もぬれていない。', fall: '……帽子の話は、しなければよかったですね。', flee: 'その帽子の男の人が、私です。', carve: '帽子の男とは この人', wider: ['tsuri', 'その帽子の男の人が、私です。ぬれるのには、なれてますから。'] },
  { say: 'ageta', paper: 'shoubou', door: 'ochitsuki', gap: '見たことしか言わない人が、「落ちたらしい」と言い、場所を人に聞いている。見ていなかったからだ。', fall: 'あなた、釣りはしますか。しない人ほど、川のことを細かく聞くんですよ。……きょうは店を閉めます。', flee: 'あわてていて、頭がまっ白だったんです。だれだって、そうなるでしょう。', carve: '頭がまっ白でも 助けた' },
];
/** All three must fall before he brings up the call himself. (With two, the third story went away unasked and three papers were never used, 第620回.) */
export const NEEDED = 3;
export const START: { says: SayId[]; papers: PaperId[] } = { says: ['dete', 'kutsu', 'hoka'], papers: ['shashin', 'hashi', 'hikae', 'kyaku', 'haitatsu', 'techo'] };
const LAST = '戸田さんは「119番をかけたのも私ですよ」と言いだしました。その記録がとどきました。';

/** Pairs that settle nothing. Nobody loses by asking: only what he makes of a pair that fits costs a line. */
const DODGES: Record<string, string> = {
  'dete hashi': '早いでしょう。近いんですよ、うちは。',
  'hoka hashi': 'そこに写っている男の人が、私ですよ。ありがたいですね、残っていて。',
  'hoka shashin': 'いい写真でしょう。店にも、かざってあります。',
  'hoka kyaku': 'その人は、店にいたんでしょう。川のことは知りませんよ。',
  'kutsu hashi': 'ほら、川に入ってるでしょう。靴のままで。',
  'kutsu techo': '靴のことは、書いてありませんね。',
};
const PLAIN: Record<PaperId, string> = {
  shashin: 'いい写真でしょう。どこも、おかしくありませんよ。',
  hikae: 'それは釣具の売り上げです。いまの話と、関係ありますか。',
  hashi: 'その映像なら、町の人はみんな見ました。',
  kyaku: 'いいお客さんです。いまでも来ますよ。',
  shoubou: 'それと、いまの話と、何の関係があります？',
  haitatsu: '配達の人のことは、配達の人に聞いてください。',
  techo: 'いいおばあさんでした。お礼を、何度もね。',
};
export const STONE = '川に入り 子どもを助けた';
const CALL = '119番も かけた';
/** Lines there is room for, besides the first one and the call. */
export const ROOM = 6;

export interface State { fallen: SayId[]; homes: HomeId[]; fled: PaperId[]; /** In the order they were cut: a boast or the paper he fled from. */ cut: (HomeId | PaperId | 'call')[]; end: '' | 'win' | 'lose' }
export interface Shown { how: 'praise' | 'fall' | 'flee' | 'plain'; say: string; face: Face; note: string; state: State }
export const begin = (): State => ({ fallen: [], homes: [], fled: [], cut: [], end: '' });

export const calledUp = (s: State): boolean => s.fallen.length >= NEEDED;
export const saysOf = (s: State): SayId[] => (calledUp(s) ? ['ageta'] : START.says.filter((id) => !s.fallen.includes(id)));
export const papersOf = (s: State): PaperId[] => (calledUp(s) ? ['shoubou', ...START.papers] : START.papers);
export const roomOf = (s: State): number => ROOM - s.cut.filter((c) => c !== 'call').length;

const doors = (s: State, k: Knock): number => (s.homes.includes(k.door) ? 0 : 1);
/** He ran away from this paper and the way is still open: it would only be the same excuse again. */
export const spentPaper = (s: State, paper: PaperId): boolean => s.fled.includes(paper) && !s.homes.includes(KNOCKS.find((k) => k.paper === paper)!.door);
/** The cheapest pairs that still bring him down, or nothing when the stone would be full before that. */
export function wayOf(s: State): Knock[] | null {
  const best = (id: SayId) => KNOCKS.filter((k) => k.say === id).sort((a, b) => doors(s, a) - doors(s, b))[0]!;
  const open = calledUp(s) ? [] : START.says.filter((id) => !s.fallen.includes(id)).map(best).sort((a, b) => doors(s, a) - doors(s, b)).slice(0, NEEDED - s.fallen.length);
  const way = [...open, best('ageta')];
  return way.reduce((n, k) => n + doors(s, k), 0) <= roomOf(s) ? way : null;
}
/** The stone is his as soon as nothing can stop it any more: nobody is left to press buttons that cannot help. */
const settle = (s: State): State => (s.end || wayOf(s) ? s : { ...s, end: 'lose' });

export function praise(s: State, id: HomeId): Shown {
  if (s.end || s.homes.includes(id) || roomOf(s) < 1) throw new Error(`cannot praise: ${id}`);
  const h = HOMES.find((x) => x.id === id)!;
  return { how: 'praise', say: h.after && s.homes.includes(h.after[0]) ? h.after[1] : h.say, face: 'proud', note: `石に「${h.carve}」と彫りました。`, state: settle({ ...s, homes: [...s.homes, id], cut: [...s.cut, id] }) };
}
export function show(s: State, say: SayId, paper: PaperId): Shown {
  if (s.end || !saysOf(s).includes(say) || !papersOf(s).includes(paper) || spentPaper(s, paper)) throw new Error(`not on the counter: ${say} ${paper}`);
  const k = KNOCKS.find((x) => x.say === say && x.paper === paper);
  if (!k) return { how: 'plain', say: DODGES[`${say} ${paper}`] ?? PLAIN[paper], face: 'proud', note: '', state: s };
  if (s.homes.includes(k.door)) {
    const state: State = { ...s, fallen: [...s.fallen, say], end: say === 'ageta' ? 'win' : '' };
    const call = !calledUp(s) && calledUp(state);
    return { how: 'fall', say: k.fall, face: 'away', note: [k.gap, call && LAST].filter(Boolean).join(' '), state: call ? settle({ ...state, cut: [...s.cut, 'call'] }) : state };
  }
  const flee = k.wider && s.homes.includes(k.wider[0]) ? k.wider[1] : k.flee;
  return { how: 'flee', say: flee, face: 'thin', note: `逃げられました。石に「${k.carve}」と彫りました。この紙は、うまくほめたあとなら、もう一度使えます。`, state: settle({ ...s, fled: [...s.fled, paper], cut: [...s.cut, paper] }) };
}
/** What he would have answered to the praises nobody used, for whoever has won. */
export const unsaidOf = (s: State): { id: HomeId; say: string }[] =>
  HOMES.filter((h) => !s.homes.includes(h.id)).map((h) => ({ id: h.id, say: h.after && s.homes.includes(h.after[0]) ? h.after[1] : h.say }));
export const saidOf = (s: State, id: HomeId): string => {
  const h = HOMES.find((x) => x.id === id)!;
  return h.after && s.homes.indexOf(h.after[0]) >= 0 && s.homes.indexOf(h.after[0]) < s.homes.indexOf(id) ? h.after[1] : h.say;
};

/** The stone, line by line. An excuse is struck out with the story it was made for; in the end only what is true is left. */
export function stoneOf(s: State): { text: string; off: boolean }[] {
  const won = s.end === 'win';
  return [{ text: STONE, off: won }, ...s.cut.map((c) => {
    if (c === 'call') return { text: CALL, off: false };
    const h = HOMES.find((x) => x.id === c);
    if (h) return { text: h.carve, off: won && !h.real };
    const k = KNOCKS.find((x) => x.paper === c)!;
    return { text: k.carve, off: won || s.fallen.includes(k.say) };
  })];
}
export const TIMES: [string, string][] = [
  ['15:53', 'ゆいさん（4歳）が橋から落ちる'],
  ['15:55', '配達の木下さんが川に入る'],
  ['15:57', '戸田さんは店でえさを売っている。「なんだろうね」'],
  ['15:59', '木下さんが、ゆいさんを岸に上げる'],
  ['16:08', '木下さんが、ゆいさんを抱いて店に着く'],
  ['16:10', '戸田さんが119番にかける'],
  ['16:11', '木下さんは道に置いた車へもどる'],
  ['16:19', '記者「あなたが助けたんですか」。戸田さん「はい」'],
];
