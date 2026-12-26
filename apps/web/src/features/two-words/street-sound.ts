import type { Noise } from "./toy-street.ts";
import type { Spoken } from "./two-words-library.ts";

/** Says the recorded words, and makes every other sound of the street in the browser. */
export interface StreetSound {
  /** Loads the clips before the first tap, so that each word starts at once. */
  load(words: readonly Spoken[]): Promise<void>;
  /** Call it inside a tap: phones let sound start only there. */
  unlock(): void;
  /** Says a word after some seconds. Nothing is heard when its clip is not there. */
  say(word: Spoken, afterSeconds: number): void;
  make(noise: Noise, strength: number): void;
  /** Ends the words that are heard or still to come. */
  hush(): void;
  end(): void;
}

export interface StreetSoundOptions {
  readonly createContext?: () => AudioContext;
  readonly loadClip?: (url: string) => Promise<ArrayBuffer>;
}

export function createStreetSound({
  createContext = () => new AudioContext({ latencyHint: "interactive" }),
  loadClip = fetchClip,
}: StreetSoundOptions = {}): StreetSound {
  let room: Room | undefined;
  const clips = new Map<string, AudioBuffer>();
  let words: SaidWord[] = [];

  return {
    async load(spoken) {
      const decoder = new OfflineAudioContext(1, 1, 44_100);
      await Promise.all(
        spoken.map(async ({ url }) => {
          if (clips.has(url)) return;
          const bytes = await loadClip(url).catch(() => loadClip(url));
          clips.set(url, await decoder.decodeAudioData(bytes));
        }),
      );
    },
    unlock() {
      soundOverSilentSwitch();
      room ??= roomOf(createContext());
      if (room.context.state !== "running") room.context.resume().catch(() => {});
    },
    say({ url }, afterSeconds) {
      const buffer = clips.get(url);
      if (room === undefined || buffer === undefined) return;
      const source = new AudioBufferSourceNode(room.context, { buffer });
      const volume = new GainNode(room.context);
      source.connect(volume).connect(room.out);
      source.start(Math.max(room.context.currentTime, room.context.currentTime + afterSeconds));
      words.push({ source, volume });
    },
    make(noise, strength) {
      if (room !== undefined) noises[noise](room, room.context.currentTime + 0.01, strength);
    },
    hush() {
      if (room === undefined) return;
      const { currentTime } = room.context;
      for (const { source, volume } of words) {
        volume.gain.setTargetAtTime(0, currentTime, 0.012);
        source.stop(currentTime + 0.06);
      }
      words = [];
    },
    end() {
      room?.context.close().catch(() => {});
      room = undefined;
    },
  };
}

interface SaidWord {
  readonly source: AudioBufferSourceNode;
  readonly volume: GainNode;
}

interface Room {
  readonly context: AudioContext;
  readonly out: AudioNode;
  /** One second of noise, for steps, dust and cloth. */
  readonly hiss: AudioBuffer;
}

type MakeNoise = (room: Room, at: number, strength: number) => void;

const noises: Readonly<Record<Noise, MakeNoise>> = {
  tap: (room, at) => tone(room, at, { from: 210, to: 120, seconds: 0.06, volume: 0.25 }),
  thump(room, at, strength) {
    const volume = 0.5 + 0.35 * Math.min(strength, 1.3);
    tone(room, at, { from: 150 - strength * 30, to: 42, seconds: 0.5, volume });
    const high = 1 + strength * 0.2;
    const boing = { from: 150 * high, to: 330 * high, seconds: 0.3, volume: 0.13 };
    tone(room, at, { ...boing, type: "triangle" });
    hiss(room, at, { volume: 0.28 * strength, seconds: 0.3, below: 500 });
  },
  stretch(room, at, seconds) {
    tone(room, at, { from: 170, to: 720, seconds, volume: 0.11, type: "triangle", trill: 14 });
    for (let index = 0; index < seconds * 6.6; index++)
      hiss(room, at + 0.15 + index * 0.15, { volume: 0.07, seconds: 0.05, below: 1800 });
  },
  shrink(room, at) {
    tone(room, at, { from: 980, to: 240, seconds: 0.5, volume: 0.13, type: "triangle" });
    tone(room, at + 0.52, { from: 1250, to: 1500, seconds: 0.07, volume: 0.13 });
  },
  float(room, at) {
    for (const [index, note] of [392, 494, 587, 784, 988].entries())
      tone(room, at + index * 0.13, { from: note, to: note, seconds: 0.9, volume: 0.07 });
  },
  fall: (room, at) =>
    tone(room, at, { from: 1100, to: 260, seconds: 0.75, volume: 0.1, type: "triangle" }),
  boop: (room, at) => tone(room, at, { from: 520, to: 690, seconds: 0.12, volume: 0.24 }),
  wonder: (room, at) =>
    tone(room, at, { from: 330, to: 440, seconds: 0.16, volume: 0.1, type: "triangle" }),
  quack(room, at, strength) {
    for (const delay of strength < 1 ? [0] : [0, 0.17])
      tone(room, at + delay, {
        from: 620,
        to: 380,
        seconds: 0.11,
        volume: 0.09 * strength,
        type: "sawtooth",
      });
  },
  dash(room, at) {
    tone(room, at, { from: 240, to: 1100, seconds: 0.28, volume: 0.12, type: "triangle" });
    for (let index = 0; index < 22; index++)
      hiss(room, at + 0.1 + index * 0.075, { volume: 0.1, seconds: 0.04, below: 1500 });
  },
  yawn: (room, at) =>
    tone(room, at, { from: 330, to: 150, seconds: 0.9, volume: 0.09, type: "triangle" }),
  squeeze(room, at) {
    tone(room, at, { from: 620, to: 210, seconds: 0.26, volume: 0.13, type: "triangle" });
    tone(room, at + 0.24, { from: 240, to: 330, seconds: 0.1, volume: 0.16 });
  },
  chime(room, at, strength) {
    const low = 330 * (1 + strength * 0.5);
    for (const [index, step] of [1, 1.25, 1.5].entries())
      tone(room, at + index * 0.05, {
        from: low * step,
        to: low * step,
        seconds: 1.1,
        volume: 0.07,
      });
  },
  sweep(room, at) {
    hiss(room, at, { volume: 0.2, seconds: 0.4, below: 2600 });
    tone(room, at, { from: 300, to: 760, seconds: 0.32, volume: 0.09, type: "triangle" });
  },
};

interface Tone {
  readonly from: number;
  readonly to: number;
  readonly seconds: number;
  readonly volume: number;
  readonly type?: OscillatorType;
  /** How far the tone shakes up and down, in hertz. */
  readonly trill?: number;
}

function tone(
  { context, out }: Room,
  at: number,
  { from, to, seconds, volume, type = "sine", trill }: Tone,
): void {
  const source = new OscillatorNode(context, { type });
  const level = new GainNode(context, { gain: 0 });
  source.frequency.setValueAtTime(from, at);
  source.frequency.exponentialRampToValueAtTime(to, at + seconds);
  level.gain.setValueAtTime(0.0001, at);
  level.gain.linearRampToValueAtTime(volume, at + 0.012);
  if (trill !== undefined) {
    level.gain.setValueAtTime(volume, at + Math.max(0.02, seconds - 0.4));
    const shake = new OscillatorNode(context, { frequency: 9 });
    shake.connect(new GainNode(context, { gain: trill })).connect(source.frequency);
    shake.start(at);
    shake.stop(at + seconds);
  }
  level.gain.exponentialRampToValueAtTime(0.0008, at + seconds);
  source.connect(level).connect(out);
  source.start(at);
  source.stop(at + seconds + 0.02);
}

interface Hiss {
  readonly volume: number;
  readonly seconds: number;
  /** Only what is lower than this is heard, in hertz. */
  readonly below: number;
}

function hiss(room: Room, at: number, { volume, seconds, below }: Hiss): void {
  if (volume <= 0) return;
  const source = new AudioBufferSourceNode(room.context, { buffer: room.hiss });
  const low = new BiquadFilterNode(room.context, { type: "lowpass", frequency: below });
  const level = new GainNode(room.context);
  level.gain.setValueAtTime(volume, at);
  level.gain.exponentialRampToValueAtTime(0.0008, at + seconds);
  source.connect(low).connect(level).connect(room.out);
  source.start(at, (at * 7) % 0.5, seconds + 0.02);
}

function roomOf(context: AudioContext): Room {
  const out = new DynamicsCompressorNode(context);
  out.connect(context.destination);
  const noise = new AudioBuffer({ length: context.sampleRate, sampleRate: context.sampleRate });
  const samples = noise.getChannelData(0);
  let last = 1;
  for (let index = 0; index < samples.length; index++) {
    last = (last * 16_807) % 2_147_483_647;
    samples[index] = last / 1_073_741_823 - 1;
  }
  return { context, out, hiss: noise };
}

async function fetchClip(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new StreetClipError(url);
  return response.arrayBuffer();
}

class StreetClipError extends Error {
  constructor(url: string) {
    super(`The clip ${url} could not be loaded.`);
    this.name = "StreetClipError";
  }
}

// PLATFORM: https://www.w3.org/TR/audio-session/ - without it, the silent switch of an iPhone mutes Web Audio.
function soundOverSilentSwitch(): void {
  const session: unknown = Reflect.get(navigator, "audioSession");
  if (typeof session === "object" && session !== null) Reflect.set(session, "type", "playback");
}
