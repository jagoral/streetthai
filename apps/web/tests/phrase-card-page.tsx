import type { Voice } from "@streetthai/content";
import { useState } from "react";
import {
  PhraseCardScreen,
  type PhraseCardScreenProps,
} from "../src/features/phrases/phrase-card-screen.tsx";
import { PhraseVoicesProvider, usePhraseVoices } from "../src/features/phrases/phrase-voices.tsx";
import { createStageMemory } from "../src/stage/stage-memory.ts";

export type PhraseCardPageProps = Omit<PhraseCardScreenProps, "voices"> &
  Partial<LearnerVoiceProps>;

export interface LearnerVoiceProps {
  learnerVoice: Voice;
  onLearnerVoiceChange: (voice: Voice) => void;
}

/** A Phrase Card on its own, with the voices that its route gives it. */
export function PhraseCardPage({
  learnerVoice = "male",
  onLearnerVoiceChange,
  ...card
}: PhraseCardPageProps) {
  const [voice, setVoice] = useState(learnerVoice);
  const [memory] = useState(createStageMemory);
  const learner = onLearnerVoiceChange
    ? { voice: learnerVoice, choose: onLearnerVoiceChange }
    : { voice, choose: setVoice };
  return (
    <PhraseVoicesProvider learner={learner} memory={memory}>
      <CardWithVoices {...card} />
    </PhraseVoicesProvider>
  );
}

function CardWithVoices(card: Omit<PhraseCardScreenProps, "voices">) {
  return <PhraseCardScreen {...card} voices={usePhraseVoices()} />;
}
