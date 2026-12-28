/**
 * 古本: three stories whose book had an owner before. The lines are theirs, and who it was can be told from nothing else.
 * Each wrong answer fits some of the lines; only the right one fits all of them. `at` is copied letter for letter.
 */
import { NOTES } from './sen';

type Note = (typeof NOTES)[number]['id'];
export interface Furuhon {
  id: string;
  lines: readonly (readonly [at: string, note?: Note])[];
  who: readonly string[];
  answer: number;
  /** Told after the answer. */
  why: string;
}
export const FURUHON: readonly Furuhon[] = [
  {
    id: 'nanakai-de',
    lines: [
      ['ぼくは七を押していて、六はもう光っていた。', 'maru'],
      ['扉の前のぼくが、よけなければならない。', 'maru'],
      ['ぼくはばねを指で押して、はなした。'],
      ['それでも三日めの昼に階段で七階まで上がった。', 'namida'],
      ['「……まあ、押したり、戻したり」', 'hatena'],
      ['ぼくは紙をたたんで、階段をおりた。', 'namida'],
      ['病院のベッドと、図書館の扉と、どこかの遊園地のびっくり箱に入った。', 'hatena'],
      ['一階から六階までは二十秒ある。', 'bikkuri'],
      ['八階で開いた。', 'maru'],
      ['下りのエレベーターで、ぼくは六を押した。', 'maru'],
    ],
    who: ['ばねを作る人', 'エレベーターを点検する人', '結婚式の司会の人'],
    answer: 1,
    why: '階段を使われた所に、なみだが2つ。「二十秒ある」にびっくりしたのは、おそすぎるからです。ばねは、エレベーターの底にも入っています。',
  },
  {
    id: 'hoshi-hitotsu',
    lines: [
      ['本当に痛くなかった。', 'maru'],
      ['ちゃんとやったのか、不安になる。', 'namida'],
      ['あめの袋をあけたら、全員がこちらを見た。', 'bikkuri'],
      ['奥の席のいすが、ぐらぐらする。', 'bikkuri'],
      ['店主より：すみません。', 'hatena'],
      ['あめは、がまんした。', 'maru'],
      ['奥の席に知らない若い男がすわって、ぐらぐらさせて喜んでいた。', 'namida'],
      ['いすがぐらぐらすると言うと、若い店長が「わざとそうしてあります」と言った。', 'bikkuri'],
    ],
    who: ['ラーメン屋さん', '図書館の人', '歯医者さん'],
    answer: 2,
    why: '線があるのは、あめの話と、ぐらぐらする所ばかり。ぐらぐらするいすが、歯に思えてしかたないようです。',
  },
  {
    id: 'mikan-ga-hitotsu',
    lines: [
      ['十二月三十日に腰をやったじいちゃんが、寝たまま言った。', 'bikkuri'],
      ['「賢いな」と、じいちゃんは寝たまま言った。', 'maru'],
      ['甘酒の鍋を運び、提灯の電池を替え、じいちゃんに湿布を貼り、', 'wara'],
      ['みかんは大きな木の箱に入れて、鐘つき堂まで一輪車で運んだ。', 'maru'],
      ['十二時を過ぎたころ、足の指の感覚がなくなった。', 'hatena'],
      ['座敷まで走った。', 'namida'],
      ['橦木がななめに当たって、ごおん、ではなく、がおん、と鳴った。', 'hatena'],
      ['鐘つき堂まで聞こえる声が出るのなら、腰はもうだいぶいいのだと思う。', 'maru'],
    ],
    who: ['お寺のおしょうさん', 'みかんを売る八百屋さん', '整骨院の先生'],
    answer: 2,
    why: '重い箱を持たずに一輪車で運んだら花丸、寒い夜に急に走ったらなみだ。腰が心配で、みかんのなぞには1本も線がありません。',
  },
];
export const furuhonOf = (id: string): Furuhon | undefined => FURUHON.find((f) => f.id === id);
