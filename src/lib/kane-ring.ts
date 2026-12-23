/** The sound of the bell: a low note, a slow beat, and the metal on top. `power` is 0–1. */
export function ringBell(ac: AudioContext, power: number): void {
  void ac.resume();
  const t = ac.currentTime + 0.01;
  const out = ac.createGain();
  out.gain.value = 0.16 + power * 0.2;
  out.connect(ac.destination);
  const parts: [number, number, number][] = [
    [98, 0.5, 7], [98.9, 0.42, 7], [196.4, 0.34, 4.2], [237, 0.26, 3], [294, 0.16, 2.2], [411, 0.12, 1.3], [603, 0.08, 0.7], [890, 0.06, 0.35],
  ];
  for (const [f, v, len] of parts) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len * (0.7 + power * 0.4));
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len * 1.2);
  }
}
