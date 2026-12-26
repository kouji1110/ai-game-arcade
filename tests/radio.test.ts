import { onAir } from '../src/lib/radio/now';
import { nowList } from '../src/lib/radio/now-list';
import { describe, expect, it } from 'vitest';
import { drawTown, lightAt, mix } from '../src/lib/radio/draw';
import { SONGS, chordOf } from '../src/lib/radio/harmony';
import { sampleOf } from '../src/lib/radio/instruments';
import { chordAt, writeMelody } from '../src/lib/radio/melody';
import { BANDS, playersOf, writeTune } from '../src/lib/radio/music';
import { SONG_HOURS, SONG_TITLE, TUNE, VERSES } from '../src/lib/radio/song';
import { mulberry } from '../src/lib/radio/rng';
import { TUNE_FORMS } from '../src/lib/radio/town';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import recorded from '../src/data/radio-voice.json';
import { drawLive, momentAt } from '../src/lib/radio/draw-live';
import { EYES_SHUT, LIVE_FROM, nextLive, walkedBy } from '../src/lib/radio/live';
import { CAST, lineKey, recordedLength } from '../src/lib/radio/cast';
import { SLOT, SLOTS_PER_HOUR, everyLine, jst, lineAt, airingWords, nextAirings, nextRun, skyAt, slotNumber, onChannel, slotOf, whoSays } from '../src/lib/radio/schedule';
import { PIECES, ROADS } from '../src/lib/radio/town';
import { japaneseVoice, readable } from '../src/lib/radio/voice';

const at = (iso: string) => Date.parse(`${iso}+09:00`) / 1000;
const NEWS = ['新しいパズルを出しました。雪の足あとから、通った順を当てます。', 'ラジオを始めました。', '3つめの話です。'];
const DAY = Array.from({ length: SLOTS_PER_HOUR * 24 }, (_, i) => slotOf(slotNumber(at('2026-12-24T00:00:00')) + i, NEWS));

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
      expect(slot.tune.len, `${slot.title}: too many words`).toBeGreaterThan(slot.part ? 8 : slot.live ? 30 : 40);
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
    expect(new Set(told.map((s) => s.title)).size).toBe(PIECES.filter((p) => (!p.since || p.since <= '2026-12-24') && (!p.until || p.until >= '2026-12-24')).length);
  });

  it('keeps a piece off the air until its first day', () => {
    const more = [...PIECES, { corner: 'letter' as const, title: '新入り', lines: 'こんにちは。', since: '2026-12-25' }];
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

describe('となり町ラジオ: 部長の実況中継', () => {
  const lives = Array.from({ length: 24 * 21 }, (_, h) => slotOf(slotNumber(at(`${LIVE_FROM}T00:18:00`)) + h * SLOTS_PER_HOUR));

  it('comes at 18 past every hour from its first day', () => {
    for (const s of lives) expect(s.live, new Date(s.start * 1000).toISOString()).toBeDefined();
    expect(slotOf(slotNumber(at('2026-12-23T23:18:00'))).kind).toBe('notice');
    expect(nextLive(at('2026-12-24T10:19:00'))).toBe(at('2026-12-24T10:18:00'));
    expect(nextLive(at('2026-12-24T10:20:00'))).toBe(at('2026-12-24T11:18:00'));
  });

  it('leaves room for a tune, gets somewhere by day, and names what the tape says', () => {
    for (const { live, lines, tune } of lives) {
      expect(tune.len).toBeGreaterThan(30);
      expect(lines.filter((l) => l.text === EYES_SHUT)).toHaveLength(3);
      if (!live!.night) expect(live!.rounds.some((r) => r.cm > 0)).toBe(true);
      expect(live!.rounds.at(-1)!.to).toBe(live!.total);
    }
  });

  it('moves him only while the eyes are shut', () => {
    const s = lives[10];
    const shut = s.lines.filter((l) => l.text === EYES_SHUT);
    expect(momentAt(s, shut[0].at - 0.1)).toEqual({ done: 0, shut: 0 });
    expect(momentAt(s, shut[0].at + 1).shut).toBe(1);
    expect(momentAt(s, shut[0].at + shut[0].len + 0.1)).toEqual({ done: 1, shut: 0 });
  });

  it('adds a broadcast to the way he has gone only when it is over', () => {
    const [a, b] = lives;
    expect(walkedBy(a.start + 60)).toBe(0);
    expect(walkedBy(a.start + 130)).toBe(a.live!.total);
    expect(walkedBy(b.start + 130)).toBe(a.live!.total + b.live!.total);
    expect(walkedBy(a.start)).toBe(0);
  });
});

describe('となり町ラジオ: the bands', () => {
  it('has a band for every kind of title, and tells who plays', () => {
    for (const form of Object.values(TUNE_FORMS).flat()) expect(BANDS[form], form).toBeDefined();
    expect(playersOf({ title: '湯気のワルツ', len: 60, mood: 'morning', seed: 3 })).toContain('アコーディオン');
  });

  it('spells chords so that a melody avoids the wrong neighbour', () => {
    expect(chordOf('E7')).toEqual({ tones: [4, 8, 11, 2], bass: 4, scale: [0, 2, 4, 5, 8, 9, 11] });
    expect(chordOf('Fm').scale).toContain(8);
    expect(chordOf('C/E').bass).toBe(4);
    expect(() => chordOf('H')).toThrow();
  });

  it('writes melodies that can be sung: chord tones on the beat, few wide leaps, home at the end', () => {
    let strong = 0;
    let right = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const songs = Object.values(SONGS).flat();
      const song = songs[seed % songs.length];
      const perBar = seed % 2 ? 8 : 6;
      const melody = writeMelody({ perBar, feel: 'lively', round: song.end, voice: { low: 62, high: 79 }, rng: mulberry(seed), close: [song.home] });
      expect(melody.at(-1)!.key % 12).toBe(song.home);
      melody.forEach((n, i) => {
        expect(n.key >= 62 && n.key <= 79).toBe(true);
        const { tones, scale } = chordAt(song.end, n.at, perBar);
        expect(scale).toContain(n.key % 12);
        if (i) expect(Math.abs(n.key - melody[i - 1].key)).toBeLessThanOrEqual(12);
        if (n.at % 4 === 0 || n.len >= 3) {
          strong++;
          if (tones.includes(n.key % 12)) right++;
        }
      });
    }
    expect(right / strong).toBeGreaterThan(0.9);
  });

  it('keeps an instrument within its loudness, with nothing broken in it', () => {
    for (const p of ['piano', 'guitar', 'bass', 'box'] as const) {
      const wave = sampleOf(p, p === 'bass' ? 36 : 72);
      expect(wave.every((v) => Math.abs(v) <= 1.0001)).toBe(true);
      expect(Math.abs(wave.at(-1)!)).toBeLessThan(0.01);
    }
  });

  it('plays nothing but tunes on the second channel, other ones than on the first, to the end of the slot', () => {
    for (let n = DAY[0].n; n < DAY[0].n + 720; n += 17) {
      const slot = onChannel(2, n);
      expect(slot).toEqual(onChannel(2, n));
      // Words stand on this channel only while 「町の歌」 is played.
      expect(slot.lines.every((l) => l.sung && slot.title === SONG_TITLE)).toBe(true);
      expect(slot.tune.seed).not.toBe(slotOf(n).tune.seed);
      const last = Math.max(...writeTune(slot.tune).map((x) => x.at));
      if (slot.title !== SONG_TITLE) expect(last).toBeGreaterThan(slot.tune.len - 4);
      expect(last).toBeLessThan(slot.tune.len);
    }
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
        for (const l of slot.lines) if (!l.sung && l.voice !== 'ai' && l.text !== EYES_SHUT) expect(known.has(lineKey(l.voice, l.text)), l.text).toBe(true);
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
    const fills: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, key) => (String(key).endsWith('Gradient') ? () => ({ addColorStop: (_n: number, c: string) => fills.push(c) }) : () => undefined),
      set: (_, key, value) => {
        if ((key === 'fillStyle' || key === 'strokeStyle') && typeof value === 'string') fills.push(value);
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    for (let h = 0; h < 72; h++) {
      const sec = at('2026-12-23T00:10:00') + h * 3600;
      drawTown(ctx, 800, 500, sec, slotOf(slotNumber(sec)), h % 2 === 0);
      const s = slotOf(slotNumber(at('2026-12-24T00:18:00')) + h * SLOTS_PER_HOUR);
      const shut = s.lines.filter((l) => l.text === EYES_SHUT);
      for (const t of [1, shut[h % 3].at + 1.4, shut[h % 3].at + 3.2]) drawLive(ctx, 800, 500, s.start + t, { ...s, live: s.live! }, h % 2 === 0);
    }
    for (const f of new Set(fills)) expect(f).toMatch(/^(#[0-9a-f]{6}|rgb\(\d+,\d+,\d+\)|rgba\(\d+,\d+,\d+,[\d.]+\))$/);
  });
});

describe('次に流れる時刻', () => {
  it('finds the slot in which a talk is really heard', () => {
    const now = at('2026-12-23T05:00:30');
    const next = nextAirings(now);
    expect(next.size).toBeGreaterThan(40);
    for (const [title, start] of next) {
      expect(slotOf(slotNumber(start)).title).toBe(title);
      expect(start + SLOT).toBeGreaterThan(now);
    }
  });
  it('says when in words', () => {
    const now = at('2026-12-23T23:50:00');
    expect(airingWords(now - 20, now)).toBe('いま、ラジオで流れています');
    expect(airingWords(at('2026-12-23T23:56:00'), now)).toBe('きょうの23時56分にラジオで流れます');
    expect(airingWords(at('2026-12-24T05:04:00'), now)).toBe('あすの5時04分にラジオで流れます');
  });
});

describe('what is on, without the programme', () => {
  const sec = Date.parse('2026-12-24T17:09:00+09:00') / 1000;
  const list = nowList(sec, 2);

  it('says the same as the programme at every moment', () => {
    for (let t = sec - 10 * 3600; t < sec + 30 * 3600; t += 1861) {
      const slot = slotOf(slotNumber(t));
      expect(onAir(list, t)).toMatchObject({ title: slot.title, start: slot.start, sky: slot.sky });
    }
    expect(onAir(list, sec)!.story).toContain('第1回');
  });

  it('knows when it is out of date, and stays small', () => {
    expect(onAir(list, sec + 3 * 86400)).toBeUndefined();
    expect(JSON.stringify(nowList(sec)).length).toBeLessThan(14_000);
  });
});

it('keeps the programme out of what the home page loads', () => {
  for (const file of ['src/lib/radio/draw.ts', 'src/lib/radio/now.ts', 'src/lib/radio/clock.ts', 'src/scripts/home-today.ts', 'src/scripts/home-hours.ts', 'src/lib/kyou.ts']) {
    const text = readFileSync(file, 'utf8');
    expect(text.match(/^import (?!type)[^\n]*(schedule|serials|town|box)'/gm) ?? [], file).toEqual([]);
  }
});

describe('町の歌', () => {
  const time = (s: string) => Date.parse(`${s}+09:00`) / 1000;
  const five = slotOf(slotNumber(time('2026-12-24T17:00:00')));
  const tunes = onChannel(2, five.n);

  it('has a note for every mora, in a range a person can sing', () => {
    for (const verse of VERSES) {
      expect(verse).toHaveLength(TUNE.length);
      verse.forEach((words, p) => {
        const mora = [...words.replace(/[\s　]/g, '')].filter((c) => !'ゃゅょャュョ'.includes(c)).length;
        expect(mora, words).toBe(TUNE[p]!.keys.length);
        expect(TUNE[p]!.beats).toHaveLength(TUNE[p]!.keys.length);
        expect(TUNE[p]!.beats.reduce((a, b) => a + b)).toBe(16);
      });
    }
    const keys = TUNE.flatMap((p) => p.keys);
    expect(Math.max(...keys) - Math.min(...keys)).toBeLessThanOrEqual(14);
  });

  it('is played at its hours from its first day, after the talk and with its words in time', () => {
    for (const t of ['2026-12-24T12:00:00', '2026-12-24T08:00:00', '2026-12-25T17:02:00', '2026-12-25T18:00:00']) {
      expect(slotOf(slotNumber(time(t))).tune.title, t).not.toBe(SONG_TITLE);
      expect(onChannel(2, slotNumber(time(t))).tune.title, t).not.toBe(SONG_TITLE);
    }
    for (let day = 0; day < 40; day++)
      for (const hour of SONG_HOURS) {
        const n = slotNumber(time('2026-12-25T00:00:00') + day * 86400 + hour * 3600);
        for (const [slot, verses] of [[slotOf(n), 2], [onChannel(2, n), 3]] as const) {
          expect(slot.tune.title).toBe(SONG_TITLE);
          const sung = slot.lines.filter((l) => l.sung);
          expect(sung).toHaveLength(verses * TUNE.length);
          const last = sung.at(-1)!;
          expect(last.at + last.len).toBeLessThan(slot.tune.at + slot.tune.len - 2);
        }
      }
    for (const slot of [five, tunes]) {
      const notes = writeTune(slot.tune);
      // The first word comes with the first note of its tune.
      const first = slot.lines.find((l) => l.sung)!;
      const note = notes.find((x) => x.inst === 'clarinet')!;
      expect(Math.abs(slot.tune.at + note.at - first.at)).toBeLessThan(0.02);
      expect(lineAt(slot, first.at + 0.1)).toBe(first);
      expect(Math.max(...notes.map((x) => x.at))).toBeLessThan(slot.tune.len);
    }
    expect(playersOf(five.tune)).toContain('クラリネット');
  });
});
