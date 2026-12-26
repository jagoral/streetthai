import { useCallback, useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import { mix } from "./motion-tools.ts";
import { loadDrawings } from "./street-drawings.ts";
import { createStreetSound, type StreetSound } from "./street-sound.ts";
import { createToyPainter, type CanvasView, type ToyPainter } from "./toy-painter.ts";
import { createToyStreet, type ToyStreet } from "./toy-street.ts";
import type { SpokenLibrary } from "./two-words-library.ts";
import { createTwoWordsStory, type TwoWordsStory, type TwoWordsView } from "./two-words-story.ts";

export interface TwoWordsOptions {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  /** The words at the bottom, which cover the street. */
  readonly tray: RefObject<HTMLElement | null>;
  readonly library: SpokenLibrary;
  /** The voice of the others in the street, so that the learner hears who speaks. */
  readonly others: SpokenLibrary;
  readonly random: () => number;
}

export interface TwoWords {
  readonly state: "loading" | "ready" | "failed";
  readonly view: TwoWordsView;
  readonly story: TwoWordsStory;
  readonly street: ToyStreet;
  /** Calls back after each frame, for what moves with the voice. */
  readonly onFrame: (listener: () => void) => () => void;
  readonly retry: () => void;
}

export function useTwoWords({ canvas, tray, library, others, random }: TwoWordsOptions): TwoWords {
  const [parts] = useState(() => createParts(library, others, random));
  const [state, setState] = useState<TwoWords["state"]>("loading");
  const [attempt, setAttempt] = useState(0);
  const { story, street, sound, frames } = parts;
  const view = useSyncExternalStore(story.subscribe, story.view, story.view);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return undefined;
    const stops: (() => void)[] = [];
    let isOver = false;
    const start = async () => {
      const [drawings] = await Promise.all([
        loadDrawings(drawingsUrl),
        sound.load([...library.values(), ...others.values()]),
      ]);
      if (isOver) return;
      const painter = createToyPainter(context, drawings, street.world);
      stops.push(watchFingers(element, painter, parts));
      stops.push(
        everyFrame((seconds) => {
          const seen = fit(element, tray.current);
          const steps = Math.max(1, Math.ceil(seconds * 120));
          for (let index = 0; index < steps; index++) street.step(seconds / steps, seen);
          painter.paint(seen, story.view().hint?.toy);
          for (const listener of frames) listener();
        }),
      );
      setState("ready");
    };
    start().catch(() => {
      if (!isOver) setState("failed");
    });
    return () => {
      isOver = true;
      for (const stop of stops) stop();
    };
  }, [attempt, canvas, tray, library, others, parts, frames, sound, street, story]);

  useEffect(() => () => sound.end(), [sound]);

  const onFrame = useCallback(
    (listener: () => void) => {
      frames.add(listener);
      return () => frames.delete(listener);
    },
    [frames],
  );
  const retry = useCallback(() => {
    setState("loading");
    setAttempt((count) => count + 1);
  }, []);
  return { state, view, story, street, onFrame, retry };
}

const drawingsUrl = "/two-words/street.json";

/** How far a finger moves before it pulls the street instead of touching a thing, in px. */
const pullsAfter = 8;

interface Parts {
  readonly street: ToyStreet;
  readonly story: TwoWordsStory;
  readonly sound: StreetSound;
  readonly frames: Set<() => void>;
}

function createParts(library: SpokenLibrary, others: SpokenLibrary, random: () => number): Parts {
  const sound = createStreetSound();
  const isCalm =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const street = createToyStreet({
    random,
    isCalm,
    makeNoise: (noise, strength) => sound.make(noise, strength),
  });
  return {
    sound,
    street,
    story: createTwoWordsStory({ street, sound, library, others }),
    frames: new Set(),
  };
}

interface FingerPlace {
  readonly x: number;
  readonly y: number;
}

/** A touch says the name of a thing, and a pull to the side walks along the street. */
function watchFingers(
  canvas: HTMLCanvasElement,
  painter: ToyPainter,
  { street, story, sound }: Parts,
): () => void {
  const watching = new AbortController();
  const { signal } = watching;
  let from: FingerPlace | undefined;
  let last = 0;
  let isPulling = false;
  canvas.addEventListener(
    "pointerdown",
    ({ clientX, clientY, pointerId }) => {
      from = { x: clientX, y: clientY };
      last = clientX;
      isPulling = false;
      canvas.setPointerCapture(pointerId);
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    ({ clientX }) => {
      if (from === undefined) return;
      if (Math.abs(clientX - from.x) > pullsAfter) isPulling = true;
      if (isPulling) street.drag((clientX - last) / painter.scale());
      last = clientX;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerup",
    () => {
      const touched = from;
      from = undefined;
      street.release();
      if (isPulling || touched === undefined) return;
      const what = painter.at(touched.x, touched.y);
      if (what === "duck") {
        sound.unlock();
        street.pokeDuck();
      } else if (what === "wish") story.hearAgain();
      else if (what !== undefined) story.touch(what);
    },
    { signal },
  );
  canvas.addEventListener(
    "pointercancel",
    () => {
      from = undefined;
      street.release();
    },
    { signal },
  );
  return () => watching.abort();
}

/** Calls back on each frame with the seconds since the one before, never more than a twentieth. */
function everyFrame(callback: (seconds: number) => void): () => void {
  let before: number | undefined;
  let request = requestAnimationFrame(function frame(now) {
    callback(Math.max(0, Math.min(0.05, (now - (before ?? now)) / 1000)));
    before = now;
    request = requestAnimationFrame(frame);
  });
  return () => cancelAnimationFrame(request);
}

const grounds = new WeakMap<HTMLCanvasElement, number>();

function fit(canvas: HTMLCanvasElement, tray: HTMLElement | null): CanvasView {
  const { clientWidth: width, clientHeight: height } = canvas;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
  const [wide, high] = [Math.round(width * pixelRatio), Math.round(height * pixelRatio)];
  if (canvas.width !== wide || canvas.height !== high) {
    canvas.width = wide;
    canvas.height = high;
  }
  const top = tray?.offsetTop ?? height * 0.8;
  const wanted = top - Math.min(78, height * 0.09);
  const ground = mix(grounds.get(canvas) ?? wanted, wanted, 0.12);
  grounds.set(canvas, ground);
  return { width, height, pixelRatio, ground };
}
