import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DOOR_PICTURES, doorPicture, type DoorId } from '../src/lib/home-doors';
import { luminance } from '../src/lib/picture-wall';
import { WEEKS } from '../src/lib/week-picks';

const ids = Object.keys(DOOR_PICTURES) as DoorId[];

it('hangs pictures that are there, on walls their words can be read on', () => {
  for (const p of ids.flatMap((id) => DOOR_PICTURES[id])) {
    expect(existsSync(`public/${p.pic}`), p.pic).toBe(true);
    const wall = luminance([1, 3, 5].map((i) => parseInt(p.wall.slice(i, i + 2), 16)));
    const contrast = p.light ? 1.05 / (wall + 0.05) : (wall + 0.05) / 0.056;
    expect(contrast, p.pic).toBeGreaterThan(4.5);
  }
});

it('changes them by the day, and never repeats a picture of 今週の3本', () => {
  for (const id of ids) expect(doorPicture(id, '2027-01-02')).not.toEqual(doorPicture(id, '2027-01-03'));
  for (const week of WEEKS) {
    const shown = week.picks.map((p) => p.pic);
    for (const id of ids) expect(shown).not.toContain(doorPicture(id, week.from, shown).pic);
  }
});
