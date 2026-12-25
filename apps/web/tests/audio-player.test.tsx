import type { ClipTime } from "@streetthai/content";
import { afterAll, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import clipUrl from "../../../src/content/fixtures/fixture-clip.mp3?url";
import {
  ClipPlaybackError,
  createHtmlAudioPlayer,
  type AudioPlayer,
} from "../src/audio/audio-player.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";

afterAll(() => {
  document.body.replaceChildren();
});

test.concurrent("the HTML audio player plays a clip and resolves when it ends", async () => {
  const { player, elements } = recordingPlayer();

  await tap(() => player.play(clipUrl));

  expect(elements).toHaveLength(1);
  expect(elements[0]?.src).toContain(clipUrl);
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("stop resolves the clip it interrupts, and the next clip reuses the same audio element", async () => {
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

test.concurrent("a repeat of the same clip sounds whole and does not load it again", async () => {
  const { player, elements } = recordingPlayer();
  let loads = 0;

  await tap(() => {
    const playing = player.play(clipUrl);
    elements[0]?.addEventListener("loadstart", () => (loads += 1));
    return playing;
  });
  await tap(() => player.play(clipUrl));
  await tap(async () => {
    const interrupted = player.play(clipUrl);
    await nextEvent(elements[0], "playing");
    player.stop();
    const repeated = player.play(clipUrl);
    expect(elements[0]?.currentTime).toBe(0);
    await Promise.all([interrupted, repeated]);
  });

  expect(elements[0]?.ended).toBe(true);
  expect(loads).toBe(1);
});

test.concurrent("a clip that is held starts without sound, and play then sounds it whole", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    const interrupted = player.play(clipUrl);
    await nextEvent(elements[0], "playing");
    player.prepare(clipUrl);
    const sounding = player.play(clipUrl);
    await Promise.all([interrupted, sounding]);
  });

  expect(elements[0]?.muted).toBe(false);
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("a loaded clip plays from memory, and a missing clip that cannot load is silent", async () => {
  const { player, elements } = recordingPlayer();
  await Promise.all([player.load(clipUrl), player.load("/missing-clip.mp3")]);

  await tap(() => player.play(clipUrl));
  expect(elements[0]?.src).toMatch(/^blob:/);
  expect(elements[0]?.ended).toBe(true);

  await expect(tap(() => player.play("/missing-clip.mp3"))).rejects.toBeInstanceOf(
    ClipPlaybackError,
  );
});

test.concurrent("a part ends the clip that plays, and a whole clip still plays after it", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    const playing = player.play(clipUrl);
    await nextEvent(elements[0], "playing");
    player.playPart(clipUrl, { from: 0.1, to: 0.2 });
    await playing;
  });
  expect(elements[0]?.paused).toBe(true);
  expect(elements[0]?.ended).toBe(false);
  expect(player.clipTime()).toBeUndefined();

  await tap(() => player.play(clipUrl));
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("a clip that cannot load rejects, and the next clip still plays", async () => {
  const { player, elements } = recordingPlayer();

  await expect(tap(() => player.play("/missing-clip.mp3"))).rejects.toBeInstanceOf(
    ClipPlaybackError,
  );

  await tap(() => player.play(clipUrl));
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("a clip replaced by another resolves, and only the new clip reports its failure", async () => {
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

test.concurrent("a media error after the clip has started rejects", async () => {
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

test.concurrent("plays at the requested rate, and at full speed again when none is given", async () => {
  const { player, elements } = recordingPlayer();

  await tap(() => player.play(clipUrl, { playbackRate: 0.75 }));
  expect(elements[0]?.playbackRate).toBe(0.75);
  expect(elements[0]?.preservesPitch).toBe(true);

  await tap(() => player.play(clipUrl));
  expect(elements[0]?.playbackRate).toBe(1);
});

test.concurrent("the speed of the clip that plays can change without stopping it", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    const playing = player.play(clipUrl);
    player.setPlaybackRate(0.75);
    await nextEvent(elements[0], "playing");
    expect(player.clipTime()?.speed).toBe(0.75);
    player.setPlaybackRate(1);
    expect(player.clipTime()?.speed).toBe(1);
    expect(elements[0]?.paused).toBe(false);
    await playing;
  });

  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("a speed set while nothing plays does not reach the next clip", async () => {
  const { player, elements } = recordingPlayer();
  player.setPlaybackRate(0.75);
  await tap(() => player.play(clipUrl));
  player.setPlaybackRate(0.75);

  expect(elements[0]?.playbackRate).toBe(1);
});

test.concurrent.each([1, 0.75])(
  "at %sx the clip time runs in media time, up to the clip's full length",
  async (playbackRate) => {
    const { player, elements } = recordingPlayer();
    const times: ClipTime[] = [];

    await tap(() => {
      const playing = player.play(clipUrl, { playbackRate });
      elements[0]?.addEventListener("timeupdate", () => {
        const time = player.clipTime();
        if (time !== undefined) times.push(time);
      });
      return playing;
    });

    const length = elements[0]?.duration ?? Number.NaN;
    expect(length).toBeCloseTo(fixtureClipSeconds, 1);
    expect(new Set(times.map((time) => time.length))).toEqual(new Set([length]));
    const positions = times.map((time) => time.position);
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
    expect(positions.at(-1)).toBeCloseTo(length, 2);
  },
);

test.concurrent("there is no clip time before a clip's length is known, also right after another clip", async () => {
  const { player, elements } = recordingPlayer();
  expect(player.clipTime()).toBeUndefined();
  const early: (ClipTime | undefined)[] = [];

  await tap(async () => {
    const first = player.play(clipUrl);
    early.push(player.clipTime());
    await nextEvent(elements[0], "playing");
    expect(player.clipTime()).toBeDefined();
    const second = player.play(`${clipUrl}#another`);
    early.push(player.clipTime());
    await Promise.all([first, nextEvent(elements[0], "playing")]);
    expect(player.clipTime()).toBeDefined();
    await second;
  });

  expect(early).toEqual([undefined, undefined]);
});

test.concurrent("there is no clip time while the browser reports an endless length", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    const playing = player.play(clipUrl);
    const [audio] = elements;
    await nextEvent(audio, "playing");
    if (audio !== undefined) Object.defineProperty(audio, "duration", { value: Infinity });
    expect(player.clipTime()).toBeUndefined();
    await playing;
  });
});

test.concurrent("there is no clip time once the clip has ended", async () => {
  const { player } = recordingPlayer();

  await tap(() => player.play(clipUrl));

  expect(player.clipTime()).toBeUndefined();
});

test.concurrent("there is no clip time from the moment the clip is stopped", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    const playing = player.play(clipUrl);
    await nextEvent(elements[0], "playing");
    player.stop();
    expect(player.clipTime()).toBeUndefined();
    await playing;
  });

  expect(player.clipTime()).toBeUndefined();
});

test.concurrent("there is no clip time after a clip fails, whether or not it had started", async () => {
  const { player, elements } = recordingPlayer();

  await expect(
    tap(async () => {
      const playing = player.play(clipUrl);
      await nextEvent(elements[0], "playing");
      elements[0]?.dispatchEvent(new Event("error"));
      await playing;
    }),
  ).rejects.toBeInstanceOf(ClipPlaybackError);
  expect(player.clipTime()).toBeUndefined();

  await expect(tap(() => player.play("/missing-clip.mp3"))).rejects.toBeInstanceOf(
    ClipPlaybackError,
  );
  expect(player.clipTime()).toBeUndefined();
});

test.concurrent("a prepared clip runs without sound, and play turns the sound on from the beginning", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    player.prepare(clipUrl);
    const [audio] = elements;
    await nextEvent(audio, "playing");
    expect(audio?.muted).toBe(true);
    expect(audio?.loop).toBe(true);
    expect(player.clipTime()).toBeUndefined();
    const playing = player.play(clipUrl);
    expect(player.clipTime()).toBeUndefined();
    await playing;
  });

  expect(elements).toHaveLength(1);
  expect(elements[0]?.ended).toBe(true);
  expect(elements[0]?.muted).toBe(false);
});

test("the sound of a prepared clip comes on only once the clip is back at its beginning", async () => {
  const audio = new StillAudio();
  const player = createHtmlAudioPlayer(() => audio);
  player.prepare(clipUrl);
  audio.position = 0.2;

  const playing = player.play(clipUrl);
  expect(audio.position).toBe(0);
  expect(audio.muted).toBe(true);
  audio.arrive();
  expect(audio.muted).toBe(false);

  player.stop();
  await playing;
});

test("a browser that pauses a prepared clip as its sound comes on has refused it", async () => {
  const audio = new StillAudio();
  const player = createHtmlAudioPlayer(() => audio);
  player.prepare(clipUrl);
  const playing = player.play(clipUrl);
  audio.arrive();
  audio.pause();

  await expect(playing).rejects.toHaveProperty("name", "NotAllowedError");
  expect(player.clipTime()).toBeUndefined();
});

test("a clip that is paused from outside, as by unplugged headphones, did not end", async () => {
  const audio = new StillAudio();
  const player = createHtmlAudioPlayer(() => audio);
  const playing = player.play(clipUrl);
  audio.pause();

  await expect(playing).rejects.toHaveProperty("name", "NotAllowedError");
  expect(player.clipTime()).toBeUndefined();
});

test.concurrent("a prepared clip that is not loaded yet plays as soon as it can", async () => {
  const { player, elements } = recordingPlayer();

  await tap(() => {
    player.prepare(clipUrl, { playbackRate: 0.75 });
    return player.play(clipUrl, { playbackRate: 0.75 });
  });

  expect(elements[0]?.ended).toBe(true);
  expect(elements[0]?.muted).toBe(false);
  expect(elements[0]?.playbackRate).toBe(0.75);
});

test.concurrent("stop ends a prepared clip, and another clip that plays after it has its sound", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    player.prepare(clipUrl);
    player.stop();
    expect(elements[0]?.paused).toBe(true);
    player.prepare("/missing-clip.mp3");
    await player.play(clipUrl);
  });

  expect(elements[0]?.src).toContain(clipUrl);
  expect(elements[0]?.ended).toBe(true);
  expect(elements[0]?.muted).toBe(false);
  expect(elements[0]?.loop).toBe(false);
});

test.concurrent("a prepared clip that cannot load is silent about it until play, which rejects", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    player.prepare("/missing-clip.mp3");
    await nextEvent(elements[0], "error");
  });

  await expect(tap(() => player.play("/missing-clip.mp3"))).rejects.toBeInstanceOf(
    ClipPlaybackError,
  );
});

test("a browser that refuses the sound rejects a prepared clip with its own error", async () => {
  const refused = new DOMException("no tap", "NotAllowedError");
  const audio = new Audio();
  audio.play = () => Promise.reject(refused);
  const player = createHtmlAudioPlayer(() => audio);

  player.prepare(clipUrl);

  await expect(player.play(clipUrl)).rejects.toBe(refused);
});

test("the fake player reports the clip time a test sets, until its clip is over", async () => {
  const audio = new FakeAudioPlayer();
  expect(() => audio.setClipTime({ position: 0, length: 2 })).toThrow("no clip is playing");

  const first = audio.play("first.mp3");
  expect(audio.clipTime()).toBeUndefined();
  audio.setClipTime({ position: 0.5, length: 2 });
  expect(audio.clipTime()).toEqual({ position: 0.5, length: 2, speed: 1 });

  const second = audio.play("second.mp3");
  expect(audio.clipTime()).toBeUndefined();
  audio.setClipTime({ position: 1, length: 3 });
  audio.finish();
  expect(audio.clipTime()).toBeUndefined();

  const third = audio.play("third.mp3");
  audio.setClipTime({ position: 1, length: 3 });
  audio.stop();
  expect(audio.clipTime()).toBeUndefined();

  const fourth = audio.play("fourth.mp3");
  audio.setClipTime({ position: 1, length: 3 });
  audio.fail(new ClipPlaybackError("fourth.mp3"));
  expect(audio.clipTime()).toBeUndefined();

  await Promise.all([first, second, third]);
  await expect(fourth).rejects.toBeInstanceOf(ClipPlaybackError);
});

const fixtureClipSeconds = 0.37;

/** An audio element whose time stands still, and whose seek ends when the test says so. */
class StillAudio extends Audio {
  position = 0;
  #isPaused = true;
  #isSeeking = false;

  override get paused(): boolean {
    return this.#isPaused;
  }

  override get seeking(): boolean {
    return this.#isSeeking;
  }

  override get currentTime(): number {
    return this.position;
  }

  override set currentTime(position: number) {
    this.position = position;
    this.#isSeeking = true;
  }

  override async play(): Promise<void> {
    this.#isPaused = false;
  }

  override pause(): void {
    if (this.#isPaused) return;
    this.#isPaused = true;
    this.dispatchEvent(new Event("pause"));
  }

  arrive(): void {
    this.#isSeeking = false;
    this.dispatchEvent(new Event("seeked"));
  }
}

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

let previousClickSettled: Promise<void> = Promise.resolve();

async function tap(action: () => Promise<void>): Promise<void> {
  const button = document.createElement("button");
  button.textContent = "Play";
  let outcome: Promise<PromiseSettledResult<void>[]> | undefined;
  button.addEventListener("click", () => {
    outcome = Promise.allSettled([action()]);
  });
  document.body.append(button);
  const click = previousClickSettled.then(() => userEvent.click(button));
  previousClickSettled = click.catch(() => undefined);
  await click;
  if (outcome === undefined) throw new Error("the tap did not run its action");
  const [result] = await outcome;
  if (result?.status === "rejected") throw result.reason;
}

function nextEvent(audio: HTMLAudioElement | undefined, type: string): Promise<void> {
  if (audio === undefined) throw new Error("the player has not made its audio element");
  return new Promise((resolve) => {
    audio.addEventListener(type, () => resolve(), { once: true });
  });
}
