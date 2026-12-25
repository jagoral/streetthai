import type { Voice } from "@streetthai/content";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import type { Clock } from "../../billing/clock.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import type { StrokeDrawer } from "./street-line.tsx";
import { createStreetGlow, type Sounding } from "./street-glow.ts";
import { streetLights, type StreetLight } from "./street-lights.ts";
import { streetPlaceFor } from "./street-places.ts";
import { createStreetRenderer, type StreetLook, type StreetRenderer } from "./street-renderer.ts";
import { createStreetSound } from "./street-sound.ts";
import { createStreetStory, type StreetAct, type StreetView } from "./street-story.ts";
import type { StreetTalk } from "./street-talk.ts";

export interface StreetOptions {
  readonly talks: Readonly<Record<Voice, StreetTalk>>;
  readonly voice: Voice;
  readonly clock: Clock;
  readonly random: () => number;
}

export interface Street {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  readonly ball: RefObject<HTMLSpanElement | null>;
  readonly view: StreetView;
  readonly talk: StreetTalk;
  /** Whether the first pictures are there. */
  readonly isReady: boolean;
  /** Whether the pictures or the sound could not be loaded. */
  readonly hasFailed: boolean;
  /** Opens the lane from its beginning. */
  retry(): void;
  act(act: StreetAct): void;
  /** Lets a line on the page be drawn by its voice. */
  followLine(line: string): (draw: StrokeDrawer) => () => void;
}

const firstView: StreetView = { stage: "dark", isRead: false, answers: [], ball: "start" };

/** Runs the lane: its story, its sound and its light, from the first frame until the page closes. */
export function useStreet({ talks, voice, clock, random }: StreetOptions): Street {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const drawers = useRef(new Map<StrokeDrawer, string>());
  const [isReady, setIsReady] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [lane, setLane] = useState<Lane | undefined>(undefined);
  const talk = talks[voice];

  useEffect(() => {
    const picture = canvas.current;
    if (picture === null) return;
    const closing = new AbortController();
    const fail = () => {
      if (!closing.signal.aborted) setHasFailed(true);
    };
    try {
      const opened = openLane({
        picture,
        talk,
        clock,
        random,
        signal: closing.signal,
        ballAt: () => ball.current?.getBoundingClientRect(),
        drawn: (sounding) => {
          for (const [draw, line] of drawers.current)
            draw(sounding?.line.id === line ? sharesOf(sounding) : heardNothing);
        },
        ready: () => setIsReady(true),
        fail,
      });
      setLane(opened);
    } catch {
      fail();
    }
    return () => closing.abort();
  }, [talk, clock, random, tries]);
  const retry = useCallback(() => {
    setHasFailed(false);
    setTries((count) => count + 1);
  }, []);

  const view = useSyncExternalStore(
    useCallback((changed) => lane?.story.subscribe(changed) ?? (() => {}), [lane]),
    () => lane?.story.view() ?? firstView,
    () => firstView,
  );
  const act = useCallback((done: StreetAct) => lane?.act(done), [lane]);
  const followLine = useCallback(
    (line: string) => (draw: StrokeDrawer) => {
      drawers.current.set(draw, line);
      return () => void drawers.current.delete(draw);
    },
    [],
  );
  return { canvas, ball, view, talk, isReady, hasFailed, retry, act, followLine };
}

interface Lane {
  readonly story: ReturnType<typeof createStreetStory>;
  act(act: StreetAct): void;
}

interface LaneOptions {
  readonly picture: HTMLCanvasElement;
  readonly talk: StreetTalk;
  readonly clock: Clock;
  readonly random: () => number;
  readonly signal: AbortSignal;
  readonly ballAt: () => DOMRect | undefined;
  readonly drawn: (sounding: Sounding | undefined) => void;
  readonly ready: () => void;
  readonly fail: () => void;
}

const heardNothing: readonly number[] = [];

/** The lights of the first line, which are all that the first tap needs. */
const firstLights: readonly StreetLight[] = [
  "ball",
  "spoons",
  "rice",
  "umbrella",
  "cart-front",
  "tube",
];

function openLane(options: LaneOptions): Lane {
  const { picture, talk, clock, random, signal, ballAt, drawn, ready, fail } = options;
  const isStill = prefersReducedMotion();
  const glow = createStreetGlow({ moves: !isStill });
  const sound = createStreetSound({ random });
  let renderer = createStreetRenderer(picture, streetPlaceFor(innerWidth, innerHeight));
  let served = 0;
  let servedTarget = 0;
  let cooking = 0;
  let cookingTarget = 0;
  let eyes = 0;
  let look: StreetLook = { x: 0.5, y: 0.5, zoom: 1 };
  let lookTarget: LookName = "lane";
  let last: number | undefined;

  const open = async (chosen: StreetRenderer) => {
    chosen.resize();
    await chosen.load(firstLights);
    if (signal.aborted || chosen !== renderer) return;
    ready();
    await chosen.load(streetLights);
    await chosen.loadServed();
  };
  open(renderer).catch(fail);
  const lines = Object.values(talk);
  /** What does not load ahead of time is asked for again when its line is said. */
  sound
    .load([talk.eaten])
    .then(() => sound.load(lines))
    .catch(() => {});

  const story = createStreetStory(
    {
      say: (line) => sound.say(talk[line]).catch(fail),
      stopVoice: sound.stop,
      sleep: clock.sleep,
      dimTo: glow.dimTo,
      forget: (line) => glow.forget(talk[line]),
      darken: glow.darken,
      cook(isCooking) {
        cookingTarget = isCooking ? 1 : 0;
        glow.hold("flame", isCooking ? 0.95 : 0);
        sound.sizzle(cookingTarget);
      },
      serve(isServed) {
        servedTarget = isServed ? 1 : 0;
      },
      lookAt(what) {
        lookTarget = what;
      },
    },
    talk,
  );
  story.run(signal).catch(fail);

  const frame = (now: number) => {
    if (signal.aborted) return;
    requestAnimationFrame(frame);
    const seconds = Math.min(0.05, (now - (last ?? now)) / 1000);
    last = now;
    const sounding = sound.heard();
    glow.step(seconds, sounding);
    drawn(sounding);
    const { stage } = story.view();
    const isDark = stage === "dark" || stage === "dark-again" || stage === "your-turn";
    const fire = glow.glows.get("flame");
    if (fire !== undefined && cooking > 0.05 && !isStill)
      fire.level *= 0.88 + 0.2 * Math.abs(Math.sin(now / 71) * Math.sin(now / 47));
    const ballGlow = glow.glows.get("ball");
    if (ballGlow !== undefined) {
      ballGlow.pool = 1;
      ballGlow.level = isDark ? 0.1 + (isStill ? 0 : 0.025 * Math.sin(now / 760)) : 0.05;
    }
    served += (servedTarget - served) * share(seconds, 7);
    cooking += (cookingTarget - cooking) * share(seconds, 2.4);
    const isBlink = now % 4300 < 130 || now % 7900 < 110;
    eyes +=
      ((isDark && served < 0.5 && !isBlink ? 1 : 0) - eyes) * share(seconds, isBlink ? 40 : 9);
    look = moved(look, looks[lookTarget](renderer.place.plate), isStill ? 1 : share(seconds, 1.7));
    const place = ballAt();
    const warm = Math.min(1, (glow.glows.get("tube")?.level ?? 0) * 2);
    renderer.draw({
      glows: glow.glows,
      served,
      look: isStill ? look : drifted(look, now / 1000),
      eyes,
      steam: isStill ? [0, 0, 0] : [0.55 * warm + 0.2, cooking, served * 0.8],
      ball:
        place === undefined
          ? { x: -999, y: -999, radius: 1 }
          : {
              x: place.left + place.width / 2,
              y: place.top + place.height / 2,
              radius: place.width / 2,
            },
      seconds: isStill ? 0 : now / 1000,
    });
  };
  requestAnimationFrame(frame);

  addEventListener(
    "resize",
    () => {
      const name = streetPlaceFor(innerWidth, innerHeight);
      if (renderer.name !== name) {
        renderer.end();
        renderer = createStreetRenderer(picture, name);
        open(renderer).catch(fail);
      } else renderer.resize();
    },
    { signal },
  );
  signal.addEventListener("abort", () => {
    sound.end();
    renderer.end();
  });

  return {
    story,
    act(done) {
      sound.unlock();
      story.act(done);
    },
  };
}

type LookName = keyof typeof looks;

const looks = {
  lane: (): StreetLook => ({ x: 0.5, y: 0.5, zoom: 1 }),
  plate: ([x, y]: readonly [number, number]): StreetLook => ({
    x: x - 0.06,
    y: y - 0.06,
    zoom: 1.65,
  }),
};

/** A breath of movement, as if somebody stood there. */
function drifted({ x, y, zoom }: StreetLook, seconds: number): StreetLook {
  return {
    x: x + Math.sin(seconds * 0.21) * 0.004,
    y: y + Math.sin(seconds * 0.17 + 1) * 0.0025,
    zoom: zoom * 1.015,
  };
}

function moved(from: StreetLook, to: StreetLook, by: number): StreetLook {
  const at = (a: number, b: number) => a + (b - a) * by;
  return { x: at(from.x, to.x), y: at(from.y, to.y), zoom: at(from.zoom, to.zoom) };
}

function share(seconds: number, speed: number): number {
  return 1 - Math.exp(-seconds * speed);
}

function sharesOf({ line, at }: Sounding): readonly number[] {
  return line.syllables.map(({ from, to }) =>
    Math.min(1, Math.max(0, (at - from) / Math.max(0.12, to - from))),
  );
}
