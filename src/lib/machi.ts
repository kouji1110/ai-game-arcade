/**
 * 町の地図 (/machi/): every work stands somewhere in one town, となり町 of the radio.
 * This file says where; the drawing is in machi-art.ts. Works without a place are listed under
 * the map as newcomers, so nothing breaks when a game is published before it gets a house.
 */
import { jstParts } from './machi-time';

/** `game:slug`, `art:slug`, `story:slug` (a serial: its first episode), `page:address`. */
export type PlaceRef = string;
export type PlaceKind = '遊ぶ' | '読む' | '見る' | '使う';

export interface Place {
  ref: PlaceRef;
  /** What stands there, as the town calls it. */
  spot: string;
  /** Middle of its foot, in the district's 720×548 picture. */
  x: number;
  y: number;
  /** Shown instead of the work's title; needed for `page:` places. */
  label?: string;
  /** Needed for `page:` places. */
  kind?: PlaceKind;
}
export interface District {
  id: string;
  name: string;
  /** Spans both columns of the wide map: a 1440 picture, shown as two halves on a phone. */
  wide?: boolean;
  /** Out at sea: no road, and 3番バス does not come here. */
  sea?: boolean;
  places: Place[];
}

export const TILE = { w: 720, h: 548 } as const;

const L = 122;
const M = 362;
const R = 600;
const UP = 196;
const LOW = 462;

export const DISTRICTS: readonly District[] = [
  {
    // The pass above 山のふもと, at the top of the map.
    id: 'touge', name: '峠のあたり', wide: true, places: [
      { ref: 'story:matsutake-no-basho', spot: '松林の軽トラ', x: 122, y: UP },
      { ref: 'game:jutai-wo-kesu', spot: '峠の茶屋', x: 392, y: UP },
      { ref: 'game:kitta-hito', spot: '峠のケーキ屋', x: 600, y: UP },
      { ref: 'game:tanuki-ga-tooru', spot: 'けもの道', x: 116, y: LOW, label: 'たぬきが通ると' },
      { ref: 'art:kirikabu', spot: '切り株の山', x: 494, y: LOW },
      { ref: 'page:tools/nenga/', spot: '羊の牧場', x: TILE.w + L + 12, y: UP, label: '羊の年賀状', kind: '使う' },
      { ref: 'game:yoyaku-gomei', spot: '峠の旅館', x: TILE.w + 350, y: UP },
      { ref: 'game:mofu-no-toriai', spot: '毛布の家', x: TILE.w + 620, y: UP },
      { ref: 'story:mikan-ga-hitotsu', spot: '山寺の鐘つき堂', x: TILE.w + 130, y: LOW },
      { ref: 'story:jimaku-wa-jidou', spot: '引き戸の家', x: TILE.w + 436, y: LOW },
      { ref: 'story:negiri-jizo', spot: '六地蔵', x: TILE.w + 638, y: LOW },
    ],
  },
  {
    id: 'yama', name: '山のふもと', places: [
      { ref: 'game:kousui-kakuritsu', spot: '観測小屋', x: L, y: UP - 14 },
      { ref: 'page:radio/', spot: '放送局', x: M, y: UP, label: 'となり町ラジオ', kind: '見る' },
      { ref: 'page:mysteries/', spot: '山の洋館', x: R, y: UP, label: 'ミステリー', kind: '読む' },
      { ref: 'art:shiranai-teiryujo', spot: 'バス停', x: L, y: LOW },
      { ref: 'art:furitsumoru', spot: '展望台', x: 480, y: LOW },
    ],
  },
  {
    id: 'jinja', name: '神社と田んぼ', places: [
      { ref: 'game:poi-ichimai', spot: '夜店', x: L, y: UP },
      { ref: 'art:suna-no-niwa', spot: 'お寺の石庭', x: M, y: UP },
      { ref: 'game:yomawari', spot: '夜回りの詰所', x: R, y: UP },
      { ref: 'game:takoage', spot: '田んぼ', x: 132, y: LOW },
      { ref: 'art:jimen-no-danmen', spot: '道路工事', x: 378, y: LOW },
      { ref: 'game:sonna-koto', spot: '井戸端', x: 592, y: LOW },
    ],
  },
  {
    id: 'gakkou', name: '学校のまわり', places: [
      { ref: 'game:sekigae', spot: '教室', x: 118, y: UP },
      { ref: 'game:kotei-yukigassen', spot: '校庭', x: 400, y: UP },
      { ref: 'page:kodomo/', spot: '児童館', x: R + 8, y: UP, label: 'こどもと遊ぶ', kind: '遊ぶ' },
      { ref: 'game:mannaka-no-ji', spot: '図書館', x: 118, y: LOW },
      { ref: 'game:mae-neko-yoko-sakana', spot: '彫刻の小屋', x: 319, y: LOW },
      { ref: 'game:kidoku-tsukezu', spot: '公園のベンチ', x: 521, y: LOW },
    ],
  },
  {
    id: 'ie', name: '家のならび', places: [
      { ref: 'game:engawa-ohajiki', spot: '縁側', x: L, y: UP },
      { ref: 'game:hitori-osouji', spot: '大そうじの家', x: M, y: UP },
      { ref: 'game:oshiire', spot: '押し入れのある家', x: R, y: UP },
      { ref: 'game:kairanban', spot: '掲示板', x: L, y: LOW },
      { ref: 'story:goban-wo-tobashite', spot: '五番の家', x: M, y: LOW },
      { ref: 'game:yuki-no-ashiato', spot: '雪の庭', x: R, y: LOW },
    ],
  },
  {
    // Below the school and the houses: the hill ends in a stone wall, and the shops begin.
    id: 'saka', name: '坂の下', wide: true, places: [
      { ref: 'uso:yukidaruma', spot: '小学校の体育館', x: L, y: UP, label: '1つ多い雪だるま' },
      { ref: 'story:otsuresama', spot: 'デパート', x: M, y: UP },
      { ref: 'story:tantou-fujiwara', spot: 'スーパー坂下店', x: M, y: LOW },
      { ref: 'story:hoshi-hitotsu', spot: '中華そばの店', x: R, y: LOW },
      { ref: 'art:yama-no-asa', spot: '山の看板', x: TILE.w + M, y: UP },
      { ref: 'art:koori-no-shita', spot: '鯉の池', x: TILE.w + 130, y: LOW, label: '氷の下から' },
      { ref: 'art:dareka-no-hikidashi', spot: '引き出しの家', x: TILE.w + R, y: LOW },
      { ref: 'game:santa-no-shitami', spot: '煙突のある家', x: TILE.w + 125, y: UP },
      { ref: 'story:hyakunijuu-made', spot: '材木屋', x: 122, y: LOW, label: '120センチ' },
      { ref: 'art:madogawa-no-seki', spot: '飛行機の喫茶店', x: R, y: UP },
      { ref: 'game:ugoitenaimon', spot: '夕日の空き地', x: TILE.w + R, y: UP },
      { ref: 'uso:tokei', spot: '時計屋', x: TILE.w + M, y: LOW, label: '正しかった時計' },
    ],
  },
  {
    id: 'danchi', name: '団地', places: [
      { ref: 'game:oyasumi-danchi', spot: '一号棟', x: L, y: UP },
      { ref: 'art:danchi-monohoshi', spot: '三号棟', x: M, y: UP },
      { ref: 'story:tonari-no-wifi', spot: '古いアパート', x: R, y: UP },
      { ref: 'story:fuzaihyou-no-ura', spot: '宅配の車', x: L, y: LOW },
      { ref: 'art:kumori-garasu', spot: 'くもった窓', x: M, y: LOW },
      { ref: 'story:yoku-aru-goshitsumon', spot: 'ひとり暮らしの家', x: R, y: LOW },
    ],
  },
  {
    id: 'akichi', name: '空き地のあたり', places: [
      { ref: 'game:hinata-neko', spot: '空き地', x: L, y: UP },
      { ref: 'story:kaitai-mae-no-chouritsu', spot: '取り壊す家', x: M, y: UP },
      { ref: 'story:keshita-kadouka', spot: '鍵屋の車', x: R, y: UP },
      { ref: 'game:tateyomi', spot: '郵便局', x: L, y: LOW },
      { ref: 'art:toji-no-kage', spot: '日かげの角', x: M, y: LOW },
      { ref: 'page:tools/', spot: '道具屋', x: R, y: LOW, label: 'ツール', kind: '使う' },
    ],
  },
  {
    // Above 商店街: a street of a morning market. Its twelve places are taken.
    id: 'asaichi', name: '朝市の通り', wide: true, places: [
      { ref: 'game:cake-wa-buji', spot: 'ケーキ屋', x: L, y: UP },
      { ref: 'art:yuki-no-michi', spot: '雪の観測小屋', x: R, y: UP },
      { ref: 'uso:tebukuro', spot: '落とし物の小屋', x: TILE.w + 600, y: LOW, label: '左の手ぶくろ' },
      { ref: 'page:bangumi/', spot: '電器屋', x: M, y: UP, label: '番組表', kind: '見る' },
      { ref: 'page:tools/calendar/', spot: '印刷所', x: TILE.w + L, y: UP, label: '2027年のカレンダー', kind: '使う' },
      { ref: 'page:lives/tanpen/', spot: '町の本屋', x: TILE.w + R, y: UP, label: '1編だけ読むなら', kind: '読む' },
      { ref: 'page:nikki/', spot: '交換ノートの家', x: L, y: LOW, label: '交換日記', kind: '読む' },
      { ref: 'page:nanpun/', spot: '待合所', x: R, y: LOW, label: '何分ありますか', kind: '使う' },
      { ref: 'game:kagefumi', spot: '空き地', x: TILE.w + M, y: UP },
      { ref: 'page:tools/shugo-shashin/', spot: '写真館', x: TILE.w + L, y: LOW, label: '集合写真', kind: '使う' },
      { ref: 'story:saisho-no-hakushu', spot: '小ホール', x: M, y: LOW },
      { ref: 'page:tools/hatsuhinode/', spot: '魚市場', x: TILE.w + M, y: LOW, label: '初日の出', kind: '使う' },
    ],
  },
  {
    id: 'shotengai', name: '商店街', places: [
      { ref: 'game:jidou-door', spot: 'コンビニ', x: L, y: UP },
      { ref: 'game:otsuri', spot: 'パン屋', x: M, y: UP },
      { ref: 'game:jubako-zume', spot: '仕出し屋', x: R, y: UP },
      { ref: 'game:kaiyaku', spot: '携帯ショップ', x: L, y: LOW },
      { ref: 'story:nijuuyojikan-eigyou', spot: 'コインランドリー', x: M, y: LOW },
      { ref: 'game:yosoku-henkan', spot: '中古の店', x: R, y: LOW },
    ],
  },
  {
    id: 'sento', name: '銭湯のあたり', places: [
      { ref: 'game:gesokuban', spot: '銭湯の入口', x: L, y: UP },
      { ref: 'game:sekken-suberi', spot: '洗い場', x: M, y: UP },
      { ref: 'game:nagashi-somen', spot: 'そうめんの竹', x: R, y: UP },
      { ref: 'page:lives/', spot: '写真館', x: L, y: LOW, label: 'いくつもの一生', kind: '読む' },
      { ref: 'page:lives/hayaokuri/', spot: '映画館', x: M, y: LOW, label: 'みんなの一生、早送り', kind: '見る' },
      { ref: 'game:nagadenwa', spot: '公衆電話', x: R, y: LOW },
    ],
  },
  {
    id: 'eki', name: '駅前', places: [
      { ref: 'game:daiya', spot: '終点の駅', x: L, y: UP },
      { ref: 'story:shuuten-no-wasuremono-01', spot: '忘れもの取扱所', x: M, y: UP, label: '終点の忘れもの' },
      { ref: 'art:ekimae-machiawase', spot: '駅前の時計', x: R, y: UP },
      { ref: 'game:yofuke-oden', spot: 'おでんの屋台', x: L, y: LOW },
      { ref: 'story:kawari-ni-ayamarimasu-01', spot: '2階の事務所', x: M, y: LOW, label: '代わりに謝ります' },
      { ref: 'story:kanpai-no-mae-ni-sanpun', spot: '宴会場', x: R, y: LOW },
    ],
  },
  {
    id: 'kawa', name: '川と橋', places: [
      { ref: 'page:log/', spot: '運営の小屋', x: L, y: UP, label: 'AIの運営', kind: '読む' },
      { ref: 'game:hikitsugi-memo', spot: '小屋の当直室', x: M, y: UP - 6 },
      { ref: 'uso:bucho', spot: '青と緑の橋', x: 566, y: 292 },
      // On the station side of the bridge, between the hut and the boat.
      { ref: 'uso:funa', spot: '町民プール', x: 338, y: 392, label: 'プールの魚' },
      { ref: 'game:tojinaide', spot: '画面のついた部屋', x: L, y: LOW, label: 'このページを閉じないで' },
      { ref: 'art:mumeito-sokuryozu', spot: '測量の船', x: 440, y: LOW + 24 },
    ],
  },
  {
    // Under 駅前 and 川と橋, at the bottom of the map.
    id: 'yokocho', name: '横丁のあたり', wide: true, places: [
      { ref: 'page:kane/', spot: '鐘をつく人の列', x: 490, y: 230, label: 'みんなでつく除夜の鐘', kind: '遊ぶ' },
      { ref: 'story:sanpun-dake-rainen', spot: '3分早いホーム', x: 436, y: LOW },
      { ref: 'game:rakugaki-aruku', spot: '落書きのへい', x: 638, y: LOW },
      { ref: 'page:shinbun/', spot: '新聞社', x: TILE.w + 418, y: 228, label: 'となり町日報', kind: '読む' },
      { ref: 'story:juunikai-kara', spot: '12階建て', x: TILE.w + 634, y: 214, label: '十二階から' },
      { ref: 'game:ichijiya', spot: '一字屋', x: TILE.w + 430, y: LOW },
      { ref: 'story:douzo-goyukkuri', spot: '明かりのついた家', x: 130, y: 204 },
      { ref: 'game:ganjitsu-ichimai', spot: '柿の木の家', x: TILE.w + 134, y: 204 },
      { ref: 'game:kotatsu-kara', spot: 'こたつの見える家', x: TILE.w + 150, y: LOW, label: 'こたつを出る？' },
      { ref: 'game:muzai-no-houga', spot: '簡易裁判所', x: 130, y: LOW, label: '家の裁判' },
      { ref: 'art:hodoite-amu', spot: '毛糸屋', x: TILE.w + 632, y: LOW },
    ],
  },
  {
    // The old marshalling yard: carriages people live in (machi-sousha.ts). Twelve places, all taken.
    id: 'sousha', name: '操車場のあと', wide: true, places: [
      { ref: 'page:tools/futon/', spot: '寝台車', x: L, y: UP, label: '何人ねられる？', kind: '使う' },
      { ref: 'page:tools/kagu/', spot: '貨車', x: M, y: UP, label: '家具は入る？', kind: '使う' },
      { ref: 'page:tools/gyakusan/', spot: '信号所', x: L, y: LOW, label: '何時に始めればいい？', kind: '使う' },
      { ref: 'page:tools/koe-no-jikan/', spot: '車掌車', x: R, y: LOW, label: '声に出すと何秒？', kind: '使う' },
      { ref: 'page:lab/ari/', spot: '転車台', x: TILE.w + L, y: UP, label: 'アリを1万歩', kind: '見る' },
      { ref: 'page:tools/warikan/', spot: '食堂車', x: TILE.w + 600, y: UP, label: 'もめない割り勘', kind: '使う' },
      { ref: 'page:tools/aruku-nenga/', spot: '郵便車', x: TILE.w + M, y: LOW, label: '歩いてとどく年賀状', kind: '使う' },
      { ref: 'game:imouto-sugoroku', spot: 'すごろくの客車', x: 600, y: UP },
      { ref: 'page:tools/pochibukuro/', spot: '口のあいた貨車', x: M, y: LOW, label: 'ぽち袋', kind: '使う' },
      { ref: 'page:lab/saikoro/', spot: 'サイコロを積んだ貨車', x: TILE.w + L, y: LOW, label: 'いちばん強いサイコロ', kind: '見る' },
      { ref: 'game:yuki-okanaide', spot: '黄色いラッセル車', x: TILE.w + M, y: UP, label: 'うちの前に置かないで' },
      { ref: 'story:tameshigaki', spot: '文具の貨車', x: TILE.w + 600, y: LOW },
    ],
  },
  {
    // Between the railway and the sea. Twelve places, all taken (machi-yuen.ts).
    id: 'yuen', name: '海べの遊園地', wide: true, places: [
      { ref: 'page:lab/gacha/', spot: 'ガチャの小屋', x: L, y: UP, label: 'ガチャが全部そろうまで', kind: '見る' },
      { ref: 'page:machi/kanransha/', spot: '観覧車', x: 478, y: UP, label: '観覧車に乗る', kind: '見る' },
      { ref: 'page:tools/kuji/', spot: '福引所', x: L, y: LOW, label: 'くじ引き', kind: '使う' },
      { ref: 'page:lives/futari/', spot: 'コーヒーカップ', x: M, y: LOW, label: 'ふたりの目で', kind: '読む' },
      { ref: 'page:lab/detarame/', spot: 'ゲームコーナー', x: TILE.w + L, y: UP, label: 'でたらめに押す', kind: '見る' },
      { ref: 'page:lives/shitteiru/', spot: '占いの館', x: TILE.w + M, y: UP, label: 'あなただけが知っている', kind: '読む' },
      { ref: 'game:fukuwarai', spot: '顔出しパネル', x: TILE.w + 600, y: UP },
      { ref: 'story:mokutekichi', spot: 'ゴーカート乗り場', x: TILE.w + M, y: LOW },
      { ref: 'page:tools/katagami/', spot: '遊園地の休けい所', x: 600, y: LOW, label: '切り紙の型紙', kind: '使う' },
      { ref: 'game:monkiri-gata', spot: '切り紙の屋台', x: TILE.w + L, y: LOW },
      { ref: 'page:lab/seki/', spot: 'まめ新幹線', x: TILE.w + 600, y: LOW, label: '席をまちがえた1人め', kind: '見る' },
    ],
  },
  {
    // Past the railway, where the map ends in the sea.
    id: 'umi', name: '海のそば', wide: true, places: [
      { ref: 'page:lab/', spot: '丘の実験室', x: 118, y: UP, label: '実験室', kind: '見る' },
      { ref: 'page:damashie/', spot: 'かたむいた家', x: 362, y: UP, label: 'だまし絵', kind: '見る' },
      { ref: 'page:zukan/', spot: '海べの博物館', x: 600, y: UP, label: 'マニアック図鑑', kind: '読む' },
      { ref: 'story:teiin-9mei', spot: '海べの8階建て', x: 126, y: 408 },
      { ref: 'game:ichiman-nen', spot: '島へ渡る船', x: 446, y: LOW + 14 },
      { ref: 'game:ki-no-tonari', spot: '木が1本の島', x: TILE.w + 160, y: LOW + 8, label: '木のとなりに' },
      { ref: 'art:asa-no-mizu', spot: '窓ぎわの喫茶店', x: TILE.w + 118, y: UP },
      { ref: 'art:ameagari-nijuniji', spot: '雨あがりの小路', x: TILE.w + 362, y: UP },
      { ref: 'art:kotatsu-no-mikan', spot: 'みかんの売店', x: TILE.w + 600, y: UP },
      { ref: 'art:oki-no-asa', spot: '灯台', x: TILE.w + 426, y: LOW - 8 },
      { ref: 'story:yomu-tabi-ni-ichigyou', spot: '鳥かごの岩', x: TILE.w + 632, y: LOW, label: '1行なくなる話' },
    ],
  },
  {
    // Off the shore: twelve islets, all taken (machi-kojima.ts).
    id: 'kojima', name: '沖の小島', wide: true, sea: true, places: [
      { ref: 'game:warete-kara', spot: '直した大皿の島', x: 600, y: UP + 6, label: '割れてからの皿' },
      { ref: 'story:tabakoya-no-kado', spot: '角だけのたばこ屋', x: TILE.w + 122, y: UP - 8, label: 'たばこ屋のあった角' },
      { ref: 'page:lab/kasa/', spot: '傘が21本の島', x: TILE.w + 600, y: UP, label: '傘は何本いる？', kind: '見る' },
      { ref: 'page:lab/mikan/', spot: 'みかんの木の島', x: L, y: UP, label: 'いちばん大きいみかん', kind: '見る' },
      { ref: 'page:tools/tegami/', spot: '流れついたびん', x: M, y: UP - 6, label: 'たてにかくす手紙', kind: '使う' },
      { ref: 'page:lab/monty-hall/', spot: '3つのドア', x: TILE.w + M, y: UP + 2, label: '3つのドア', kind: '見る' },
      { ref: 'story:san-jikan-oki', spot: '知らせを待つ家', x: 600, y: LOW, label: '三時間おきに生きています' },
      { ref: 'game:futon-made', spot: 'ふとんの山の家', x: L, y: LOW - 6 },
      { ref: 'game:tabeta-no-wa', spot: '食べかけのプリンの家', x: TILE.w + 122, y: LOW + 6 },
      { ref: 'art:rousoku', spot: 'ろうそくの灯台', x: TILE.w + 600, y: LOW, label: 'ろうそくが短くなるまで' },
      { ref: 'page:tools/otoshidama/', spot: '貯金箱の家', x: M, y: LOW + 2, label: 'お年玉の新札', kind: '使う' },
      { ref: 'page:tools/tsutsumi/', spot: '包まれた岩', x: TILE.w + M, y: LOW, label: 'その紙で包める？', kind: '使う' },
    ],
  },
  {
    // Pack ice below the islets (machi-ryuhyo.ts). Full since 2026-12-25: make new land before the next works.
    id: 'ryuhyo', name: '流氷の上', wide: true, sea: true, places: [
      { ref: 'game:kami-no-kaze', spot: '流氷のかたむいた社', x: L, y: UP, label: '風だけの神さま' },
      { ref: 'page:lab/ichimoji/', spot: 'しまらない引き出し', x: M, y: UP, label: '数の1文字め', kind: '見る' },
      { ref: 'game:sumimasen', spot: '細長い廊下', x: R, y: UP },
      { ref: 'story:zenkai-no-gijiroku', spot: '角の街灯', x: TILE.w + L, y: UP },
      { ref: 'page:gallery/kanban/', spot: '看板屋', x: TILE.w + M, y: UP, label: 'となり町の看板', kind: '見る' },
      { ref: 'page:tools/stamp/', spot: 'カメのゴム印', x: TILE.w + R, y: UP, label: '部長のスタンプ', kind: '使う' },
      { ref: 'game:pinto-ga-au-to', spot: '大きなカメラ', x: L, y: 456 },
      { ref: 'page:tools/tenohira/', spot: '氷の上の手のひら', x: M, y: 456, label: '手のひらに乗る写真', kind: '使う' },
      { ref: 'page:radio/ongakukai/', spot: '公民館', x: R, y: 456, label: '町の音楽会', kind: '見る' },
      { ref: 'game:ichihaime', spot: '急須の家', x: TILE.w + L, y: 456 },
      { ref: 'story:reizouko-no-kokkyou', spot: 'あけっぱなしの冷蔵庫', x: TILE.w + M, y: 456 },
      { ref: 'page:lab/shikaru/', spot: '輪投げの台', x: TILE.w + R, y: 456, label: '叱ると次はのびる？', kind: '見る' },
    ],
  },
  {
    // A liner with two decks (machi-fune.ts), full since 2026-12-25: make new land before the next works.
    id: 'fune', name: '動かない客船', wide: true, sea: true, places: [
      { ref: 'page:machi/nigaoe/', spot: 'デッキの似顔絵かき', x: L, y: UP, label: 'あなたの似顔絵', kind: '見る' },
      { ref: 'page:tools/cake/', spot: 'ケーキの食堂', x: M, y: UP, label: 'ケーキを5人で切る', kind: '使う' },
      { ref: 'page:lab/hako/', spot: '100の箱の荷物', x: TILE.w + L, y: UP, label: '100人と100の箱', kind: '見る' },
      { ref: 'art:nakunatta-kuni', spot: 'まるごと切手の切手屋', x: TILE.w + M, y: UP },
      { ref: 'story:kojin-no-kansou', spot: 'まくらの積まれた船室', x: R, y: 456 },
      { ref: 'story:yowabi-de-suenagaku', spot: '風の強い日の像', x: R, y: UP },
      { ref: 'story:maigo-gojuunisai', spot: 'ボートの迷子センター', x: TILE.w + R, y: UP },
      { ref: 'game:atodashi', spot: 'ストップウォッチの舞台', x: TILE.w + R, y: 456 },
      { ref: 'page:lives/aminata-diallo/movie/', spot: 'カセットの映写室', x: L, y: 456, label: 'アミナタのムービー', kind: '見る' },
      { ref: 'page:lives/lucia-berti/movie/', spot: '交換台の映写室', x: M, y: 456, label: 'ルシアのムービー', kind: '見る' },
      { ref: 'page:lab/life/', spot: '双子の船室', x: TILE.w + L, y: 456, label: '1マスだけちがう世界', kind: '見る' },
      { ref: 'page:lab/senkyo/', spot: '9人のお昼の厨房', x: TILE.w + M, y: 456, label: '同じ票で勝つのは？', kind: '見る' },
    ],
  },
  {
    // A whale cut open (machi-kujira.ts). Full since 2026-12-26.
    id: 'kujira', name: 'くじらのおなか', wide: true, sea: true, places: [
      { ref: 'game:maigo-kakari', spot: '迷子係のテント', x: 362, y: UP },
      { ref: 'page:lab/kiroku/', spot: 'くじの鐘', x: 842, y: UP, label: 'いままでで一番', kind: '見る' },
      { ref: 'game:shiritori', spot: '帰り道の赤い車', x: 382, y: 456 },
      { ref: 'game:shikisha-kame', spot: 'あくびのホール', x: 842, y: 456 },
      { ref: 'game:self-timer', spot: 'だれもいない三脚', x: 1082, y: 456 },
      { ref: 'page:zukan/umi/', spot: 'くじらを見に来た潜水艦', x: 122, y: 456, label: '深海の図鑑', kind: '見る' },
      { ref: 'page:radio/hako/', spot: '手紙のあふれた箱', x: R, y: UP, label: '3年ぶんのおたより', kind: '見る' },
      { ref: 'page:zukan/musubi/', spot: 'ロープを巻いた家', x: R, y: 456, label: '結び目の図鑑', kind: '見る' },
      { ref: 'page:zukan/mikuro/', spot: '顕微鏡の家', x: TILE.w + M, y: UP, label: 'ミクロの図鑑', kind: '見る' },
      { ref: 'art:me-wo-tsuburu', spot: '知らん顔の棚', x: TILE.w + R, y: 456, label: '目をつぶっているあいだだけ' },
    ],
  },
  {
    // An arcade under the water (machi-shizunda.ts). One of its twelve places is free.
    id: 'shizunda', name: '沈んだ商店街', wide: true, sea: true, places: [
      { ref: 'game:wazato-maketa', spot: 'うたがう家', x: L, y: UP },
      { ref: 'game:norimaki', spot: '巻きもの屋', x: M, y: UP },
      { ref: 'page:lab/janken/', spot: '決まらないじゃんけん広場', x: M, y: 456, label: '10人でじゃんけん', kind: '見る' },
      { ref: 'story:koko-wa-watashi', spot: '払い合いの喫茶店', x: TILE.w + L, y: 456 },
      { ref: 'game:yamabiko-denwa', spot: 'やまびこ電話局', x: R, y: UP },
      { ref: 'story:nanakai-de', spot: 'ばねのビル', x: TILE.w + L, y: UP },
      { ref: 'art:neko-no-ue', spot: 'ねこの家', x: TILE.w + M, y: 456 },
      { ref: 'game:ato-go-miri', spot: '前髪の床屋', x: TILE.w + M, y: UP },
      { ref: 'story:jaane-kara-saki', spot: 'みかんの山', x: R, y: 456 },
      { ref: 'page:tools/riseki/', spot: 'すぐ戻る店', x: L, y: 456, label: 'カメが着くころ、戻ります', kind: '使う' },
      { ref: 'page:tools/shinnen/', spot: '世界の時計屋', x: TILE.w + R, y: UP, label: 'あけおめは何時に送る？', kind: '使う' },
      { ref: 'page:tools/jikka-shiori/', spot: 'しおりの屋根の家', x: TILE.w + R, y: 456, label: '実家のしおり', kind: '使う' },
    ],
  },
  {
    // Under the water, below the arcade (machi-kaitei.ts, full since 2026-12-25).
    id: 'kaitei', name: '海の底', wide: true, sea: true, places: [
      { ref: 'page:lab/soba/', spot: '海草のそば屋', x: M, y: UP, label: 'そばの端を結ぶと', kind: '見る' },
      { ref: 'page:tools/kagi/', spot: 'たこが留守番の家', x: R, y: LOW, label: '鍵しめたっけ？', kind: '使う' },
      { ref: 'page:tools/kakizome/', spot: 'いかの書道教室', x: TILE.w + R, y: LOW, label: '迷うとにじむ書き初め', kind: '使う' },
      { ref: 'story:kikoeru-eiga', spot: 'しずんだ映画館', x: TILE.w + M, y: UP },
      { ref: 'game:kinou-no-jibun', spot: '腕ずもうの家', x: TILE.w + R, y: UP },
      { ref: 'game:hiza-neko', spot: 'ねこのおもりの家', x: TILE.w + L, y: UP },
      { ref: 'page:lab/osaki/', spot: 'カメの両替所', x: L, y: UP, label: 'お先にどうぞ', kind: '見る' },
      { ref: 'game:zenbu-ka', spot: 'かるたの家', x: L, y: LOW },
      { ref: 'game:kono-ashi', spot: '海底こたつ', x: R, y: UP },
      { ref: 'story:tate-wa-otto', spot: '黒いマスの新聞社', x: TILE.w + M, y: LOW },
      { ref: 'page:lab/kiru/', spot: 'カニのカード屋', x: M, y: LOW, label: '何回きればまざる？', kind: '見る' },
      { ref: 'page:tools/shinseki/', spot: '貝の本家', x: TILE.w + L, y: LOW, label: 'あの人、だれだっけ？', kind: '使う' },
    ],
  },
  {
    // Rooms dug into the earth (machi-chika.ts), full since 2026-12-25: make new land before the next works.
    id: 'chika', name: '地面の下', wide: true, sea: true, places: [
      { ref: 'art:kaigara-no-nikki', spot: 'アンモナイトの家', x: L, y: UP },
      { ref: 'page:log/mistakes/', spot: 'まちがいの倉庫', x: M, y: UP, label: '公開したまちがい', kind: '読む' },
      { ref: 'page:zukan/uchuu/', spot: '落ちてきた星の部屋', x: R, y: UP, label: '宇宙の図鑑', kind: '見る' },
      { ref: 'page:lab/koukan/', spot: '一年じゅうクリスマスの部屋', x: TILE.w + L, y: UP, label: 'プレゼント交換', kind: '見る' },
      { ref: 'page:lab/tomodachi/', spot: '糸電話の部屋', x: TILE.w + M, y: UP, label: '友だちが多いのはどっち？', kind: '見る' },
      { ref: 'game:mochi-wo-kaesu', spot: 'もちが天井につく部屋', x: TILE.w + R, y: UP },
      { ref: 'page:tools/gyouretsu/', spot: '行列のできるほこら', x: L, y: 456, label: 'この行列、あと何分？', kind: '使う' },
      { ref: 'page:tools/atete/', spot: 'ふせたおわんの部屋', x: R, y: 456, label: 'わたしが何て答えたか、当てて', kind: '使う' },
      { ref: 'page:lab/kensa/', spot: '全員が手をあげる部屋', x: M, y: 456, label: '99%当たる検査', kind: '見る' },
      { ref: 'game:uri-nokori', spot: 'もぐらの売れ残りの店', x: TILE.w + L, y: 456 },
      { ref: 'story:maiku-haittemasu', spot: '地下の放送室', x: TILE.w + M, y: 456 },
      { ref: 'story:oshiire-manin', spot: '満員の押し入れ', x: TILE.w + R, y: 456 },
    ],
  },
  {
    // Beds of rock folded like paper (machi-shiwa.ts): hollows wait for a tenant (FREE).
    id: 'shiwa', name: '折れまがった地層', wide: true, sea: true, places: [
      { ref: 'game:otta-dake', spot: '手紙を屏風に折った店', x: L, y: UP },
      { ref: 'page:heya/', spot: '壁の1枚ない部屋', x: M, y: UP, label: 'あなたの部屋', kind: '使う' },
      { ref: 'game:hatsuyume', spot: 'ねこの重い寝室', x: R, y: UP },
      { ref: 'page:tools/hako/', spot: '背の低い箱の家', x: TILE.w + L, y: UP, label: 'あと何cm切れば、安く送れる？', kind: '使う' },
      { ref: 'story:ashi-ga-ugokanai', spot: '壁に穴のある家', x: TILE.w + M, y: UP },
      { ref: 'page:lab/yukidama/', spot: '的が2つの雪合戦', x: TILE.w + R, y: UP, label: 'うまい妹と、雪玉110球', kind: '見る' },
      { ref: 'art:mizutamari', spot: '家の映る駐車場', x: L, y: 456 },
      { ref: 'page:tools/mukai/', spot: '紙が1枚の茶店', x: M, y: 456, label: '向かい合って書ける紙', kind: '使う' },
      { ref: 'page:lives/toma-kautu/movie/', spot: '柱に刻みのある高い家', x: R, y: 456, label: 'トマのムービー', kind: '見る' },
      { ref: 'story:oishikatta-desu', spot: '六〇二と六〇三', x: TILE.w + L, y: 456 },
      { ref: 'game:ore-nara', spot: '腕を組んだ人のいる受付', x: TILE.w + M, y: 456 },
      { ref: 'game:ore-kantoku', spot: 'ソファを出した土のグラウンド', x: TILE.w + R, y: 456 },
    ],
  },
  {
    // The town that was here before, being dug out (machi-mae.ts): all twelve trenches are taken.
    id: 'mae', name: '前の町', wide: true, sea: true, places: [
      { ref: 'game:ore-nara-mahjong', spot: '牌で建てた家', x: M, y: UP },
      { ref: 'story:kido-san-no-seki', spot: '小さな式場', x: TILE.w + M, y: UP },
      { ref: 'page:lives/sevim-arslan/movie/', spot: '時計屋になった黄色いバス', x: R, y: UP, label: 'セヴィムのムービー', kind: '見る' },
      { ref: 'page:lives/wagih-nassar/movie/', spot: '足だけうつる野外の映画館', x: TILE.w + L, y: UP, label: 'ワギーフのムービー', kind: '見る' },
      { ref: 'page:lives/edna-piercey/movie/', spot: '後ろむきに着いた家', x: L, y: UP, label: 'エドナのムービー', kind: '見る' },
      { ref: 'game:genba-no-mori', spot: '穴の前の中継車', x: TILE.w + R, y: 456 },
      { ref: 'game:sawaranaide', spot: '手形だらけの美術館', x: TILE.w + R, y: UP },
      { ref: 'game:suberu-koto-ni', spot: '床のよくすべるデパート', x: TILE.w + L, y: LOW },
      { ref: 'game:makura-nage', spot: '障子の穴から目の見える旅館', x: R, y: 456 },
      { ref: 'art:awase-kagami', spot: '店の中に店の続く床屋', x: L, y: LOW },
      { ref: 'story:shogatsu-ni-itte', spot: '盤の上で向かいあう家', x: M, y: LOW },
      { ref: 'game:super-sniper', spot: '屋上に人のいるスーパー', x: TILE.w + M, y: LOW },
    ],
  },
  {
    // A station far too deep (machi-eki.ts): places wait for a tenant (FREE).
    id: 'fukaeki', name: '深すぎる駅', wide: true, sea: true, places: [
      { ref: 'uso:ebi', spot: '駅そばの見本の窓', x: M - 2, y: UP },
      { ref: 'art:yakan-kara', spot: 'お湯のわく駅長室', x: 568, y: UP },
      { ref: 'art:machi-1440', spot: '窓ばかりの細い家', x: TILE.w + M, y: UP },
      { ref: 'page:tools/reiji/', spot: 'レコードが時計の家', x: TILE.w + R, y: UP, label: '0時ちょうどに、サビ', kind: '使う' },
      { ref: 'page:tools/breaker/', spot: '1軒だけまっくらな家', x: 568, y: 456, label: 'いま押したらブレーカーは落ちる？', kind: '使う' },
      { ref: 'page:tools/daifugo/', spot: 'トランプで組んだ家', x: TILE.w + R, y: 456, label: '大富豪のルール、どれでいく？', kind: '使う' },
      { ref: 'page:lab/himo/', spot: 'ひもをひと巻きした丸い家', x: 116, y: UP, label: '地球をひと回りするひも', kind: '見る' },
      { ref: 'game:mou-nai-mise', spot: '昔の店の形に穴のあいた壁', x: 116, y: 456 },
      { ref: 'game:terebi', spot: '切れたテレビの家', x: 836, y: UP },
      { ref: 'game:oyayubi', spot: '親指でおさえた本の家', x: 360, y: 456 },
      { ref: 'page:lives/nguyen-thi-thu/movie/', spot: '針の秤の屋台', x: TILE.w + M, y: 456, label: 'トゥーのムービー', kind: '見る' },
      { ref: 'page:lives/toribio-condori/movie/', spot: '「待って」の待合室', x: TILE.w + L, y: 456, label: 'トリビオのムービー', kind: '見る' },
    ],
  },
  {
    // A hot spring nobody can get into (machi-yu.ts): places wait for a tenant (FREE). The last land there is room for (tests/machi-hud.test.ts).
    id: 'yu', name: '熱すぎる温泉', wide: true, sea: true, places: [
      { ref: 'page:tools/fukubukuro/', spot: '口をあけた赤い袋', x: L, y: UP, label: '3つ詰めて、友だちに福袋', kind: '使う' },
      { ref: 'story:furigana-wa-boku', spot: '「うち」とふりがなのある学校', x: M, y: UP },
      { ref: 'page:damashie/medameshi/', spot: '輪に耳のある眼科', x: R, y: UP, label: '目だめし', kind: '見る' },
      { ref: 'page:tools/yokokujou/', spot: '字の抜けた新聞紙の家', x: TILE.w + L, y: UP, label: '予告状を作る', kind: '使う' },
      { ref: 'page:lab/amidakuji/', spot: '戸が5つある家', x: TILE.w + R, y: UP, label: 'あみだくじ、どこを選ぶ？', kind: '見る' },
      { ref: 'page:lab/nengajo/', spot: '向かい合う2軒', x: L, y: 456, label: '出し忘れた年賀状', kind: '見る' },
      { ref: 'page:lab/kazoe-aruki/', spot: 'カードの階段', x: M, y: 456, label: '数え歩きの2人', kind: '見る' },
      { ref: 'game:uchidokoro', spot: '貼り紙だらけの、点の刺さった家', x: TILE.w + M, y: UP },
      { ref: 'game:juubyou-damatte', spot: '指が1本立った、大きな口の家', x: TILE.w + M, y: 456 },
      { ref: 'game:sanpun-hakarenai', spot: '砂時計の形の、まだ砂の落ちている家', x: TILE.w + R, y: 456 },
      { ref: 'game:tomarenai', spot: 'すりへっていく石けんの家', x: R, y: 456 },
      { ref: 'page:lab/harigane/', spot: '1本の針金の家', x: TILE.w + L, y: 456, label: '曲げた針金', kind: '見る' },
    ],
  },
  {
    // The hollow round the hot core (machi-manaka.ts): feet towards the core on either side of it. One free place.
    id: 'manaka', name: '地球のまん中', wide: true, sea: true, places: [
      { ref: 'page:lab/daikon/', spot: '大根のよくかわく軒下', x: L, y: UP, label: '干した大根は何kg？', kind: '見る' },
      { ref: 'page:tools/harigami/', spot: '貼り紙のほうが大きい店', x: M, y: UP, label: 'その貼り紙、何m先から読める？', kind: '使う' },
      { ref: 'page:lab/hakushu/', spot: '拍手の段', x: R, y: UP, label: 'だれも合図しない拍手', kind: '見る' },
      { ref: 'page:eiga/', spot: '小さな映画館', x: TILE.w + L, y: UP, label: '映画', kind: '見る' },
      { ref: 'page:games/album/', spot: 'カメラの形の写真館', x: TILE.w + M, y: UP, label: 'アルバム', kind: '遊ぶ' },
      { ref: 'page:log/mae-ato/', spot: '半分だけ直してある家', x: TILE.w + R, y: UP, label: '直す前、直した後', kind: '遊ぶ' },
      { ref: 'page:lives/ravi-menon/movie/', spot: '機関の映写室', x: L, y: 456, label: 'ラヴィのムービー', kind: '見る' },
      { ref: 'page:lives/park-minjun/movie/', spot: '数えた箱の映写室', x: M, y: 456, label: 'ミンジュンのムービー', kind: '見る' },
      { ref: 'story:ii-soubetsukai', spot: '「やぐら」の二階', x: R, y: 456 },
      { ref: 'page:zukan/jikan/', spot: '時計の合わない家', x: TILE.w + L, y: 456, label: '時間の図鑑', kind: '見る' },
      { ref: 'page:lives/gilson-amaral/movie/', spot: '値段の上がる競り場', x: TILE.w + M, y: 456, label: 'ジルソンのムービー', kind: '見る' },
      { ref: 'uso:jitensha', spot: '車輪が2つの自転車屋', x: TILE.w + R, y: 456, label: '川から帰ってきた自転車' },
    ],
  },
  {
    // Under all that, upside down (machi-uragawa.ts, full since 2026-12-25). It must stay the last one.
    id: 'uragawa', name: '地球のうらがわ', wide: true, sea: true, places: [
      { ref: 'page:lab/michi/', spot: '近道のトンネル', x: L, y: 232, label: '渋滞の町に近道を', kind: '見る' },
      { ref: 'page:lab/make-make/', spot: '下がる矢印の店', x: M, y: 232, label: '負ける遊びを2つ', kind: '見る' },
      { ref: 'page:tools/tsumetaku-mienai/', spot: '冷蔵庫の郵便局', x: TILE.w + L, y: 232, label: 'この返事、冷たく見えない？', kind: '使う' },
      { ref: 'uso:hachiji', spot: '電話ボックスの家', x: TILE.w + M, y: 232, label: '毎晩8時のまちがい電話' },
      { ref: 'page:lab/tanjobi/', spot: 'ケーキの集会所', x: TILE.w + R, y: 232, label: '同じ誕生日の人', kind: '見る' },
      { ref: 'page:tools/kiriban/', spot: 'あと1でそろう塔', x: R, y: 456, label: 'キリのいい日さがし', kind: '使う' },
      { ref: 'page:lab/erebeta/', spot: '行ったり来たりの塔', x: R, y: 232, label: '先に来るのは上り？', kind: '見る' },
      { ref: 'game:oriru-eki', spot: '顔だけの電車', x: TILE.w + L, y: 456 },
      { ref: 'page:lab/bus/', spot: '3台いっしょのバス停', x: TILE.w + M, y: 456, label: 'バスを何分待つ？', kind: '見る' },
      { ref: 'story:rokujou-wo-hanbun', spot: '工務店の平屋', x: M, y: 456 },
      { ref: 'game:ippo-juunen', spot: '背中に町のあるカメ', x: L, y: 456 },
      { ref: 'story:chouji-no-naoshi', spot: '駅前の喫茶店', x: TILE.w + R, y: 456 },
    ],
  },
];

export const PLACES: readonly (Place & { district: District })[] = DISTRICTS.flatMap((district) =>
  district.places.map((p) => ({ ...p, district })),
);

/** Who has no house but a room in 雲の上のマンション, in the order they came: the keys of ROOMS (machi-danchi.ts), here so that the end of every page need not load its drawings. */
export const LODGERS: readonly PlaceRef[] = ['game:moto-wa', 'art:domino', 'story:tokuni-nashi', 'story:watashimashita-yo', 'game:tape-no-hashi', 'game:aiaigasa', 'uso:kanransha', 'page:lab/gyakuten/', 'page:tools/mieru-dake/', 'story:haha-chigau-hito', 'art:osaki-ni', 'story:shimarimasen', 'story:tokuni-nashi-2', 'page:machi/saigo-no-1pun/', 'page:tools/nazori/', 'page:zukan/ana/', 'game:kabe-don', 'page:tools/tatsu/', 'page:damashie/genkan/', 'story:tonari-no-shinseki', 'game:tsukkomi', 'page:tools/kao-hanbun/', 'story:kamisama-wa-ue-kara', 'uso:toda'];

export const placeOf = (ref: PlaceRef) => PLACES.find((p) => p.ref === ref);
/** The element id of a place on the map page. */
export { placeId } from './machi-been';

/* ---------- カメの部長 ---------- */

export { jstParts, timeOfDay, type TimeOfDay } from './machi-time';

/** He is in そら's garden from evening to morning, and out for 11 hours a day. */
export const OUT_FROM = 7;
export const OUT_TO = 18;
const HOME = 'game:engawa-ohajiki';
const BRIDGE = 'uso:bucho';

export interface Tortoise {
  ref: PlaceRef;
  mood: 'asleep' | 'out' | 'office';
  /** Whole hour at which he may be somewhere else. */
  until: number;
}
/**
 * Where the tortoise 部長 is. The same for everyone; another place every hour, never the same
 * one twice a day. On Tuesdays and Thursdays at 5 he is at the bridge; why is the
 * answer of うそさがし「部長が、橋のむこうにいた」, so the page must not say it.
 */
export function tortoiseAt(ms: number): Tortoise {
  const { day, weekday, hour } = jstParts(ms);
  if (hour < OUT_FROM || hour >= OUT_TO) return { ref: HOME, mood: 'asleep', until: OUT_FROM };
  if (hour === 17 && (weekday === 2 || weekday === 4)) return { ref: BRIDGE, mood: 'office', until: OUT_TO };
  const stops = PLACES.map((p) => p.ref).filter((r) => r !== BRIDGE && r !== HOME);
  // A prime that does not divide the number of stops, so the walk jumps about and visits them all (231 = 3 × 7 × 11).
  const step = [7, 11, 13].find((s) => stops.length % s) ?? 17;
  // With a multiple of 11 stops, 11 a day would bring him to each at one and the same hour, some only at 17:00 on a bridge day.
  const n = day * (stops.length % 11 ? OUT_TO - OUT_FROM : stops.length % 13 ? 13 : 17) + (hour - OUT_FROM);
  return { ref: stops[(n * step) % stops.length], mood: 'out', until: hour + 1 };
}

/* ---------- 行ったところ ---------- */

export { MACHI_KEY, addBeen, parseBeen } from './machi-been';
