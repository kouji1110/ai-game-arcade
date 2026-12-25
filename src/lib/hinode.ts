/**
 * 初日の出を2回見る (/tools/hatsuhinode/): when the sun's upper edge clears the sea horizon for an
 * eye at some height. A higher eye sees further round the Earth, so it sees the sun first; an eye that
 * goes down faster than the light comes down sees the same sun rise again.
 *
 * Sun: the low-precision formula of the almanacs (about 0.01 degrees). Heights in metres, angles in
 * degrees, moments in ms, dates in Japan time.
 */
const RAD = Math.PI / 180;
/** Refraction at the horizon and half the sun's width: the usual 34' and 16'. */
const EDGE = 34 / 60 + 0.2666;
export const EARTH_KM = 6371;
/** Kilometres to the sea horizon for an eye one metre up, the bending of light by the air included; √h after that. */
const FAR = 3.86;
/**
 * How far round the Earth that horizon is, in degrees: the sun comes up for the eye when it comes up for the sea out there.
 * (Not the dip of the horizon, 0.0293: that is measured from the eye's own level, and the air has taken some off it.)
 */
export const DIP = FAR / EARTH_KM / RAD;
/** Light bends with the ground, so the horizon lies further off than on an Earth without air. */
const APPARENT = (2 / (DIP * RAD) ** 2) / (EARTH_KM * 1000);

export const STAND = 1.5;
export const LIE = 0.2;
/** How tall somebody may say they are (cm), and where the eyes of somebody that tall are (m): 160 cm gives STAND. */
export const TALL = { least: 80, most: 200, usual: 160 } as const;
export const eyeFor = (cm: number): number => Math.round(cm * 0.9375) / 100;
export const TOWER = 100;
/** A lift of an observation deck, and somebody running down stairs (metres straight down a second). */
export const LIFT_SPEED = 4;
export const STAIRS_SPEED = 0.7;
const FLOOR = 3;

export interface Place { id: string; name: string; lat: number; lon: number; /** Height of the ground, when it matters. */ up?: number }
const p = (id: string, name: string, lat: number, lon: number, up?: number): Place => ({ id, name, lat, lon, ...(up && { up }) });
/** One place a prefecture (its seat of government) and a few people go to on New Year's morning. */
export const PLACES: readonly Place[] = [
  p('nemuro', '根室・納沙布岬', 43.385, 145.817), p('kushiro', '釧路', 42.985, 144.382), p('obihiro', '帯広', 42.924, 143.196),
  p('wakkanai', '稚内', 45.416, 141.673), p('abashiri', '網走', 44.021, 144.273), p('asahikawa', '旭川', 43.771, 142.365),
  p('sapporo', '札幌', 43.062, 141.354), p('hakodate', '函館', 41.769, 140.729), p('aomori', '青森', 40.824, 140.74),
  p('morioka', '盛岡', 39.704, 141.153), p('miyako', '宮古', 39.641, 141.957), p('akita', '秋田', 39.72, 140.103), p('sendai', '仙台', 38.268, 140.872),
  p('yamagata', '山形', 38.24, 140.363), p('fukushima', '福島', 37.75, 140.468), p('iwaki', 'いわき', 37.05, 140.888), p('mito', '水戸', 36.366, 140.471),
  p('utsunomiya', '宇都宮', 36.555, 139.883), p('maebashi', '前橋', 36.391, 139.06), p('saitama', 'さいたま', 35.861, 139.646),
  p('choshi', '銚子・犬吠埼', 35.708, 140.869), p('chiba', '千葉', 35.607, 140.106), p('tokyo', '東京', 35.658, 139.741), p('yokohama', '横浜', 35.444, 139.638),
  p('hachijo', '八丈島', 33.11, 139.79), p('hahajima', '小笠原・母島', 26.64, 142.16), p('minamitori', '南鳥島', 24.287, 153.98),
  p('fuji', '富士山の頂上', 35.361, 138.727, 3776), p('kofu', '甲府', 35.664, 138.568), p('nagano', '長野', 36.651, 138.181), p('niigata', '新潟', 37.902, 139.023), p('sado', '佐渡', 38.02, 138.37),
  p('toyama', '富山', 36.695, 137.211), p('kanazawa', '金沢', 36.595, 136.626), p('wajima', '輪島', 37.39, 136.9), p('fukui', '福井', 36.065, 136.222),
  p('gifu', '岐阜', 35.391, 136.722), p('shizuoka', '静岡', 34.977, 138.383), p('omaezaki', '御前崎', 34.6, 138.22), p('nagoya', '名古屋', 35.18, 136.907), p('tsu', '津', 34.73, 136.509),
  p('otsu', '大津', 35.004, 135.869), p('kyoto', '京都', 35.021, 135.756), p('osaka', '大阪', 34.686, 135.52), p('kobe', '神戸', 34.691, 135.183),
  p('nara', '奈良', 34.685, 135.833), p('wakayama', '和歌山', 34.226, 135.168), p('shionomisaki', '潮岬', 33.44, 135.76), p('tottori', '鳥取', 35.504, 134.238), p('matsue', '松江', 35.472, 133.051), p('oki', '隠岐', 36.21, 133.32),
  p('okayama', '岡山', 34.662, 133.935), p('hiroshima', '広島', 34.396, 132.459), p('yamaguchi', '山口', 34.186, 131.471),
  p('tokushima', '徳島', 34.066, 134.559), p('takamatsu', '高松', 34.34, 134.043), p('matsuyama', '松山', 33.842, 132.766), p('kochi', '高知', 33.56, 133.531), p('ashizuri', '足摺岬', 32.73, 133.02),
  p('fukuoka', '福岡', 33.607, 130.418), p('tsushima', '対馬', 34.2, 129.29), p('saga', '佐賀', 33.249, 130.3), p('nagasaki', '長崎', 32.745, 129.874), p('goto', '五島', 32.7, 128.84), p('kumamoto', '熊本', 32.79, 130.742),
  p('oita', '大分', 33.238, 131.613), p('miyazaki', '宮崎', 31.911, 131.424), p('kagoshima', '鹿児島', 31.56, 130.558), p('yakushima', '屋久島', 30.38, 130.66), p('amami', '奄美大島', 28.38, 129.49),
  p('naha', '那覇', 26.212, 127.681), p('miyakojima', '宮古島', 24.8, 125.28), p('ishigaki', '石垣島', 24.34, 124.16), p('yonaguni', '与那国島', 24.45, 122.94),
];
export const placeOf = (id: string): Place => PLACES.find((x) => x.id === id) ?? PLACES.find((x) => x.id === 'tokyo')!;

/** Height of the sun's middle above the true horizon, without air, and its direction from north. */
export function sunAt(ms: number, lat: number, lon: number): { alt: number; az: number } {
  const d = ms / 86_400_000 - 10_957.5;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const dec = Math.asin(Math.sin(e) * Math.sin(l));
  const hour = (((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD) - ra;
  const f = lat * RAD;
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(hour));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(hour), Math.sin(dec) * Math.cos(f) - Math.cos(dec) * Math.sin(f) * Math.cos(hour));
  return { alt: alt / RAD, az: (az / RAD + 360) % 360 };
}

/** The sun's upper edge above the sea horizon of an eye at `eye` metres. */
export const edgeAt = (ms: number, lat: number, lon: number, eye: number): number => sunAt(ms, lat, lon).alt + EDGE + DIP * Math.sqrt(Math.max(0, eye));
export const midnightOf = (ymd: string): number => Date.parse(`${ymd}T00:00:00+09:00`);

/** The moment the sun's edge comes up over the sea on the morning of `ymd`. */
export function riseAt(ymd: string, place: Pick<Place, 'lat' | 'lon'>, eye: number): number {
  let a = midnightOf(ymd) + 2 * 3_600_000;
  let b = midnightOf(ymd) + 10 * 3_600_000;
  while (b - a > 20) {
    const m = (a + b) / 2;
    if (edgeAt(m, place.lat, place.lon, eye) < 0) a = m;
    else b = m;
  }
  return b;
}
export const eyeOf = (place: Place): number => (place.up ?? 0) + STAND;
/** Degrees the sun climbs a second just then. */
export function climb(ymd: string, place: Place): number {
  const t = riseAt(ymd, place, STAND);
  return (sunAt(t + 30_000, place.lat, place.lon).alt - sunAt(t - 30_000, place.lat, place.lon).alt) / 60;
}
/** Seconds between the sunrise of an eye at `hi` and that of an eye at `lo`. */
export const gapOf = (rate: number, hi: number, lo: number): number => (DIP * (Math.sqrt(hi) - Math.sqrt(lo))) / rate;
/** How low the sunlight has come `sec` after it reached an eye at `from` metres. */
export const lightAt = (rate: number, from: number, sec: number): number => Math.max(0, Math.sqrt(from) - (rate * sec) / DIP) ** 2;
/** Radius of the Earth in km from the seconds somebody counted. */
export function earthFrom(rate: number, sec: number, hi: number, lo: number): number {
  return (2 * ((Math.sqrt(hi) - Math.sqrt(lo)) / (rate * sec * RAD)) ** 2) / APPARENT / 1000;
}
/** Somebody running down from a floor (the first is the ground): seconds for the light and for them. */
export function stairs(rate: number, floor: number): { light: number; legs: number } {
  const up = (floor - 1) * FLOOR;
  return { light: gapOf(rate, up + STAND, STAND), legs: up / STAIRS_SPEED };
}
/** The highest floor from which running down the stairs still beats the light. */
export function lastFloor(rate: number): number {
  let floor = 2;
  while (stairs(rate, floor + 1).legs < stairs(rate, floor + 1).light) floor++;
  return floor;
}
/** Kilometres to the horizon. */
export const farOf = (eye: number): number => FAR * Math.sqrt(eye);

/** Where on a line of latitude the sun is just coming up: the edge of morning on the map. */
export function morningLon(ms: number, lat: number): number {
  let a = 90;
  let b = 180;
  while (b - a > 0.01) {
    const m = (a + b) / 2;
    if (edgeAt(ms, lat, m, STAND) < 0) a = m;
    else b = m;
  }
  return b;
}

/** The first and last places of a morning, earliest first. */
export const morningOf = (ymd: string): { place: Place; at: number }[] =>
  PLACES.map((place) => ({ place, at: riseAt(ymd, place, eyeOf(place)) })).toSorted((a, b) => a.at - b.at);

/** New Year's Day while it is still ahead (or is today, until noon), then tomorrow. */
export function defaultDay(ms: number): string {
  const jst = new Date(ms + 9 * 3_600_000);
  const [m, d, h] = [jst.getUTCMonth() + 1, jst.getUTCDate(), jst.getUTCHours()];
  if (m >= 11) return `${jst.getUTCFullYear() + 1}-01-01`;
  if (m === 1 && d === 1 && h < 12) return `${jst.getUTCFullYear()}-01-01`;
  return new Date(ms + (9 + (h < 9 ? 0 : 24)) * 3_600_000).toISOString().slice(0, 10);
}

/* ---- The two scenes ---- */

/** Who waits on the beach with us, and how high their eyes are (m). The sunrise goes through them from the highest eye to the lowest. */
export const CROWD = [
  { id: 'kata', name: 'かたぐるまの子', eye: 2.1 },
  { id: 'chichi', name: 'お父さん', eye: 1.6 },
  { id: 'baa', name: 'いすのおばあさん', eye: 1.12 },
  { id: 'imo', name: '妹', eye: 0.92 },
  { id: 'inu', name: '犬', eye: 0.45 },
  { id: 'kame', name: 'カメの部長', eye: 0.08 },
] as const;
export type CrowdId = (typeof CROWD)[number]['id'];
/** Seconds after somebody standing (before: negative) at which an eye on the same beach sees the sun. */
export const seesAt = (rate: number, eye: number, stand = STAND): number => gapOf(rate, stand, eye);
/** Which of the seven on the beach we are (1: the first to see it), the tortoise included. */
export const turnOf = (stand: number): number => 1 + CROWD.filter((c) => c.eye > stand).length;
export const EVERYBODY = CROWD.length + 1;
/** The tortoise sees it last, and the scene waits for him. */
const LAST = 1.8;

export type SceneId = 'beach' | 'tower';
export interface Run {
  scene: SceneId;
  rate: number;
  /** The height of our own eyes when we stand on the beach. */
  stand: number;
  /** Seconds since the light reached the starting height (negative: still dark). */
  t: number;
  eye: number;
  speed: number;
  down: boolean;
  /** Seconds in the light without a break, and in the dark. */
  lit: number;
  dark: number;
  count: number;
  /** When each sunrise began. */
  seen: number[];
  over: boolean;
}
/** A sunrise counts once it has been watched this long. */
export const WATCH = 1;
export const topOf = (run: Pick<Run, 'scene' | 'stand'>): number => (run.scene === 'beach' ? run.stand : TOWER);
export const lowOf = (scene: SceneId): number => (scene === 'beach' ? LIE : STAND);
/** On the beach it begins early enough to see the first of them see it, however small we are. */
export const startRun = (scene: SceneId, rate: number, stand = STAND): Run => ({
  scene, rate, stand, t: scene === 'beach' ? Math.min(-5, seesAt(rate, CROWD[0].eye, stand) - 2) : -4, eye: topOf({ scene, stand }), speed: 0, down: false, lit: 0, dark: 9, count: 0, seen: [], over: false,
});
export const lightOf = (run: Run): number => lightAt(run.rate, topOf(run), Math.max(0, run.t));
export const inLight = (run: Run): boolean => run.t >= 0 && run.eye >= lightOf(run);

/** Moves the scene on by `dt` seconds (small steps). Lying down happens in about half a second. */
export function step(run: Run, dt: number): void {
  if (run.over) return;
  run.t += dt;
  const [most, push] = run.scene === 'beach' ? [3.2, 16] : [LIFT_SPEED, 5];
  const want = run.down ? most : 0;
  run.speed += Math.max(-push * dt, Math.min(push * dt, want - run.speed));
  run.eye = Math.max(lowOf(run.scene), run.eye - run.speed * dt);
  if (inLight(run)) {
    if (run.lit === 0 && run.dark > 0.25) run.seen.push(run.t);
    run.lit += dt;
    const need = run.scene === 'beach' ? 0.35 : WATCH;
    if (run.lit >= need && run.count < run.seen.length) run.count = run.seen.length;
    run.dark = 0;
  } else {
    // A sunrise cut short was not watched: it does not count.
    if (run.lit > 0) run.seen.length = run.count;
    run.lit = 0;
    run.dark += dt;
  }
  const last = lightOf(run) <= lowOf(run.scene) && run.lit >= WATCH && (run.scene === 'tower' || run.t > seesAt(run.rate, CROWD.at(-1)!.eye, run.stand) + LAST);
  if (last) run.over = true;
}
