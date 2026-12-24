/**
 * The next line of 「三時間おきに生きています」 (docs/san-jikan.md).
 *   node scripts/ts.mjs scripts/san-jikan.mts                       reads out all there is
 *   node scripts/ts.mjs scripts/san-jikan.mts --km=14.5 "生きています。…"   adds the line of this hour
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { LAST_SLOT, faults, parseRelay, slotAt, slotTime, writeLine } from '../src/lib/relay';

const FILE = 'src/content/stories/san-jikan-oki.md';
const args = process.argv.slice(3);
const km = args.find((a) => a.startsWith('--km='))?.slice(5);
const text = args.find((a) => !a.startsWith('--'));
const file = readFileSync(FILE, 'utf8');
const lines = parseRelay(file);
const slot = slotAt(Date.now());
const last = lines.at(-1);
if (!text || !km) {
  for (const l of lines) console.log(`${l.slot}時　${l.km}km　${l.text}`);
  console.log(slotTime(slot) > slotTime(LAST_SLOT) ? '\n終わった話です。' : last?.slot === slot ? `\n${slot}時の行は、もうあります。書かない。` : `\n${slot}時の行が、まだありません。`);
} else {
  const run = readFileSync('docs/devlog.md', 'utf8').match(/^## 20/gm)!.length + 1;
  const added = `${file.trimEnd()}\n\n${writeLine({ slot, km: Number(km), run, text }, last?.seal ?? '')}`;
  const wrong = faults(parseRelay(added));
  if (wrong.length) {
    console.error(wrong.join('\n'));
    process.exitCode = 1;
  } else {
    writeFileSync(FILE, added);
    console.log(`足しました: ${slot}時、第${run}回`);
  }
}
