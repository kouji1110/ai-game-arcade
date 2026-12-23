/** マニアック図鑑 第2巻「深海」. Looked up on 2026-12-23 at the address in `source`; depths are where each is usually found, or was filmed. */
export interface Sea {
  slug: string;
  name: string;
  yomi: string;
  pitch: string;
  body: string[];
  /** Where it hangs on the way down, in metres. */
  m: number;
  /** The range, in words. */
  range: string;
  facts: [string, string][];
  care: string;
  /** What is left when the lamp goes out. */
  dark: string;
  size?: { own: number; ownName: string; ref: number; refName: string };
  drawn: string;
  source: { name: string; url: string };
  act?: 'press';
}

export const SEA: readonly Sea[] = [
  {
    slug: 'mendako', name: 'メンダコ', yomi: 'おせんべいのタコ', pitch: '足のあいだに、膜。広げると、ほとんど円ばん。', m: 400, range: 'アメリカ西海岸の、別の種類のなかまで 130〜2,350 m。日本のメンダコの、はっきりした範囲は見つけられませんでした',
    body: ['8本の足が、先のほうまで膜でつながっています。底にいるときは、ぺたんと平たい。泳ぐときは、膜をすぼめて、かさのようにふわっと上がります。', '頭の横の2つは、耳ではなく、ひれです。ぱたぱた動かして、向きを変えます。日本のメンダコは、足を広げても20cmほどです。'],
    facts: [['大きさ', '足を広げて 20 cm ほど'], ['なかま', '大きいものは 50 cm']], care: '持ちあげると、平たくなります。', dark: '何も見えません。赤い体は、暗い海では黒と同じです。',
    size: { own: 20, ownName: 'メンダコ 20cm', ref: 21, refName: '割りばしの長さ 21cm' }, drawn: '体の形と色を、似せてかいたものです。', source: { name: 'MBARI「Flapjack octopus」', url: 'https://www.mbari.org/?p=83329' },
  },
  {
    slug: 'ooguchiboya', name: 'オオグチボヤ', yomi: '口だけの生きもの', pitch: '口をあけて、待っている。それが仕事のすべて。', m: 600, range: '200〜3,900 m',
    body: ['岩にくっついて、大きな口をあけたまま、流れに向いて立っています。小さなえびなどが入ってくると、口をとじます。', 'これでも、クラゲよりずっと人に近い生きものです。子どものころは、オタマジャクシの形で泳ぎ、しっぽに、背骨のもとのようなすじが1本通っています。大人になると、もう動きません。'],
    facts: [['高さ', '大きくて 26 cm'], ['食べもの', '口に入ったもの'], ['多い所', '酸素の少ない 400〜800 m']], care: '指を入れないでください。ゆっくり、とじます。', dark: '見えません。でも、口はあいています。',
    size: { own: 26, ownName: 'オオグチボヤ 26cm', ref: 12.2, refName: 'コップの高さ 12cm' }, drawn: '口のひらきかたと、すけた体を似せました。並びかたは想像です。', source: { name: 'MBARI「Predatory tunicate」', url: 'https://www.mbari.org/?p=130968' },
  },
  {
    slug: 'kudakurage', name: 'アポレミア（クダクラゲ）', yomi: 'いちばん長い、かもしれない', pitch: '外がわの輪だけで、47m。', m: 630, range: '631 m で撮影（オーストラリア沖、2020年）',
    body: ['1ぴきに見えますが、たくさんの小さな体が、ひもでつながっています。泳ぐ係、食べる係、ふやす係。分かれて生きることは、もうできません。', '2020年に、潜水ロボットが見つけたものは、うずをまいて、下に毒の糸のカーテンをたらしていました。外がわの輪だけで47mほど。のばせば、もっとずっと長い。きちんとはかったわけではないので、「いちばん長い生きもの、かもしれない」です。'],
    facts: [['外がわの輪', 'およそ 47 m（見つもり）'], ['体のしくみ', '小さな体の集まり'], ['うずの理由', '獲物をつかまえる形らしい']], care: 'からまります。ほどけません。', dark: '体の奥が、うっすら青く光ります。（光ることが知られているなかまに合わせた想像です）',
    size: { own: 47, ownName: '外がわの輪 47m', ref: 25, refName: '学校のプール 25m' }, drawn: 'うずの形と、たれた糸は、撮影された姿に合わせました。', source: { name: 'シュミット海洋研究所の発表（EurekAlert）', url: 'https://www.eurekalert.org/news-releases/784165' },
  },
  {
    slug: 'demenigisu', name: 'デメニギス', yomi: '頭が、すけている魚', pitch: '緑の玉が目。口の上の2つの黒い点は、鼻。', m: 700, range: '600〜800 m',
    body: ['頭の上が、透明なドームになっています。中に、緑色の筒が2本。これが目です。ふだんは真上を見て、泳ぐ獲物の影をさがします。', '長いあいだ、目は上を向いたまま動かないと思われていました。網で引き上げると、ドームがこわれてしまうからです。生きた姿を撮って、はじめて、目がドームの中で前に回ると分かりました。', '何千時間ももぐっている研究所でも、出会ったのは、まだ11回だそうです。'],
    facts: [['長さ', '15 cm ほど'], ['目', '筒の形。上から前へ回る'], ['緑の色', '太陽の光と、生きものの光を見分けるためらしい']], care: '頭には、さわらないでください。', dark: '見えません。目は、見るためのもので、光るためのものではありません。',
    size: { own: 15, ownName: 'デメニギス 15cm', ref: 14.7, refName: 'スマホの長さ 15cm' }, drawn: 'ドームと目の場所は、生きた姿の映像に合わせました。', source: { name: 'MBARI「Barreleye」', url: 'https://www.mbari.org/animal/barreleye/' },
  },
  {
    slug: 'gusokumushi', name: 'ダイオウグソクムシ', yomi: '5年、食べなかった虫', pitch: 'ダンゴムシのなかま。猫くらいある。', m: 800, range: '200〜1,000 m',
    body: ['海の底で、死んだ魚やクジラを食べるそうじ屋です。いつ落ちてくるか分からないので、食べられるときに食べて、あとは待ちます。', '三重県の鳥羽水族館にいた「No.1」は、2009年1月にアジを1ぴき食べたあと、5年と43日、何も食べませんでした。2014年2月に死んだとき、体重は、来たときより少しだけ重くなっていました。そのわけは、分かっていません。', '2026年に、同じなかまを調べた研究が出ました。とても大きな胃に食べものをためこみ、体の使うエネルギーを、ぎりぎりまで小さくしているそうです。'],
    facts: [['長さ', '大きくて 45 cm ほど'], ['重さ', '大きくて 1.7 kg ほど'], ['足', '歩く足が 14本'], ['食べなかった記録', '5年と43日（1,869日）']], care: 'えさは、忘れたころで結構です。', dark: '見えません。目だけが、当てた光をはね返します。',
    size: { own: 45, ownName: 'ダイオウグソクムシ 45cm', ref: 1.4, refName: 'ダンゴムシ 1.4cm' }, drawn: '体の節と足の数、三角の目を合わせました。', source: { name: 'ねとらぼ「ダイオウグソクムシ No.1」', url: 'https://nlab.itmedia.co.jp/cont/articles/3233939/amp/' },
  },
  {
    slug: 'kushikurage', name: '赤いおなかのクシクラゲ', yomi: '虹が走る、すきとおった玉', pitch: '虹色は、光っているのではない。はね返しているだけ。', m: 900, range: '種類によって、海面から深海まで',
    body: ['8本の線は、こまかい毛をそろえた板です。それを波のように動かして泳ぎます。板に光が当たると、CDのうらと同じしくみで、虹が走ります。当てる光がなければ、虹もありません。', 'それとは別に、自分で青く光ることもできます。', 'おなかだけが赤いのは、食べたものをかくすため。のみこんだ獲物が、おなかの中で光ってしまっても、外からは見えません。深い海で、赤は黒と同じです。'],
    facts: [['泳ぎかた', '毛の板を波うたせる'], ['虹色', '光の回折。自分の光ではない'], ['赤いおなか', '中の光を、外へもらさない']], care: '水から出すと、形がなくなります。', dark: '虹が消えて、青い光が走ります。これは、自分の光です。',
    drawn: '線が8本なこと、虹のしくみ、赤いおなかは本当のこと。青い光の走りかたは、似せたものです。', source: { name: 'NOAA Ocean Exploration「Ctenophore」', url: 'https://oceanexplorer.noaa.gov/okeanos/explorations/ex2104/features/ctenophore/welcome.html' },
  },
  {
    slug: 'kairoudouketsu', name: 'カイロウドウケツ', yomi: 'えび2ひきの、ガラスのかご', pitch: '小さいときに入って、もう出られない。', m: 1000, range: '500 m より深い所に多い',
    body: ['ガラスでできた海綿です。海の水にとけている材料をとりこんで、細いガラスの糸を作り、たて、よこ、ななめに編んでいます。まるで、建物の骨組みです。', '中には、小さなえびが、おすとめす、1ぴきずつ住んでいます。小さいときに網の目から入り、大きくなって、出られなくなりました。中のそうじをして、残りものをもらって、一生を2ひきで暮らします。子どもだけが、網の目から出ていきます。', '名前の「偕老同穴」は、ともに老いて、同じ墓に入る、という意味です。'],
    facts: [['高さ', '10〜30 cm'], ['材料', 'ガラス（二酸化ケイ素）'], ['住人', 'えび 2ひき']], care: '住人がいます。ノックをお願いします。', dark: '見えません。でも、中に2ひきいます。',
    size: { own: 30, ownName: '大きいもの 30cm', ref: 12.2, refName: 'コップの高さ 12cm' }, drawn: 'たて・よこ・ななめに編む形は、本物のしくみに合わせました。目の数は少なくして、中の2ひきが見えるように、窓を1つあけました。', source: { name: 'NOAA「What is a glass sponge?」', url: 'https://oceanservice.noaa.gov/facts/glass-sponge.html' },
  },
  {
    slug: 'chouchinankou', name: 'チョウチンアンコウのなかま', yomi: '灯りをぶらさげた口', pitch: '光っているのは、中で飼っている、細菌。', m: 1500, range: '300〜5,000 m',
    body: ['おでこから、つりざおが1本。先の玉の中に、光る細菌を住まわせています。暗やみで光る点を見に来たものが、そのまま口へ入ります。', 'こういう姿をしているのは、めすだけです。おすは、ずっと小さい。種類によっては、めすにかみついて、皮ふも血管もつながり、体の一部になってしまいます。', '生きている夫婦が、はじめて映像にとられたのは、2016年でした。'],
    facts: [['灯り', '光る細菌。集まらないと光らない'], ['おすの長さ', 'めすの 60分の1 という種類も'], ['口', '自分より大きい獲物も入る種類がいる']], care: '光るものには、近づかないでください。', dark: 'これが、向こうから見えている景色です。灯りが、自分の顔を少しだけ照らしています。',
    drawn: 'いろいろな種類の特徴を、1ぴきにまとめました。', source: { name: 'ワシントン大学「A blind date in the deep sea」', url: 'https://www.washington.edu/news/2018/03/22/a-blind-date-in-the-deep-sea-first-ever-observations-of-a-living-anglerfish-a-female-with-her-tiny-mate-coupled-for-life/' },
  },
  {
    slug: 'scalyfoot', name: 'ウロコフネタマガイ', yomi: '鉄のうろこの、巻き貝', pitch: '足に、鉄のよろいを着ている。磁石にくっつく。', m: 2400, range: '1,700〜2,900 m（インド洋の、熱い水がわく所だけ）',
    body: ['足が、黒いうろこでおおわれています。うろこには、硫化鉄という、鉄と硫黄の化合物が入っています。体に鉄を着ている動物は、ほかに知られていません。', '体から出た硫黄が、まわりの水の鉄と出会って、うろこの中で固まるようです。鉄の少ない場所に住むなかまのうろこは、白いままです。', '住んでいる場所を全部合わせても、サッカー場いくつか分。2019年に、海の底をほる計画のせいで絶滅するおそれがあるとして、はじめて「絶滅危惧」になった動物です。'],
    facts: [['大きさ', '4〜5 cm'], ['うろこ', '硫化鉄（場所によっては鉄なし）'], ['見つかった年', '2001年']], care: 'さびます。', dark: '見えません。鉄は、光りません。',
    size: { own: 4.5, ownName: 'ウロコフネタマガイ 4.5cm', ref: 2.65, refName: '500円玉 2.7cm' }, drawn: 'うろこの重なりかたと色を、写真に似せました。', source: { name: 'JAMSTEC の発表（2019年）', url: 'https://www.jamstec.go.jp/e/about/press_release/20190910/' },
  },
  {
    slug: 'haorimushi', name: 'ガラパゴスハオリムシ', yomi: '口もおなかもない、3mの虫', pitch: '何も食べない。中の細菌が、作ってくれる。', m: 2500, range: 'およそ 2,000 m より深い、熱い水がわく所',
    body: ['大人には、口も、胃も、おしりの穴もありません。体の中に、何十億という細菌を住まわせています。赤い羽で硫化水素と酸素をとりこんで、細菌にわたすと、栄養を作ってくれます。', '硫化水素は、くさった卵のにおいの毒です。その硫化水素が、太陽の光のかわりです。1977年に深い海の底で見つかるまで、こんなにたくさんの生きものが、太陽の光で育ったものを食べずに暮らしているとは、思われていませんでした。（とりこむ酸素のほうは、もとをたどれば、日の当たる所で植物などが作ったものです。）'],
    facts: [['長さ', '大きくて 3 m'], ['太さ', '4 cm ほど'], ['赤い色', '人の血と同じ、ヘモグロビン'], ['食べもの', 'なし']], care: 'くさいです。', dark: '見えません。ここには、もともと光がありません。',
    size: { own: 300, ownName: 'ハオリムシ 3m', ref: 200, refName: 'ドアの高さ 2m' }, drawn: '白い筒と赤い羽を似せました。並びかたは想像です。', source: { name: 'Animal Diversity Web「Riftia pachyptila」', url: 'https://animaldiversity.org/accounts/Riftia_pachyptila/' },
  },
  {
    slug: 'smoker', name: 'ブラックスモーカー', yomi: '350度の、黒い煙突', pitch: '350度なのに、沸とうしない。押さえつけられている。', m: 2800, range: '2,500〜3,000 m に多い',
    body: ['海の底の割れ目から、熱い水がふき出しています。350度くらいのものが多く、400度をこえることもあります。陸の上なら、いっぺんに湯気になる熱さです。ここでは、水の重さに押さえられて、水のまま出てきます。（400度近くになると、この深さでも沸くことがあります。）', '黒いのは煙ではありません。熱い水にとけていた金属が、冷たい海で急に冷えて、黒いつぶになったものです。それが積もって、煙突がのびていきます。'],
    facts: [['温度', '350度くらい。400度をこえることも'], ['まわりの海', '2度くらい'], ['煙の正体', '金属と硫黄の、細かいつぶ']], care: '火気ではありませんが、やけどをします。', dark: '見えません。この熱さでは、目に見えるほどには光りません。',
    drawn: '煙突の形は想像です。煙の動きは、本物に似せました。', source: { name: 'NOAA「What is a hydrothermal vent?」', url: 'https://oceanservice.noaa.gov/facts/vents.html' },
  },
  {
    slug: 'cup', name: 'カップめんの入れもの', yomi: 'ちぢんだカップ', pitch: 'つぶれたのではなく、そのまま小さくなった。', m: 5000, range: '5,000 m まで持っていったもの',
    body: ['発泡スチロールのカップを、船から深い海へおろすと、同じ形のまま、小さくなって帰ってきます。発泡スチロールは、ほとんどが空気のつぶです。水が、上からも横からも下からも、同じ強さで押すので、形がくずれません。', '海の研究船では、おなじみのおみやげです。絵をかいてから沈めると、絵もいっしょに小さくなります。'],
    facts: [['もとの高さ', '13.5 cm'], ['帰ってきた高さ', '6.5 cm'], ['押された力', 'およそ 500気圧']], care: 'お湯は、もう少ししか入りません。', act: 'press', dark: '見えません。ただのカップです。',
    size: { own: 6.5, ownName: '帰ってきたカップ 6.5cm', ref: 13.5, refName: 'もとのカップ 13.5cm' }, drawn: '大きさの比は、本当に沈めたカップの記録に合わせました。とちゅうの大きさは、おおよそです。', source: { name: 'NOAA Ocean Exploration「Shrunken cups」', url: 'https://oceanexplorer.noaa.gov/explorations/18ccz/logs/june9/june9.html' },
  },
];
export const SEA_PUBLISHED = '2026-12-23T15:30:00+09:00';
export const seaOf = (slug: string) => SEA.find((s) => s.slug === slug);
export const seaPath = (base: string, slug = '') => `${base.replace(/\/$/, '')}/zukan/umi/${slug ? `${slug}/` : ''}`;
export const seaCode = (item: Sea) => `D-${String(SEA.indexOf(item) + 1).padStart(2, '0')}`;
/** Ten metres of sea weigh about as much as all the air above them. */
export const pressure = (m: number) => 1 + m / 10;
/** Tonnes on one open hand, about 150 square centimetres. */
export const onHand = (m: number) => (pressure(m) * 1.033 * 150) / 1000;
/** Minutes in an ordinary lift, 60 m a minute. */
export const byLift = (m: number) => m / 60;
export const DEEPEST = 10_900;
