import { NETA } from '../../public/play/tsukkomi/neta.js';
import { DAYS, NAME, TRUE } from '../../public/play/suberu-koto-ni/kami.js';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

/** 「この床はすべることにします」: the names and papers of the week. What people say there is set in the device's own font. */
const KAMI = `${Object.values(NAME).join('')}${Object.values(TRUE).map((w) => w.t).join('')}${DAYS.map((d) => d.t).join('')}閉店¥`;
const TAKO = ['index.html', 'game.js', 'alive.js', 'logic.js', 'letters.js'];
const ALL_KANA = Array.from({ length: 0x30f4 - 0x3041 + 1 }, (_, i) => String.fromCodePoint(0x3041 + i)).filter((c) => /[ぁ-んァ-ヴ]/.test(c)).join('');
/** What a script writes on a first screen's button in place of the word in the HTML. @type {Record<string, string>} */
const LATER = {
  'ichiman-nen': 'たまごをかえす',
  'ki-no-tonari': '庭に出る',
  'sonna-koto': '、解く一言が、帰ってきました',
  'yoyaku-gomei': '宴会場待合室に入る',
};
/** Games whose buttons all wear the poster's lettering, and the names a script puts on them. @type {Record<string, string>} */
const AFTER = {
  'engawa-ohajiki': 'となりの子いとこじいちゃん奥さんばあちゃん部長',
  gesokuban: '月火水木金土日曜',
  'jidou-door': 'よなかマートどうぶつ病院おばけ屋敷みなと水族館あの世・東口',
  'jutai-wo-kesu': '夕方の峠宵口大みそか夜雪道元日朝今上から消す自分で運転つぎへ',
  'kinou-no-jibun': '何も出さないで進むあしたの朝昼前夕方夜中用事が自分に来る＋へ、これから枚終わるやめ元日をはじまだ続け正月とじえびなおす消音出',
  'kotatsu-kara': 'とじる',
  'kotei-yukigassen': 'とじる',
  'mofu-no-toriai': 'とじる',
  'poi-ichimai': 'とじる',
  'sekken-suberi': 'とじる',
  'tanuki-ga-tooru': 'とじる',
  yomawari: '月日大みそか夜',
  'oyasumi-danchi': '月火水木金土日曜',
  'ichiman-nen': 'とじる',
  'mofu-no-toriai': '次はおとうとおねえちゃんお父さんおばあちゃんカメの部長ほかの人と',
  'sonna-koto': 'とじる',
};
/**
 * Which game carries which poster font inside, and the files whose words are set in it (`more`: letters made elsewhere; `only`: for a heavy
 * brush, just the Japanese letters really used, of this sort).
 * @typedef {{ slug: string, file: string, font: string, weight: number, part?: string, from?: string[], more?: string, only?: RegExp, licence?: string }} Cut
 * @type {Cut[]}
 */
/** つっこみは1回だけ: 極太で出るのは、ネタの題とつっこみの言葉だけ（相方の話と終わりは、ふつうの字） */
const shouts = () => NETA.map((x) => x.title + x.pre[0] + x.beats.map((b) => b[1]).join('')).join('');
export const GAME_LETTERS = [
  { slug: 'kitta-hito', file: 'cream', font: 'mochiy-pop-one', weight: 400, from: ['index.html', 'game.js', 'logic.js', 'cakes.js', 'minna.js', 'minna-logic.js'] },
  { slug: 'tateyomi', file: 'tegami', font: 'shippori-mincho-b1', weight: 500, more: letterTexts()[0] },
  // Only what the seven later letters need besides: fetched when one of them is opened.
  { slug: 'tateyomi', file: 'tegami-b', licence: 'tegami', font: 'shippori-mincho-b1', weight: 500, more: letterTexts()[1] },
  { slug: 'hikitsugi-memo', file: 'pen', licence: 'title', font: 'yusei-magic', weight: 400, from: ['logic.js', 'tsuzuki.js'], more: `${ALL_KANA.replace(/[ぁぃぅぇぉゎゐゑヮヰヱヂヅ]/g, '')}0123456789ー、。「」引継次自分書眠仕事始終忘結果起時間合言葉入公開直見閉持前人回残今日次行分足何話選送変更件頼次目覚眠友達運営一緒働別遊係` },
  { slug: 'sekigae', file: 'chalk', font: 'yusei-magic', weight: 400, from: ['index.html', 'game.js', 'sheets.js', 'logic.js', 'kit.js', 'slate.js'] },
  { slug: 'otsuri', file: 'coin', font: 'dela-gothic-one', weight: 400, from: ['index.html', 'main.js', 'play.js', 'first.js', 'photo.js', 'saki.html', 'saki-play.js'] },
  { slug: 'hinata-neko', file: 'maru', font: 'zen-maru-gothic', weight: 900, from: ['index.html', 'game.js', 'photo.js', 'mawaru.js'] },
  { slug: 'kousui-kakuritsu', file: 'kaku', font: 'zen-kaku-gothic-new', weight: 900, from: ['index.html', 'game.js', 'photo.js'] },
  { slug: 'kousui-kakuritsu', file: 'suuji', font: 'anton', part: 'latin', weight: 400, more: '0123456789%+-−/' },
  { slug: 'kairanban', file: 'sen', font: 'stick', weight: 400, from: ['index.html', 'game.js', 'first.js', 'photo.js'] },
  { slug: 'kairanban', file: 'han', font: 'zen-maru-gothic', weight: 900, more: '済' },
  { slug: 'mannaka-no-ji', file: 'mon', font: 'shippori-mincho-b1', weight: 800, more: 'まんなかの字今日の5問第問目はじめの1問れんしゅうむずかしさ遊び方つぎの問題へ結果を見るとじる画面コピーヒントとばす四つとも熟語になる字は矢印の向きに字ずつ読むはやく答えるほど高い点回で点へるまちがい（）？・、＋月日済み0123456789:いま当てるともう1字見ただけで何問でも続き/' },
  { slug: 'jubako-zume', file: 'kai', font: 'kaisei-tokumin', weight: 800, more: '今日の重箱ふだんまず3枚だけ得点表音入切とじるタイトルへもう一度結果をコピーしました失敗遊び方ためす四つぞろい彩り順同じ色三二×2ひと組＋なかのお弁当ませち料亭家宝寿一五六七八九紅金黒緑列でつぎから始め0123456789+AI自分点と残り' },
  { slug: 'daiya', file: 'dia', font: 'm-plus-1', weight: 900, from: ['index.html', 'norikae.html', 'asa.js', 'shogi.js', 'game.js', 'sheets.js', 'lead.js', 'logic.js', 'photo.js'] },
  { slug: 'nagashi-somen', file: 'maru', font: 'zen-maru-gothic', weight: 900, from: ['index.html', 'game.js', 'logic.js'] },
  { slug: 'nagashi-somen', file: 'some', font: 'kaisei-tokumin', weight: 800, more: '0123456789:Lv.分秒今日の問ぴったり目そろいましレベル遊び方ここでやめすか？' },
  { slug: 'oshiire', file: 'rock', font: 'rocknroll-one', weight: 400, from: ['index.html', 'game.js', 'lead.js', 'hi.js', 'hi-play.js'] },
  { slug: 'yuki-no-ashiato', file: 'maru', font: 'zen-maru-gothic', weight: 900, from: ['index.html', 'game.js', 'paint.js'] },
  { slug: 'ichijiya', file: 'anti', font: 'zen-antique', weight: 400, more: 'ぁあぃいぅうぇえぉおかがきぎくぐけげこごさざしじすずせぜそぞただちぢっつづてでとどなにぬねのはばぱひびぴふぶぷへべぺほぼぽまみむめもゃやゅゆょよらりるれろわをんー、。「」（）！・／0123456789一字屋今日客売入目人手回赤品物影遠早上同店短方度次光押言葉組ヒントしょう' },
  { slug: 'hitori-osouji', file: 'kaku', font: 'zen-kaku-gothic-new', weight: 900, from: ['index.html', 'game.js', 'draw.js', 'rooms.js'] },
  { slug: 'takoage', file: 'fude', font: 'yuji-syuku', weight: 400, from: TAKO, only: /[^一-龥]/, more: '0123456789' },
  { slug: 'takoage', file: 'fude-kanji', font: 'yuji-syuku', weight: 400, licence: 'fude', from: TAKO, only: /[一-龥]/ },
  { slug: 'muzai-no-houga', file: 'fude', font: 'zen-antique', weight: 400, more: `${ALL_KANA}ー、。「」？！　＋−0123456789無罪有判決裁始見本何人番順自分目証拠一二三位事件被告障子影最後言出指開聞次終点同周遊方話返数父母兄姉弟妹先生送官書信相手合首顔` },
  { slug: 'muzai-no-houga', file: 'jiken', font: 'zen-antique', weight: 400, licence: 'fude', more: muzai() },
  { slug: 'yofuke-oden', file: 'kiri', font: 'potta-one', weight: 400, more: '0123456789:/¥+！？…、 　円分売上夜更けののれんをしまうちょうちんが消えた店じまいひまなまずまずにぎわったの行列のできる屋台お客さんゼロ人品話聞いたさいこう記録もう一晩常連帳まだ固い頼まれていないすくった帰ってしまった捨てる音ありなしいちばん煮くずれおまかせつ大根たまごちくわこんにゃくはんぺん厚揚げすすめる遊び方とじるつづけるそれで回目ヤマおトキ源ミエ子新田くん角の席屋白井町' },
  { slug: 'ganjitsu-ichimai', file: 'te', font: 'yomogi', weight: 400, more: said('ganjitsu-ichimai', ['logic.js', 'game.js', 'real.js', 'index.html']) },
  { slug: 'ganjitsu-ichimai', file: 'kiri', font: 'stick', weight: 400, more: 'こっち見て！シャッターもう10年2345678へアルバムを遊び方とじるタイマー走ころんだふり向く押すと、目があけいる氷指はなし歩わた9撮りに行く枚残はじめの画面本当の元日' },
  { slug: 'ganjitsu-ichimai', file: 'hizuke', font: 'dotgothic16', part: 'latin', weight: 400, more: "0123456789' /" },
  { slug: 'yoyaku-gomei', file: 'yado', font: 'kaisei-tokumin', weight: 800, more: '0123456789、。「」あいうえおかがきぎくぐけこさしじすずせそただちっつづてでとどなにぬのはぱびふぶへぽまみむめもゃやらりるれわをんアウェオキクゲゴサスチッツトナヒフブベマミメユヨリロン・ー中事人今会何係停先入再出分切前勝化匹口合同呂回場夜室宴寝布帳幹座弱当待思息手掌握数新方旅日明朝本来枚止毛泊消湯火用画番目票符答結聞自葉見言計話車転遊運開雪電面音頭風館駅鼻！（）？昼夕役顔色変ひ／一覧考ぜろょ勘' },
  { slug: 'kidoku-tsukezu', file: 'futo', font: 'm-plus-1', weight: 900, more: '/0123456789:AB、。「」あいうえおかがきくけげこさしじずせただちっつてとどなにのはびふへほまみむもらるわをんイェカグザシスゼタトハバピフプミルレンー三二人会何分司唐営図土変好学室家寿嵐店待悪揚教文方族既日明時曜書村来果業次母焼父知章第結習葉西話読課議買通遊長開階青館高鳥でばめれウオケダチテョ一下事信充初前去同器大居年忘手物甘袋親送酒鍵電（）／？' },
  { slug: 'santa-no-shitami', file: 'tego', font: 'new-tegomin', weight: 400, from: ['index.html', 'game.js', 'logic.js'], only: /./, more: '0123456789Z（）？' },
  { slug: 'ugoitenaimon', file: 'yuhi', font: 'reggae-one', weight: 400, more: said('ugoitenaimon', ['index.html', 'game.js', 'logic.js', 'run.js', 'nigeru.js']) + '.m' },
  { slug: 'kagefumi', file: 'kage', font: 'potta-one', weight: 400, more: said('kagefumi', ['index.html', 'game.js', 'logic.js', 'rewatch.js']) + '.m' },
  { slug: 'fukuwarai', file: 'fuku', font: 'kaisei-decol', weight: 700, more: said('fukuwarai', ['index.html', 'game.js', 'logic.js', 'me.js']) + '.m' },
  { slug: 'monkiri-gata', file: 'mon', font: 'shippori-antique-b1', weight: 400, more: said('monkiri-gata', ['index.html', 'game.js', 'logic.js']) + '%—' },
  { slug: 'imouto-sugoroku', file: 'maru', font: 'hachi-maru-pop', weight: 400, more: said('imouto-sugoroku', ['index.html', 'game.js', 'logic.js', 'words.js', 'draw.js', 'minna.js', 'minna-logic.js']) },
  { slug: 'yuki-okanaide', file: 'dela', font: 'dela-gothic-one', weight: 400, more: said('yuki-okanaide', ['index.html', 'game.js', 'words.js']) + ':+' },
  { slug: 'cake-wa-buji', file: 'kiwi', font: 'kiwi-maru', weight: 500, more: said('cake-wa-buji', ['index.html', 'game.js', 'logic.js', 'words.js', 'open.js']) + '.m%' },
  { slug: 'warete-kara', file: 'opti', font: 'kaisei-opti', weight: 700, more: said('warete-kara', ['index.html', 'game.js', 'logic.js', 'draw.js']) },
  { slug: 'tabeta-no-wa', file: 'tsuki', font: 'tsukimi-rounded', weight: 700, more: said('tabeta-no-wa', ['index.html', 'game.js', 'logic.js', 'words.js']) + ':' },
  // 月見の字には漢字がほとんどないので、「聞く」の「聞」だけ端末の細い字になっていた。漢字は太い丸い字で足す
  { slug: 'tabeta-no-wa', file: 'kanji', font: 'zen-maru-gothic', weight: 900, from: ['index.html', 'game.js', 'logic.js', 'words.js'], only: /[\u3400-\u9fff]/ },
  { slug: 'futon-made', file: 'drop', font: 'mochiy-pop-one', weight: 400, more: said('futon-made', ['index.html', 'game.js', 'words.js', 'draw.js']) },
  { slug: 'mae-neko-yoko-sakana', file: 'kage', font: 'zen-antique', weight: 400, more: said('mae-neko-yoko-sakana', ['index.html', 'game.js', 'match.js', 'pictures.js']) + 'とどいた木壁影何読む？字作「」そろいました絵左右にうつす2人が1つの木になる何人で遊びますかだれがどの影か決めますの人へスマホをまん中にどれをかく？わかった！みんな同じ点との勝ちできた木みんなで回め回のうち結果もう1度押すと、やめます0123456789' },
  { slug: 'kinou-no-jibun', file: 'potta', font: 'potta-one', weight: 400, more: '0123456789 ＋−→〜×✕½？半分あしたきょうのにけカードを枚もらがちうかわりすて年明分に、回負遊び方来る強ぎ自分じぶんこれか勝ち終わったすてるでとおい、だれ手伝てもらんなった押しまくことりつづけたかどの去年七草が明ゆ朝日' },
  { slug: 'kinou-no-jibun', file: 'dela', font: 'dela-gothic-one', weight: 400, more: '0123456789＋−〜×✕½？半分あした＝→' },
  { slug: 'hiza-neko', file: 'omori', font: 'dela-gothic-one', weight: 400, more: said('hiza-neko', ['index.html', 'game.js', 'logic.js', 'stages.js']) + 'Z' },
  { slug: 'zenbu-ka', file: 'boku', font: 'yuji-boku', weight: 400, more: 'いうえかがきくけこさすせぞただちっつてとなにねのはひびぴぽまみむめもらりるれをんー' },
  { slug: 'zenbu-ka', file: 'toku', font: 'kaisei-tokumin', weight: 800, more: ' 0123456789DFP、あいうえおかがきぎくぐけげこさしじすずせそただちっつづてでとどなにぬねのはばひびぴふぶへぼまみむめもゃゅゆょよらりるれろわをんオカスツナピホマミメモレー一上中乗人今何傘先円出切列初刷前勝十印右合図地場夜大守宝寝工左差度待思所手方日来枚橋止残気池町画留目相知空立答絵緑耳聞落葉行見言読負買起足跳追遊部長雪青面音顔駅' + said('zenbu-ka', ['mukai.js']) },
  { slug: 'kono-ashi', file: 'ami', font: 'dotgothic16', weight: 400, more: said('kono-ashi', ['index.html', 'game.js', 'words.js', 'days.js']) },
  { slug: 'oriru-eki', file: 'eki', font: 'm-plus-1', weight: 900, more: said('oriru-eki', ['index.html', 'game.js', 'logic.js', 'words.js', 'train.js', 'people.js', 'saturday.js', 'nap.js', 'gift.js']) },
  { slug: 'ippo-juunen', file: 'kaisei', font: 'kaisei-tokumin', weight: 800, more: said('ippo-juunen', ['index.html', 'game.js', 'words.js']) + '+' },
  { slug: 'mochi-wo-kaesu', file: 'mochi', font: 'mochiy-pop-one', weight: 400, more: said('mochi-wo-kaesu', ['index.html', 'game.js', 'logic.js', 'words.js']) + '+cm：' },
  { slug: 'uri-nokori', file: 'pop', font: 'yusei-magic', weight: 400, more: said('uri-nokori', ['index.html', 'game.js', 'goods.js', 'logic.js', 'draw.js']) + ',+' },
  { slug: 'atodashi', file: 'janken', font: 'rocknroll-one', weight: 400, more: said('atodashi', ['index.html', 'game.js', 'logic.js', 'words.js']) + '.' },
  { slug: 'ore-nara', file: 'suuji', licence: 'ore', font: 'reggae-one', part: 'latin', weight: 400, more: '0123456789' },
  { slug: 'ore-nara-mahjong', file: 'hai', font: 'kaisei-tokumin', weight: 800, more: mahjong() },
  { slug: 'ore-nara', file: 'ore', font: 'reggae-one', weight: 400, more: said('ore-nara', ['index.html', 'game.js', 'stages.js', 'troubles.js']) + '0123456789、。「」・！' },
  { slug: 'ore-kantoku', file: 'suuji', licence: 'rimo', font: 'zen-maru-gothic', part: 'latin', weight: 900, more: '0123456789' },
  { slug: 'ore-kantoku', file: 'rimo', font: 'zen-maru-gothic', weight: 900, more: said('ore-kantoku', ['index.html', 'game.js', 'teams.js', 'tomo.js']) + '0123456789、。「」・！' },
  { slug: 'maigo-kakari', file: 'maigo', font: 'reggae-one', weight: 400, more: said('maigo-kakari', ['index.html', 'game.js', 'logic.js', 'words.js', 'draw.js']) + '.:→／！' },
  { slug: 'shikisha-kame', file: 'bou', font: 'stick', weight: 400, more: said('shikisha-kame', ['index.html', 'game.js', 'songs.js']) + '.：？「」、。' },
  { slug: 'pinto-ga-au-to', file: 'mado', font: 'm-plus-1', weight: 900, from: ['index.html', 'game.js', 'stages.js', 'onaji.js', 'help.js'] },
  { slug: 'norimaki', file: 'suuji', licence: 'nori', font: 'dela-gothic-one', part: 'latin', weight: 400, more: '0123456789%' },
  { slug: 'norimaki', file: 'nori', font: 'dela-gothic-one', weight: 400, more: said('norimaki', ['index.html', 'game.js', 'stages.js', 'logic.js', 'draw.js']) + '%。、（）「」：？' },
  { slug: 'ichihaime', file: 'kiwi', font: 'kiwi-maru', weight: 500, more: said('ichihaime', ['index.html', 'game.js', 'stages.js', 'people.js', 'draw.js']) + '。、（）「」：' },
  { slug: 'yamabiko-denwa', file: 'reggae', font: 'reggae-one', weight: 400, more: said('yamabiko-denwa', ['index.html', 'stages.js']) + ALL_KANA.slice(0, 83) + '「」、。？！…※・＿つぎの言葉別で聞くもう一度はじめから戻自分やる見回文字全部伝わった返事' },
  { slug: 'wazato-maketa', file: 'suuji', licence: 'potta', font: 'potta-one', part: 'latin', weight: 400, more: '0123456789' },
  { slug: 'wazato-maketa', file: 'potta', font: 'potta-one', weight: 400, more: said('wazato-maketa', ['index.html', 'game.js', 'stages.js', 'faces.js']) + '。、（）「」：' },
  { slug: 'ato-go-miri', file: 'lip', font: 'yusei-magic', weight: 400, more: said('ato-go-miri', ['index.html', 'game.js', 'stages.js']) + '.。、（）「」！' },
  { slug: 'mou-nai-mise', file: 'decol', font: 'kaisei-decol', weight: 700, more: shopSigns() },
  { slug: 'mou-nai-mise', file: 'koe', licence: 'decol', font: 'kaisei-decol', weight: 700, more: grannyOnly() },
  { slug: 'mou-nai-mise', file: 'shimai', licence: 'decol', font: 'kaisei-decol', weight: 700, more: sistersOnly() },
  // Three files, because one would be 68KB. Never game-letters-fill.py: it takes out what upright type needs.
  { slug: 'oyayubi', file: 'hon', font: 'zen-antique', weight: 400, more: peeked(0) },
  { slug: 'oyayubi', file: 'hon2', licence: 'hon', font: 'zen-antique', weight: 400, more: peeked(1) },
  { slug: 'oyayubi', file: 'suuji', licence: 'hon', font: 'zen-antique', part: 'latin', weight: 400, more: '0123456789' },
  { slug: 'terebi', file: 'telop', font: 'rocknroll-one', weight: 400, more: said('terebi', ['index.html', 'game.js', 'words.js', 'draw.js', 'logic.js', 'yoru-words.js', 'yoru-draw.js', 'yoru-game.js']) + '0123456789/NEWS。、？！…「」' },
  { slug: 'tsukkomi', file: 'box', font: 'dela-gothic-one', weight: 400, more: said('tsukkomi', ['index.html', 'game.js', 'own.js', 'kotoba.js']) + shouts() + '0123456789。、？！：／「」' },
  { slug: 'kabe-don', file: 'reggae', font: 'reggae-one', weight: 400, more: said('kabe-don', ['index.html', 'game.js', 'logic.js', 'draw.js']) + '0123456789。、？！：／「」' },
  { slug: 'tape-no-hashi', file: 'hashi', font: 'dela-gothic-one', weight: 400, more: said('tape-no-hashi', ['index.html', 'game.js', 'scene.js', 'ie.js']) + '.:+cm' + tapeUsers() },
  { slug: 'aiaigasa', file: 'kasa', font: 'kaisei-opti', weight: 700, more: said('aiaigasa', ['index.html', 'game.js']) + umbrellaTalk() + '0123456789%。、？！…「」' },
  { slug: 'moto-wa', file: 'label', font: 'yusei-magic', weight: 400, more: tapeLabels() },
  { slug: 'uchidokoro', file: 'fude', font: 'yuji-boku', weight: 400, more: (signsWithoutCommas() + streetsOfSigns()).replace(/[一-龥]/g, '') },
  { slug: 'uchidokoro', file: 'fude-kanji', licence: 'fude', font: 'yuji-boku', weight: 400, more: signsWithoutCommas().replace(/[^一-龥]/g, '') },
  { slug: 'uchidokoro', file: 'fude-toori', licence: 'fude', font: 'yuji-boku', weight: 400, more: [...streetsOfSigns(false).replace(/[^一-龥]/g, '')].filter((c) => !signsWithoutCommas().includes(c)).join('') },
  // the kanji only the last two streets need
  { slug: 'uchidokoro', file: 'fude-michi', licence: 'fude', font: 'yuji-boku', weight: 400, more: [...streetsOfSigns(true).replace(/[^一-龥]/g, '')].filter((c) => !signsWithoutCommas().includes(c) && !streetsOfSigns(false).includes(c)).join('') },
  { slug: 'juubyou-damatte', file: 'koe', font: 'shippori-mincho-b1', weight: 800, more: loudOnes() },
  { slug: 'juubyou-damatte', file: 'suuji', licence: 'koe', font: 'shippori-mincho-b1', part: 'latin', weight: 800, more: '0123456789.' },
  // the letters only the side that disturbs needs: fetched when it opens
  { slug: 'juubyou-damatte', file: 'koe-gawa', licence: 'koe', font: 'shippori-mincho-b1', weight: 800, more: [...loudOnes(['gawa-stages.js', 'gawa-play.js', 'jibun-play.js'])].filter((c) => !loudOnes().includes(c)).join('') },
  { slug: 'sanpun-hakarenai', file: 'yoru', font: 'new-tegomin', weight: 400, more: kitchenLoud() },
  { slug: 'tomarenai', file: 'stamp', font: 'dela-gothic-one', weight: 400, more: said('tomarenai', ['index.html', 'game.js', 'levels.js', 'tsukuru.js']) + '0123456789/、。「」月火水木金土日' },
  { slug: 'tamago-mago', file: 'moji', font: 'dela-gothic-one', weight: 400, more: said('tamago-mago', ['index.html', 'game.js']) + '○AI' },
  { slug: 'super-sniper', file: 'moji', font: 'dela-gothic-one', weight: 400, more: said('super-sniper', ['index.html', 'game.js', 'e-super.js', 'e-zoo.js', 'e-ame.js', 'e-pool.js', 'e-sabaku.js', 'e-uchuu.js', 'e-hara.js']) + '○AI' },
  { slug: 'tamago-mago', file: 'kana', licence: 'moji', font: 'zen-kaku-gothic-new', weight: 900, more: said('tamago-mago', ['index.html', 'game.js']) + '○AI義理勝すtz16' + 'ァアィイゥウェエォオカガキギクグケゲコゴサザシジスズセゼソゾタダチヂッツヅテデトドナニヌネノハバパヒビピフブプヘベペホボポマミムメモャヤュユョヨラリルレロヮワヰヱヲンヴ' },
  { slug: 'super-sniper', file: 'kana', licence: 'moji', font: 'zen-kaku-gothic-new', weight: 900, more: said('super-sniper', ['index.html', 'game.js', 'e-super.js', 'e-zoo.js', 'e-ame.js', 'e-pool.js', 'e-sabaku.js', 'e-uchuu.js', 'e-hara.js']) + '○AI義理勝すtz16' + 'ァアィイゥウェエォオカガキギクグケゲコゴサザシジスズセゼソゾタダチヂッツヅテデトドナニヌネノハバパヒビピフブプヘベペホボポマミムメモャヤュユョヨラリルレロヮワヰヱヲンヴ' },
  { slug: 'sawaranaide', file: 'hari', font: 'noto-serif-jp', weight: 900, more: museum() },
  { slug: 'otta-dake', file: 'klee-suuji', licence: 'klee', font: 'klee-one', part: 'latin', weight: 600, more: '0123456789=' },
  { slug: 'hatsuyume', file: 'yume', font: 'kaisei-tokumin', weight: 800, more: onChips() },
  // The letters on the papers: whoever writes one of their own may use any hiragana.
  { slug: 'otta-dake', file: 'klee', font: 'klee-one', weight: 600, more: ALL_KANA.replace(/[ァ-ヴ]/g, '') + 'ー、。！？０１２３４５６７８９＋−×' + onPapers() + '仕事行食好' },
  { slug: 'otta-dake', file: 'kaku', font: 'zen-kaku-gothic-new', weight: 900, more: said('otta-dake', ['index.html', 'game.js', 'sheet.js', 'ura-play.js']) + '今日は休みません。、「」：営業部の田中本日はお休み今年来もよろしくありがとうまける日入' },
  { slug: 'self-timer', file: 'rock', font: 'rocknroll-one', weight: 400, more: said('self-timer', ['index.html', 'game.js', 'stages.js', 'words.js', 'asks.js', 'logic.js', 'draw.js', 'years.js']) + '.／、「」（）' },
  { slug: 'suberu-koto-ni', file: 'yuka', font: 'zen-kaku-gothic-new', weight: 900, more: said('suberu-koto-ni', ['index.html', 'game.js', 'levels.js', 'mise.js', 'draw.js', 'places.js', 'kami-game.js']) + KAMI + '0123456789./、。「」（）！・→＋' },
  { slug: 'genba-no-mori', file: 'rock', font: 'rocknroll-one', weight: 400, more: said('genba-no-mori', ['index.html', 'game.js', 'spots.js', 'sim.js', 'draw.js', 'talk.js', 'talk-play.js']) + '0123456789.／、。「」（）！・m' },
  { slug: 'makura-nage', file: 'kaisei', font: 'kaisei-tokumin', weight: 800, more: said('makura-nage', ['index.html', 'game.js', 'rooms.js', 'draw.js', 'te.js', 'yoru.js', 'tomo.js']) + '0123456789、。「」・←→↑↓' },
  { slug: 'kami-no-kaze', file: 'potta', font: 'potta-one', weight: 400, more: said('kami-no-kaze', ['game.js', 'stages.js', 'logic.js', 'scene.js']) + '遊び方風を吹かせる前にもどす早送りお手本見（）：' },
  { slug: 'sumimasen', file: 'kaku', font: 'zen-kaku-gothic-new', weight: 900, from: ['index.html', 'game.js', 'stages.js', 'make.js'] },
  // the names of the corridors on the ways home and what is said after each (kept apart: the first cut is full)
  { slug: 'sumimasen', file: 'michi', licence: 'kaku', font: 'zen-kaku-gothic-new', weight: 900, more: written('sumimasen', 'aisatsu.js') + written('sumimasen', 'furi.js') },
  { slug: 'shiritori', file: 'crayon', font: 'potta-one', weight: 400, more: ALL_KANA.replace(/[ァ-ヴ]/g, '') + 'ー' + said('shiritori', ['index.html', 'game.js', 'words.js']) + '.／' },
  // The buttons of the first screen (--btn-font in the game's CSS), for games that carry no other cut of their poster's font.
  title('engawa-ohajiki', 'kaisei-tokumin', 800),
  title('ganjitsu-ichimai', 'dela-gothic-one', 400),
  title('gesokuban', 'yuji-syuku', 400),
  title('hikitsugi-memo', 'yusei-magic', 400),
  title('ichiman-nen', 'reggae-one', 400),
  title('jidou-door', 'dela-gothic-one', 400),
  // 「だれの かげ？」, its children's version: any kana may stand on the sign over the door.
  { slug: 'jidou-door', file: 'kana', licence: 'title', font: 'dela-gothic-one', weight: 400, more: `${ALL_KANA}ー、。！？…「」0123456789０１２３` },
  // 「えが あるくよ」, the children's version of らくがきが、歩きだす.
  { slug: 'rakugaki-aruku', file: 'kana', licence: 'title', font: 'hachi-maru-pop', weight: 400, more: `${ALL_KANA}ー、。！？「」` },
  // Its day off (yasumi.html): the signs of the nine shops and the buttons.
  { slug: 'jidou-door', file: 'yasumi', licence: 'title', font: 'dela-gothic-one', weight: 400, more: said('jidou-door', ['yasumi.html', 'yasumi.js', 'yasumi-logic.js']) + '0123456789Z、。' },
  title('jutai-wo-kesu', 'dela-gothic-one', 400),
  title('kaiyaku', 'mochiy-pop-one', 400),
  title('ki-no-tonari', 'kaisei-tokumin', 800),
  title('kidoku-tsukezu', 'm-plus-1', 900),
  title('kinou-no-jibun', 'potta-one', 400),
  title('kotatsu-kara', 'potta-one', 400),
  title('kotei-yukigassen', 'reggae-one', 400),
  title('mofu-no-toriai', 'potta-one', 400),
  title('nagadenwa', 'dela-gothic-one', 400),
  title('oyasumi-danchi', 'dotgothic16', 400),
  title('poi-ichimai', 'yuji-syuku', 400),
  title('rakugaki-aruku', 'hachi-maru-pop', 400),
  title('sekken-suberi', 'yuji-syuku', 400),
  title('sonna-koto', 'dela-gothic-one', 400),
  title('tanuki-ga-tooru', 'dela-gothic-one', 400),
  title('tateyomi', 'shippori-mincho-b1', 800),
  title('tojinaide', 'm-plus-1', 900),
  title('yofuke-oden', 'yuji-syuku', 400),
  title('yomawari', 'yuji-syuku', 400),
  title('yosoku-henkan', 'm-plus-1', 900),
  { slug: 'yosoku-henkan', file: 'otoshi', licence: 'title', font: 'm-plus-1', weight: 900, more: otoshi() },
  title('yoyaku-gomei', 'kaisei-tokumin', 800),
  ...mannaka(),
];
/** The words on the first screen's buttons: those in its HTML, and the ones a script puts there later (a few KB). */
function title(/** @type {string} */ slug, /** @type {string} */ font, /** @type {number} */ weight) {
  const html = readFileSync(join('public/play', slug, 'index.html'), 'utf8');
  const files = readdirSync(join('public/play', slug)).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join('public/play', slug, f), 'utf8'));
  // Every other button of the game wears the same lettering, whatever a script writes on it (AFTER: names put together there).
  const later = [html, ...files].flatMap((t) => [...t.matchAll(/class="(?:[^"]*\s)?btn[\s"][\s\S]*?<\/button>|<button class="btn[^\n]*|textContent = [^\n]*|(?:add|button)\([^\n]*/g)].map((m) => m[0])).join('');
  const words = [...html.matchAll(/class="poster-btn[^>]*><b[^>]*>(.*?)<\/b>/g)].map((m) => m[1].replace(/<[^>]*>/g, '')).join('');
  return { slug, file: 'title', font, weight, more: [...new Set(`0123456789はじめるつづきからもう一度${words}${LATER[slug] ?? ''}${AFTER[slug] ? AFTER[slug] + (later.match(/[\u3001-\u30ff\u4e00-\u9fff々！？]/g) ?? []).join('') : ''}`)].sort().join('') };
}
/** さわらないでください: the signs, the diary, headings and buttons; everything else is in the plain face. */
function museum() {
  const read = (/** @type {string} */ f) => readFileSync(join('public/play/sawaranaide', f), 'utf8');
  const signs = [...(read('logic.js') + read('nights.js')).matchAll(/(?:text: |diary: )('[^']*'|\[[^\]]*\])/g)].map((m) => m[1]).join('') + read('boss.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '') + read('rope.js').split('export const ROPED')[1].replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  const js = read('game.js') + read('rope-play.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '') + read('boss-play.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  const put = [...js.matchAll(/<(h2|b|button|strong)\b.*?<\/\1>|\$\('count'\).*|sign\('.*|const \[head[\s\S]*?;\n|cleared\(i\) .*|.*firstElementChild.textContent = .*|const sec .*|const ask = .*|const kinds = .*|textContent = (?:planning|'1|'元|'帰).*|report\(.*|const name = .*/g)].map((m) => m[0]).join('');
  const page = read('index.html').replace(/<!--.*?-->|aria-label="[^"]*"|<p>.*?<\/p>/g, '');
  return [...new Set(`${signs}${put}${page}`.match(/[\u3001-\u30ff\u4e00-\u9fff々！？…]/g))].sort().join('') + '0123456789.—〜〇○';
}
/** 初夢は、作れます: names, headings and buttons; what people say is set in the plain face. */
function onChips() {
  const read = (/** @type {string} */ f) => readFileSync(join(import.meta.dirname, '../../public/play/hatsuyume', f), 'utf8');
  const names = [...read('logic.js').matchAll(/(?:name: |^  \w+: \[)'([^']*)'/gm), ...read('room.js').matchAll(/name: '([^']*)'/g)].map((m) => m[1]);
  const put = [...(read('game.js') + read('neru.js')).matchAll(/<(h2|h3|b|i|button)\b.*?<\/\1>|\$\('(?:count|next|goNote|mineNote|give|nCount|nTimes|nName)'\).*|<text.*/g)].map((m) => m[0]).concat(read('wake.js').match(/export const (?:DID|OFF).*/g)?.join('') ?? '', 'におい');
  return [...new Set([...names, ...put, read('index.html').replace(/<!--.*?-->/g, '')].join('').match(/[ぁ-んァ-ヶー一-龥々]/g))].sort().join('') + '0123456789/、。！？「」　はじめての夢';
}
/** Only the Japanese letters, marks and figures that these files really say (comments left out). */
/** たてに読むと: 手紙の本文・だれから、だけを明朝で組む */
function letterTexts() {
  const html = readFileSync(join(import.meta.dirname, '../../public/play/tateyomi/index.html'), 'utf8');
  const said = [...html.matchAll(/^\s*(?:who|text): '(.*)',$/gm)].map((m) => m[1]);
  const at = said.findIndex((t) => t.startsWith('部下から'));
  const later = said.splice(at, 14);
  const first = said.join('') + '8通の本音0123456789';
  return [first, [...new Set(later.join(''))].filter((c) => !first.includes(c)).sort().join('')];
}
/** What is written on the papers of 「折っただけです」, without what people say about them. */
function onPapers() {
  const js = ['stages.js', 'toshi.js', 'ura.js'].map((f) => readFileSync(`public/play/otta-dake/${f}`, 'utf8')).join('');
  return [...new Set([...js.matchAll(/(?:lines|ura): \[([\s\S]*?)\]/g)].map((m) => m[1]).join('').match(/[\u3005-\u30ff\u4e00-\u9fff]/g))].sort().join('');
}
function said(/** @type {string} */ slug, /** @type {string[]} */ files) {
  const text = files.map((f) => readFileSync(join('public/play', slug, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|[^:'"])\/\/.*/g, '$1')).join('');
  return [...new Set(`0123456789/ ${(text.match(/[\u3000-\u30ff\u4e00-\u9fff々！？…]/g) ?? []).join('')}`)].sort().join('');
}
/** the kanji and marks in every `name` and `after` of a file */
function written(/** @type {string} */ slug, /** @type {string} */ file) {
  const text = [...readFileSync(join('public/play', slug, file), 'utf8').matchAll(/(?:name|after): '([^']*)'/g)].map((m) => m[1]).join('');
  return [...new Set(text.match(/[々「」。、？！{}\u4e00-\u9fff]/g))].sort().join('');
}
/** 親指で犯人が見えない: kana and marks with the first kanji, then the other kanji. */
function peeked(half) {
  const all = [...new Set(said('oyayubi', ['index.html', 'game.js', 'books.js']) + '。、「」（）『』！？・／〇一二三四五六七八九')].filter((c) => /[\u3001-\u30ff\u4e00-\u9fff！？（）・／]/.test(c)).sort();
  const [kana, kanji] = [all.filter((c) => !/[\u4e00-\u9fff]/.test(c)), all.filter((c) => /[\u4e00-\u9fff]/.test(c))];
  return (half ? kanji.slice(60) : [...kana, ...kanji.slice(0, 60)]).join('');
}
/** もうない店を、右: the signs of the town and the buttons in one file; the letters only the voice on the phone needs in another, fetched when it speaks. */
function shopSigns() {
  return said('mou-nai-mise', ['index.html', 'game.js', 'plots.js']) + 'PIZANGYM♪z';
}
function grannyOnly() {
  const have = shopSigns();
  return [...said('mou-nai-mise', ['streets.js', 'kaeri.js'])].filter((c) => !have.includes(c)).join('');
}
/** the walk with two sisters: only what the two other cuts lack */
function sistersOnly() {
  const have = shopSigns() + grannyOnly();
  return [...`${said('mou-nai-mise', ['shimai.js', 'shimai-plots.js'])}ATM`].filter((c) => !have.includes(c)).join('');
}
/** 落とし物係 (予測変換しか使えない): the faces are made of letters; names, headings and buttons wear them too. */
function otoshi() {
  const read = (/** @type {string} */ f) => readFileSync(`public/play/yosoku-henkan/${f}`, 'utf8');
  const names = [...read('otoshi-logic.js').matchAll(/name: '([^']*)', look: \{ ([^}]*)/g)].map((m) => m[1] + m[2]).join('');
  const put = [...read('otoshi.js').matchAll(/btn\('o-g[^\n]*|el\('h2'[^\n]*|class="x"[^\n]*|\$\{t\('[^\n]*/g)].map((m) => m[0]).join('');
  return [...new Set(`${names}${put}この中にはいないわたしん0123456789`.match(/[\u3001-\u30ff\u4e00-\u9fff々！？0-9]/g))].sort().join('');
}
/** 俺ならこうする 麻雀プロ編: tiles, buttons, headings and what the people at home say; the memos and the commentary are in the ordinary type. */
function mahjong() {
  const text = readFileSync('public/play/ore-nara-mahjong/stages.js', 'utf8');
  const big = [...text.matchAll(/ name: '([^']*)'|grumble: '([^']*)'/g)].map((m) => m[1] ?? m[2]).join('');
  const second = readFileSync('public/play/ore-nara-mahjong/second.js', 'utf8'), names = [...second.matchAll(/ name: '([^']*)'/g)].map((m) => m[1]).join('');
  const how = /^\$\('goHow'\).*$/m;
  const own = ['index.html', 'game.js', 'sums.js', 'tiles.js'].map((f) => readFileSync(`public/play/ore-nara-mahjong/${f}`, 'utf8')).join('\n').replace(how, '').replace(/<p class="(?:lead|luck)">.*?<\/p>/g, '').replace(/^ *say\((?!.*<q>).*\);$/gm, '').replace(/\/\*[\s\S]*?\*\/|(^|[^:'"])\/\/.*/g, '$1');
  return [...new Set(`0123456789/ +−,、。「」・！${big}${names}${(own.match(/[\u3000-\u30ff\u4e00-\u9fff々！？…]/g) ?? []).join('')}`)].sort().join('');
}
/** The kanji of the cases that stand on the paper and in the headings of 「無罪のほうが、はずかしい」, a file of their own. */
function muzai() {
  const text = readFileSync('public/play/muzai-no-houga/cases.js', 'utf8');
  return [...new Set([...text.matchAll(/crime: '([^']*)'|proof: \[([^\]]*)\]/g)].map((m) => m[1] ?? m[2]).join('').match(/[一-龥々]/g))].sort().join('');
}
/** 「まんなかの字」 shows characters as large as the screen: one file a puzzle (about 3KB), only the ones it needs. */
function mannaka() {
  const box = { window: /** @type {any} */ ({}) };
  runInNewContext(readFileSync(join('public/play/mannaka-no-ji', 'puzzles.js'), 'utf8'), box);
  return box.window.PUZZLES.map((/** @type {any} */ p, /** @type {number} */ i) => ({
    slug: 'mannaka-no-ji', file: `ji/${String(i).padStart(2, '0')}`, font: 'shippori-mincho-b1', weight: 800, licence: 'mon', more: [...new Set([p.c, ...p.decoys, p.top[0], p.left[0], p.right[0], p.bottom[0]])].join(''),
  }));
}
const kana = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)).join('');
const PLAIN = `${kana(0x3041, 0x3093)}${kana(0x30a1, 0x30f4)}ー々、。・！？「」（）…：／×−+-/:.%&'0123456789０１２３４５６７８９ `;

/**
 * Every letter the game can show: kana, figures, marks and the kanji of its own words. Comments are not shown.
 * @param {Cut} cut
 */
export function lettersOf({ slug, from = [], more = '', only }) {
  if (!from.length) return more;
  const text = from.map((f) => readFileSync(join('public/play', slug, f), 'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(^|[^:'"])\/\/.*/g, '$1')).join('');
  if (only) return [...new Set(more + (text.match(/[ぁ-んァ-ヶー一-龥々、。・！？「」…]/g) ?? []).filter((ch) => only.test(ch)).join(''))].sort().join('');
  return [...new Set(PLAIN + more + (text.match(/[A-Za-z0-9一-龥々！-～×→＋]/g) ?? []).join(''))].sort().join('');
}

/** 3分が、はかれない: headings, buttons and the names of dishes; what people say is in the ordinary type. */
function kitchenLoud() {
  const dir = 'public/play/sanpun-hakarenai';
  const names = readFileSync(`${dir}/levels.js`, 'utf8').replace(/\/\*[\s\S]*?\*\/|(?:say|ok): (?:'.*?'|d\.hot.*$)|^export const FROM[\s\S]*?^};/gm, '');
  const heads = readFileSync(`${dir}/game.js`, 'utf8').match(/<h2[\s\S]*?<\/h2>|fail\(.*|say\(.*'(?:, true)?\)|textContent = .*/g).join('') + readFileSync(`${dir}/folk.js`, 'utf8').match(/<h2[\s\S]*?<\/h2>|class="main"[\s\S]*?<\/button>|pot\('.*?'/g).join('');
  return [...new Set(`家の人ではかる3分がはかれない台所へ行くもう1品つづき待つ通りから次砂時計箱残念何分か分かった次の人これのたのみ早い遅いさめちゃう年が明けのびたちがう0123456789、。！？・「」${((names + heads).match(/[\u3041-\u30ff\u4e00-\u9fff々！？]/g) ?? []).join('')}`)].sort().join('');
}
/** 10秒だけ、だまってて: what is said aloud, the answers to a press, headings and buttons; reasons and names are in the ordinary type. */
function loudOnes(files = ['game.js', 'logic.js']) {
  const dir = 'public/play/juubyou-damatte';
  const people = readFileSync(`${dir}/people.js`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$|^ +(?:name|intro|truth): .*$/gm, '');
  const rest = files.map((f) => readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).join('');
  return [...new Set(`じゃまをつくる数えさせる数えはじめるふつうに遊ぶ受けて立つ0123456789×、。！？…ー「」（）${((people + rest).match(/[\u3041-\u30ff\u4e00-\u9fff々！？…]/g) ?? []).join('')}`)].sort().join('');
}
/** 打ちどころが悪い: only what is written with the brush (the sheets, the readings, the words in the pictures, the buttons). */
function signsWithoutCommas() {
  const dir = 'public/play/uchidokoro';
  const signs = [...readFileSync(`${dir}/signs.js`, 'utf8').matchAll(/(?:kana|read): '([^']+)'/g)].map((m) => m[1]).join('');
  const drawn = readFileSync(`${dir}/draw.js`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').match(/[ぁ-んァ-ヶー一-龥？！…×]/g)?.join('') ?? '';
  return `${signs}${drawn}点を打つ貼り紙をえらぶ遊び方「、」を1つ打つだけ。場所がちがうと、カバが来る。は、これで足りましたそのつもり打ちどころが悪い0123456789/！？…×「」、。`;
}
/** 打ちどころが悪い: the words of its streets. Their kanji are a file of their own, fetched when the first street opens. */
function streetsOfSigns(late) {
  const dir = 'public/play/uchidokoro';
  const whole = readFileSync(`${dir}/toori.js`, 'utf8');
  const cut = whole.indexOf("id: 'mukae'"); // late: true = the streets from there on, false = those before, nothing = all
  const toori = late === undefined ? whole : late ? whole.slice(cut) : whole.slice(0, cut);
  const streets = [...toori.matchAll(/(?:kana|read|name): '([^']+)'/g), ...[...toori.matchAll(/ends: \{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/: '([^']+)'/g)])].map((m) => m[1]).join('');
  const walked = readFileSync(`${dir}/tooridraw.js`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').match(/[ぁ-んァ-ヶー一-龥？！…]/g)?.join('') ?? '';
  return `${streets}${walked}たのみどおり新しい結末貼り紙と通り`;
}
/** テープのはしが、見つからない: who used the tape before, and what one is called at the end. */
function tapeUsers() {
  const js = readFileSync('public/play/tape-no-hashi/rolls.js', 'utf8');
  return [...js.matchAll(/before: '([^']*)'|^export const TIMES.*$|^export const titleOf.*$/gm)].map((m) => m[1] ?? m[0]).join('').replace(/[^\u3001-\u9fff]/g, '');
}
/** 左の肩だけ、ぬれている: who they are and what they say aloud; what stands on the card at the end is in the ordinary type. */
function umbrellaTalk() {
  return readFileSync('public/play/aiaigasa/kaeri.js', 'utf8').replace(/\/\*[^]*?\*\/|\/\/.*/g, '').replace(/[^\u3001-\u9fff！？…]/g, '') + readFileSync('public/play/aiaigasa/walks.js', 'utf8').split('\n').filter((l) => /^    (id|talk|caught|sorry|afterCar|asked|found):/.test(l)).join('').replace(/[^\u3001-\u9fff！？…]/g, '');
}
/** もとはといえば: names of rooms and things, who blames whom, what it came from, buttons and headings; clues are in the ordinary type. */
function tapeLabels() {
  const dir = 'public/play/moto-wa';
  const said = readFileSync(`${dir}/rooms.js`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/(?:name|who|blame|moto): '[^']*'|names: \{[^}]*\}/g).join('');
  const hands = readFileSync(`${dir}/hands.js`, 'utf8').match(/(?:do|end|say): '[^']*'/g).join('');
  const rest = ['game.js', 'index.html'].map((f) => readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).join('');
  return [...new Set(`0123456789./…、。！？「」・もとはといえば${((said + hands + rest).match(/[\u3041-\u30ff\u4e00-\u9fff々！？]/g) ?? []).join('')}`)].sort().join('');
}
