import { expect, test } from "vitest";
import { createWebClickSounds } from "../src/audio/click-sounds.ts";
import optionUrl from "../src/audio/click-sounds/low-thumps.mp3";
import keyUrl from "../src/audio/click-sounds/uhk-soft.mp3";

test.each([
  { name: "key", url: keyUrl },
  { name: "option", url: optionUrl },
])("every $name take is as loud as the others and over within 60 ms", async ({ url }) => {
  const response = await fetch(url);
  const recording = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(
    await response.arrayBuffer(),
  );
  const energies = [1, 2, 3, 4, 5, 6].map((take) => {
    const [press, after] = [part(recording, take, 0.06), part(recording, take + 0.062, 0.8)];
    expect(loudest(press), `press ${take}`).toBeGreaterThan(0.2);
    expect(loudest(after), `after ${take}`).toBeLessThan(0.01);
    return press.reduce((sum, sample) => sum + sample * sample, 0);
  });
  expect(Math.max(...energies) / Math.min(...energies)).toBeLessThan(1.3);
});

test("a sound that cannot load stays silent and throws nothing", async () => {
  const url = "data:audio/mpeg;base64,AAAA";
  const sounds = createWebClickSounds({ urls: { key: url, option: url }, random: () => 0 });
  sounds.press("key");
  await expect(sounds.prepare()).resolves.toBeUndefined();
  sounds.press("key");
  sounds.press("option", true);
});

function part(recording: AudioBuffer, from: number, length: number): Float32Array {
  const { sampleRate } = recording;
  return recording.getChannelData(0).subarray(from * sampleRate, (from + length) * sampleRate);
}

function loudest(samples: Float32Array): number {
  return samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);
}
