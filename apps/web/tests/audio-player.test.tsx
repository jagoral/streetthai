import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import clipUrl from "../../../src/content/fixtures/fixture-clip.mp3?url";
import {
  ClipPlaybackError,
  createHtmlAudioPlayer,
  type AudioPlayer,
} from "../src/audio/audio-player.ts";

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

test("a clip that cannot load rejects, and the next clip still plays", async () => {
  const { player, elements } = recordingPlayer();

  await expect(tap(() => player.play("/missing-clip.mp3"))).rejects.toBeInstanceOf(
    ClipPlaybackError,
  );

  await tap(() => player.play(clipUrl));
  expect(elements[0]?.ended).toBe(true);
});

test("a clip replaced by another resolves, and only the new clip reports its failure", async () => {
  const { player } = recordingPlayer();
  const outcomes: string[] = [];

  await tap(async () => {
    const first = player.play(clipUrl).then(
      () => outcomes.push("first stopped"),
      (error: unknown) => outcomes.push(`first failed: ${String(error)}`),
    );
    const second = player.play("/missing-clip.mp3").catch((error: unknown) => {
      outcomes.push(error instanceof ClipPlaybackError ? `second failed: ${error.url}` : "other");
    });
    await Promise.all([first, second]);
  });

  expect(outcomes).toEqual(["first stopped", "second failed: /missing-clip.mp3"]);
});

test("a media error after the clip has started rejects", async () => {
  const { player, elements } = recordingPlayer();

  await expect(
    tap(() => {
      const playing = player.play(clipUrl);
      elements[0]?.addEventListener("playing", () =>
        elements[0]?.dispatchEvent(new Event("error")),
      );
      return playing;
    }),
  ).rejects.toBeInstanceOf(ClipPlaybackError);
});

test("plays at the requested rate, and at full speed again when none is given", async () => {
  const { player, elements } = recordingPlayer();

  await tap(() => player.play(clipUrl, { playbackRate: 0.75 }));
  expect(elements[0]?.playbackRate).toBe(0.75);
  expect(elements[0]?.preservesPitch).toBe(true);

  await tap(() => player.play(clipUrl));
  expect(elements[0]?.playbackRate).toBe(1);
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
  let outcome: Promise<PromiseSettledResult<void>[]> | undefined;
  button.addEventListener("click", () => {
    outcome = Promise.allSettled([action()]);
  });
  document.body.replaceChildren(button);
  await userEvent.click(button);
  if (outcome === undefined) throw new Error("the tap did not run its action");
  const [result] = await outcome;
  if (result?.status === "rejected") throw result.reason;
}
