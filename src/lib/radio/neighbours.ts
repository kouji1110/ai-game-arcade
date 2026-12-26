import type { Actors } from './cast';

/**
 * 「声の人たち」 on the radio page: a house of twenty windows, one for each voice. One question is put to all of them,
 * and each answers with a line it has really said on the air, taken out of its place. Nothing is written for them:
 * `tests/radio-neighbours.test.ts` fails when an answer is not in the programme or has no recording.
 * Never a line of つづきの電話 (its stories hide things).
 */
export const QUESTIONS = [
  { id: 'ima', ask: 'いま、何をしていますか' },
  { id: 'purin', ask: '冷蔵庫のプリン、食べましたか' },
  { id: 'watashi', ask: 'わたしのこと、どう思いますか' },
  { id: 'rainen', ask: '来年の目標は？' },
] as const;
/** The fifth question is the one of the hour: at night, in the first week of the year, or on any other day. */
export const HOUR_QUESTIONS = {
  iikoto: 'きょう、いいことありましたか',
  yoru: 'まだ起きていますか',
  tama: 'お年玉、くれますか',
} as const;
export type HourQuestion = keyof typeof HOUR_QUESTIONS;
export type QuestionId = (typeof QUESTIONS)[number]['id'] | HourQuestion;

/** Japan's clock: nine at night to five in the morning; 1–7 January, by day. */
export function hourQuestion({ month, date, hour }: { month: number; date: number; hour: number }): HourQuestion {
  if (hour >= 21 || hour < 5) return 'yoru';
  return month === 1 && date <= 7 ? 'tama' : 'iikoto';
}

export interface Neighbour {
  id: Actors;
  /** Under the window, at most five letters. */
  short: string;
  /** Who this voice is in the programmes. */
  parts: string;
  says: Record<QuestionId, string>;
}

/** From the top left; whoever stands beside another should have another shadow. */
export const NEIGHBOURS: readonly Neighbour[] = [
  { id: 'desk', short: '当直', parts: '当直', says: { ima: 'いまはわたしが全部やっています。', purin: 'わたしがですか。', watashi: '……さわやかじゃないですか。', rainen: 'とてもよかったので、また来週、休もうと思います。', iikoto: '……200円、入っていました。', yoru: '近くに聞こえていたら、夜のせいです。', tama: '……おいくらですか。' } },
  { id: 'sorin', short: 'こたつ', parts: 'こたつ、町長', says: { ima: 'もしもし。うちの庭にカメが来とる。', purin: 'わしの中じゃ。', watashi: 'そろそろ覚えんか。', rainen: '立てと言われても立てん。', iikoto: '自己新記録じゃ。', yoru: 'むかし、100年ねむる城があった。', tama: '「はずれはティッシュです」' } },
  { id: 'hau', short: '夜中の人', parts: '夜中の2時に手紙を書く人', says: { ima: '「いま、夜中の2時です。決めました」', purin: '「きのうの手紙はなかったことに、してください」', watashi: 'すこしまじめすぎます。', rainen: '「あす、仕事をやめてラクダを飼います」', iikoto: '「朝、起きたら、ふつうの気持ちでした」', yoru: 'あの、今夜、うちの犬の声が出ないんです。', tama: '「感動して消さずに返しました」' } },
  { id: 'itako', short: 'パン屋', parts: '角のパン屋', says: { ima: '留守です。', purin: '留守なので、分かりません。ふふん、ふん。', watashi: 'あら。……半額です。', rainen: 'ですから、焼きすぎていないと、伝えてください。', iikoto: '「1時間たっても、だれも来ません」', yoru: 'わたしは出番がありませんでした。', tama: 'ただいま、留守にしております。' } },
  { id: 'hut', short: '観測小屋', parts: '観測小屋', says: { ima: 'ついているかどうかの、観測です。', purin: '食べていない。', watashi: '名前もたぶん知っている。', rainen: '変わりません。', iikoto: '元気は、はかっていません。', yoru: '午前3時からも同じです。', tama: 'もう済んだ。' } },
  { id: 'rito', short: '時計', parts: '止まった時計、局のとなりの人', says: { ima: '自転車の鍵をさがしています。', purin: '「かためで、とても好みでした」', watashi: 'かわいそうに。', rainen: 'コツは待つことです。動くと、はずれます。', iikoto: '「花だんコンクールでまた、2位でした」', yoru: '「だれか起きていますか」でしょう。', tama: '聞こえません。止まっているもので。' } },
  { id: 'zunko', short: 'ひまわり', parts: 'ひまわりの人、炊飯器', says: { ima: '何も言わずにくつ下をさがします。', purin: 'だまって、おかわりします。', watashi: '「かっこ悪いと言われますが、待ち合わせには便利です」', rainen: '「40本、咲きました。来年も全部、まきます」', iikoto: '「ことしは、2万粒、とれました」', yoru: '夜は眠れない人に話しかけます。', tama: '2,000円です。' } },
  { id: 'anc', short: '実況', parts: '実況、ルーター', says: { ima: '部長を見ています！　動いていません！', purin: 'ちがいます！', watashi: '正解！', rainen: '「あと1本見たら入る」と言いました！', iikoto: 'もう一歩、出ました！', yoru: 'では、まばたきをします！', tama: 'できません。' } },
  { id: 'himari', short: '洗濯機', parts: '洗濯機、プリンの人', says: { ima: 'もう片方は、いまあらっています。', purin: '……弁護士を呼びます。', watashi: '「追伸。さっきのは言いすぎました」', rainen: '「ただし、忘れることは、ありません」', iikoto: '「3番バスで席をゆずりました」', yoru: '上の階の足音が気になるんです。', tama: 'わたしを疑っているんですか。' } },
  { id: 'kohaku', short: 'テレビ', parts: 'つかないテレビ、そば屋にかけた人', says: { ima: 'いま大事な話をしています。あとにしてください。', purin: '「落とし主の方、すみません」', watashi: 'おめでとうございます。1日2回は立派な成績です。', rainen: '「これからは匿名希望でお願いします」', iikoto: '「先月、ついに直りました」', yoru: 'あの夜から、わたしはつきません。', tama: '……また頼みます。' } },
  { id: 'kotaro', short: 'クイズ', parts: 'クイズの人、お掃除ロボット', says: { ima: '「クイズです。わたしのめがねは、どこでしょう」', purin: '「たいへん、はずかしかったです」', watashi: '「わたしもまだ見ていないんです」', rainen: '「かかしを、10人に増やすそうです」', iikoto: '「夕飯はからあげでした」', yoru: '「クイズです。夜中に庭で音がしました」', tama: 'みなさん、ゆずりあってお通りください。' } },
  { id: 'road', short: '道の係', parts: '道の係', says: { ima: 'もう4分、どちらも動きません。いい町です。', purin: '乗っている人はいません。さっきまで町長がいました。', watashi: 'カメではなく、見物の車が原因です。', rainen: 'あきらめて並んでください。', iikoto: '川ぞいの道はカモの親子が通ります。', yoru: '押さずに待っている方。もう6分です。', tama: '駅前の自動販売機に列ができています。' } },
  { id: 'akashi', short: '冷蔵庫', parts: '冷蔵庫、元・部長', says: { ima: '夜です。もう少し小さい声で。', purin: 'なお、プリンには名前が書いてあります。', watashi: '……きみ、よくやっているな。', rainen: 'では、休み方を教えよう。まずすわる。', iikoto: '本日、2回めの当たりです。', yoru: 'はい、深夜の係です。', tama: '白菜は経費で落ちる。' } },
  { id: 'usagi', short: '図書館', parts: '図書館の人、プリンター', says: { ima: '「この手紙は、7回めの下書きです」', purin: '言いたくありません。', watashi: 'だいたい。', rainen: '「なので7回めは用件を書かないことにします」', iikoto: '少しらくになりました。', yoru: 'あした、6時に起こしてほしいんです。', tama: '紙がありません。' } },
  { id: 'tsurugi', short: '鍋の人', parts: '鍋の人、ポット', says: { ima: 'エレベーターが止まりました。3階と4階のあいだです。', purin: '「さしひき、200円のお返しです」', watashi: 'なれるほうを選びます。', rainen: '「1日と4時間で帰ってきました。新記録です」', iikoto: 'わきました。', yoru: 'ひとりで、わいていました。', tama: '「役員会でもめています」' } },
  { id: 'cul', short: '喫茶', parts: '喫茶の店主、扇風機', says: { ima: '……扇風機です。寝ていました。', purin: 'それも見なかったことに。', watashi: 'いい声です。わたしが回っていれば、ふるえます。', rainen: '「16時、『あきらめる』」', iikoto: 'きのう、看板が、2枚売れました。', yoru: 'はい、おしまい。首はらくになりました。', tama: 'アイス屋です。寒い日はひまなんです。' } },
  { id: 'kiritan', short: '放送部', parts: '学校の放送部、体重計', says: { ima: '九九をいっしょに言ってください。7の段。', purin: '本当は、18グラム増えています。', watashi: '100グラムより小さいことは、言わないんです。', rainen: '「それからは、『げんきです』と、書いています」', iikoto: 'チーズを1枚食べた、直後です。', yoru: '体重計です。夜中に1度だけ乗られました。', tama: '返品できますか。' } },
  { id: 'hall', short: '役場', parts: '役場のお知らせ係', says: { ima: 'まだ終わっていないためです。', purin: '理由は聞かないでください。', watashi: 'お気持ちだけで、けっこうです。', rainen: '新しく、すわって、うなずくだけの体操ができました。', iikoto: '48万円がうきました。', yoru: '眠くなった方は、どうぞそのまま。', tama: 'おことわりしました。' } },
  { id: 'tsumugi', short: 'レンジ', parts: '電子レンジ、橋で待つ人', says: { ima: 'あの、いま、橋の上で友だちを待ってるんです。', purin: 'わたしです！ まちがいありません！', watashi: '仕様です！', rainen: '「ことしの目標は去年と、同じです」', iikoto: '「拍手がおきました」', yoru: '3番の「つけたまま、寝ている」です。', tama: 'わたしでもありません！ 手ぶらでした！' } },
  { id: 'metan', short: '暗い所の人', parts: '暗いところからかけてくる人', says: { ima: 'もしもし。暗いところから、かけています。', purin: 'ちがうんです。ずっとなんです。', watashi: '「作った人は、もう書くことがなかったのだと思います」', rainen: '音量を上げてみます。', iikoto: '「役場で歌詞を見せてもらいました」', yoru: 'まだ暗いところにいます。', tama: '「1つくらいすぐ出てくると、思います」' } },
];

/** Whose window it is: the commentator whispers with the same voice. */
export const windowOf = (voice: string): Actors | undefined => (voice === 'ancw' ? 'anc' : NEIGHBOURS.find((n) => n.id === voice)?.id);

/** On the board above the roof the brackets of a letter are not needed. */
export const bare = (text: string) => text.replace(/^「(.*)」$/, '$1');
