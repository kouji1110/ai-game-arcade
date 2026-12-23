/** The picture of each story of つづきの電話, loaded only when it is needed. */
import type { SerialDraw, SerialId } from './serial';

const PICTURES: Record<SerialId, () => Promise<SerialDraw>> = {
  ue: () => import('./draw-serial').then((m) => m.drawSerial),
  kasa: () => import('./draw-kasa').then((m) => m.drawKasa),
};
export const pictureOf = (id: SerialId): Promise<SerialDraw> => PICTURES[id]();
