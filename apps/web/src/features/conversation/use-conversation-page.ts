import { useNavigate, useRouteContext, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLearner } from "../learner/use-learner-voice.ts";
import { useOpenStep } from "../steps/use-open-step.ts";
import { addressOf, openPlace } from "./conversation-address.ts";
import { places, type Choices, type Place } from "../about-you/conversation-places.ts";
import { saidIds } from "../about-you/said-lines.ts";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** How many lines of the First Conversation lie under this one in the history of the browser. */
    linesBefore?: number;
  }
}

export interface ConversationPage {
  /** Changes once the browser knows the address. */
  readonly key: string;
  /** Changes when the browser itself has gone to `opensAt`. */
  readonly visit: string;
  /** The place that the address asks for, and `undefined` in the page from the server. */
  readonly opensAt: Place | undefined;
  /** Whether the neighbour says the first line at once, because Start has just been pressed. */
  readonly isGreeted: boolean;
  /** Whether Back on the page with the lines leaves, because a row opened that page. */
  readonly leavesFromLines: boolean;
  /** Whether somebody new goes through the lines before anything else in the app. */
  readonly isIntroduction: boolean;
  /** What the device knows about the Learner. */
  readonly choices: Choices;
  /** Keeps the open place in the address. The next line gets its own entry in the history, for Back. */
  readonly keepPlace: (place: Place, isNext: boolean) => void;
  /** Goes to the line before in the history, and returns whether there is one. */
  readonly stepBack: () => boolean;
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
  const { conversationStore, db, focusReturn, metDays } = useRouteContext({ from: "__root__" });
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

  /** Somebody new with a polite word. Without one the landing page still comes, because it asks for it. */
  const isNew = useCallback(() => {
    const { hasStarted, voice } = db.learner.read();
    return !hasStarted && voice !== undefined;
  }, [db]);

  const { hasStarted, voice, isKnown } = useLearner(db);
  const lacksWord = isKnown && !hasStarted && voice === undefined;
  useEffect(() => {
    if (lacksWord) void navigate({ to: "/", replace: true });
  }, [lacksWord, navigate]);

  const keepPlace = useCallback(
    (place: Place, isNext: boolean) => {
      conversationStore.keepPlace(place);
      if (place.part === "done" && isNext)
        for (const id of saidIds(conversationStore.read())) metDays.meet(id);
      if (place.part === "done" && isNew()) db.learner.start();
      const hash = addressOf(place);
      if (!keep(hash)) return;
      const { linesBefore = 0 } = history.location.state;
      void navigate({
        to: "/hello",
        hash,
        replace: !isNext,
        state: { linesBefore: isNext ? linesBefore + 1 : linesBefore },
        resetScroll: false,
        hashScrollIntoView: false,
      });
    },
    [conversationStore, db, history, isNew, keep, metDays, navigate],
  );

  const keepChoices = useCallback(
    (next: Choices) => conversationStore.keep(next),
    [conversationStore],
  );

  const isReturning = useRef(false);
  useEffect(() => {
    isReturning.current = false;
  }, [key]);

  function stepBack(): boolean {
    if (!history.location.state.linesBefore) return false;
    if (!isReturning.current) history.back();
    isReturning.current = true;
    return true;
  }

  function once(go: () => void): void {
    if (isLeaving.current) return;
    isLeaving.current = true;
    go();
  }

  const open = () => void navigate({ to: "/", replace: true });

  /** Home takes the place of every line in the history. */
  function openHome(): void {
    const { linesBefore = 0 } = history.location.state;
    if (linesBefore === 0) {
      open();
      return;
    }
    const forget = history.subscribe(() => {
      forget();
      open();
    });
    history.go(-linesBefore);
  }

  function goHome(isSkipped: boolean): void {
    once(() => {
      const isFirstTime = isNew();
      conversationStore.noteLeft(isFirstTime && isSkipped ? "skipped" : "finished");
      conversationStore.forgetPlace();
      focusReturn.forget();
      if (isFirstTime) db.learner.start();
      if (wayIn === "start" || wayIn === "choice" || wayIn === "resume")
        history.go((wayIn === "choice" ? -2 : -1) - (history.location.state.linesBefore ?? 0));
      else openHome();
    });
  }

  const visit = useRef(key);
  const isIntroduction = useRef(false);
  if (!isLeaving.current) {
    visit.current = key;
    isIntroduction.current = isKnown && !hasStarted;
  }

  return {
    key: opensAt === undefined ? "page" : "conversation",
    visit: visit.current,
    opensAt: asked && openPlace(asked, choices),
    isGreeted: wayIn === "start" || wayIn === "choice",
    leavesFromLines: wayIn === "row",
    isIntroduction: isIntroduction.current,
    choices,
    keepPlace,
    stepBack,
    keepChoices,
    leave: () => (history.canGoBack() ? once(() => history.back()) : once(openHome)),
    finish: () => goHome(false),
    skip: () => goHome(true),
  };
}
