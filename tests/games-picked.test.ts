import { expect, it } from 'vitest';
import { keepPicked, readPicked } from '../src/lib/games-picked';

const DAY = 86_400_000;
it('keeps what was chosen among the games for a week', () => {
  const kept = keepPicked('min=5', 1000);
  expect(readPicked(kept, 1000 + DAY)).toBe('min=5');
  expect(readPicked(kept, 1000 + 8 * DAY)).toBe('');
  expect(keepPicked('', 1000)).toBeNull();
  for (const broken of [null, '', 'min=5', '{"q":3,"at":1}', 'null']) expect(readPicked(broken, 1000)).toBe('');
});
