import type { Note } from './engine';

/** Plays a film's notes with Web Audio: nothing to download, made in the browser. */
export class FilmSound {
  private ac: AudioContext | undefined;
  private out: GainNode | undefined;
  private notes: readonly Note[];

  constructor(film: { notes: readonly Note[] }) {
    this.notes = film.notes;
  }

  /** Call from a click: browsers only allow sound after one. */
  start(muted: boolean) {
    if (!this.ac) {
      try {
        this.ac = new AudioContext();
      } catch {
        return;
      }
      this.out = this.ac.createGain();
      const delay = this.ac.createDelay(1);
      delay.delayTime.value = 0.31;
      const back = this.ac.createGain();
      back.gain.value = 0.28;
      this.out.connect(this.ac.destination);
      this.out.connect(delay).connect(back).connect(delay);
      back.connect(this.ac.destination);
    }
    void this.ac.resume();
    this.mute(muted);
  }

  mute(muted: boolean) {
    if (this.ac && this.out) this.out.gain.setTargetAtTime(muted ? 0 : 0.9, this.ac.currentTime, 0.05);
  }

  pause() {
    void this.ac?.suspend();
  }

  close() {
    void this.ac?.close();
    this.ac = undefined;
  }

  /** Sounds every note between two film times. */
  play(from: number, to: number) {
    if (!this.ac || !this.out) return;
    for (const n of this.notes) if (n.at >= from && n.at < to) this.sound(n, this.ac, this.out);
  }

  private sound(n: Note, ac: AudioContext, out: GainNode) {
    const now = ac.currentTime + 0.01;
    const env = ac.createGain();
    env.connect(out);
    env.gain.setValueAtTime(0.0001, now);
    const osc = ac.createOscillator();
    osc.frequency.value = n.hz;
    if (n.kind === 'pluck') {
      osc.type = 'triangle';
      env.gain.exponentialRampToValueAtTime(n.gain, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + n.len);
    } else if (n.kind === 'hum') {
      // A closed-mouth hum: a sine that wavers a little and swells into each note.
      const wave = ac.createOscillator();
      const depth = ac.createGain();
      wave.frequency.value = 5.2;
      depth.gain.value = n.hz * 0.008;
      wave.connect(depth).connect(osc.frequency);
      wave.start(now);
      wave.stop(now + n.len + 0.2);
      osc.frequency.setValueAtTime(n.hz * 0.97, now);
      osc.frequency.linearRampToValueAtTime(n.hz, now + 0.09);
      env.gain.linearRampToValueAtTime(n.gain, now + 0.1);
      env.gain.setValueAtTime(n.gain, now + n.len * 0.7);
      env.gain.linearRampToValueAtTime(0.0001, now + n.len + 0.1);
    } else if (n.kind === 'bell') {
      // A bell with a hammer: two metal tones struck about twenty times a second.
      osc.type = 'triangle';
      const high = ac.createOscillator();
      high.type = 'sine';
      high.frequency.value = n.hz * 2.76;
      const thin = ac.createGain();
      thin.gain.value = 0.35;
      high.connect(thin).connect(env);
      const hits = Math.max(1, Math.round(n.len * 20));
      for (let i = 0; i < hits; i++) {
        env.gain.setValueAtTime(n.gain, now + i / 20);
        env.gain.exponentialRampToValueAtTime(n.gain * 0.45, now + (i + 0.9) / 20);
      }
      env.gain.setValueAtTime(n.gain * 0.45, now + hits / 20);
      env.gain.exponentialRampToValueAtTime(0.0001, now + hits / 20 + 0.5);
      osc.connect(env);
      for (const o of [osc, high]) {
        o.start(now);
        o.stop(now + hits / 20 + 0.6);
      }
      return;
    } else if (n.kind === 'knock') {
      // Something struck once: the pitch drops at the start, then it is gone.
      osc.type = 'square';
      osc.frequency.setValueAtTime(n.hz * 1.6, now);
      osc.frequency.exponentialRampToValueAtTime(n.hz, now + 0.03);
      env.gain.exponentialRampToValueAtTime(n.gain, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, now + n.len);
    } else {
      osc.type = n.kind === 'cut' ? 'square' : 'sine';
      if (n.kind === 'cut') osc.frequency.exponentialRampToValueAtTime(300, now + n.len);
      env.gain.linearRampToValueAtTime(n.gain * (n.kind === 'cut' ? 0.4 : 1), now + 0.004);
      env.gain.setValueAtTime(n.gain * (n.kind === 'cut' ? 0.3 : 1), now + n.len * 0.7);
      env.gain.linearRampToValueAtTime(0.0001, now + n.len);
    }
    osc.connect(env);
    osc.start(now);
    osc.stop(now + n.len + 0.2);
  }
}
