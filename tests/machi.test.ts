import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DISTRICTS, MACHI_KEY, PLACES, TILE, addBeen, parseBeen, placeId, placeOf, timeOfDay, tortoiseAt } from '../src/lib/machi';
import { drawDistrict, housesOf } from '../src/lib/machi-art';
import { drawGround, origins, wet } from '../src/lib/machi-ground';
import { otherSide } from '../src/lib/machi-time';
import { siteStorage } from '../src/lib/site-storage';

const jst = (s: string) => Date.parse(`${s}:00+09:00`);

describe('町の地図', () => {
  it('gives each place one id and keeps it inside its picture', () => {
    expect(new Set(PLACES.map((p) => p.ref)).size).toBe(PLACES.length);
    expect(new Set(PLACES.map((p) => placeId(p.ref))).size).toBe(PLACES.length);
    for (const p of PLACES) {
      // A wide district is two pictures side by side; a place keeps inside its half.
      const x = p.district.wide ? p.x % TILE.w : p.x;
      expect(x, p.ref).toBeGreaterThan(80);
      expect(x, p.ref).toBeLessThan(TILE.w - 80);
      expect(p.y, p.ref).toBeGreaterThan(120);
      expect(p.y, p.ref).toBeLessThan(TILE.h - 50);
    }
  });

  it('keeps the buildings of a district apart, so their buttons do not overlap', () => {
    for (const d of DISTRICTS)
      for (const a of d.places)
        for (const b of d.places) if (a !== b && Math.abs(a.y - b.y) < 90) expect(Math.abs(a.x - b.x), `${a.ref} ${b.ref}`).toBeGreaterThan(200);
  });

  it('points only at works that exist, and names the pages', () => {
    const has = {
      game: readdirSync('public/play'),
      art: readdirSync('public/art'),
      story: readdirSync('src/content/stories').map((f) => f.replace(/\.md$/, '')),
      uso: readdirSync('src/data/uso').map((f) => f.replace(/\.ts$/, '')),
    };
    for (const p of PLACES) {
      const [shelf, slug] = p.ref.split(':') as [keyof typeof has | 'page', string];
      if (shelf === 'page') expect(p.label && p.kind, p.ref).toBeTruthy();
      else expect(has[shelf], p.ref).toContain(slug);
    }
    expect(placeOf('game:nai')).toBeUndefined();
  });

  it('draws every district with sound numbers', () => {
    for (const d of DISTRICTS) {
      const { base, lights } = drawDistrict(d.id);
      expect(base).toContain('<rect');
      expect(lights).not.toBe('');
      expect(base + lights).not.toMatch(/NaN|undefined|Infinity/);
    }
    expect(() => drawDistrict('nai')).toThrow('nai');
  });

  it('draws the land once for the whole map, and keeps the stream clear of houses', () => {
    for (const shape of ['wide', 'tall'] as const) {
      const { svg, w, h } = drawGround(shape);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(h / TILE.h).toBe(shape === 'wide' ? 20 : 40);
      expect(w).toBe(shape === 'wide' ? 1440 : 720);
      expect(Object.keys(origins(shape).at)).toEqual(DISTRICTS.map((d) => d.id));
      // The boat is the one place that belongs on water.
      for (const p of PLACES.filter((q) => q.ref !== 'art:mumeito-sokuryozu'))
        for (const dy of [0, -40, -80]) expect(wet(shape, p.district.id, p.x, p.y + dy), `${shape} ${p.ref}`).toBe(false);
    }
    // On the map a district brings its houses only.
    expect(drawDistrict('ie', false).base).not.toContain('height="560"');
  });

  it('tells the time of day', () => {
    expect([4, 6, 12, 17, 18].map(timeOfDay)).toEqual(['night', 'morning', 'day', 'evening', 'night']);
  });
});

describe('地球のうらがわ', () => {
  it('has its light twelve hours later, by the same function the page sends as text', () => {
    const sent = new Function(`return (${otherSide})`)() as typeof otherSide;
    for (let h = 0; h < 24; h++) expect(sent(timeOfDay(h))).toBe({ morning: 'evening', day: 'night', evening: 'morning', night: 'day' }[timeOfDay(h)]);
    expect(timeOfDay(12)).toBe('day');
    expect(otherSide(timeOfDay(12))).toBe(timeOfDay(0));
  });

  it('hangs its houses on the map, without snow, and stands them up for the row of shadows', () => {
    const hanging = drawDistrict('uragawa', false).base;
    expect(hanging.match(/rotate\(180/g)!.length).toBeGreaterThan(12);
    expect(hanging).not.toContain('yuki');
    for (const [ref, art] of housesOf('uragawa')) expect(art.base, ref).not.toContain('rotate(180');
    expect(drawDistrict('uragawa', false).base).toBe(hanging);
  });
});

describe('the first view of the map', () => {
  const file = (f: string) => readFileSync(f, 'utf8');

  it('has the right light before anything is painted: the same clock, sent as text', () => {
    // The page writes this function into itself, so it may lean on nothing outside of it.
    const sent = new Function(`return (${timeOfDay})`)() as typeof timeOfDay;
    for (let h = 0; h < 24; h++) expect(sent(h)).toBe(timeOfDay(h));
  });

  it('paints the hills of the pass in the light that lies over the map below them', () => {
    const light = file('src/styles/machi-light.css');
    const pass = file('src/components/MachiPass.astro');
    for (const time of ['morning', 'evening', 'night']) {
      const wash = new RegExp(`data-time='${time}'\\] \\.machi-dusk \\{\\s*fill: (#[0-9a-f]{6})`).exec(light)?.[1];
      expect(wash, time).toBeTruthy();
      expect(pass, time).toContain(`${time}: '${wash}'`);
    }
    // The far hills of the map's own first row, which the sky stands on.
    expect(drawDistrict('touge', false).base).toContain('#769877');
    expect(pass).toContain("near: '#769877'");
  });

  it('starts with the town: no row of rooms, no search field and no sentence before the map', () => {
    const page = file('src/pages/machi/index.astro');
    expect(page).toContain('roomsRow={false}');
    expect(page.indexOf('<MachiPass')).toBeLessThan(page.indexOf('data-map'));
    expect(page).not.toContain('page-head');
    // On a phone nothing on it may keep a finger, and the ground is drawn in the page, not fetched.
    const css = ['machi', 'machi-pass', 'machi-hud'].map((f) => file(`src/styles/${f}.css`)).join('');
    expect(css).not.toMatch(/touch-action|overflow(-y)?: (auto|scroll)/);
  });
});

describe('カメの部長', () => {
  it('sleeps at home at night and moves every hour of the day', () => {
    expect(tortoiseAt(jst('2026-12-23T03:00'))).toEqual({ ref: 'game:engawa-ohajiki', mood: 'asleep', until: 7 });
    expect(tortoiseAt(jst('2026-12-23T18:00')).mood).toBe('asleep');
    const day = Array.from({ length: 11 }, (_, i) => tortoiseAt(jst(`2026-12-23T${String(7 + i).padStart(2, '0')}:30`)).ref);
    expect(new Set(day).size).toBe(11);
    expect(tortoiseAt(jst('2026-12-23T09:01'))).toEqual(tortoiseAt(jst('2026-12-23T09:59')));
  });

  it('is at the bridge at 5 on Tuesdays and Thursdays only', () => {
    expect(tortoiseAt(jst('2026-12-22T17:10')).ref).toBe('uso:bucho');
    expect(tortoiseAt(jst('2026-12-24T17:10')).mood).toBe('office');
    expect(tortoiseAt(jst('2026-12-23T17:10')).mood).toBe('out');
  });

  // 70 days, not 42: with 209 stops (11 × 19) a place met only at 17:00 can fall on a Tuesday or Thursday twice running.
  it('gets to every place in the end', () => {
    const seen = new Set<string>();
    for (let h = 0; h < 24 * 70; h++) seen.add(tortoiseAt(jst('2026-12-23T00:10') + h * 3_600_000).ref);
    expect(seen.size).toBe(PLACES.length);
  });

  it('never lets the page give away the answer of うそさがし', () => {
    for (const f of ['src/pages/machi/index.astro', 'src/components/MachiPass.astro', 'src/components/MachiHud.astro', 'src/scripts/machi/town.ts', 'src/scripts/machi/hud.ts'])
      expect(readFileSync(f, 'utf8'), f).not.toContain('大江');
  });
});

describe('行ったところ', () => {
  it('keeps a list of addresses, once each, and survives bad data', () => {
    expect(parseBeen(null)).toEqual([]);
    expect(parseBeen('{')).toEqual([]);
    expect(parseBeen('{"a":1}')).toEqual([]);
    expect(parseBeen('["/a/",3]')).toEqual(['/a/']);
    expect(addBeen(['/a/'], '/a/')).toEqual(['/a/']);
    expect(addBeen(['/a/'], '/b/')).toEqual(['/a/', '/b/']);
    expect(siteStorage([MACHI_KEY], []).reader).toEqual([MACHI_KEY]);
  });
});
