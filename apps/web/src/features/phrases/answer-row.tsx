import { conversationTopic, type Voice } from "@streetthai/content";
import { useHydrated, useRouteContext } from "@tanstack/react-router";
import { useState } from "react";
import { useSlower } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { toneText, wordsOfLine } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import type { AnswerToQuestion } from "./answers-to-questions.ts";
import { LineRowParts, lineRowClassName } from "./line-row.tsx";
import { useCardPlayback } from "./use-card-playback.ts";
import { usePhraseCards } from "./use-phrase-cards.ts";

export interface AnswerRowProps {
  answer: AnswerToQuestion;
  /** Says the line of the Learner. */
  voice: Voice;
}

/**
 * What the Learner can say to the question that is large, under its strokes: how it sounds and
 * what it means. A tap plays it in its place. A very low screen has room for one of the two: what it means,
 * and after the tap how it sounds.
 */
export function AnswerRow({ answer, voice }: AnswerRowProps) {
  const { audio, clock, content, slower } = useRouteContext({ from: "__root__" });
  const isSlower = useSlower(slower);
  const { phrase } = answer;
  const cards = usePhraseCards(content, [phrase.id], clock);
  const topic = useHydrated() ? content.peekTopic(conversationTopic) : undefined;
  const job = topic?.words.find(({ id, lines }) => id === answer.job && lines[voice].clip);
  const line = (job ?? cards.cardOf(phrase.id))?.lines[voice];
  const clip = useClipPlayback({
    audio,
    url: line?.clip?.url,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const playback = useCardPlayback({ playback: clip, isMissing: line === undefined, cards });
  const isPlaying = playback.status === "playing";
  const [wasPlayed, setPlayed] = useState(false);
  if (isPlaying && !wasPlayed) setPlayed(true);
  const isSoundAlone = wasPlayed && line !== undefined;
  const title = asTitle((job ?? phrase).meaning);
  if (answer.job !== undefined && job === undefined && cards.isWaiting) return null;
  const sentence = answer.isExample && job === undefined ? `${title}, for example` : title;
  return (
    <button
      type="button"
      data-slot="answer-row"
      data-practice=""
      aria-label={`You can say: ${sentence}${/[.!?]$/u.test(sentence) ? "" : "."} ${isPlaying ? "Stop" : "Play"}`}
      onClick={playback.toggle}
      className={cn(
        "mb-5 scroll-mb-56 compact:-mt-0.5 compact:mb-3 [@media(max-height:659px)]:-mt-1.5 [@media(max-height:659px)]:mb-2",
        lineRowClassName,
      )}
    >
      <LineRowParts
        label="You can say"
        isYours
        sentence={
          <span className="flex flex-wrap gap-x-3">
            {line !== undefined && (
              <span
                className={cn(
                  "flex flex-wrap gap-x-[0.4em] font-sound font-medium",
                  !isSoundAlone && "[@media(max-height:659px)]:hidden",
                )}
              >
                {wordsOfLine(line.syllables).map((word, index) => (
                  <span key={index}>
                    {word.map(({ soundSpelling, tone }, place) => (
                      <span key={place} className={toneText[tone]}>
                        {place > 0 && <span className="text-muted-foreground">-</span>}
                        {soundSpelling}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            )}{" "}
            <span className={cn(isSoundAlone && "[@media(max-height:659px)]:hidden")}>
              {sentence}
            </span>
          </span>
        }
        sign={<PlayGlyph sounds={isPlaying} className="size-5" />}
      />
    </button>
  );
}
