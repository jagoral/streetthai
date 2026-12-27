import type { Voice } from "@streetthai/content";
import { useCallback, useSyncExternalStore } from "react";
import { unknownLearner, type LearnerVoice } from "../../db/learner-voice-store.ts";
import type { DbConnection } from "../../db/use-street-thai-db.ts";

/** The voice of every screen until the Learner has chosen a polite word. */
export const DEFAULT_LEARNER_VOICE: Voice = "male";

/** The voice of the Learner's polite word. The server and the first render in the browser say male. */
export function useLearnerVoice(connection: DbConnection | undefined): Voice {
  return useLearnerVoiceChoice(connection).voice;
}

/** The learner's voice, and how a switch on any screen changes it for the whole app. */
export interface LearnerVoiceChoice {
  readonly voice: Voice;
  readonly choose: (voice: Voice) => void;
}

/**
 * `useLearnerVoice` with a way to change it. A choice shows at once and is saved as the polite word;
 * when the device cannot save it, it lasts until the app closes.
 */
export function useLearnerVoiceChoice(connection: DbConnection | undefined): LearnerVoiceChoice {
  const { voice = DEFAULT_LEARNER_VOICE } = useLearner(connection);
  const choose = useCallback((next: Voice) => connection?.learner.choose(next), [connection]);
  return { voice, choose };
}

/** Everything this device knows about the Learner's polite word. */
export function useLearner(connection: DbConnection | undefined): LearnerVoice {
  const { subscribe, read } = connection?.learner ?? nobody;
  return useSyncExternalStore(subscribe, read, () => unknownLearner);
}

/** Whether the device knows that no polite word was ever chosen. Only then may a screen ask for it. */
export function useLacksPoliteWord(connection: DbConnection | undefined): boolean {
  const { voice, isKnown } = useLearner(connection);
  return isKnown && voice === undefined;
}

const nobody = {
  subscribe: () => () => {},
  read: () => unknownLearner,
};
