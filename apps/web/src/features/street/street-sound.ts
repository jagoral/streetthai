import type { LinePart, Sounding } from "./street-glow.ts";
import type { StreetLine } from "./street-talk.ts";

/** Plays the lines of the lane, and tells on each frame where the voice is. */
export interface StreetSound {
  /** Loads the clips, so that a line starts at once. */
  load(lines: readonly StreetLine[]): Promise<void>;
  /** Call it inside a tap: phones let sound start only there. */
  unlock(): void;
  /**
   * Says a line, or only one word of it, and settles as it ends or is stopped. The line before it ends. Rejects with a
   * `StreetSoundError` when the clip cannot be loaded.
   */
  say(line: StreetLine, part?: LinePart): Promise<void>;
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
  /** Waits for some time. */
  readonly sleep: (milliseconds: number) => Promise<void>;
  /** The time in milliseconds, for a line without sound. */
  readonly now: () => number;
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
  sleep,
  now,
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
    async say(line, part) {
      stop();
      const asked = Symbol(line.id);
      const finished = Promise.withResolvers<void>();
      const isCurrent = () => playing?.asked === asked;
      playing = { asked, line, finish: finished.resolve };
      const { sound, loudness } = await clipOf(line.url).catch(() => clipOf(line.url));
      const { context, voices } = opened();
      if (context.state !== "running") await Promise.race([context.resume(), sleep(300)]);
      if (!isCurrent()) return;
      const from = part === undefined ? 0 : Math.max(0, part.from - 0.03);
      const length = (part === undefined ? sound.duration : part.to + 0.05) - from;
      const heardPart = { asked, line, loudness, ...(part !== undefined && { part }) };
      const beganAt = now();
      if (context.state === "running") {
        const { source, startsAt } = started({ context, voices, sound, line, from, length });
        const late = context.outputLatency || context.baseLatency || 0;
        playing = {
          ...heardPart,
          position: () => context.currentTime - late - startsAt + from,
          finish() {
            source.stop();
            finished.resolve();
          },
        };
        source.addEventListener("ended", () => finished.resolve());
      } else {
        playing = {
          ...heardPart,
          position: () => (now() - beganAt) / 1000 + from,
          finish: finished.resolve,
        };
      }
      const isSilent = context.state !== "running";
      await Promise.race([finished.promise, sleep(length * 1000 + (isSilent ? 0 : 1500))]);
      if (isCurrent()) playing = undefined;
    },
    heard() {
      if (playing?.position === undefined || playing.loudness === undefined) return undefined;
      const { line, part, loudness } = playing;
      const at = playing.position();
      if (at < (part?.from ?? 0)) return undefined;
      return {
        line,
        at,
        loudness: loudness[Math.floor(at * 100)] ?? 0,
        ...(part !== undefined && { part }),
      };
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
  readonly part?: LinePart;
  /** Where the voice is in the clip, in seconds. Without it, the clip still loads. */
  readonly position?: () => number;
  /** For each 10 ms, 0 to 1. */
  readonly loudness?: readonly number[];
  finish(): void;
}

interface Start {
  readonly context: AudioContext;
  readonly voices: AudioNode;
  readonly sound: AudioBuffer;
  readonly line: StreetLine;
  readonly from: number;
  readonly length: number;
}

interface Started {
  readonly source: AudioBufferSourceNode;
  readonly startsAt: number;
}

/** Starts a clip, or a part of it with soft edges. Lek stands a little to the left. */
function started({ context, voices, sound, line, from, length }: Start): Started {
  const source = new AudioBufferSourceNode(context, { buffer: sound });
  const side = new StereoPannerNode(context, { pan: line.by === "lek" ? -0.35 : 0.1 });
  const edge = new GainNode(context);
  source.connect(edge).connect(side).connect(voices);
  source.addEventListener("ended", () => side.disconnect());
  const startsAt = context.currentTime + 0.05;
  if (length < sound.duration) {
    edge.gain.setValueAtTime(0, startsAt);
    edge.gain.linearRampToValueAtTime(1, startsAt + 0.02);
    edge.gain.setValueAtTime(1, startsAt + length - 0.05);
    edge.gain.linearRampToValueAtTime(0, startsAt + length);
  }
  source.start(startsAt, from, length);
  return { source, startsAt };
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
