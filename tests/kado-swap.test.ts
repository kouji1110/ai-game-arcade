import { describe, expect, it } from 'vitest';
import { READERS, readAs, type Reader } from '../src/lib/kado';
import { CORPUS } from '../src/lib/kado-corpus';
import { applySwap, swapsFor, weight } from '../src/lib/kado-swap';
import { SAMPLES, swapsHtml } from '../src/scripts/kado-chat';

const press = (text: string, reader: Reader, no = 1) => {
  const swap = swapsFor(text, reader, readAs(text, reader)).find((s) => s.no === no)!;
  return applySwap(text, swap);
};

describe('この返事、冷たく見えない？: other ways to say it', () => {
  it('always makes a message lighter, for every reader, and leaves nothing to fill in', () => {
    for (const { text } of [...SAMPLES, ...CORPUS])
      for (const reader of Object.keys(READERS) as Reader[]) {
        const r = readAs(text, reader);
        for (const s of swapsFor(text, reader, r)) {
          const next = applySwap(text, s);
          expect(weight(readAs(next, reader)), `${reader}: ${next}`).toBeLessThan(weight(r));
          expect(next).not.toMatch(/[○〜「]|。。|、、|、。|undefined/);
          expect(next.trim()).not.toBe('');
        }
      }
  });
  it.each(SAMPLES)('calms the reader of an example when one keeps pressing the first one (for $reader)', ({ reader, text }) => {
    let now: string = text;
    for (let i = 0; i < 8; i++) {
      const s = swapsFor(now, reader, readAs(now, reader))[0];
      if (!s) break;
      now = applySwap(now, s);
    }
    expect(readAs(now, reader).overall, now).toBeLessThanOrEqual(1);
  });
  it('rewrites only the place that was pressed', () => {
    expect(press('資料まだですか？\nよろしくお願いします。', 'boss')).toBe('資料は、いつごろになりそうでしょうか。急がせてしまっていたら、すみません。\nよろしくお願いします。');
    expect(press('要は、やっといて', 'coworker', 2)).toBe('要は、やっておいていただけますか。');
    expect(press('昨日は楽しかった！ 勉強しろ', 'friend')).toBe('昨日は楽しかった！ 勉強してもらえる？');
    // said by the first person who tried it: a day that is already named, and an order in the middle of a line
    expect(press('明日は無理。来週にして。', 'coworker')).toBe('申し訳ありません、明日は難しそうです。来週にして。');
    expect(press('明日は無理。来週にして。', 'coworker', 2)).toBe('明日は無理。来週にしていただけますか。');
    expect(press('なんで？？', 'friend')).not.toContain('？？');
  });
  it('keeps typed text from becoming HTML', () => {
    expect(swapsHtml(swapsFor('<b>行くべきです', 'boss', readAs('<b>行くべきです', 'boss')))).not.toContain('<b>行');
  });
});
