import { lineWords } from "@streetthai/content";
import type { SpeakMoment } from "@streetthai/talk";
import { useId, type ReactNode } from "react";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { cn } from "../../lib/utils.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { answerEdge } from "../daily-talk/talk-classes.ts";
import { HearAnswer } from "./choice-body.tsx";
import { lineOf, useTalkNow } from "./talk-now.ts";

export type LineToChoose = NonNullable<SpeakMoment["toChoose"]>[number];

export interface LinesToChooseProps {
  lines: readonly LineToChoose[];
  /** One was chosen. They keep their place, and `children` stand over them. */
  isOver: boolean;
  onChoose: (line: LineToChoose) => void;
  /** Another way to answer, under the two. */
  other?: ReactNode;
  /** What comes of it. */
  children: ReactNode;
}

/** Two lines by their sounds, for whoever doesn't speak. Each can be heard first, and 1 and 2 choose on a keyboard. */
export function LinesToChoose({ lines, isOver, onChoose, other, children }: LinesToChooseProps) {
  useStageKeys(
    isOver
      ? {}
      : Object.fromEntries(lines.map((line, place) => [`${place + 1}`, () => onChoose(line)])),
  );
  return (
    <div className="-mx-3 grid grid-cols-[minmax(0,1fr)] items-start *:col-start-1 *:row-start-1">
      <div data-slot="lines-to-choose" className={cn("grid gap-2 pt-1", isOver && "invisible")}>
        <ul className="grid gap-2">
          {lines.map((line) => (
            <ChooseLine key={line.clip.line} line={line} onChoose={() => onChoose(line)} />
          ))}
        </ul>
        <div className="px-3 empty:hidden">{other}</div>
      </div>
      {isOver && <div className="px-3">{children}</div>}
    </div>
  );
}

interface ChooseLineProps {
  line: LineToChoose;
  onChoose: () => void;
}

function ChooseLine({ line, onChoose }: ChooseLineProps) {
  const { talk } = useTalkNow();
  const { line: spoken } = lineOf(talk, line.clip);
  const words = useId();
  return (
    <li className="flex items-center gap-2">
      <button
        type="button"
        onClick={onChoose}
        className={cn(
          answerEdge,
          "min-h-14 compact:min-h-12 min-w-0 flex-1 rounded-[22px] bg-card px-4 py-2.5 compact:py-2 text-left text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
        )}
      >
        <span id={words} lang="th" className="sr-only">
          {spoken.thai}
        </span>
        <span
          aria-hidden="true"
          className="flex flex-wrap gap-x-2 font-sound text-[calc(11px+0.6875rem)]/[1.35] font-semibold"
        >
          {lineWords(spoken).map((word) => (
            <span key={word.from} className="whitespace-nowrap">
              <SpelledLine syllables={word.syllables} />
            </span>
          ))}
        </span>
      </button>
      <HearAnswer clip={line.clip} describedBy={words} />
    </li>
  );
}
