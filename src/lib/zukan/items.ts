/** マニアック図鑑 第1巻「宇宙」. Numbers were looked up on 2026-12-23 at the address in `source`; where sources differ, the text says so. */
export interface Item {
  slug: string;
  name: string;
  yomi: string;
  /** The one line that sells it. */
  pitch: string;
  /** Two or three short paragraphs. */
  body: string[];
  /** From the Earth, in km (rough). */
  km: number;
  facts: [string, string][];
  /** 取りあつかい注意 */
  care: string;
  /** Hours for one turn; null when it has none worth showing. */
  turn: number | null;
  /** Lengths in one unit: the thing, and something the reader knows. */
  size?: { unit: string; own: number; ownName: string; ref: number; refName: string };
  /** What in the picture is known, and what is a guess. */
  drawn: string;
  source: { name: string; url: string };
  /** Something to try on the page. */
  act?: 'fall' | 'sound' | 'chase';
}
const AU = 149_600_000;
const LY = 9.4607e12;

export const ITEMS: readonly Item[] = [
  {
    slug: 'churyumov', name: 'チュリュモフ・ゲラシメンコ彗星', yomi: 'あひるの形の彗星', pitch: '2つの玉がそっとぶつかって、くっついたままになった。', km: 5.1 * AU, turn: 12.4,
    body: ['大きい玉と小さい玉が細い首でつながっています。べつべつにできた2つが、歩くくらいの速さでぶつかって、こわれずにくっついたと考えられています。', '重さのわりにとても大きい。水に浮かべたら、浮いてしまうほど軽い。中はすきまだらけです。', '2014年、ロゼッタという探査機が追いついて、小さな着陸機をおろしました。着陸機は2回はねて、がけの陰で止まりました。'],
    facts: [['大きいほうの玉', '4.1 × 3.3 × 1.8 km'], ['小さいほうの玉', '2.6 × 2.3 × 1.8 km'], ['1回転', '12.4時間'], ['重さ', '同じ大きさの水の半分ほど'], ['ここからの遠さ', '毎日変わる。書いたのは2026年の終わりごろ'], ['つぎに太陽に近づく', '2028年4月']],
    care: '太陽に近づけると、ガスとちりを吹きます。', size: { unit: 'km', own: 4.1, ownName: '大きいほうの玉 4.1km', ref: 3.776, refName: '富士山の高さ 3.8km' },
    drawn: '形の比と暗さは探査機がはかったもの。表面のでこぼこは似せて作ったものです。', source: { name: 'ESA「Measuring Comet 67P/C-G」', url: 'https://blogs.esa.int/rosetta/2014/10/03/measuring-comet-67pc-g/' },
  },
  {
    slug: 'hexagon', name: '土星の六角形', yomi: '北極の六角の雲', pitch: '定規で引いたような六角形が地球より大きい。', km: 9.5 * AU, turn: 10.66,
    body: ['土星の北極の雲は六角形です。1980年代に、探査機ボイジャーの写真から見つかりました。25年ほどあとにカッシーニが行くと、まだありました。', '辺の1つが、地球の直径より長い。その縁を、時速300kmをこえる風が流れています。', '回る水そうの中で、速さのちがう流れをとなり合わせると、三角や四角や六角のうずができます。土星でも同じことが起きているようです。まん中には、台風の目のようなうずがあります。'],
    facts: [['さしわたし', 'およそ 30,000 km'], ['1辺', 'およそ 14,500 km'], ['1回転', 'およそ 10時間39分'], ['縁の風', '時速 320 km 以上']],
    care: '地面がありません。置く場所にはお気をつけください。', size: { unit: 'km', own: 30000, ownName: '六角形 約30,000km', ref: 12742, refName: '地球 12,742km' },
    drawn: '六角の形、まん中のうず、縁の細い流れは本当のもの。六角形の大きさの割合も、本物に近づけました。色は目で見た色に近づけた、おおよそです。', source: { name: 'NASA「Hexagon in Motion」', url: 'https://science.nasa.gov/mission/cassini/science/saturn/hexagon-in-motion/' },
  },
  {
    slug: 'pan', name: 'パン', yomi: '餃子の形の月', pitch: '土星の輪のすきまを1人で片づけて、太った。', km: 9.5 * AU, turn: 13.8,
    body: ['土星の輪には細いすきまがあります。そこを回っている小さな月がパンです。通り道のつぶをはじき飛ばしたり、集めたりしてすきまを空けています。', '集めたつぶが、おなかのまわりにだけ積もって、つばになりました。2017年に写真がとどくと、世界中で「ラビオリだ」「餃子だ」と言われました。'],
    facts: [['大きさ', 'およそ 35 × 28 × 21 km'], ['つばの高さ', '1.5〜4 km'], ['1周', 'およそ 14時間'], ['見つかった年', '1990年']],
    care: 'つばはふんわり積もっただけです。強くつかまないでください。', size: { unit: 'km', own: 35, ownName: 'パン 約35km', ref: 34.5, refName: '山手線の1周 34.5km' },
    drawn: 'つばの形と全体の比は、写真に合わせました。細かいでこぼこは似せたものです。', source: { name: 'NASA/JPL「Pan Revealed」', url: 'https://www.jpl.nasa.gov/images/pia21436-pan-revealed/' },
  },
  {
    slug: 'methone', name: 'メトネ', yomi: '卵の形の月', pitch: 'クレーターが1つも見つからない。', km: 9.5 * AU, turn: 24.2,
    body: ['空気のない星はふつうあばただらけです。ぶつかった跡が消えないからです。ところがメトネはつるつるです。2012年に近くで撮った写真にも、クレーターは見つかりませんでした。', '重さは、同じ大きさの水の3分の1ほどと見つもられています。岩ではなく、雪のようにふわふわしたものが、ゆっくり形をならしているのかもしれません。'],
    facts: [['大きさ', '3.9 × 2.6 × 2.4 km'], ['重さ', '同じ大きさの水のおよそ3割'], ['1周', 'およそ 1日'], ['見つかった年', '2004年']],
    care: 'たぶんもろいです。', size: { unit: 'km', own: 3.88, ownName: 'メトネ 3.9km', ref: 3.776, refName: '富士山の高さ 3.8km' },
    drawn: '形の比は、はかった数字のまま。うすい影のような模様も本物にあります。', source: { name: 'NASA「Methone: Smooth Egg Moon of Saturn」', url: 'https://science.nasa.gov/image-article/apod-2012-november-6-methone-smooth-egg-moon-of-saturn/' },
  },
  {
    slug: 'hyperion', name: 'ヒペリオン', yomi: 'スポンジの月', pitch: '何か月か先にどちらを向いているか、だれにも計算できない。', km: 9.5 * AU, turn: 13 * 24,
    body: ['穴だらけで体の4割以上がすきまです。何かがぶつかっても、はね散らさずに、ぐしゃっとへこむ。だから、穴が消えずに残っていきます。', 'もう1つ変なのは回りかたです。大きな月のほとんどは、いつも同じ速さできちんと回ります。ヒペリオンは、でたらめに転がりつづけています。いまの向きをどんなに細かくはかっても、何か月も先の向きは当てられません。'],
    facts: [['大きさ', 'およそ 360 × 260 × 200 km'], ['すきま', '4割以上'], ['回りかた', '決まっていない（およそ13日で1回転ほど）'], ['見つかった年', '1848年']],
    care: '転がります。まっすぐ置けません。', size: { unit: 'km', own: 361, ownName: 'ヒペリオン 約360km', ref: 400, refName: '東京から大阪まで 約400km' },
    drawn: '形の比と、底の黒い穴は写真に合わせました。穴の場所は、本物とはちがいます。', source: { name: 'NASA「Hyperion」', url: 'https://science.nasa.gov/saturn/moons/hyperion/' },
  },
  {
    slug: 'iapetus', name: 'イアペトゥス', yomi: '半分だけ黒い月', pitch: '前は石炭、うしろは雪の色。まん中にぬい目がある。', km: 9.5 * AU, turn: 79.3 * 24,
    body: ['進むほうの半分だけが石炭のように黒い。うしろ半分は雪のように白い。1671年に見つけたカッシーニは、土星の片側に来るたびに消えてしまう、と書き残しています。黒い面がこちらを向いていたのです。', '赤道には、高さ10kmから20kmの山なみが、ぬい目のように一直線にのびています。エベレストより高い。どうしてできたのかは、まだ決着がついていません。'],
    facts: [['直径', 'およそ 1,469 km'], ['黒い面', '光の4%ほどしか返さない'], ['白い面', '光の50〜60%を返す'], ['山なみ', '長さ1,300 km 以上、高さ 10〜20 km']],
    care: '黒い粉が付くことがあります。', size: { unit: 'km', own: 1469, ownName: 'イアペトゥス 1,469km', ref: 1420, refName: '札幌から福岡まで 約1,420km' },
    drawn: '白黒の分かれかたと山なみの場所は本物に合わせ、山は少し高くかいてあります。', source: { name: 'NASA「Iapetus」', url: 'https://science.nasa.gov/saturn/moons/iapetus' },
  },
  {
    slug: 'miranda', name: 'ミランダのがけ', yomi: '落ちるのに12分かかる', pitch: '高さ20kmのがけ。', km: 19.2 * AU, turn: 33.9,
    body: ['天王星の小さな月、ミランダには、ベローナ断崖というがけがあります。高さは20kmほどと言われます。（5kmから10kmという見つもりもあります。ボイジャー2号が1986年に1度通りすぎただけなので、はっきりしません。）', '重力は地球の100分の1もありません。まっすぐな20kmのがけなら、下に着くまで12分ほど。本当のかたむきは、まだ分かっていません。ゆっくり落ちはじめて、着くころには時速200kmになっています。', 'ほかの場所もつぎはぎのようです。角ばった溝の模様が、大きな四角になって並んでいます。'],
    facts: [['直径', 'およそ 470 km'], ['がけの高さ', 'およそ 20 km（5〜10 km という説も）'], ['重力', '地球の 0.8%'], ['着くときの速さ', '時速 およそ 200 km']],
    care: '底では時速200kmです。クッションをご用意ください。', act: 'fall', size: { unit: 'km', own: 20, ownName: 'がけ 約20km', ref: 8.849, refName: 'エベレスト 8.8km' },
    drawn: 'がけのまわり100kmを丸く切りとりました。がけの高さは20kmとして、横と同じ割合のまま。黄色い山は、くらべるために置いたエベレストです。細かい形は想像です。', source: { name: 'NASA「Verona Rupes: Tallest Known Cliff in the Solar System」', url: 'https://apod.nasa.gov/rjn/apod/ap161127.html' },
  },
  {
    slug: 'haumea', name: 'ハウメア', yomi: '回りすぎてのびた星', pitch: '1日が4時間。そのせいで、ラグビーボールになった。', km: 50 * AU, turn: 3.915,
    body: ['海王星のもっと外を回る、冥王星と同じ「準惑星」です。4時間たらずで1回転します。この大きさの星としては、とびぬけて速い。横に引っぱられて、丸くいられなくなりました。', '細い輪も持っています。2017年に星の前を横切ったとき、その光がちらっと消えたことで見つかりました。月も2つあります。'],
    facts: [['大きさ', 'およそ 2,300 × 1,700 × 1,000 km（調べかたで少しちがう）'], ['1日', '3時間55分'], ['輪', '幅 70 km、中心から 2,287 km'], ['見つかった年', '2004年']],
    care: '目が回ります。', size: { unit: 'km', own: 2300, ownName: '長いところ 約2,300km', ref: 2240, refName: '札幌から那覇まで 約2,240km' },
    drawn: '形の比と輪の場所は、はかった数字のまま。近くで撮った写真はまだないので、表面は想像です。赤いしみがあることは、分かっています。', source: { name: 'Ortiz ほか 2017（Nature）', url: 'https://ui.adsabs.harvard.edu/abs/2017Natur.550..219O/abstract' },
  },
  {
    slug: 'oumuamua', name: 'オウムアムア', yomi: 'よその星から来たもの', pitch: 'はじめて見つかった、太陽系の外からのお客。もう帰りました。', km: 52 * AU, turn: 7.3,
    body: ['2017年10月にハワイの望遠鏡が見つけました。通り道を計算すると、太陽のまわりを回っているものではなく、よその星から来て、通りすぎていくところでした。', '回りながら、明るさが10倍も変わりました。とても細長いか、とても平たいか、どちらかです。望遠鏡では点にしか見えませんでした。', '名前は、ハワイの言葉で「遠くから最初に来た使者」。2度と戻ってきません。'],
    facts: [['長さ', '長くても 400 m ほど'], ['形', '細長い棒か、平たい皿（分かっていない）'], ['1回転', '7〜9時間（転がりながら）'], ['いまの速さ', '1秒におよそ 27 km']],
    care: '返品ずみです。', act: 'chase', size: { unit: 'm', own: 400, ownName: 'オウムアムア 長くて400m', ref: 333, refName: '東京タワー 333m' },
    drawn: 'だれも形を見ていません。明るさの変わりかたから考えられた「細長い棒」のほうをかいてあります。', source: { name: 'NASA「What We Know and Don’t Know About ‘Oumuamua」', url: 'https://science.nasa.gov/solar-system/what-we-knowand-dont-knowabout-oumuamua/' },
  },
  {
    slug: 'hd189733b', name: 'HD 189733 b', yomi: 'ガラスの雨が横に降る', pitch: '地球のように青い。近づくと、音より速いガラスの風。', km: 63 * LY, turn: 2.2 * 24,
    body: ['遠くからは、きれいな青い星です。海の色ではありません。空気にまじった、ガラスのもとになる小さなつぶが、青い光をはね返しているようです。', '空気の温度は1000度ほど。風は時速7000km以上。もしガラスの雨が降っているなら、下ではなく、横に飛びます。'],
    facts: [['直径', '木星より少し大きい'], ['風', '時速 7,000〜8,700 km'], ['1年', '2.2日'], ['色', '青（2013年に本当に色をはかった）']],
    care: 'かさは役に立ちません。', size: { unit: 'km', own: 160000, ownName: 'およそ 160,000km', ref: 12742, refName: '地球 12,742km' },
    drawn: '青い色は、はかったもの。雲のもようは想像です。きらきらしているのが、ガラスのつぶのつもりです。', source: { name: 'NASA「Hubble Finds a True Blue Planet」', url: 'https://www.nasa.gov/news-release/nasa-hubble-finds-a-true-blue-planet/' },
  },
  {
    slug: 'tres-2b', name: 'TrES-2b', yomi: 'いちばん黒い惑星', pitch: '石炭より黒い。それなのに、うっすら赤く光っている。', km: 750 * LY, turn: 2.47 * 24,
    body: ['当たった光の、99%以上を飲みこみます。石炭よりも、黒い絵の具よりも黒い。どうしてそこまで黒いのかは、うまく説明できていません。', 'まっ黒なのに、まっ暗ではありません。1000度をこえるので、電熱線のように、自分でほんのり赤く光っていると考えられています。'],
    facts: [['はね返す光', '1%より少ない'], ['温度', 'およそ 1,000度以上'], ['1年', '2.5日'], ['大きさ', '木星より少し大きい']],
    care: '暗い所では見失います。', size: { unit: 'km', own: 170000, ownName: 'およそ 170,000km', ref: 12742, refName: '地球 12,742km' },
    drawn: '黒さと赤い光は、はかった結果からの考え。赤いもようは想像です。うしろの明るいのはこの惑星の太陽です。', source: { name: 'ハーバード大学「Alien world is blacker than coal」', url: 'https://news.harvard.edu/gazette/story/2011/08/alien-world-is-blacker-than-coal' },
  },
  {
    slug: 'nagashikaku', name: '赤い長方形星雲', yomi: 'はしごのついた四角い雲', pitch: '宇宙に、四角いものがある。', km: 2300 * LY, turn: null,
    body: ['1973年に地上の望遠鏡で見つかったときは、赤い長方形に見えました。宇宙にあるものは、たいてい丸いのに。ハッブル宇宙望遠鏡で近づいて見ると、大きなバツ印に、はしごのような横棒が何本もついていました。', '本当は、バツでもはしごでもありません。年をとった星が、上と下へ、とんがり帽子の形にガスを吹き出しています。帽子を真横から見るとバツに、ふちの輪を真横から見ると横棒になります。調べた人は「重ねたワイングラスを横から見たよう」と言いました。', '横棒は、何百年かに1度ずつ、多めに吹き出したあとのようです。どうして決まったころに吹くのかは、分かっていません。'],
    facts: [['場所', 'いっかくじゅう座'], ['まん中', '2つの星。10か月半で1周する'], ['外がわのガスを吹きはじめた', 'およそ 1万4千年前'], ['黒い帯', '星をかこむ、厚いちりの輪の影']],
    care: '見る向きを変えると、長方形ではなくなります。',
    drawn: 'バツの形、横棒、まん中の黒い帯は、ハッブル宇宙望遠鏡の写真に合わせました。横棒の数と奥行きは、おおよそです。', source: { name: 'NASA「Dying Star Sculpts Rungs of Gas and Dust」', url: 'https://www.nasa.gov/image-article/dying-star-sculpts-rungs-of-gas-dust' },
  },
  {
    slug: 'uzumaki', name: 'LLペガシのうずまき', yomi: '蚊とり線香の形の雲', pitch: '800年で1周ずつ、うずまきがふえている。', km: 4200 * LY, turn: null,
    body: ['銀河ではありません。1つの星が吹き出したガスが、蚊とり線香のように巻いています。4周か5周。ここまできれいに巻いたものは、とてもめずらしい。', '星は2つあって、おたがいのまわりを回っています。片方がガスを吹きながら回るので、水をまきながら回るスプリンクラーのように、うずになります。ガスの速さは時速およそ5万km。それでも、となりの1周までは800年ほどかかります。', 'まん中の星は、自分の吹いたちりにかくれて、ふつうの光では見えません。うずがどうして光って見えるのかも、よく分かっていません。近くの星の光をはね返している、という考えがあります。'],
    facts: [['さしわたし', 'およそ 3分の1光年'], ['巻いた数', '4周か5周'], ['1周ふえるのに', 'およそ 800年'], ['場所', 'ペガスス座']],
    care: '蚊には効きません。',
    drawn: '巻いた数と、同じ幅で巻くことは、ハッブル宇宙望遠鏡の写真に合わせました。色は、暗い光を見やすくしたものです。遠さは見つもりです。', source: { name: 'ESA/Hubble「An extraordinary celestial spiral」', url: 'https://esahubble.org/images/potw1020a/' },
  },
  {
    slug: 'boomerang', name: 'ブーメラン星雲', yomi: '宇宙でいちばん寒い場所', pitch: 'マイナス272度。何もない宇宙より寒い。', km: 5000 * LY, turn: null,
    body: ['宇宙は、何もない所でもマイナス270度ほどあります。宇宙が生まれたときの、なごりの熱です。ブーメラン星雲のガスはそれより冷たい。自然にできた場所では、いちばん寒いと言われています。', '年をとった星が、ガスをものすごい速さで吹き出しています。ガスはいきなり広がると冷えます。ガスは急に広がるとき、自分の熱を使ってしまうからです。'],
    facts: [['温度', 'マイナス 272度（1ケルビン）'], ['まわりの宇宙', 'マイナス 270度'], ['場所', 'ケンタウルス座'], ['もっと冷たい所', '地球の実験室の中']],
    care: 'アイスはとけません。',
    drawn: '2つに開いた形は、望遠鏡で見える姿に合わせました。奥行きは想像です。', source: { name: 'NASA/JPL「Ghostly Specter Haunts the Coldest Place in the Universe」', url: 'https://www.jpl.nasa.gov/news/ghostly-specter-haunts-the-coldest-place-in-the-universe/' },
  },
  {
    slug: 'pulsar', name: 'PSR J1748−2446ad', yomi: '1秒に716回まわる星', pitch: '太陽ほどの重さの星が、ミキサーより速く回っている。', km: 18000 * LY, turn: 1.39595482e-3 / 3600,
    body: ['太陽ほどの重さが、街ひとつの大きさにつぶれた「中性子星」です。（この星の重さは、まだはかれていません。なかまの重さから考えた話です。）それが、1秒に716回まわります。家のミキサーの、2倍より速い。', '赤道のところは、光の速さの4分の1ほどで動いている計算になります。これより速く回る星は、まだ見つかっていません。', '2つの極から電波が出ていて、灯台のようにこちらを向くたびに届きます。716回の点滅は、もう点滅ではなく、音の高さです。'],
    facts: [['回転', '1秒に 716回'], ['直径', '32 km 以下'], ['赤道の速さ', '光の速さの 15〜24%'], ['見つかった年', '2004年']],
    care: '指を近づけないでください。', act: 'sound', size: { unit: 'km', own: 32, ownName: '大きくても 32km', ref: 28, refName: '東京から横浜まで 約28km' },
    drawn: '本当の速さでは見えないので、とても遅くしてあります。光の筋と磁石の線は、目に見えるものではなく、しくみの絵です。', source: { name: 'Hessels ほか 2006「A Radio Pulsar Spinning at 716 Hz」', url: 'https://arxiv.org/abs/astro-ph/0601337' },
  },
  {
    slug: 'sgrb2', name: 'いて座B2', yomi: 'ラズベリーのもとがある雲', pitch: '銀河のまん中の近くに、ラズベリーの香りのもとがただよっている。', km: 26000 * LY, turn: null,
    body: ['銀河のまん中の近くにある、大きなガスの雲です。電波で調べると、いろいろな分子が見つかります。2009年に見つかったのがギ酸エチル。ラズベリーの味のもとの1つで、ラム酒のようなにおいがします。', '見つけた人は、これだけではラズベリーにはならない、と言っています。それに、とても薄い。においを感じるには鼻が小さすぎます。'],
    facts: [['見つかったもの', 'ギ酸エチル、アルコールなど'], ['見つけた望遠鏡', 'スペインの電波望遠鏡（口径30m）'], ['場所', '銀河の中心からおよそ 330光年'], ['見えかた', '目では見えない（ちりの奥にある）']],
    care: 'まぜてもジャムにはなりません。',
    drawn: '目では見えないので、形も色も想像です。雲の中で生まれたばかりの星が光っているところをかきました。', source: { name: 'Belloche ほか 2009', url: 'https://arxiv.org/abs/0902.4694' },
  },
  {
    slug: 'hoag', name: 'ホーグの天体', yomi: '輪だけの銀河', pitch: 'まん中と輪のあいだが、からっぽ。', km: 6e8 * LY, turn: null,
    body: ['黄色い年寄りの星のかたまりを青い若い星の輪が、ほとんどまん丸に取りまいています。あいだには、ほとんど何もありません。1950年に見つけたアート・ホーグは、銀河なのかどうかも分からない、と書きました。', 'ほかの銀河がまん中を通りぬけると、輪ができることがあります。でも、ぶつかった相手がどこにも見当たりません。', '写真をよく見ると、輪のすきまのむこうに、もう1つ、輪の銀河が小さく写っています。'],
    facts: [['輪の外がわ', 'およそ 12万光年'], ['輪の内がわ', 'およそ 7万5千光年'], ['見つかった年', '1950年'], ['場所', 'へび座']],
    care: '指輪には大きすぎます。', size: { unit: '光年', own: 120000, ownName: 'およそ 12万光年', ref: 100000, refName: '天の川銀河 およそ10万光年' },
    drawn: '輪の大きさの比と色は、ハッブル宇宙望遠鏡の写真に合わせました。星の並びは似せたものです。', source: { name: 'NASA「Hoag’s Object」', url: 'https://science.nasa.gov/asset/hubble/ring-of-hot-blue-stars-pinwheels-around-yellow-nucleus-of-hoags-object-galaxy/' },
  },
  {
    slug: 'bootes', name: 'うしかい座の空洞', yomi: '何もない場所', pitch: 'ふつうなら銀河が2000個ある広さに、60個ほどしかない。', km: 7e8 * LY, turn: null,
    body: ['さしわたし3億光年ほどのほとんど何もない場所です。ふつうなら2000個くらいの銀河があるはずの広さに、見つかっているのは60個ほど。1981年に見つかりました。', 'もし天の川銀河がこのまん中にあったら、ほかの銀河があることに、人はなかなか気づかなかったかもしれません。夜空の遠くはただの暗やみです。', '宇宙全体は、せっけんの泡のようになっています。泡のまくに銀河が集まり、泡の中はからっぽ。これはとくに大きな泡です。'],
    facts: [['さしわたし', 'およそ 2億5千万〜3億3千万光年'], ['中の銀河', 'およそ 60個'], ['ふつうなら', 'およそ 2,000個（1万個という説も）'], ['見つかった年', '1981年']],
    care: 'からっぽです。箱だけ届いても不良品ではありません。', size: { unit: '光年', own: 3.3e8, ownName: '空洞 およそ 3億3千万光年', ref: 2.5e6, refName: 'アンドロメダ銀河まで 250万光年' },
    drawn: 'まん中で切った断面です。点の1つが、銀河1つ。場所は、本物の地図ではありません。', source: { name: 'BBC Sky at Night Magazine「Boötes Void」', url: 'https://www.skyatnightmagazine.com/space-science/bootes-void' },
  },
];
export const PUBLISHED = '2026-12-23T15:12:00+09:00';
export const itemOf = (slug: string) => ITEMS.find((i) => i.slug === slug);
export const zukanPath = (base: string, slug = '') => `${base.replace(/\/$/, '')}/zukan/${slug ? `${slug}/` : ''}`;
/** 第1巻「宇宙」. `zukanPath(base)` with no slug is the shelf of all the volumes. */
export const spacePath = (base: string) => zukanPath(base, 'uchuu');
/** 品番: U-01… in the order of the catalogue, nearest first. */
export const codeOf = (item: Item) => `U-${String(ITEMS.indexOf(item) + 1).padStart(2, '0')}`;

const TRAIN = 320; // km/h, the fastest 新幹線
const LIGHT = 299_792.458 * 3600;
/** 12億3千万 → 「12億」. Two figures are plenty for guesses like these. */
export function round(n: number): string {
  const units: [number, string][] = [[1e16, '京'], [1e12, '兆'], [1e8, '億'], [1e4, '万']];
  for (const [size, name] of units) if (n >= size) {
    const v = n / size;
    return `${v >= 100 ? (Math.round(v / 10) * 10).toLocaleString('ja-JP') : v >= 10 ? Math.round(v) : Math.round(v * 10) / 10}${name}`;
  }
  return n >= 100 ? (Math.round(n / 10) * 10).toLocaleString('ja-JP') : String(Math.round(n));
}
/** Years by train without a stop. */
export const trainYears = (km: number) => km / TRAIN / 8766;
export const byTrain = (km: number) => `${round(trainYears(km))}年`;
export function byLight(km: number): string {
  const h = km / LIGHT;
  if (h < 1) return `${Math.round(h * 60)}分`;
  if (h < 48) return `${Math.floor(h)}時間${Math.round((h % 1) * 60)}分`;
  return `${round(h / 8766)}年`;
}
/** Falling from `height` metres where things fall at `g`: metres fallen and speed after `t` seconds. */
export const G_MIRANDA = 0.079;
export const CLIFF = 20_000;
export const fallTime = (height: number, g: number) => Math.sqrt((2 * height) / g);
export const fallen = (t: number, g: number) => ({ m: (g * t * t) / 2, kmh: g * t * 3.6 });
