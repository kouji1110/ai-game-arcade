import type { Radio } from './sound';

/** The one radio of this visit. It outlives page changes, so it can play on while you read. */
type Holder = Window & { __agaRadio?: Radio };

export const radioNow = (): Radio | undefined => (window as Holder).__agaRadio;
export function keepRadio(radio: Radio): Radio {
  (window as Holder).__agaRadio = radio;
  return radio;
}
