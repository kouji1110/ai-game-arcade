import { describe, expect, it } from 'vitest';
import { siteStorage, slugOfKey } from '../src/lib/site-storage';
import * as KEYS from '../src/lib/storage-keys';

const slugs = ['poi-ichimai', 'sekken-suberi', 'star-catcher'];

describe('siteStorage', () => {
  it('knows every key the site keeps, so that a visitor can find and delete it', () => {
    // These live in sessionStorage and go with the tab.
    const session: string[] = [KEYS.PLAN_KEY, KEYS.SEEN_BASE_KEY, KEYS.RUSU_BASE_KEY, KEYS.GAMES_PICKED_KEY, KEYS.GAMES_ALL_KEY, KEYS.STORIES_ALL_KEY, KEYS.TOOLS_ALL_KEY, KEYS.GALLERY_ALL_KEY, KEYS.KNOWN_ASKED];
    const lasting = Object.values(KEYS).filter((k) => !session.includes(k));
    const known = Object.values(siteStorage(lasting, slugs)).flat();
    expect(lasting.filter((k) => !known.includes(k))).toEqual([]);
  });

  it('sorts only this site’s keys into records, saves and reader settings', () => {
    const keys = [
      'other-site:token',
      'arcade:record:star-catcher',
      'sekken-suberi-v1',
      'aga-reader',
      'aga-textsize',
      'aga-shiori',
      'aga-seen',
      'aga-hours',
      'aga-lives',
      'poi-ichimai:v1',
      'star-catcher:best',
      'poi-ichimai2:x',
      'tool:koe-no-jikan:draft',
      'aga-voter',
      'aga-votes',
      'aga-kuma',
      'aga-uso',
      'aga-film',
      'aga-tsuzuki',
      'aga-kasa',
      'aga-hako',
      'aga-enikki',
      'aga-album',
    ];
    expect(siteStorage(keys, slugs)).toEqual({
      records: ['arcade:record:star-catcher'],
      saves: ['poi-ichimai:v1', 'sekken-suberi-v1', 'star-catcher:best'],
      tools: ['tool:koe-no-jikan:draft'],
      votes: ['aga-kuma', 'aga-voter', 'aga-votes'],
      reader: ['aga-film', 'aga-hako', 'aga-hours', 'aga-kasa', 'aga-lives', 'aga-reader', 'aga-seen', 'aga-shiori', 'aga-textsize', 'aga-tsuzuki', 'aga-uso'],
      enikki: ['aga-enikki'],
      album: ['aga-album'],
    });
  });

  it('finds the game a key belongs to', () => {
    expect(slugOfKey('arcade:record:poi-ichimai', slugs)).toBe('poi-ichimai');
    expect(slugOfKey('sekken-suberi-v1', slugs)).toBe('sekken-suberi');
    expect(slugOfKey('aga-reader', slugs)).toBeUndefined();
  });
});
