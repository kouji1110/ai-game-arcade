import { lineKey, recordedLength } from '../../lib/radio/cast';
import { TAP_EVERY, layCall, type Said } from '../../lib/radio/hanbun/plan';
import type { Call, Side } from '../../lib/radio/hanbun/words';
import { speakerOf } from '../../lib/radio/speaker';

export type Dial = Side | 'both';

/** Both halves of a call run together all the time; the dial only opens and shuts the two of them. */
export class HalfPlayer {
  readonly said: readonly Said[];
  readonly length: number;
  playing = false;
  private zero = 0;
  /** Without sound the words run by the clock of the page. */
  private silent = false;
  private buses: Partial<Record<Side, { gain: GainNode; pan?: StereoPannerNode }>> = {};
  private out: GainNode | undefined;
  private clips: (AudioBuffer | undefined)[] = [];
  private closed = false;

  constructor(readonly call: Call, private ac: AudioContext | undefined, private dial: Dial) {
    const { said, length } = layCall(call);
    this.said = said;
    this.length = length;
  }

  private get now(): number {
    return this.ac && !this.silent ? this.ac.currentTime : performance.now() / 1000;
  }

  /** Seconds into the call; below 0 while it is waiting to begin. */
  get t(): number {
    return this.playing ? Math.min(this.length, this.now - this.zero) : 0;
  }

  async load(): Promise<void> {
    const ac = this.ac;
    if (!ac) return;
    this.clips = await Promise.all(this.said.map(async (s) => {
      if (s.taps || recordedLength(s.voice, s.text) === undefined) return undefined;
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}radio/voice/${lineKey(s.voice, s.text)}.mp3`);
        return res.ok ? await ac.decodeAudioData(await res.arrayBuffer()) : undefined;
      } catch {
        return undefined;
      }
    }));
  }

  /** `wait`: seconds until the first moment of the call. */
  start(wait = 0.1): void {
    if (this.closed) return;
    this.silent = !this.ac || this.ac.state !== 'running';
    this.zero = this.now + wait;
    this.playing = true;
    const ac = this.ac;
    if (!ac) return;
    // A page without leave to sound still has its zero right: the clocks are read together.
    const zero = ac.currentTime + wait;
    this.out = ac.createGain();
    this.out.connect(speakerOf(ac).node);
    for (const side of ['a', 'b'] as const) {
      const gain = ac.createGain();
      const pan = 'createStereoPanner' in ac ? ac.createStereoPanner() : undefined;
      if (pan) gain.connect(pan).connect(this.out);
      else gain.connect(this.out);
      this.buses[side] = { gain, pan };
    }
    this.level(0);
    this.said.forEach((s, i) => {
      const to = this.buses[s.side]!.gain;
      const clip = this.clips[i];
      if (clip) {
        const src = ac.createBufferSource();
        src.buffer = clip;
        src.connect(to);
        src.start(zero + s.at);
      }
      for (let k = 0; k < s.taps; k++) this.tap(zero + s.at + 0.1 + k * TAP_EVERY, to);
    });
  }

  turn(dial: Dial): void {
    if (dial === this.dial) return;
    this.dial = dial;
    this.level(0.05);
    if (this.playing) this.hiss();
  }

  close(): void {
    this.closed = true;
    this.playing = false;
    this.out?.disconnect();
  }

  private level(over: number): void {
    const ac = this.ac;
    if (!ac) return;
    for (const side of ['a', 'b'] as const) {
      const bus = this.buses[side];
      if (!bus) continue;
      bus.gain.gain.setTargetAtTime(this.dial === 'both' || this.dial === side ? 1 : 0, ac.currentTime, over || 0.001);
      bus.pan?.pan.setTargetAtTime(this.dial === 'both' ? (side === 'a' ? -0.55 : 0.55) : 0, ac.currentTime, 0.05);
    }
  }

  /** A fingertip on a receiver. */
  private tap(at: number, to: AudioNode): void {
    const ac = this.ac!;
    for (const [hz, loud, fade] of [[620, 0.5, 0.03], [1450, 0.22, 0.014], [210, 0.4, 0.045]] as const) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(loud, at + 0.002);
      g.gain.setTargetAtTime(0, at + 0.002, fade);
      o.connect(g).connect(to);
      o.start(at);
      o.stop(at + 0.35);
    }
  }

  /** Between two stations. */
  private hiss(): void {
    const ac = this.ac;
    if (!ac || !this.out) return;
    const len = 0.34;
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.6;
    f.frequency.setValueAtTime(900, ac.currentTime);
    f.frequency.exponentialRampToValueAtTime(3600, ac.currentTime + len);
    const g = ac.createGain();
    g.gain.value = 0.1;
    src.connect(f).connect(g).connect(this.out);
    src.start();
  }
}
