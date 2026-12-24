/**
 * The reader of 「ぜんぶ「か」のかるた」: one mp3 a card in public/play/zenbu-ka/voice/, and in voice.js the moment at
 * which every letter begins, so that the letters on the screen and the voice are the same thing.
 *   node scripts/ts.mjs scripts/karuta-voice.mts [--kana] [id ...]
 * Needs a VOICEVOX engine (VOICEVOX_URL, else http://127.0.0.1:50021) and ffmpeg. The first five letters are held
 * long, as a reader of karuta does. It stops when the engine reads a word otherwise than `say` has it.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { CARDS, beats } from '../public/play/zenbu-ka/words.js';

const URL_ = process.env.VOICEVOX_URL ?? 'http://127.0.0.1:50021';
const WHO = '九州そら';
const DIR = 'public/play/zenbu-ka';
const RATE = 24_000;
const LOUD = 0.085;
/** Seconds: the first か, every other letter of the first line, the breath after a line; then how much slower than speech. */
const FIRST = 0.8, EACH = 0.44, BREATH = [0.5, 0.22], SLOW = 1.18, LEAD = 0.08;
/** Where the engine needs help: as it is written → what it is given. */
const HELP: Record<string, string> = { '傘立てに': '傘たてに', 'となりのうちも': 'となりのうちも', 'うちにいるのに': 'うちに居るのに' };

interface Mora { text: string; consonant: string | null; consonant_length: number | null; vowel: string; vowel_length: number; pitch: number }
interface Phrase { moras: Mora[]; accent: number; pause_mora: Mora | null; is_interrogative: boolean }
const post = async (path: string, body?: unknown) => {
  const r = await fetch(URL_ + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  return r;
};
const plain = (s: string) => s.replace(/[ァ-ヴ]/g, (c) => String.fromCodePoint(c.codePointAt(0)! - 0x60)).replace(/を/g, 'お').replace(/づ/g, 'ず');
/** は and へ are spoken otherwise as particles, ー repeats the vowel, おう is long: compared loosely, looked at by eye. */
const loose = (a: string, b: string) => a === b || 'ー' === a || ['はわ', 'へえ', 'うお', 'いえ'].includes(a + b);

const speakers = (await (await fetch(`${URL_}/speakers`)).json()) as { name: string; styles: { name: string; id: number }[] }[];
const id = speakers.find((s) => s.name === WHO)!.styles[0].id;
const args = process.argv.slice(2);
const kanaOnly = args.includes('--kana');
const names = args.filter((a) => CARDS.some((c) => c.id === a));
const file = `${DIR}/voice.js`;
const at: Record<string, number[]> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').match(/=\s*(\{[\s\S]*\});/)![1]) : {};
let bad = 0;
for (const card of CARDS) {
  if (names.length && !names.includes(card.id)) continue;
  const phrases: Phrase[] = [];
  const times: number[] = [];
  let t = LEAD;
  const whole = { q: null as unknown as Record<string, unknown> };
  for (const [i, line] of card.text.entries()) {
    const q = (await (await post(`/audio_query?speaker=${id}&text=${encodeURIComponent(HELP[line] ?? line)}`)).json()) as { accent_phrases: Phrase[] };
    whole.q ??= q as never;
    const moras = q.accent_phrases.flatMap((p) => p.moras);
    const want = beats(card.say[i]);
    const got = moras.map((m) => plain(m.text));
    if (got.length !== want.length || got.some((g, k) => !loose(plain(want[k]), g))) {
      bad++;
      console.log(`? ${card.id}: ${card.say[i]} ← ${got.join('')}`);
    }
    q.accent_phrases.forEach((p) => (p.pause_mora = null));
    moras.forEach((m, k) => {
      const c = m.consonant_length ?? 0;
      if (i === 0) {
        m.consonant_length = m.consonant ? c * 1.2 : null;
        m.vowel_length = (k === 0 ? FIRST : EACH) - (m.consonant_length ?? 0);
      } else {
        m.consonant_length = m.consonant ? c * SLOW : null;
        m.vowel_length *= SLOW;
      }
      times.push(Math.round(t * 1000) / 1000);
      t += (m.consonant_length ?? 0) + m.vowel_length;
    });
    if (i < 2) {
      q.accent_phrases.at(-1)!.pause_mora = { text: '、', consonant: null, consonant_length: null, vowel: 'pau', vowel_length: BREATH[i], pitch: 0 };
      t += BREATH[i];
    }
    phrases.push(...q.accent_phrases);
  }
  times.push(Math.round(t * 1000) / 1000);
  if (kanaOnly) continue;
  const wav = Buffer.from(await (await post(`/synthesis?speaker=${id}`, { ...whole.q, accent_phrases: phrases, speedScale: 1, pauseLength: null, pauseLengthScale: 1, prePhonemeLength: LEAD, postPhonemeLength: 0.1, outputSamplingRate: RATE, outputStereo: false })).arrayBuffer());
  const data = wav.subarray(wav.indexOf('data') + 8);
  const pcm = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + (data.length & ~1)));
  let sum = 0, n = 0, peak = 1;
  for (const v of pcm) { const a = Math.abs(v); peak = Math.max(peak, a); if (a > 300) { sum += (v / 32768) ** 2; n++; } }
  const gain = Math.min(LOUD / Math.sqrt(sum / Math.max(1, n)), 30_000 / peak);
  const out = pcm.map((v) => Math.round(v * gain));
  const made = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-b:a', '40k', '-map_metadata', '-1', `${DIR}/voice/${card.id}.mp3`], { input: Buffer.from(out.buffer) });
  if (made.status !== 0) throw new Error(String(made.stderr));
  at[card.id] = times;
  console.log(card.id, (pcm.length / RATE).toFixed(2), 'planned', (t + 0.1).toFixed(2));
}
console.log(`${bad} readings to look at`);
if (!kanaOnly) writeFileSync(file, `// scripts/karuta-voice.mts が書く。歌ごとに、1文字ずつの声が始まる時刻（秒）と、終わる時刻。\nexport const AT = ${JSON.stringify(at).replaceAll('],"', '],\n"')};\n`);
