/**
 * Keeps the screen from going dark while `wanted()` is true and the page is looked at. The browser lets go of it
 * whenever the page is hidden, so it is asked for again. Call `check` when what `wanted` looks at has changed.
 */
export function keepAwake(wanted: () => boolean, signal: AbortSignal): { check: () => void } {
  let lock: WakeLockSentinel | undefined;
  let asking = false;
  const letGo = () => {
    void lock?.release().catch(() => undefined);
    lock = undefined;
  };
  const check = () => {
    const now = !signal.aborted && document.visibilityState === 'visible' && wanted();
    if (!now) return letGo();
    if (lock || asking || !('wakeLock' in navigator)) return;
    asking = true;
    navigator.wakeLock
      .request('screen')
      .then((got) => {
        lock = got;
        got.addEventListener('release', () => {
          if (lock === got) lock = undefined;
        });
      })
      // A nearly empty battery, or an older phone: the screen goes dark as it always does.
      .catch(() => undefined)
      .finally(() => {
        asking = false;
        // Things may have changed while it was asked for.
        if (lock) check();
      });
  };
  document.addEventListener('visibilitychange', check, { signal });
  signal.addEventListener('abort', letGo);
  return { check };
}
