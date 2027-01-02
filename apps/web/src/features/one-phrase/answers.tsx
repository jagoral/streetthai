import type { ReplyVariant, TopicPhrase } from "@streetthai/content";
import { saidToTheCook } from "@streetthai/content/phrase-pages";
import { useId, type ReactNode } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { cn } from "../../lib/utils.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { PlayKey } from "../lines/line-row.tsx";
import { SoundsInRow } from "../lines/sounds-in-row.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import type { OnePhrase } from "./use-one-phrase.ts";
import { YouCanSay } from "./you-can-say.tsx";

export interface AnswersProps {
  card: TopicPhrase;
  voices: Pick<PhraseVoices, "voice" | "replyVoice">;
  access: ListAccess | undefined;
  /** Which answer is large, and how to make one large. A phrase that only slides by has none. */
  large?: Pick<OnePhrase, "reply" | "playback" | "choose"> | undefined;
  /** Whether each stands on a card with a number key of its own, as on a laptop. */
  areCards?: boolean;
  className?: string;
}

/**
 * What somebody may answer to a phrase, in English and by its sounds, and what the Learner can say to a question. A press
 * on an answer makes it large in the place of the phrase, and plays it.
 */
export function Answers({
  card: { id, replyVariants },
  voices: { voice, replyVoice },
  access,
  large,
  areCards = false,
  className,
}: AnswersProps) {
  if (replyVariants.length === 0) return null;
  return (
    <section aria-label={whoAnswers(id)} className={className}>
      <h2 className="text-ui-note text-muted-foreground lg:text-ui-sm">{whoAnswers(id)}</h2>
      <ul className={cn(areCards && "grid grid-cols-2 gap-3 pt-2")}>
        {replyVariants.map(({ meaning, lines }, index) => (
          <Answer
            key={index}
            id={`${id}#${index + 1}`}
            meaning={meaning}
            heard={lines[replyVoice]}
            isLarge={large?.reply === index}
            isPlaying={large?.reply === index && large.playback.status === "playing"}
            playKey={areCards ? `${index + 1}` : undefined}
            onChoose={(at) => large?.choose(index, at)}
          >
            <YouCanSay
              id={id}
              question={meaning}
              access={access}
              voice={voice}
              preload={large !== undefined}
            />
          </Answer>
        ))}
      </ul>
    </section>
  );
}

/** Who answers to a phrase. */
export function whoAnswers(id: string): string {
  return saidToTheCook.has(id) ? "The cook may say" : "They may say";
}

interface AnswerProps {
  id: string;
  meaning: string;
  heard: ReplyVariant["lines"]["male"];
  isLarge: boolean;
  isPlaying: boolean;
  /** The key that makes it large on a laptop, where it stands on a card. */
  playKey: string | undefined;
  onChoose: (at: number) => void;
  /** What the Learner can say back. */
  children: ReactNode;
}

function Answer({
  id,
  meaning,
  heard,
  isLarge,
  isPlaying,
  playKey,
  onChoose,
  children,
}: AnswerProps) {
  const ids = { english: useId(), sounds: useId() };
  const isCard = playKey !== undefined;
  useStageKeys(isCard ? { [playKey]: () => onChoose(performance.now()) } : noKeys);
  return (
    <li
      data-slot="reply-row"
      data-line={id}
      className={cn(
        "rounded-[1.375rem]",
        isCard
          ? "bg-card px-4 py-2 text-card-foreground transition-colors duration-120 ease-settle"
          : "row-reaches-3",
        isLarge && (isCard ? "bg-tab-pill" : "[--row:var(--tab-pill)]"),
      )}
    >
      <div
        role="group"
        aria-labelledby={ids.english}
        className="relative flex min-h-15 items-center gap-3.5 py-1.5 wrap-anywhere"
      >
        <PlayKey
          playback={{ status: isPlaying ? "playing" : "idle" }}
          meaning={meaning}
          hasNoClip={false}
          describedBy={ids.sounds}
          playKey={playKey}
          isOnCard={isCard}
          isWholeRow
          isLarge={isLarge}
          onPlay={onChoose}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-px">
          <span id={ids.english} className="text-ui-lead">
            {meaning}
          </span>
          <SoundsInRow id={ids.sounds} syllables={heard.syllables} isQuiet />
        </div>
      </div>
      {children}
    </li>
  );
}

const noKeys = {};
