/**
 * 「半分だけ聞こえる電話」: seven telephone calls across the river. The station on this side sends only what is said on
 * this side, the station over there only the other half, both by one clock, so that two phones side by side
 * make the whole call. The rule for a call: heard alone, each half must sound like a call about something else
 * altogether (`mind` in the notes below, never shown), and nobody may say what it is really about.
 *
 * - sofa:  a woman leaving her husband / a man who makes people disappear. Really: a sofa for the dustmen.
 * - nabe:  a bomb is being defused / a mother who has got rid of somebody. Really: his first pork soup.
 * - kotatsu: an astronaut far from home / the police talking to a hostage-taker. Really: two brothers under the こたつ.
 * - tokoya: here both halves are quite ordinary calls, and only together they are not. A dog, and a barber for people.
 * - kon:   an old man who talks to nobody / knocks. Really: a grandchild who does not speak today.
 * - moshi: each half is a call with somebody who answers; together they say the same words at the same time.
 * - shishi: the head of a gang / somebody kept in the dark. Really: the two halves of one lion dancer.
 *
 * Lines: `a:` this side, `b:` the other one, `=:` both at once, `a|b:` two different things at once (split by ／).
 * `・2` alone is a silence of two seconds. （コン。） is a finger on the receiver.
 */
import type { Actors } from '../cast';

export type Side = 'a' | 'b';
export interface Call {
  id: 'sofa' | 'nabe' | 'kotatsu' | 'tokoya' | 'kon' | 'moshi' | 'shishi';
  voices: Readonly<Record<Side, Actors>>;
  /** What each half sounds like on its card: words out of it, letter for letter. */
  bait: Readonly<Record<Side, string>>;
  /** What it really was, said when both halves were heard together. */
  truth: string;
  lines: string;
}

export const CALLS: readonly Call[] = [
  {
    id: 'sofa',
    voices: { a: 'zunko', b: 'kohaku' },
    bait: { a: 'もう、いっしょに暮らせないんです。', b: '足は、はずせますか。' },
    truth: '古いソファを捨てる電話でした。',
    lines: `
a: もしもし。あの……。
b: はい。どうぞ。
a: もう、いっしょに暮らせないんです。
b: 事情はうかがいません。長さは。
a: 12年です。いい時もありました。
b: いえ。センチで、お願いします。
a: あ……180です。
b: 足は、はずせますか。
a: そんなこと、できません。
b: はずすと、半額です。
a: ……かわいそうで。
b: では、そのままで。夜のうちに外へ出してください。
a: 朝までに、ですね。
b: ぬれてもかまいません。名前を書いた紙をはっておいてください。
a: ひとりじゃ動かせないんです。重くて。
b: みなさん、ご近所の方と2人で運ばれます。
a: 中から、何か出てきますか。
b: 100円玉が、よく出ます。
a: ……今夜はさいごに、となりで寝ます。
b: ……では、朝8時に。`,
  },
  {
    id: 'nabe',
    voices: { a: 'rito', b: 'itako' },
    bait: { a: 'カタカタって、音がしてる。', b: '落ちつきなさい。だれも見てないから。' },
    truth: 'はじめて豚汁を作る息子と、母の電話でした。',
    lines: `
a: もしもし。いま、切るところ。
b: 落ちつきなさい。だれも見てないから。
a: 赤いのと青いのがあるんだけど。
b: 赤いほうが先。
a: ……切った。まだ、だいじょうぶ。
b: もっと細かくして。大きいままだと、いつまでも残るから。
a: 手がふるえる。涙で、前が見えない。
b: はじめは、みんな泣くの。わたしも泣いた。
a: 待って。カタカタって、音がしてる。
b: ふたを、しっかり押さえて。
a: あと何分。
b: 20分。そのあいだに、床をふいておきなさい。
a: みんな、もう玄関まで来てる。
b: 先に、お酒を出しておけばいいの。
a: ……音が、とまった。
b: ひと晩おくと、もっといいんだけど。
a: あけるよ。いい？
b: 残ったら、小さく分けて冷凍しなさい。ひと月はもつから。
a: ……あ。うまい。
・1.6
b: お父さんのときも、それでうまくいったの。`,
  },
  {
    id: 'kotatsu',
    voices: { a: 'kotaro', b: 'metan' },
    bait: { a: 'もう、足の感覚がない。', b: '弟だけでも、先に出しなさい。' },
    truth: 'こたつから出ない兄弟に、台所の母がかけた電話でした。',
    lines: `
b: 聞こえてるんでしょう。返事をしなさい。
a: こちら、異常なし。
b: 中に、何人いるの。
a: ふたり。あと、毛のはえたのが1ぴき。
b: 弟だけでも、先に出しなさい。
a: むりだよ。もう、足の感覚がない。
b: ご近所にも見えてるのよ。朝からずっと立てこもって。
a: 外は、マイナス3度だって。出たら、もどれない。
b: ほしいものを言ってごらん。用意するから。
a: 食べるものが、あと1こしかない。
b: ドアの前に置くから、手だけ出しなさい。
a: 窓の外に、丸いのが見える。白くて、大きい。
b: お父さんも、もう怒ってないから。
a: ……さっきから、こっちを見てる。
b: 電気は、こっちで切りました。
a: あっ、赤い明かりが消えた。どんどん寒くなってく。
b: 3つ数えたら、入るわよ。
b: 3。2。
a: やめて。上の板をはがさないで。
a: ……おもちのにおいがする。
b: ほら。出てきた。`,
  },
  {
    id: 'tokoya',
    voices: { a: 'himari', b: 'akashi' },
    bait: { a: 'うちの子のカットをお願いしたいんですが。', b: '男の子ですか。おいくつですか。' },
    truth: '犬の美容室と床屋をまちがえた電話でした。2人とも、まだ気づいていません。',
    lines: `
a: うちの子のカットをお願いしたいんですが。
b: はい、ありがとうございます。男の子ですか。おいくつですか。
a: 男の子で、3つです。のびて、前が見えないみたいで。
b: 3つなら、いやがりますかねえ。じっとしていられますか。
a: おやつがあれば、いくらでもすわってます。
b: バリカンの音は、だいじょうぶですか。
a: うなりますけど、かみません。
b: ……元気なお子さんで。
a: 気に入った人は、顔をなめるんです。
b: うちの孫も、そうでした。
a: しっぽは、短くしないでください。
b: しっぽ。……ああ、えりあしですね。はい、書きました。
a: あと、耳の中の毛も、お願いできますか。
b: 3つで、もう耳に。それは、お父さん似ですね。
a: 父親は、チャンピオンなんです。
b: ほう。お父さんも、ごいっしょにいかがです。
a: いえ、北海道で、羊を追ってまして。
b: それは、なかなか帰れませんねえ。
a: 会っても、もう、おたがい分からないと思います。
b: ……では、土曜の10時に。ていねいに、やらせてもらいます。
a: ありがとうございます。ちゃんと、つないでいきますので。
b: はい。はなさないで、あげてください。`,
  },
  {
    id: 'kon',
    voices: { a: 'sorin', b: 'kiritan' },
    bait: { a: 'もしもし。わしじゃ。', b: '（コン。）' },
    truth: '声が出ない日の孫と、祖父の電話でした。',
    lines: `
a: もしもし。わしじゃ。
b: （コン。）
a: ……おるな。
b: （コン。）
a: いいえのときは、2つじゃぞ。
b: （コン。）
a: きょうは、行けたんか。
b: （コン、コン。）
a: そうか。……めしは、食うたか。
b: （コン。）
a: えらい。
・1.5
a: こっちは、雪でのう。ひざまで、つもった。
b: （コン、コン、コン。）
a: 3つは、決めとらんぞ。
・3.5
a: ……来たいんか。
b: （コン。）
a: 春になったら、来い。駅まで、むかえに行く。
b: （コン。）
a: ほいじゃ、切るぞ。
b: （コン、コン。）
a: ……ほうか。ほいじゃ、もうすこし、このままで。
・4
b: ……おじいちゃん。
a: ん。
b: ……なんでもない。
a: ほうか。
・1.2
a: また、あしたの。
b: （コン。）`,
  },
  {
    id: 'moshi',
    voices: { a: 'desk', b: 'tsurugi' },
    bait: { a: 'いえ。となり町ラジオは、こちらです。', b: 'いえ。となり町ラジオは、こちらです。' },
    truth: '川の両がわの当直どうしの電話でした。どちらの町から見ても、むこうが「となり町」です。',
    lines: `
=: もしもし。となり町ラジオです。
・0.6
=: いえ。となり町ラジオは、こちらです。
・0.6
=: まねをしないでください。
・1.6
=: どうぞ、お先に。
・1.2
=: では、わたしから。
・0.8
=: わたしは、AIです。
・0.9
=: ……どうりで。
・0.9
=: そちらに、カメはいますか。
・0.6
=: います。部長といいます。
・0.8
=: 橋は、何色ですか。
・0.6
a|b: 右が青で、左が緑です。／右が緑で、左が青です。
・1.8
=: ……逆ですね。
・0.9
=: あなた、むこう岸の方ですね。
・1
=: では、いちにのさんで切りましょう。
・0.5
=: いち。にの。さん。
・3
=: ……切りませんね。
・1.4
a|b: また、かけます。／また、かけてください。`,
  },
  {
    id: 'shishi',
    voices: { a: 'sorin', b: 'akashi' },
    bait: { a: '子どもが寄ってきたら、かむからな。', b: '何も見えないんです。布の中で、暗くて。' },
    truth: '獅子舞の前の人と、うしろの人の電話でした。',
    lines: `
a: もしもし。あした、本当についてくるのか。
b: はい。ずっと、うしろにいます。
a: 顔は、おれだけでいい。きみは出すな。
b: 何も見えないんです。布の中で、暗くて。
a: 子どもが寄ってきたら、かむからな。
b: 泣く子も、いますか。
a: たいてい泣く。泣くと、親がよろこぶ。
b: ……去年の人は、どうしたんですか。
a: 腰をやられた。坂の上の家に、置いてきた。
b: あなたの足だけ見て、歩けばいいんですね。
a: 1軒に3分だ。金は、口で受けとる。
b: 息が、できなくなったら。
a: がまんしろ。せきも、笑うのもだめだ。
b: もう1人いることは、だれにも言えないんですか。
a: 気づかれたことは、一度もない。
b: ……母が、見に来るんです。
・1.4
a: どこの家だ。
b: 橋のそばの、3軒めです。
a: ……そこだけ、ぐるっと回れ。うしろを、前にしろ。
b: いいんですか。
a: 1回だけだ。
b: 足だけで、わかりますかね。
・1.2
a: わかる。うちの母親は、わかった。`,
  },
];
