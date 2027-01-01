/**
 * The names under which the site keeps things in the visitor's browser, all in one small file: a page that
 * needs only a name (the list on /about/, the bars on every page) does not load the feature behind it.
 * What each of them holds is written in its own module, and in site-storage.ts.
 */
export const TODAY_LIFE_KEY = 'aga-today-life';
export const SHINBUN_KEY = 'aga-shinbun';
export const FILM_KEY = 'aga-film';
export const SOLVED_KEY = 'aga-solved';
export const YOU_HIDE_KEY = 'aga-you-hide';
export const NIKKI_KEY = 'aga-nikki';
/** The picture diary of /kodomo/: a sentence and a small picture for each game a child played that day. */
export const ENIKKI_KEY = 'aga-enikki';
/** アルバム: what was written with each picture (src/lib/album.ts); the pictures are in IndexedDB under the same name. */
export const ALBUM_KEY = 'aga-album';
/** sessionStorage: a plan of 「いま、何分ありますか」 under way. */
export const PLAN_KEY = 'aga-nanpun';
export const HEAVY_KEY = 'aga-heavy';
export const LAB_KEY = 'aga-lab';
/** 「目だめし」: the level that is open and the most right on each (src/lib/damashie/hontou.ts). */
export const MEDAMESHI_KEY = 'aga-medameshi';
export const USO_KEY = 'aga-uso';
export const MACHI_KEY = 'aga-machi';
export const SHIORI_KEY = 'aga-shiori';
export const SHRINK_KEY = 'aga-shrink';
/** The words already found in 「タテは夫、ヨコは妻」. */
export const CROSS_KEY = 'aga-cross';
/** How many lines of 「三時間おきに生きています」 were read. */
export const RELAY_KEY = 'aga-relay';
export const FAV_KEY = 'aga-favs';
/** The games played here, {slug: day}: a round with a result, or a good while of play (src/lib/played.ts). あなたの部屋 reads it. */
export const PLAYED_KEY = 'aga-played';
/** Which of 「変なのを1つだけ」 were opened from the home page, so that none comes twice before all have (src/lib/hen.ts). */
export const HEN_KEY = 'aga-hen';
/** 「お正月は何人ですか」 on the home page: the number pressed last (src/components/Nannin.astro). */
export const NANNIN_KEY = 'aga-nannin';
/** 「とくになし、2冊め」: the last day read and the reader's own lines (src/lib/techo.ts). */
export const TECHO_KEY = 'aga-techo';
/** 「本日、止まった回数」: the last day of the white board that was seen here (src/lib/board.ts). */
export const BOARD_KEY = 'aga-board';
/** 「正月に1手だけ」: when its end was first read, and the one move made in the mother's place (src/lib/shogi-itte.ts). */
export const ITTE_KEY = 'aga-itte';
/** 「線を引いて、貸す」: the pencil lines in the stories, mine and a friend's (src/lib/sen.ts). */
export const SEN_KEY = 'aga-sen';
/** 「うちの数字」 in さいごの1分: "a5b23" (src/lib/saigo/uchi.ts). */
export const UCHI_KEY = 'aga-uchi';
/** How many sets of five were finished in さいごの1分, so that the next one is new (src/lib/saigo/mon.ts). */
export const MON_KEY = 'aga-saigo';
/** The domino somebody chose in 「年が明けるまで倒れるドミノ」 (public/art/domino/). */
export const DOMINO_KEY = 'aga-domino';
export const TANPEN_KEY = 'aga-tanpen';
/** The years of lives read that belong to 「あなただけが知っていること」. */
export const KNOWN_KEY = 'aga-shitteiru';
export const BORN_KEY = 'aga-born';
export const LIFE_SHIORI_KEY = 'aga-lives';
export const HOURS_KEY = 'aga-hours';
export const BOX_KEY = 'aga-hako';
/** Which halves of 「半分だけ聞こえる電話」 were heard. */
export const HALVES_KEY = 'aga-hanbun';
export const HEARD_KEY = 'aga-tsuzuki';
/** The same for 「傘を、お返しします」. */
export const KASA_KEY = 'aga-kasa';
export const VOTER_KEY = 'aga-voter';
export const VOTES_KEY = 'aga-votes';
export const SEEN_KEY = 'aga-seen';
/** sessionStorage: the seen list as it was when this visit began. */
export const SEEN_BASE_KEY = 'aga-seen-base';
/** The last works opened in this browser, the newest first: 「さっき開いたもの」 on the home page. */
export const RECENT_KEY = 'aga-recent';
/** The news 「おかえりなさい」 on the home page has told already. */
export const RUSU_KEY = 'aga-rusu';
/** sessionStorage: the same list as it was when this visit began. */
export const RUSU_BASE_KEY = 'aga-rusu-base';
/** The numbers of the notes this browser sent to the AI, so that an answer can be told. */
export const NOTES_KEY = 'aga-notes';
/** 「ふたをする」 of the catalogue of microscopic things: '1' when what lives there is to stay covered. */
export const LIDS_KEY = 'aga-futa';
/** 落とし物: the thing being carried, the houses asked, and what was handed over (src/lib/otoshimono.ts). */
export const OTOSHI_KEY = 'aga-otoshimono';
/** sessionStorage: with whom and what kind, on the wall of /games/ (GameFilter.astro); gone with the tab. */
export const GAMES_PICKED_KEY = 'aga-games-picked';
/** The games behind the ten of /games/ were asked for; until the tab is closed. */
export const GAMES_ALL_KEY = 'aga-games-all';
/** The shelves behind the ten stories were asked for (this tab only). */
export const STORIES_ALL_KEY = 'aga-stories-all';
/** The rooms behind the ten pictures of /gallery/ were asked for (this tab only). */
export const GALLERY_ALL_KEY = 'aga-gallery-all';
/** The tools behind the ten of /tools/ were asked for (this tab only). */
export const TOOLS_ALL_KEY = 'aga-tools-all';
/** 「鍵しめたっけ？をなくす」: who is minding the house, when it was locked, and the other things to check. */
export const KAGI_KEY = 'aga-kagi';
/** What was got in the daily puzzle of a game, one mark a day (src/lib/day-marks.ts). */
export const DAYS_KEY = 'aga-days';
/** 「この行列、あと何分？」: the rows in front, the times of the presses and the time to arrive by. */
export const GYOURETSU_KEY = 'tool:gyouretsu:queue';
/** What this browser laid beside the bear of /kuma/: {"2027-01-02":"mikan"}. */
export const KUMA_KEY = 'aga-kuma';
/** When a grain of rice was dropped into each deep hole of 図鑑「穴」: {"kora": ms} (src/lib/zukan/ana.ts). */
export const ANA_KEY = 'aga-ana';
/** What came home with those who looked in 観覧車を回す: ["tako","neko"], with "day:1" when the next day comes next (`Thing` in src/lib/kanransha-faces.ts). */
export const MAWASU_KEY = 'aga-mawasu';
/** sessionStorage: the half somebody went to read from 「あなただけが知っていること」, and the thing it belongs to. */
export const KNOWN_ASKED = 'aga-known-asked';
/** 「トークテーマのガチャ」: the capsules that came in each scene, the visitor's own topics and the scene chosen last (src/lib/wadai.ts). */
export const WADAI_KEY = 'tool:wadai:kept';
