/** Plays one clip under a finger. */
export interface TimePlayer {
  /** Call it inside a tap: phones let sound start only there. */
  start(): Promise<void>;
  /** Moves time to a place of the clip, in seconds, as fast as the calls come. */
  moveTo(place: number): void;
  /** Runs from the place where time stands to `end`. 1 is the real speed. */
  run(end: number, speed: number): void;
  /** Stops time where it is. */
  stop(): void;
  end(): void;
}

export interface TimePlayerOptions {
  readonly url: string;
  /** Hears where time is, in seconds. */
  readonly onPlace: (place: number) => void;
  readonly onEnd: () => void;
}

export function createTimePlayer({ url, onPlace, onEnd }: TimePlayerOptions): TimePlayer {
  const bytes = fetch(url).then((response) => {
    if (!response.ok) throw new ClipError(url);
    return response.arrayBuffer();
  });
  bytes.catch(() => {});
  let voice: Voice | undefined;
  let starting: Promise<void> | undefined;
  let place = 0;
  let finish: number | undefined;

  const open = async (context: AudioContext) => {
    const [clip] = await Promise.all([
      bytes.then((data) => context.decodeAudioData(data.slice(0))),
      context.audioWorklet.addModule("/stop-the-moment/time-voice.js"),
    ]);
    const node = new AudioWorkletNode(context, "time-voice", {
      numberOfInputs: 0,
      outputChannelCount: [1],
      processorOptions: { clip: clip.getChannelData(0) },
    });
    node.port.addEventListener("message", ({ data }: MessageEvent<number>) => {
      place = data;
      onPlace(data);
      if (finish === undefined || data < finish - 0.03) return;
      finish = undefined;
      onEnd();
    });
    node.port.start();
    node.connect(context.destination);
    const wanted = node.parameters.get("place");
    if (wanted !== undefined) voice = { context, wanted };
  };
  const hold = ({ context, wanted }: Voice, at: number) => {
    finish = undefined;
    wanted.cancelScheduledValues(context.currentTime);
    wanted.setValueAtTime(at, context.currentTime);
  };

  return {
    start() {
      if (starting === undefined) {
        const context = new AudioContext({ latencyHint: "interactive" });
        context.resume().catch(() => {});
        starting = open(context);
      }
      return starting;
    },
    moveTo(at) {
      if (voice !== undefined) hold(voice, at);
    },
    run(end, speed) {
      if (voice === undefined) return;
      hold(voice, place);
      const { context, wanted } = voice;
      wanted.linearRampToValueAtTime(
        end,
        context.currentTime + Math.max(0.01, end - place) / speed,
      );
      finish = end;
    },
    stop() {
      if (voice !== undefined) hold(voice, place);
    },
    end() {
      voice?.context.close().catch(() => {});
      voice = undefined;
    },
  };
}

export class ClipError extends Error {
  constructor(url: string) {
    super(`The clip ${url} did not load.`);
    this.name = "ClipError";
  }
}

interface Voice {
  readonly context: AudioContext;
  readonly wanted: AudioParam;
}
