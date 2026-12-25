/**
 * あけましておめでとうは何時に送る？ (/tools/shinnen/): when the new year begins in places round the
 * world, what one says there, and the earth seen from above the north pole. Every instant comes from
 * the time zone of the place (Intl), never from a written offset.
 */

export type Lang =
  | 'ja' | 'en' | 'zh' | 'zht' | 'ko' | 'fr' | 'es' | 'pt' | 'de' | 'it' | 'nl' | 'pl' | 'sv' | 'fi' | 'el' | 'tr' | 'ru' | 'uk' | 'uz'
  | 'ar' | 'hi' | 'ur' | 'bn' | 'th' | 'vi' | 'id' | 'tl' | 'sw' | 'haw' | 'sm' | 'mi';

export interface Greeting {
  /** The language, in Japanese. */
  name: string;
  /** For the `lang` attribute. */
  code: string;
  text: string;
  /** In katakana, as near as katakana gets. */
  reading: string;
  rtl?: boolean;
}

export const LANGS: Record<Lang, Greeting> = {
  ja: { name: '日本語', code: 'ja', text: 'あけましておめでとうございます', reading: 'あけましておめでとうございます' },
  en: { name: '英語', code: 'en', text: 'Happy New Year', reading: 'ハッピー ニュー イヤー' },
  zh: { name: '中国語', code: 'zh-CN', text: '新年快乐', reading: 'シンニエン クアイラー' },
  zht: { name: '中国語', code: 'zh-TW', text: '新年快樂', reading: 'シンニエン クアイラー' },
  ko: { name: '韓国語', code: 'ko', text: '새해 복 많이 받으세요', reading: 'セヘ ボク マニ パドゥセヨ' },
  fr: { name: 'フランス語', code: 'fr', text: 'Bonne année', reading: 'ボナネ' },
  es: { name: 'スペイン語', code: 'es', text: 'Feliz año nuevo', reading: 'フェリス アニョ ヌエボ' },
  pt: { name: 'ポルトガル語', code: 'pt', text: 'Feliz ano novo', reading: 'フェリス アノ ノヴォ' },
  de: { name: 'ドイツ語', code: 'de', text: 'Frohes neues Jahr', reading: 'フローエス ノイエス ヤール' },
  it: { name: 'イタリア語', code: 'it', text: 'Buon anno', reading: 'ブオン アンノ' },
  nl: { name: 'オランダ語', code: 'nl', text: 'Gelukkig nieuwjaar', reading: 'ヘリュッケフ ニーウヤール' },
  pl: { name: 'ポーランド語', code: 'pl', text: 'Szczęśliwego Nowego Roku', reading: 'シュチェンシリヴェゴ ノヴェゴ ロク' },
  sv: { name: 'スウェーデン語', code: 'sv', text: 'Gott nytt år', reading: 'ゴット ニット オール' },
  fi: { name: 'フィンランド語', code: 'fi', text: 'Hyvää uutta vuotta', reading: 'ヒュヴァー ウーッタ ヴオッタ' },
  el: { name: 'ギリシャ語', code: 'el', text: 'Καλή χρονιά', reading: 'カリ フロニャ' },
  tr: { name: 'トルコ語', code: 'tr', text: 'Mutlu yıllar', reading: 'ムトゥル ユッラル' },
  ru: { name: 'ロシア語', code: 'ru', text: 'С Новым годом', reading: 'ス ノーヴィム ゴーダム' },
  uk: { name: 'ウクライナ語', code: 'uk', text: 'З Новим роком', reading: 'ズ ノヴィーム ローコム' },
  uz: { name: 'ウズベク語', code: 'uz', text: 'Yangi yilingiz bilan', reading: 'ヤンギ イリンギズ ビラン' },
  ar: { name: 'アラビア語', code: 'ar', text: 'كل عام وأنتم بخير', reading: 'クッル アーム ワ アントゥム ビハイル', rtl: true },
  hi: { name: 'ヒンディー語', code: 'hi', text: 'नया साल मुबारक', reading: 'ナヤー サール ムバーラク' },
  ur: { name: 'ウルドゥー語', code: 'ur', text: 'نیا سال مبارک', reading: 'ナヤー サール ムバーラク', rtl: true },
  bn: { name: 'ベンガル語', code: 'bn', text: 'শুভ নববর্ষ', reading: 'シュボ ノボボルショ' },
  th: { name: 'タイ語', code: 'th', text: 'สวัสดีปีใหม่', reading: 'サワッディー ピーマイ' },
  vi: { name: 'ベトナム語', code: 'vi', text: 'Chúc mừng năm mới', reading: 'チュック ムン ナム モイ' },
  id: { name: 'インドネシア語', code: 'id', text: 'Selamat tahun baru', reading: 'スラマッ タフン バル' },
  tl: { name: 'フィリピノ語', code: 'fil', text: 'Manigong Bagong Taon', reading: 'マニゴン バーゴン タオン' },
  sw: { name: 'スワヒリ語', code: 'sw', text: 'Heri ya mwaka mpya', reading: 'ヘリ ヤ ムワカ ムピャ' },
  haw: { name: 'ハワイ語', code: 'haw', text: 'Hauʻoli Makahiki Hou', reading: 'ハウオリ マカヒキ ホウ' },
  sm: { name: 'サモア語', code: 'sm', text: 'Manuia le tausaga fou', reading: 'マヌイア レ タウサンガ フォウ' },
  mi: { name: 'マオリ語', code: 'mi', text: 'Ngā mihi o te tau hou', reading: 'ンガー ミヒ オ テ タウ ホウ' },
};

export const REGIONS = ['アジア', 'オセアニアと太平洋', 'ヨーロッパ', 'アフリカ', '北アメリカ', '中南米'] as const;

export interface Place {
  id: string;
  name: string;
  tz: string;
  lat: number;
  lon: number;
  lang: Lang;
  region: (typeof REGIONS)[number];
  /** Lower is better known: gets its name on the disc first, and speaks for those that turn with it. */
  rank?: number;
  /** A neutral word where another day is the large one (25 letters at most). */
  note?: string;
}

const [AS, OC, EU, AF, NA, SA] = REGIONS;
type Row = [string, string, string, number, number, Lang, Place['region'], number?, string?];
const LUNAR = 'いちばん大きな祝いは旧正月です';

const ROWS: Row[] = [
  ['kiritimati', 'キリスィマスィ島', 'Pacific/Kiritimati', 1.9, -157.4, 'en', OC, 9],
  ['chatham', 'チャタム諸島', 'Pacific/Chatham', -43.9, -176.5, 'en', OC, 30],
  ['auckland', 'オークランド', 'Pacific/Auckland', -36.8, 174.8, 'en', OC, 8],
  ['wellington', 'ウェリントン', 'Pacific/Auckland', -41.3, 174.8, 'mi', OC, 40],
  ['apia', 'サモア', 'Pacific/Apia', -13.8, -171.8, 'sm', OC, 14],
  ['nukualofa', 'トンガ', 'Pacific/Tongatapu', -21.1, -175.2, 'en', OC, 35],
  ['suva', 'フィジー', 'Pacific/Fiji', -18.1, 178.4, 'en', OC, 30],
  ['kamchatka', 'カムチャツカ', 'Asia/Kamchatka', 53.0, 158.6, 'ru', AS, 25],
  ['noumea', 'ヌメア', 'Pacific/Noumea', -22.3, 166.5, 'fr', OC, 35],
  ['sydney', 'シドニー', 'Australia/Sydney', -33.9, 151.2, 'en', OC, 2],
  ['melbourne', 'メルボルン', 'Australia/Melbourne', -37.8, 145.0, 'en', OC, 30],
  ['adelaide', 'アデレード', 'Australia/Adelaide', -34.9, 138.6, 'en', OC, 40],
  ['brisbane', 'ブリスベン', 'Australia/Brisbane', -27.5, 153.0, 'en', OC, 30],
  ['guam', 'グアム', 'Pacific/Guam', 13.5, 144.8, 'en', OC, 20],
  ['darwin', 'ダーウィン', 'Australia/Darwin', -12.5, 130.8, 'en', OC, 40],
  ['tokyo', '東京', 'Asia/Tokyo', 35.7, 139.7, 'ja', AS, 1],
  ['sapporo', '札幌', 'Asia/Tokyo', 43.1, 141.4, 'ja', AS, 45],
  ['naha', '那覇', 'Asia/Tokyo', 26.2, 127.7, 'ja', AS, 45],
  ['seoul', 'ソウル', 'Asia/Seoul', 37.6, 127.0, 'ko', AS, 12, '旧正月も大きな祝日です'],
  ['beijing', '北京', 'Asia/Shanghai', 39.9, 116.4, 'zh', AS, 3, LUNAR],
  ['shanghai', '上海', 'Asia/Shanghai', 31.2, 121.5, 'zh', AS, 30, LUNAR],
  ['kashgar', 'カシュガル', 'Asia/Shanghai', 39.5, 76.0, 'zh', AS, 30, '時計は北京と同じ時刻です'],
  ['taipei', '台北', 'Asia/Taipei', 25.0, 121.5, 'zht', AS, 20, LUNAR],
  ['hongkong', '香港', 'Asia/Hong_Kong', 22.3, 114.2, 'en', AS, 25, LUNAR],
  ['manila', 'マニラ', 'Asia/Manila', 14.6, 121.0, 'tl', AS, 20],
  ['singapore', 'シンガポール', 'Asia/Singapore', 1.35, 103.8, 'en', AS, 15],
  ['perth', 'パース', 'Australia/Perth', -31.95, 115.9, 'en', OC, 30],
  ['bangkok', 'バンコク', 'Asia/Bangkok', 13.8, 100.5, 'th', AS, 13, '4月の水かけ祭りも新年です'],
  ['hanoi', 'ハノイ', 'Asia/Ho_Chi_Minh', 21.0, 105.8, 'vi', AS, 25, LUNAR],
  ['jakarta', 'ジャカルタ', 'Asia/Jakarta', -6.2, 106.8, 'id', AS, 18],
  ['dhaka', 'ダッカ', 'Asia/Dhaka', 23.8, 90.4, 'bn', AS, 30, 'ベンガル暦の新年は4月です'],
  ['delhi', 'デリー', 'Asia/Kolkata', 28.6, 77.2, 'hi', AS, 5],
  ['mumbai', 'ムンバイ', 'Asia/Kolkata', 19.1, 72.9, 'hi', AS, 30],
  ['karachi', 'カラチ', 'Asia/Karachi', 24.9, 67.0, 'ur', AS, 25],
  ['tashkent', 'タシケント', 'Asia/Tashkent', 41.3, 69.3, 'uz', AS, 30],
  ['dubai', 'ドバイ', 'Asia/Dubai', 25.2, 55.3, 'ar', AS, 7],
  ['riyadh', 'リヤド', 'Asia/Riyadh', 24.7, 46.7, 'ar', AS, 35],
  ['moscow', 'モスクワ', 'Europe/Moscow', 55.8, 37.6, 'ru', EU, 6],
  ['nairobi', 'ナイロビ', 'Africa/Nairobi', -1.3, 36.8, 'sw', AF, 16],
  ['istanbul', 'イスタンブール', 'Europe/Istanbul', 41.0, 29.0, 'tr', EU, 22],
  ['helsinki', 'ヘルシンキ', 'Europe/Helsinki', 60.2, 24.9, 'fi', EU, 35],
  ['kyiv', 'キーウ', 'Europe/Kyiv', 50.45, 30.5, 'uk', EU, 30],
  ['athens', 'アテネ', 'Europe/Athens', 38.0, 23.7, 'el', EU, 25],
  ['cairo', 'カイロ', 'Africa/Cairo', 30.0, 31.2, 'ar', AF, 11],
  ['capetown', 'ケープタウン', 'Africa/Johannesburg', -33.9, 18.4, 'en', AF, 15],
  ['stockholm', 'ストックホルム', 'Europe/Stockholm', 59.3, 18.1, 'sv', EU, 35],
  ['warsaw', 'ワルシャワ', 'Europe/Warsaw', 52.2, 21.0, 'pl', EU, 35],
  ['berlin', 'ベルリン', 'Europe/Berlin', 52.5, 13.4, 'de', EU, 20],
  ['rome', 'ローマ', 'Europe/Rome', 41.9, 12.5, 'it', EU, 18],
  ['amsterdam', 'アムステルダム', 'Europe/Amsterdam', 52.4, 4.9, 'nl', EU, 35],
  ['paris', 'パリ', 'Europe/Paris', 48.9, 2.35, 'fr', EU, 4],
  ['madrid', 'マドリード', 'Europe/Madrid', 40.4, -3.7, 'es', EU, 25],
  ['lagos', 'ラゴス', 'Africa/Lagos', 6.5, 3.4, 'en', AF, 20],
  ['london', 'ロンドン', 'Europe/London', 51.5, -0.1, 'en', EU, 3],
  ['lisbon', 'リスボン', 'Europe/Lisbon', 38.7, -9.1, 'pt', EU, 30],
  ['dakar', 'ダカール', 'Africa/Dakar', 14.7, -17.4, 'fr', AF, 30],
  ['praia', 'カーボベルデ', 'Atlantic/Cape_Verde', 14.9, -23.5, 'pt', AF, 35],
  ['saopaulo', 'サンパウロ', 'America/Sao_Paulo', -23.5, -46.6, 'pt', SA, 7],
  ['buenosaires', 'ブエノスアイレス', 'America/Argentina/Buenos_Aires', -34.6, -58.4, 'es', SA, 17],
  ['santiago', 'サンティアゴ', 'America/Santiago', -33.45, -70.7, 'es', SA, 30],
  ['halifax', 'ハリファックス', 'America/Halifax', 44.6, -63.6, 'en', NA, 35],
  ['caracas', 'カラカス', 'America/Caracas', 10.5, -66.9, 'es', SA, 35],
  ['newyork', 'ニューヨーク', 'America/New_York', 40.7, -74.0, 'en', NA, 1],
  ['toronto', 'トロント', 'America/Toronto', 43.7, -79.4, 'en', NA, 35],
  ['lima', 'リマ', 'America/Lima', -12.0, -77.0, 'es', SA, 25],
  ['havana', 'ハバナ', 'America/Havana', 23.1, -82.4, 'es', SA, 35],
  ['mexico', 'メキシコシティ', 'America/Mexico_City', 19.4, -99.1, 'es', NA, 12],
  ['chicago', 'シカゴ', 'America/Chicago', 41.9, -87.6, 'en', NA, 25],
  ['denver', 'デンバー', 'America/Denver', 39.7, -105.0, 'en', NA, 35],
  ['losangeles', 'ロサンゼルス', 'America/Los_Angeles', 34.05, -118.2, 'en', NA, 4],
  ['vancouver', 'バンクーバー', 'America/Vancouver', 49.3, -123.1, 'en', NA, 22],
  ['anchorage', 'アンカレジ', 'America/Anchorage', 61.2, -149.9, 'en', NA, 25],
  ['honolulu', 'ホノルル', 'Pacific/Honolulu', 21.3, -157.85, 'haw', OC, 5],
  ['papeete', 'タヒチ', 'Pacific/Tahiti', -17.5, -149.6, 'fr', OC, 20],
  ['niue', 'ニウエ', 'Pacific/Niue', -19.05, -169.9, 'en', OC, 40],
  ['pagopago', 'サモア(米領)', 'Pacific/Pago_Pago', -14.3, -170.7, 'sm', OC, 12],
];

export const PLACES: readonly Place[] = ROWS.map(([id, name, tz, lat, lon, lang, region, rank = 50, note]) => ({ id, name, tz, lat, lon, lang, region, rank, note }));
export const placeOf = (id: string) => PLACES.find((p) => p.id === id);

const HOUR = 3_600_000;
const formats = new Map<string, Intl.DateTimeFormat>();

/** How far the clock of `tz` is ahead of UTC at `ms`. */
export function offsetAt(tz: string, ms: number): number {
  let f = formats.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    formats.set(tz, f);
  }
  const part: Record<string, number> = {};
  for (const { type, value } of f.formatToParts(ms)) part[type] = Number(value);
  const local = Date.UTC(part.year!, part.month! - 1, part.day, part.hour, part.minute, part.second);
  return local - Math.floor(ms / 1000) * 1000;
}

/** The instant at which the clocks of `tz` show 1 January `year`, 0:00. */
export function turnsAt(year: number, tz: string): number {
  const wall = Date.UTC(year, 0, 1);
  const first = wall - offsetAt(tz, wall);
  return wall - offsetAt(tz, first);
}

/** The year the page is about: the next one, until 21:00 (Japan time) on 1 January. */
export function yearFor(ms: number): number {
  const year = new Date(ms).getUTCFullYear();
  const y = ms <= Date.UTC(year, 0, 1, 12) ? year : year + 1;
  return Math.max(2027, y);
}

/** The 26 hours of the slider (18:00 on New Year's Eve to 20:00 on the 1st, Japan time), and Japan's midnight. */
export function windowOf(year: number) {
  return { from: Date.UTC(year - 1, 11, 31, 9), to: Date.UTC(year, 0, 1, 11), japan: Date.UTC(year - 1, 11, 31, 15) };
}

export interface Step {
  at: number;
  /** Best known first. */
  places: Place[];
}

/** The order in which the year comes. */
export function orderOf(year: number): Step[] {
  const steps = new Map<number, Place[]>();
  const zones = new Map<string, number>();
  for (const place of PLACES) {
    let at = zones.get(place.tz);
    if (at === undefined) zones.set(place.tz, (at = turnsAt(year, place.tz)));
    steps.set(at, [...(steps.get(at) ?? []), place]);
  }
  return [...steps]
    .map(([at, places]) => ({ at, places: places.toSorted((a, b) => a.rank! - b.rank!) }))
    .toSorted((a, b) => a.at - b.at);
}

/** Japan's date and clock at `ms`. */
export function inJapan(ms: number) {
  const d = new Date(ms + 9 * HOUR);
  const clock = `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return { ymd: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes(), date: `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`, clock };
}

/** 「あと5日と23時間」 */
export function leftWords(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `あと${s}秒`;
  const m = Math.ceil(s / 60);
  if (m < 60) return `あと${m}分`;
  const h = Math.floor(s / 3600);
  if (h < 24) return `あと${h}時間${Math.floor((s % 3600) / 60)}分`;
  return `あと${Math.floor(h / 24)}日と${h % 24}時間`;
}

/**
 * The large line. `now` is the real clock; `shown` is the moment in the picture, and `picked` says the
 * visitor chose it (slider or play), so the line is about that moment and not about now.
 */
export function statusOf(order: readonly Step[], year: number, now: number, shown: number, picked: boolean): { lead: string; main: string; sub: string } {
  const at = picked ? shown : now;
  const { japan } = windowOf(year);
  const left = leftWords(japan - at);
  if (at >= order.at(-1)!.at) return { lead: '世界じゅうが', main: `${year}年になった`, sub: '' };
  const last = order.findLast((s) => s.at <= at);
  if (!last) return { lead: '日本は', main: left, sub: '' };
  const here = last.places.some((p) => p.id === 'tokyo') ? '日本' : last.places[0]!.name;
  return { lead: `${picked ? '' : 'いま'}${here}が`, main: `${year}年になった`, sub: at < japan ? `日本は${left}` : '' };
}

/* ---- The earth from above the north pole ---- */

/** The rim of the disc: how many degrees from the pole (56°S). */
export const RIM = 146;
const RAD = Math.PI / 180;

/** The longitude on which it is midnight by the sun (mean time). */
export function midnightLon(ms: number): number {
  const lon = -15 * ((((ms / HOUR) % 24) + 24) % 24);
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

/**
 * Where a spot lies on a disc of radius 1: the sun is at the top, midnight straight down, and the
 * earth turns anticlockwise. `x` grows to the right, `y` downwards.
 */
export function project(lat: number, lon: number, midnight: number): { x: number; y: number } {
  const r = (90 - lat) / RIM;
  const a = (lon - midnight) * RAD;
  return { x: r * Math.sin(a), y: r * Math.cos(a) };
}

/** How far north or south of the equator the sun stands, in degrees (to about 1°). */
export function declination(ms: number): number {
  const days = (ms - Date.UTC(new Date(ms).getUTCFullYear(), 0, 1)) / 86_400_000;
  return -23.44 * Math.cos((2 * Math.PI * (days + 10)) / 365.24);
}

/**
 * Where day ends, `turn` degrees round the disc from midnight: the latitude below which (December) the
 * sun is up. `dip` lowers the line for twilight.
 */
export function dayLimit(turn: number, decl: number, dip = 0): number {
  // sin(lat) sin(dec) + cos(lat) cos(dec) cos(H) = sin(-dip), H measured from noon.
  const a = Math.sin(decl * RAD);
  const b = Math.cos(decl * RAD) * Math.cos((turn - 180) * RAD);
  const size = Math.hypot(a, b);
  const base = Math.atan2(b, a);
  const x = Math.asin(Math.max(-1, Math.min(1, Math.sin(-dip * RAD) / size)));
  // With the sun in the south the lit side is below the line.
  const lat = (decl < 0 ? Math.PI - x : x) - base;
  return Math.max(-90, Math.min(90, (((lat / RAD + 540) % 360) - 180)));
}
