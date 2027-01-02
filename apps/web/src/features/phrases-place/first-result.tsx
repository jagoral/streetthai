import { useRouteContext } from "@tanstack/react-router";
import { useSlower } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/clip-error.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { pageGate, rowGate } from "../lines/line-gate.ts";
import type { HeardLine, RowLine } from "../lines/row-line.ts";
import { quietPillClassName } from "../lines/line-row.tsx";
import { useShow } from "../lines/show-line.tsx";
import { useLearnerLinesStore } from "../lines/use-learner-lines.tsx";
import { useRowLines } from "../lines/use-row-lines.ts";
import { inWholeNames } from "../../lib/in-whole-names.ts";
import { cn } from "../../lib/utils.ts";
import { StageSlower } from "../../stage/stage-controls.tsx";
import { chosenName } from "../food/taste-choice.ts";
import { soundsTitle } from "../sounds/sounds-link.tsx";
import type { FoundInPlace } from "./find-in-place.ts";
import { allDishes } from "./phrases-words.ts";
import { passHeading } from "../phrases/pass-heading.ts";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface FirstResultProps {
  found: FoundInPlace;
  place: PhrasesPlace;
}

/** The first result of a search on the stage, while the Learner types. */
export function FirstResult({ found, place: { access, lines, phrases } }: FirstResultProps) {
  const [id] = [...found.yours, ...found.phrases.map(({ phrase }) => phrase.id)];
  const phrase = phrases.get(id ?? "");
  const isOpen =
    id !== undefined && (phrase === undefined || rowGate(phrase, access, lines) === "open");
  const { lineOf } = useRowLines(isOpen ? [id] : []);
  const line = isOpen ? lineOf(id) : undefined;
  if (line?.heard !== undefined)
    return (
      <LineOnStage
        key={line.id}
        line={line}
        heard={line.heard}
        hasPage={phrase !== undefined && pageGate(phrase, access, lines) === "open"}
      />
    );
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
  /** Whether the Learner may open the page of the line. Its tip stands here only then. */
  hasPage: boolean;
}

function LineOnStage({ line: { id, meaning }, heard, hasPage }: LineOnStageProps) {
  const { audio, content, slower } = useRouteContext({ from: "__root__" });
  const isSlower = useSlower(slower);
  const show = useShow();
  const { note } = useLearnerLinesStore();
  const playback = useClipPlayback({
    audio,
    url: heard.clip?.url,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const play = () => {
    note(id);
    playback.toggle();
  };
  const tip = hasPage ? content.peekPhrase(id)?.tip : undefined;
  return (
    <div className="pt-7">
      <p className="text-ui-sm text-muted-foreground">You say</p>
      <p className="pt-1 pb-6 text-ui-title text-balance">{meaning}</p>
      <ToneSyllables syllables={heard.syllables} size="phrase" />
      <div className="flex items-center gap-4 pt-8">
        <PlayButton
          playback={{ ...playback, toggle: play }}
          label={`Play: ${meaning}`}
          size="stage"
        />
        <button
          type="button"
          aria-label={`Show in Thai: ${meaning}`}
          onClick={({ currentTarget }) => {
            playback.stop();
            note(id);
            show({ id, meaning, heard }, currentTarget);
          }}
          className={cn(quietPillClassName, "min-h-13 px-5 text-ui-md")}
        >
          Show
        </button>
        <StageSlower
          slower={isSlower}
          onSlowerChange={
            slowerThatPlays(slower, { audio, isSounding: playback.status === "playing", play }).set
          }
        />
      </div>
      <ClipError playback={playback} className="pt-2 text-left" />
      {tip !== undefined && (
        <p className="max-w-160 pt-7 text-ui-lead text-pretty">
          <span className="pr-2.5 text-muted-foreground">Tip</span>
          {inWholeNames(tip)}
        </p>
      )}
    </div>
  );
}

function titleOfFirst(found: FoundInPlace): string {
  const { taste, leadsToFood, dishes, topics } = found.library;
  const [topic] = topics;
  return (
    (taste && chosenName(taste.chosen)) ??
    (leadsToFood ? allDishes : undefined) ??
    dishes[0]?.name ??
    found.replies[0]?.meaning ??
    found.practices[0]?.title ??
    found.buildUps[0]?.meaning ??
    (topic?.scene ?? topic?.topic)?.title ??
    found.sets[0]?.title ??
    found.words[0]?.word.meaning ??
    soundsTitle
  );
}
