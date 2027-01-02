import { useRouteContext } from "@tanstack/react-router";
import { use, useEffect, useMemo, useSyncExternalStore } from "react";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { DailyTalk } from "./daily-talk.ts";
import type { TalkSource } from "./use-talk.ts";

/** What the talks need from the app. It suspends until the stores of the talk are loaded, so never call it on a server. */
export function useTalkSource(): SourceOfApp {
  const { dailyTalk } = useRouteContext({ from: "__root__" });
  return useSourceWith(use(dailyTalk()));
}

/** The same for a page that waited for the stores itself. */
export function useSourceWith(dailyTalk: DailyTalk): SourceOfApp {
  const context = useRouteContext({ from: "__root__" });
  const { content, audio, db, saved, conversationStore } = context;
  const { phrases } = useSyncExternalStore(saved.subscribe, saved.read, saved.read);
  const { country } = conversationStore.read();
  useEffect(() => void saved.load(), [saved]);
  return {
    dailyTalk,
    content,
    audio,
    voice: useLearnerVoice(db),
    saved: useMemo(() => phrases.map(({ id }) => id), [phrases]),
    country: country === "another" ? undefined : country,
    random,
  };
}

export interface SourceOfApp extends TalkSource {
  readonly audio: AudioPlayer;
}

const random = () => Math.random();
