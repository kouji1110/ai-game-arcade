import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { joinPhrases, phrasesOf } from '../src/lib/phrase-break';

// Safari knows no `word-break: auto-phrase`. Games are self-contained, so each keeps its own copy of phrase.js.
const PLAY = join(import.meta.dirname, '../public/play');
const script = readFileSync(join(import.meta.dirname, '../templates/phrase.js'), 'utf8');
const games = readdirSync(PLAY).filter((slug) => existsSync(join(PLAY, slug, 'phrase.js')));

/** The plain script, loaded where there is no page: it only hands out its functions. */
const sandbox = { Intl } as { Intl: typeof Intl; gamePhrase?: { joinPhrases: typeof joinPhrases; phrasesOf: typeof phrasesOf } };
runInNewContext(script, sandbox);

describe('templates/phrase.js', () => {
  it('cuts as src/lib/phrase-break.ts does', () => {
    const texts = [
      '解約ボタンはどこですか',
      '右の長ぐつ、見つかる',
      '本音を、たてにかくす手紙',
      'ひなたに、ねこを1匹ずつ置くパズル',
      '今日は済み・12日続けています',
      'あしたの1問は「降水確率」',
      '  前後に 空白がある 文 です。 ',
      '「はい。」と、言った…。',
      'ご予約は5名様です。お部屋の名前を呼んでください。',
      '押したままなぞると、× をまとめて付けられます。\nもう一度押すと消えます。',
    ];
    for (const t of texts) expect([...sandbox.gamePhrase!.phrasesOf(t)].join('|'), t).toBe(phrasesOf(t).join('|'));
  });
});

describe.each(games)('phrase.js in %s', (slug) => {
  const dir = join(PLAY, slug);
  const html = readFileSync(join(dir, 'index.html'), 'utf8');

  it('is the shared script as it is, and is loaded', () => {
    expect(readFileSync(join(dir, 'phrase.js'), 'utf8')).toBe(script);
    expect(html).toContain('<script src="phrase.js" defer></script>');
  });

  it('marks the text to be cut', () => {
    const sheets = readdirSync(dir).filter((f) => f.endsWith('.css') || f === 'index.html');
    const all = sheets.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(all).toMatch(/word-break: auto-phrase;\s*--ph: 1;/);
    // Every rule that asks Chrome for phrases marks itself too (title.css is a copy; it inherits the mark from body).
    for (const f of sheets.filter((f) => f !== 'title.css'))
      expect(readFileSync(join(dir, f), 'utf8'), f).not.toMatch(/word-break: auto-phrase;(?!\s*--ph: 1)/);
  });
});
