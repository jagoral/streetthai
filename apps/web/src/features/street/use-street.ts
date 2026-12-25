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
import { streetPlaceFor, type StreetPlace, type StreetPlaceName } from "./street-places.ts";
import { createStreetRenderer, type StreetLook, type StreetRenderer } from "./street-renderer.ts";
import { createStreetSound } from "./street-sound.ts";
import {
  createStreetStory,
  type StreetAct,
  type StreetGaze,
  type StreetTable,
  type StreetView,
} from "./street-story.ts";
import { streetWords, type StreetLineId, type StreetTalk } from "./street-talk.ts";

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
        wordsEnd: () =>
          picture.parentElement?.querySelector(".street-top")?.getBoundingClientRect().bottom ?? 0,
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
  /** Where the words over the lane end, in CSS px from the top. */
  readonly wordsEnd: () => number;
  readonly drawn: (sounding: Sounding | undefined) => void;
  readonly ready: () => void;
  readonly fail: () => void;
}

const heardNothing: readonly number[] = [];

/** The lights of the first line, which are all that the first tap needs. */
const firstLights: readonly StreetLight[] = ["ball", "spoon", "plate", "table", "tube"];

function openLane(options: LaneOptions): Lane {
  const { picture, talk, clock, random, signal, ballAt, wordsEnd, drawn, ready, fail } = options;
  const isStill = prefersReducedMotion();
  const glow = createStreetGlow({ moves: !isStill });
  const sound = createStreetSound({
    random,
    sleep: clock.sleep,
    now: () => performance.now(),
  });
  let renderer = createStreetRenderer(picture, streetPlaceFor(innerWidth, innerHeight));
  let table: StreetTable = "empty";
  let served = 0;
  let cooking = 0;
  let cookingTarget = 0;
  let shine = 0;
  let tilt = 0;
  let words = 0;
  let wordsTarget = 0;
  let frames = 0;
  let power = 1;
  let isOut = false;
  let turning: Turning | undefined;
  let look: StreetLook = { x: 0.5, y: 0.5, zoom: 1 };
  let lookTarget: StreetGaze = "lane";
  let last: number | undefined;

  const open = async (chosen: StreetRenderer) => {
    chosen.resize();
    await Promise.all([chosen.load(firstLights), chosen.loadPart("close", firstLights)]);
    if (signal.aborted || chosen !== renderer) return;
    ready();
    await Promise.all([chosen.load(streetLights), chosen.loadPart("close", streetLights)]);
    await chosen.loadPart("served", streetLights);
    await chosen.loadPart("stolen", streetLights);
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
      async say(line, next) {
        const end = talk[line].syllables.at(-1);
        turning =
          next === undefined || end === undefined ? undefined : { next, line, at: end.from };
        await sound.say(talk[line]).catch(fail);
        if (next !== undefined && turning?.line === line) lookTarget = next;
      },
      async sayWords(line, first, end) {
        const all = streetWords(talk[line]);
        const [begin, close] = [all[first]?.at(0), all[end]?.at(-1)];
        if (begin !== undefined && close !== undefined)
          await sound.say(talk[line], { from: begin.from, to: close.to }).catch(fail);
      },
      stopVoice: sound.stop,
      sleep: clock.sleep,
      dimTo: glow.dimTo,
      forget: (line) => glow.forget(talk[line]),
      darken: glow.darken,
      cook(fire) {
        cookingTarget = fire;
        glow.hold("flame", fire);
        sound.sizzle(fire);
      },
      setTable(next) {
        table = next;
      },
      blackOut(next) {
        isOut = next;
      },
      lookAt(what) {
        turning = undefined;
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
    if (turning !== undefined && sounding?.line.id === turning.line && sounding.at >= turning.at) {
      lookTarget = turning.next;
      turning = undefined;
    }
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
    served += ((table === "empty" ? 0 : 1) - served) * share(seconds, 7);
    power += ((isOut ? 0 : 1) - power) * share(seconds, isOut ? 26 : 9);
    for (const lamp of glow.glows.values()) lamp.power = power;
    cooking += (cookingTarget - cooking) * share(seconds, 2.4);
    const sinceBlink = (now % 4700) / 1000;
    const isShining = (isDark && table === "empty") || isOut;
    shine += ((isShining ? 1 : 0) - shine) * share(seconds, 9);
    const isCalled = sounding !== undefined && stage !== "choose" && isAboutCat(sounding);
    const lid = isCalled ? 0 : Math.max(0, 1 - Math.abs(sinceBlink - 0.13) / 0.13);
    const calm = isStill ? 0 : 0.03 * Math.sin(now / 1300);
    tilt += ((isCalled && !isStill ? 0.24 : calm) - tilt) * share(seconds, isCalled ? 7 : 1.6);
    look = moved(
      look,
      looks[lookTarget](renderer.place, renderer.name),
      isStill ? 1 : share(seconds, 2.8),
    );
    if (frames++ % 5 === 0) wordsTarget = wordsEnd() / Math.max(1, innerHeight);
    words += (wordsTarget - words) * share(seconds, 5);
    const place = ballAt();
    renderer.draw({
      glows: glow.glows,
      served,
      look: isStill ? look : drifted(look, now / 1000),
      stolen: table === "robbed" ? 1 : 0,
      cat: { shine: shine * (1 - lid), lid: isStill ? 0 : lid, tilt },
      steam: isStill ? [0, 0] : [cooking, served * 0.8],
      fire: cooking,
      ball:
        place === undefined
          ? { x: -999, y: -999, radius: 1 }
          : {
              x: place.left + place.width / 2,
              y: place.top + place.height / 2,
              radius: place.width / 2,
            },
      words,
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

/** Where the look goes, and at which moment of a line. */
interface Turning {
  readonly next: StreetGaze;
  readonly line: StreetLineId;
  readonly at: number;
}

/** A thing from near stands a little under the middle, because the words hang over it. */
const looks: Readonly<
  Record<StreetGaze, (place: StreetPlace, name: StreetPlaceName) => StreetLook>
> = {
  lane: () => ({ x: 0.5, y: 0.5, zoom: 1 }),
  food: ({ wok }, name) =>
    name === "phone"
      ? { x: wok[0] - 0.105, y: wok[1] - 0.075, zoom: 1.9 }
      : { x: wok[0] - 0.05, y: wok[1] - 0.05, zoom: 2 },
  cat: ({ eyes: { floor } }, name) => ({
    x: floor[0][0] + (name === "phone" ? 0.14 : 0.07),
    y: floor[0][1],
    zoom: name === "phone" ? 1.9 : 2,
  }),
  table: ({ plate }, name) => ({
    x: plate[0] + 0.03,
    y: plate[1] + (name === "phone" ? 0.01 : -0.04),
    zoom: name === "phone" ? 2.1 : 2.2,
  }),
  plate: ({ eyes: { stool }, plate }, name) => ({
    x: (stool[0][0] + plate[0]) / 2,
    y: plate[1] + (name === "phone" ? 0.015 : -0.08),
    zoom: name === "phone" ? 2.1 : 2.3,
  }),
};

function isAboutCat({ line, at }: Sounding): boolean {
  return line.syllables.some(({ light, from, to }) => light === "cat" && at >= from && at < to);
}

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

/** How much of each syllable was heard. Beside a word that sounds alone, the others stay whole. */
function sharesOf({ line, at, part }: Sounding): readonly number[] {
  return line.syllables.map(({ from, to }) =>
    part !== undefined && (to <= part.from || from >= part.to)
      ? 1
      : Math.min(1, Math.max(0, (at - from) / Math.max(0.12, to - from))),
  );
}
