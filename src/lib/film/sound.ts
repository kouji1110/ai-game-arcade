import type { Note } from './engine';
import { AIR_LAYERS, AIR_RATE, airAt, airLoop, airSince, type AirLayer, type AirPlan } from './ambience';

/** A loop of one layer that is sounding: when it was started, and from where in the loop. */
interface Voice {
  src: AudioBufferSourceNode;
  gain: GainNode;
  began: number;
  offset: number;
  level: number;
}

/** Seconds between two places in a loop, the short way round: a hair behind is not a whole loop ahead. */
export const apart = (gap: number, loop: number) => Math.abs(gap - Math.round(gap / loop) * loop);

/**
 * Plays the air of the places in a film. Levels and the place in each loop follow the film's time, so
 * it is right after a seek or a pause. Everything goes through one output that the owner can fade.
 */
export class FilmAir {
  private voices = new Map<AirLayer, Voice>();
  private buffers = new Map<AirLayer, AudioBuffer>();
  private ac: BaseAudioContext;
  private out: AudioNode;
  private plan: AirPlan;

  constructor(ac: BaseAudioContext, out: AudioNode, plan: AirPlan) {
    this.ac = ac;
    this.out = out;
    this.plan = plan;
    // Made at once, on the click, so that no scene waits for its loop.
    for (const layer of AIR_LAYERS) {
      if (!plan.some((p) => p.mix[layer])) continue;
      const samples = airLoop(layer);
      const buffer = ac.createBuffer(1, samples.length, AIR_RATE);
      buffer.getChannelData(0).set(samples);
      this.buffers.set(layer, buffer);
    }
  }

  /** Brings every layer to what belongs at film time `t`; `now` is the audio time of that moment. */
  follow(t: number, now = this.ac.currentTime) {
    for (const [layer, buffer] of this.buffers) {
      const level = airAt(this.plan, layer, t);
      const offset = (t - airSince(this.plan, layer, t)) % buffer.duration;
      let voice = this.voices.get(layer);
      // Gone quiet, or the film jumped: let the old loop die away.
      if (voice && (level < 0.001 || apart(voice.offset + now - voice.began - offset, buffer.duration) > 1)) {
        this.release(layer, voice, now);
        voice = undefined;
      }
      if (level < 0.001) continue;
      if (!voice) {
        const src = this.ac.createBufferSource();
        const gain = this.ac.createGain();
        src.buffer = buffer;
        src.loop = true;
        gain.gain.value = 0;
        src.connect(gain).connect(this.out);
        src.start(now, offset);
        voice = { src, gain, began: now, offset, level: 0 };
        this.voices.set(layer, voice);
      }
      if (Math.abs(voice.level - level) > 0.002) {
        voice.level = level;
        voice.gain.gain.setTargetAtTime(level, now, 0.08);
      }
    }
  }

  /** Forgets what was sounding, so that the next `follow` fades in afresh. */
  drop() {
    for (const [layer, voice] of this.voices) this.release(layer, voice, this.ac.currentTime);
  }

  private release(layer: AirLayer, { src, gain }: Voice, now: number) {
    gain.gain.setTargetAtTime(0, now, 0.06);
    src.stop(now + 0.5);
    this.voices.delete(layer);
  }
}

/** Plays a film's notes with Web Audio: nothing to download, made in the browser. */
export class FilmSound {
  private ac: AudioContext | undefined;
  private out: GainNode | undefined;
  private notes: readonly Note[];
  private plan: AirPlan | undefined;
  private air: FilmAir | undefined;
  /** The air's own way out, without the echo: faded before the sound is stopped. */
  private airOut: GainNode | undefined;
  private muted = false;
  private sleep: ReturnType<typeof setTimeout> | undefined;

  constructor(film: { notes: readonly Note[]; air?: AirPlan }) {
    this.notes = film.notes;
    this.plan = film.air?.some((p) => Object.keys(p.mix).length) ? film.air : undefined;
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
      if (this.plan) {
        this.airOut = this.ac.createGain();
        this.airOut.gain.value = 0;
        this.airOut.connect(this.ac.destination);
        this.air = new FilmAir(this.ac, this.airOut, this.plan);
      }
    }
    clearTimeout(this.sleep);
    this.air?.drop();
    void this.ac.resume();
    this.mute(muted);
  }

  mute(muted: boolean) {
    this.muted = muted;
    if (!this.ac || !this.out) return;
    this.out.gain.setTargetAtTime(muted ? 0 : 0.9, this.ac.currentTime, 0.05);
    this.airOut?.gain.setTargetAtTime(muted ? 0 : 1, this.ac.currentTime, 0.05);
  }

  /** The film stopped: the air fades at once, whether or not anything else is still dying away. */
  hush() {
    if (this.ac) this.airOut?.gain.setTargetAtTime(0, this.ac.currentTime, 0.015);
  }

  pause() {
    if (!this.air) {
      void this.ac?.suspend();
      return;
    }
    // Stopping in the middle of the air would click: fade it first.
    this.hush();
    clearTimeout(this.sleep);
    this.sleep = setTimeout(() => void this.ac?.suspend(), this.muted ? 0 : 90);
  }

  close() {
    clearTimeout(this.sleep);
    void this.ac?.close();
    this.ac = undefined;
    this.air = undefined;
    this.airOut = undefined;
  }

  /** Sounds every note between two film times. */
  play(from: number, to: number) {
    if (!this.ac || !this.out) return;
    this.air?.follow(to);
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
