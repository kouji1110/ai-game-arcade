/**
 * Records the voices of となり町ラジオ with a VOICEVOX engine running on this machine.
 *
 *   npm run radio:voices              record what is missing, drop what is no longer said
 *   npm run radio:voices -- --list     only list the lines without a recording (no engine needed)
 *   npm run radio:voices -- --kana     only print how the missing lines would be read
 *
 * Read the --kana list before recording: 方 comes out as ほう, for one. Fix a reading in READINGS.
 * Needs ffmpeg, and the engine at VOICEVOX_URL (http://127.0.0.1:50021 unless set).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CAST, lineKey, type Actors } from '../src/lib/radio/cast';
import { everyLine } from '../src/lib/radio/schedule';
import { isKnock } from '../src/lib/radio/serial';
import { READINGS } from './radio-readings';

const URL_ = process.env.VOICEVOX_URL ?? 'http://127.0.0.1:50021';
const DIR = 'public/radio/voice';
const LIST = 'src/data/radio-voice.json';
const RATE = 24_000;
/** Every line is brought to the same loudness (RMS of what is not silence). */
const LOUD = 0.085;

const lengths = JSON.parse(readFileSync(LIST, 'utf8')) as Record<string, number>;
const lines = everyLine().filter((l) => /[^…。、]/.test(l.text) && !isKnock(l.text));
const fileOf = (key: string) => join(DIR, `${key}.mp3`);
const missing = lines.filter((l) => !lengths[lineKey(l.voice, l.text)] || !existsSync(fileOf(lineKey(l.voice, l.text))));

const spoken = (text: string) => READINGS.reduce((t, [from, to]) => t.replace(from, to), text).replace(/^…+/, '');

async function ask(path: string, body?: unknown): Promise<Response> {
  const res = await fetch(URL_ + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res;
}

interface Speaker { name: string; styles: { name: string; id: number; type?: string }[] }
async function styleIds(): Promise<Record<Actors, number>> {
  const all = (await (await fetch(`${URL_}/speakers`)).json()) as Speaker[];
  return Object.fromEntries(
    Object.entries(CAST).map(([who, a]) => {
      const styles = all.find((s) => s.name === a.credit)?.styles.filter((s) => (s.type ?? 'talk').endsWith('talk'));
      const style = 'style' in a ? styles?.find((s) => s.name === a.style) : styles?.[0];
      if (!style) throw new Error(`no voice for ${who}: ${a.credit}`);
      return [who, style.id];
    }),
  ) as Record<Actors, number>;
}

function level(pcm: Int16Array): Int16Array {
  let sum = 0, n = 0, peak = 1;
  for (const v of pcm) {
    const a = Math.abs(v);
    if (a > peak) peak = a;
    if (a > 300) { sum += (v / 32768) ** 2; n++; }
  }
  const gain = Math.min(LOUD / Math.sqrt(sum / Math.max(1, n)), 30_000 / peak);
  return pcm.map((v) => Math.round(v * gain));
}

async function main() {
  console.log(`${lines.length} lines, ${missing.length} without a recording`);
  if (process.argv.includes('--list')) return missing.forEach((l) => console.log(`${l.voice}\t${l.text}`));
  const ids = await styleIds();
  const query = async (l: (typeof lines)[number]) =>
    (await (await ask(`/audio_query?speaker=${ids[l.voice as Actors]}&text=${encodeURIComponent(spoken(l.text))}`)).json()) as Record<string, unknown>;
  if (process.argv.includes('--kana')) {
    for (const l of missing) console.log(`${l.voice}\t${l.text}\t${(await query(l)).kana}`);
    return;
  }
  mkdirSync(DIR, { recursive: true });
  const queue = [...missing];
  let done = 0;
  const work = async () => {
    for (let l = queue.shift(); l; l = queue.shift()) {
      const q = { ...(await query(l)), outputSamplingRate: RATE, outputStereo: false, prePhonemeLength: 0.06, postPhonemeLength: 0.08 };
      const wav = Buffer.from(await (await ask(`/synthesis?speaker=${ids[l.voice as Actors]}`, q)).arrayBuffer());
      const data = wav.subarray(wav.indexOf('data') + 8);
      const pcm = level(new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + (data.length & ~1))));
      const key = lineKey(l.voice, l.text);
      const made = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-b:a', '40k', '-map_metadata', '-1', fileOf(key)], { input: Buffer.from(pcm.buffer) });
      if (made.status !== 0) throw new Error(String(made.stderr));
      lengths[key] = Math.round((pcm.length / RATE) * 100) / 100;
      if (++done % 100 === 0) console.log(`${done}/${missing.length}`);
    }
  };
  try {
    await Promise.all([work(), work()]);
  } finally {
    const wanted = new Set(lines.map((l) => lineKey(l.voice, l.text)));
    for (const f of readdirSync(DIR)) if (!wanted.has(f.replace('.mp3', ''))) unlinkSync(join(DIR, f));
    const kept = Object.entries(lengths).filter(([k]) => wanted.has(k)).sort(([a], [b]) => (a < b ? -1 : 1));
    writeFileSync(LIST, JSON.stringify(Object.fromEntries(kept), null, 0).replaceAll(',', ',\n') + '\n');
  }
  console.log(`recorded ${done}`);
}
await main();
