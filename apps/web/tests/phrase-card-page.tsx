import type { Voice } from "@streetthai/content";
import { useState } from "react";
import {
  PhraseCardScreen,
  type PhraseCardScreenProps,
} from "../src/features/phrases/phrase-card-screen.tsx";
import { PhraseVoicesProvider, usePhraseVoices } from "../src/features/phrases/phrase-voices.tsx";
import { createStageMemory } from "../src/stage/stage-memory.ts";

export type PhraseCardPageProps = CardProps & Partial<LearnerVoiceProps>;

/** Without `topic` the phrase stands in First days. */
type CardProps = Omit<PhraseCardScreenProps, "voices" | "topic" | "memory"> &
  Partial<Pick<PhraseCardScreenProps, "topic" | "memory">>;

export interface LearnerVoiceProps {
  learnerVoice: Voice;
  onLearnerVoiceChange: (voice: Voice) => void;
}

/** A Phrase Card on its own, with the voices that its route gives it. */
export function PhraseCardPage({
  learnerVoice = "male",
  onLearnerVoiceChange,
  memory: given,
  ...card
}: PhraseCardPageProps) {
  const [voice, setVoice] = useState(learnerVoice);
  const [own] = useState(createStageMemory);
  const memory = given ?? own;
  const learner = onLearnerVoiceChange
    ? { voice: learnerVoice, choose: onLearnerVoiceChange }
    : { voice, choose: setVoice };
  return (
    <PhraseVoicesProvider learner={learner} memory={memory}>
      <CardWithVoices {...card} memory={memory} />
    </PhraseVoicesProvider>
  );
}

function CardWithVoices({
  topic = firstDays,
  ...card
}: CardProps & Pick<PhraseCardScreenProps, "memory">) {
  return <PhraseCardScreen topic={topic} {...card} voices={usePhraseVoices()} />;
}

export const firstDays = { id: "first-days", title: "First days" };
