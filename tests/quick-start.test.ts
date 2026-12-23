import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { begins, isNewTo } from '../src/lib/quick-start';

/** The id of the first button on the poster of a game, as its page is written. */
const firstOf = (slug: string) => {
  const html = readFileSync(`public/play/${slug}/index.html`, 'utf8');
  const at = html.indexOf('poster-menu');
  return at < 0 ? undefined : /<button\b[^>]*\bid="([^"]+)"/.exec(html.slice(at))?.[1];
};

describe('straight into the first round', () => {
  it('only where the first button simply begins', () => {
    const slugs = readdirSync('public/play').filter((d) => existsSync(`public/play/${d}/game.json`));
    const straight = slugs.filter((s) => begins(firstOf(s)));
    expect(straight.length).toBeGreaterThan(20);
    // These ask first: today's puzzle or one's own pace, alone or together.
    for (const s of ['daiya', 'hinata-neko', 'kotatsu-kara', 'muzai-no-houga', 'yoyaku-gomei', 'oshiire']) expect(straight, s).not.toContain(s);
  });

  it('asks somebody who has played before', () => {
    expect(isNewTo('yomawari', ['aga-recent', 'poi-ichimai:best'])).toBe(true);
    expect(isNewTo('yomawari', ['yomawari:night'])).toBe(false);
    expect(isNewTo('yomawari', ['arcade:record:yomawari'])).toBe(false);
  });
});
