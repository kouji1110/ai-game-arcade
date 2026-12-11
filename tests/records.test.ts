import { describe, expect, it } from 'vitest';
import { parseRecord, recordKey } from '../src/lib/records';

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
});
