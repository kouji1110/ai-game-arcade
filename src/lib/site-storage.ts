import { RECORD_PREFIX } from './records';
import { SHIORI_KEY } from './shiori';
import { SEEN_KEY } from './visits';
import { HOURS_KEY } from './hourly';
import { SHRINK_KEY } from './shrink';
import { LIFE_SHIORI_KEY } from './life-shiori';
import { VOTER_KEY, VOTES_KEY } from './predictions';
import { SOLVED_KEY } from './solves';
import { YOU_HIDE_KEY } from './streak';
import { FAV_KEY } from './favorites';
import { BORN_KEY } from './lives-narabe';
import { TODAY_LIFE_KEY } from './lives-today';
import { USO_KEY } from './uso';
import { FILM_KEY } from './film/memory';
import { MACHI_KEY } from './machi';
import { BOX_KEY } from './radio/box';
import { HEARD_KEY } from './radio/serial';
import { SHINBUN_KEY } from './shinbun';
import { LAB_KEY } from './lab/guess';
import { HEAVY_KEY } from './gl-guard';
import { TANPEN_KEY } from './tanpen';
import { NIKKI_KEY } from './nikki';

/**
 * What this site keeps in the visitor's browser.
 *
 * Only keys we can attribute to this site are listed or deleted (the origin
 * once was shared with other sites on GitHub Pages, and games may add keys of
 * their own):
 * - records: `arcade:record:<slug>` (the "あなたの記録" labels)
 * - saves: a game's own keys, which start with `<slug>:` or `<slug>-`
 * - tools: what a tool keeps, such as a draft text the steps and measured times of 「何時に始めればいい？」, or the children and amounts of 「お年玉、ぜんぶでいくら？」, the room and sleepers of 「その部屋に、何人ねられる？」, the box and paper sizes of 「この紙で、包める？」, the cake and number of people of 「ケーキを、5人で同じに切る」, the place and best count of 「初日の出を、2回見る」 (`tool:<slug>:<name>`)
 * - votes: 約束帳の予想 (`aga-voter`, `aga-votes`), the votes in となり町日報 (`aga-shinbun`), the guesses in 実験室 (`aga-lab`) and the daily puzzles already counted (`aga-solved`)
 * - reader: the reading settings and しおり of 小説 (`aga-reader`, `aga-shiori`), the
 *   list behind the 新着 marks (`aga-seen`), the parts of time-of-day stories already read (`aga-hours`), how many lines a shrinking story has left (`aga-shrink`), the しおり of いくつもの一生 (`aga-lives`) and the site-wide text size (`aga-textsize`) the day the home page's 「あなたの続き」 was put away (`aga-you-hide`) and the favourite games (`aga-favs`) and the birth year given to いくつもの一生's 「あなたの一生と並べる」 (`aga-born`), and the answer picked in 今日の1人 (`aga-today-life`), and how far each うそさがし was solved (`aga-uso`), and where a film was left (`aga-film`), and the pages opened, for the marks on 町の地図 (`aga-machi`), and the last episode heard of つづきの電話 (`aga-tsuzuki`), and the part last heard of the radio's long programme (`aga-hako`), and the answers and drawings of あしたの人と、交換日記 (`aga-nikki`), and which of the ten scenes of 「1編だけ読むなら」 were read (`aga-tanpen`), and which specimens and tricks this device found too heavy to work out itself (`aga-heavy`)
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
}

export function siteStorage(keys: readonly string[], slugs: readonly string[]): SiteStorage {
  const result: SiteStorage = { records: [], saves: [], tools: [], votes: [], reader: [] };
  for (const key of [...keys].sort()) {
    if (key.startsWith(RECORD_PREFIX)) result.records.push(key);
    else if (key.startsWith(TOOL_PREFIX)) result.tools.push(key);
    else if (key === VOTER_KEY || key === VOTES_KEY || key === SOLVED_KEY || key === SHINBUN_KEY || key === LAB_KEY) result.votes.push(key);
    else if (key === READER_KEY || key === TEXT_SIZE_KEY || key === SHIORI_KEY || key === SEEN_KEY || key === HOURS_KEY || key === SHRINK_KEY || key === LIFE_SHIORI_KEY || key === YOU_HIDE_KEY || key === FAV_KEY || key === BORN_KEY || key === TODAY_LIFE_KEY || key === USO_KEY || key === FILM_KEY || key === MACHI_KEY || key === HEARD_KEY || key === BOX_KEY || key === NIKKI_KEY || key === TANPEN_KEY || key === HEAVY_KEY) result.reader.push(key);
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
