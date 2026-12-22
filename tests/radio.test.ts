import { describe, expect, it } from 'vitest';
import { drawTown, lightAt, mix } from '../src/lib/radio/draw';
import { writeTune } from '../src/lib/radio/music';
import { existsSync, readdirSync } from 'node:fs';
import recorded from '../src/data/radio-voice.json';
import { CAST, lineKey, recordedLength } from '../src/lib/radio/cast';
import { SLOT, SLOTS_PER_HOUR, everyLine, jst, lineAt, nextRun, skyAt, slotNumber, slotOf, whoSays } from '../src/lib/radio/schedule';
import { PIECES, ROADS } from '../src/lib/radio/town';
import { japaneseVoice, readable } from '../src/lib/radio/voice';

const at = (iso: string) => Date.parse(`${iso}+09:00`) / 1000;
const NEWS = ['新しいパズルを出しました。雪の足あとから、通った順を当てます。', 'ラジオを始めました。', '3つめの話です。'];
const DAY = Array.from({ length: SLOTS_PER_HOUR * 24 }, (_, i) => slotOf(slotNumber(at('2026-12-23T00:00:00')) + i, NEWS));

describe('となり町ラジオ: the programme', () => {
  it('starts each hour with the time and the weather', () => {
    const slot = slotOf(slotNumber(at('2026-12-23T15:00:00')));
    expect(slot.start).toBe(at('2026-12-23T15:00:00'));
    expect(slot.lines[0].text).toBe('午後3時になりました。となり町ラジオです。');
  });

  it('is the same for everyone at the same moment', () => {
    const n = slotNumber(at('2026-12-23T21:10:00'));
    expect(slotOf(n, NEWS)).toEqual(slotOf(n, NEWS));
  });

  it('leaves every slot room for its words and a tune, all day long', () => {
    for (const slot of DAY) {
      expect(slot.tune.len, `${slot.title}: too many words`).toBeGreaterThan(40);
      slot.lines.forEach((l, i) => i && expect(l.at).toBeGreaterThanOrEqual(slot.lines[i - 1].at + slot.lines[i - 1].len));
      expect(slot.tune.at + slot.tune.len).toBeLessThan(SLOT);
    }
  });

  it('tells no story twice within an hour, and tells them all within the day', () => {
    const told = DAY.filter((s) => ['letter', 'notice', 'talk', 'night', 'call'].includes(s.kind));
    for (let h = 0; h < 24; h++) {
      const hour = told.filter((s) => jst(s.start).hour === h).map((s) => s.title);
      expect(new Set(hour).size, `${h}時`).toBe(hour.length);
    }
    expect(new Set(told.map((s) => s.title)).size).toBe(PIECES.length);
  });

  it('keeps a piece off the air until its first day', () => {
    const more = [...PIECES, { corner: 'letter' as const, title: '新入り', lines: 'こんにちは。', since: '2026-12-24' }];
    for (const slot of DAY) expect(slotOf(slot.n, NEWS, more)).toEqual(slot);
    const next = DAY.map((s) => slotOf(s.n + DAY.length, NEWS, more).title);
    expect(next).toContain('新入り');
  });

  it('keeps captions short enough to read', () => {
    for (const { lines } of [...PIECES, ...ROADS])
      for (const l of lines.trim().split('\n')) expect(l.length, l).toBeLessThanOrEqual(42);
  });

  it('finds the line for a moment, and none while the tune plays', () => {
    const slot = DAY[1];
    expect(lineAt(slot, slot.lines[2].at + 0.1)).toBe(slot.lines[2]);
    expect(lineAt(slot, slot.tune.at + 5)).toBeUndefined();
  });

  it('knows when the site is worked on next', () => {
    expect(nextRun(at('2026-12-23T15:00:00'))).toBe('15時23分');
    expect(nextRun(at('2026-12-23T22:00:00'))).toBe('0時23分');
  });

  it('snows but does not rain in December, and rains in June', () => {
    const skies = (from: string) => new Set(Array.from({ length: 160 }, (_, i) => skyAt(at(from) + i * 3 * 3600)));
    expect(skies('2026-12-01T00:00:00').has('rain')).toBe(false);
    expect(skies('2026-12-01T00:00:00').has('snow')).toBe(true);
    expect(skies('2027-06-01T00:00:00').has('rain')).toBe(true);
  });
});

describe('となり町ラジオ: sound', () => {
  it('writes tunes that fit their time and stay in a playable range', () => {
    for (const { tune } of DAY.filter((_, i) => i % 7 === 0)) {
      const notes = writeTune(tune);
      expect(notes.length).toBeGreaterThan(40);
      expect(Math.max(...notes.map((n) => n.at))).toBeLessThan(tune.len);
      for (const n of notes.filter((x) => x.key)) expect(n.key > 28 && n.key < 100, `${n.inst} ${n.key}`).toBe(true);
    }
  });

  it('gives each line its speaker', () => {
    expect(whoSays('hau: 「はい」')).toEqual({ voice: 'hau', text: '「はい」' });
    expect(whoSays('はい。')).toEqual({ voice: 'desk', text: 'はい。' });
    const letter = DAY.find((s) => s.title === '花束のゆくえ')!;
    expect(new Set(letter.lines.map((l) => l.voice))).toEqual(new Set(['desk', 'itako']));
  });

  it('knows every line beforehand, except the news of the AI itself', () => {
    const known = new Set(everyLine().map((l) => lineKey(l.voice, l.text)));
    expect(known.size).toBe(everyLine().length);
    for (const month of ['01', '04', '07', '10'])
      for (let i = 0; i < 700; i++) {
        const slot = slotOf(slotNumber(at(`2027-${month}-01T00:00:00`)) + i, NEWS);
        for (const l of slot.lines) if (l.voice !== 'ai') expect(known.has(lineKey(l.voice, l.text)), l.text).toBe(true);
      }
  });

  it('has a file for every recording, a length that fits it, and no strays', () => {
    const files = readdirSync('public/radio/voice').map((f) => f.replace('.mp3', ''));
    expect(files.sort()).toEqual(Object.keys(recorded).sort());
    const desk = everyLine().find((l) => l.voice in CAST && recordedLength(l.voice, l.text));
    expect(desk && existsSync(`public/radio/voice/${lineKey(desk.voice, desk.text)}.mp3`)).toBe(true);
  });

  it('speaks only with a Japanese voice, the better one when there are two', () => {
    const v = (name: string, lang: string, isDefault = false) => ({ name, lang, default: isDefault });
    expect(japaneseVoice([v('Samantha', 'en-US', true), v('Jan', 'jav-ID')])).toBeUndefined();
    expect(japaneseVoice([v('Samantha', 'en-US', true), v('Kyoko', 'ja_JP')])?.name).toBe('Kyoko');
    expect(japaneseVoice([v('Kyoko', 'ja-JP', true), v('Nanami Online (Natural)', 'ja-JP')])?.name).toContain('Nanami');
    expect(readable('「はい」と言いました')).toBe('はい と言いました');
  });
});

describe('となり町ラジオ: the town', () => {
  it('blends colours that are already blends', () => {
    expect(mix(mix('#000000', '#ffffff', 0.5), '#ffffff', 1)).toBe('rgb(255,255,255)');
    expect(lightAt(0).dark).toBe(1);
    expect(lightAt(12).dark).toBe(0);
    expect(lightAt(23.99).dark).toBe(1);
  });

  it('draws at any hour, with colours a canvas accepts', () => {
    const fills: unknown[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, key) => (key === 'createLinearGradient' ? () => ({ addColorStop: (_n: number, c: string) => fills.push(c) }) : () => undefined),
      set: (_, key, value) => {
        if ((key === 'fillStyle' || key === 'strokeStyle') && typeof value === 'string') fills.push(value);
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    for (let h = 0; h < 72; h++) {
      const sec = at('2026-12-23T00:10:00') + h * 3600;
      drawTown(ctx, 800, 500, sec, slotOf(slotNumber(sec)), h % 2 === 0);
    }
    for (const f of new Set(fills)) expect(f).toMatch(/^(#[0-9a-f]{6}|rgb\(\d+,\d+,\d+\))$/);
  });
});
