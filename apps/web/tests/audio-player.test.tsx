import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import clipUrl from "../../../src/content/fixtures/fixture-clip.mp3?url";
import { createHtmlAudioPlayer, type AudioPlayer } from "../src/audio/audio-player.ts";

afterEach(() => {
  document.body.replaceChildren();
});

test("the HTML audio player plays a clip and resolves when it ends", async () => {
  const { player, elements } = recordingPlayer();

  await tap(() => player.play(clipUrl));

  expect(elements).toHaveLength(1);
  expect(elements[0]?.src).toContain(clipUrl);
  expect(elements[0]?.ended).toBe(true);
});

test("stop resolves the clip it interrupts, and the next clip reuses the same audio element", async () => {
  const { player, elements } = recordingPlayer();

  await tap(() => {
    const playing = player.play(clipUrl);
    player.stop();
    return playing;
  });

  const [audio] = elements;
  expect(audio?.paused).toBe(true);
  expect(audio?.ended).toBe(false);
  await tap(() => player.play(clipUrl));
  expect(elements).toHaveLength(1);
  expect(audio?.ended).toBe(true);
});

interface RecordingPlayer {
  player: AudioPlayer;
  elements: HTMLAudioElement[];
}

function recordingPlayer(): RecordingPlayer {
  const elements: HTMLAudioElement[] = [];
  const player = createHtmlAudioPlayer(() => {
    const element = new Audio();
    elements.push(element);
    return element;
  });
  return { player, elements };
}

async function tap(action: () => Promise<void>): Promise<void> {
  const button = document.createElement("button");
  button.textContent = "Play";
  let result: Promise<void> | undefined;
  button.addEventListener("click", () => {
    result = action();
  });
  document.body.replaceChildren(button);
  await userEvent.click(button);
  if (result === undefined) throw new Error("the tap did not run its action");
  await result;
}
