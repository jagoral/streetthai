import type { TopicPhrase } from "@streetthai/content";
import { SaidAfterSound } from "../../components/said-after-sound.tsx";
import { saidLine } from "../phrases/stage-cards.tsx";
import { explainedLine } from "./explained-line.ts";
import type { OnePhrase } from "./use-one-phrase.ts";

export interface SaidAnswerProps {
  card: TopicPhrase;
  open: OnePhrase;
}

/** Tells a screen reader which answer is large, after its Thai and not over it. */
export function SaidAnswer({ card, open }: SaidAnswerProps) {
  return (
    <SaidAfterSound
      text={open.reply === undefined ? undefined : saidLine(explainedLine(card, open))}
      hasSound={open.line.clip !== undefined}
      isSounding={open.playback.status === "playing"}
    />
  );
}
