import { describe, expect, it } from 'vitest';
import { nearPages, steps } from '../src/lib/near-page';

const known = ['/games/hinata-neko/', '/games/yomawari/', '/games/yofuke-oden/', '/stories/matsutake-no-basho/', '/lab/kasa/', '/games/warete-kara/'].map((href) => ({ kind: '', title: href, href }));
const near = (typed: string) => nearPages(typed, known).map((p) => p.href);

describe('the page that is not there', () => {
  it('counts wrong letters, and two that changed places as one', () => {
    expect([steps('neko', 'neko'), steps('neko', 'nko'), steps('neko', 'enko'), steps('', 'abc')]).toEqual([0, 1, 1, 3]);
  });

  it('finds what somebody meant', () => {
    expect(near('/games/hinta-neko/')[0]).toBe('/games/hinata-neko/');
    expect(near('/yomawari')[0]).toBe('/games/yomawari/');
    expect(near('/games/matsutake-no-basho/')[0]).toBe('/stories/matsutake-no-basho/');
    expect(near('/games/Hinata_Neko/index.html')[0]).toBe('/games/hinata-neko/');
    expect(near('/games/warete')[0]).toBe('/games/warete-kara/');
  });

  it('says nothing rather than something far away', () => {
    for (const typed of ['/', '/wp-login.php', '/games/', '/x', '/%E3%81%82/', `/${'a'.repeat(500)}`]) expect(near(typed), typed).toEqual([]);
  });
});
