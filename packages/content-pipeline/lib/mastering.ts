import { parseLoudness } from "./parse/loudness.ts";
import { parsePauses } from "./parse/pauses.ts";
import type { Master, MasteredClip, SplitAtPause } from "./adapters.ts";
import { targetLufs } from "./voicing.ts";

export interface FfmpegOutput {
  readonly stdout: Uint8Array;
  readonly stderr: string;
}

/** Runs ffmpeg with `input` on stdin and resolves once it exits cleanly. */
export type RunFfmpeg = (args: readonly string[], input: Uint8Array) => Promise<FfmpegOutput>;

/** Machine-readable AI-voice marks (EU AI Act Art. 50(2)), written as ID3 `TXXX` frames. */
export const aiVoiceTags = {
  ai_generated: "true",
  digital_source_type: "http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia",
  generator: "ElevenLabs eleven_v4",
} as const;

export function createMaster(run: RunFfmpeg): Master {
  async function measure(args: readonly string[], input: Uint8Array): Promise<number> {
    const { stderr } = await run(
      [...args, "-i", "pipe:0", "-af", "loudnorm=print_format=json", "-f", "null", "-"],
      input,
    );
    return parseLoudness(stderr);
  }

  async function encode(input: Uint8Array, gain: number): Promise<EncodedClip> {
    const { stdout: mp3 } = await run(
      [
        ...pcm,
        "-i",
        "pipe:0",
        "-af",
        `volume=${gain.toFixed(2)}dB,alimiter=limit=${peakLimit}:level=false`,
        ...Object.entries(aiVoiceTags).flatMap(([key, value]) => ["-metadata", `${key}=${value}`]),
        ...mp3Output,
      ],
      input,
    );
    return { mp3, lufs: await measure([], mp3) };
  }

  return async (source) => {
    const trimmed = await run(["-i", "pipe:0", "-af", trimSilence, ...pcm, "pipe:1"], source);
    const before = await measure(pcm, trimmed.stdout);
    const durationMs = Math.round((trimmed.stdout.byteLength / bytesPerSecond) * 1000);
    let gain = targetLufs - before;
    let clip = await encode(trimmed.stdout, gain);
    for (let pass = 1; pass < maxPasses && Math.abs(clip.lufs - targetLufs) > 0.1; pass += 1) {
      gain += targetLufs - clip.lufs;
      clip = await encode(trimmed.stdout, gain);
    }
    return { ...clip, durationMs };
  };
}

/** Cuts a mastered clip, which starts and ends with sound, in the middle of its longest pause. */
export function createSplitter(run: RunFfmpeg): SplitAtPause {
  return async (mp3) => {
    const { stderr } = await run(
      ["-i", "pipe:0", "-af", "silencedetect=noise=-35dB:duration=0.12", "-f", "null", "-"],
      mp3,
    );
    const [pause] = parsePauses(stderr).toSorted(
      (one, other) => other.end - other.start - (one.end - one.start),
    );
    if (pause === undefined) return undefined;
    const middle = ((pause.start + pause.end) / 2).toFixed(3);
    const [before, after] = await Promise.all(
      [`atrim=end=${middle}`, `atrim=start=${middle}`].map((cut) =>
        run(["-i", "pipe:0", "-af", cut, ...mp3Output], mp3),
      ),
    );
    return before && after && { before: before.stdout, after: after.stdout };
  };
}

/** The length of a mastered clip in seconds. Its bitrate is constant, so the bytes give it. */
export function clipSeconds(mp3: Uint8Array): number {
  const [first = 0, second = 0, third = 0, fourth = 0] = mp3.subarray(6, 10);
  const tag = id3HeaderBytes + first * 2 ** 21 + second * 2 ** 14 + third * 2 ** 7 + fourth;
  return (mp3.byteLength - tag) / mp3BytesPerSecond;
}

type EncodedClip = Pick<MasteredClip, "mp3" | "lufs">;

const maxPasses = 4;
const sampleRate = 44_100;
const bytesPerSecond = sampleRate * 2;
const mp3BytesPerSecond = 128_000 / 8;
const id3HeaderBytes = 10;
const peakLimit = 0.84;
const pcm = ["-f", "s16le", "-ar", String(sampleRate), "-ac", "1"];
const mp3Output =
  "-ac 1 -c:a libmp3lame -b:a 128k -id3v2_version 3 -write_xing 0 -f mp3 pipe:1".split(" ");
const trimStart = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05";
const trimSilence = `${trimStart},areverse,${trimStart},areverse`;
