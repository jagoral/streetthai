import type { TalkLine } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CloseIcon } from "../../components/close-icon.tsx";
import { useOwnHash, useWayBack } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { roundClassName } from "../daily-talk/hold-to-say.tsx";
import { SideButton } from "../daily-talk/side-button.tsx";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { longDate, monthName, monthOf } from "../days/day-words.ts";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { daysToHear } from "../days/diary-page.ts";
import { keepScreenOn } from "../lines/keep-screen-on.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { PlacePage, WayBack } from "../three-places/place-parts.tsx";
import { ThreeKeys } from "./day-keys.tsx";
import { shortAnswerWords, isShortAnswer } from "./day-said.tsx";
import { answerClassName, knobClassName } from "./days-classes.ts";
import { toDays } from "./days-words.ts";
import { useDaysPhone, useDaysVoice, useDiary } from "./my-days.ts";
import { SlidingPicture } from "./sliding-picture.tsx";
import { useDayLines } from "./use-day-lines.ts";
import { useMonthRun, type MonthRun } from "./use-month-run.ts";

/** "Hear December" on a phone: the days of a month, one after the other, hands free. */
export function MonthOnPhone() {
  const month = useMonth();
  if (month === undefined) return <PlacePage>{null}</PlacePage>;
  if (month.days.length === 0) return <NothingToHear name={month.name} />;
  return <RunOnPhone key={month.id} month={month} />;
}

export interface MonthToHear {
  readonly id: string;
  readonly name: string;
  readonly days: readonly HeardDay[];
}

interface HeardDay {
  readonly day: DiaryDay;
  readonly line: TalkLine;
}

/** The month of the address, or `undefined` while its lines load. */
export function useMonth(): MonthToHear | undefined {
  const id = useOwnHash();
  const entries = useDiary()?.entries ?? none;
  const inMonth = useMemo(
    () => entries.filter((entry) => monthOf(entry.day) === id),
    [entries, id],
  );
  const { isWaiting, lineOf } = useDayLines(
    inMonth.flatMap((entry) => (entry.kind === "day" ? (entry.line ?? []) : [])),
  );
  const hasDiary = useDiary() !== undefined;
  return useMemo(() => {
    if (!hasDiary || isWaiting) return undefined;
    const days = daysToHear(inMonth, id, (line) => lineOf(line)?.spoken.clip !== undefined);
    return {
      id,
      name: id === "" ? "" : monthName(id),
      days: days.flatMap((day) => {
        const line = lineOf(day.line);
        return line === undefined ? [] : { day, line };
      }),
    };
  }, [hasDiary, id, inMonth, isWaiting, lineOf]);
}

export interface NothingToHearProps {
  name: string;
}

/** A month without a recording that can sound now. */
export function NothingToHear({ name }: NothingToHearProps) {
  return (
    <PlacePage>
      <WayBack to={toDays} />
      <h1 tabIndex={-1} className="pt-2 text-ui-xl text-balance outline-none">
        {name === "" ? "No month" : name}
      </h1>
      <p className="pt-2 text-ui-lead text-balance text-muted-foreground">{noSoundWords}</p>
    </PlacePage>
  );
}

export const noSoundWords = "No sound of this month is on your phone now. It plays with a signal.";

interface RunOnPhoneProps {
  month: MonthToHear;
}

function RunOnPhone({ month }: RunOnPhoneProps) {
  const { run, shown } = useRunOfMonth(month);
  const back = useWayBack(toDays);
  if (run.isSilent) return <NothingToHear name={month.name} />;
  return (
    <main className="@container bg-background text-foreground wrap-anywhere">
      <div className="flex h-dvh flex-col overflow-hidden @max-[17.5rem]:h-auto @max-[17.5rem]:min-h-dvh @max-[17.5rem]:overflow-visible">
        <div className="relative min-h-18 shrink basis-74.75 compact:basis-44 @max-[17.5rem]:h-24 @max-[17.5rem]:shrink-0 @max-[17.5rem]:basis-24">
          <SlidingPicture name={shown?.day.picture} place={run.at} />
          <Link
            {...back.link}
            aria-label={`Back to ${back.name}`}
            className={cn(
              knobClassName,
              "absolute top-[calc(14px+env(safe-area-inset-top,0px))] left-4",
            )}
          >
            <CloseIcon className="size-5.5" />
          </Link>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6 pt-4.5 @max-[17.5rem]:flex-none @max-[17.5rem]:overflow-visible">
          <h1 tabIndex={-1} className="sr-only">{`Hear ${month.name}`}</h1>
          {shown !== undefined && <DayHeard shown={shown} run={run} largest={40} />}
        </div>
        <MonthLine month={month} at={run.at} className="mx-6 my-3" />
        <MonthKeys run={run} />
      </div>
    </main>
  );
}

export interface RunOfMonth {
  readonly run: MonthRun;
  readonly shown: HeardDay | undefined;
}

/** Plays a month, keeps the screen on meanwhile, and goes back to the list after the last day. */
export function useRunOfMonth({ days }: MonthToHear): RunOfMonth {
  const navigate = useNavigate();
  const { link } = useWayBack(toDays);
  const { canPlay } = useDaysPhone();
  const voice = useDaysVoice();
  const [lines] = useState(() => days.map(({ line }) => line.spoken));
  const run = useMonthRun({ lines, voice, canPlay, onEnd: () => void navigate(link) });
  const { isRunning } = run;
  useEffect(() => (isRunning ? keepScreenOn(document) : undefined), [isRunning]);
  return { run, shown: run.at === undefined ? undefined : days[run.at] };
}

export interface DayHeardProps {
  shown: HeardDay;
  run: MonthRun;
  /** The largest word, in px. */
  largest: number;
}

/** The date, the English and the line of the day that sounds. */
export function DayHeard({ shown: { day, line }, run: { ride }, largest }: DayHeardProps) {
  return (
    <div key={day.id} className="animate-meaning-in">
      <p className="text-ui-lead text-muted-foreground">{longDate(day.day)}</p>
      <h2 className={cn(answerClassName, "pt-1")}>{day.english}</h2>
      <div className="pt-5">
        <TalkWords line={line.spoken} ride={ride} largest={largest} hasMeanings />
      </div>
      {isShortAnswer(line) && (
        <p className="pt-4 text-ui-note text-balance text-muted-foreground">{shortAnswerWords}</p>
      )}
    </div>
  );
}

export interface MonthLineProps {
  month: MonthToHear;
  at: number | undefined;
  className: string;
}

/** How far the month is. */
export function MonthLine({ month: { name, days }, at = 0, className }: MonthLineProps) {
  return (
    <div
      role="progressbar"
      aria-label={`How far ${name} is`}
      aria-valuemin={0}
      aria-valuemax={days.length}
      aria-valuenow={at + 1}
      aria-valuetext={`Day ${at + 1} of ${days.length}`}
      className={cn("relative h-1.5 shrink-0", className)}
    >
      <div className="absolute inset-x-0 top-0.5 h-0.5 rounded-full bg-input" />
      <div
        className="absolute inset-0 origin-left rounded-full bg-foreground transition-[scale] duration-300 ease-settle motion-reduce:transition-none forced-colors:bg-[CanvasText]"
        style={{ scale: `${(at + 1) / days.length} 1` }}
      />
    </div>
  );
}

export interface MonthKeysProps {
  run: MonthRun;
}

export function MonthKeys({ run }: MonthKeysProps) {
  return (
    <ThreeKeys
      left={
        <SideButton icon="earlier" onPress={run.earlier}>
          Earlier day
        </SideButton>
      }
      right={
        <SideButton icon="later" onPress={run.later}>
          Later day
        </SideButton>
      }
    >
      <button
        type="button"
        aria-label={run.isRunning ? "Stop" : "Play"}
        onClick={run.toggle}
        className={roundClassName}
      >
        <PlayGlyph sounds={run.isRunning} className="size-12" />
      </button>
    </ThreeKeys>
  );
}

const none: readonly DiaryEntry[] = [];
