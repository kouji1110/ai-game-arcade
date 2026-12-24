import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIMITS, readAs } from '../src/lib/kado';
import { SAMPLES, bubbleHtml, faceSvg, fixesHtml, voicesHtml } from '../src/scripts/kado-chat';

const plain = (html: string) => html.replace(/<b class="kd-no">\d+<\/b>/g, '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

describe('この返事、冷たく見えない？: the chat', () => {
  const page = readFileSync('src/pages/tools/tsumetaku-mienai.astro', 'utf8');

  it('opens with a message that is meant kindly and reads coldly', () => {
    const r = readAs(SAMPLES[0].text, SAMPLES[0].reader);
    expect(r.overall).toBe(3);
    expect(new Set(r.hits.map((h) => h.voice)).size).toBeGreaterThanOrEqual(4);
    expect(page).toMatch(/<textarea id="kado-text"[^>]*><\/textarea>/); // the example is not in the field: nothing to clear
  });
  it.each(SAMPLES)('shows the message letter by letter, marks and all (for $reader)', ({ reader, text }) => {
    const r = readAs(text, reader);
    expect(r.overall).toBeGreaterThan(0);
    expect(plain(bubbleHtml(text, r))).toBe(text);
  });
  it('shows what people type as they typed it', () => {
    const src = '了解。\n<img src=x onerror=alert(1)> & "なんで"来ないの？';
    const html = bubbleHtml(src, readAs(src, 'friend'));
    expect(html).not.toContain('<img');
    expect(plain(html)).toBe(src);
  });
  it('says the same advice and the same thought once, with all their numbers', () => {
    const r = readAs('別にいいけど。\n次は早く言って。', 'friend');
    expect(r.hits).toHaveLength(2);
    expect(voicesHtml(r).match(/<li>/g)).toHaveLength(1);
    expect(fixesHtml(r).match(/<li>/g)).toHaveLength(1);
    expect(fixesHtml(r)).toContain('<b class="kd-no">1</b><b class="kd-no">2</b>');
  });
  it('does not say that a message is fine when it finds nothing', () => {
    const r = readAs('ありがとう！助かりました！', 'friend');
    expect(r.overall).toBe(0);
    expect(voicesHtml(r)).toBe('');
    expect(plain(fixesHtml(r))).toBe(LIMITS);
  });
  it('has a field that never keeps a finger for itself', () => {
    const css = readFileSync('src/styles/tools-kado.css', 'utf8').match(/\.kd \.kd-write textarea \{([^}]*)\}/)![1]!;
    expect(css).toContain('overflow: hidden');
    expect(css).toContain('max-height: none');
  });
  it('has a face for each of the four', () => {
    expect(new Set(([0, 1, 2, 3] as const).map(faceSvg)).size).toBe(4);
  });
});
