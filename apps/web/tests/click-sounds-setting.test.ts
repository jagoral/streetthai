import { expect, test } from "vitest";
import { nextTake } from "../src/audio/click-sounds.ts";
import { createClickSoundsSetting } from "../src/audio/click-sounds-setting.ts";
import { putThaiFirst } from "../src/audio/thai-first.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeClickSounds, clickSoundsSetting } from "./fake-click-sounds.ts";

test("click sounds are on until they are turned off, and the device remembers it", () => {
  const device = new Map<string, string>();
  const setting = clickSoundsSetting(device);
  const heard: boolean[] = [];
  const stop = setting.subscribe(() => heard.push(setting.isOn()));
  expect(setting.isOn()).toBe(true);

  setting.set(false);
  expect(clickSoundsSetting(device).isOn()).toBe(false);
  setting.set(true);
  expect(clickSoundsSetting(device).isOn()).toBe(true);
  stop();
  setting.set(false);
  expect(heard).toEqual([false, true]);
});

test("when the browser blocks storage, the setting still works until a reload", () => {
  const setting = createClickSoundsSetting(() => {
    throw new DOMException("blocked", "SecurityError");
  });
  expect(setting.isOn()).toBe(true);
  setting.set(false);
  expect(setting.isOn()).toBe(false);
});

test("a sound over a clip is quiet from the start of the clip until it is over", async () => {
  const player = new FakeAudioPlayer();
  const sounds = new FakeClickSounds();
  const { audio, clickSounds } = putThaiFirst(player, sounds);
  const pressBoth = () => {
    sounds.heard.length = 0;
    clickSounds.press("option", true);
    clickSounds.press("key");
    return sounds.heard;
  };
  expect(pressBoth()).toEqual(["option", "key"]);

  const first = audio.play("/one.mp3");
  const second = audio.play("/two.mp3");
  await first;
  expect(pressBoth()).toEqual(["quiet option", "key"]);
  player.finish();
  await second;
  expect(pressBoth()).toEqual(["option", "key"]);

  void audio.play("/three.mp3", { playbackRate: 0.75 });
  expect(player.speed).toBe(0.75);
  audio.stop();
  expect(pressBoth()).toEqual(["option", "key"]);

  const failing = audio.play("/four.mp3");
  player.fail(new Error("offline"));
  await expect(failing).rejects.toThrow("offline");
  expect(pressBoth()).toEqual(["option", "key"]);
});

test("every take can be next, but not the last one again", () => {
  const picks = [0, 0.2, 0.4, 0.6, 0.8, 0.99];
  expect(picks.map((random) => nextTake(undefined, random))).toEqual([1, 2, 3, 4, 5, 6]);
  for (const last of [1, 2, 3, 4, 5, 6]) {
    expect(new Set(picks.map((random) => nextTake(last, random)))).toEqual(
      new Set([1, 2, 3, 4, 5, 6].filter((take) => take !== last)),
    );
  }
});
