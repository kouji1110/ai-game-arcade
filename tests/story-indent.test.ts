import { describe, expect, it } from 'vitest';
import { needsFirstIndent } from '../src/lib/story-indent';

describe('needsFirstIndent', () => {
  it('is true when the trimmed first paragraph lost its indent', () => {
    expect(needsFirstIndent('十二月の荷物は。\n\n　歳暮の油。\n\n---\n\n　火曜日')).toBe(true);
  });

  it('is false for dialogue, kept indents, unindented text and one paragraph', () => {
    expect(needsFirstIndent('「おはよう」\n\n　次')).toBe(false);
    expect(needsFirstIndent('　もうある\n\n　次')).toBe(false);
    expect(needsFirstIndent('ふつうの文\n\nふつうの文')).toBe(false);
    expect(needsFirstIndent('一段落')).toBe(false);
  });
});
