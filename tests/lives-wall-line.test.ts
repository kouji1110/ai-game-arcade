import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the line under each print of /lives/', () => {
  it('is there for everybody who is published, and no two are alike', () => {
    const dir = 'src/content/lives';
    const lines = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).filter((s) => !/^draft: true$/m.test(s)).map((s) => /^who: (.+)$/m.exec(s)?.[1] ?? '');
    for (const line of lines) expect([...line].length, line).toBeGreaterThanOrEqual(4);
    expect(new Set(lines).size).toBe(lines.length);
  });
});
