/** Every story of つづきの電話, in the order in which they are told, and which of them a day belongs to. */
import { KASA } from './kasa/script';
import type { Serial, SerialId } from './serial';
import { UE } from './ue';

export const SERIALS: readonly Serial[] = [UE, KASA];
export const serialById = (id: SerialId): Serial => SERIALS.find((s) => s.id === id)!;

/** The episode of a day in Japan, if there is one. */
export function airing(ymd: string): { serial: Serial; n: number } | undefined {
  for (const serial of SERIALS) {
    const n = serial.on(ymd);
    if (n) return { serial, n };
  }
  return undefined;
}

const dayAfter = (ymd: string) => new Date(Date.parse(`${ymd}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** The story to speak of on a day: the newest one that has begun, or begins tomorrow. */
export const latestSerial = (ymd: string): Serial => SERIALS.findLast((s) => s.from <= dayAfter(ymd)) ?? SERIALS[0];

/** Every episode that is out at `sec` (Unix seconds). One that has not come yet does not even have a name here. */
export const toldSoFar = (sec: number) =>
  SERIALS.flatMap((serial) => serial.episodes.slice(0, serial.out(sec)).map((e, i) => ({ serial, n: i + 1, name: e.name, script: serial.script(i + 1) })));
