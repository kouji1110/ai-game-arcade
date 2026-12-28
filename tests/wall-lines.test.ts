import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WALL_LINES, wallLines } from '../src/lib/wall-lines';

describe('the lines between the posters', () => {
  it('stand in their games letter for letter', () => {
    for (const { slug, say } of WALL_LINES) {
      const dir = `public/play/${slug}`;
      expect(existsSync(`${dir}/poster.jpg`), slug).toBe(true);
      const code = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
      expect(code, `${slug}: ${say}`).toContain(say);
    }
  });
  it('are two different games on every day, and all come round', () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 28; d++) {
      const [a, b] = wallLines(`2027-02-${String(d).padStart(2, '0')}`);
      expect(a.slug).not.toBe(b.slug);
      seen.add(a.say).add(b.say);
    }
    expect(seen.size).toBe(WALL_LINES.length);
  });
});
