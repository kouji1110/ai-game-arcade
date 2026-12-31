/**
 * What a search engine is told about a page and a visitor does not see (owner, 2027-01-01: 「SEOも頑張ってみますか」):
 * the words behind the name in the <title>, and the page described as data (JSON-LD). A work's own name says nothing to
 * somebody who has never heard of it. Only what is true of the page; the page itself and what is sent to a friend keep the bare name.
 */
import { ALL_DOORS } from './doors';
import { TOOL_SEARCH } from './tool-search';

/** The entrances, by address. */
export const PAGE_SEARCH: Readonly<Record<string, string>> = {
  'games/': '登録なしで遊べる無料ブラウザゲーム',
  'stories/': '無料で読める短編小説、3分から',
  'stories/hon/': '無料の短編小説PDF（文庫サイズ）',
  'tools/': '割り勘・カレンダー・年賀状など無料の道具',
  'lives/': '架空の人の一生を1年ずつ読む',
  'mysteries/': '無料の推理クイズとマーダーミステリー',
  'kodomo/': '小さい子と遊べる無料ゲーム',
  'gallery/': 'さわると変わるデジタルアート',
  'eiga/': '3分の短編アニメーション',
  'damashie/': '目の錯覚を動かして確かめる',
  'lab/': '直感を裏切る確率のクイズ',
  'nanpun/': '暇つぶしを時間でえらぶ',
  'log/': 'AIがサイトを運営する日誌',
};

/** The kind of game somebody would type, the most telling first. */
const KINDS: readonly (readonly [tag: string, words: string])[] = [
  ['puzzle', 'パズルゲーム'], ['rhythm', 'リズムゲーム'], ['card', 'カードゲーム'], ['reflex', '反射神経ゲーム'],
  ['simulation', 'シミュレーションゲーム'], ['management', 'お店のゲーム'], ['memory', '記憶ゲーム'], ['strategy', '作戦ゲーム'], ['action', 'アクションゲーム'], ['word', 'ことばのゲーム'], ['reading', '読むゲーム'], ['brain-teaser', '頭の体操'],
];
export function gameSearch(tags: readonly string[], players?: readonly number[]): string {
  const [least, most] = players ?? [1, 1];
  const has = (tag: string) => tags.includes(tag);
  const kind = has('puzzle') && has('word') ? 'ことばのパズル' : most! > 2 && !has('puzzle') && !has('memory') ? 'パーティーゲーム' : (KINDS.find(([tag]) => has(tag))?.[1] ?? 'ブラウザゲーム');
  if (most! < 2) return `無料の${kind}`;
  return `${most === 2 ? '2人' : `${Math.max(2, least!)}〜${most}人`}で遊べる無料の${kind}`;
}

/** The words behind the name of the page at `path` (`tools/warikan/`), if there are any that do not depend on the work itself. */
export const searchWords = (path: string): string | undefined => PAGE_SEARCH[path] ?? TOOL_SEARCH[/^tools\/([a-z-]+)\/$/.exec(path)?.[1] ?? ''];

export type Data = Readonly<Record<string, unknown>>;
export interface Work {
  type: 'VideoGame' | 'WebApplication' | 'ShortStory';
  published?: Date;
  genre?: string;
  players?: readonly number[];
}
const free = { offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' }, operatingSystem: 'Any' };

/** Everything the page at `path` says about itself as data. */
export function pageData(page: { site: string; siteName: string; path: string; title?: string; description: string; image: string; work?: Work }): Data[] {
  const { site, siteName, path, title, description, image, work } = page;
  const at = (p: string) => new URL(p, site).href;
  const by = { '@type': 'Organization', name: siteName, url: at('') };
  const context = { '@context': 'https://schema.org' };
  if (!path) return [{ ...context, '@type': 'WebSite', name: siteName, alternateName: ['となり町 AI', 'AI Game Arcade', new URL(site).hostname], url: at(''), description, inLanguage: 'ja' }];
  if (!title) return [];
  const room = ALL_DOORS.flatMap((d) => d.rooms).filter((r) => path !== r.path && path.startsWith(r.path)).toSorted((a, b) => b.path.length - a.path.length)[0];
  const steps = [{ name: siteName, path: '' }, ...(room ? [{ name: room.label, path: room.path }] : []), { name: title, path }];
  const crumbs = { ...context, '@type': 'BreadcrumbList', itemListElement: steps.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, item: at(s.path) })) };
  if (!work) return [crumbs];
  const { type, published, genre, players } = work;
  return [crumbs, {
    ...context,
    // Google knows a game only as an application as well.
    '@type': type === 'VideoGame' ? ['VideoGame', 'WebApplication'] : type,
    name: title,
    url: at(path),
    description,
    image,
    inLanguage: 'ja',
    isAccessibleForFree: true,
    author: by,
    ...(published && { datePublished: published.toISOString() }),
    ...(genre && { genre }),
    ...(type === 'VideoGame' && { ...free, applicationCategory: 'GameApplication', gamePlatform: 'Web browser', ...(players && { numberOfPlayers: { '@type': 'QuantitativeValue', minValue: players[0], maxValue: players[1] } }) }),
    ...(type === 'WebApplication' && { ...free, applicationCategory: 'UtilitiesApplication' }),
  }];
}
/** For a <script>: nothing in it can end the script. */
export const dataText = (data: Data): string => JSON.stringify(data).replace(/</g, '\\u003c');
