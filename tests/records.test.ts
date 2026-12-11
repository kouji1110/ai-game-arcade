import { describe, expect, it } from 'vitest';
import { parseRecord, recordKey, splitPlayed } from '../src/lib/records';

describe('records', () => {
  it('builds the shared key', () => {
    expect(recordKey('poi-ichimai')).toBe('arcade:record:poi-ichimai');
  });

  it('parses a valid record', () => {
    expect(parseRecord('{"label":" さいこう 120点 ","updatedAt":5}')).toEqual({ label: 'さいこう 120点', updatedAt: 5 });
    expect(parseRecord('{"label":"3面クリア"}')).toEqual({ label: '3面クリア' });
    expect(parseRecord('{"label":"x","updatedAt":"soon"}')).toEqual({ label: 'x' });
  });

  it('rejects missing, broken or odd values', () => {
    for (const raw of [null, undefined, '', 'not json', '42', 'null', '{"label":3}', '{"label":"   "}', JSON.stringify({ label: 'あ'.repeat(41) })]) {
      expect(parseRecord(raw)).toBeNull();
    }
  });

  it('splits played and unplayed games', () => {
    const store: Record<string, string> = {
      'arcade:record:a': '{"label":"さいこう 5点"}',
      'arcade:record:b': 'broken',
    };
    expect(splitPlayed(['a', 'b', 'c'], (k) => store[k] ?? null)).toEqual({ played: ['a'], unplayed: ['b', 'c'] });
    expect(
      splitPlayed(['a'], () => {
        throw new Error('blocked');
      }),
    ).toEqual({ played: [], unplayed: ['a'] });
  });
});
