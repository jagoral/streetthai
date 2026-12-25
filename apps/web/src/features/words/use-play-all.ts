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
import type { Clock } from "../../billing/clock.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { distanceInto, GLIDE_MS, glideScroll } from "./glide-scroll.ts";
import {
  noPlayAll,
  passedOver,
  pauseAfter,
  playAllAfter,
  wordAfter,
  type PlayAll,
  type PlayAllEvent,
} from "./play-all.ts";

export interface PlayAllOptions {
  readonly cards: readonly RowCard[];
  readonly voice: Voice;
  readonly clock: Pick<Clock, "sleep">;
  readonly motion?: RideMotion | undefined;
  /** Holds the word rows and the ways on after them. */
  readonly page: RefObject<HTMLElement | null>;
}

export interface PlayAllHere {
  readonly state: PlayAll;
  /** Whether some word has a clip, so that there is something to play. */
  readonly canPlay: boolean;
  /** "1 word did not play.", once it is through. */
  readonly message: string | undefined;
  /** Plays every word from the first one, or stops. */
  readonly toggle: () => void;
  /**
   * Hears a tap on the row at `index`. Returns whether Play all has dealt with it. Otherwise the row plays
   * by itself. The list follows the words again after a finger or a mouse. With a key it stays where the
   * focus is.
   */
  readonly tapRow: (index: number, isPointer: boolean) => boolean;
  /** Hears that the clip of the row that Play all is at came to its end. */
  readonly onHeard: () => void;
  /** Hears that it did not: it could not load, or the browser stopped it, as a call does. */
  readonly onBroken: (reason: "failed" | "stopped") => void;
}

/**
 * Plays the words of a set one after the other, with the Learner's turn after each. The rows play the clips;
 * this says which one is on. It stops when the page is hidden, as when the phone is locked.
 */
export function usePlayAll({
  cards,
  voice,
  clock,
  motion = browserMotion,
  page,
}: PlayAllOptions): PlayAllHere {
  const words = useMemo(
    () =>
      cards.map(({ id, lines }) => {
        const { clip } = lines[voice];
        return {
          id,
          length: clip === undefined ? undefined : (clip.timing?.length ?? usualLength),
        };
      }),
    [cards, voice],
  );
  const [state, send] = useReducer(
    (last: PlayAll, event: PlayAllEvent) => playAllAfter(last, event, words),
    noPlayAll,
  );
  const { at, hasEnded } = state;
  const follows = useRef(false);
  const stopGlide = useRef<() => void>(undefined);

  const glideTo = useCallback(
    (element: Element | null | undefined, band: Band) => {
      stopGlide.current?.();
      if (!follows.current || element === null || element === undefined) return;
      stopGlide.current = glideScroll(distanceInto(element.getBoundingClientRect(), band), motion);
    },
    [motion],
  );

  const letGo = useCallback(() => {
    follows.current = false;
    stopGlide.current?.();
  }, []);

  const now = useRef(state);
  useLayoutEffect(() => {
    now.current = state;
  }, [state]);

  const arrivesAt = at?.step === "arriving" ? at.index : undefined;
  useLayoutEffect(() => {
    if (arrivesAt !== undefined) glideTo(rowsOf(page.current)[arrivesAt], middleOfWindow());
    else if (hasEnded) glideTo(waysOnOf(page.current), wholeWindow());
  }, [arrivesAt, glideTo, hasEnded, page]);

  useEffect(() => {
    if (at === undefined || at.step === "sounding") return;
    const { index, step, slides } = at;
    let isCurrent = true;
    const wait =
      step === "turn" ? pauseAfter(words[index]?.length ?? 0) : slides ? GLIDE_MS : FADE_MS;
    void clock.sleep(wait).then(() => {
      if (!isCurrent) return;
      if (step === "arriving") send({ type: "arrived" });
      else {
        const next = wordAfter(words, index);
        const canSlide = !motion.reduced() && isNeighbour(rowsOf(page.current), index, next);
        send({ type: "next", slides: canSlide });
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [at, clock, motion, page, words]);

  const isOn = at !== undefined;
  const mayMove = isOn || hasEnded;
  useEffect(() => {
    if (!mayMove) return;
    const listening = new AbortController();
    const { signal } = listening;
    window.addEventListener("touchstart", letGo, { passive: true, signal });
    window.addEventListener("wheel", letGo, { passive: true, signal });
    window.addEventListener(
      "keydown",
      ({ key }) => {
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
    const first = wordAfter(words, -1);
    if (first !== undefined) glideTo(rowsOf(page.current)[first], middleOfWindow());
    send({ type: "start" });
  }, [glideTo, isOn, page, words]);

  const tapRow = useCallback((index: number, isPointer: boolean) => {
    const { at: place } = now.current;
    if (place === undefined) {
      send({ type: "forget" });
      return false;
    }
    if (isPointer) follows.current = true;
    const stops = index === place.index && place.step === "sounding";
    send(stops ? { type: "stop" } : { type: "choose", index });
    return true;
  }, []);
  const onHeard = useCallback(() => send({ type: "heard" }), []);
  const onBroken = useCallback(
    (reason: "failed" | "stopped") => send({ type: reason === "failed" ? "failed" : "stop" }),
    [],
  );

  return {
    state,
    canPlay: wordAfter(words, -1) !== undefined,
    message: passedOver(state, words),
    toggle,
    tapRow,
    onHeard,
    onBroken,
  };
}

/** How long the fill takes to fade from one row to another, in ms. */
export const FADE_MS = 140;
/** For a clip that does not say how long it is, in seconds. */
const usualLength = 1;

type Band = Pick<DOMRect, "top" | "bottom">;

function middleOfWindow(): Band {
  return { top: window.innerHeight * 0.12, bottom: window.innerHeight * 0.62 };
}

/** From the top of the window to the button that stays at its bottom. */
function wholeWindow(): Band {
  const footer = document.querySelector('[data-slot="screen-footer"]');
  return { top: 0, bottom: footer?.getBoundingClientRect().top ?? window.innerHeight };
}

/** The keys that scroll the page. */
const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

/** Whether the fill can slide: the next row follows at once and is as high. */
function isNeighbour(
  rows: readonly HTMLElement[],
  index: number,
  next: number | undefined,
): boolean {
  return next === index + 1 && rows[index]?.offsetHeight === rows[next]?.offsetHeight;
}

export function rowsOf(page: HTMLElement | null): readonly HTMLElement[] {
  return page === null ? [] : [...page.querySelectorAll<HTMLElement>('[data-slot="word-row"]')];
}

/** The row that opens the phrase, with the way to an exercise under it. The first one wins the room. */
function waysOnOf(page: HTMLElement | null): HTMLElement | null | undefined {
  return page?.querySelector<HTMLElement>('[data-slot="ways-on"]');
}

export function closingRowOf(page: HTMLElement | null): HTMLElement | null | undefined {
  return page?.querySelector<HTMLElement>('[data-slot="closing-row"]');
}
