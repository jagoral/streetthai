/** The soft key of a keyboard, or the low thump of a choice between options. */
export type ClickSound = "key" | "option";

/**
 * The sounds of keys and choices. Injected from the composition root (`router.tsx`) through the router
 * context key `clickSounds`. No function throws: a sound that cannot load or play is left out.
 */
export interface ClickSounds {
  /** Loads the recordings, and opens the audio output once the learner has pressed something. */
  prepare(): Promise<void>;
  /** Sounds once, at half the volume when it lies over a clip that goes on. */
  press(sound: ClickSound, isOverClip?: boolean): void;
}

export interface WebClickSoundsOptions {
  /** The recordings that `click-sounds/README.md` describes. */
  urls: Readonly<Record<ClickSound, string>>;
  /** Picks the take of each press, from 0 up to 1. */
  random: () => number;
}

/**
 * Plays the recordings through Web Audio, which never takes over the media keys or stops another app's
 * music.
 */
export function createWebClickSounds({ urls, random }: WebClickSoundsOptions): ClickSounds {
  const recordings = new Map<ClickSound, AudioBuffer>();
  const loads = new Map<ClickSound, Promise<void>>();
  const lastTakes = new Map<ClickSound, number>();
  let output: AudioContext | undefined;

  function load(sound: ClickSound): Promise<void> {
    const loading =
      loads.get(sound) ??
      loadRecording(urls[sound]).then(
        (recording) => void recordings.set(sound, recording),
        () => void loads.delete(sound),
      );
    loads.set(sound, loading);
    return loading;
  }

  function open(): AudioContext {
    output ??= new AudioContext({ latencyHint: "interactive" });
    if (output.state !== "running") output.resume().catch(() => undefined);
    return output;
  }

  function pickTake(sound: ClickSound): number {
    const take = nextTake(lastTakes.get(sound), random());
    lastTakes.set(sound, take);
    return take;
  }

  return {
    async prepare() {
      const loading = Promise.all([load("key"), load("option")]);
      try {
        if (navigator.userActivation.isActive) open();
      } catch {
        output = undefined;
      }
      await loading;
    },
    press(sound, isOverClip = false) {
      const buffer = recordings.get(sound);
      if (buffer === undefined) return;
      try {
        const context = open();
        const source = new AudioBufferSourceNode(context, { buffer });
        const gain = new GainNode(context, { gain: isOverClip ? volume / 2 : volume });
        source.connect(gain).connect(context.destination);
        source.start(0, pickTake(sound), pressLength);
      } catch {
        return;
      }
    },
  };
}

/** Picks one of the six takes by `random`, from 0 up to 1, and never the last one again. */
export function nextTake(last: number | undefined, random: number): number {
  const others = takes.filter((take) => take !== last);
  return others[Math.floor(random * others.length)] ?? 1;
}

const takes = [1, 2, 3, 4, 5, 6];
const pressLength = 0.06;
const volume = 0.3;

async function loadRecording(url: string): Promise<AudioBuffer> {
  const response = await fetch(url, { priority: "low" });
  return new OfflineAudioContext(1, 1, 48_000).decodeAudioData(await response.arrayBuffer());
}
