import type { ClipTime } from "@streetthai/content";
import { beforeAll, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import clipUrl from "../../../src/content/fixtures/fixture-clip.mp3?url";
import {
  ClipPlaybackError,
  createHtmlAudioPlayer,
  type AudioPlayer,
  type ClipEnd,
  type PlayedClips,
} from "../src/audio/audio-player.ts";
import { networkClips } from "../src/audio/kept-clips.ts";
import { silenced, withQuietPart } from "../src/audio/quiet-part.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { framesPassed } from "./screen-checks.ts";

beforeAll(async () => {
  const button = document.createElement("button");
  button.textContent = "Play";
  document.body.append(button);
  await userEvent.click(button);
  button.remove();
});

test.concurrent("the HTML audio player plays a clip and resolves when it ends", async () => {
  const { player, elements } = recordingPlayer();

  expect(await tap(() => player.play(clipUrl))).toBe("ended");

  expect(elements).toHaveLength(1);
  expect(elements[0]?.src).toContain(clipUrl);
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("stop resolves the clip it interrupts, and the next clip reuses the same audio element", async () => {
  const { player, elements } = recordingPlayer();

  const end = await tap(() => {
    const playing = player.play(clipUrl);
    player.stop();
    return playing;
  });

  expect(end).toBe("stopped");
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
    expect(await playing).toBe("stopped");
  });
  expect(elements[0]?.paused).toBe(true);
  expect(elements[0]?.ended).toBe(false);
  expect(player.clipTime()).toBeUndefined();

  await tap(() => player.play(clipUrl));
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("a clip that is held in the middle is silent until it goes on, and then ends", async () => {
  const { player, elements } = recordingPlayer();
  let isOver = false;

  await tap(async () => {
    const playing = player.play(clipUrl).then(() => (isOver = true));
    await nextEvent(elements[0], "playing");
    const paused = nextEvent(elements[0], "pause");
    player.hold();
    await paused;
    expect([elements[0]?.paused, isOver, player.clipTime()?.speed]).toEqual([true, false, 0]);
    player.goOn();
    await playing;
  });

  expect([elements[0]?.ended, isOver]).toEqual([true, true]);
});

test.concurrent("stop ends a clip that is held, and it does not go on after that", async () => {
  const { player, elements } = recordingPlayer();

  await tap(async () => {
    const playing = player.play(clipUrl);
    await nextEvent(elements[0], "playing");
    player.hold();
    player.stop();
    await playing;
  });
  player.goOn();

  expect(elements[0]?.paused).toBe(true);
});

test.concurrent("a clip that cannot load rejects, and the next clip still plays", async () => {
  const { player, elements } = recordingPlayer();

  await expect(tap(() => player.play("/missing-clip.mp3"))).rejects.toBeInstanceOf(
    ClipPlaybackError,
  );

  await tap(() => player.play(clipUrl));
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("a clip that the network does not bring plays from the device", async () => {
  const kept = await (await fetch(clipUrl)).blob();
  const { player, elements } = recordingPlayer({
    ...networkClips,
    find: async (url) => (url === "/kept.mp3" ? kept : undefined),
  });
  await tap(() => player.play("/kept.mp3"));
  expect(elements[0]?.src).toMatch(/^blob:/);
  expect(elements[0]?.ended).toBe(true);
  await expect(tap(() => player.play("/not-kept.mp3"))).rejects.toThrow(ClipPlaybackError);
});

test.concurrent("a damaged clip from the device is forgotten, and the network brings it", async () => {
  const forgotten: string[] = [];
  const { player, elements } = recordingPlayer({
    load: async () => new Blob(["not a sound"], { type: "audio/mpeg" }),
    find: async () => undefined,
    forget: async (url) => void forgotten.push(url),
  });
  await player.load(clipUrl);
  await tap(() => player.play(clipUrl));
  expect(forgotten).toEqual([clipUrl]);
  expect(elements[0]?.src).toContain(clipUrl);
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("stop while the device is asked ends the clip in silence", async () => {
  const asked = Promise.withResolvers<void>();
  const answer = Promise.withResolvers<undefined>();
  const { player } = recordingPlayer({
    ...networkClips,
    find: () => {
      asked.resolve();
      return answer.promise;
    },
  });
  await tap(async () => {
    const playing = player.play("/missing.mp3");
    await asked.promise;
    player.stop();
    answer.resolve(undefined);
    await expect(playing).resolves.toBe("stopped");
  });
});

test.concurrent("a clip replaced by another resolves, and only the new clip reports its failure", async () => {
  const { player } = recordingPlayer();
  const outcomes: string[] = [];

  await tap(async () => {
    const first = player.play(clipUrl).then(
      (end) => outcomes.push(`first ${end}`),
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

function recordingPlayer(clips?: PlayedClips): RecordingPlayer {
  const elements: HTMLAudioElement[] = [];
  const createElement = () => {
    const element = new Audio();
    elements.push(element);
    return element;
  };
  const player = createHtmlAudioPlayer(createElement, undefined, clips);
  return { player, elements };
}

// PLATFORM: vitest@5.1.2 gives concurrent tests one deadline, so `userEvent` can get the time left of a
// test that ended. The one real click is in `beforeAll`; after it the page may play sound.
async function tap<T>(action: () => Promise<T>): Promise<T> {
  let outcome: Promise<T> | undefined;
  const button = document.createElement("button");
  button.addEventListener("click", () => (outcome = action()));
  button.click();
  if (outcome === undefined) throw new Error("the tap did not run its action");
  return outcome;
}

function nextEvent(audio: HTMLAudioElement | undefined, type: string): Promise<void> {
  if (audio === undefined) throw new Error("the player has not made its audio element");
  return new Promise((resolve) => {
    audio.addEventListener(type, () => resolve(), { once: true });
  });
}

test.concurrent("a part that must not sound is silent, and the rest stays as loud and as long", async () => {
  const bytes = await (await fetch(clipUrl)).arrayBuffer();
  const decoder = new OfflineAudioContext(1, 1, 44_100);
  const before = await decoder.decodeAudioData(bytes.slice(0));
  const quiet = await silenced(bytes, { from: 0.1, to: 0.2 });
  const after = await decoder.decodeAudioData(await quiet.arrayBuffer());
  expect(after.length).toBe(before.length);
  expect(loudest(before, 0.1, 0.2)).toBeGreaterThan(0.01);
  expect(loudest(after, 0.1, 0.2)).toBe(0);
  for (const [from, to] of [
    [0, 0.09],
    [0.21, 0.32],
  ] as const)
    expect(loudest(after, from, to)).toBeCloseTo(loudest(before, from, to), 3);
});

test.concurrent("a clip with a silent part never sounds from its own address", async () => {
  const { player, elements } = recordingPlayer();
  const url = withQuietPart(clipUrl, { from: 0.1, to: 0.2 });
  await tap(() => {
    player.prepare(url);
    return player.play(url);
  });
  expect(elements.map(({ src }) => src)).toEqual([expect.stringMatching(/^blob:/u)]);
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("stop ends a clip that waits for its silent part", async () => {
  const { player, elements } = recordingPlayer();
  await tap(() => {
    const playing = player.play(withQuietPart(clipUrl, { from: 0.1, to: 0.2 }));
    player.stop();
    return playing;
  });
  expect(elements[0]?.src).toMatch(silentSound);
  expect(elements[0]?.paused).toBe(true);
});

test("a tap on a clip that still loads starts the element in silence, and sounds the clip when it is there", async () => {
  const { player, elements, asked, answer } = slowPlayer();
  void player.load(clipUrl);
  let playing: Promise<ClipEnd> | undefined;
  await tap(() => {
    playing = player.play(clipUrl);
    expect(elements[0]?.src).toMatch(silentSound);
    expect([elements[0]?.paused, elements[0]?.muted]).toEqual([false, true]);
    expect(player.clipTime()).toBeUndefined();
    return Promise.resolve();
  });
  player.setPlaybackRate(0.75);
  answer(await clipBytes());
  await playing;
  expect(asked).toEqual([clipUrl]);
  expect(elements).toHaveLength(1);
  expect(elements[0]?.src).toMatch(/^blob:/);
  expect([elements[0]?.ended, elements[0]?.muted, elements[0]?.loop]).toEqual([true, false, false]);
  expect(elements[0]?.playbackRate).toBe(0.75);
});

test("a prepared clip that still loads keeps the silence, and play waits for the same request", async () => {
  const { player, elements, asked, answer } = slowPlayer();
  void player.load(clipUrl);
  const playing = tap(() => {
    player.prepare(clipUrl);
    return player.play(clipUrl);
  });
  await expect.poll(() => elements[0]?.src).toMatch(silentSound);
  answer(await clipBytes());
  await playing;
  expect(asked).toEqual([clipUrl]);
  expect([elements[0]?.ended, elements[0]?.muted]).toEqual([true, false]);
});

test("when the request from before the tap fails, the tap asks once itself", async () => {
  const { player, elements, asked, answer } = slowPlayer();
  void player.load(clipUrl);
  const playing = tap(() => player.play(clipUrl));
  await expect.poll(() => elements[0]?.src).toMatch(silentSound);
  answer(undefined);
  await playing;
  expect(asked).toEqual([clipUrl]);
  expect(elements[0]?.src).toContain(clipUrl);
  expect([elements[0]?.ended, elements[0]?.muted]).toEqual([true, false]);

  void player.load("/missing-clip.mp3");
  const missing = tap(() => player.play("/missing-clip.mp3"));
  answer(undefined);
  await expect(missing).rejects.toBeInstanceOf(ClipPlaybackError);
});

test("a clip with a silent part is asked for once more after a request from before the tap failed", async () => {
  const url = withQuietPart(clipUrl, { from: 0.1, to: 0.2 });
  const { player, elements, asked, answer } = slowPlayer();
  void player.load(url);
  const playing = tap(() => player.play(url));
  await expect.poll(() => elements[0]?.src).toMatch(silentSound);
  answer(undefined);
  await expect.poll(() => asked).toEqual([url, url]);
  answer(await clipBytes());
  await playing;
  expect([elements[0]?.ended, elements[0]?.muted]).toEqual([true, false]);
});

test("of two quick taps only the last clip sounds, also when the first one comes later", async () => {
  const { player, elements, answer } = slowPlayer();
  const [first, last] = [`${clipUrl}#first`, `${clipUrl}#last`];
  void player.load(first);
  void player.load(last);
  const sounded: string[] = [];
  let playing: readonly Promise<ClipEnd>[] = [];
  await tap(() => {
    playing = [player.play(first), player.play(last)];
    elements[0]?.addEventListener("playing", () => {
      if (elements[0]?.muted === false) sounded.push(elements[0].src);
    });
    return Promise.resolve();
  });
  expect(await playing[0]).toBe("stopped");
  const bytes = await clipBytes();
  answer(bytes, last);
  await expect.poll(() => sounded).toHaveLength(1);
  answer(bytes, first);
  await playing[1];
  expect(sounded).toEqual([elements[0]?.src]);
  expect(elements[0]?.ended).toBe(true);
});

test("a second play of the clip that is awaited ends the first at once", async () => {
  const { player, elements, asked, answer } = slowPlayer();
  void player.load(clipUrl);
  let playing: readonly Promise<ClipEnd>[] = [];
  await tap(() => {
    playing = [player.play(clipUrl), player.play(clipUrl)];
    return Promise.resolve();
  });
  expect(await playing[0]).toBe("stopped");
  expect(elements[0]?.src).toMatch(silentSound);
  answer(await clipBytes());
  await playing[1];
  expect(asked).toEqual([clipUrl]);
  expect(elements[0]?.ended).toBe(true);
});

test("a tap after a single word starts the element in silence again", async () => {
  const { player, elements, answer } = slowPlayer();
  void player.load(clipUrl);
  let first: Promise<ClipEnd> | undefined;
  let second: Promise<ClipEnd> | undefined;
  await tap(() => {
    first = player.play(clipUrl);
    player.playPart(clipUrl, { from: 0.1, to: 0.2 });
    expect(elements[0]?.paused).toBe(true);
    second = player.play(clipUrl);
    expect(elements[0]?.paused).toBe(false);
    return Promise.resolve();
  });
  expect(await first).toBe("stopped");
  answer(await clipBytes());
  await second;
  expect(elements[0]?.ended).toBe(true);
});

test("a clip that comes after the page was left never sounds", async () => {
  const { player, elements, answer } = slowPlayer();
  const loading = player.load(clipUrl);
  let playing: Promise<ClipEnd> | undefined;
  await tap(() => {
    playing = player.play(clipUrl);
    return Promise.resolve();
  });
  player.stop();
  expect(await playing).toBe("stopped");
  answer(await clipBytes());
  await loading;
  await framesPassed();
  expect(elements[0]?.src).toMatch(silentSound);
  expect(elements[0]?.paused).toBe(true);
});

test.concurrent("a clip with a silent part that cannot load fails", async () => {
  const { player } = recordingPlayer();
  const url = withQuietPart("/no-such-clip.mp3", { from: 0.1, to: 0.2 });
  await expect(tap(() => player.play(url))).rejects.toThrow(ClipPlaybackError);
});

test.concurrent("a clip with a silent part that breaks while it plays is made again, and never sounds whole", async () => {
  const { player, elements } = recordingPlayer();
  const url = withQuietPart(clipUrl, { from: 0.1, to: 0.2 });
  const sources: string[] = [];
  await player.load(url);
  await tap(async () => {
    const playing = player.play(url);
    const [audio] = elements;
    audio?.addEventListener("loadstart", () => sources.push(audio.src));
    await nextEvent(audio, "playing");
    audio?.dispatchEvent(new Event("error"));
    await playing;
  });
  expect(sources.length).toBeGreaterThan(1);
  expect(sources.filter((source) => !source.startsWith("blob:"))).toEqual([]);
  expect(elements[0]?.ended).toBe(true);
});

test.concurrent("a damaged clip from the device gets its silent part from the network", async () => {
  const forgotten: string[] = [];
  const { player, elements } = recordingPlayer({
    ...networkClips,
    load: async (url) =>
      forgotten.length === 0 ? new Blob(["not a sound"]) : networkClips.load(url),
    forget: async (url) => void forgotten.push(url),
  });
  const url = withQuietPart(clipUrl, { from: 0.1, to: 0.2 });
  await tap(() => player.play(url));
  expect(forgotten).toEqual([url]);
  expect(elements[0]?.src).toMatch(/^blob:/u);
  expect(elements[0]?.ended).toBe(true);
});

function loudest(sound: AudioBuffer, from: number, to: number): number {
  return Math.max(
    ...sound
      .getChannelData(0)
      .slice(from * 44_100, to * 44_100)
      .map(Math.abs),
  );
}

const silentSound = /^data:audio\/wav/;

async function clipBytes(): Promise<ArrayBuffer> {
  return (await fetch(clipUrl)).arrayBuffer();
}

/** A player whose requests ahead of a tap are answered only by the test: with a clip, or with a failure. */
function slowPlayer() {
  const elements: HTMLAudioElement[] = [];
  const asked: string[] = [];
  const answers = new Map<string, (clip: ArrayBuffer | undefined) => void>();
  const player = createHtmlAudioPlayer(
    () => {
      const element = new Audio();
      elements.push(element);
      return element;
    },
    undefined,
    {
      ...networkClips,
      load(url) {
        asked.push(url);
        return new Promise((resolve, reject) => {
          answers.set(url, (clip) =>
            clip === undefined ? reject(new TypeError("no line")) : resolve(new Blob([clip])),
          );
        });
      },
    },
  );
  return {
    player,
    elements,
    asked,
    /** Answers the request for `url`, or the last one. */
    answer(clip: ArrayBuffer | undefined, url = asked.at(-1) ?? "") {
      answers.get(url)?.(clip);
    },
  };
}
