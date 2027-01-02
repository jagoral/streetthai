import { conversationTopic, type VendorLine, type Voice } from "@streetthai/content";
import { useHydrated, useRouteContext } from "@tanstack/react-router";
import { useSlower } from "../../audio/slower-store.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { toneText, wordsOfLine } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import type { AnswerToQuestion } from "./answers-to-questions.ts";
import { useCardPlayback } from "./use-card-playback.ts";
import { usePhraseCards } from "./use-phrase-cards.ts";

export interface AnswerRowProps {
  answer: AnswerToQuestion;
  /** Says the line of the Learner. */
  voice: Voice;
  /** Whether the clip loads before somebody plays it. */
  preload?: boolean | undefined;
}

/** What the Learner can say to a question, ready to be shown and played. */
export interface AnswerLine {
  /** How it sounds, once its card is loaded. */
  readonly line: VendorLine | undefined;
  /** What it means, and whether it is only an example. */
  readonly sentence: string;
  /** What a screen reader says of its button. */
  readonly label: string;
  readonly playback: ClipPlayback;
}

/** The answer to a question. `undefined` while it waits for the recording of the Learner's own job. */
export function useAnswerLine({
  answer,
  voice,
  preload = true,
}: AnswerRowProps): AnswerLine | undefined {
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
    preload,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const playback = useCardPlayback({ playback: clip, isMissing: line === undefined, cards });
  const title = asTitle((job ?? phrase).meaning);
  if (answer.job !== undefined && job === undefined && cards.isWaiting) return undefined;
  const sentence = answer.isExample && job === undefined ? `${title}, for example` : title;
  return {
    line,
    sentence,
    label: `You can say: ${sentence}${/[.!?]$/u.test(sentence) ? "" : "."} ${playback.status === "playing" ? "Stop" : "Play"}`,
    playback,
  };
}

/** How a line sounds, each syllable in the colour of its tone. The element around it sets the gaps. */
export function ColouredWords({ syllables }: Pick<VendorLine, "syllables">) {
  return wordsOfLine(syllables).map((word, index) => <ColouredWord key={index} word={word} />);
}

/** The same words where they may need two lines: the polite word at the end never stands alone on the second. */
export function WrappingWords({ syllables }: Pick<VendorLine, "syllables">) {
  const words = wordsOfLine(syllables);
  const gaps = "flex flex-wrap gap-x-[0.25em]";
  return (
    <span className={gaps}>
      {words.slice(0, -2).map((word, index) => (
        <ColouredWord key={index} word={word} />
      ))}
      <span className={gaps}>
        {words.slice(-2).map((word, index) => (
          <ColouredWord key={index} word={word} />
        ))}
      </span>
    </span>
  );
}

interface ColouredWordProps {
  word: VendorLine["syllables"];
}

function ColouredWord({ word }: ColouredWordProps) {
  return (
    <span>
      {word.map(({ soundSpelling, tone }, place) => (
        <span key={place} className={toneText[tone]}>
          {place > 0 && <span className="text-muted-foreground">-</span>}
          {soundSpelling}
        </span>
      ))}
    </span>
  );
}
