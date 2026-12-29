/**
 * 「川に入ったのは私です」 (until 第619回 「その時間、店にいましたよね」, which told the answer): what 戸田さん says, the papers that are left, and what happens when one is laid on the other.
 * The truth and the order in which he gives way: docs/works/mysteries/toda.md. Knows nothing of the screen.
 */
export type Face = 'calm' | 'proud' | 'thin' | 'away';
/** `carve`: what he has cut into the stone himself when he comes with this excuse. It is struck out when the excuse falls. */
export interface Say { id: string; tab: string; text: string; carve?: string }
export interface Paper { id: string; tab: string; title: string; from: string; kind: 'photo' | 'rows' | 'words'; rows?: [string, string][]; text?: string }
interface Reply { say: string; face: Face }
interface Hit extends Reply { on: [string, string][]; gap: string; drop: string[]; add: string[]; day?: true; end?: true; /** Holds only once this saying has fallen. */ after?: string; next: string }

export const SAYS: Say[] = [
  { id: 'dete', tab: '声がして', text: '橋のほうで大きな声がしたので、すぐ店をとび出しました。' },
  { id: 'kutsu', tab: '靴', text: '靴のまま川に入りました。右も左も流されて、それきりです。' },
  { id: 'kara', tab: '店は空', text: 'そのあいだ、店は空っぽです。働いているのは私1人ですから。' },
  { id: 'hoka', tab: 'ほかの人', text: '子どもは私が抱いて店まで運びました。ほかに男の人なんていませんよ。' },
  { id: 'hi', tab: 'お客の日', text: 'そのお客が来たのは、ほかの日です。12日は、えさなんて1つも売れてません。', carve: 'その日は 客もなく' },
  { id: 'boushi', tab: '帽子', text: '帽子は店に置いて走りました。1つしかない、大事な帽子ですから。', carve: '帽子を置いて 走り' },
  { id: 'tokei', tab: 'レジの時計', text: 'あのレジは30分ばかり進んでたんです。だから本当は、3時半の客ですよ。', carve: '店の時計は 進んでいたが' },
  { id: 'hashitta', tab: '売って走った', text: 'えさを売って、それから走ったんです。店から川まで4分ですから。', carve: 'えさを売ってから 走り' },
  { id: 'mita', tab: '見てただけ', text: '配達の人は、岸で見ていただけです。子どもを川から上げたのは私です。', carve: '見ている人の 前で' },
  { id: 'denwa', tab: '119番', text: '119番も私がかけました。それは調べれば分かります。', carve: '119番も かけた' },
];
export const PAPERS: Paper[] = [
  { id: 'shashin', tab: '写真', title: '新聞の写真', from: '3月13日の朝刊', kind: 'photo', text: '3月12日 16時19分、店の前。毛布の子どもと戸田さん。手前に長ぐつ。' },
  { id: 'hikae', tab: 'レジ', title: '店の控え', from: '3月12日のレジの紙', kind: 'rows', rows: [['15:41', 'おもり　2点　係 戸田'], ['15:57', 'えさ　1点　係 戸田'], ['16:25', 'お茶　1本　係 戸田']] },
  { id: 'hashi', tab: '橋', title: '橋のカメラ', from: '市が付けたもの。時計は消防と同じ', kind: 'rows', rows: [['15:53', '子どもが落ちる'], ['15:55', '男の人が川に入る'], ['15:59', '子どもを岸に上げる。遠くて顔は見えない']] },
  { id: 'kyaku', tab: 'お客', title: 'えさを買ったお客の話', from: 'きのう、電話で', kind: 'words', text: '3月12日ですよ。娘の結婚式の前の日ですから。えさを包んでもらっていたら、橋のほうで大きな声がして、戸田さんは「なんだろうね」と言いました。それから、ゆっくりおつりを数えてくれました。' },
  { id: 'kisha', tab: '記者', title: '記者のカメラ', from: '写真に残っていた時刻', kind: 'rows', rows: [['16:19', '店の前。戸田さんと子ども'], ['16:22', '救急車が出る'], ['16:24', '店の中。お茶を買うところ']] },
  { id: 'shoubou', tab: '通報', title: '119番の記録', from: '消防署　16時10分に受ける', kind: 'words', text: '「釣具店の戸田です。子どもが川に落ちたらしいです。息はしています。口はまだきけません」「どのあたりですか」「ちょっと待って。……いま聞きました。橋の下だそうです」' },
  { id: 'haitatsu', tab: '配達', title: '配達の紙', from: '木下（22歳）の3月12日', kind: 'rows', rows: [['15:50', '橋のたもとの家　配達ずみ'], ['16:31', 'つぎの家　配達ずみ。28分おくれ'], ['わけ', '服がぬれたため']] },
  { id: 'techo', tab: '手帳', title: 'おばあさんの手帳', from: '3年前に亡くなった、子どもの祖母', kind: 'words', text: '男の人が川から上げてくれた。帽子で顔は見えず。わたしは膝がわるく、電話もない。先に店へ行ってもらう。店に着くと戸田さんがゆいの横にいた。何度もお礼を言う。「いいえ」と言われる。' },
];

export const START = { says: ['dete', 'kutsu', 'kara', 'hoka'], papers: ['shashin', 'hashi', 'hikae', 'kyaku', 'kisha', 'haitatsu', 'techo'] };

/**
 * All the papers but one lie there from the start: while each came when it was wanted, the newest was always the answer (第619回).
 * Three threads that fall in any order (the voice, the cap, the other man); only when all three are down comes the last paper.
 */
export const HITS: Hit[] = [
  { on: [['dete', 'kyaku'], ['kara', 'kyaku']], gap: '橋で声がしたあと、戸田さんは店でおつりを数えていた。', say: 'ああ、あの人。よく日をまちがえるんですよ。', face: 'thin', drop: ['dete', 'kara'], add: ['hi'], next: '' },
  { on: [['dete', 'hikae'], ['kara', 'hikae']], gap: 'だれもいないはずの店で、15時57分にえさが売れている。', say: '……レジの時計がね、進んでたんです。', face: 'thin', drop: ['dete', 'kara'], add: ['tokei'], day: true, next: '' },
  { on: [['hi', 'hikae']], gap: '1つも売れていないはずの日に、えさが1点売れている。', say: '……レジの時計がね、進んでたんです。', face: 'thin', drop: ['hi'], add: ['tokei'], day: true, next: '' },
  { on: [['tokei', 'kisha']], gap: '30分進んだはずのレジが、記者のカメラと1分しかちがわない。', say: 'じゃあ、合ってたのかもしれませんね。でも、売ってから走ったんです。', face: 'away', drop: ['tokei'], add: ['hashitta'], day: true, next: '' },
  { on: [['tokei', 'kyaku']], gap: '本当に3時半なら、まだだれも川に落ちていない。橋の声は聞こえない。', say: 'よく覚えてますね、あの人は。……まあ、売ってから走ったんです。', face: 'thin', drop: ['tokei'], add: ['hashitta'], day: true, next: '' },
  { on: [['hashitta', 'hashi']], gap: 'えさが売れる2分前に、もう男の人が川に入っている。', say: '……4分は、言いすぎました。', face: 'away', drop: ['hashitta'], add: [], next: '' },
  { on: [['kutsu', 'shashin']], gap: '流されたはずの足もとに、長ぐつがある。', say: 'はきかえたんですよ、店で。帽子だってかわいてるでしょう。置いて出たんです。', face: 'proud', drop: ['kutsu'], add: ['boushi'], next: '' },
  { on: [['boushi', 'techo']], gap: '子どもを上げた人は、帽子をかぶっていた。帽子を置いて走った人ではない。', say: '……帽子の話は、しなければよかったですね。', face: 'away', drop: ['boushi'], add: [], next: '' },
  { on: [['hoka', 'haitatsu']], gap: '橋のたもとに、服をぬらした男の人がもう1人いた。', say: 'ああ、配達の人。いましたね。見てただけですよ。', face: 'thin', drop: ['hoka'], add: ['mita'], next: '' },
  { on: [['hoka', 'techo']], after: 'boushi', gap: '帽子の男の人は、戸田さんではない。男の人は、もう1人いた。', say: '……ああ、配達の人。いましたね。見てただけですよ。', face: 'thin', drop: ['hoka'], add: ['mita'], next: '' },
  { on: [['mita', 'shoubou']], gap: '自分で川から上げたはずの人が、落ちた場所を人に聞いている。', say: 'あなた、釣りはしますか。しない人ほど、川のことを細かく聞くんですよ。……きょうは店を閉めます。', face: 'away', drop: ['mita'], add: [], end: true, next: '' },
];
/** What he brings up himself when everything but `mita` has fallen: the one true line, and the paper that undoes him. */
const LAST = { says: ['denwa'], papers: ['shoubou'], next: '戸田さんは「119番をかけたのも私ですよ」と言いました。その記録がとどきました。' };

/** Good questions that settle nothing: he has an answer, and nobody loses by asking. */
export const DODGES: Record<string, Reply> = {
  'dete hashi': { say: '早いでしょう。近いんですよ、うちは。', face: 'proud' },
  'hi kyaku': { say: '娘さんの式の前の日？ あそこの娘さんは、式を2回あげてますから。', face: 'thin' },
  'hi kisha': { say: 'お茶は売りました。えさの話をしてるんです。', face: 'calm' },
  'boushi shashin': { say: 'ほら、かわいてるでしょう。それが置いて出たしょうこです。', face: 'proud' },
  'boushi hashi': { say: '遠くて、帽子までは写ってませんね。', face: 'calm' },
  'tokei hikae': { say: 'ですから、その紙がまちがってるんです。', face: 'calm' },
  'tokei hashi': { say: '市のカメラは合ってるでしょう。進んでたのは、うちのレジです。', face: 'calm' },
  'hashitta hikae': { say: 'ええ、売りました。それはもう認めたでしょう。', face: 'calm' },
  'hashitta kyaku': { say: '「なんだろうね」と言って、走ったんです。', face: 'thin' },
  'hashitta kisha': { say: 'それは帰ってきてからの写真です。', face: 'calm' },
  'hoka techo': { say: 'その帽子の男の人が、私です。', face: 'proud' },
  'hoka hashi': { say: 'そこに写っている男の人が、私ですよ。ありがたいですね、残っていて。', face: 'proud' },
  'mita haitatsu': { say: '見てるだけでも、ぬれるんですよ。はねるから。', face: 'thin' },
  'mita techo': { say: '……帽子の話は、もうやめましょう。', face: 'thin' },
  'mita hashi': { say: 'カメラの外にいたんです。見てただけなので。', face: 'thin' },
};
/** Doubts that miss. He is glad of them, and the stone gets one more line. */
const MISSES: Record<string, Reply> = {
  'denwa shoubou': { say: 'ほら、合ってるでしょう。そこを見てほしかったんです。', face: 'proud' },
  'kutsu hashi': { say: 'ほら、川に入ってるでしょう。靴のままで。', face: 'proud' },
  'hoka shashin': { say: 'いい写真でしょう。店にも、かざってあります。', face: 'proud' },
};
const PROUD: Record<string, string> = {
  shashin: 'いい写真でしょう。どこも、おかしくありませんよ。',
  hikae: 'それは釣具の売り上げです。よく見てくださいよ。',
  hashi: 'その映像なら、町の人はみんな見ました。',
  kyaku: 'いいお客さんです。いまでも来ますよ。',
  kisha: 'あの記者さんは、お茶を1本買ってくれました。',
  shoubou: 'それと、いまの話と、何の関係があります？',
  haitatsu: '配達の人のことは、配達の人に聞いてください。',
  techo: 'いいおばあさんでした。お礼を、何度もね。',
};
/** What the stone says from the start, and what is carved for every doubt that missed. The last one gives away why he did it. */
export const STONE = '川に入り 子どもを助けた';
export const CARVES = ['疑われても 怒らず', '靴をなくしても 笑い', '釣りの腕も たしか', 'えさは 朝六時から'];
export const FULL = CARVES.length;

export interface State { says: string[]; papers: string[]; carved: string[]; hits: number[]; day: number; end: '' | 'win' | 'lose' }
export interface Shown extends Reply { how: 'hit' | 'dodge' | 'miss'; gap: string; next: string; state: State }
export const begin = (): State => ({ says: [...START.says], papers: [...START.papers], carved: [], hits: [], day: 4, end: '' });

/** Whether pair `h` holds as things stand: some need another saying to have fallen first. */
const holds = (s: State, h: Hit) => !h.after || s.hits.some((i) => HITS[i]!.drop.includes(h.after!));

export function show(s: State, say: string, paper: string): Shown {
  if (s.end || !s.says.includes(say) || !s.papers.includes(paper)) throw new Error(`not on the counter: ${say} ${paper}`);
  const i = HITS.findIndex((h) => holds(s, h) && h.on.some(([a, b]) => a === say && b === paper));
  if (i >= 0) {
    const h = HITS[i]!;
    const at = s.says.indexOf(say);
    const says = s.says.filter((x) => !h.drop.includes(x));
    says.splice(Math.min(at, says.length), 0, ...h.add);
    const papers = [...s.papers];
    const last = says.length === 1 && says[0] === 'mita';
    if (last) {
      says.push(...LAST.says);
      papers.push(...LAST.papers);
    }
    return { how: 'hit', say: h.say, face: h.face, gap: h.gap, next: last ? LAST.next : h.next, state: { ...s, says, papers, hits: [...s.hits, i], day: s.day - (h.day || last ? 1 : 0), end: h.end ? 'win' : '' } };
  }
  const dodge = DODGES[`${say} ${paper}`];
  if (dodge) return { how: 'dodge', ...dodge, gap: '', next: '', state: s };
  const miss = MISSES[`${say} ${paper}`];
  const carved = [...s.carved, CARVES.find((c) => !s.carved.includes(c))!];
  return { how: 'miss', say: miss?.say ?? PROUD[paper]!, face: 'proud', gap: '', next: `石に「${carved.at(-1)}」と彫られました。`, state: { ...s, carved, end: carved.length >= FULL ? 'lose' : '' } };
}
/** The next pair that does not fit, in the order of HITS. */
export const hintOf = (s: State): [string, string] =>
  HITS.filter((h, i) => !s.hits.includes(i) && holds(s, h)).flatMap((h) => h.on).find(([a, b]) => s.says.includes(a) && s.papers.includes(b))!;
/** The stone, line by line. Whoever solves it without one miss still sees it fill, and in the end only one line of it is true. */
export function stoneOf(s: State): { text: string; off: boolean }[] {
  const own = [...s.hits.flatMap((i) => HITS[i]!.add), ...LAST.says.filter((id) => s.says.includes(id))].map((id) => SAYS.find((x) => x.id === id)!);
  const won = s.end === 'win';
  return [
    { text: STONE, off: won },
    ...own.map((x) => ({ text: x.carve!, off: won ? x.id !== 'denwa' : !s.says.includes(x.id) })),
    ...s.carved.map((text) => ({ text, off: won })),
  ];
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
