import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, groundIn } from '../src/lib/tool-sheet';

const signs = readdirSync('tool-signs').filter((f) => f.endsWith('.html'));

describe('the wall under a tool', () => {
  it('has the ground of the sign, and words that read on it', () => {
    expect(groundIn('kagi', '<style>body{background:#2f7a5f}</style>')).toEqual({ ground: '#2f7a5f', ink: '#ffffff', fills: false, stands: false });
    expect(groundIn('hako', '<style>body{background:#f3a6b4}</style>')).toEqual({ ground: '#f3a6b4', ink: '#0f1014', fills: false, stands: true });
    expect(groundIn('x', '<p>')).toBeUndefined();
    for (const f of signs) {
      const wall = groundIn(f.slice(0, -5), readFileSync(`tool-signs/${f}`, 'utf8'));
      expect(wall, f).toBeDefined();
      expect(contrast(wall!.ground, wall!.ink), f).toBeGreaterThan(4.5);
    }
  });
});
