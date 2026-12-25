import { boxName } from './box';
import type { Voice } from './cast';
import { kadenName } from './kaden/plan';
import type { SlotKind } from './schedule';
import type { SerialId } from './serial';
import { serialById } from './serials';

const WHO: Partial<Record<Voice, string>> = {
  desk: '当直', hut: '観測小屋', hall: 'お知らせ係', road: '道の係', anc: '実況', ancw: '実況（小声）', akashi: '解説・元部長', ai: 'このサイトのAI',
};

/** The name shown over a caption; `serial` is the story of つづきの電話 that is being told. */
export function nameOf(voice: Voice, kind: SlotKind, serial: SerialId = 'ue'): string {
  if (kind === 'cafe') return '店主';
  if (kind === 'kaden') return kadenName(voice);
  if (kind === 'box') return boxName(voice);
  if (kind === 'serial') return serialById(serial).who[voice] ?? WHO[voice] ?? '電話のむこう';
  // 元・部長 is a commentator only in the broadcast and at night; otherwise he is one of the callers.
  if (voice === 'akashi' && kind !== 'live' && kind !== 'night') return kind === 'call' ? '電話のむこう' : 'おたより';
  return WHO[voice] ?? (kind === 'call' ? '電話のむこう' : 'おたより');
}
