import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { createGlide, type Departure } from "../landing/glide.ts";
import type { LandingMotion } from "../landing/landing-motion.ts";
import { flightTimes, passes } from "./ball-flight.ts";
import {
  createConversationBall,
  type BallGoal,
  type ConversationBall,
  type Thrown,
} from "./conversation-ball.ts";
import { zoomOf } from "./use-page-room.ts";
import type { Place } from "../about-you/conversation-places.ts";
import type { Change } from "./conversation-run.ts";

export interface ConversationMotionOptions {
  root: RefObject<HTMLElement | null>;
  /** Holds the copies of what fades out. */
  layer: RefObject<HTMLElement | null>;
  ball: RefObject<HTMLElement | null>;
  goal: BallGoal | undefined;
  clipTime: ClipPlayback["clipTime"];
  place: Place;
  change: Change;
  motion: RideMotion;
  wordMotion: LandingMotion;
  onLanded: () => void;
}

/** Call it while the page still shows the old state, just before it changes. */
export type NoteBefore = () => void;

/**
 * Moves the page from one line to the next. The ball flies by its own clock. Words that stay glide
 * (`data-glide`), what goes fades as a copy (`data-leaves`), and what is new appears once the ball has
 * passed it (`data-enters`, unless its `data-glide` stood there before, and every word that did not stand there before).
 */
export function useConversationMotion({
  root,
  layer,
  ball,
  goal,
  clipTime,
  place,
  change,
  motion,
  wordMotion,
  onLanded,
}: ConversationMotionOptions): NoteBefore {
  const [glide] = useState(() => createGlide(wordMotion));
  const mover = useRef<ConversationBall | undefined>(undefined);
  const departure = useRef<Departure | undefined>(undefined);
  const hidden = useRef<ReadonlySet<string>>(new Set());
  const scrolled = useRef(0);
  const landed = useRef(onLanded);

  useLayoutEffect(() => {
    landed.current = onLanded;
  });

  useLayoutEffect(() => {
    const created = createConversationBall({
      stage: { root: () => root.current, ball: () => ball.current },
      motion,
      onLanded: () => landed.current(),
    });
    mover.current = created;
    return () => created.end();
  }, [ball, motion, root]);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (scrolled.current > 0 && root.current !== null)
      mover.current?.rise(scrolled.current / zoomOf(root.current));
    scrolled.current = 0;
  }, [place, root]);

  useLayoutEffect(() => {
    mover.current?.show(goal, clipTime);
  }, [clipTime, goal, motion]);

  useLayoutEffect(() => {
    const seen = departure.current;
    departure.current = undefined;
    const [page, holder] = [
      root.current?.querySelector<HTMLElement>("main") ?? null,
      layer.current,
    ];
    if (seen === undefined || page === null || holder === null) return;
    if (wordMotion.reduced()) {
      wordMotion.animate(page, appear, { duration: 120 });
      return;
    }
    const isSamePlace = change.way === "stay";
    const waits = wakeOf(page, {
      thrown: isSamePlace ? undefined : mover.current?.thrown(),
      latest: change.way === "back" ? flightTimes.throw : 290,
    });
    const fresh = [...page.querySelectorAll<HTMLElement>("[data-glide]:not([data-enters])")].filter(
      ({ dataset }) => !seen.places.has(dataset["glide"] ?? ""),
    );
    glide.arrive(page, seen, {
      layer: holder,
      duration: glideTime,
      fade: isSamePlace ? 200 : 140,
      rise: isSamePlace ? 0 : 8,
    });
    for (const [index, part] of fresh.entries()) {
      if (isSamePlace) {
        wordMotion.animate(part, appear, { duration: 200, easing: "ease" });
        continue;
      }
      wordMotion.animate(part, rises(18), {
        duration: 300,
        delay: Math.max(waits(part), 160 + 13 * index),
        easing: settle,
        fill: "backwards",
      });
    }
    for (const part of page.querySelectorAll<HTMLElement>("[data-enters]")) {
      const { enters = "", glide: name = "" } = part.dataset;
      if (seen.places.has(name)) continue;
      wordMotion.animate(part, appear, {
        duration: 180,
        delay: isSamePlace ? 0 : enters === "last" ? 330 : Math.max(200, waits(part)),
        easing: "ease",
        fill: "backwards",
      });
    }
    const shown = [...page.querySelectorAll<HTMLElement>('[data-hidden="false"]')].filter((word) =>
      hidden.current.has(nameOfHidden(word)),
    );
    for (const [index, word] of (isSamePlace ? shown : []).entries()) {
      for (const part of word.querySelectorAll<HTMLElement>("[data-over]")) {
        wordMotion.animate(part, rises(8), {
          duration: 180,
          delay: 30 * index,
          easing: settle,
          fill: "backwards",
        });
      }
    }
    for (const word of page.querySelectorAll<HTMLElement>("[data-small] [data-tone]")) {
      const name = word.closest<HTMLElement>("[data-glide]")?.dataset["glide"] ?? "";
      if (!seen.places.has(name) || change.way !== "next") continue;
      const from = `var(--tone-${word.dataset["tone"]})`;
      wordMotion.animate(word, [{ color: from }, { color: "var(--muted-foreground)" }], {
        duration: glideTime,
        easing: "ease",
      });
    }
  }, [change, glide, layer, root, wordMotion]);

  return () => {
    if (root.current === null) return;
    departure.current ??= glide.leave(root.current);
    scrolled.current = window.scrollY;
    const words = root.current.querySelectorAll<HTMLElement>('main [data-hidden="true"]');
    hidden.current = new Set([...words].map(nameOfHidden));
  };
}

const glideTime = 440;
const settle = "cubic-bezier(0.23, 1, 0.32, 1)";
const appear: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];

function rises(by: number): Keyframe[] {
  return [
    { opacity: 0, translate: `0 ${by}px` },
    { opacity: 1, translate: "0 0" },
  ];
}

function nameOfHidden(word: HTMLElement): string {
  return word.querySelector<HTMLElement>("[data-glide]")?.dataset["glide"] ?? "";
}

interface WakeOptions {
  readonly thrown: Thrown | undefined;
  /** The longest wait. */
  readonly latest: number;
}

/** When the ball has passed a part of the page, in ms, so that nothing new stands in its way. */
function wakeOf(page: HTMLElement, { thrown, latest }: WakeOptions): (part: HTMLElement) => number {
  const { left } = page.getBoundingClientRect();
  return (part) => {
    if (thrown === undefined) return 160;
    const share = passes(thrown, part.getBoundingClientRect().left - left);
    return Math.min(latest, Math.max(160, flightTimes.throw * share - 20));
  };
}
