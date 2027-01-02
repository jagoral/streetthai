import type { Voice } from "@streetthai/content";
import { useHydrated, useRouteContext } from "@tanstack/react-router";
import type { ListAccess } from "../../billing/last-access.ts";
import { SoundsInRow } from "../lines/sounds-in-row.tsx";
import { useAnswerLine, type AnswerRowProps } from "../phrases/answer-line.tsx";
import { openAnswerTo } from "../phrases/answers-to-questions.ts";
import { PlayGlyph } from "../steps/step-player.tsx";

export interface YouCanSayProps {
  /** The id of the open phrase. */
  id: string;
  /** What somebody answers to it, in English. */
  question: string;
  access: ListAccess | undefined;
  voice: Voice;
  /** Whether the clip loads before somebody plays it. */
  preload?: boolean;
}

/** What the Learner can say back to an answer that is a question. Under every other answer there is nothing. */
export function YouCanSay({ id, question, access, voice, preload = true }: YouCanSayProps) {
  const { content, conversationStore } = useRouteContext({ from: "__root__" });
  const occupation = useHydrated() ? conversationStore.read().occupation : undefined;
  const answer = openAnswerTo(content, { occupation, access }, id, question);
  if (answer === undefined) return null;
  const { or, ...first } = answer;
  return (
    <div data-slot="you-can-say" className="-mt-1 pb-1.5 pl-12.5">
      <OneAnswer label="You can say" answer={first} voice={voice} preload={preload} />
      {or !== undefined && <OneAnswer label="or" answer={or} voice={voice} preload={preload} />}
    </div>
  );
}

interface OneAnswerProps extends AnswerRowProps {
  /** What stands before the answer. */
  label: string;
}

function OneAnswer({ label: before, ...props }: OneAnswerProps) {
  const shown = useAnswerLine(props);
  if (shown === undefined) return null;
  const { line, sentence, label, playback } = shown;
  return (
    <button
      type="button"
      data-practice=""
      aria-label={label}
      onClick={playback.toggle}
      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2 py-1 text-left touch-control transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill active:duration-0"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-ui-note">
          <span className="text-muted-foreground">{before}</span> {sentence}
        </span>
        {line !== undefined && <SoundsInRow syllables={line.syllables} />}
      </span>
      <PlayGlyph sounds={playback.status === "playing"} className="size-5 shrink-0" />
    </button>
  );
}
