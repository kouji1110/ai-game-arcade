/**
 * Where the radio's sound leaves the page. An iPhone stops Web Audio as soon as its screen goes dark, but lets
 * the sound of an <audio> element go on; so there the sound is led through such an element. Everywhere else it goes
 * straight out, because other browsers do not stop it.
 */
type Device = Pick<Navigator, 'userAgent' | 'maxTouchPoints'>;

/** iPhones, and iPads, which call themselves a Mac. */
export const throughElement = ({ userAgent, maxTouchPoints }: Device): boolean =>
  /iP(hone|ad|od)/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

export interface Speaker {
  node: AudioNode;
  /** Inside a tap, or after the phone has stopped it. */
  wake: () => void;
  rest: () => void;
}
const speakers = new WeakMap<AudioContext, Speaker>();

/** Tells an iPhone that this is something to listen to, like music: the switch at its side does not silence it. */
function asMusic(on: boolean): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  try {
    if (session) session.type = on ? 'playback' : 'auto';
  } catch {
    // An older Safari: it plays as it always did.
  }
}

/** One for each sound output, however many scripts use it. */
export function speakerOf(ac: AudioContext): Speaker {
  const there = speakers.get(ac);
  if (there) return there;
  let speaker: Speaker = { node: ac.destination, wake: () => undefined, rest: () => undefined };
  if (throughElement(navigator)) {
    try {
      const node = ac.createMediaStreamDestination();
      const element = new Audio();
      element.srcObject = node.stream;
      speaker = {
        node,
        wake: () => {
          asMusic(true);
          if (element.paused) void element.play().catch(() => undefined);
        },
        rest: () => {
          element.pause();
          asMusic(false);
        },
      };
    } catch {
      // It stays with the plain way out.
    }
  }
  speakers.set(ac, speaker);
  return speaker;
}
