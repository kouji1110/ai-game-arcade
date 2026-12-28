import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { fromFriend } from '../src/lib/quick-start';
import { parseResultHash } from '../src/lib/share';

// 「解約ボタンはどこですか」の「出口をかくす係」。計算だけのファイルを、そのまま読みこむ
const src = readFileSync('public/play/kaiyaku/kakusu-logic.js', 'utf8');
const ui = readFileSync('public/play/kaiyaku/kakusu.js', 'utf8');
type Page = { rows: string[]; label: number; look: number; move: number };
const k = runInNewContext(`${src};({ KK_DAYS, KK_FREE, KK_GUESTS, kkVisit, kkFits, kkToCode, kkFromCode, KK_TRACE, KK_LINKS, KK_TRACE_MAX, kkTraceCode, kkTraceFrom, kkTraceSum })`, {});
const page = (code: string): Page => k.kkFromCode(code);
const out = (who: string, code: string) => k.kkVisit(who, page(code)).out;

function* rowsOf(parts: string[], max: number, a: string[] = []): Generator<string[]> {
  yield a;
  if (a.length < max) for (const c of parts) if (!a.includes(c)) yield* rowsOf(parts, max, [...a, c]);
}

describe('出口をかくす係', () => {
  it('lets everybody out of a page with nothing but a plain button', () => {
    for (const g of Object.keys(k.KK_GUESTS)) expect(out(g, 'x-0-0-0')).toBe('left');
  });

  it('can be won on every day, and never by one trick alone from the second day on', () => {
    for (const [n, day] of k.KK_DAYS.entries()) {
      let won = 0;
      let alone = 0;
      for (const s of rowsOf([...day.parts], day.max)) {
        // 出口は上・まん中・下だけを試す（全部だと時間がかかる）
        for (const i of new Set([0, s.length >> 1, s.length])) {
          const rows = [...s.slice(0, i), 'x', ...s.slice(i)];
          for (const label of [0, 3, 5].filter((l) => l < day.labels))
            for (let look = 0; look < day.looks; look++) {
              const p = { rows, label, look, move: day.moves > 1 ? 1 : 0 };
              if (!day.guests.every((g: string) => k.kkVisit(g, p).out === 'stay')) continue;
              won++;
              if (s.length < 2) alone++;
            }
        }
      }
      expect(won, `${n + 1}日目`).toBeGreaterThan(5);
      if (n) expect(alone).toBe(0);
    }
  }, 30_000);

  it('gives each guest the habit that is written on their card', () => {
    expect(out('seka', 'x-0-3-0')).toBe('stay'); // 目立たないものは見ない
    expect(out('utaga', 'bcx-0-3-0')).toBe('left'); // うすいものから押す
    expect(k.kkVisit('sagasu', page('bx-3-0-0')).why).toBe('phone'); // 「解約」が1つもない
    expect(out('neko', 'x-0-2-0')).toBe('stay');
    expect(out('neko', 'x-0-2-1')).toBe('left'); // にげるものには、とびつく
    expect(out('neko', 'sx-0-0-0')).toBe('stay');
    expect(out('neko', 'xs-0-0-0')).toBe('left');
    expect(out('yomu', 'xkmsb-0-3-0')).toBe('left'); // 出口より下は読まない
    expect(out('yomu', 'kmsbx-0-3-0')).toBe('stay');
  });

  it('asks for another page every day: yesterday\'s good page lets somebody go today', () => {
    for (const [n, code] of [[1, 'bcfx-0-1-0'], [2, 'bcflx-0-1-0'], [3, 'bclxk-3-2-0'], [3, 'bclkx-0-2-0'], [4, 'bcfsx-0-0-1'], [4, 'bfslx-0-1-1']] as const) {
      const wins = (d: number, p: Page) => k.KK_DAYS[d].guests.every((g: string) => k.kkVisit(g, p).out === 'stay');
      const p = page(code);
      expect(wins(n - 1, p), code).toBe(true);
      const left = { ...p, rows: p.rows.filter((r) => r === 'x' || k.KK_DAYS[n].parts.includes(r)) };
      expect(wins(n, left), code).toBe(false);
    }
  });

  it('counts the rules as the guest does, and takes only whole pages from a link', () => {
    const rules = /KK_RULES = \[([\s\S]*?)\];/.exec(ui)![1]!;
    expect(src).toContain(`規約の中に${rules.split('解約').length - 1}か所`);
    expect(k.kkToCode(page('bfkmx-5-2-0'))).toBe('bfkmx-5-2-0');
    for (const bad of ['', 'bk-0-0-0', 'xx-0-0-0', 'bbx-0-0-0', 'zx-0-0-0', 'x-8-0-0', 'x-0-4-0', 'bcflksmx-0-0-0', '<x>-0-0-0']) expect(k.kkFromCode(bad)).toBeNull();
  });

  it('keeps the first five days as they were, and leaves the sixth narrow', () => {
    const share = k.KK_DAYS.map((day: any) => {
      let won = 0;
      let all = 0;
      for (const s of rowsOf([...day.parts], day.max))
        for (let i = 0; i <= s.length; i++) {
          const rows = [...s.slice(0, i), 'x', ...s.slice(i)];
          for (let label = 0; label < day.labels; label++)
            for (let look = 0; look < day.looks; look++)
              for (let move = 0; move < day.moves; move++) {
                all++;
                if (day.guests.every((g: string) => k.kkVisit(g, { rows, label, look, move }).out === 'stay')) won++;
              }
        }
      return [won, all];
    });
    expect(share.slice(0, 5).map((d: number[]) => d[0])).toEqual([36, 60, 1272, 1044, 35792]);
    const [won, all] = share[5];
    expect(won / all).toBeGreaterThan(0.015);
    expect(won / all).toBeLessThan(0.05);
  }, 60_000);

  it('lets the daughter on the telephone judge by the words alone', () => {
    const visit = (code: string) => k.kkVisit('denwa', page(code));
    // 見た目は伝わらない
    for (const code of ['x-0-0-0', 'x-0-3-0', 'kx-0-3-0']) expect(visit(code).why, code).toBe('found');
    // 分からない言葉は通りすぎる。電池が残れば、娘が来てやる
    expect(visit('x-3-0-0').why).toBe('visit');
    expect(visit('bx-6-0-0').steps.at(-1).say).toContain('だまらないで');
    // 出口の言葉が分かれば、下は読まない。分からなければ、下まで読み上げて電池が切れる
    expect(visit('xkms-0-0-0').out).toBe('left');
    expect(visit('xkmsc-3-0-0').why).toBe('tired');
    // にげる出口は、口で伝えるぶん高くつく
    expect(visit('kmsx-0-0-0').out).toBe('left');
    expect(visit('kmsx-0-0-1').why).toBe('tired');
    // 1つ前の日までのいい画面でも、この親子は帰さないといけない
    expect(k.KK_DAYS[5].guests).toHaveLength(6);
    expect(k.KK_FREE.guests).toEqual(k.KK_DAYS[5].guests);
  });

  it('has a hand, a short name and a review for every guest', () => {
    for (const g of Object.keys(k.KK_GUESTS)) for (const list of ['KK_HANDS', 'KK_SHORT', 'KK_REVIEWS']) expect(new RegExp(`const ${list} = \\{[\\s\\S]*?\\b${g}:`).test(ui), `${list} ${g}`).toBe(true);
  });

  it('sends the hand of the friend back as letters and seconds, and reads only what that page can hold', () => {
    const p = page('blpktx-3-3-2');
    const trace = [['y', 3], ['b', 5], ['g', 9], ['b', 40], ['t', 41], ['o', 44], ['q', 47], ['n', 50], ['x', 71]];
    const code = k.kkTraceCode(trace);
    expect(code).toBe('y3b2g4b31t1o3q3n3x21');
    expect(k.kkTraceFrom(code, p)).toEqual(trace);
    expect(k.kkTraceSum(trace)).toEqual({ out: 'x', sec: 71, wrong: 5, still: 31, misses: [['「つづける」', 2], ['「利用規約」', 1], ['入ったままのチェック', 1], ['聞きかえされて「つづける」のほう', 1]] });
    expect(k.kkTraceSum(k.kkTraceFrom('z180', p)).out).toBe('z');
    // 終わりがない、終わりのあとがある、そのページにない部品、知らない字、0秒、長すぎる
    for (const bad of ['', 'b3', 'x3b2', 'c3x2', 'm3x2', 'e3x2', 'x0', 'x1234', '<b>3x2', 'b1'.repeat(61) + 'x1']) expect(k.kkTraceFrom(bad, p), bad).toBeNull();
    expect(k.kkTraceFrom('b1'.repeat(k.KK_TRACE_MAX) + 'x1', p)).toHaveLength(61);
  });

  it('counts as a mistake what the page counts, and shows the answer only as a link the site opens', () => {
    expect(Object.keys(k.KK_TRACE).filter((x) => k.KK_TRACE[x].miss).sort().join('')).toBe('abcfghijnt');
    expect([...k.KK_LINKS].map((x: string) => k.KK_TRACE[x].miss)).toEqual(['「利用規約」', '「プライバシー」', '「採用情報」', '「お問い合わせ」']);
    const key = /KK_BACK_KEY = '([^']+)'/.exec(ui)![1]!;
    expect(fromFriend(`${key}bx-0-1-0-12-b3x9`)).toBe(true);
    expect(parseResultHash({ hash: `${key}bcflksmptx`.slice(0, 40) + '-3-3-2-9999-' + 'b999'.repeat(60) + 'x999' })).not.toBe('');
  });
});
