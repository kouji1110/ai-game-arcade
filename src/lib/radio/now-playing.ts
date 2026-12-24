/** What the locked screen of a phone and the media keys of a keyboard show and can do while the radio is heard. */
export interface NowPlaying {
  title: string;
  by: string;
}
type Keys = Partial<Record<'play' | 'pause' | 'stop', () => void>>;

export function showPlaying(now: NowPlaying): void {
  if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: now.title,
    artist: now.by,
    artwork: [{ src: `${import.meta.env.BASE_URL}og/pages/radio.png`, sizes: '1200x630', type: 'image/png' }],
  });
  navigator.mediaSession.playbackState = 'playing';
}

export function playingKeys(keys: Keys): void {
  if (!('mediaSession' in navigator)) return;
  for (const name of ['play', 'pause', 'stop'] as const) {
    try {
      navigator.mediaSession.setActionHandler(name, keys[name] ?? null);
    } catch {
      // A key this browser does not have.
    }
  }
}

export function pausedNow(): void {
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
}
