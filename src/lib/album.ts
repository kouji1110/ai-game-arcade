/**
 * アルバム (/games/album/): the picture a game draws at the end of a round (`image` in its `arcade:result` message) is
 * kept in the visitor's own browser. What was written with it is a list in localStorage (`aga-album`), the pictures
 * themselves are in IndexedDB (src/scripts/album-store.ts).
 * Every one was got by really playing on 2026-12-26 (第439回); two were made easier then. A new frame is played for first.
 * 撮りたい写真 are sixteen frames, empty from the start: each waits for one kind of round, told by the words the game sends.
 */
export interface Shot {
  id: string;
  slug: string;
  /** The day in Japan. */
  day: string;
  text: string;
  /** The frame it was put into. */
  wish?: string;
}
export interface Wish {
  id: string;
  slug: string;
  /** What is to be seen on it, as it would be written under the picture. */
  say: string;
  /** Whether the words of a round say that this is the picture. */
  is: (text: string) => boolean;
}

const num = (re: RegExp, ok: (n: number) => boolean) => (text: string) => {
  const m = re.exec(text);
  return !!m && ok(Number(m[1]));
};
/** Easy ones and hard ones, good ones and bad ones, mixed: a round that went wrong has its frame too. New ones at the end. */
export const WISHES: readonly Wish[] = [
  { id: 'zenin', slug: 'self-timer', say: '全員ちゃんと写った家族写真', is: (t) => /(?:^|\D)(\d+)人のうち \1人、/.test(t) },
  { id: 'yatta', slug: 'ato-go-miri', say: 'やってしまった前髪', is: (t) => t.includes('やってしまった。') },
  { id: 'hato', slug: 'jidou-door', say: 'ハトが3羽、買い物に来た日', is: num(/ハト (\d+)羽/, (n) => n >= 3) },
  { id: 'onaji', slug: 'cake-wa-buji', say: '味はおなじのケーキ', is: (t) => t.includes('味はおなじ') },
  { id: 'juunen', slug: 'ganjitsu-ichimai', say: '1回で10年分の家族写真', is: (t) => t.includes('10年分') },
  { id: 'sento', slug: 'sekken-suberi', say: '石けん1個で6人すべった銭湯', is: (t) => t.includes('人ぜんぶ すべった') || num(/人のうち(\d+)人すべった/, (n) => n >= 6)(t) },
  { id: 'dare', slug: 'fukuwarai', say: 'お手本に30点も似ていない顔', is: num(/そっくり (\d+)点/, (n) => n < 30) },
  { id: 'shichinin', slug: 'maigo-kakari', say: '7人がつながった迷子の列', is: num(/いちばん長い列は (\d+)人/, (n) => n >= 7) },
  { id: 'yomenai', slug: 'takoage', say: '空のだれにも読めない字', is: num(/ (\d+)点\n空に書いたら/, (n) => n < 40) },
  { id: 'kin', slug: 'warete-kara', say: '割れたので金でつないだ皿', is: (t) => t.includes('金でつないで') },
  { id: 'aruita', slug: 'rakugaki-aruku', say: '最後まで歩いたわたしの落書き', is: (t) => t.includes('秒でクリア') },
  { id: 'juppiki', slug: 'poi-ichimai', say: '紙1枚で金魚が6匹', is: num(/ポイ一枚 紙1枚で、(\d+)匹/, (n) => n >= 6) },
  { id: 'neko', slug: 'hiza-neko', say: 'ねこを起こさずに立てた日', is: (t) => t.includes('起こさずに立てた') },
  { id: 'pinto', slug: 'pinto-ga-au-to', say: 'ピントがぴったりの1枚', is: (t) => /」ぴったり/.test(t) },
  { id: 'nobasu', slug: 'shikisha-kame', say: '息がもつまで6秒のばした合唱', is: num(/最後の音は\d+人で([\d.]+)秒/, (n) => n >= 6) },
  { id: 'daremo', slug: 'self-timer', say: 'だれもちゃんと写っていない家族写真', is: (t) => t.includes('のうち 0人、') },
];

/** Pictures of one game that are kept, besides those in a frame. */
export const EACH = 5;
export const MOST = 160;
const YMD = /^\d{4}-\d{2}-\d{2}$/;

export function parseShots(raw: string | null | undefined): Shot[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.flatMap((x) => {
      const { id, slug, day, text, wish } = (x ?? {}) as Record<string, unknown>;
      if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id) || typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug)) return [];
      if (typeof day !== 'string' || !YMD.test(day) || typeof text !== 'string') return [];
      return [{ id, slug, day, text: text.slice(0, 200), ...(typeof wish === 'string' ? { wish } : {}) }];
    });
  } catch {
    return [];
  }
}

/** The frame this round fills: one that is still empty. */
export const wishFor = (list: readonly Shot[], slug: string, text: string): Wish | undefined =>
  WISHES.find((w) => w.slug === slug && w.is(text) && !list.some((s) => s.wish === w.id));

/** The list with the new one at its end, and those that had to go for it: the oldest, never one in a frame. */
export function addShot(list: readonly Shot[], shot: Shot): { list: Shot[]; gone: string[] } {
  const next = [...list, shot];
  const gone: string[] = [];
  const drop = (of: Shot[], most: number) => {
    const loose = of.filter((s) => !s.wish);
    for (const s of loose.slice(0, Math.max(0, loose.length - most))) gone.push(s.id);
  };
  drop(next.filter((s) => s.slug === shot.slug), EACH);
  drop(next.filter((s) => !gone.includes(s.id)), MOST);
  return { list: next.filter((s) => !gone.includes(s.id)), gone };
}

/** By day, the latest day and the latest picture first. */
export function shotDays(list: readonly Shot[]): { day: string; shots: Shot[] }[] {
  const days = new Map<string, Shot[]>();
  for (const s of [...list].reverse()) days.set(s.day, [...(days.get(s.day) ?? []), s]);
  return [...days].sort(([a], [b]) => b.localeCompare(a)).map(([day, shots]) => ({ day, shots }));
}

/** What stands under a picture: the round in the game's own words, without the title of the game. */
export function captionOf(text: string, title: string): string {
  const lines = text.split('\n').map((l) => l.replace(`「${title}」`, '').replace(title, '').trim()).filter(Boolean);
  return lines.join('\n');
}
