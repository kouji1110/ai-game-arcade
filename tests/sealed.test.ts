import { describe, expect, it } from 'vitest';
import { decodeSealed, encodeSealed } from '../src/lib/sealed';

describe('sealed handouts', () => {
  it('round-trips Japanese HTML', () => {
    const html = '<p>犯人は<strong>番台の主人</strong>です。🔑</p>\n<ul><li>カード5</li></ul>';
    expect(decodeSealed(encodeSealed(html))).toBe(html);
  });

  it('does not leave the text readable or plainly base64', () => {
    const html = '<p>真相: the culprit is Genzo</p>';
    const payload = encodeSealed(html);
    expect(payload).not.toContain('真相');
    expect(payload).not.toContain('culprit');
    expect(payload).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(payload).not.toBe(Buffer.from(html).toString('base64'));
  });

  it('handles long bodies and surrounding whitespace', () => {
    const html = '雪'.repeat(50000);
    expect(decodeSealed(`\n ${encodeSealed(html)} \n`)).toBe(html);
  });
});
