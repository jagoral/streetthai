import { expect, test } from "vitest";
import {
  createPartPlayer,
  unlockOnFirstTap,
  type ClipPart,
  type PartPlayer,
} from "../src/audio/part-player.ts";

const words: readonly ClipPart[] = [
  { from: 0.02, to: 0.1 },
  { from: 0.1, to: 0.2 },
  { from: 0.2, to: 0.32 },
];

test("words asked for faster than they sound are all heard whole, one after another", async () => {
  const { heard, clip } = await listen((play) => words.forEach(play));

  let at = 0;
  for (const { from, to } of words) {
    expect(likeness(heard, at, clip, from, to - from)).toBeGreaterThan(0.95);
    at += to - from;
  }
  expect(loudness(heard, at + 0.01, 0.3)).toBe(0);
});

test("a word earlier in the phrase takes over at once from the words that wait", async () => {
  const [first, second, third] = words;
  if (first === undefined || second === undefined || third === undefined) throw new Error("words");
  const { heard, clip } = await listen((play) => [second, third, first].forEach(play));

  expect(likeness(heard, 0.01, clip, first.from + 0.01, 0.06)).toBeGreaterThan(0.95);
  expect(loudness(heard, first.to - first.from + 0.01, 0.3)).toBe(0);
});

test("stop forgets the words that wait, and a clip that cannot load is silent and may be tried again", async () => {
  const stopped = await listen((play, player) => {
    words.forEach(play);
    player.stop();
  });
  expect(loudness(stopped.heard, 0, 0.5)).toBe(0);

  let tries = 0;
  const player = createPartPlayer({
    createContext: () => new OfflineAudioContext(1, rate, rate),
    loadClip: () => {
      tries += 1;
      return Promise.reject(new Error("offline"));
    },
  });
  player.play(clipUrl, { from: 0, to: 0.1 });
  await expect
    .poll(() => {
      player.play(clipUrl, { from: 0, to: 0.1 });
      return tries;
    })
    .toBeGreaterThan(1);
});

test("only the first tap or key unlocks the sound", () => {
  const page = new EventTarget();
  let unlocked = 0;
  unlockOnFirstTap({ play: () => {}, stop: () => {}, unlock: () => (unlocked += 1) }, page);

  page.dispatchEvent(new Event("pointerdown"));
  expect(unlocked).toBe(0);
  page.dispatchEvent(new Event("pointerup"));
  page.dispatchEvent(new Event("keydown"));
  expect(unlocked).toBe(1);
});

const clipUrl = "rising-tone.wav";
const rate = 44_100;

interface Listened {
  readonly heard: Float32Array;
  readonly clip: Float32Array;
}

/** Tells when the player has its clip, so that a test does not start to listen before. */
class WatchedContext extends OfflineAudioContext {
  get clipDecoded(): Promise<void> {
    return this.#decoded.promise;
  }

  override async decodeAudioData(bytes: ArrayBuffer): Promise<AudioBuffer> {
    const sound = await super.decodeAudioData(bytes);
    this.#decoded.resolve();
    return sound;
  }

  readonly #decoded = Promise.withResolvers<void>();
}

/** Renders what a learner hears in the first second, beside the samples of the clip itself. */
async function listen(
  ask: (play: (part: ClipPart) => void, player: PartPlayer) => void,
): Promise<Listened> {
  const clip = risingTone();
  const context = new WatchedContext(1, rate, rate);
  const player = createPartPlayer({
    createContext: () => context,
    loadClip: () => Promise.resolve(waveFile(clip)),
  });
  ask((part) => player.play(clipUrl, part), player);
  await context.clipDecoded;
  await new Promise((resolve) => setTimeout(resolve));
  const rendered = await context.startRendering();
  return { heard: rendered.getChannelData(0), clip };
}

/** Each moment of this clip sounds different, so a wrong piece of it is not like the right one. */
function risingTone(): Float32Array {
  return Float32Array.from({ length: 0.4 * rate }, (_, index) => {
    const time = index / rate;
    return 0.5 * Math.sin(2 * Math.PI * (300 * time + 3000 * time * time));
  });
}

/** A mono WAV file with 16 bits per sample. */
function waveFile(samples: Float32Array): ArrayBuffer {
  const file = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, letters: string) =>
    [...letters].forEach((letter, index) => file.setUint8(at + index, letter.charCodeAt(0)));
  text(0, "RIFF");
  file.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVEfmt ");
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true);
  file.setUint16(22, 1, true);
  file.setUint32(24, rate, true);
  file.setUint32(28, rate * 2, true);
  file.setUint16(32, 2, true);
  file.setUint16(34, 16, true);
  text(36, "data");
  file.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => file.setInt16(44 + index * 2, sample * 0x7fff, true));
  return file.buffer;
}

function loudness(samples: Float32Array, from: number, length: number): number {
  return Math.max(...samples.slice(from * rate, (from + length) * rate).map(Math.abs));
}

/** How alike two pieces of sound are: 1 when they are the same. */
function likeness(
  heard: Float32Array,
  at: number,
  clip: Float32Array,
  from: number,
  length: number,
): number {
  let [both, one, other] = [0, 0, 0];
  for (let index = 0; index < length * rate; index += 1) {
    const a = heard[Math.round(at * rate) + index] ?? 0;
    const b = clip[Math.round(from * rate) + index] ?? 0;
    both += a * b;
    one += a * a;
    other += b * b;
  }
  return both / Math.sqrt(one * other);
}
