import type { TopicPhrase, Voice } from "@streetthai/content";
import { saidToTheCook } from "@streetthai/content/phrase-pages";
import { cn } from "../../lib/utils.ts";
import { ReplyRow } from "../lines/line-row.tsx";

export interface AnswersProps {
  card: TopicPhrase;
  voice: Voice;
  /** Whether their clips load before somebody plays them. */
  preload?: boolean;
  /** Whether each stands on a card with a number key of its own, as on a laptop. */
  areCards?: boolean;
  className?: string;
}

/** What somebody may answer to a phrase, in English and by its sounds. */
export function Answers({
  card: { id, replyVariants },
  voice,
  preload = true,
  areCards = false,
  className,
}: AnswersProps) {
  if (replyVariants.length === 0) return null;
  return (
    <section aria-label={whoAnswers(id)} className={className}>
      <h2 className="text-ui-note text-muted-foreground">{whoAnswers(id)}</h2>
      <ul className={cn(areCards && "grid gap-3 pt-2 snug:grid-cols-2 snug:gap-5")}>
        {replyVariants.map(({ meaning, lines }, index) => (
          <ReplyRow
            key={index}
            line={{ id: `${id}#${index + 1}`, meaning, heard: lines[voice] }}
            preload={preload}
            isCard={areCards}
            playKey={areCards ? `${index + 1}` : undefined}
          />
        ))}
      </ul>
    </section>
  );
}

/** Who answers somebody that says the phrase `id`. */
export function whoAnswers(id: string): string {
  return saidToTheCook.has(id) ? "The cook may say" : "They may say";
}
