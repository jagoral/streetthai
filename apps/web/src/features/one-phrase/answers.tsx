import type { TopicPhrase } from "@streetthai/content";
import { saidToTheCook } from "@streetthai/content/phrase-pages";
import { useRouteContext } from "@tanstack/react-router";
import { useSlower } from "../../audio/slower-store.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { cn } from "../../lib/utils.ts";
import { ReplyRow } from "../lines/line-row.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { YouCanSay } from "./you-can-say.tsx";

export interface AnswersProps {
  card: TopicPhrase;
  voices: Pick<PhraseVoices, "voice" | "replyVoice">;
  access: ListAccess | undefined;
  /** Whether their clips load before somebody plays them. */
  preload?: boolean;
  /** Whether each stands on a card with a number key of its own, as on a laptop. */
  areCards?: boolean;
  className?: string;
}

/** What somebody may answer to a phrase, in English and by its sounds, and what the Learner can say to a question. */
export function Answers({
  card: { id, replyVariants },
  voices: { voice, replyVoice },
  access,
  preload = true,
  areCards = false,
  className,
}: AnswersProps) {
  const { slower } = useRouteContext({ from: "__root__" });
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  if (replyVariants.length === 0) return null;
  return (
    <section aria-label={whoAnswers(id)} className={className}>
      <h2 className="text-ui-note text-muted-foreground">{whoAnswers(id)}</h2>
      <ul className={cn(areCards && "grid gap-3 pt-2 snug:grid-cols-2 snug:gap-5")}>
        {replyVariants.map(({ meaning, lines }, index) => (
          <ReplyRow
            key={index}
            line={{ id: `${id}#${index + 1}`, meaning, heard: lines[replyVoice] }}
            preload={preload}
            isCard={areCards}
            playKey={areCards ? `${index + 1}` : undefined}
            playbackRate={playbackRate}
          >
            <YouCanSay id={id} question={meaning} access={access} voice={voice} preload={preload} />
          </ReplyRow>
        ))}
      </ul>
    </section>
  );
}

/** Who answers somebody that says the phrase `id`. */
export function whoAnswers(id: string): string {
  return saidToTheCook.has(id) ? "The cook may say" : "They may say";
}
