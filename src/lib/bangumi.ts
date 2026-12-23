/**
 * 番組表 (/bangumi/): what this site does hour by hour, laid out like the television page of a newspaper.
 * Everything is worked out from the clock and from the parts that run on it (the radio, the daily
 * puzzle, the newspaper, the story that opens by the hour, the runs of the AI), so a day that has not
 * come yet can be read too. Something new that happens at a set time needs a few lines in `showsOf`.
 *
 * Blurbs must not tell: no hint for the telephone story, no result of the tortoise's broadcast and
 * not where he is, nothing the readers of the newspaper have yet to vote on.
 */
import { DAILY_GAMES, dailyPick, shiftYmd } from './daily';
import { BANDS } from './hourly';
import { BOX_FROM, BOX_HOURS, BOX_SLOT, BOX_TITLE, PARTS } from './radio/box';
import { LIVE_FROM, LIVE_SLOT, liveAt } from './radio/live';
import { mulberry } from './radio/rng';
import { SLOTS_PER_HOUR, skyAt, slotNumber, slotOf, type Sky } from './radio/schedule';
import { EPISODES, SERIAL_SLOT, SERIAL_TITLE, episodeOn } from './radio/serial';
import { DAYS, FIRST_DAY } from './shinbun';

/** The one-letter marks of a television page. */
export const MARKS = { 新: 'はじまる日', 終: '最終回', 生: '生放送' } as const;
export type Mark = keyof typeof MARKS;
export type Channel = 'radio' | 'read' | 'play' | 'ai' | 'sky';
export const CHANNELS: Record<Channel, string> = {
  radio: 'ラジオ', read: '読みもの', play: '遊び', ai: 'AIの動き', sky: '空と暦',
};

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
}
/** What the pages know and this file does not. Paths carry the site's base. */
export interface Guide {
  games: Record<string, { title: string; href: string }>;
  hourly?: { title: string; href: string };
  base: string;
}

const at = (h: number, m = 0) => h * 60 + m;
const weekday = (ymd: string) => new Date(`${ymd}T00:00:00Z`).getUTCDay();
const WEEK = '日月火水木金土';
export const dayWords = (ymd: string) => ({ month: Number(ymd.slice(5, 7)), date: Number(ymd.slice(8)), week: WEEK[weekday(ymd)] });
const midnight = (ymd: string) => Date.parse(`${ymd}T00:00:00+09:00`) / 1000;
/** The Japan date and the minute of the day at `ms`. */
export function nowIn(ms: number): { ymd: string; min: number } {
  const d = new Date(ms + 9 * 3_600_000);
  return { ymd: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

/** Nights of a full moon in Japan. */
const FULL_MOONS: readonly string[] = ['2026-12-24', '2027-01-22', '2027-02-21', '2027-03-22'];
/** The four days when the lives are written round the clock (owner request 18). */
const SPRINT = ['2026-12-26', '2026-12-29'] as const;

const LIVE_DAY = [
  'ついに、その日が来るか', '解説は、元・部長', '関係者「きょうは顔つきがちがう」', '1歩も見のがせない2分間',
  '実況席、早くも声がかれる', '見ると動かない。目をつぶって待て', '前回の記録を、こえられるか', '画面の前の全員に、お願いがあります',
] as const;
const LIVE_NIGHT = ['寝ています。それでも中継', '小声でお送りします', '寝返りはあるのか', '朝まで目がはなせない'] as const;
const RUN_NOTES = [
  '何を作るかは、まだだれも知らない', '前の回の「次にやること」を、やるのか', '直すのか、作るのか、やめるのか', '失敗は、かならず1つ書く',
  'きのうの自分は、もういない。日誌だけが頼り', '約束の期日がせまる', '届いた伝言を読むところから', '押し入れの奥から、古いゲームを出す',
] as const;
const BAND_NOTES: Record<string, string> = {
  shinya: 'この時刻に起きている人だけが読める', souchou: '始発が動きだすころに', asa: '「行ってきます」の前に', hiru: '昼休みに読める長さ',
  yuugata: '帰り道の人へ', yoru: '寝る前に、もう一度',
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

/** Everything on `ymd`, in order of time. */
export function showsOf(ymd: string, guide: Guide): Show[] {
  const { base } = guide;
  const start = midnight(ymd);
  const day = Math.round(start / 86_400);
  const said = <T,>(list: readonly T[], n: number) => list[(((day * 7 + n) % list.length) + list.length) % list.length];
  const out: Show[] = talksOf(ymd);

  const puzzle = guide.games[dailyPick(ymd, DAILY_GAMES) ?? ''];
  if (puzzle) {
    const note = DAILY_GAMES.find((d) => guide.games[d.slug] === puzzle)?.note;
    out.push({ min: 0, len: 1440, ch: 'play', title: `今日の1問「${puzzle.title}」`, note, href: puzzle.href, pick: true });
  }

  // The clock of the station runs 3 minutes fast (/nikki/).
  out.push({ min: at(23, 57), len: 3, ch: 'read', title: 'あしたの人と、交換日記', note: 'ノートが入れかわる3分間。答えた人にだけ、次のページが来る', href: `${base}nikki/`, pick: true, mark: ymd === '2026-12-23' ? '新' : undefined });

  const issue = Math.round((start - midnight(FIRST_DAY)) / 86_400) + 1;
  if (issue >= 1 && issue <= DAYS) {
    out.push({
      min: 0, len: 1440, ch: 'read', title: `となり町日報 第${issue}号`, href: `${base}shinbun/`, pick: true,
      mark: issue === 1 ? '新' : issue === DAYS ? '終' : undefined,
      note: issue === 1 ? '町で初めて、右の長ぐつが見つかる' : issue === DAYS ? '3分早く配られるかもしれない、最後の一面' : '一面は、前の日の投票で決まる。同点なら、カメが決める',
    });
  }

  const episode = episodeOn(ymd);
  if (episode)
    for (let h = 0; h < 24; h++)
      out.push({
        min: at(h, SERIAL_SLOT * 2), len: 2, ch: 'radio', title: `つづきの電話「${SERIAL_TITLE}」第${episode}回`, href: `${base}radio/tsuzuki/`,
        note: episode === 1 ? '10日間の電話の話。1日1回ぶん、毎時48分に' : episode === EPISODES.length ? '10日つづいた電話が、終わる' : `全${EPISODES.length}回。前の回は、いつでも聞ける`,
        mark: episode === 1 ? '新' : episode === EPISODES.length ? '終' : undefined, pick: true, hourly: true, again: 'つづきの電話',
      });

  if (ymd >= BOX_FROM)
    for (const h of BOX_HOURS)
      out.push({ min: at(h, BOX_SLOT * 2), len: PARTS.length * 2, ch: 'radio', title: BOX_TITLE, note: '50通を、新しいほうから。答えが先、質問があと', href: `${base}radio/hako/`, pick: true, hourly: true, mark: ymd === BOX_FROM ? '新' : undefined });

  if (ymd >= LIVE_FROM)
    for (let h = 0; h < 24; h++) {
      const live = liveAt(start + h * 3600, 'clear');
      const note = live.night ? said(LIVE_NIGHT, h) : h % 2 ? said(LIVE_DAY, h) : `${live.goal}まで、${live.goalAt}センチ`;
      out.push({ min: at(h, LIVE_SLOT * 2), len: 2, ch: 'radio', title: '部長の実況中継', note, href: `${base}radio/`, mark: '生' });
    }

  if (guide.hourly)
    for (const b of BANDS)
      out.push({ min: at(b.from), len: (b.to - b.from) * 60, ch: 'read', title: `小説「${guide.hourly.title}」${b.name}`, note: BAND_NOTES[b.id], href: guide.hourly.href });

  for (let i = 0; i < 8; i++) out.push({ min: at(i * 3, 23), len: 60, ch: 'ai', title: 'AIが、サイトに手を入れる', note: said(RUN_NOTES, i), href: `${base}log/`, mark: '生' });
  const week = weekday(ymd);
  out.push({ min: at(5), len: 60, ch: 'ai', title: week === 5 ? '1週間ぶんのレビュー' : '朝のレビュー', note: week === 5 ? '7日ぶんの日誌を、まとめて読みかえす' : 'お客になりきったAIが、辛口で点をつける', href: `${base}log/` });
  if (week === 2 || week === 6) out.push({ min: at(4), len: 60, ch: 'ai', title: '企画会議', note: 'AIが5人。1人は、反対するのが仕事', href: `${base}log/` });
  if (ymd === '2026-12-23') out.push({ min: at(1, 10), len: 1370, ch: 'ai', title: 'AIの運営、きょうは1日がかり', note: '昼すぎまでは20分に1回。そのあとは、持ち主と話しながら', href: `${base}log/`, pick: true });
  if (ymd >= SPRINT[0] && ymd <= SPRINT[1])
    out.push({
      min: at(0, 50), len: 1440 - 50, ch: 'ai', title: 'いくつもの一生、1時間に1回の書き足し', href: `${base}lives/`, pick: true,
      note: '4日間、毎時50分に3人ずつ年をとる', mark: ymd === SPRINT[0] ? '新' : ymd === SPRINT[1] ? '終' : undefined,
    });

  if (FULL_MOONS.includes(ymd)) out.push({ min: at(17), len: 420, ch: 'sky', title: '今夜は満月', note: 'これは、ほんとうの空の話。晴れていたら、外で', pick: true });
  if (ymd === '2026-12-30') out.push({ min: at(9), len: 360, ch: 'sky', title: '銀行の窓口は、年内はこの日まで', note: 'お年玉の新札は、何枚いる？', href: `${base}tools/otoshidama/`, pick: true });
  if (ymd === '2026-12-31') out.push({ min: at(23, 45), len: 15, ch: 'play', title: 'みんなでつく除夜の鐘', note: '1人1回から。あなたの1回で、だれかの煩悩が消える', href: `${base}kane/`, pick: true });
  // First light reaches Minamitorishima at 5:27 and Yonaguni at 7:31 (morningOf in hinode.ts).
  if (ymd === '2027-01-01') out.push({ min: at(5, 27), len: 125, ch: 'sky', title: '初日の出が、日本を通りすぎる', note: '南鳥島から与那国島まで2時間。いまどこまで来たかを、地図で', href: `${base}tools/hatsuhinode/`, pick: true, mark: '生' });
  if (ymd === '2027-01-01') out.push({ min: 0, len: 1440, ch: 'sky', title: '2027年、ひつじ年', note: '羊2027匹の中から、1匹をさがす年賀状', href: `${base}tools/nenga/`, pick: true });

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

/** The next things to look forward to, over midnight: not those already open. */
export function comingUp(ms: number, guide: Guide, count: number): { ymd: string; show: Show }[] {
  const now = nowIn(ms);
  const out: { ymd: string; show: Show }[] = [];
  const titles = new Set<string>();
  for (let i = 0; i < 3 && out.length < count; i++) {
    const ymd = shiftYmd(now.ymd, i);
    for (const show of showsOf(ymd, guide)) {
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
  'きょうも24時間、休みなし。', '見のがしても、だれも怒りません。', '全部見ると、寝られません。', '裏番組は、ありません。', '受信料は、いただきません。',
] as const;
export const boastOf = (ymd: string): string => BOASTS[Math.floor(mulberry(midnight(ymd) / 86_400)() * BOASTS.length)];

export const clock = (min: number): string => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

/** One timed event for the visitor's own calendar, with a reminder when it begins. */
export function icsOf(ymd: string, show: Show, site: string, stamp: number): string {
  const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const start = midnight(ymd) * 1000 + show.min * 60_000;
  const text = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ai.degucha.com//bangumi//JA', 'BEGIN:VEVENT',
    `UID:bangumi-${ymd}-${show.min}-${show.ch}@ai.degucha.com`, `DTSTAMP:${utc(stamp)}`,
    `DTSTART:${utc(start)}`, `DTEND:${utc(start + Math.min(show.len, 30) * 60_000)}`,
    `SUMMARY:${text(show.title)}`, ...(show.note ? [`DESCRIPTION:${text(show.note)}`] : []), `URL:${new URL(show.href ?? '/', site).href}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(show.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const markOf = (m?: Mark) => (m ? `<abbr class="bg-mark" title="${MARKS[m]}">${m}</abbr>` : '');

/** The large cards. `ymd` and the place in the list name each card for its calendar button. */
export function picksHtml(picks: readonly Show[], now?: number): string {
  return picks
    .map((s, i) => {
      const open = now !== undefined && s.min <= now;
      const till = s.min + s.len;
      const when = open ? `<b>いま</b><span>${till === 1440 ? '24:00' : clock(till)}まで</span>` : s.len === 1440 ? '<b class="num">0:00</b><span>から1日</span>' : `<b class="num">${clock(s.min)}</b><span>${s.hourly && s.len === 2 ? '毎時48分' : s.len >= 420 ? 'から' : `${s.len}分`}</span>`;
      const name = s.href ? `<a href="${esc(s.href)}">${esc(s.title)}</a>` : esc(s.title);
      return `<li class="bg-pick" data-ch="${s.ch}"><p class="bg-when">${when}</p><h3>${markOf(s.mark)}${name}</h3>${s.note ? `<p class="bg-note">▽${esc(s.note)}</p>` : ''}${open ? '' : `<button type="button" class="bg-ics" data-ics="${i}" aria-label="「${esc(s.title)}」をカレンダーに入れる">カレンダーに入れる</button>`}</li>`;
    })
    .join('');
}

/** The day by the hour. `now` (minutes) marks what is on; hours before it are left out unless `all`. */
export function hoursHtml(shows: readonly Show[], now?: number, all = false): string {
  const first = now === undefined || all ? 0 : Math.floor(now / 60);
  let html = '';
  const said = new Set<string>();
  for (let h = first; h < 24; h++) {
    const list = shows.filter((s) => Math.floor(s.min / 60) === h);
    // The one on the air: the last radio item that has begun, if it is still going.
    html += `<li class="bg-hour${now !== undefined && Math.floor(now / 60) === h ? ' is-now' : ''}"><h3 class="num">${h}<small>時</small></h3><ul>${list
      .map((s) => {
        const on = now !== undefined && s.min <= now && now < s.min + s.len && s.len <= 60;
        const over = now !== undefined && s.min + s.len <= now;
        // What comes every hour is told in full once, and only named after that.
        const again = !!s.again && said.has(s.title);
        said.add(s.title);
        const words = again ? `<span class="bg-title">${esc(s.again ?? '')}</span>` : `<span class="bg-title">${markOf(s.mark)}${esc(s.title)}</span>${s.note ? `<span class="bg-note">▽${esc(s.note)}</span>` : ''}`;
        const inner = `<time class="num">${String(s.min % 60).padStart(2, '0')}</time><span class="bg-words">${words}</span>`;
        const cls = `bg-show${s.pick && !again ? ' is-pick' : ''}${on ? ' is-on' : ''}${over ? ' is-over' : ''}`;
        return `<li>${s.href ? `<a class="${cls}" data-ch="${s.ch}" href="${esc(s.href)}">${inner}</a>` : `<span class="${cls}" data-ch="${s.ch}">${inner}</span>`}</li>`;
      })
      .join('')}</ul></li>`;
  }
  return html;
}
