import { createRoot } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import type { AudioPlayer } from "../src/audio/audio-player.ts";
import { putThaiFirst } from "../src/audio/thai-first.ts";
import { useClipPlayback } from "../src/audio/use-clip-playback.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeClickSounds } from "./fake-click-sounds.ts";

const mounted: (() => void)[] = [];

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount();
});

const replacements: Readonly<Record<string, (audio: AudioPlayer) => void | Promise<void>>> = {
  "another line plays": () => page.getByRole("button", { name: "Other line" }).click(),
  "another line is prepared": (audio) => audio.prepare("other.mp3"),
  "a single word is said": (audio) => audio.playPart("other.mp3", { from: 0, to: 1 }),
  "the page falls silent": (audio) => audio.stop(),
};

test.each(Object.keys(replacements))(
  "a clip does not count as heard to its end when %s",
  async (name) => {
    const { player, audio, ends } = mountTwoLines();
    await page.getByRole("button", { name: "Own line" }).click();
    await expect.element(page.getByText("own.mp3 playing")).toBeVisible();

    await replacements[name]?.(audio);

    await expect.element(page.getByText("own.mp3 idle")).toBeVisible();
    await expect.poll(() => ends).toEqual(["own.mp3 replaced"]);

    await page.getByRole("button", { name: "Own line" }).click();
    player.finish();
    await expect.poll(() => ends.slice(1)).toContain("own.mp3 ended");
  },
);

test("a line that is stopped by its own button reports nothing", async () => {
  const { ends } = mountTwoLines();
  const own = page.getByRole("button", { name: "Own line" });
  await own.click();
  await own.click();

  await expect.element(page.getByText("own.mp3 idle")).toBeVisible();
  expect(ends).toEqual([]);
});

interface LineProps {
  name: string;
  url: string;
  audio: AudioPlayer;
  onOver: (how: string) => void;
}

function Line({ name, url, audio, onOver }: LineProps) {
  const { status, toggle } = useClipPlayback({
    audio,
    url,
    onEnd: () => onOver(`${url} ended`),
    onBroken: (reason) => onOver(`${url} ${reason}`),
  });
  return (
    <>
      <p>{`${url} ${status}`}</p>
      <button type="button" onClick={toggle}>
        {name}
      </button>
    </>
  );
}

function mountTwoLines() {
  const player = new FakeAudioPlayer();
  const { audio } = putThaiFirst(player, new FakeClickSounds());
  const ends: string[] = [];
  const onOver = (how: string) => ends.push(how);
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(
    <>
      <Line name="Own line" url="own.mp3" audio={audio} onOver={onOver} />
      <Line name="Other line" url="other.mp3" audio={audio} onOver={onOver} />
    </>,
  );
  mounted.push(() => {
    root.unmount();
    container.remove();
  });
  return { player, audio, ends };
}
