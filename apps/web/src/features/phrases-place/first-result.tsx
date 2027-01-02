import { useRouteContext } from "@tanstack/react-router";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { pageGate } from "../lines/line-gate.ts";
import type { HeardLine, RowLine } from "../lines/row-line.ts";
import { quietPillClassName } from "../lines/line-row.tsx";
import { useShow } from "../lines/show-line.tsx";
import { useRowLines } from "../lines/use-row-lines.ts";
import { cn } from "../../lib/utils.ts";
import type { FoundInPlace } from "./find-in-place.ts";
import { passHeading } from "../phrases/pass-heading.ts";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface FirstResultProps {
  found: FoundInPlace;
  place: PhrasesPlace;
}

/** The first result of a search on the stage, while the Learner types. Enter in the field opens its page. */
export function FirstResult({ found, place: { access, lines, phrases } }: FirstResultProps) {
  const [id] = [...found.yours, ...found.phrases.map(({ phrase }) => phrase.id)];
  const phrase = phrases.get(id ?? "");
  const isOpen =
    id !== undefined &&
    (found.yours.includes(id) ||
      (phrase !== undefined && pageGate(phrase, access, lines) === "open"));
  const { lineOf } = useRowLines(isOpen ? [id] : []);
  const line = isOpen ? lineOf(id) : undefined;
  if (line?.heard !== undefined)
    return <LineOnStage key={line.id} line={line} heard={line.heard} />;
  return (
    <div className="pt-7">
      <p className="text-ui-title text-balance">{phrase?.meaning ?? titleOfFirst(found)}</p>
      {phrase !== undefined && !isOpen && (
        <p className="pt-2 text-ui-lead text-muted-foreground">{passHeading}</p>
      )}
    </div>
  );
}

interface LineOnStageProps {
  line: RowLine;
  heard: HeardLine;
}

function LineOnStage({ line: { id, meaning }, heard }: LineOnStageProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const show = useShow();
  const playback = useClipPlayback({ audio, url: heard.clip?.url });
  return (
    <div className="pt-7">
      <p className="text-ui-sm text-muted-foreground">You say</p>
      <p className="pt-1 pb-6 text-ui-title text-balance">{meaning}</p>
      <ToneSyllables syllables={heard.syllables} size="phrase" />
      <div className="flex items-center gap-4 pt-8">
        <PlayButton playback={playback} label={`Play: ${meaning}`} size="stage" />
        <button
          type="button"
          aria-label={`Show in Thai: ${meaning}`}
          onClick={({ currentTarget }) => {
            playback.stop();
            show({ id, meaning, heard }, currentTarget);
          }}
          className={cn(quietPillClassName, "px-5")}
        >
          Show
        </button>
      </div>
      <ClipError playback={playback} className="pt-2 text-left" />
    </div>
  );
}

/** What the first row of the results is called, when it is no line. */
function titleOfFirst({ library, practices, buildUps, sets, words }: FoundInPlace): string {
  const [dish] = library.dishes;
  const [topic] = library.topics;
  return (
    dish?.name ??
    practices[0]?.title ??
    buildUps[0]?.meaning ??
    (topic?.scene ?? topic?.topic)?.title ??
    sets[0]?.title ??
    words[0]?.word.meaning ??
    ""
  );
}
