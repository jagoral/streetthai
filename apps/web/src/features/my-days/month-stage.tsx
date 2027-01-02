import { useEffect } from "react";
import { useOwnHash } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { StageFrame } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { roundClassName } from "../daily-talk/hold-to-say.tsx";
import { PlayGlyph } from "../steps/step-player.tsx";
import { TwoSides, useLargestWord, Words } from "./day-stage.tsx";
import { daysLinkClassName } from "./days-classes.ts";
import { DayHeard, MonthLine, noSoundWords, useRunOfMonth } from "./month-page.tsx";
import { useMonthToHear, type MonthToHear } from "./month-to-hear.ts";
import { SlidingPicture } from "./sliding-picture.tsx";

export interface MonthStageProps {
  /** Hears which day sounds, so that the list can mark it. */
  onShow: (id: string | undefined) => void;
}

/** "Hear December" on a laptop. Space stops it and lets it go on. Down is the earlier day, as in the list beside it. */
export function MonthStage({ onShow }: MonthStageProps) {
  const month = useMonthToHear(useOwnHash());
  if (month === undefined) return <StageFrame>{null}</StageFrame>;
  if (month.days.length === 0) return <SilentStage name={month.name} />;
  return <RunOnStage key={month.id} month={month} onShow={onShow} />;
}

interface SilentStageProps {
  name: string;
}

function SilentStage({ name }: SilentStageProps) {
  return (
    <StageFrame>
      <h2 className="text-ui-title">{name === "" ? "No month" : name}</h2>
      <p className="pt-2 text-ui-lead text-muted-foreground">{noSoundWords}</p>
    </StageFrame>
  );
}

interface RunOnStageProps extends MonthStageProps {
  month: MonthToHear;
}

function RunOnStage({ month, onShow }: RunOnStageProps) {
  const { run, shown } = useRunOfMonth(month);
  const largest = useLargestWord();
  const id = shown?.day.id;
  useEffect(() => onShow(id), [id, onShow]);
  useStageKeys({ " ": run.toggle, ArrowDown: run.earlier, ArrowUp: run.later });
  if (run.isSilent) return <SilentStage name={month.name} />;
  return (
    <StageFrame>
      <TwoSides
        picture={
          <div className="relative size-full overflow-hidden rounded-[28px]">
            <SlidingPicture name={shown?.day.picture} place={run.at} isTall />
          </div>
        }
      >
        <Words hasThai>
          {shown !== undefined && <DayHeard shown={shown} run={run} largest={largest} />}
        </Words>
        <MonthLine month={month} at={run.at} className="my-3" />
        <div className="flex min-h-28 shrink-0 items-center gap-3.5">
          <button
            type="button"
            aria-label={run.isRunning ? "Stop" : "Play"}
            onClick={run.toggle}
            className={roundClassName}
          >
            <PlayGlyph sounds={run.isRunning} className="size-12" />
          </button>
          <KeyHint>Space</KeyHint>
          <div className="flex min-w-0 flex-1 flex-wrap gap-2">
            <button type="button" onClick={run.earlier} className={pillClassName}>
              Earlier day
            </button>
            <button type="button" onClick={run.later} className={pillClassName}>
              Later day
            </button>
          </div>
        </div>
      </TwoSides>
    </StageFrame>
  );
}

const pillClassName = cn(daysLinkClassName, "min-h-11 rounded-full px-4 py-1 text-ui-note");
