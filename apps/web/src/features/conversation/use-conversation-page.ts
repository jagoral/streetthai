import { useNavigate, useRouteContext, useRouter } from "@tanstack/react-router";
import { useCallback, useRef } from "react";
import { useOpenStep } from "../steps/use-open-step.ts";
import { isSamePlace, places, type Place } from "./conversation-run.ts";
import type { Choices } from "./conversation-steps.ts";

export interface ConversationPage {
  /** Changes when the conversation has to start again at `opensAt`. */
  readonly key: string;
  /** The place that the address asks for, and `undefined` in the page from the server. */
  readonly opensAt: Place | undefined;
  /** What the device knows about the Learner. */
  readonly choices: Choices;
  /** Keeps the open place in the address, without a new entry in the history. */
  readonly keepPlace: (place: Place) => void;
  readonly keepChoices: (choices: Choices) => void;
  /** Goes back to where the conversation was opened. It works once. */
  readonly leave: () => void;
  readonly goHome: () => void;
}

/** What the phone and the desktop page of the First Conversation share: the address, and the ways out. */
export function useConversationPage(): ConversationPage {
  const { conversationStore } = useRouteContext({ from: "__root__" });
  const { history } = useRouter();
  const navigate = useNavigate();
  const { opensAt, key, keep } = useOpenStep({ path: "/hello", steps: places.length });
  const isLeaving = useRef(false);

  const keepPlace = useCallback(
    (place: Place) => {
      const step = places.findIndex((one) => isSamePlace(one, place));
      const hash = step <= 0 ? "" : `${step + 1}`;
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
    (choices: Choices) => conversationStore.keep(choices),
    [conversationStore],
  );

  function once(go: () => void): void {
    if (isLeaving.current) return;
    isLeaving.current = true;
    go();
  }

  const goHome = () => once(() => void navigate({ to: "/", replace: true }));

  return {
    key,
    opensAt: opensAt && places[opensAt.step],
    choices: conversationStore.read(),
    keepPlace,
    keepChoices,
    leave: () => (history.canGoBack() ? once(() => history.back()) : goHome()),
    goHome,
  };
}
