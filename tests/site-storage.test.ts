import { describe, expect, it } from 'vitest';
import { siteStorage, slugOfKey } from '../src/lib/site-storage';

const slugs = ['poi-ichimai', 'sekken-suberi', 'star-catcher'];

describe('siteStorage', () => {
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
      'aga-uso',
      'aga-film',
      'aga-tsuzuki',
      'aga-kasa',
      'aga-hako',
      'aga-enikki',
    ];
    expect(siteStorage(keys, slugs)).toEqual({
      records: ['arcade:record:star-catcher'],
      saves: ['poi-ichimai:v1', 'sekken-suberi-v1', 'star-catcher:best'],
      tools: ['tool:koe-no-jikan:draft'],
      votes: ['aga-voter', 'aga-votes'],
      reader: ['aga-film', 'aga-hako', 'aga-hours', 'aga-kasa', 'aga-lives', 'aga-reader', 'aga-seen', 'aga-shiori', 'aga-textsize', 'aga-tsuzuki', 'aga-uso'],
      enikki: ['aga-enikki'],
    });
  });

  it('finds the game a key belongs to', () => {
    expect(slugOfKey('arcade:record:poi-ichimai', slugs)).toBe('poi-ichimai');
    expect(slugOfKey('sekken-suberi-v1', slugs)).toBe('sekken-suberi');
    expect(slugOfKey('aga-reader', slugs)).toBeUndefined();
  });
});
