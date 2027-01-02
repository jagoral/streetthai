import type { PhraseLine, TopicPhrase } from "@streetthai/content";
import { linesInTips, partsOfTip } from "@streetthai/content/phrase-pages";
import { useRouteContext } from "@tanstack/react-router";
import { useSlower } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { inWholeNames } from "../../lib/in-whole-names.ts";
import { cn } from "../../lib/utils.ts";
import { pageGate } from "../lines/line-gate.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import type { PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import type { TipLine } from "./load-phrase.ts";

export interface TipProps {
  card: TopicPhrase;
  place: PhrasesPlace;
  /** The line that the tip says, when the page brought it along. */
  brought?: TipLine | undefined;
  className?: string;
}

/**
 * What to know about a phrase. A line of the library that the tip says plays when it is pressed. One that the Learner may
 * not open yet is plain text.
 */
export function Tip({
  card: { id, tip },
  place: { access, lines, phrases },
  brought,
  className,
}: TipProps) {
  const { clock, content, db } = useRouteContext({ from: "__root__" });
  const voice = useLearnerVoice(db);
  const said = phrases.get(linesInTips[id] ?? "");
  const isOpen = said !== undefined && pageGate(said, access, lines) === "open";
  const { cardOf } = usePhraseCards(content, isOpen ? [said.id] : [], clock);
  const line = isOpen ? (cardOf(said.id) ?? brought)?.lines[voice] : undefined;
  const parts = line && partsOfTip(tip, line);
  const mark = /^[.,!?;:]*/.exec(parts?.after ?? "")?.[0] ?? "";
  return (
    <div data-slot="tip" className={cn("text-ui-note text-pretty", className)}>
      <span className="pr-2 text-muted-foreground">Tip</span>
      {line === undefined || parts === undefined || said === undefined ? (
        inWholeNames(tip)
      ) : (
        <>
          {inWholeNames(parts.before)}
          <LineInTip line={line} meaning={said.meaning} mark={mark}>
            {inWholeNames(parts.sounds)}
          </LineInTip>
          {inWholeNames(parts.after.slice(mark.length))}
        </>
      )}
    </div>
  );
}

interface LineInTipProps {
  line: Pick<PhraseLine, "clip">;
  meaning: string;
  /** The comma or full stop right behind it, which must not begin the next row. */
  mark: string;
  children: string;
}

function LineInTip({ line: { clip }, meaning, mark, children }: LineInTipProps) {
  const { audio, slower } = useRouteContext({ from: "__root__" });
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const playback = useClipPlayback({ audio, url: clip?.url, preload: false, playbackRate });
  return (
    <>
      <button
        type="button"
        data-practice=""
        aria-label={`Play: ${meaning}`}
        aria-pressed={playback.status === "playing"}
        disabled={clip === undefined}
        onClick={playback.toggle}
        className="group/line relative rounded-sm text-left touch-control transition-opacity duration-120 ease-settle after:absolute after:-inset-x-1.5 after:-inset-y-3 active:opacity-60"
      >
        <span className="font-sound font-semibold underline decoration-input underline-offset-4 group-aria-pressed/line:decoration-foreground group-aria-pressed/line:decoration-2">
          {children}
        </span>
        {mark}
      </button>
      <ClipError playback={playback} className="text-left" />
    </>
  );
}
