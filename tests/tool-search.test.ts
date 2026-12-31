import { expect, it } from 'vitest';
import { TOOL_SEARCH } from '../src/lib/tool-search';
import { publishedTools } from '../src/lib/tools';

it('has the words of somebody who searches for every tool, short enough for a search result', () => {
  expect(Object.keys(TOOL_SEARCH).toSorted()).toEqual(publishedTools().map((t) => t.slug).toSorted());
  for (const [slug, words] of Object.entries(TOOL_SEARCH)) expect([...words].length, slug).toBeLessThanOrEqual(26);
  expect(new Set(Object.values(TOOL_SEARCH)).size).toBe(Object.keys(TOOL_SEARCH).length);
});
