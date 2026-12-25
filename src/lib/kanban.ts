/**
 * The signs of the town (/gallery/kanban/, asked for by a visitor on 2026-12-25). By night the broken lamps leave other
 * words. Drawn in signs/signs.js, printed by scripts/town-signs.mjs. `w` and `h` count squares of the wall.
 */
export interface Sign {
  id: string;
  w: 1 | 2;
  h: 1 | 2;
  /** By day, and what is left of it: letters of `day` in the same order. */
  day: string;
  night: string;
  /** What the town says about it: at most 44 letters, shown once it is dark. */
  say: string;
  /** What happens in the picture besides, for people who cannot see it. */
  alt: string;
  /** A work whose place this could be. */
  go?: { path: string; label: string };
}
/** In the order they hang. The wall has two columns on a phone and four on a wide window, without a gap (tests/kanban.test.ts). */
export const SIGNS: readonly Sign[] = [
  { id: 'karaoke', w: 2, h: 2, day: 'カラオケ', night: 'カオ', say: '丸い窓が2つと玄関。もとからこの建物です。', alt: '丸い2つの窓が目に、赤い玄関が口に見えます。' },
  { id: 'yakiniku', w: 1, h: 2, day: '焼肉まんぷく', night: '肉まん', say: '「肉まんください」と言われるので、作りはじめました。', alt: 'ビルの横の細長い看板。' },
  { id: 'osoba', w: 1, h: 2, day: 'おそば屋さん', night: 'おばさん', say: '出てくるのは、おじさんです。', alt: '筆で書いた木の枠の看板。下に紺ののれん。', go: { path: 'mysteries/uso/hachiji/', label: '毎晩8時のまちがい電話' } },
  { id: 'anshin', w: 2, h: 1, day: '安心ホールディングス', night: '心ホグス', say: '夜だけ、心をほぐす会社です。', alt: '会社の屋上の青い大きな文字。4つの窓だけ明かりがついています。' },
  { id: 'haisha', w: 1, h: 1, day: 'いたくない歯医者', night: 'いたい歯医者', say: '正直でいい、と患者がふえました。', alt: '歯のマークの顔も、笑い顔から怒り顔になります。' },
  { id: 'tabako', w: 1, h: 1, day: 'たばこ', night: 'たこ', say: '夜の店番は8本で、つり銭が早い。', alt: '小さな店の窓からタコが顔を出しています。' },
  { id: 'doubutsu', w: 2, h: 1, day: 'どうぶつ病院', night: 'ぶつ病院', say: '夜の受付は注射だけ。「打つ病院」です。', alt: '待合室に犬がすわっていて、となりの部屋に大きな注射器の影があります。' },
  { id: 'gasorin', w: 1, h: 2, day: 'ガソリンスタンド', night: 'リス', say: '本人は、ずっと前から下にいます。', alt: '高い看板の足もとにリスがすわっています。' },
  { id: 'juku', w: 1, h: 2, day: 'ねむらない塾', night: 'ねむい塾', say: '合格者の声「よくねむれました」。', alt: '4階建ての、明かりのついた1つの窓で、だれかがねています。', go: { path: 'games/oyasumi-danchi/', label: 'おやすみ団地' } },
  { id: 'kuma', w: 2, h: 1, day: 'クリスマス大売り出し中', night: 'クマ出中', say: '「クマが出ている」と読めるので、直すそうです。', alt: '商店街の入口の電球のアーチ。道のまんなかに、目の光る大きな影が立っています。' },
  { id: 'bar', w: 1, h: 1, day: 'バー かもめ', night: 'バー かも', say: '入ってみるまで、バーかどうか分かりません。', alt: 'れんがの壁のネオン。上のかもめの形も消えます。' },
  { id: 'snack', w: 1, h: 1, day: 'スナック 笑子', night: 'ナク 笑子', say: 'ママは「直さなくていいわよ」と言いました。', alt: '桃色のネオンの「笑」の字の下に、なみだが2つ。' },
  { id: 'tokei', w: 2, h: 1, day: 'かならずなおる時計店', night: 'かならずなる時計店', say: 'なおっても、なります。夜中の3時に。', alt: '緑の板壁の丸い時計が、左右にふるえています。', go: { path: 'games/oriru-eki/', label: '降りる駅だけ知っている' } },
  { id: 'kyori', w: 1, h: 2, day: 'もとの場所 40,000km', night: 'もとの場所 40,000km', say: 'まっすぐ行けば着きます。海があります。', alt: '高速道路の緑の案内板。となり町0km、となりの町6km、そのまたとなり13km。夜はいちばん下の行だけ光ります。', go: { path: 'machi/', label: '町の地図' } },
  { id: 'tomare', w: 1, h: 1, day: '止まれ', night: 'まれ', say: 'ここで止まる車は、まれです。', alt: '赤い三角の標識。車のライトで「まれ」だけ光ります。' },
  { id: 'kame', w: 1, h: 1, day: '横断中', night: '横断中', say: '字ではなくカメが動きました。さっきは左でした。', alt: '黄色い標識のカメの絵が、昼は左、夜は右にいます。', go: { path: 'tools/stamp/', label: '部長のスタンプ' } },
  { id: 'yakata', w: 2, h: 1, day: 'うらないの館', night: 'ない館', say: '朝になると、あります。予約もできます。', alt: '紫の館が夜には消えて、星空に点線だけが残ります。' },
  { id: 'kuji', w: 1, h: 1, day: 'たからくじ', night: 'からくじ', say: '1等が出たことは、昼もありません。', alt: '売り場の人がいなくなり、窓が暗くなります。', go: { path: 'lab/', label: '実験室' } },
  { id: 'kuri', w: 1, h: 1, day: 'クリーニング', night: 'クリ', say: 'シャツを取りにきて、栗を1キロ買いました。', alt: 'つるしたシャツが、夜は大きな栗3つにかわります。', go: { path: 'games/yofuke-oden/', label: '夜更けのおでん' } },
  { id: 'piano', w: 1, h: 1, day: 'ピアノ教室', night: 'アノ教室', say: '「ああ、あの教室ね」と、みんな言います。', alt: '壁の下のけんばんの間から、小さな目が2つのぞいています。' },
  { id: 'megane', w: 1, h: 1, day: 'めがねのみえる堂', night: 'めがみえる', say: '「目が見える」店です。夜のほうが、よく見えます。', alt: 'めがねの形の看板の、2つの丸に「め」と「が」。' },
  { id: 'sora', w: 2, h: 1, day: '駐車場 空きあり', night: '空あり', say: 'そらは、あいています。車のほうは満車です。', alt: '駐車場の上に、天の川と流れ星。', go: { path: 'gallery/madogawa-no-seki/', label: '窓側の席' } },
];
