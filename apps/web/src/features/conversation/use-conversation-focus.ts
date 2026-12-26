import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { conversationButtons, isAsking, type ConversationRun } from "./conversation-run.ts";

export interface FocusOptions {
  root: RefObject<HTMLElement | null>;
  main: RefObject<HTMLButtonElement | null>;
  next: RefObject<HTMLButtonElement | null>;
  run: ConversationRun;
  isSettled: boolean;
}

export interface FocusPlaces {
  readonly heading: RefObject<HTMLHeadingElement | null>;
  /** The text of the line for a screen reader. */
  readonly words: RefObject<HTMLParagraphElement | null>;
}

/**
 * Gives the focus to the control that comes next. On a new line that is Next when Bee speaks or nothing has to
 * be heard, and Play when it is the Learner's turn. Play keeps it when it was pressed, so that the same key
 * says the line again. Under a question of Bee it waits on the small Play button while Bee speaks, so that
 * nothing is read over the clip, and goes to the title after that.
 */
export function useConversationFocus({
  root,
  main,
  next,
  run,
  isSettled,
}: FocusOptions): FocusPlaces {
  const heading = useRef<HTMLHeadingElement>(null);
  const words = useRef<HTMLParagraphElement>(null);
  const last = useRef(run);
  const goesOn = run.saying?.what === "line" || conversationButtons(run).isReady;
  const comesNext = goesOn ? next : main;
  const first = useRef(comesNext);

  useEffect(() => {
    if (isSettled) (first.current.current ?? heading.current)?.focus({ preventScroll: true });
  }, [isSettled]);

  useLayoutEffect(() => {
    const before = last.current;
    last.current = run;
    if (before === run) return;
    const { activeElement, body } = document;
    const isLost = activeElement === null || activeElement === body || before.place !== run.place;
    const isAsked = run.turn !== before.turn && run.saying?.what === "line";
    const isPassed = run.change !== before.change && run.change.isPassed === true;
    const small = root.current?.querySelector<HTMLElement>('[data-slot="small-play"]') ?? null;
    const focus = (element: HTMLElement | null | undefined) =>
      element?.focus({ preventScroll: true });
    if (!("key" in run.place)) {
      if ("key" in before.place || run.place.part !== before.place.part) focus(heading.current);
    } else if (run.showsWords && !before.showsWords) focus(words.current);
    else if (before.isWriting && !run.isWriting && before.place === run.place) {
      const write = root.current?.querySelector<HTMLElement>('[data-slot="write-name"]');
      focus(write ?? comesNext.current);
    } else if (run.showsMoreCountries !== before.showsMoreCountries && before.place === run.place) {
      const slot = run.showsMoreCountries ? "answers-title" : "another-country";
      focus(root.current?.querySelector<HTMLElement>(`[data-slot="${slot}"]`));
    } else if (isAsking(run)) {
      if (isLost) focus(run.saying === undefined ? heading.current : small);
      else if (activeElement === small && before.saying !== undefined && run.saying === undefined)
        focus(heading.current);
    } else if (run.isWriting) return;
    else if (isLost || isPassed) focus(comesNext.current);
    else if (isAsked) focus(main.current);
  }, [comesNext, main, root, run]);

  return { heading, words };
}
