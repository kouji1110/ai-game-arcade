/** マニアック図鑑 第3巻「ミクロ」. Looked up on 2026-12-23 through a search engine's summaries of the pages in `source` and `more` (the pages themselves could not be opened from here: open them when you can; rinpun and gaso the same way on 2026-12-25); where sources differ, the text says so. */
export interface Micro {
  slug: string;
  name: string;
  yomi: string;
  pitch: string;
  body: string[];
  /** How large it is, in metres: the size it has in the picture. */
  m: number;
  /** What that size is of. */
  of: string;
  /** How much is across its picture, in metres. From this every picture is shown at its true size beside the others. */
  span: number;
  facts: [string, string][];
  care: string;
  /** What a hair is like for somebody as tall as this thing is large: said after its thickness. */
  hair: string;
  drawn: string;
  source: { name: string; url: string };
  more?: { name: string; url: string }[];
  /** Alive, with legs or holes or hairs: many cannot look at it. 'shut' has a lid from the start, 'open' only when all lids are asked for. */
  shiver?: 'shut' | 'open';
  /** The button under it: what it says before, after, and what has happened then. */
  act?: { on: string; off: string; say: string; /** Means nothing in a finished picture: only where the thing itself moves. */ moving?: true };
}

/** One hair, in metres. Books say 0.05 to 0.1 mm; 0.08 is what is often given for Japanese hair. */
export const HAIR = 80e-6;
/** One wave of red, green and violet light. */
export const WAVES = { red: 0.7e-6, green: 0.53e-6, violet: 0.42e-6 } as const;
/** Smaller than any of them: from here on there is no colour. */
export const DARK_FROM = 0.4e-6;

export const MICRO: readonly Micro[] = [
  {
    slug: 'shio', name: '食塩', yomi: '塩ひとつぶ', pitch: '何回割っても四角のまま。', m: 400e-6, of: '1辺', span: 890e-6,
    body: ['台所の塩を虫めがねで見ると、ほとんどがサイコロの形です。だれかが切ったのではありません。ナトリウムと塩素の粒がたて、よこ、高さにきちんと交互にならんでいるからです。', '0.4mmのつぶなら、1辺にならぶ数はおよそ140万個。ぜんぶでは、280京個ほどになります。京は兆の1万倍です。', '面のまん中が、階段のようにへこんだつぶもあります。ふちのほうが先に大きくなったあとです。'],
    facts: [['大きさ', '0.2〜0.6 mm（売っているものによる）'], ['材料', 'ナトリウムと塩素（数は半分ずつ）'], ['中の粒の数', 'およそ 280京個（計算）']], care: '水にぬらすと、角からなくなります。', hair: '丸太です。',
    act: { on: '水につける', off: '水から出す', say: '角からとけて丸くなりました。出っぱった所ほど、水にふれるからです。' },
    drawn: '四角い形と、階段のへこみは本物の塩に合わせました。きずや、にごりは、はぶいています。とけかたは、似せたものです。', source: { name: 'カリフォルニア大学「Salt — the only rock we eat」', url: 'https://ucanr.edu/program/uc-master-food-preserver/article/salt-only-rock-we-eat-may-2025' },
  },
  {
    slug: 'kumamushi', shiver: 'open', name: 'クマムシ', yomi: '8本足の大ねぼう', pitch: '30年こおったあとで起きて、歩いて、卵をうんだ。', m: 350e-6, of: '体長', span: 483e-6,
    body: ['1983年に南極でとったコケを、−20度でしまっておき、2014年にとかしました。中にいたクマムシ2ひきと、卵が1つ、目をさましました。そのうち1ぴきと、卵からかえった子は、そのあと何度も卵をうみました。', 'かわいてくると、頭と足をひっこめて、しわだらけの樽のようになります。この形のときは、とてもじょうぶです。2007年には樽のまま宇宙へ運ばれ、外の真空にさらされて、多くが生きて帰ってきました。'],
    facts: [['体長', '0.05〜1.2 mm（種類による）'], ['足', '8本。先にかぎづめ'], ['ねていた長さ', '30年と少し']], care: 'お届けのあと、30年ほどしまっておけます。', hair: '電柱くらいです。',
    act: { on: 'かわかす', off: '水をかける', say: '足をひっこめて、樽になりました。長さが4割ほどちぢんだ、という測定があります。' },
    drawn: '体のしわ、足の数、つめを合わせました。みどりの所はおなかの中の食べものが、すけて見えています。樽の形は説明をもとにした想像です。', source: { name: '国立極地研究所の発表（2016年）', url: 'https://www.nipr.ac.jp/english/news/20160217.html' },
    more: [{ name: 'ESA「宇宙で生きのびた小さな動物」', url: 'https://www.esa.int/Our_Activities/Human_Spaceflight/Research/Tiny_animals_survive_exposure_to_space' }, { name: '樽になったときの長さの測定', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7062702' }],
  },
  {
    slug: 'kaodani', shiver: 'shut', name: 'ニキビダニ（顔ダニ）', yomi: '顔に住んでいる同居人', pitch: '夜になると、毛穴から出てきて顔の上を歩く。', m: 300e-6, of: '体長', span: 476e-6,
    body: ['ふだんは顔の毛穴の中にいます。夜になると出てきて、歩いて、相手をさがします。ほとんどの大人の顔に住んでいるそうです。', '長いあいだ、「おしりの穴がない。一生ぶんをためこんで、死ぬときに全部出す」と言われてきました。2022年の研究で、穴はちゃんと見つかりました。ぬれぎぬでした。'],
    facts: [['体長', '0.3 mm ほど'], ['住まい', '顔の毛穴、まつ毛の根もと'], ['食べもの', '皮ふのあぶら'], ['足1本を動かす筋肉', '細胞 3つ']], care: 'すでにお届けずみかもしれません。', hair: 'ひとかかえある、丸太です。',
    drawn: '長い体と短い足を似せて、髪の毛と同じ縮尺でならべました。毛の上を歩いているところは、想像です。', source: { name: 'レディング大学などの発表（EurekAlert、2022年）', url: 'https://www.eurekalert.org/news-releases/956390' },
  },
  {
    slug: 'rinpun', name: 'モルフォチョウの鱗粉', yomi: '青い色のない青', pitch: '青い色素はどこにもない。それでも目がさめるほど青い。', m: 200e-6, of: '長さ', span: 236e-6,
    body: ['チョウの羽の粉は、1つぶずつがうすい板です。短い柄で羽にささって、屋根のかわらのように重なっています。', 'モルフォチョウの青は、絵の具の色ではありません。板の表にたてのすじがならび、すじの1本1本に棚が何段も重なっています。棚の間かくは1万分の2ミリほど。1万分の1.6ミリと測った研究もあります。各段ではね返った光が重なって、青が強くなります。', 'アルコールを1てきたらすと、緑になります。すきまに液が入って、光のはね返りかたが変わるからです。かわくと青にもどります。', '羽を明るい窓にすかすと、茶色に見えます。茶色の色素のほうは、ちゃんとあります。'],
    facts: [['長さ', '0.2〜0.25 mm'], ['幅', '0.05 mm ほど'], ['棚の間かく', '0.0002 mm ほど'], ['青い色素', 'ありません']], care: 'ぬらすと色が変わります。不良品ではありません。', hair: 'ドラム缶より太いです。',
    act: { on: 'アルコールをたらす', off: 'かわかす', say: '緑になりました。すきまの空気が液に入れかわったのです。かわくと青にもどります。' },
    drawn: 'へらの形、短い柄、たてのすじを似せました。すじの数はへらし、幅は見やすいように少し広くしています。棚は細かすぎて、この絵には出ません。緑の広がりかたは想像です。', source: { name: 'KQED「What Gives the Morpho Butterfly Its Magnificent Blue?」', url: 'https://kqed.org/science/24552' },
    more: [{ name: 'NISE Network「アルコールで色が変わる実験」', url: 'https://www.nisenet.org/sites/default/files/catalog/uploads/9881/diy_nano_print_butterfly_03_21.pdf' }, { name: '棚の間かくを200nmとした論文（カリフォルニア大学アーバイン校）', url: 'https://escholarship.org/content/qt3551v720/qt3551v720.pdf' }, { name: '棚を90nmと70nmと測った研究（ジョージア工科大学）', url: 'https://nanoscience.gatech.edu/zlwang/paper/2009new/09_JAP_02.pdf' }],
  },
  {
    slug: 'houshanchu', shiver: 'open', name: '放散虫', yomi: 'ガラスのまり', pitch: 'まりの中にまりがあり、その中にも、もう1つ入っている。', m: 180e-6, of: 'とげの先から先', span: 185e-6,
    body: ['海にただよう、たった1つの細胞でできた生きものです。海の水にとけている材料で、自分の体の中にガラスの骨組みを作ります。まりが何重にもなって、細い柱でつながっているものもいます。', '死ぬと、骨組みだけが海の底へしずみます。それが積もって固まった石が「チャート」です。厚さ数センチの層1枚が、およそ2万年分と見つもった研究があります。日本の山でこの石をひろえます。もとは遠い海の底です。'],
    facts: [['大きさ', '0.02〜0.3 mm（1つで暮らすもの）'], ['材料', 'ガラス（二酸化ケイ素）'], ['いま生きている種類', '800ほど']], care: 'ガラスです。中のまりもガラスです。', hair: 'マンホールのふたより太いです。',
    act: { on: '中を見る', off: 'とじる', say: '3つのまりは細い柱でつながっています。' },
    drawn: '何重ものまり、丸い穴、とげは本当にあるなかまの形です。穴の数と、とげのならびは、きれいにそろえすぎています。', source: { name: 'サイエンスポータル（2017年、チャートの研究）', url: 'https://scienceportal.jst.go.jp/newsflash/20170616_01/' },
    more: [{ name: 'ロンドン大学「Radiolaria」', url: 'https://www.ucl.ac.uk/GeolSci/micropal/radiolaria.html' }],
  },
  {
    slug: 'ikada', shiver: 'open', name: 'イカダケイソウ', yomi: 'すべるガラスの棒', pitch: 'たがいにすべって、伸びちぢみする。海の南京玉すだれ。', m: 80e-6, of: '棒1本の長さ', span: 171e-6,
    body: ['珪藻という、ガラスの箱に入った藻です。棒の1本が、1つの細胞。となりとくっついたまま、するすると、すべります。みんなでのびて、みんなでちぢんで、はなればなれにはなりません。', '日本の生物物理学会も、動画の説明で「南京玉すだれ」にたとえています。どうやって動いているのか、何のためなのかは、まだ分かっていません。'],
    facts: [['棒1本の長さ', '0.07〜0.2 mm'], ['1組', '2〜30本'], ['箱の材料', 'ガラス（二酸化ケイ素）'], ['金色の所', '日の光で養分を作る所']], care: 'のばすと、置き場所にこまります。', hair: 'あなたの背と、ちょうど同じです。',
    drawn: '棒の形、中の金色、すべりかたを似せました。動きは見やすい速さに変えています。', source: { name: '日本生物物理学会の動画', url: 'https://biophys.jp/video/detail_en.php?id=472' }, more: [{ name: 'Wikipedia「Bacillaria」', url: 'https://en.wikipedia.org/wiki/Bacillaria' }],
  },
  {
    slug: 'matsu', name: 'マツの花粉', yomi: '風船つきの花粉', pitch: '両わきに空気のふくろを付けて、風と波で1,500kmより遠くへ行く。', m: 60e-6, of: 'ふくろまで入れた長さ', span: 94.6e-6,
    body: ['まん中の玉が花粉の本体です。両わきの2つは空気の入ったふくろ。軽くなって遠くまで飛びます。', 'ニュージーランドの研究では、マツの花粉が、風と海の流れで1,500kmより遠くへ運ばれていました。いちばんたくさん見つかったのは、トンガ海溝の底、深さおよそ10,800mの所です。そこの小さな生きものの、食べものになっているようです。'],
    facts: [['長さ', '0.05〜0.1 mm'], ['空気のふくろ', '2つ'], ['見つかった深さ', 'およそ 10,800 m']], care: 'ふくろの中は空気だけです。', hair: '部屋の天井にとどきます。',
    drawn: '本体と2つのふくろ、表面のざらざらとあみ目を似せました。色はあわい黄色を少しこくしています。', source: { name: 'NIWA（ニュージーランドの研究所）', url: 'https://niwa.co.nz/news/pollen-nz-may-be-altering-remote-deep-sea-ecosystems' }, more: [{ name: '花粉の図鑑 PalDat「Pinus sylvestris」', url: 'https://www.paldat.org/pub/Pinus_sylvestris/302844' }],
  },
  {
    slug: 'gaso', name: 'スマホの画面の1つぶ', yomi: '黄色を持たない画面', pitch: 'スマホにうつる黄色いレモンは、黄色く光っていない。', m: 55e-6, of: '1辺', span: 80e-6,
    body: ['有機ELのスマホの画面を大きく広げて見ると、赤、みどり、青の小さな光がならんでいます。ほかの色はありません。', '黄色を出すときは、赤とみどりだけが光ります。2つは近すぎて目では分けられず、まざって黄色に見えます。白は3色ぜんぶ。黒はぜんぶお休みです。', '青の場所が広いのには、わけがあります。青く光る材料は、いちばん早くくたびれるのです。広くしておけば、弱く光らせるだけですみます。'],
    facts: [['1辺', '0.055 mm ほど（1インチに460つぶの画面）'], ['光の色', '赤、みどり、青'], ['黄色く光る所', 'ありません'], ['460つぶの例', 'iPhone（アップルの仕様表）']], care: 'ばら売りはしていません。画面から切り出さないでください。', hair: '路線バスの幅くらいです。',
    act: { on: '黄色を出す', off: '白にもどす', say: '青を消しただけです。黄色く光る所はどこにもありません。' },
    drawn: '光る場所の形とならびは、会社や機種でちがいます。多くの画面は赤と青をとなりのつぶと分け合い、みどりを2倍の数ならべています。この絵は1つぶに3色をそろえた形に、かんたんにしました。光のにじみは似せたものです。', source: { name: 'アップル「iPhone 16 の仕様」（460ppi）', url: 'https://www.apple.com/si/iphone-16/specs/' },
    more: [{ name: 'OLED-Info「Pentile OLEDs」（光る場所のならびと大きさ）', url: 'https://www.oled-info.com/pentile' }, { name: 'Maketecheasier「How RGB screens trick human eyes」（黄色の見えかた）', url: 'https://maketecheasier.com/how-rgb-screens-trick-human-eyes/' }],
  },
  {
    slug: 'sekkekkyuu', name: '赤血球', yomi: '赤くない赤血球', pitch: '1つだけ見ると、ほとんど色がない。重なって赤くなる。', m: 7.5e-6, of: '直径', span: 22.7e-6,
    body: ['まん中がへこんだ、丸い円ばんです。顕微鏡で1つだけ見ると、ほとんど色がありません。うすい黄色、と書いている本もあります。たくさん重なって、光が長く通りぬけるようになって、はじめて赤くなります。', '体には赤血球より細い血管があります。折れまがって、1列で通ります。', '細胞の設計図が入った「核」は、捨ててしまいました。寿命は120日ほど。新しいものが、1日に2,000億個、1秒になおすと200万個あまり、作られています。'],
    facts: [['直径', '0.007〜0.008 mm'], ['厚さ', 'ふちで 0.002 mm、まん中は その半分'], ['寿命', '120日ほど']], care: '赤いものをお求めの方は、まとめてご注文ください。', hair: '6階建てのビルの高さです。',
    act: { on: '6枚を重ねる', off: 'ばらばらにする', say: '色は足していません。光が通りぬける長さだけで、この赤になります。' },
    drawn: '形と厚みを合わせて、光が通る長さから色を計算しています。', source: { name: 'エクスプロラトリアム「Red blood cells」', url: 'https://annex.exploratorium.edu/imaging_station/students/red_blood_cells.html' }, more: [{ name: '看護roo!「赤血球の働き」', url: 'https://www.kango-roo.com/learning/2192/' }],
  },
  {
    slug: 'enseki', shiver: 'open', name: '円石藻（えんせきそう）', yomi: '石のお皿を着た藻', pitch: '1つぶは見えないのに、ふえると宇宙から見える。', m: 5.5e-6, of: '直径', span: 8e-6,
    body: ['海にただよう藻です。歯車のような、石灰のお皿を自分で作って、体じゅうに15枚ほど着ています。', 'ふえすぎると、海が牛乳をたらしたような青みどり色になります。人工衛星の写真にはっきりうつります。', 'むかしの円石藻のお皿が、海の底に積もって固まったものが、白亜という白い石です。恐竜のいた「白亜紀」の白亜です。'],
    facts: [['直径', '0.004〜0.008 mm'], ['お皿の数', '6〜30枚（多くは15枚ほど）'], ['お皿の材料', '貝がらと同じ、炭酸カルシウム']], care: '料理はのせられません。', hair: '学校のプールの長さです。',
    drawn: 'エミリアニア・ハクスレイという種類です。お皿が二重なこと、すきまのならびを合わせました。中の細胞のみどりは、見やすくこくしています。', source: { name: 'NASA「Coccolithophores」', url: 'https://science.nasa.gov/earth/earth-observatory/coccolithophores' }, more: [{ name: 'お皿の数を数えた論文（PeerJ）', url: 'https://peerj.com/articles/4608' }],
  },
  {
    slug: 'jishaku', shiver: 'open', name: '磁性細菌', yomi: '方位磁石を持つ細菌', pitch: '体の中で磁石を作って、1列にならべている。', m: 3.5e-6, of: '体長', span: 5.03e-6,
    body: ['鉄をとりこんで、体の中で、小さな磁石の結晶を作ります。それを20個ほど、1列にならべています。方位磁石の針と、同じしくみです。', '方角を感じて、曲がっているのではありません。針が入っているので、体ごと向いてしまうのです。死んだ菌でも向きます。', '地球の磁石の線は、北半球では北の地面の下へ向かっています。それにそって泳ぐと、この菌の好きな、酸素の少ない泥の中に着きます。'],
    facts: [['体長', '0.002〜0.004 mm'], ['磁石の数', '15〜20個ほど'], ['磁石の材料', '砂鉄と同じ、磁鉄鉱']], care: '冷蔵庫には、はりつきません。', hair: '13階建てのビルの高さです。',
    act: { moving: true, on: '磁石を逆にする', off: 'もとの向きにする', say: '体ごと、くるりと回りました。考えて曲がったのではありません。' },
    drawn: 'らせんの体と、1列の磁石を合わせました。体の色は本当はもっとうすく、ほとんどすきとおっています。', source: { name: '日本生物工学会「磁性細菌」の解説', url: 'https://www.sbj.or.jp/wp-content/uploads/file/sbj/9605/9605_tokushu_3.pdf' }, more: [{ name: 'Wikipedia「Magnetotactic bacteria」', url: 'https://en.wikipedia.org/wiki/Magnetotactic_bacteria' }],
  },
  {
    slug: 'daichoukin', shiver: 'open', name: '大腸菌', yomi: 'プロペラで泳ぐ細菌', pitch: 'のばすと体長の800倍になるDNAを体の中にたたんでいる。', m: 2e-6, of: '体長', span: 4.84e-6,
    body: ['おなかの中にも住んでいる細菌です。体の長さはおよそ0.002mm。その中に設計図のDNAが1本、輪になって入っています。のばすと、1.5〜1.6mm。体長のおよそ800倍です。', '泳ぐときは根もとのモーターで、長い毛を1秒に100回ほど回します。毛は束になって、船のプロペラのように体をおします。1秒で、体長の10倍ほど進みます。身長170cmの人なら、時速60kmです。'],
    facts: [['体長', '0.002 mm ほど'], ['中のDNA', 'のばすと 1.5〜1.6 mm'], ['毛の回転', '1秒に 100回ほど'], ['まっすぐ泳ぐ時間', '1秒ほど。それから向きを変える']], care: '中の糸は引き出さないでください。もどせません。', hair: '20階建てのビルの高さです。',
    act: { on: '向きを変える', off: 'まっすぐ泳ぐ', say: '毛を逆に回すと、束がばらけて体がふらふらと回ります。たまたま向いたほうへまた泳ぎます。' },
    drawn: '毛が束になるようすと、中のDNAのかたまりを似せました。長い毛は本当はこの倍くらいあります。細すぎて、ふつうの顕微鏡では見えません。', source: { name: 'ハーバード大学 BioNumbers（DNAの長さ）', url: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=108589' }, more: [{ name: 'BioNumbers（泳ぐ速さと回転）', url: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=109419' }],
  },
  {
    slug: 'tabako', name: 'タバコモザイクウイルス', yomi: 'ひとりでに組み上がる棒', pitch: 'ばらばらの部品2,130個をまぜておくと、もとの棒になる。', m: 0.3e-6, of: '長さ', span: 0.334e-6,
    body: ['タバコの葉に、まだらもようの病気を起こすウイルスです。同じ形の部品2,130個がらせんにならんで、中が空っぽの、まっすぐな棒になっています。部品のあいだには、RNAという長い糸が1本、はさまっています。', '1955年、これを部品と糸に分けて、もう一度まぜた人たちがいました。だれも組み立てていないのに、もとの棒にもどって、またはたらきはじめました。', '塩のように結晶にもなります。1935年にそれを見つけた人は、のちにノーベル賞をもらいました。'],
    facts: [['長さ', '300 nm（0.0003 mm）'], ['太さ', '18 nm。穴は 4 nm'], ['1周にならぶ部品', '16個と 3分の1']], care: '組み立ての説明書はついていません。いりません。', hair: '東京タワー（333m）より高いです。',
    act: { on: 'もっと近づく', off: 'はなれる', say: '部品が、1つずつ見えます。はみ出しているのが、RNAの糸です。' },
    drawn: '長さと太さ、部品の数とならびを合わせました。部品の細かい形と、糸のはみ出しかたは、かんたんにしています。長さは光の波に近くても細すぎて、ふつうの顕微鏡では見えません。', source: { name: 'TMVの形と組み立て（PMC）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1692547' }, more: [{ name: 'スタンリーのノーベル賞講演', url: 'https://www.nobelprize.org/uploads/2018/06/stanley-lecture.pdf' }],
  },
  {
    slug: 'phage', shiver: 'open', name: 'T4ファージ', yomi: '細菌に着陸するもの', pitch: '機械に見えるが、だれも作っていない。', m: 0.2e-6, of: '高さ', span: 0.268e-6,
    body: ['大腸菌だけをねらうウイルスです。長い足が6本。アメリカの国立衛生研究所も「月着陸船に似た形」と紹介しています。', '菌の上におりると、しっぽのさやが、ぎゅっと半分より短くちぢみます。中のかたい管が菌の壁をつきぬけます。頭につまったDNAがそこから入っていきます。', '細菌にとりつくウイルスをぜんぶ合わせた数の見つもりは、10の30乗から32乗。1のあとに、0が30個以上つづく数です。'],
    facts: [['高さ', '200 nm（0.0002 mm）ほど'], ['さやの長さ', '92.5 nm。ちぢむと 42 nm'], ['足', '長いものが 6本']], care: '細菌の方はご遠慮ください。', hair: '東京スカイツリー（634m）より高いです。',
    act: { on: '着陸させる', off: 'もどす', say: 'さやがちぢんで、頭が下がりました。中の管はもう菌の中です。' },
    drawn: '頭の多面体、しっぽ、6本の足の大きさの比を合わせました。足もとの菌の表面と、ちぢむ速さは想像です。', source: { name: 'アメリカ国立衛生研究所のブログ', url: 'https://directorsblog.nih.gov/tag/t4-bacteriophage/' }, more: [{ name: 'しっぽのちぢみの研究（パデュー大学）', url: 'https://docs.lib.purdue.edu/dissertations/AAI3378681' }, { name: 'BioNumbers（地球にいる数）', url: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=112569' }],
  },
  {
    slug: 'kaze', name: 'ライノウイルス', yomi: 'かぜの正体', pitch: '塩ひとつぶの1辺に、13,000個ならぶ。', m: 0.03e-6, of: '直径', span: 0.038e-6,
    body: ['かぜを起こす、いちばん多い原因です。直径はおよそ30nm。ミリになおすと、0.00003mm。ウイルスの中でも小さいほうです。', '4種類の部品が、60個ずつ。それがまりのように組み合わさって、同じもようが、どこから見てもくり返します。中には糸が1本。それだけです。', '少しずつちがう型が、165より多く見つかっています。1つの型にかかっても、つぎはちがう型が来ます。効くワクチンはまだありません。'],
    facts: [['直径', '30 nm（0.00003 mm）ほど'], ['部品', '4種類 × 60個'], ['見つかっている型', '165以上']], care: 'まわりの方へおゆずりにならないでください。', hair: '富士山（3,776m）より高いです。',
    drawn: '12か所の小さな山と、そのまわりの溝、くり返しのもようを合わせました。細かい粒は似せたものです。', source: { name: 'アメリカ疾病対策センター「About Rhinoviruses」', url: 'https://www.cdc.gov/Rhinoviruses' }, more: [{ name: '形をはじめて調べた論文（Nature、1985年）', url: 'https://www.nature.com/articles/317145a0' }],
  },
];
export const MICRO_PUBLISHED = '2026-12-23T22:51:00+09:00';
export const microOf = (slug: string) => MICRO.find((s) => s.slug === slug);
export const microPath = (base: string, slug = '') => `${base.replace(/\/$/, '')}/zukan/mikuro/${slug ? `${slug}/` : ''}`;
export const microCode = (item: Micro) => `M-${String(MICRO.indexOf(item) + 1).padStart(2, '0')}`;
/** Light cannot show it: smaller than its waves. */
export const isBeyond = (item: Micro) => item.m < DARK_FROM;

const two = (x: number) => (x >= 9.95 ? String(Math.round(x)) : String(Number(x.toPrecision(2))));
/** A length in everyday words: 1.5cm, 0.12mm, 1000分の8ミリ, 10万分の3ミリ. In pieces, so that the number can be set large. */
export function length(m: number): { pre: string; n: string; unit: string } {
  const mm = m * 1000;
  if (mm >= 9.95) return { pre: '', n: two(mm / 10), unit: 'cm' };
  if (mm >= 0.0995) return { pre: '', n: two(mm), unit: 'mm' };
  for (const [pre, k] of [['100分の', 100], ['1000分の', 1000], ['1万分の', 1e4], ['10万分の', 1e5]] as const) if (mm * k >= 0.995) return { pre, n: two(mm * k), unit: 'ミリ' };
  return { pre: '100万分の', n: two(mm * 1e6), unit: 'ミリ' };
}
export const lengthText = (m: number) => {
  const { pre, n, unit } = length(m);
  return pre + n + unit;
};
/** How thick a hair looks to somebody `tall` metres tall, as if they were still 170 cm; in words. */
export const hairFor = (tall: number) => (HAIR / tall) * 1.7;
export function farText(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(1)}km`;
  if (m >= 10) return `${Math.round(m)}m`;
  if (m >= 1) return `${m.toFixed(1)}m`;
  if (m >= 0.01) return `${Math.round(m * 100)}cm`;
  return `${(m * 1000).toFixed(m >= 0.001 ? 0 : 1)}mm`;
}
/** How many stand side by side in one millimetre. */
export const perMilli = (m: number) => {
  const n = 0.001 / m;
  return n >= 1000 ? Math.round(n / 100) * 100 : n >= 10 ? Math.round(n) : Number(n.toFixed(1));
};
/**
 * What is left of white light when you are `tall` metres tall: a wave longer than you passes you by.
 * Red goes first, violet last. 0 to 1 each.
 */
export function lightLeft(tall: number): [number, number, number] {
  const left = (wave: number) => {
    const x = Math.max(0, Math.min(1, (Math.log(tall / wave) / Math.log(1.32) + 1) / 2));
    return x * x * (3 - 2 * x);
  };
  return [left(WAVES.red), left(WAVES.green), left(WAVES.violet)];
}
