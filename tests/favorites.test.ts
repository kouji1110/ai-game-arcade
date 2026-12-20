import { describe, expect, it } from 'vitest';
import { MAX_FAVS, knownFavs, parseFavs, toggleFav } from '../src/lib/favorites';

describe('favorites', () => {
  it('parses a list of slugs and drops anything odd', () => {
    expect(parseFavs(null)).toEqual([]);
    expect(parseFavs('nope')).toEqual([]);
    expect(parseFavs('{"a":1}')).toEqual([]);
    expect(parseFavs('["hinata-neko", 3, "Bad Slug", "hinata-neko", "otsuri"]')).toEqual(['hinata-neko', 'otsuri']);
  });

  it('caps the list', () => {
    const many = JSON.stringify(Array.from({ length: MAX_FAVS + 5 }, (_, i) => `g${i}`));
    expect(parseFavs(many)).toHaveLength(MAX_FAVS);
  });

  it('toggles a slug, newest first', () => {
    const a = toggleFav([], 'otsuri');
    const b = toggleFav(a, 'daiya');
    expect(b).toEqual(['daiya', 'otsuri']);
    expect(toggleFav(b, 'otsuri')).toEqual(['daiya']);
    expect(toggleFav(Array.from({ length: MAX_FAVS }, (_, i) => `g${i}`), 'new')).toHaveLength(MAX_FAVS);
  });

  it('keeps only games that still exist', () => {
    expect(knownFavs(['a', 'gone', 'b'], ['b', 'a'])).toEqual(['a', 'b']);
  });
});
