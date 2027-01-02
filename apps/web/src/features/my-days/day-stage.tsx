import type { TalkLine } from "@streetthai/content";
import { Link, useRouteContext } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { MoreSign } from "../../components/more-sign.tsx";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { cn } from "../../lib/utils.ts";
import { StageFrame } from "../../stage/stage-frame.tsx";
import { useStageWindow } from "../../stage/stage-window.ts";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { daysNextTo } from "../days/diary-page.ts";
import { ChangeDay } from "./change-day.tsx";
import { linesOfEntry } from "./copy-of-days.ts";
import { DayBody, OwnWordOnly } from "./day-body.tsx";
import { DayKeysOnStage } from "./day-keys.tsx";
import { DayPicture } from "./day-picture.tsx";
import { DayWordsOver } from "./day-words-over.tsx";
import { daysLinkClassName } from "./days-classes.ts";
import { wayToDay } from "./diary-links.ts";
import { useDaysPhone, useMyDays } from "./my-days.ts";
import { useDayLines, type DayLines } from "./use-day-lines.ts";
import { useDayRun, useTellVoice, useVoiceOfPage, type DayVoice } from "./use-day-run.ts";
import { WaveAfterVoice } from "./wave-after-voice.tsx";

export interface DayStageProps {
  day: DiaryDay;
  entries: readonly DiaryEntry[];
}

/** One day on the stage of a laptop: the picture, the words beside it, and the keys, which never move. */
export function DayStage({ day, entries }: DayStageProps) {
  const lines = useDayLines(linesOfEntry(day));
  const line = lines.lineOf(day.line);
  const [isChanging, setIsChanging] = useState(false);
  const [heard, setHeard] = useState<DayVoice>("nothing");
  const { clock } = useDaysPhone();
  const { earlier, later } = daysNextTo(entries, day.id);
  return (
    <StageFrame
      controls={
        <>
          {earlier !== undefined && (
            <Link
              {...wayToDay(entries, earlier)}
              resetScroll={false}
              aria-keyshortcuts="ArrowDown"
              className={topClassName}
            >
              <Chevron direction="back" className="size-4.5" />
              Earlier day
            </Link>
          )}
          {later !== undefined && (
            <Link
              {...wayToDay(entries, later)}
              resetScroll={false}
              aria-keyshortcuts="ArrowUp"
              className={topClassName}
            >
              Later day
              <Chevron direction="forward" className="size-4.5" />
            </Link>
          )}
          <button
            type="button"
            aria-label="Change this day"
            onClick={() => setIsChanging(true)}
            className={cn(topClassName, "px-2.75")}
          >
            <MoreSign className="size-5.5" />
          </button>
        </>
      }
    >
      <TwoSides
        picture={
          <div className="relative size-full rounded-[28px]">
            <DayPicture name={day.picture} isTall className="size-full rounded-[28px]" />
            <WaveAfterVoice name={day.picture} isTall heard={heard} clock={clock} />
          </div>
        }
      >
        {line === undefined ? (
          <Words>
            <DayWordsOver day={day} heading="h2" className={bigWordsClassName} />
            {!lines.isWaiting && (
              <div className="pt-4">
                <OwnWordOnly day={day} />
              </div>
            )}
          </Words>
        ) : (
          <SayDayOnStage
            key={line.id}
            day={day}
            line={line}
            lineOf={lines.lineOf}
            onVoice={setHeard}
          />
        )}
      </TwoSides>
      <ChangeDay day={day} isOpen={isChanging} onClose={() => setIsChanging(false)} />
    </StageFrame>
  );
}

interface SayDayOnStageProps extends Pick<DayLines, "lineOf"> {
  day: DiaryDay;
  line: TalkLine;
  onVoice: (heard: DayVoice) => void;
}

function SayDayOnStage({ day, line, lineOf, onVoice }: SayDayOnStageProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const [isHeardAtOnce] = useState(() => stage.takePlay(day.id));
  const largest = useLargestWord();
  const { voice, isLoud } = useVoiceOfPage();
  const { switches } = useMyDays();
  const neverSpeaks = useDeviceSwitch(switches.neverSpeak);
  const run = useDayRun({ line, voice, isHeardAtOnce });
  useTellVoice(run, isLoud, onVoice);
  return (
    <>
      <Words hasThai={run.isOpen || run.firstWord !== undefined}>
        <DayWordsOver day={day} heading="h2" className={bigWordsClassName} />
        <div className="pt-3 snug:pt-5.5">
          <DayBody
            day={day}
            line={line}
            run={run}
            voice={voice}
            lineOf={lineOf}
            hasHint={false}
            neverSpeaks={neverSpeaks}
            largest={largest}
          />
        </div>
      </Words>
      <DayKeysOnStage
        line={line.spoken}
        run={run}
        neverSpeaks={neverSpeaks}
        clock={voice.clock}
        hasHint={false}
      />
    </>
  );
}

export interface TwoSidesProps {
  picture: ReactNode;
  /** `Words` and the keys under them. */
  children: ReactNode;
}

/**
 * The picture and the words, as high as the window allows, both in the middle. Below 1200 px the picture stands over the
 * words and gives room to the line. The height is the same before and after a line stands there, so no key moves.
 */
export function TwoSides({ picture, children }: TwoSidesProps) {
  return (
    <div className="group/day my-auto flex h-[min(35.5rem,calc(100dvh-7.5rem))] min-h-80 flex-col gap-4.5 pb-4 max-snug:h-[calc(100dvh-6rem)] snug:grid snug:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] snug:gap-10 snug:pb-0 roomy:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] roomy:gap-12">
      <div className="min-h-0 max-snug:h-72.5 max-snug:shrink-[1000] max-snug:group-has-data-open/day:h-28">
        {picture}
      </div>
      <div className="flex min-h-0 flex-col max-snug:flex-1 max-snug:shrink-0">{children}</div>
    </div>
  );
}

export interface WordsProps {
  /** A line stands there, or its first word, so a picture above it gives room. */
  hasThai?: boolean;
  children: ReactNode;
}

/** What stands over the keys. It scrolls where the window is too low for it. */
export function Words({ hasThai = false, children }: WordsProps) {
  return (
    <div
      data-ride-scroller=""
      data-open={hasThai ? "" : undefined}
      className="-mx-1 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1 wrap-anywhere"
    >
      {children}
    </div>
  );
}

/** The largest word of a line beside or under its picture, in px. */
export function useLargestWord(): number {
  return useStageWindow().width < besideFrom ? 40 : 46;
}

/** From this width on the words stand beside the picture: `snug`. */
const besideFrom = 1200;

const topClassName = cn(
  daysLinkClassName,
  "min-h-11 gap-1.5 rounded-full px-3.5 text-ui-note snug:px-4",
);

const bigWordsClassName = "text-[2rem]/[1.15] tracking-[-0.03em] snug:text-[2.375rem]/[1.15]";
