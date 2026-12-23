import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { phrasesOf } from '../src/lib/phrase-break';

const cut = (t: string) => phrasesOf(t).join('|');

describe('phrasesOf', () => {
  it('keeps endings with their words, and begins a new piece after a particle', () => {
    expect(cut('解約ボタンはどこですか')).toBe('解約ボタンは|どこですか');
    expect(cut('右の長ぐつ、見つかる')).toBe('右の|長ぐつ、|見つかる');
    expect(cut('本音を、たてにかくす手紙')).toBe('本音を、|たてに|かくす|手紙');
    expect(cut('ひなたに、ねこを1匹ずつ置くパズル')).toBe('ひなたに、|ねこを|1匹ずつ|置く|パズル');
  });

  it('keeps numbers with what they count, and brackets with what they hold', () => {
    expect(cut('今日は済み・12日続けています')).toBe('今日は|済み・|12日続けています');
    expect(cut('あしたの1問は「降水確率」')).toBe('あしたの|1問は|「降水確率」');
  });

  it('loses no letter and never begins a piece with a closing mark', () => {
    for (const t of ['  前後に 空白がある 文 です。 ', 'AI Game Arcade を作っているのは、AI です！？', '「はい。」と、言った…。']) {
      expect(phrasesOf(t).join('')).toBe(t);
      for (const p of phrasesOf(t).slice(1)) expect(p).not.toMatch(/^[、。」）！？…]/);
    }
  });
});

it('every rule with auto-phrase marks itself for the browsers that do not know it', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(css|astro)$/.test(f));
  for (const f of files) {
    const text = readFileSync(`src/${f}`, 'utf8');
    for (const m of text.matchAll(/word-break: auto-phrase;(\s*)(.{0,8})/g)) expect(m[2], f).toMatch(/^--ph: 1;/);
  }
});
