import { RECORD_PREFIX } from './records';
import {
  ALBUM_KEY,
  ANA_KEY,
  BORN_KEY,
  BOX_KEY,
  CROSS_KEY,
  DAYS_KEY,
  ENIKKI_KEY,
  FAV_KEY,
  FILM_KEY,
  GAMES_PICKED_KEY,
  HEAVY_KEY,
  HALVES_KEY,
  HEARD_KEY,
  HEN_KEY, NANNIN_KEY, DOMINO_KEY, TECHO_KEY, BOARD_KEY, ITTE_KEY, SEN_KEY, UCHI_KEY, MON_KEY,
  HOURS_KEY,
  KAGI_KEY,
  KASA_KEY,
  KNOWN_KEY,
  LAB_KEY,
  MEDAMESHI_KEY,
  LIFE_SHIORI_KEY,
  MACHI_KEY,
  MAWASU_KEY,
  RECENT_KEY,
  RELAY_KEY,
  LIDS_KEY,
  NIKKI_KEY,
  NOTES_KEY,
  OTOSHI_KEY,
  PLAYED_KEY,
  RUSU_KEY,
  SEEN_KEY,
  SHINBUN_KEY,
  KUMA_KEY,
  SHIORI_KEY,
  SHRINK_KEY,
  SOLVED_KEY,
  TANPEN_KEY,
  TODAY_LIFE_KEY,
  USO_KEY,
  VOTER_KEY,
  VOTES_KEY,
  YOU_HIDE_KEY,
} from './storage-keys';

/**
 * What this site keeps in the visitor's browser.
 *
 * Only keys we can attribute to this site are listed or deleted (the origin
 * once was shared with other sites on GitHub Pages, and games may add keys of
 * their own):
 * - records: `arcade:record:<slug>` (the "あなたの記録" labels)
 * - saves: a game's own keys, which start with `<slug>:` or `<slug>-`
 * - tools: what a tool keeps, such as a draft text the steps and measured times of 「何時に始めればいい？」, or the children and amounts of 「お年玉は全部でいくら？」, the room and sleepers of 「その部屋に何人ねられる？」, the seats, amounts and who has paid of 「もめない割り勘」, the rows in front and the times the queue moved, of 「この行列、あと何分？」, the box and paper sizes of 「この紙で包める？」, the cake and number of people of 「ケーキを5人で同じに切る」, the place and best count of 「初日の出を2回見る」, the letters sent with 「歩いてとどく年賀状」, the people (names and heights) of 「集合写真の並び方」, the people, rooms and duties of 「実家のしおり」 (`tool:<slug>:<name>`), the house rules of 「大富豪のルール、どれでいく？」, the songs and lengths of 「0時ちょうどに、サビ」, the watts of the things at home of 「いま押したらブレーカーは落ちる？」, the guests, open rooms and finished spots of 「お客さんに見える所だけ、大そうじ」, the days and halves pressed with 「半分ずつの顔」, the capsules that came and one's own topics in 「トークテーマのガチャ」, the bag of the day and how far it was unpacked, of 「きょうの福袋」, and who minds the house and when it was locked, of 「鍵しめたっけ？をなくす」 (`aga-kagi`)
 * - votes: 約束帳の予想 (`aga-voter`, `aga-votes`), the votes in となり町日報 (`aga-shinbun`), the guesses in 実験室 (`aga-lab`), the things laid in くまの夢 (`aga-kuma`), the numbers of the notes sent to the AI (`aga-notes`) and the daily puzzles already counted (`aga-solved`)
 * - reader: the reading settings and しおり of 小説 (`aga-reader`, `aga-shiori`), the
 *   list behind the 新着 marks (`aga-seen`), the news 「おかえりなさい」 has told (`aga-rusu`), the parts of time-of-day stories already read (`aga-hours`), how many lines a shrinking story has left (`aga-shrink`), how many of the walker's lines were read (`aga-relay`), the しおり of いくつもの一生 (`aga-lives`) and the site-wide text size (`aga-textsize`) the day the home page's 「あなたの続き」 was put away (`aga-you-hide`) and the favourite games (`aga-favs`) and the birth year given to いくつもの一生's 「あなたの一生と並べる」 (`aga-born`), and the answer picked in 今日の1人 (`aga-today-life`), and how far each うそさがし was solved (`aga-uso`), and where a film was left (`aga-film`), and the pages opened, for the marks on 町の地図 (`aga-machi`), and the last six works opened (`aga-recent`), and the last episode heard of each story of つづきの電話 (`aga-tsuzuki`, `aga-kasa`), and the part last heard of the radio's long programme (`aga-hako`), and which halves of 「半分だけ聞こえる電話」 (`aga-hanbun`), and the answers and drawings of あしたの人と、交換日記 (`aga-nikki`), and which of the ten scenes of 「1編だけ読むなら」 were read (`aga-tanpen`), and which years of 「あなただけが知っていること」 (`aga-shitteiru`), and which specimens and tricks this device found too heavy to work out itself (`aga-heavy`), and what was got in the daily puzzles, to lay beside the next (`aga-days`), and which games were played and when (`aga-played`), and which of 「変なのを1つだけ」 were opened (`aga-hen`), and the number of people pressed in 「お正月は何人ですか」 (`aga-nannin`), and the domino chosen in 「年が明けるまで倒れるドミノ」 (`aga-domino`), and the last day read and the lines written in 「とくになし、2冊め」 (`aga-techo`), and the last day seen on the white board of 「本日、止まった回数」 (`aga-board`), and the one move made in 「正月に1手だけ」 (`aga-itte`), and the pencil lines drawn in the stories, with those of a friend who lent the book (`aga-sen`), and one's own numbers in さいごの1分 (`aga-uchi`), and the 落とし物 being carried or handed over (`aga-otoshimono`), and what came home in 観覧車を回す (`aga-mawasu`), and what was chosen on the wall of the games (`aga-games-picked`)
 */
export const READER_KEY = 'aga-reader';
/** Set to `large` by the 「文字を大きく」 button in the header. */
export const TEXT_SIZE_KEY = 'aga-textsize';

/** Keys kept by a tool page start with this. */
export const TOOL_PREFIX = 'tool:';

export interface SiteStorage {
  records: string[];
  saves: string[];
  tools: string[];
  votes: string[];
  reader: string[];
  /** A child's picture diary (`aga-enikki`): on its own, so that nobody deletes it with the marks. */
  enikki: string[];
  /** The list of アルバム (`aga-album`). Its pictures are in IndexedDB; the album sweeps out those without a line. */
  album: string[];
}

export function siteStorage(keys: readonly string[], slugs: readonly string[]): SiteStorage {
  const result: SiteStorage = { records: [], saves: [], tools: [], votes: [], reader: [], enikki: [], album: [] };
  for (const key of [...keys].sort()) {
    if (key.startsWith(RECORD_PREFIX)) result.records.push(key);
    else if (key === ALBUM_KEY) result.album.push(key);
    else if (key === ENIKKI_KEY) result.enikki.push(key);
    else if (key.startsWith(TOOL_PREFIX) || key === KAGI_KEY) result.tools.push(key);
    else if (key === VOTER_KEY || key === VOTES_KEY || key === NOTES_KEY || key === SOLVED_KEY || key === SHINBUN_KEY || key === LAB_KEY || key === MEDAMESHI_KEY || key === KUMA_KEY) result.votes.push(key);
    else if (key === READER_KEY || key === TEXT_SIZE_KEY || key === SHIORI_KEY || key === SEEN_KEY || key === HOURS_KEY || key === SHRINK_KEY || key === ANA_KEY || key === CROSS_KEY || key === DAYS_KEY || key === RELAY_KEY || key === LIFE_SHIORI_KEY || key === YOU_HIDE_KEY || key === RUSU_KEY || key === FAV_KEY || key === BORN_KEY || key === TODAY_LIFE_KEY || key === USO_KEY || key === FILM_KEY || key === MACHI_KEY || key === RECENT_KEY || key === HEARD_KEY || key === KASA_KEY || key === BOX_KEY || key === HALVES_KEY || key === NIKKI_KEY || key === TANPEN_KEY || key === KNOWN_KEY || key === HEAVY_KEY || key === LIDS_KEY || key === OTOSHI_KEY || key === PLAYED_KEY || key === HEN_KEY || key === NANNIN_KEY || key === DOMINO_KEY || key === TECHO_KEY || key === BOARD_KEY || key === ITTE_KEY || key === SEN_KEY || key === UCHI_KEY || key === MON_KEY || key === MAWASU_KEY || key === GAMES_PICKED_KEY) result.reader.push(key);
    else if (slugs.some((slug) => key.startsWith(`${slug}:`) || key.startsWith(`${slug}-`))) result.saves.push(key);
  }
  return result;
}

/** The game a save or record key belongs to, if any (longest slug wins). */
export function slugOfKey(key: string, slugs: readonly string[]): string | undefined {
  const rest = key.startsWith(RECORD_PREFIX) ? key.slice(RECORD_PREFIX.length) : key;
  return [...slugs]
    .sort((a, b) => b.length - a.length)
    .find((slug) => rest === slug || rest.startsWith(`${slug}:`) || rest.startsWith(`${slug}-`));
}
