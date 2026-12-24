import { lineKey, recordedLength } from './cast';
import { layLines, type Line } from './schedule';
import { knocks, setDesk, tuneCues, type Desk } from './sound';
import { speakerOf } from './speaker';
import type { Mood } from './town';

/** Plays one script (an episode of つづきの電話, a part of the long programme) on its own page, whenever somebody asks for it. */
export class EpisodePlayer {
  readonly lines: Line[];
  readonly length: number;
  playing = false;
  /** Set when the browser gives no sound: the captions run by the clock. */
  private silentFrom = 0;
  private ac: AudioContext | undefined;
  private zero = 0;
  private stoppedAt = 0;
  private closed = false;
  private out: GainNode | undefined;

  /**
   * `shared` is a sound output the page keeps, so that one script can follow another without a new
   * click (iPhones ask for one otherwise). `tune` is played after the last word.
   */
  constructor(script: readonly string[], private shared?: AudioContext, private tune?: { len: number; mood: Mood; seed: number }) {
    this.lines = layLines(script, 0.8);
    const last = this.lines[this.lines.length - 1];
    this.length = last.at + last.len + 0.6 + (tune?.len ?? 0);
  }

  /** When the words are over and only the tune is left. */
  get wordsEnd(): number {
    return this.length - (this.tune?.len ?? 0);
  }

  /** Seconds into the episode. */
  get t(): number {
    if (!this.playing) return this.stoppedAt;
    const now = this.ac ? this.ac.currentTime - this.zero : performance.now() / 1000 - this.silentFrom;
    return Math.min(this.length, Math.max(0, now));
  }

  /** Call from a click. The recordings are fetched first, so that nobody is cut short. */
  async play(): Promise<void> {
    if (this.closed) return;
    if (this.ac) {
      speakerOf(this.ac).wake();
      await this.ac.resume();
      this.playing = true;
      return;
    }
    let ac: AudioContext | undefined;
    try {
      ac = this.shared ?? new AudioContext();
      speakerOf(ac).wake();
      void ac.resume();
    } catch {
      // No sound here: the words still run.
    }
    const clips = ac ? await this.fetchAll(ac) : [];
    if (this.closed) {
      if (!this.shared && ac) {
        speakerOf(ac).rest();
        void ac.close();
      }
      return;
    }
    if (ac) {
      this.out = ac.createGain();
      this.out.connect(speakerOf(ac).node);
      const desk = setDesk(ac, this.out);
      this.ac = ac;
      this.zero = ac.currentTime + 0.1 - this.stoppedAt;
      this.lay(desk, clips);
    } else {
      this.silentFrom = performance.now() / 1000 - this.stoppedAt;
    }
    this.playing = true;
  }

  pause(): void {
    this.stoppedAt = this.t;
    this.playing = false;
    if (this.ac) {
      speakerOf(this.ac).rest();
      void this.ac.suspend();
    }
  }

  close(): void {
    this.closed = true;
    this.playing = false;
    this.out?.disconnect();
    if (!this.shared && this.ac) {
      speakerOf(this.ac).rest();
      void this.ac.close();
    }
    this.ac = undefined;
  }

  private fetchAll(ac: AudioContext): Promise<(AudioBuffer | undefined)[]> {
    return Promise.all(
      this.lines.map(async (l) => {
        if (recordedLength(l.voice, l.text) === undefined) return undefined;
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}radio/voice/${lineKey(l.voice, l.text)}.mp3`);
          return res.ok ? await ac.decodeAudioData(await res.arrayBuffer()) : undefined;
        } catch {
          return undefined;
        }
      }),
    );
  }

  private lay(desk: Desk, clips: readonly (AudioBuffer | undefined)[]): void {
    this.lines.forEach((l, i) => {
      const clip = clips[i];
      if (!clip) return;
      const src = desk.ac.createBufferSource();
      src.buffer = clip;
      src.connect(desk.talk);
      src.start(this.zero + l.at);
    });
    for (const cue of knocks(desk, this.lines)) cue.run(this.zero + cue.at);
    if (this.tune) for (const cue of tuneCues(desk, { ...this.tune, at: this.wordsEnd })) cue.run(this.zero + cue.at);
  }
}
