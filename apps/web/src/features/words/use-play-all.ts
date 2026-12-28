import type { Voice } from "@streetthai/content";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type RefObject,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import type { Clock } from "../../billing/clock.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";
import type { EnglishFirst } from "./english-first.ts";
import { distanceInto, GLIDE_MS, glideScroll } from "./glide-scroll.ts";
import {
  noPlayAll,
  passedOver,
  pauseAfter,
  playAllAfter,
  timeToSay,
  wordAfter,
  type PlayAll,
  type PlayAllEvent,
} from "./play-all.ts";

export interface PlayAllOptions {
  readonly cards: readonly RowCard[];
  readonly voice: Voice;
  readonly audio: AudioPlayer;
  readonly clock: Pick<Clock, "sleep">;
  readonly englishFirst: EnglishFirst;
  readonly motion?: RideMotion | undefined;
  /** Holds the word rows and the ways on after them. */
  readonly page: RefObject<HTMLElement | null>;
  /** The element that scrolls the rows, when it is not the page. */
  readonly scroller?: RefObject<HTMLElement | null>;
  /** Whether the words have pictures that are here. Each word then has the whole screen. */
  readonly hasPictures?: boolean;
}

export interface PlayAllHere {
  readonly state: PlayAll;
  /** Whether some word has a clip, so that there is something to play. */
  readonly canPlay: boolean;
  /** "1 word did not play.", once it is through. */
  readonly message: string | undefined;
  /** The English word that a screen reader says now, or nothing. It belongs in a polite live line. */
  readonly said: string | undefined;
  /** Plays every word from the first one, or stops. */
  readonly toggle: () => void;
  /**
   * Hears a tap on the row at `index`. Returns whether Play all has dealt with it. Otherwise the row plays
   * by itself. With `follows` the list goes along with the words again, as after a finger or a mouse. After
   * a key on the row itself it stays where the focus is.
   */
  readonly tapRow: (index: number, follows: boolean) => boolean;
  /** Goes on from the row at `index`, which a key of the page chose, while Play all is on. */
  readonly goTo: (index: number) => void;
  /** Marks the row at `index` in silence while Play all is on, as a held key does. */
  readonly aimAt: (index: number) => void;
  /** Plays the word that has the screen once more. It does nothing while the word sounds. */
  readonly again: () => void;
  /** Scrolls the row at `index` into sight at once. */
  readonly showRow: (index: number) => void;
  /** Hears that the clip of the row that Play all is at came to its end. */
  readonly onHeard: () => void;
  /** Hears that it did not: it could not load, or the browser stopped it, as a call does. */
  readonly onBroken: (reason: "failed" | "stopped") => void;
}

/**
 * Plays the words of a set one after the other, with the Learner's turn after each. The rows play the clips;
 * this says which one is on. It stops when the page is hidden, as when the phone is locked, and when a word
 * beside the page plays, as one that was found.
 */
export function usePlayAll({
  cards,
  voice,
  audio,
  clock,
  englishFirst,
  motion = browserMotion,
  page,
  scroller,
  hasPictures = false,
}: PlayAllOptions): PlayAllHere {
  const words = useMemo(
    () =>
      cards.map(({ id, meaning, lines }) => {
        const { clip } = lines[voice];
        return {
          id,
          meaning,
          url: clip?.url,
          length: clip === undefined ? undefined : (clip.timing?.length ?? usualLength),
          silence: clip?.timing?.starts[0] ?? 0,
        };
      }),
    [cards, voice],
  );
  const [state, send] = useReducer(
    (last: PlayAll, event: PlayAllEvent) => playAllAfter(last, event, words),
    noPlayAll,
  );
  const { at, hasEnded, isOnStage } = state;
  const step = at?.step;
  const first = wordAfter(words, -1);
  const { prepare: prepareFirst, stop: stopFirst } = useClipPlayback({
    audio,
    url: first === undefined ? undefined : words[first]?.url,
  });
  const isNamed = useDeviceSwitch(englishFirst);
  const follows = useRef(false);
  const stopGlide = useRef<() => void>(undefined);

  const glideTo = useCallback(
    (element: Element | null | undefined, bandIn: (stage: Element | null) => Band) => {
      stopGlide.current?.();
      if (!follows.current || element === null || element === undefined) return;
      const stage = scroller?.current ?? null;
      const list = stage ?? document.scrollingElement;
      if (list === null) return;
      const distance = distanceInto(element.getBoundingClientRect(), bandIn(stage));
      stopGlide.current = glideScroll(list, distance, motion);
    },
    [motion, scroller],
  );

  const now = useRef(state);
  useLayoutEffect(() => {
    now.current = state;
  }, [state]);
  const letGo = useCallback(() => {
    if (now.current.isOnStage && now.current.at !== undefined) return;
    follows.current = false;
    stopGlide.current?.();
  }, []);

  const arrivesAt = at?.step === "arriving" ? at.index : undefined;
  useLayoutEffect(() => {
    if (arrivesAt !== undefined) glideTo(rowsOf(page.current)[arrivesAt], middleBand);
    else if (hasEnded) glideTo(waysOnOf(page.current), wholeBand);
  }, [arrivesAt, glideTo, hasEnded, page]);

  useEffect(() => {
    if (at === undefined || at.step === "sounding" || at.step === "aiming") return;
    const { index, slides } = at;
    let isCurrent = true;
    const { length = 0, meaning = "", silence = 0 } = words[index] ?? {};
    const saying = englishFirst.isOn() ? timeToSay(meaning) : 0;
    const wait = {
      opening: timeToSay("Stop"),
      arriving: isOnStage
        ? Math.max(FADE_MS, SEEN_MS - silence * 1000)
        : Math.max(slides ? GLIDE_MS : FADE_MS, saying),
      turn: pauseAfter(length),
    }[at.step];
    void clock.sleep(wait).then(() => {
      if (!isCurrent) return;
      if (at.step !== "turn") send({ type: "arrived" });
      else {
        const next = wordAfter(words, index);
        const canSlide =
          !isOnStage && !motion.reduced() && isNeighbour(rowsOf(page.current), index, next);
        send({ type: "next", slides: canSlide });
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [at, clock, englishFirst, isOnStage, motion, page, words]);

  const isBeforeTurn = step === "opening" || step === "arriving" || step === "sounding";
  useEffect(() => {
    if (!isBeforeTurn) stopFirst();
  }, [isBeforeTurn, stopFirst]);

  const isOn = at !== undefined;
  const mayMove = isOn || hasEnded;
  useEffect(() => {
    if (!mayMove) return;
    const listening = new AbortController();
    const { signal } = listening;
    window.addEventListener("pointerdown", letGo, { signal });
    window.addEventListener("touchstart", letGo, { passive: true, signal });
    window.addEventListener("wheel", letGo, { passive: true, signal });
    window.addEventListener(
      "keydown",
      ({ key, defaultPrevented }) => {
        if (defaultPrevented) return;
        if (now.current.at === undefined || scrollKeys.has(key)) letGo();
      },
      { signal },
    );
    return () => listening.abort();
  }, [letGo, mayMove]);
  useEffect(() => {
    if (!isOn) return;
    const listening = new AbortController();
    const { signal } = listening;
    page.current?.addEventListener(
      "focusin",
      () => {
        if (now.current.at !== undefined) letGo();
      },
      { signal },
    );
    document.addEventListener(
      "click",
      ({ target }) => {
        const row = target instanceof Element ? target.closest(".word-row-play") : null;
        if (row !== null && page.current?.contains(row) === false) send({ type: "stop" });
      },
      { signal },
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) send({ type: "stop" });
      },
      { signal },
    );
    return () => listening.abort();
  }, [isOn, letGo, page]);
  useEffect(() => () => stopGlide.current?.(), []);

  const toggle = useCallback(() => {
    if (isOn) {
      stopGlide.current?.();
      send({ type: "stop" });
      return;
    }
    follows.current = true;
    if (first !== undefined) glideTo(rowsOf(page.current)[first], middleBand);
    const isNamedNow = englishFirst.isOn();
    const hasStage = hasPictures && !isNamedNow;
    if (isNamedNow || hasStage) prepareFirst();
    send({ type: "start", isNamed: isNamedNow, isOnStage: hasStage });
  }, [englishFirst, first, glideTo, hasPictures, isOn, page, prepareFirst]);

  const tapRow = useCallback((index: number, goesAlong: boolean) => {
    const { at: place } = now.current;
    if (place === undefined) {
      send({ type: "forget" });
      return false;
    }
    if (goesAlong) follows.current = true;
    const stops = index === place.index && place.step === "sounding";
    send(stops ? { type: "stop" } : { type: "choose", index, isNamed: false });
    return true;
  }, []);
  const goTo = useCallback(
    (index: number) => {
      follows.current = true;
      stopFirst();
      send({ type: "choose", index, isNamed: englishFirst.isOn() });
    },
    [englishFirst, stopFirst],
  );
  const aimAt = useCallback((index: number) => send({ type: "aim", index }), []);
  const again = useCallback(() => {
    const { at: place } = now.current;
    if (place === undefined || place.step === "sounding") return;
    stopFirst();
    send({ type: "choose", index: place.index, isNamed: false });
  }, [stopFirst]);
  const showRow = useCallback(
    (index: number) => {
      const row = rowsOf(page.current)[index];
      const stage = scroller?.current ?? null;
      if (row === undefined) return;
      stopGlide.current?.();
      (stage ?? window).scrollBy({
        top: distanceInto(row.getBoundingClientRect(), wholeBand(stage)),
        behavior: "instant",
      });
    },
    [page, scroller],
  );
  const onHeard = useCallback(() => send({ type: "heard" }), []);
  const onBroken = useCallback(
    (reason: "failed" | "stopped") => send({ type: reason === "failed" ? "failed" : "stop" }),
    [],
  );

  return {
    state,
    canPlay: first !== undefined,
    message: passedOver(state, words),
    said: isNamed && arrivesAt !== undefined ? words[arrivesAt]?.meaning : undefined,
    toggle,
    tapRow,
    goTo,
    aimAt,
    again,
    showRow,
    onHeard,
    onBroken,
  };
}

/** How long the fill takes to fade from one row to another, in ms. */
export const FADE_MS = 140;
/** The time from the picture of a word on the whole screen to its voice, in ms. The silence of its clip counts. */
const SEEN_MS = 480;
/** For a clip that does not say how long it is, in seconds. */
const usualLength = 1;

type Band = Pick<DOMRect, "top" | "bottom">;

/** Where the row that plays stands: the middle of a phone, or all of a stage between its title and its foot. */
function middleBand(stage: Element | null): Band {
  if (stage !== null) return wholeBand(stage);
  return { top: window.innerHeight * 0.12, bottom: window.innerHeight * 0.62 };
}

/** From what stays at the top, if anything does, to the fade over the button that stays at the bottom. */
function wholeBand(stage: Element | null): Band {
  const head = stage?.querySelector('[data-slot="stage-head"]');
  const foot = document.querySelector('[data-slot="screen-footer"]');
  const bottom = foot?.getBoundingClientRect().top ?? window.innerHeight;
  return {
    top: head?.getBoundingClientRect().bottom ?? 0,
    bottom: stage === null ? bottom : bottom - stageFade,
  };
}

/** How high the fade over the foot of a stage is, in px. */
const stageFade = 64;

/** The keys that scroll the page. */
const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

/** Whether the fill can slide: the next row stands right under this one and is as high. */
function isNeighbour(
  rows: readonly HTMLElement[],
  index: number,
  next: number | undefined,
): boolean {
  const [row, below] = [rows[index], next === undefined ? undefined : rows[next]];
  return (
    row !== undefined &&
    below !== undefined &&
    next === index + 1 &&
    below.offsetTop > row.offsetTop &&
    row.offsetHeight === below.offsetHeight
  );
}

export function rowsOf(page: HTMLElement | null): readonly HTMLElement[] {
  return page === null ? [] : [...page.querySelectorAll<HTMLElement>('[data-slot="word-row"]')];
}

/** The ways on after the words. On a phone the row that opens the phrase stands first and wins the room. */
function waysOnOf(page: HTMLElement | null): HTMLElement | null | undefined {
  return page?.querySelector<HTMLElement>('[data-slot="ways-on"]');
}

export function closingRowOf(page: HTMLElement | null): HTMLElement | null | undefined {
  return page?.querySelector<HTMLElement>('[data-slot="closing-row"]');
}
