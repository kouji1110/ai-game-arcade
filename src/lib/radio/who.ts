import { boxName } from './box';
import type { Voice } from './cast';
import type { SlotKind } from './schedule';

const WHO: Partial<Record<Voice, string>> = {
  desk: '当直', hut: '観測小屋', hall: 'お知らせ係', road: '道の係', anc: '実況', ancw: '実況（小声）', akashi: '解説・元部長', ai: 'このサイトのAI',
};
const IN_SERIAL: Partial<Record<Voice, string>> = { kohaku: '下の階の人', metan: '上の階の人', sorin: '大家さん' };

/** The name shown over a caption. */
export function nameOf(voice: Voice, kind: SlotKind): string {
  if (kind === 'box') return boxName(voice);
  if (kind === 'serial') return IN_SERIAL[voice] ?? WHO[voice] ?? '電話のむこう';
  // 元・部長 is a commentator only in the broadcast and at night; otherwise he is one of the callers.
  if (voice === 'akashi' && kind !== 'live' && kind !== 'night') return kind === 'call' ? '電話のむこう' : 'おたより';
  return WHO[voice] ?? (kind === 'call' ? '電話のむこう' : 'おたより');
}
