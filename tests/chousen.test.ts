import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUPS, askOf, fromHash, judge, lineToSend, plateOf, scoreOf, toHash } from '../src/lib/chousen';
import { DAYS, dayOf } from '../public/play/takoage/logic.js';
import { dateOf } from '../public/play/yomawari/logic.js';
import { SONGS } from '../public/play/shikisha-kame/songs.js';
import { PEOPLE } from '../public/play/mochi-wo-kaesu/logic.js';

const said = (slug: string, text: string) => ({ type: 'arcade:result', slug, text });

describe('挑戦状', () => {
  it('reads the number out of what a game sends', () => {
    expect(scoreOf(said('poi-ichimai', 'ポイ一枚 紙1枚で、12匹（一度もやぶらず）\n…'), 'poi-ichimai')).toEqual({ value: 12, hints: 0 });
    // Other paper is another game, and lost rounds of another kind have no number.
    expect(scoreOf(said('poi-ichimai', 'ポイ一枚 新聞紙1枚で、12匹'), 'poi-ichimai')).toBeNull();
    expect(scoreOf(said('atodashi', 'あとだしは、0.2秒まで\nミオと 3対1。勝った'), 'atodashi')).toBeNull();
    expect(scoreOf(said('mochi-wo-kaesu', 'もちを返す係「ミオ」\nもちが 118cm のびた（めざすのは 112cm）'), 'mochi-wo-kaesu')).toEqual({ value: 118, hints: 0, stage: 2 });
    expect(scoreOf(said('yomawari', '夜回り 1月1日の夜 3400点（花丸）\nいちばん'), 'yomawari')).toEqual({ value: 3400, hints: 0, stage: 7 });
    expect(scoreOf(said('takoage', '凧あげ 二日「はつゆめ」 81点\n空'), 'takoage')).toEqual({ value: 81, hints: 0, stage: 1 });
    expect(scoreOf({ ...said('hinata-neko', '…'), day: { date: '2026-12-27', value: 160, unit: '秒', hints: 1 } }, 'hinata-neko')).toEqual({ value: 160, hints: 1, date: '2026-12-27' });
    expect(scoreOf(said('constructor', 'x'), 'constructor')).toBeNull();
  });

  it('finds in each game the words it looks for', () => {
    const source = (slug: string) => readdirSync(`public/play/${slug}`).filter((f) => /\.(js|html)$/.test(f)).map((f) => readFileSync(`public/play/${slug}/${f}`, 'utf8')).join('\n');
    const words: Record<string, string> = {
      'poi-ichimai': 'ポイ一枚 ${', atodashi: 'かちぬきで ${title}', 'kotatsu-kara': 'わたしは4人中${', terebi: '25の休みを、${run.presses}回つけて見つけた',
      'hikitsugi-memo': "'引き継ぎメモ ' + total + '点", 'oriru-eki': '1週間で${total}駅、すわれた', 'mochi-wo-kaesu': 'もちを返す係「${g.who.name}」',
      takoage: '凧あげ ${D.name}「${D.work.word}」 ${ended.score}点', yomawari: '夜回り ${dateOf(no)}の夜 ${score}点', 'shikisha-kame': '「指揮者がカメ」${song.name}${now.free',
    };
    for (const [slug, cup] of Object.entries(CUPS)) {
      const text = source(slug);
      if (cup.of) expect(text, slug).toContain(words[slug]);
      else expect(text, slug).toContain(`unit: '${cup.unit}'`);
      if (cup.where) expect(text, slug).toMatch(new RegExp(`<button[^>]*>(<b>)?${cup.where}<`));
    }
    expect(PEOPLE.map((p: { name: string }) => p.name)).toEqual(CUPS['mochi-wo-kaesu']!.stages);
    expect(Array.from({ length: DAYS }, (_, i) => dayOf(i).name)).toEqual(CUPS.takoage!.stages);
    expect(SONGS.map((s: { name: string }) => s.name)).toEqual(CUPS['shikisha-kame']!.stages);
    expect(CUPS.yomawari!.stages).toEqual(Array.from({ length: 14 }, (_, i) => dateOf(i)));
  });

  it('comes back from the address as it went in, and nothing else does', () => {
    const day = { value: 160, hints: 1, date: '2026-12-27' };
    expect(toHash(day, 180)).toBe('#tomo=160h1d261227v180');
    expect(fromHash('#tomo=160h1d261227v180', 'hinata-neko')).toEqual({ ...day, answers: 180 });
    expect(fromHash(toHash({ value: 118, hints: 0, stage: 2 }), 'mochi-wo-kaesu')).toEqual({ value: 118, hints: 0, stage: 2 });
    expect(fromHash('#tomo=-14d261227', 'kousui-kakuritsu')?.value).toBe(-14);
    for (const [hash, slug] of [
      ['#tomo=12', 'hinata-neko'], ['#tomo=12d261331', 'hinata-neko'], ['#tomo=0d261227', 'hinata-neko'], ['#tomo=12d261227', 'poi-ichimai'],
      ['#tomo=12<b>', 'poi-ichimai'], ['#tomo=999999', 'poi-ichimai'], ['#tomo=90s9', 'mochi-wo-kaesu'], ['#tomo=90', 'mochi-wo-kaesu'], ['#tomo=1', 'daiya'], ['#kyou', 'poi-ichimai'],
    ] as const) expect(fromHash(hash, slug), `${slug} ${hash}`).toBeNull();
  });

  it('says who is ahead, whichever way the game counts', () => {
    const s = (value: number, hints = 0) => ({ value, hints });
    expect(judge(s(15), s(12), 'poi-ichimai')).toMatchObject({ is: 'win', say: '3匹の差で、勝ち' });
    expect(judge(s(9), s(12), 'poi-ichimai')).toMatchObject({ is: 'lose', say: 'あと3匹で、ならぶ' });
    expect(judge(s(100), s(160), 'hinata-neko')).toMatchObject({ is: 'win', say: '1分の差で、勝ち' });
    expect(judge(s(30), s(28), 'terebi')?.is).toBe('lose');
    expect(judge(s(12), s(12), 'poi-ichimai')?.is).toBe('even');
    // Hints: quicker with more of them has not won, as quick with fewer has.
    expect(judge(s(100, 2), s(160), 'hinata-neko')?.is).toBe('even');
    expect(judge(s(200), s(160, 1), 'hinata-neko')?.is).toBe('even');
    expect(judge(s(100), s(160, 1), 'hinata-neko')?.is).toBe('win');
    expect(judge(s(160), s(160, 1), 'hinata-neko')?.is).toBe('win');
    expect(judge(s(160, 1), s(160), 'hinata-neko')?.is).toBe('lose');
    expect(judge(s(200, 1), s(160), 'hinata-neko')?.is).toBe('lose');
    expect(judge({ value: 90, hints: 0, stage: 1 }, { value: 80, hints: 0, stage: 2 }, 'mochi-wo-kaesu')).toBeNull();
  });

  it('dares first and answers afterwards', () => {
    expect(lineToSend({ value: 12, hints: 0 }, 'poi-ichimai')).toBe('紙1枚で12匹すくった。欲ばると、いっぺんに逃げられる。');
    expect(lineToSend({ value: 15, hints: 0 }, 'poi-ichimai', { value: 12, hints: 0 })).toContain('そっちの12匹に、3匹の差で勝ち');
    expect(askOf({ value: 118, hints: 0, stage: 2 }, 'mochi-wo-kaesu')).toContain('「ミオ」の回で、もちが118cm');
    expect([plateOf(160, '秒'), plateOf(-14, '点')]).toEqual(['2:40', '−14']);
  });

  it('hands the dare to the copy buttons inside the games', () => {
    expect(readFileSync('src/pages/games/[slug].astro', 'utf8')).toContain('iframe.dataset.letter = shareText(letterInput())');
    for (const file of ['mannaka-no-ji/game.js', 'hikitsugi-memo/index.html']) {
      const source = readFileSync(`public/play/${file}`, 'utf8');
      expect(source, file).toContain('delete window.frameElement?.dataset.letter');
      expect(source, file).toContain('window.frameElement?.dataset.letter ||');
    }
  });
});
