/** Two media times of a clip, in seconds. */
export interface ClipPart {
  readonly from: number;
  readonly to: number;
}

/**
 * Plays short parts of a clip, such as single words, exactly from start to end. The clip is loaded
 * once and kept in memory, because moving a media element to each word takes longer than the word.
 */
export interface PartPlayer {
  /**
   * Plays a part. A part that comes later in the clip waits for the one that sounds, so every word is
   * heard whole and in order. An earlier part, or a part of another clip, takes over at once. When the
   * clip cannot load or the browser refuses the sound, nothing happens.
   */
  play(url: string, part: ClipPart): void;
  /** Ends the sound and forgets the parts that wait. */
  stop(): void;
  /**
   * Call it while the browser handles a tap. Safari lets sound start only from a tap, and a finger that
   * drags is not one. After one tap, parts may sound at any time.
   */
  unlock(): void;
}

export interface PartPlayerOptions {
  readonly createContext?: () => BaseAudioContext;
  readonly loadClip?: (url: string) => Promise<ArrayBuffer>;
}

export function createPartPlayer({
  createContext = () => new AudioContext(),
  loadClip = fetchClip,
}: PartPlayerOptions = {}): PartPlayer {
  let context: BaseAudioContext | undefined;
  let clip: LoadedClip | undefined;
  let waiting: ClipPart[] = [];
  let sounding: SoundingPart[] = [];

  function readyContext(): BaseAudioContext {
    context ??= createContext();
    if (context instanceof AudioContext && context.state !== "running") {
      context.resume().catch(() => {});
    }
    return context;
  }

  function silence(): void {
    waiting = [];
    for (const { source, gain, endsAt } of sounding) {
      const now = source.context.currentTime;
      if (endsAt <= now) continue;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, fade / 3);
      source.stop(now + fade);
    }
    sounding = [];
  }

  function open(url: string): LoadedClip {
    const opened: LoadedClip = { url, sound: undefined };
    const decoding = readyContext();
    void loadClip(url)
      .then((bytes) => decoding.decodeAudioData(bytes))
      .then(
        (sound) => {
          opened.sound = sound;
          if (clip !== opened) return;
          for (const part of waiting.splice(0)) start(sound, part);
        },
        () => {
          if (clip === opened) clip = undefined;
        },
      );
    return opened;
  }

  function start(sound: AudioBuffer, part: ClipPart): void {
    const playing = readyContext();
    const now = playing.currentTime;
    const last = sounding.at(-1);
    if (last !== undefined && last.part.from >= part.from) silence();
    sounding = sounding.filter(({ endsAt }) => endsAt > now);
    const startsAt = sounding.at(-1)?.endsAt ?? now;
    const length = Math.max(0, Math.min(part.to, sound.duration) - part.from);
    if (length === 0) return;
    const endsAt = startsAt + length;
    const source = new AudioBufferSourceNode(playing, { buffer: sound });
    const gain = new GainNode(playing, { gain: 0 });
    gain.gain.setValueAtTime(0, startsAt);
    gain.gain.linearRampToValueAtTime(1, startsAt + fade);
    gain.gain.setValueAtTime(1, Math.max(startsAt + fade, endsAt - fade));
    gain.gain.linearRampToValueAtTime(0, endsAt);
    source.connect(gain).connect(playing.destination);
    source.start(startsAt, part.from, length);
    sounding.push({ source, gain, part, endsAt });
  }

  return {
    play(url, part) {
      if (clip?.url !== url) {
        silence();
        clip = open(url);
      }
      soundOverSilentSwitch();
      if (clip.sound === undefined) waiting.push(part);
      else start(clip.sound, part);
    },
    stop: silence,
    unlock() {
      readyContext();
    },
  };
}

/** Unlocks the parts on the learner's first tap or key, wherever it is. */
export function unlockOnFirstTap(player: PartPlayer, page: EventTarget): void {
  const listening = new AbortController();
  const unlock = () => {
    listening.abort();
    player.unlock();
  };
  for (const type of ["pointerup", "keydown"]) {
    page.addEventListener(type, unlock, { capture: true, signal: listening.signal });
  }
}

/** A few ms in and out, so that a word does not click where it is cut. */
const fade = 0.006;

interface LoadedClip {
  readonly url: string;
  sound: AudioBuffer | undefined;
}

interface SoundingPart {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly part: ClipPart;
  readonly endsAt: number;
}

class ClipLoadError extends Error {
  constructor(url: string, status: number) {
    super(`The clip ${url} answered ${status}.`);
    this.name = "ClipLoadError";
  }
}

async function fetchClip(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new ClipLoadError(url, response.status);
  return response.arrayBuffer();
}

// PLATFORM: https://www.w3.org/TR/audio-session/ - without it, the silent switch of an iPhone mutes
// these parts but not Play.
function soundOverSilentSwitch(): void {
  const session: unknown = Reflect.get(navigator, "audioSession");
  if (typeof session === "object" && session !== null) Reflect.set(session, "type", "playback");
}
