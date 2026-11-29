import { audioConfig } from './config';
import type { Cue } from './cues';
import { MUSIC_STEPS, musicStep, noteFrequency } from './music';

/**
 * All sound is synthesized with the Web Audio API: no audio files. Browsers only allow
 * sound after a user gesture, so nothing is created until `start()` is called from one.
 */

export interface Audio {
  /** Call from a key press or click. Safe to call more than once. */
  start(): void;
  play(cues: Cue[]): void;
  /** Engine hum: quiet when idle, higher and louder while moving. */
  setMoving(moving: boolean): void;
  /** Returns the new muted state. */
  toggleMute(): boolean;
}

export function createAudio(): Audio {
  let context: AudioContext | null = null;
  let master: GainNode;
  let engine: { osc: OscillatorNode; gain: GainNode };
  let noise: AudioBuffer;
  let muted = false;
  let moving = false;

  function build(): AudioContext | null {
    if (typeof AudioContext === 'undefined') return null;
    const ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : audioConfig.masterVolume;
    master.connect(ctx.destination);

    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    const gain = ctx.createGain();
    osc.connect(filter).connect(gain).connect(master);
    osc.start();
    engine = { osc, gain };
    applyEngine(ctx);

    startMusic(ctx);
    return ctx;
  }

  function applyEngine(ctx: AudioContext): void {
    const { idleHz, movingHz } = audioConfig.engine;
    engine.osc.frequency.setTargetAtTime(moving ? movingHz : idleHz, ctx.currentTime, 0.1);
    engine.gain.gain.setTargetAtTime(audioConfig.engineVolume * (moving ? 1 : 0.4), ctx.currentTime, 0.1);
  }

  /** A note: oscillator through an envelope, with an optional pitch glide. */
  function tone(
    ctx: AudioContext,
    options: { type: OscillatorType; from: number; to?: number; start?: number; length: number; volume: number },
  ): void {
    const at = ctx.currentTime + (options.start ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.type;
    osc.frequency.setValueAtTime(options.from, at);
    if (options.to) osc.frequency.exponentialRampToValueAtTime(options.to, at + options.length);
    gain.gain.setValueAtTime(options.volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + options.length);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + options.length + 0.05);
  }

  /** A burst of filtered noise whose cutoff glides down. */
  function burst(ctx: AudioContext, options: { from: number; to: number; length: number; volume: number }): void {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(options.from, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(options.to, ctx.currentTime + options.length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(options.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + options.length);
    source.connect(filter).connect(gain).connect(master);
    source.start();
    source.stop(ctx.currentTime + options.length + 0.05);
  }

  function playCue(ctx: AudioContext, cue: Cue): void {
    const v = cue.volume;
    switch (cue.sound) {
      case 'fire':
        tone(ctx, { type: 'square', from: 900, to: 160, length: 0.16, volume: 0.25 * v });
        burst(ctx, { from: 4000, to: 600, length: 0.08, volume: 0.15 * v });
        break;
      case 'hit':
        tone(ctx, { type: 'sine', from: 220, to: 60, length: 0.14, volume: 0.5 * v });
        burst(ctx, { from: 3000, to: 400, length: 0.12, volume: 0.4 * v });
        break;
      case 'explosion':
        tone(ctx, { type: 'sine', from: 110, to: 28, length: 0.9, volume: 0.7 * v });
        burst(ctx, { from: 1800, to: 70, length: 0.9, volume: 0.7 * v });
        break;
      case 'powerup-spawn': {
        const c = audioConfig.powerUp.spawn;
        tone(ctx, { type: c.type, from: c.fromHz, to: c.toHz, length: c.length, volume: c.volume * v });
        break;
      }
      case 'powerup-collect': {
        const c = audioConfig.powerUp.collect;
        c.notes.forEach((hz, i) => tone(ctx, { type: c.type, from: hz, start: i * c.noteGap, length: c.length, volume: c.volume * v }));
        break;
      }
      case 'shield': {
        const c = audioConfig.powerUp.shield;
        tone(ctx, { type: c.type, from: c.fromHz, to: c.toHz, length: c.length, volume: c.volume * v });
        burst(ctx, { from: c.noiseHz, to: 800, length: c.length, volume: c.noiseVolume * v });
        break;
      }
      case 'win':
        [0, 4, 7, 12].forEach((semitones, i) =>
          tone(ctx, { type: 'triangle', from: noteFrequency(3 + semitones), start: i * 0.14, length: 0.5, volume: 0.3 }),
        );
        break;
      case 'lose':
        [0, -3, -7, -12].forEach((semitones, i) =>
          tone(ctx, { type: 'sawtooth', from: noteFrequency(-9 + semitones), start: 0.2 + i * 0.22, length: 0.6, volume: 0.2 }),
        );
        break;
    }
  }

  /** Schedules the looping soundtrack a little ahead of the audio clock. */
  function startMusic(ctx: AudioContext): void {
    const stepSeconds = 60 / audioConfig.music.bpm / 2; // eighth notes
    let step = 0;
    let nextTime = ctx.currentTime + 0.1;

    window.setInterval(() => {
      while (nextTime < ctx.currentTime + audioConfig.music.lookAhead) {
        const { bass, arp } = musicStep(step % MUSIC_STEPS);
        const wait = nextTime - ctx.currentTime;
        if (bass !== null) {
          tone(ctx, { type: 'sawtooth', from: noteFrequency(bass), start: wait, length: stepSeconds * 1.6, volume: audioConfig.musicVolume });
        }
        tone(ctx, { type: 'square', from: noteFrequency(arp), start: wait, length: stepSeconds * 0.8, volume: audioConfig.musicVolume * 0.35 });
        nextTime += stepSeconds;
        step++;
      }
    }, audioConfig.music.intervalMs);
  }

  return {
    start() {
      context ??= build();
      void context?.resume();
    },
    play(cues) {
      const ctx = context;
      if (ctx) for (const cue of cues) playCue(ctx, cue);
    },
    setMoving(next) {
      moving = next;
      if (context) applyEngine(context);
    },
    toggleMute() {
      muted = !muted;
      if (context) master.gain.setTargetAtTime(muted ? 0 : audioConfig.masterVolume, context.currentTime, 0.05);
      return muted;
    },
  };
}
