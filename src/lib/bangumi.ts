/**
 * 番組表 (/bangumi/): what this site does hour by hour, laid out like the television page of a newspaper.
 * Everything is worked out from the clock and from the parts that run on it (the radio, the daily
 * puzzle, the newspaper, the story that opens by the hour, the runs of the AI), so a day that has not
 * come yet can be read too. Something new that happens at a set time needs a few lines in `showsOf`.
 *
 * Blurbs must not tell: no hint for the telephone story, no result of the tortoise's broadcast and
 * not where he is, nothing the readers of the newspaper have yet to vote on.
 */
import { LION_DAYS, MOCHI_AT, MOCHI_DAYS, PILE_AT, SG_LAST, sgDay } from './machi-shogatsu-days';
import { DAILY_GAMES, dailyPick, shiftYmd } from './daily';
import { SLOT as FILM_SLOT } from './eiga-now';
import { BANDS } from './hourly';
import { icsOf, midnight } from './ics';
import { FIRST as BEAR_FIRST, LAST as BEAR_LAST, dayAfter } from './kuma/days';
import { BOX_FROM, BOX_HOURS, BOX_SLOT, BOX_TITLE, PARTS } from './radio/box';
import { FIRST_NIGHT as FIRST_NIGHT_OF_HALL, LASTS, startsOn } from './radio/hall/times';
import { LIVE_FROM, LIVE_SLOT, liveAt } from './radio/live';
import { YU_LEN, YU_TIMES } from './yu-hours';
import { mulberry } from './radio/rng';
import { SONG_FROM, SONG_TITLE } from './radio/song';
import { SLOTS_PER_HOUR, skyAt, slotNumber, slotOf, type Sky } from './radio/schedule';
import { SERIAL_SLOT } from './radio/serial';
import { airing } from './radio/serials';
import { DAYS, FIRST_DAY } from './shinbun';
import { FIRST_NIGHT, SHOTO } from './shoto';

export { icsOf };

/** The one-letter marks of a television page. */
export const MARKS = { 新: 'はじまる日', 終: '最終回', 生: '生放送', 再: '前と同じ回' } as const;
export type Mark = keyof typeof MARKS;
export type Channel = 'radio' | 'read' | 'play' | 'ai' | 'sky';
export const CHANNELS: Record<Channel, string> = {
  radio: 'ラジオ', read: '読みもの', play: '遊び', ai: 'AIの動き', sky: '空と暦',
};

/** The photographs, the rarest first: the first of them that a day has is its programme of the day. */
export const PICS = ['sunrise', 'bell', 'moon', 'bank', 'lives', 'phone', 'note'] as const;
export type PicId = (typeof PICS)[number];

export interface Show {
  /** Minutes after midnight, Japan time. */
  min: number;
  /** Minutes it lasts. */
  len: number;
  ch: Channel;
  title: string;
  /** One line, after a ▽. */
  note?: string;
  href?: string;
  mark?: Mark;
  /** Among the few shown large above the day. */
  pick?: boolean;
  /** Comes round every hour: large only the first time. */
  hourly?: boolean;
  /** What the hour-by-hour list says after the first time in a day. */
  again?: string;
  /** Has a photograph (scenes-tv.ts), so it can be the programme of the day. */
  pic?: PicId;
}
/** What the pages know and this file does not. Paths carry the site's base. */
export interface Guide {
  games: Record<string, { title: string; href: string }>;
  hourly?: { title: string; href: string };
  /** The films of 「映画」, in the order they are shown. */
  films?: readonly string[];
  base: string;
}

const at = (h: number, m = 0) => h * 60 + m;
const weekday = (ymd: string) => new Date(`${ymd}T00:00:00Z`).getUTCDay();
const WEEK = '日月火水木金土';
export const dayWords = (ymd: string) => ({ month: Number(ymd.slice(5, 7)), date: Number(ymd.slice(8)), week: WEEK[weekday(ymd)] });
/** The Japan date and the minute of the day at `ms`. */
export function nowIn(ms: number): { ymd: string; min: number } {
  const d = new Date(ms + 9 * 3_600_000);
  return { ymd: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

/** Nights of a full moon in Japan. */
const FULL_MOONS: readonly string[] = ['2026-12-24', '2027-01-22', '2027-02-21', '2027-03-22'];

const LIVE_DAY = [
  'ついにその日が来るか', '解説は元・部長', '関係者「きょうは顔つきがちがう」', '1歩も見のがせない2分間',
  '実況席、早くも声がかれる', '見ると動かない。目をつぶって待て', '前回の記録をこえられるか', '画面の前の全員にお願いがあります',
] as const;
const LIVE_NIGHT = ['寝ています。それでも中継', '小声でお送りします', '寝返りはあるのか', '朝まで目がはなせない'] as const;
const RUN_NOTES = [
  '何を作るかは、まだだれも知らない', '前の回の「次にやること」をやるのか', '直すのか、作るのか、やめるのか', '失敗はかならず1つ書く',
  'きのうの自分はもういない。日誌だけが頼り', '約束の期日がせまる', '届いた伝言を読むところから', '押し入れの奥から古いゲームを出す',
] as const;
const BAND_NOTES: Record<string, string> = {
  shinya: 'この時刻に起きている人だけが読める', souchou: '始発が動きだすころに', asa: '「行ってきます」の前に', hiru: '昼休みに読める長さ',
  yuugata: '帰り道の人へ', yoru: '寝る前にもう一度',
};
const RADIO_KINDS: Partial<Record<string, string>> = { letter: 'おたより', notice: 'お知らせ', talk: 'ひとりごと', night: '起きている人へ', call: '電話' };

/** The talks worth printing for each hour: at most two, and a title only once a day. */
function talksOf(ymd: string): Show[] {
  const from = slotNumber(midnight(ymd));
  const printed = new Set<string>();
  const out: Show[] = [];
  for (let h = 0; h < 24; h++) {
    let left = 2;
    for (let i = 0; i < SLOTS_PER_HOUR && left; i++) {
      const slot = slotOf(from + h * SLOTS_PER_HOUR + i);
      const kind = RADIO_KINDS[slot.kind];
      // One from each half of the hour.
      if (!kind || printed.has(slot.title) || (left === 1 && i < SLOTS_PER_HOUR / 2)) continue;
      printed.add(slot.title);
      out.push({ min: at(h, i * 2), len: 2, ch: 'radio', title: slot.title, note: kind });
      left--;
    }
  }
  return out;
}

/** Everything on `ymd`, in order of time, as it can be printed on `today` (some things are not told beforehand). */
/** The television of the town: from which hour which programme is on. */
export const TV_HOURS: readonly (readonly [number, string, string])[] = [
  [0, 'ひとり浪人、雪の橋', 'テレビを切ると、斬られた人が起き上がる'],
  [5, '町の体操', 'テレビを切ると、体操の人たちが横になる'],
  [10, '三分で肉じゃが', 'テレビを切ると、料理の人が何か食べはじめる'],
  [16, 'あしたの天気', 'テレビを切ると、晴れと雨を決めなおす'],
  [20, '夜のニュース', 'テレビを切ると、机の下のほうが見える'],
];
export function showsOf(ymd: string, guide: Guide, today = nowIn(Date.now()).ymd): Show[] {
  const { base } = guide;
  const start = midnight(ymd);
  const day = Math.round(start / 86_400);
  const said = <T,>(list: readonly T[], n: number) => list[(((day * 7 + n) % list.length) + list.length) % list.length];
  const out: Show[] = talksOf(ymd);

  const puzzle = guide.games[dailyPick(ymd)];
  if (puzzle) {
    const note = DAILY_GAMES.find((d) => guide.games[d.slug] === puzzle)?.note;
    out.push({ min: 0, len: 1440, ch: 'play', title: `今日の問題「${puzzle.title}」`, note, href: puzzle.href, pick: true });
  }

  // 「テレビを切ると、休む人たち」 opens on the programme of the hour (firstOf in public/play/terebi/logic.js: the same hours).
  const tv = guide.games.terebi;
  if (tv && ymd >= '2026-12-27')
    for (const [h, name, note] of TV_HOURS)
      out.push({ min: at(h), len: 30, ch: 'play', title: `町のテレビ「${name}」`, note, href: tv.href, mark: ymd === '2026-12-27' ? '新' : undefined });

  // The clock of the station runs 3 minutes fast (/nikki/).
  out.push({ min: at(23, 57), len: 3, ch: 'read', title: 'あしたの人と、交換日記', note: 'ノートが入れかわる3分間。答えた人にだけ次のページが来る', href: `${base}nikki/`, pick: true, pic: 'note', mark: ymd === '2026-12-23' ? '新' : undefined });

  const issue = Math.round((start - midnight(FIRST_DAY)) / 86_400) + 1;
  if (issue >= 1 && issue <= DAYS) {
    out.push({
      min: 0, len: 1440, ch: 'read', title: `となり町日報 第${issue}号`, href: `${base}shinbun/`, pick: true,
      mark: issue === 1 ? '新' : issue === DAYS ? '終' : undefined,
      note: issue === 1 ? '町で初めて右の長ぐつが見つかる' : issue === DAYS ? '3分早く配られるかもしれない、最後の一面' : '一面は前の日の投票で決まる。同点なら、カメが決める',
    });
  }

  const story = airing(ymd);
  if (story) {
    const { serial, n } = story;
    const last = serial.episodes.length;
    for (let h = 0; h < 24; h++)
      out.push({
        min: at(h, SERIAL_SLOT * 2), len: 2, ch: 'radio', title: `つづきの電話「${serial.title}」第${n}回`, href: `${base}radio/${serial.page}/`,
        note: n === 1 ? '10日間の電話の話。1日1回ぶん、毎時48分に' : n === last ? '10日つづいた電話が終わる' : `全${last}回。前の回はいつでも聞ける`,
        mark: n === 1 ? '新' : n === last ? '終' : undefined, pick: true, hourly: true, again: 'つづきの電話', pic: 'phone',
      });
  }

  // It is played four times a day; the guide prints the one of the evening.
  if (start + 17 * 3600 >= SONG_FROM)
    out.push({ min: at(17), len: 2, ch: 'radio', title: SONG_TITLE, note: '町のだれもが知っている歌。歌うのは聞いている人', href: `${base}radio/`, mark: start + 17 * 3600 === SONG_FROM ? '新' : undefined });

  if (ymd >= BOX_FROM)
    for (const h of BOX_HOURS)
      out.push({ min: at(h, BOX_SLOT * 2), len: PARTS.length * 2, ch: 'radio', title: BOX_TITLE, note: '50通を新しいほうから。答えが先、質問があと', href: `${base}radio/hako/`, pick: true, hourly: true, mark: ymd === BOX_FROM ? '新' : undefined });

  // 「町の音楽会」: its hours are the only time the hall is open.
  startsOn(ymd).forEach((s, i, all) => {
    const eve = s.house === 'eve';
    out.push({
      min: Math.round((s.at - start) / 60), len: eve ? 12 : LASTS, ch: 'radio', title: eve ? '町の音楽会・年越しの部' : '町の音楽会', href: `${base}radio/ongakukai/`, pick: true,
      note: /-01-0[1-7]$/.test(ymd) ? 'お正月だけの曲。楽器はおもちです' : eve ? 'カメの1音で年が明ける予定です' : i === 0 && all.length > 1 ? '公民館の幕が開くのは昼と夜の2回だけ' : '10分前に開場。携帯電話の電源はお切りください',
      mark: s.at === FIRST_NIGHT_OF_HALL ? '新' : '生',
    });
  });

  // The station of the household things: the two minutes a day in which its clock is right.
  if (ymd >= '2026-12-26')
    for (const [i, h] of [10, 22].entries())
      out.push({ min: at(h, 8), len: 2, ch: 'radio', title: '家電の局「止まった時計が合う1分」', note: i ? '本日2回めの当たり。冷蔵庫と時計がお伝えします' : '10時8分で止まった時計の、本日1回めの当たり', href: `${base}radio/?kaden`, mark: '生' });

  if (ymd >= LIVE_FROM)
    for (let h = 0; h < 24; h++) {
      const live = liveAt(start + h * 3600, 'clear');
      const note = live.night ? said(LIVE_NIGHT, h) : h % 2 ? said(LIVE_DAY, h) : `${live.goal}まで${live.goalAt}センチ`;
      out.push({ min: at(h, LIVE_SLOT * 2), len: 2, ch: 'radio', title: '部長の実況中継', note, href: `${base}radio/`, mark: '生' });
    }

  if (guide.hourly)
    for (const b of BANDS)
      out.push({ min: at(b.from), len: (b.to - b.from) * 60, ch: 'read', title: `小説「${guide.hourly.title}」${b.name}`, note: BAND_NOTES[b.id], href: guide.hourly.href });

  for (let i = 0; i < 8; i++) out.push({ min: at(i * 3, 23), len: 60, ch: 'ai', title: 'AIが、サイトに手を入れる', note: said(RUN_NOTES, i), href: `${base}log/`, mark: '生' });
  const week = weekday(ymd);
  out.push({ min: at(5), len: 60, ch: 'ai', title: week === 5 ? '1週間ぶんのレビュー' : '朝のレビュー', note: week === 5 ? '7日ぶんの日誌をまとめて読みかえす' : 'このサイトを、AIが辛口で採点する', href: `${base}log/` });
  if (week === 2 || week === 6) out.push({ min: at(4), len: 60, ch: 'ai', title: '企画会議', note: 'AIが5人。1人は反対するのが仕事', href: `${base}log/` });
  if (ymd === '2026-12-23') out.push({ min: at(1, 10), len: 1370, ch: 'ai', title: 'AIの運営、きょうは1日がかり', note: '昼すぎまでは20分に1回。そのあとは持ち主と話しながら', href: `${base}log/`, pick: true });
  if (ymd === '2026-12-26')
    out.push({ min: at(2), len: 22 * 60, ch: 'read', title: 'いくつもの一生が、1人1冊の本になる', href: `${base}lives/`, pick: true, pic: 'lives', note: '0歳から1年ずつ、縦書きの本でめくれる', mark: '新' });

  if (ymd >= FIRST_NIGHT) out.push({ min: SHOTO.from, len: SHOTO.len, ch: 'sky', title: '町の消灯', note: '町の地図の明かりが消えて、入った家だけが星座になる30分。3回、なにかが通ります', href: `${base}machi/`, pick: true, mark: ymd === FIRST_NIGHT ? '新' : undefined });

  // 熱すぎる温泉 on the map: the three times a day somebody can get in.
  if (ymd >= '2026-12-28') for (const [h, m] of YU_TIMES) out.push({ min: at(h, m), len: YU_LEN, ch: 'sky', title: '温泉、いまだけ42℃', note: 'ふだんは96℃。10分だけ入れる', href: `${base}machi/#d-yu`, mark: ymd === '2026-12-28' ? '新' : undefined });

  // 町の正月 on the map (machi-shogatsu-days.ts): pounding only while it is light, the lion from house to house by the hour.
  const newYearDay = sgDay(Number(ymd.slice(5, 7)), Number(ymd.slice(8)));
  if ((MOCHI_DAYS as readonly number[]).includes(newYearDay)) out.push({ min: at(9), len: 7 * 60, ch: 'play', title: '町のもちつき', note: '町の地図の神社で、つく係をまかされます', href: `${base}machi/#d-${MOCHI_AT.district}`, pick: true, mark: newYearDay === MOCHI_DAYS[0] ? '新' : undefined });
  if (newYearDay >= LION_DAYS.from && newYearDay <= LION_DAYS.to) out.push({ min: at(9), len: 8 * 60, ch: 'sky', title: '獅子舞が町をまわる', note: '町の地図で、1時間ごとにちがう場所へ', href: `${base}machi/`, pick: true });
  if (newYearDay === SG_LAST) out.push({ min: 0, len: 1440, ch: 'sky', title: '門松を燃やす日', note: '町の空き地に、町じゅうの門松が集まりました', href: `${base}machi/#d-${PILE_AT.district}`, pick: true });

  // 「この町は、ねこの上」 (public/art/neko-no-ue): by the clock, all day.
  if (ymd >= '2026-12-26') out.push({ min: 0, len: 1440, ch: 'sky', title: 'ねこの寝返り', note: '10分おき。背中の町が、まるごと引っこします', href: `${base}gallery/neko-no-ue/`, mark: ymd === '2026-12-26' ? '新' : undefined, pick: ymd === '2026-12-26' });

  // The cinema of 「映画」 (/eiga/) never stops; what is on at eight in the evening is worked out as the cinema does it.
  const { films } = guide;
  if (films?.length) out.push({ min: 0, len: 1440, ch: 'read', title: '町の映画館、終日上映', note: `4分おきに次の1本。夜8時ちょうどは「${films[Math.floor((start + 20 * 3600) / FILM_SLOT) % films.length]}」`, href: `${base}eiga/` });

  if (FULL_MOONS.includes(ymd)) out.push({ min: at(17), len: 420, ch: 'sky', title: '今夜は満月', note: 'これは、ほんとうの空の話。晴れていたら、外で', pick: true, pic: 'moon' });
  if (ymd === '2026-12-30') out.push({ min: at(9), len: 360, ch: 'sky', title: '銀行の窓口は、年内はこの日まで', note: 'お年玉の新札は何枚いる？', href: `${base}tools/otoshidama/`, pick: true, pic: 'bank' });
  if (ymd === '2026-12-31') out.push({ min: at(23, 45), len: 15, ch: 'play', title: 'みんなでつく除夜の鐘', note: '1人1回から。あなたの1回で、だれかの煩悩が消える', href: `${base}kane/`, pick: true, pic: 'bell' });
  // The last of the 1,036,800 falls with the year (public/art/domino/line.js).
  if (ymd === '2026-12-31') out.push({ min: at(23, 30), len: 30, ch: 'sky', title: 'ドミノの列が、終わりに近づく', note: '4日間たおれつづけた103万6800枚。さいごの1枚が、0時ちょうどに鐘を鳴らす', href: `${base}gallery/domino/`, mark: '終' });
  // The road at the top of the home page (toshikoshi.ts).
  if (ymd === '2026-12-31') out.push({ min: at(23, 59), len: 1, ch: 'play', title: '町ごと跳ぶ', note: '年が変わる瞬間、だれも地球にいないように。トップの雪の道で', href: base, pick: true, mark: '生' });
  // さいごの1分 (src/lib/saigo) runs by itself every night; the table names it from the day it was made.
  if (ymd >= '2026-12-28') {
    const eve = ymd.endsWith('-12-31');
    out.push({ min: at(23, 59), len: 1, ch: 'play', title: eve ? `${ymd.slice(0, 4)}年さいごの1分` : 'きょうさいごの1分', note: eve ? '声に出して' : ymd === '2026-12-28' ? '60から0まで、作品の中の本当の数字で数える' : undefined, href: `${base}machi/saigo-no-1pun/`, mark: ymd === '2026-12-28' ? '新' : undefined, pick: ymd === '2026-12-28' });
  }
  // Kiritimati turns at 19:00 Japan time (orderOf in shinnen.ts).
  if (ymd === '2026-12-31') out.push({ min: at(19), len: 300, ch: 'sky', title: '世界でいちばん早い2027年', note: 'キリスィマスィ島から順に年が明ける。日本はその5時間後', href: `${base}tools/shinnen/`, pick: true });
  // First light reaches Minamitorishima at 5:27 and Yonaguni at 7:31 (morningOf in hinode.ts).
  if (ymd === '2027-01-01') out.push({ min: at(5, 27), len: 125, ch: 'sky', title: '初日の出が、日本を通りすぎる', note: '南鳥島から与那国島まで2時間。いまどこまで来たかを地図で', href: `${base}tools/hatsuhinode/`, pick: true, pic: 'sunrise', mark: '生' });
  if (ymd === '2026-12-24') out.push({ min: 0, len: 2880, ch: 'play', title: '歩いてとどくクリスマスカード', note: 'かいた羊が本当に歩いてとどける。すぐに着くのは、きょうとあす', href: `${base}tools/aruku-nenga/?sugu`, pick: true, mark: '新' });
  if (ymd === '2027-01-01') out.push({ min: 0, len: 60, ch: 'play', title: '年賀状が、いっせいに着く', note: '夜どおし歩いてきた羊たちがそれぞれの戸口に', href: `${base}tools/aruku-nenga/`, pick: true, mark: '生' });
  if (ymd === '2027-01-01') out.push({ min: 0, len: 1440, ch: 'sky', title: '2027年、ひつじ年', note: '羊2027匹の中から、1匹をさがす年賀状', href: `${base}tools/nenga/`, pick: true });

  // くまの夢 is not named before the day before it opens, when only the first morning shows, without a way in.
  if (ymd >= BEAR_FIRST && ymd <= BEAR_LAST && today >= dayAfter(BEAR_FIRST, -1) && (today >= BEAR_FIRST || ymd === BEAR_FIRST)) {
    const bear = { min: 0, len: 1440, ch: 'play' as const, href: today >= BEAR_FIRST ? `${base}kuma/` : undefined };
    if (ymd === BEAR_LAST) out.push({ ...bear, title: 'くま、起きる', note: '10日ぶんの夢をぜんぶ読めます', mark: '終', pick: true });
    else if (ymd === BEAR_FIRST) out.push({ ...bear, title: 'くまの夢', note: '枕元に1つ置くと、あしたの朝の夢に出てくる', mark: '新', pick: true });
    else out.push({ ...bear, title: 'くまの夢', note: 'きのう置かれた物が夢になっています' });
  }
  return out.toSorted((a, b) => a.min - b.min || Number(!!b.pick) - Number(!!a.pick));
}

/** The large ones above a day: each title once, at its first time that is not over. */
export function picksOf(shows: readonly Show[], from = 0): Show[] {
  const titles = new Set<string>();
  return shows.filter((s) => {
    if (!s.pick || s.min + s.len <= from || titles.has(s.title)) return false;
    titles.add(s.title);
    return true;
  });
}

/** The programme of the day: the one that gets the photograph. */
export function topOf(picks: readonly Show[]): Show | undefined {
  for (const id of PICS) {
    const show = picks.find((s) => s.pic === id);
    if (show) return show;
  }
  return undefined;
}

/** What the radio is sending at `ms`. */
export const onAir = (ms: number): { title: string; corner: string } => slotOf(slotNumber(ms / 1000));
/** The next `count` things that begin after `ms`, over midnight: what one opens a television page for. */
export function nextOf(ms: number, guide: Guide, count: number): { show: Show; wait: number; again: boolean }[] {
  const now = nowIn(ms);
  const out: { show: Show; wait: number; again: boolean }[] = [];
  for (let i = 0; i < 2 && out.length < count; i++) {
    const said = new Set<string>();
    for (const show of showsOf(shiftYmd(now.ymd, i), guide, now.ymd)) {
      const wait = i * 1440 + show.min - now.min;
      if (wait <= 0 || show.len >= 1440 || out.length >= count) continue;
      out.push({ show, wait, again: !!show.again && said.has(show.title) });
      said.add(show.title);
    }
  }
  return out;
}

/** The next things to look forward to, over midnight: not those already open. */
export function comingUp(ms: number, guide: Guide, count: number): { ymd: string; show: Show }[] {
  const now = nowIn(ms);
  const out: { ymd: string; show: Show }[] = [];
  const titles = new Set<string>();
  for (let i = 0; i < 3 && out.length < count; i++) {
    const ymd = shiftYmd(now.ymd, i);
    for (const show of showsOf(ymd, guide, now.ymd)) {
      if (!show.pick || titles.has(show.title) || (i === 0 && show.min <= now.min)) continue;
      titles.add(show.title);
      out.push({ ymd, show });
    }
  }
  return out.slice(0, count);
}

const SKY: Record<Sky, string> = { clear: '晴れ', cloud: 'くもり', rain: '雨', snow: '雪', fog: '霧', wind: '風' };
/** The town's weather as the hut on the radio will read it. */
export const skiesOf = (ymd: string): { name: string; sky: string }[] =>
  [['朝', 6], ['昼', 12], ['夕方', 18], ['夜', 21]].map(([name, h]) => ({ name: String(name), sky: SKY[skyAt(midnight(ymd) + Number(h) * 3600)] }));

/** A sentence for the head of the day, the way a television page boasts. */
const BOASTS = [
  'きょうも24時間、休みなし。', '見のがしても、だれも怒りません。', '全部見ると、寝られません。', '裏番組はありません。', '受信料はいただきません。',
] as const;
export const boastOf = (ymd: string): string => BOASTS[Math.floor(mulberry(midnight(ymd) / 86_400)() * BOASTS.length)];

export const clock = (min: number): string => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
