import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { putThaiFirst } from "../src/audio/thai-first.ts";
import { useClipPlayback } from "../src/audio/use-clip-playback.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeClickSounds } from "./fake-click-sounds.ts";

const mounted: (() => void)[] = [];

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount();
});

test("going on during a replay does not count the cut clip as heard, and the prepared clip lives on", async () => {
  const { audio, heard } = mountSteps();
  await page.getByRole("button", { name: "Play" }).click();
  expect(audio.started).toEqual(["one.mp3"]);

  await page.getByRole("button", { name: "Next" }).click();

  await expect.element(page.getByText("two.mp3 idle")).toBeVisible();
  expect(audio.silent).toBe("two.mp3");
  expect(heard).toEqual([]);

  await page.getByRole("button", { name: "Play" }).click();
  await expect.element(page.getByText("two.mp3 playing")).toBeVisible();
  expect(audio.started).toEqual(["one.mp3", "two.mp3"]);
  audio.finish();
  await expect.poll(() => heard).toEqual(["two.mp3"]);
});

test("Stop ends a prepared clip, and so does leaving the screen", async () => {
  const { audio, unmount } = mountSteps();
  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(page.getByText("two.mp3 idle")).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  expect(audio.silent).toBeUndefined();

  await page.getByRole("button", { name: "Next" }).click();
  expect(audio.silent).toBe("two.mp3");
  unmount();
  await expect.poll(() => audio.silent).toBeUndefined();
});

interface MountedSteps {
  audio: FakeAudioPlayer;
  heard: string[];
  unmount: () => void;
}

function mountSteps(): MountedSteps {
  const player = new FakeAudioPlayer();
  const { audio } = putThaiFirst(player, new FakeClickSounds());
  const heard: string[] = [];

  function Steps() {
    const [url, setUrl] = useState("one.mp3");
    const playback = useClipPlayback({ audio, url, onEnd: () => heard.push(url) });
    return (
      <>
        <p>{`${url} ${playback.status}`}</p>
        <button type="button" onClick={playback.toggle}>
          Play
        </button>
        <button type="button" onClick={playback.stop}>
          Stop
        </button>
        <button
          type="button"
          onClick={() => {
            playback.prepare("two.mp3");
            setUrl("two.mp3");
          }}
        >
          Next
        </button>
      </>
    );
  }

  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <Steps />
    </StrictMode>,
  );
  const unmount = () => {
    root.unmount();
    container.remove();
  };
  mounted.push(unmount);
  return { audio: player, heard, unmount };
}
