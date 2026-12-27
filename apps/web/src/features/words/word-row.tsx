import type { Voice } from "@streetthai/content";
import { memo, useId, useState, type ComponentType } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { useVoiced } from "../../components/device-marks.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { ignoreHeldKey, keepFocus } from "../../stage/stage-keys.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { OpenRow } from "./bigger/open-row.tsx";
import { MovingPicture } from "./moving/moving-picture.tsx";
import type { PlayAllPlace } from "./play-all.ts";
import { rowLabel } from "./set-words.ts";
import { swatches } from "./swatches.ts";
import type { PlayAllHere } from "./use-play-all.ts";

export interface WordRowProps {
  card: RowCard;
  voice: Voice;
  audio: AudioPlayer;
  motion?: RideMotion | undefined;
  /** Whether this row was the last one to play. Only that one says that its clip failed. */
  isLast: boolean;
  /** The place of the word in its set. */
  index: number;
  /** Hears a tap on the row. The row plays by itself unless the answer is `true`. */
  onTap: (index: number, id: string, isPointer: boolean) => boolean;
  /** What Play all does with this row now, or `undefined` while it is off or at another row. */
  step: PlayAllPlace["step"] | undefined;
  /** Another number at each clip that Play all starts. */
  turn: number;
  /** Whether Play all passed over this word, because its clip did not play. */
  isPassedOver: boolean;
  onHeard: () => void;
  onBroken: PlayAllHere["onBroken"];
  /** Whether the English and the Thai stand side by side where the screen has room for it. */
  lanes: boolean;
  /** The drawing that does what the word means, once the word has played. */
  drawing?: ComponentType | undefined;
  pictureMotion?: RideMotion | undefined;
  /** Whether the row opens for a large picture, and whether it is open now. */
  open?: { readonly isOpen: boolean; readonly onOpen: () => void } | undefined;
  /** Whether the Thai came after the page. It fades in then, and the English stays. */
  isLate: boolean;
  /** The name of its set, on a list of words from several sets. */
  from?: string;
}

/**
 * One word of a Word Set. A tap anywhere on the row plays it, and a second tap stops it. The row that plays
 * has a white fill and a heavier English word. No ring waits on it, because every row plays. After each word
 * of Play all the ring stands at the start of its strokes, and the row says that it is the Learner's turn.
 */
export const WordRow = memo(function WordRow({
  card: { id, meaning, lines },
  voice,
  audio,
  motion,
  isLast,
  index,
  onTap,
  step,
  turn,
  isPassedOver,
  onHeard,
  onBroken,
  lanes,
  drawing,
  pictureMotion,
  open,
  isLate,
  from,
}: WordRowProps) {
  const errorId = useId();
  const voiced = useVoiced();
  const line = lines[voice];
  const [heard, setHeard] = useState(0);
  const countHeard = () => setHeard((times) => times + 1);
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    autoPlay: step === "sounding",
    turn,
    onEnd: step !== undefined ? onHeard : drawing === undefined ? undefined : countHeard,
    onBroken: step === undefined ? undefined : onBroken,
  });
  const ride = useBallRide({ playback, line, motion });
  const isPlayable = line.clip !== undefined;
  const isMarked = step !== undefined || playback.status === "playing" || open?.isOpen === true;
  const isTurn = step === "turn";
  const hasFailed =
    (isLast || isPassedOver) &&
    playback.status === "failed" &&
    step !== "opening" &&
    step !== "arriving" &&
    step !== "aiming";

  return (
    <li data-slot="word-row" data-word={id} className="relative px-4">
      <span aria-hidden="true" data-on={isMarked || undefined} className="word-row-fill" />
      {isPlayable && (
        <button
          type="button"
          {...voiced}
          data-practice=""
          aria-label={[
            rowLabel(meaning, line.syllables),
            ...(from === undefined ? [] : [from]),
          ].join(", ")}
          aria-current={isMarked || undefined}
          aria-describedby={hasFailed ? errorId : undefined}
          onClick={({ detail }) => {
            if (open?.isOpen === true && playback.status === "playing") return;
            if (!onTap(index, id, detail > 0)) playback.toggle();
          }}
          onMouseDown={keepFocus}
          onKeyDown={ignoreHeldKey}
          className="word-row-play"
        />
      )}
      <WordLanes id={id} lanes={lanes} isNamed={from !== undefined}>
        <div aria-hidden={isPlayable || undefined} className="word-lanes-english">
          <EnglishWord meaning={meaning} isHeavy={isMarked} />
          {!isPlayable && <span className="text-ui-sm text-muted-foreground">No sound yet</span>}
        </div>
        <div
          aria-hidden={isPlayable || undefined}
          className={cn(
            "word-lanes-thai",
            open?.isOpen === true && "invisible",
            isLate && "transition-opacity duration-140 ease-settle starting:opacity-0",
          )}
        >
          <ToneSyllables
            syllables={line.syllables}
            size="list"
            ride={isPlayable && isLast && open?.isOpen !== true ? ride : undefined}
            ring={isTurn}
          />
        </div>
        {isPlayable &&
          isLast &&
          step === undefined &&
          drawing !== undefined &&
          open === undefined && (
            <MovingPicture
              key={line.clip?.url}
              drawing={drawing}
              heard={heard}
              timing={line.clip?.timing}
              playback={playback}
              motion={pictureMotion}
            />
          )}
        {from === undefined ? (
          <YourTurn isOn={isTurn} />
        ) : (
          <SetName isHidden={isPlayable}>{from}</SetName>
        )}
      </WordLanes>
      {isPlayable &&
        isLast &&
        step === undefined &&
        drawing !== undefined &&
        open !== undefined && (
          <OpenRow
            key={line.clip?.url}
            drawing={drawing}
            line={line}
            playback={playback}
            heard={heard}
            ride={ride}
            motion={pictureMotion}
            {...open}
          />
        )}
      {hasFailed && (
        <div id={errorId} className="pointer-events-none relative pb-3">
          <ClipError
            playback={playback}
            isLoud={step === undefined && !isPassedOver}
            className="text-left text-pretty"
          />
        </div>
      )}
    </li>
  );
});

export interface WaitingWordRowProps {
  id: string;
  meaning: string;
  /** The place of the word in its set, from which its block takes its length. */
  index: number;
  from?: string;
}

/** A word whose Thai is still loading. A block stands in its place, never a line, which would look like a tone. */
export function WaitingWordRow({ id, meaning, index, from }: WaitingWordRowProps) {
  return (
    <li data-slot="waiting-word-row" className="px-4">
      <WordLanes id={id} lanes isNamed={from !== undefined}>
        <div className="word-lanes-english">
          <EnglishWord meaning={meaning} isHeavy={false} />
        </div>
        <span
          aria-hidden="true"
          className="word-lanes-thai mt-1 block h-5.5 max-w-full rounded-[8px] bg-secondary"
          style={{ width: blockWidths[index % blockWidths.length] }}
        />
        {from === undefined ? <YourTurn isOn={false} /> : <SetName>{from}</SetName>}
      </WordLanes>
    </li>
  );
}

interface WordLanesProps {
  id: string;
  lanes: boolean;
  /** Whether the name of its set stands under the English. */
  isNamed: boolean;
  children: React.ReactNode;
}

function WordLanes({ id, lanes, isNamed, children }: WordLanesProps) {
  const swatch = swatches[id];
  return (
    <div
      className={cn(
        "word-lanes",
        lanes && "word-lanes-beside",
        isNamed && "word-lanes-named",
        swatch && "word-lanes-swatch",
      )}
    >
      {swatch !== undefined && (
        <span
          aria-hidden="true"
          data-slot="swatch"
          className="size-8 rounded-[10px] border border-input forced-color-adjust-none"
          style={{ backgroundColor: swatch }}
        />
      )}
      {children}
    </div>
  );
}

interface SetNameProps {
  /** Whether the button of the row says it already. */
  isHidden?: boolean;
  children: string;
}

function SetName({ isHidden = false, children }: SetNameProps) {
  return (
    <span
      aria-hidden={isHidden || undefined}
      className="word-lanes-turn text-ui-sm text-pretty text-muted-foreground"
    >
      {children}
    </span>
  );
}

interface YourTurnProps {
  isOn: boolean;
}

/** Keeps its place in every row, so that nothing moves when it comes. */
function YourTurn({ isOn }: YourTurnProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="your-turn"
      className={cn(
        "word-lanes-turn text-ui-sm whitespace-nowrap",
        isOn ? "transition-opacity duration-140 ease-settle" : "invisible opacity-0",
      )}
    >
      Your turn: say it
    </span>
  );
}

interface EnglishWordProps {
  meaning: string;
  isHeavy: boolean;
}

/** The English word over an unseen heavier one, which keeps its room so that nothing wraps again. */
function EnglishWord({ meaning, isHeavy }: EnglishWordProps) {
  return (
    <span className="grid text-ui-lead *:col-start-1 *:row-start-1">
      <span aria-hidden="true" className="invisible font-semibold">
        {meaning}
      </span>
      <span className={isHeavy ? "font-semibold" : undefined}>{meaning}</span>
    </span>
  );
}

const blockWidths = [118, 70, 126, 130, 106, 102, 108];
