import type { ClipPart } from "./part-player.ts";

/**
 * The address of a clip with one part that must not sound, such as the example name in "My name's Sam." The times
 * stand after `#`, which no browser sends.
 */
export function withQuietPart(url: string, { from, to }: ClipPart): string {
  return `${url}${mark}${from}-${to}`;
}

/** The part of the clip at this address that must not sound. */
export function quietPartOf(url: string): ClipPart | undefined {
  const [, times] = url.split(mark);
  const [from, to] = times?.split("-").map(Number) ?? [];
  return from === undefined || to === undefined ? undefined : { from, to };
}

/** The clip as a WAV file of the same length, with silence in the part. */
export async function silenced(clip: ArrayBuffer, { from, to }: ClipPart): Promise<Blob> {
  const decoder = new OfflineAudioContext(1, 1, sampleRate);
  const sound = await decoder.decodeAudioData(clip);
  const samples = sound.getChannelData(0);
  const [start, end] = [Math.round(from * sampleRate), Math.round(to * sampleRate)];
  const bytes = new DataView(new ArrayBuffer(headerLength + samples.length * 2));
  writeHeader(bytes, samples.length * 2);
  for (const [at, sample] of samples.entries()) {
    const away = Math.max(start - at, at - end, 0) / (fade * sampleRate);
    const loudness = Math.max(-1, Math.min(1, sample * Math.min(1, away)));
    bytes.setInt16(headerLength + at * 2, Math.round(loudness * 0x7fff), true);
  }
  return new Blob([bytes.buffer], { type: "audio/wav" });
}

const mark = "#quiet=";
const sampleRate = 44_100;
const headerLength = 44;
/** A few ms out and in, so that the sound does not click where it is cut. */
const fade = 0.006;

function writeHeader(bytes: DataView<ArrayBuffer>, length: number): void {
  const text = (at: number, letters: string) => {
    for (const [index, letter] of [...letters].entries())
      bytes.setUint8(at + index, letter.charCodeAt(0));
  };
  text(0, "RIFF");
  bytes.setUint32(4, headerLength - 8 + length, true);
  text(8, "WAVEfmt ");
  bytes.setUint32(16, 16, true);
  bytes.setUint16(20, 1, true);
  bytes.setUint16(22, 1, true);
  bytes.setUint32(24, sampleRate, true);
  bytes.setUint32(28, sampleRate * 2, true);
  bytes.setUint16(32, 2, true);
  bytes.setUint16(34, 16, true);
  text(36, "data");
  bytes.setUint32(40, length, true);
}
