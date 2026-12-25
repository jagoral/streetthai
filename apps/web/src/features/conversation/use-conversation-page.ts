import { useNavigate, useRouteContext, useRouter } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { useOpenStep } from "../steps/use-open-step.ts";
import { addressOf, openPlace } from "./conversation-address.ts";
import { places, type Place } from "./conversation-run.ts";
import type { Choices } from "./conversation-steps.ts";

export interface ConversationPage {
  /** Changes when the conversation has to start again at `opensAt`. */
  readonly key: string;
  /** The place that the address asks for, and `undefined` in the page from the server. */
  readonly opensAt: Place | undefined;
  /** Whether the neighbour says the first line at once, because Start has just been pressed. */
  readonly isGreeted: boolean;
  /** Whether Back on the page with the lines leaves, because a row opened that page. */
  readonly leavesFromLines: boolean;
  /** What the device knows about the Learner. */
  readonly choices: Choices;
  /** Keeps the open place in the address, without a new entry in the history. */
  readonly keepPlace: (place: Place) => void;
  readonly keepChoices: (choices: Choices) => void;
  /** Goes back to where the conversation was opened. It works once. */
  readonly leave: () => void;
  /** Goes to Home. After that the landing page and the conversation do not come by themselves again. */
  readonly finish: () => void;
  /** As `finish`, and Home says once where the conversation is. */
  readonly skip: () => void;
}

/** What the phone and the desktop page of the First Conversation share: the address, and the ways out. */
export function useConversationPage(): ConversationPage {
  const { conversationStore, db, focusReturn } = useRouteContext({ from: "__root__" });
  const { history } = useRouter();
  const navigate = useNavigate();
  const { opensAt, key, keep } = useOpenStep({ path: "/hello", steps: places.length });
  const [kept, setKept] = useState(() => ({ key, choices: conversationStore.read() }));
  const current = kept.key === key ? kept : { key, choices: conversationStore.read() };
  if (current !== kept) setKept(current);
  const { choices } = current;
  const asked = opensAt && places[opensAt.step];
  const isLeaving = useRef(false);
  const [wayIn] = useState(() => conversationStore.takeWayIn());

  const keepPlace = useCallback(
    (place: Place) => {
      const hash = addressOf(place);
      if (!keep(hash)) return;
      void navigate({
        to: "/hello",
        hash,
        replace: true,
        resetScroll: false,
        hashScrollIntoView: false,
      });
    },
    [keep, navigate],
  );

  const keepChoices = useCallback(
    (next: Choices) => conversationStore.keep(next),
    [conversationStore],
  );

  function once(go: () => void): void {
    if (isLeaving.current) return;
    isLeaving.current = true;
    go();
  }

  const openHome = () => void navigate({ to: "/", replace: true });

  /** Without a polite word the landing page still comes, because it asks for one. */
  function goHome(isSkipped: boolean): void {
    once(() => {
      const { hasStarted, voice } = db.learner.read();
      const isNew = !hasStarted && voice !== undefined;
      conversationStore.noteLeft(isNew && isSkipped ? "skipped" : "finished");
      focusReturn.forget();
      if (isNew) db.learner.start();
      if (wayIn === "start") history.back();
      else openHome();
    });
  }

  return {
    key,
    opensAt: asked && openPlace(asked, choices),
    isGreeted: wayIn === "start",
    leavesFromLines: wayIn === "row",
    choices,
    keepPlace,
    keepChoices,
    leave: () => (history.canGoBack() ? once(() => history.back()) : once(openHome)),
    finish: () => goHome(false),
    skip: () => goHome(true),
  };
}
