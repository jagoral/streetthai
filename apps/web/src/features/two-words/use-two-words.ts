import { useCallback, useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import { mix } from "./motion-tools.ts";
import { loadDrawings } from "./street-drawings.ts";
import { createStreetPainter } from "./street-painter.ts";
import { createStreetSound, type StreetSound } from "./street-sound.ts";
import { createStreet, type Street } from "./street-world.ts";
import type { SpokenLibrary } from "./two-words-library.ts";
import { createTwoWordsStory, type TwoWordsStory, type TwoWordsView } from "./two-words-story.ts";

export interface TwoWordsOptions {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  /** The words at the bottom, which cover the street. */
  readonly tray: RefObject<HTMLElement | null>;
  readonly library: SpokenLibrary;
  readonly random: () => number;
}

export interface TwoWords {
  readonly state: "loading" | "ready" | "failed";
  readonly view: TwoWordsView;
  readonly story: TwoWordsStory;
  readonly street: Street;
  /** Calls back after each frame, for what moves with the voice. */
  readonly onFrame: (listener: () => void) => () => void;
  readonly retry: () => void;
}

export function useTwoWords({ canvas, tray, library, random }: TwoWordsOptions): TwoWords {
  const [parts] = useState(() => createParts(library, random));
  const [loaded, setLoaded] = useState<TwoWords["state"]>("loading");
  const [attempt, setAttempt] = useState(0);
  const { story, street, sound, frames } = parts;
  const view = useSyncExternalStore(story.subscribe, story.view, story.view);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return undefined;
    let frame = 0;
    let isOver = false;
    const start = async () => {
      const [drawings] = await Promise.all([
        loadDrawings(drawingsUrl),
        sound.load(Object.values(library)),
      ]);
      if (isOver) return;
      const painter = createStreetPainter(context, drawings, street.world);
      const poke = ({ clientX, clientY }: PointerEvent) => {
        const what = painter.at(clientX, clientY);
        sound.unlock();
        if (what !== undefined) street.poke(what);
      };
      element.addEventListener("pointerdown", poke);
      let before: number | undefined;
      let ground: number | undefined;
      const paint = (now: number) => {
        let left = Math.min(0.05, (now - (before ?? now)) / 1000);
        before = now;
        while (left > 0) {
          const step = Math.min(left, 1 / 120);
          street.step(step);
          left -= step;
        }
        const seen = fit(element, tray.current);
        ground = ground === undefined ? seen.ground : mix(ground, seen.ground, 0.1);
        painter.paint({ ...seen, ground });
        for (const listener of frames) listener();
        frame = requestAnimationFrame(paint);
      };
      frame = requestAnimationFrame(paint);
      setLoaded("ready");
    };
    start().catch(() => {
      if (!isOver) setLoaded("failed");
    });
    return () => {
      isOver = true;
      cancelAnimationFrame(frame);
    };
  }, [attempt, canvas, tray, library, frames, sound, street]);

  useEffect(() => () => sound.end(), [sound]);

  const onFrame = useCallback(
    (listener: () => void) => {
      frames.add(listener);
      return () => frames.delete(listener);
    },
    [frames],
  );
  const retry = useCallback(() => {
    setLoaded("loading");
    setAttempt((count) => count + 1);
  }, []);
  return { state: loaded, view, story, street, onFrame, retry };
}

const drawingsUrl = "/two-words/street.json";

interface Parts {
  readonly street: Street;
  readonly story: TwoWordsStory;
  readonly sound: StreetSound;
  readonly frames: Set<() => void>;
}

function createParts(library: SpokenLibrary, random: () => number): Parts {
  const sound = createStreetSound();
  const isCalm =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const street = createStreet({
    random,
    isCalm,
    makeNoise: (noise, strength) => sound.make(noise, strength),
  });
  return {
    sound,
    street,
    story: createTwoWordsStory({ street, sound, library }),
    frames: new Set(),
  };
}

function fit(canvas: HTMLCanvasElement, tray: HTMLElement | null) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
  const [wide, high] = [Math.round(width * pixelRatio), Math.round(height * pixelRatio)];
  if (canvas.width !== wide || canvas.height !== high) {
    canvas.width = wide;
    canvas.height = high;
  }
  const top = tray?.getBoundingClientRect().top ?? height * 0.75;
  return { width, height, pixelRatio, ground: Math.min(height - 214, top) - 34 };
}
