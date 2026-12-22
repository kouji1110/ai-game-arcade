import { lineKey, recordedLength } from './cast';
import { layLines, type Line } from './schedule';
import { episodeScript } from './serial';
import { knocks, setDesk, type Desk } from './sound';

/** Plays one episode of つづきの電話 on its own page, from the start, whenever somebody asks for it. */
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

  constructor(readonly n: number) {
    this.lines = layLines(episodeScript(n), 0.8);
    const last = this.lines[this.lines.length - 1];
    this.length = last.at + last.len + 0.6;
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
      await this.ac.resume();
      this.playing = true;
      return;
    }
    let ac: AudioContext | undefined;
    try {
      ac = new AudioContext();
      void ac.resume();
    } catch {
      // No sound here: the words still run.
    }
    const clips = ac ? await this.fetchAll(ac) : [];
    if (this.closed) return void ac?.close();
    if (ac) {
      const desk = setDesk(ac, ac.destination);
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
    if (this.ac) void this.ac.suspend();
  }

  close(): void {
    this.closed = true;
    this.playing = false;
    void this.ac?.close();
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
  }
}
