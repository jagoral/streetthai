import { getRouteApi } from "@tanstack/react-router";
import { useAccess } from "../../billing/access-store.ts";
import { useTopicAccess } from "../../billing/last-access.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import type { FoundWordsSource } from "./found-words.tsx";

/** What "Find a word" needs, from the context of the app. */
export function useFoundWordsSource(): FoundWordsSource {
  const { access, audio, clock, content, db, focusReturn, lastAccess, stage } =
    root.useRouteContext();
  return {
    content,
    memory: stage,
    focusReturn,
    clock,
    audio,
    voice: useLearnerVoice(db),
    access: useTopicAccess(useAccess(access), lastAccess),
  };
}

const root = getRouteApi("__root__");
