import { describe, expect, it } from 'vitest';
import { byMinutes, inWords } from '../src/lib/game-index';

const game = (id: string, description = '石けんをはじく。人がすべる。') => ({ id, title: id, description });

describe('the list of games in words', () => {
  it('names every game exactly once, also one that has no plan', () => {
    const ids = ['self-timer', 'ichihaime', 'sekken-suberi', 'a-new-game'];
    const listed = byMinutes(ids.map((id) => game(id))).flatMap((g) => g.games.map((x) => x.id));
    expect(listed.sort()).toEqual([...ids].sort());
  });
  it('says what one does, in one or two short sentences', () => {
    expect(inWords('荷物を上から落として、押し入れにすきまなくしまうパズル。毎日5問。')).toBe('荷物を上から落として、押し入れにすきまなくしまうパズル');
    expect(inWords('夜の団地。ついている明かりをぜんぶ消します。毎日かわります。')).toBe('夜の団地。ついている明かりをぜんぶ消します');
    expect(inWords('目かくしをした家族に「上」「そこ！」と声をかけて顔を作る。負けはない。')).toBe('目かくしをした家族に「上」「そこ！」と声をかけて顔を作る');
  });
});
