/**
 * マニアック図鑑 第4巻「結び目」. Looked up on 2026-12-23 through a search engine's summaries of the pages in `source` and `more`
 * (the pages themselves could not be opened from here: open them when you can). What is said about the knots as knots (how often
 * they cross, which are the same, what comes undone) is worked out by us and tested: src/lib/zukan/himo/knot.ts, tests/musubi.test.ts.
 */
export interface Knot {
  slug: string;
  name: string;
  yomi: string;
  pitch: string;
  body: string[];
  facts: [string, string][];
  care: string;
  drawn: string;
  source: { name: string; url: string };
  more?: { name: string; url: string }[];
  /** The yellow grip on the rope: what it says, and what has happened when it is pulled all the way. */
  grip?: { word: string; say: string; /** The same with the button pressed. */ also?: string };
  /** The button: before, after, what has happened. */
  act?: { on: string; off: string; say: string };
}

export const KNOTS: readonly Knot[] = [
  {
    slug: 'chou', name: '蝶結び', yomi: '引けばほどける輪', pitch: '輪が2つあるのは、ほどくため。',
    body: ['本結びの2回めを、はしではなく、輪にして通す。それだけのことです。だから、はしを引くと輪がぬけて、ほどけます。小さいころ、あんなに練習したのは、結びかたではなく、ほどけかたでした。', '祝儀袋の蝶結びは、出産や新築など「何度あってもうれしいこと」に使います。ほどいて、また結べるからです。', '走っている靴のひもを、高速のカメラでとった人たちがいます（カリフォルニア大学バークレー校、2017年）。靴が地面をける力で結び目がゆるみ、ふり回されたはしが、輪を引きぬいていきます。ゆるみだすと、2歩でほどけることもありました。'],
    facts: [['走る靴が、地面から受ける力', '重力の 7倍ほど'], ['ほどいたあとに残るもの', 'はじめの1回']], care: '引くのは、はしです。輪のほうを引くと、しまります。',
    drawn: 'ひもの太さ、曲がりにくさ、ぶつかりかたを計算して引いています。本物の靴ひもは、もっと細くて、もっとすべりにくいです。',
    source: { name: 'カリフォルニア大学バークレー校の発表（2017年）', url: 'https://engineering.berkeley.edu/news/2017/11/shoestring-theory/' }, more: [{ name: 'NPR「靴ひもが、ほどけるわけ」', url: 'https://www.npr.org/sections/health-shots/2017/04/17/523636317/untangling-the-mystery-of-why-shoelaces-come-untied' }, { name: 'オールアバウト「水引の使い分け」', url: 'https://allabout.co.jp/gm/gc/485960/' }],
    grip: { word: '引く', say: '輪が、2つともぬけました。残ったのは、はじめの1回だけです。' },
  },
  {
    slug: 'hon', name: '本結びと、たて結び', yomi: '1回だけまちがえた', pitch: '2回めを同じ向きにかけただけで、ほどける結びになる。',
    body: ['右を上に1回、左を上に1回。これが本結びです。引くと、平らになって、しまります。', '2回とも、同じほうを上にすると、たて結び。引くと、ねじれます。バークレーの靴ひもの研究でも、こちらを土台にした蝶結びのほうが、早くほどけました。あなたの靴ひもが、いつもほどけるなら、1回めだけ、逆にかけてみてください。', '数学で見ても、別ものです。どちらも、いちばん小さな結び目を2つ、つないだ形。本結びは、右と左が1つずつ。たて結びは、同じ向きが2つ。どれだけ動かしても、片方が、もう片方になることはありません。'],
    facts: [['ちがう所', '2回めの、上と下だけ'], ['本結び', '右 ＋ 左'], ['たて結び', '右 ＋ 右（または 左 ＋ 左）']], care: 'ひもは、悪くありません。返品は、できません。',
    drawn: '2つは、上と下のちがいのほかは、同じひも、同じ引きかたで計算しています。見やすいように、2回のあいだを、あけてあります。',
    source: { name: 'バークレーの発表（2017年）', url: 'https://engineering.berkeley.edu/news/2017/11/shoestring-theory/' }, more: [{ name: 'PBS「ほどける運命の結び目」', url: 'https://www.pbs.org/newshour/science/science-behind-shoelace-knot-doomed-fail' }],
    grip: { word: '引く', say: '平らに、よこへ寝ました。これが本結びです。', also: 'ねじれました。よこに寝ません。これが、たて結びです。' },
    act: { on: '2回めを、まちがえる', off: '正しく結ぶ', say: '見た目は、ほとんど変わりません。引いてみてください。' },
  },
  {
    slug: 'moyai', name: 'もやい結び', yomi: '船をつなぐ輪', pitch: 'どれだけ引いても、輪の大きさが変わらない。',
    body: ['「もやう」は、船をつなぐこと。船乗りの結びで、英語では「結び目の王様」とも、よばれます。', 'ただの輪は、引くとちぢんで、くいをしめつけます。もやい結びは、ひもどうしが、たがいをおさえ合うので、輪の大きさが変わりません。', 'それでいて、どんなに強く引かれたあとでも、すぐにほどけます。船は、また、出ていくからです。'],
    facts: [['船が引く力がかかると', '結び目だけが、しまる'], ['苦手なこと', 'ゆるんだまま、ゆさぶられること']], care: '船が引いているあいだは、ほどけません。先に、船をよせてください。',
    drawn: '船が右上へ引いているところを計算しています。まん中の丸が、岸のくいです。',
    source: { name: 'OCEANS「もやい結び」', url: 'https://oceans.tokyo.jp/article/detail/40001?e=20229&n=1' }, more: [{ name: 'Wikipedia「Bowline」', url: 'https://en.wikipedia.org/wiki/Bowline' }, { name: 'Animated Knots「Bowline」', url: 'https://www.animatedknots.com/bowline-knot' }],
    grip: { word: '船が引く', say: '結び目は、しまりました。輪は、くいにかかったまま、ちぢみません。' },
  },
  {
    slug: 'awaji', name: 'あわじ結び', yomi: 'ご祝儀袋の結び目', pitch: '引くほどしまって、ほどけない。結婚のお祝いに使うのは、そのため。',
    body: ['祝儀袋のひも、水引の結びです。引くほどしまって、かんたんにはほどけません。だから「1度きりがいいこと」に使います。蝶結びの祝儀袋を結婚式に持っていくと、「何度でもどうぞ」になってしまいます。', '上、下、上、下。1回もまちがえずに7か所をくぐると、輪が3つできます。1か所でもまちがえると、この形には、なりません。', '貝の「あわび」に似ているので、この名前になったといわれます。関西では、どんなお祝いにも使うそうです。'],
    facts: [['ひもが交わる所', '7か所'], ['くぐる順', '上、下、上、下……と、ずっと交互']], care: 'やりなおしは、できません。そこを、お祝いしています。',
    drawn: '本物の水引は、細い紙のひもを何本かならべて結びます。ここでは、太いひも1本です。',
    source: { name: 'オールアバウト「水引の使い分け」', url: 'https://allabout.co.jp/gm/gc/485960/' }, more: [{ name: 'ゼクシィ「ご祝儀袋の選びかた」', url: 'https://zexy.net/article/app002007046/' }],
    grip: { word: '引く', say: 'しまりました。もう、はしからは、ほどけません。' },
  },
  {
    slug: 'kanou', name: '叶結び（かのうむすび）', yomi: '表は「口」、裏は「十」', pitch: '表と裏を合わせると「叶」の字になる。',
    body: ['お守り袋の口に、よく使われる結びです。表から見ると、まん中に「口」。裏返すと「十」。合わせて「叶」という字になります。', '字を書いたのではありません。1本のひもが、よこに1往復半、たてに1往復半。順番どおりにくぐらせると、両面に、ひとりでに出てきます。', '辞書にも、そのまま、これが名前の由来だと書いてあります。'],
    facts: [['表', '口'], ['裏', '十'], ['使われる所', 'お守り、着物のかざりひも']], care: 'お願いごとは、ついていません。各自で、ご用意ください。',
    drawn: 'つまみを引くと、ひもごと、くるりと回ります。上の輪は、裏では下に来ます。',
    source: { name: 'コトバンク「叶結」（日本国語大辞典）', url: 'https://kotobank.jp/word/%E5%8F%B6%E7%B5%90-2023706' }, more: [{ name: 'カインズ「叶結び」', url: 'https://magazine.cainz.com/article/17975' }],
    grip: { word: '裏返す', say: '裏は「十」です。表の「口」と合わせて、「叶」。' },
  },
  {
    slug: 'kusari', name: 'くさり編み', yomi: '1回も結んでいない', pitch: 'こんなにからんで見えて、はしを引くとぜんぶ消える。',
    body: ['輪に輪をくぐらせて、つなげただけのもの。正しいほうのはしを引くと、輪が1つずつぬけて、ただのひもにもどります。', '数学では、これを結び目とは、いいません。ひもは、はじめから、1回も結ばれていなかったのです。', '重い紙ぶくろの口を、1本の糸でとじるときにも、この形の縫い目を使います。正しいはしを引けば、一気に開くからです。はさみを取りに行くのは、はしをまちがえた人です。'],
    facts: [['つないだ輪', '4つ'], ['結び目', '0'], ['縫い目の番号（国際規格）', '101']], care: 'セーターから出ている糸は、引かないでください。',
    drawn: '輪が4つのくさりを、計算して引いています。どの場面のひもも、結び目ではないことを、数学の計算で確かめました。',
    source: { name: 'Wikipedia「Chain stitch」', url: 'https://en.wikipedia.org/wiki/Chain_stitch' }, more: [{ name: 'Animated Knots「Chain Sinnet」', url: 'https://www.animatedknots.com/chain-sinnet-knot' }],
    grip: { word: '引く', say: '消えました。はじめから、1回も結んでいません。' },
  },
  {
    slug: 'kiipu', name: 'インカのキープ', yomi: 'ひもに結んだ数', pitch: '結び目の数と場所で、いくつかを読む。',
    body: ['南アメリカのインカ帝国の人たちは、数を、ひもに結んで残しました。そのひものたばを、キープといいます。', '読みかたは、1912年に、レランド・ロックという人が明らかにしました。10の位は、ふつうの結び目を、その数だけ。1の位は、長い結び目を1つ、数の回数だけまきます。1だけは、8の字の結び目です。', '0は、何も結びません。あいていることが、0です。結び目の種類が、この読みかたにおさまらないキープもあって、ぜんぶが読めたわけではありません。'],
    facts: [['10の位', 'ふつうの結び目を、その数だけ'], ['1の位の 2〜9', '長い結び目。まいた回数で読む'], ['1の位の 1', '8の字の結び目'], ['0', '結ばない']], care: '結びなおすと、歳が変わります。',
    drawn: '本物は、太いひもから細いひもをたらして、1の位を、いちばん下に結びます。ここでは、1本のひもを折りかえして、上から10の位、いちばん下が1の位です。',
    source: { name: 'Smarthistory「The Inka khipu」', url: 'https://smarthistory.org/?p=62478' }, more: [{ name: 'Discover「The Inka Empire Recorded Their World In Knotted Cords」', url: 'https://discovermagazine.com/planet-earth/the-inka-empire-recorded-their-world-in-knotted-cords-called-khipu' }, { name: 'History of Information「ロックの解読」', url: 'https://historyofinformation.com/detail.php?entryid=2447' }],
  },
  {
    slug: 'fune', name: '船の「ノット」', yomi: '船の速さをはかるひも', pitch: '28秒で、いくつ流れたか。',
    body: ['船の速さは、いまも「ノット」でいいます。英語で、結び目のことです。', '板きれを海に投げて、ひもをくり出します。ひもには、14.4m（47フィート3インチ）ごとに、結び目。28秒の砂時計が落ちるあいだに、いくつ出ていったか。その数が、1時間に進む海里の数と、同じになります。', '計算は、いりません。結び目の間のほうを、先に計算してあるからです。'],
    facts: [['結び目の間', '14.4 m'], ['砂時計', '28秒（30秒という記録も）'], ['1ノット', '時速 1.852 km']], care: '船がおそいと、結び目が、なかなか来ません。',
    drawn: '結び目と結び目のあいだは、本当の300分の1くらいに、ちぢめています。流れる速さは、数えた数が合うようにしてあります。',
    source: { name: 'グリニッジ王立博物館「Knots: measuring speed at sea」', url: 'https://www.rmg.co.uk/stories/maritime-history/knots-measuring-speed-sea' }, more: [{ name: 'Wikipedia「Knot (unit)」', url: 'https://en.wikipedia.org/wiki/Knot_(unit)' }],
    act: { on: '28秒、はかる', off: 'やめる', say: 'まん中の印を通る結び目を、数えてください。' },
  },
  {
    slug: 'mitsuba', name: '三葉（みつば）結び目', yomi: '裏返しても右は右', pitch: 'いちばん簡単な結び目は、2つある。',
    body: ['ひもを1回くぐらせて、はしとはしをつなぐ。これが、数学でいちばん簡単な結び目です。右と左の、2種類があります。', '裏返しても、のばしても、右は、左になりません。鏡にうつしたときだけ、入れかわります。「そんな気がする」で終わらせずに、証明したのは、マックス・デーンという数学者です。1914年のことでした。', '結び目は、「どんなにほどいても残る、交わりの数」で分けます。3回のものは、これだけ。10回なら165種類。19回では、2億9413万458種類あります。右と左は1つに数えて、本結びのように2つつないだ形は、入れていません。'],
    facts: [['3回 交わる結び目', '1種類'], ['4回', '1種類'], ['5回', '2種類'], ['6回', '3種類'], ['7回', '7種類'], ['10回', '165種類'], ['19回', '2億9413万458種類']], care: '左をご注文の方に、右をお送りした場合、裏返しても、直りません。',
    drawn: '右の三葉結び目です。鏡にうつすと、上と下が、ぜんぶ入れかわります。',
    source: { name: '整数の数列の事典 OEIS「A002863」', url: 'https://oeis.org/A002863' }, more: [{ name: 'MathWorld「Trefoil Knot」', url: 'https://mathworld.wolfram.com/TrefoilKnot.html' }],
    grip: { word: '回す', say: 'ひと回りしました。どこから見ても、右は、右のままです。', also: 'ひと回りしました。どこから見ても、左は、左のままです。' },
    act: { on: '鏡にうつす', off: '鏡をはずす', say: '左になりました。もう、回しても、右にはもどりません。' },
  },
  {
    slug: 'nuta', name: 'ヌタウナギの結び目', yomi: '自分で自分を結ぶ魚', pitch: '体を結んでしごき、ついたぬるぬるを落とす。',
    body: ['海の底にいる、ウナギに似た生きものです。おそわれると、ものすごい量のぬるぬるを出して、相手のえらを、つまらせます。もちろん、自分も、ぬるぬるです。', 'そこで、しっぽで結び目を作って、頭のほうへ、すべらせていきます。結び目が、体をしごいて、ぬるぬるを落とします。手がないので、体が、ぞうきんです。', '3種類のヌタウナギを、高速のカメラでくわしく見た研究があります。こみいった結び目も作れますが、どの種類も、いちばん簡単な結び目を、いちばん多く使いました。'],
    facts: [['いちばん使う結び目', '1回くぐらせるだけのもの'], ['太平洋のある種類が、22回結んだうち', '右の結び目が 77%'], ['ほかの使い道', 'せまい所から、ぬけ出す。肉を引きちぎる']], care: 'つかめません。あきらめてください。',
    drawn: 'このひもを、ヌタウナギの体だと思ってください。右がしっぽ、左が頭です。体の形ではなく、結び目のすべりかたを見せています。すべる向きは、研究の論文に合わせました。頭からしっぽへ、と書いている記事もあります。',
    source: { name: 'ヘイニーほか「Hagfish knotting」（J. Zoology）', url: 'https://blog.valdosta.edu/uyeno/wp-content/uploads/sites/146/2023/05/Haney_etal_2020_Hagfish_Knotting.pdf' }, more: [{ name: '右の結び目が多い、という学会発表（SICB）', url: 'https://sicb.org/?p=15954' }, { name: 'ロンドン自然史博物館「ぬるぬるの量」', url: 'https://nhm.ac.uk/discover/how-much-slime-can-a-hagfish-make.html' }],
    grip: { word: 'しごく', say: 'きれいになりました。結び目は、頭からぬいて、おしまいです。' },
  },
  {
    slug: 'karada', name: 'トポイソメラーゼ', yomi: '切って通してつなぐ', pitch: 'あなたのDNAがからまないように、いまもはたらいている。',
    body: ['細胞1つに入っているDNAは、のばすと2mほど。それが、直径0.006mmの核に、しまってあります。からまります。', 'そこで、ほどく係がいます。からまった所を切って、そのすき間に、もう1本を通して、切った所をつなぎなおす。はしまで、もどる必要がありません。いちばん簡単な結び目なら、1か所で、終わりです。', 'がんの薬には、この係の、つなぎなおすところをじゃまして、細胞がふえるのを止めるものがあります。'],
    facts: [['DNAの長さ', '細胞1つで 2mほど'], ['たんぱく質の結び目', '脳に多いUCH-L1は、5回交わる'], ['へその緒に、本物の結び目ができる割合', '100回に1回ほど（調査により 0.3〜2%）']], care: 'お手もとのイヤホンには、使えません。',
    drawn: '本物のDNAは、ずっと細くて長く、結び目も、もっとこみいっています。切る係そのものは、かいていません。',
    source: { name: 'トポイソメラーゼIIの解説（PMC）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2647315' }, more: [{ name: '教科書「細胞の分子生物学」（DNAの長さ）', url: 'https://www.ncbi.nlm.nih.gov/books/NBK26834/' }, { name: 'UCH-L1の結び目（PMC）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4980807' }, { name: 'へその緒の結び目の調査（PLoS One、2020年）', url: 'https://www.doi.org/10.1371/journal.pone.0239630' }],
    grip: { word: '引く', say: 'しまりました。引いても、ほどけません。', also: 'ただのひもに、もどりました。はしは、1度もさわっていません。' },
    act: { on: '切って、通す', off: 'もとにもどす', say: '丸の所だけ、上と下を入れかえて、つなぎました。引いてみてください。' },
  },
  {
    slug: 'iyahon', name: 'からまるコード', yomi: '勝手に結ばれるひも', pitch: 'しまっただけなのに。',
    body: ['イヤホンのコードが、ポケットの中でからまる。あれを、箱で試した人たちがいます（2007年）。ひもを入れて、1秒に1回、10回まわす。それだけで、およそ半分に、結び目ができました。こみいったものは、11回も交わっていました。', 'ひもが46cmより短いと、1度も結ばれませんでした。長くすると結ばれやすくなり、やがて、頭うちになります。せまくて、ひもが動けなくなるからです。', 'しくみも、考えてあります。輪になってしまわれたひもの、はしが、となりの輪の上か下へ、でたらめにもぐる。それだけで足りました。上のボタンは、この計算を、いま、ここでやっています。'],
    facts: [['箱', '1辺 30cm'], ['まわした回数', '10回（1秒に1回）'], ['結ばれた割合', 'およそ半分'], ['結ばれなくなる長さ', '46cmより短いとき']], care: '46cmより短く切ると、安心です。音は、鳴りません。',
    drawn: 'はしがもぐる回数、上か下か、内か外かを、そのたびに、さいころで決めています。結ばれたかどうかは、研究と同じ「ジョーンズ多項式」という計算で調べています。',
    source: { name: 'レイマーとスミスの論文（PNAS、2007年）', url: 'https://www.pnas.org/doi/10.1073/pnas.0611320104' }, more: [{ name: 'Physics Today の紹介', url: 'https://physicstoday.aip.org/news/pieces-of-tumbled-string-form-topologically-simple-and-complex-knots' }, { name: 'Science News「Tied Up in Knots」', url: 'https://www.sciencenews.org/article/tied-knots' }],
    grip: { word: '引く', say: '' },
    act: { on: 'ゆする', off: 'もう1回、ゆする', say: '' },
  },
  {
    slug: 'gorudiasu', name: 'ゴルディアスの結び目', yomi: '剣で切られた結び目', pitch: '解いた者が、アジアの王になる。',
    body: ['むかし、ゴルディオンという町に、荷車が1台、つないでありました。ミズキのなかまの木の皮のひもで、はしは、どこにも見えません。「解いた者が、アジアの王になる」。そう伝えられていました。', '紀元前333年、アレクサンドロス大王が来て、剣で切った、という話が有名です。', 'でも、切らなかった、という話もあります。そばにいたというアリストブロスによると、荷車のくいを引きぬいて、出てきたはしから、ふつうに解いたそうです。どちらも、伝説です。'],
    facts: [['この標本で、ひもが交わる所', '17か所'], ['引いて解いた人', 'まだ、いません']], care: '切らないでください。この下の標本も、同じひもです。',
    drawn: '伝説の結び目が、どんな形だったかは、だれも知りません。これは、はしの見えない形として、輪に編んだものです。',
    source: { name: 'ペンシルベニア大学博物館「The Gordian Knot」', url: 'https://www.penn.museum/sites/gordion/the-gordian-knot/' }, more: [{ name: 'プルタルコスの記述（Livius）', url: 'https://livius.org/sources/content/plutarch/plutarchs-alexander/plutarch-on-the-gordian-knot' }, { name: 'History「What was the Gordian Knot?」', url: 'https://www.history.com/articles/what-was-the-gordian-knot' }],
    grip: { word: '引く', say: 'しまっただけです。解けません。' },
    act: { on: '切る', off: 'つなぎなおす', say: '切りましたね。この下の標本も、同じひもだったのですが。' },
  },
  {
    slug: 'hashi', name: 'ひもの端', yomi: 'ひもは3本でできている', pitch: 'ほどけたがる力どうしがおし合って、止まっている。',
    body: ['ここが、端です。よりをもどすと、3本に分かれます。その1本1本も、細い糸を、よったものです。', '糸を右によったら、3本は左に。1段ごとに、逆に、よってあります。太いほうがもどろうとすると、中の糸が、よけいにしまる。ひもは、いつも、自分と綱引きをしています。', '端だけは、おし合う相手がいません。だから、別の糸をまいて、止めます。靴ひもの先の、あのかたい所も、同じ役目です。'],
    facts: [['分かれる数', '3本'], ['よる向き', '1段ごとに、逆'], ['結び目', 'なし']], care: '黒い糸は、取らないでください。いちばん上まで、ほどけます。',
    drawn: '本物のロープは、3本のそれぞれに、もっとたくさんの糸が入っています。黄色い1本は、見分けやすいように、染めてあります。',
    source: { name: '「The ancient art of laying rope」（arXiv）', url: 'https://arxiv.org/abs/1004.0814' }, more: [{ name: 'Wikipedia「Rope」', url: 'https://en.wikipedia.org/wiki/Rope' }],
    act: { on: 'よりを、もどす', off: 'よりなおす', say: '3本になりました。黒い糸の上は、まだ、がんばっています。' },
  },
];
export const KNOTS_PUBLISHED = '2026-12-24T00:15:00+09:00';
export const knotOf = (slug: string) => KNOTS.find((k) => k.slug === slug);
export const knotPath = (base: string, slug = '') => `${base.replace(/\/$/, '')}/zukan/musubi/${slug ? `${slug}/` : ''}`;
export const knotCode = (item: Knot) => `H-${String(KNOTS.indexOf(item) + 1).padStart(2, '0')}`;
/** The rope is taken to be 8 mm thick, on every sheet. */
export const THICK = 0.008;
/** A length of rope in thicknesses, in words: 41cm, 3.2m. */
export const ropeText = (thicknesses: number) => {
  const m = thicknesses * THICK;
  return m >= 1 ? `${m.toFixed(1)}m` : `${Math.round(m * 100)}cm`;
};
