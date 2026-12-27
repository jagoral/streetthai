import { useRouteContext } from "@tanstack/react-router";
import { useEffect } from "react";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { emergencyPhrases, helpTopic } from "./emergency.ts";

/** How long the clips wait, so that what the open page says loads before them. */
export const EMERGENCY_CLIPS_WAIT_MS = 1500;

/**
 * Loads the clips of the free phrases that call for help, one after another, so that they sound without a
 * signal. They load in every visit: the browser still has the files from the one before, and in memory they
 * are there for sure. A change of `page` asks again for those that failed. They load also when the browser
 * asks to save data, because the four of them are as small as one picture.
 */
export function useEmergencyClips(page: string | undefined): void {
  const { audio, clock, content, db } = useRouteContext({ from: "__root__" });
  const voice = useLearnerVoice(db);
  useEffect(() => {
    let isGone = false;
    const loadAll = async () => {
      await clock.sleep(EMERGENCY_CLIPS_WAIT_MS);
      for (const { id } of emergencyPhrases({ id: helpTopic }, content.phrases)) {
        if (isGone) return;
        const url = (await content.getPhrase(id))?.lines[voice].clip?.url;
        if (url !== undefined && !isGone) await audio.load(url);
      }
    };
    loadAll().catch(() => {});
    return () => {
      isGone = true;
    };
  }, [audio, clock, content, page, voice]);
}
