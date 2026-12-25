import type { Sounding } from "./street-glow.ts";
import type { StreetLine } from "./street-talk.ts";

/** Plays the lines of the lane, and tells on each frame where the voice is. */
export interface StreetSound {
  /** Loads the clips, so that a line starts at once. */
  load(lines: readonly StreetLine[]): Promise<void>;
  /** Call it inside a tap: phones let sound start only there. */
  unlock(): void;
  /**
   * Says a line and settles as it ends or is stopped. The line before it ends. Rejects with a
   * `StreetSoundError` when the clip cannot be loaded.
   */
  say(line: StreetLine): Promise<void>;
  /** The line that is heard now, or `undefined` in silence. */
  heard(): Sounding | undefined;
  /** The noise of hot oil, made by the browser, 0 to 1. */
  sizzle(level: number): void;
  stop(): void;
  end(): void;
}

export interface StreetSoundOptions {
  readonly createContext?: () => AudioContext;
  readonly loadClip?: (url: string) => Promise<ArrayBuffer>;
  /** From 0 to 1, for the noise of the oil and the echo of the walls. */
  readonly random: () => number;
}

export class StreetSoundError extends Error {
  constructor(url: string, options?: ErrorOptions) {
    super(`The clip ${url} could not be loaded.`, options);
    this.name = "StreetSoundError";
  }
}

export function createStreetSound({
  createContext = () => new AudioContext({ latencyHint: "interactive" }),
  loadClip = fetchClip,
  random,
}: StreetSoundOptions): StreetSound {
  let room: Room | undefined;
  let playing: Playing | undefined;
  const clips = new Map<string, Promise<Clip>>();

  const opened = (): Room => (room ??= roomOf(createContext(), random));

  const clipOf = (url: string): Promise<Clip> => {
    const loading =
      clips.get(url) ??
      loadClip(url)
        .then((bytes) => opened().context.decodeAudioData(bytes))
        .then(
          (sound) => ({ sound, loudness: loudnessOf(sound) }),
          (cause: unknown) => {
            clips.delete(url);
            throw new StreetSoundError(url, { cause });
          },
        );
    clips.set(url, loading);
    return loading;
  };

  const stop = () => {
    playing?.finish();
    playing = undefined;
  };

  return {
    async load(lines) {
      await Promise.all(lines.map(({ url }) => clipOf(url)));
    },
    unlock() {
      soundOverSilentSwitch();
      const { context } = opened();
      if (context.state !== "running") context.resume().catch(() => {});
    },
    async say(line) {
      stop();
      const asked = Symbol(line.id);
      const waiting: Playing = { asked, line, startsAt: Number.POSITIVE_INFINITY, finish() {} };
      playing = waiting;
      const { sound, loudness } = await clipOf(line.url).catch(() => clipOf(line.url));
      if (playing?.asked !== asked) return;
      const { context, voices } = opened();
      const source = new AudioBufferSourceNode(context, { buffer: sound });
      const side = new StereoPannerNode(context, { pan: line.by === "lek" ? -0.35 : 0.1 });
      source.connect(side).connect(voices);
      const startsAt = context.currentTime + 0.05;
      const finished = Promise.withResolvers<void>();
      source.addEventListener("ended", () => {
        if (playing?.asked === asked) playing = undefined;
        side.disconnect();
        finished.resolve();
      });
      playing = {
        asked,
        line,
        startsAt,
        loudness,
        finish() {
          source.stop();
          finished.resolve();
        },
      };
      source.start(startsAt);
      await finished.promise;
    },
    heard() {
      if (playing?.loudness === undefined || room === undefined) return undefined;
      const { context } = room;
      const at = context.currentTime - (context.outputLatency || context.baseLatency || 0);
      const seconds = at - playing.startsAt;
      if (seconds < 0) return undefined;
      const loudness = playing.loudness[Math.floor(seconds * 100)] ?? 0;
      return { line: playing.line, at: seconds, loudness };
    },
    sizzle(level) {
      const { context, oil } = opened();
      oil.gain.setTargetAtTime(level * 0.09, context.currentTime, level > 0 ? 0.12 : 0.5);
    },
    stop,
    end() {
      stop();
      room?.context.close().catch(() => {});
      room = undefined;
    },
  };
}

interface Clip {
  readonly sound: AudioBuffer;
  readonly loudness: readonly number[];
}

interface Playing {
  readonly asked: symbol;
  readonly line: StreetLine;
  readonly startsAt: number;
  /** For each 10 ms, 0 to 1. Without it, the clip still loads. */
  readonly loudness?: readonly number[];
  finish(): void;
}

interface Room {
  readonly context: AudioContext;
  readonly voices: GainNode;
  readonly oil: GainNode;
}

/** The lane: voices with a short echo from its walls, and the oil in the wok, silent at first. */
function roomOf(context: AudioContext, random: () => number): Room {
  const voices = new GainNode(context);
  voices.connect(context.destination);
  const echo = new ConvolverNode(context, { buffer: wallsOf(context, random) });
  const echoLevel = new GainNode(context, { gain: 0.13 });
  voices.connect(echo).connect(echoLevel).connect(context.destination);

  const noise = new AudioBuffer({
    length: context.sampleRate * 2,
    numberOfChannels: 1,
    sampleRate: context.sampleRate,
  });
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index++) {
    const pops = random() > 0.9992 ? 2.4 : 1;
    samples[index] = (random() * 2 - 1) * 0.5 * pops;
  }
  const hiss = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
  const bright = new BiquadFilterNode(context, { type: "bandpass", frequency: 5200, Q: 0.5 });
  const oil = new GainNode(context, { gain: 0 });
  const side = new StereoPannerNode(context, { pan: -0.2 });
  hiss.connect(bright).connect(oil).connect(side).connect(context.destination);
  hiss.start();
  return { context, voices, oil };
}

function wallsOf(context: AudioContext, random: () => number): AudioBuffer {
  const walls = new AudioBuffer({
    length: Math.round(context.sampleRate * 0.8),
    numberOfChannels: 2,
    sampleRate: context.sampleRate,
  });
  for (const channel of [0, 1]) {
    const samples = walls.getChannelData(channel);
    for (let index = 0; index < samples.length; index++)
      samples[index] = (random() * 2 - 1) * Math.exp((-index / samples.length) * 7);
  }
  return walls;
}

/** How loud the voice is for each 10 ms, read once ahead of time, so that no frame waits for it. */
function loudnessOf(sound: AudioBuffer): readonly number[] {
  const samples = sound.getChannelData(0);
  const step = sound.sampleRate / 100;
  const levels = Array.from({ length: Math.ceil(samples.length / step) }, (_, index) => {
    const part = samples.subarray(Math.round(index * step), Math.round((index + 2) * step));
    return Math.sqrt(
      part.reduce((sum, value) => sum + value * value, 0) / Math.max(1, part.length),
    );
  });
  const loudest = Math.max(...levels, 1e-6);
  return levels.map((level) => (level / loudest) ** 0.7);
}

async function fetchClip(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new StreetSoundError(url);
  return response.arrayBuffer();
}

// PLATFORM: https://www.w3.org/TR/audio-session/ - without it, the silent switch of an iPhone mutes Web Audio.
function soundOverSilentSwitch(): void {
  const session: unknown = Reflect.get(navigator, "audioSession");
  if (typeof session === "object" && session !== null) Reflect.set(session, "type", "playback");
}
