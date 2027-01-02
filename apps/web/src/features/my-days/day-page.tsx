import type { TalkLine } from "@streetthai/content";
import { Link, useRouteContext } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { MoreSign } from "../../components/more-sign.tsx";
import { useOwnHash, useWayBack } from "../../lib/came-from.tsx";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { cn } from "../../lib/utils.ts";
import { dayAt } from "../days/day-address.ts";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { daysNextTo, type DaysNextTo } from "../days/diary-page.ts";
import { PlacePage, WayBack } from "../three-places/place-parts.tsx";
import { ChangeDay } from "./change-day.tsx";
import { linesOfEntry } from "./copy-of-days.ts";
import { DayBody, OwnWordOnly } from "./day-body.tsx";
import { DayKeys } from "./day-keys.tsx";
import { DayPicture } from "./day-picture.tsx";
import { dayTravel, useDayArrival } from "./day-travel.ts";
import { DayWordsOver } from "./day-words-over.tsx";
import { knobClassName } from "./days-classes.ts";
import { toDays } from "./days-words.ts";
import { wayToDay } from "./diary-links.ts";
import { useDaysPhone, useDiary, useMyDays } from "./my-days.ts";
import { useDayLines, type DayLines } from "./use-day-lines.ts";
import { useDayRun, useTellVoice, useVoiceOfPage, type DayVoice } from "./use-day-run.ts";
import { WaveAfterVoice } from "./wave-after-voice.tsx";
import { useDaySwipe, useGoToDay } from "./use-day-swipe.ts";

/** One day on a phone. Its address says which one. */
export function DayOnPhone() {
  const entries = useDiary()?.entries;
  const address = useOwnHash();
  const day = entries && dayAt(entries, address);
  useDayArrival();
  const lines = useDayLines(day === undefined ? [] : linesOfEntry(day));
  if (entries === undefined) return <PlacePage>{null}</PlacePage>;
  if (day === undefined) return <DayIsGone />;
  return <OpenDay key={day.id} day={day} entries={entries} lines={lines} />;
}

/** An address of a day that was taken out, or that is of another phone. */
export const dayIsGone = {
  title: "This day is not here",
  text: "It was taken out, or it was told somewhere else.",
} as const;

function DayIsGone() {
  return (
    <PlacePage>
      <WayBack to={toDays} />
      <h1 tabIndex={-1} className="pt-2 text-ui-xl text-balance outline-none">
        {dayIsGone.title}
      </h1>
      <p className="pt-2 text-ui-lead text-muted-foreground">{dayIsGone.text}</p>
    </PlacePage>
  );
}

interface OpenDayProps {
  day: DiaryDay;
  entries: readonly DiaryEntry[];
  lines: DayLines;
}

/** The picture from edge to edge with the ways out on it, the words, and the keys at the thumb. */
function OpenDay({ day, entries, lines }: OpenDayProps) {
  const near = daysNextTo(entries, day.id);
  const go = useGoToDay(entries);
  const moved = useRef<HTMLDivElement>(null);
  const [isChanging, setIsChanging] = useState(false);
  const [heard, setHeard] = useState<DayVoice>("nothing");
  const line = lines.lineOf(day.line);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <main className="@container bg-background text-foreground wrap-anywhere">
      <div
        {...useDaySwipe(moved, near, go)}
        className="h-dvh touch-pan-y overflow-hidden @max-[17.5rem]:h-auto @max-[17.5rem]:overflow-visible"
      >
        <div
          ref={moved}
          data-slot="day-moved"
          className="group/day flex h-full flex-col transition-[translate] duration-300 ease-settle motion-reduce:transition-none @max-[17.5rem]:h-auto @max-[17.5rem]:min-h-dvh"
        >
          <DayTop
            day={day}
            entries={entries}
            near={near}
            heard={heard}
            onChange={() => setIsChanging(true)}
          />
          {line === undefined ? (
            <DayMiddle>
              <DayWordsOver day={day} heading="h1" />
              {!lines.isWaiting && (
                <div className="pt-3.5">
                  <OwnWordOnly day={day} />
                </div>
              )}
            </DayMiddle>
          ) : (
            <SayDay key={line.id} day={day} lineOf={lines.lineOf} line={line} onVoice={setHeard} />
          )}
        </div>
      </div>
      <ChangeDay day={day} isOpen={isChanging} onClose={() => setIsChanging(false)} />
    </main>
  );
}

interface SayDayProps extends Pick<DayLines, "lineOf"> {
  day: DiaryDay;
  line: TalkLine;
  onVoice: (heard: DayVoice) => void;
}

function SayDay({ day, line, lineOf, onVoice }: SayDayProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const [isHeardAtOnce] = useState(() => stage.takePlay(day.id));
  const { voice, isLoud } = useVoiceOfPage();
  const { diary, openedDays, switches } = useMyDays();
  const neverSpeaks = useDeviceSwitch(switches.neverSpeak);
  const [hasHint] = useState(() => openedDays.open(diary.today()));
  const run = useDayRun({ line, voice, isHeardAtOnce });
  useTellVoice(run, isLoud, onVoice);
  const hasThai = run.isOpen || run.firstWord !== undefined;
  return (
    <>
      <DayMiddle hasThai={hasThai}>
        <DayWordsOver day={day} heading="h1" />
        <div className={hasThai ? "pt-4.5" : "pt-3.5"}>
          <DayBody
            day={day}
            line={line}
            run={run}
            voice={voice}
            lineOf={lineOf}
            hasHint={hasHint}
            neverSpeaks={neverSpeaks}
            largest={40}
          />
        </div>
      </DayMiddle>
      <DayKeys
        line={line.spoken}
        run={run}
        neverSpeaks={neverSpeaks}
        clock={voice.clock}
        hasHint={hasHint}
      />
    </>
  );
}

interface DayMiddleProps {
  /** The line stands there, or its first word, so the picture gives room. */
  hasThai?: boolean;
  children: ReactNode;
}

function DayMiddle({ hasThai = false, children }: DayMiddleProps) {
  return (
    <div
      data-ride-scroller=""
      data-open={hasThai ? "" : undefined}
      className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain px-6 pt-4.5 pb-3 @max-[17.5rem]:flex-none @max-[17.5rem]:overflow-visible"
    >
      <div className={cn("shrink-0", !hasThai && "my-auto @max-[17.5rem]:my-0")}>{children}</div>
    </div>
  );
}

interface DayTopProps {
  day: DiaryDay;
  entries: readonly DiaryEntry[];
  near: DaysNextTo;
  heard: DayVoice;
  onChange: () => void;
}

/** It gives room to the line as soon as that stands there. On a low phone the two arrows then go up to the other keys. */
function DayTop({ day, entries, near, heard, onChange }: DayTopProps) {
  const { clock } = useDaysPhone();
  const back = useWayBack(toDays);
  return (
    <div
      data-slot="day-top"
      className="relative h-74.75 shrink-0 compact:h-44 group-has-data-open/day:h-59.75 compact:group-has-data-open/day:h-[calc(72px+env(safe-area-inset-top,0px))] @max-[17.5rem]:h-42!"
    >
      <DayPicture name={day.picture} travels={day.id} isBesideKeys className="size-full" />
      <WaveAfterVoice name={day.picture} isBesideKeys heard={heard} clock={clock} />
      <div className="absolute inset-x-4 top-[calc(14px+env(safe-area-inset-top,0px))] flex justify-between">
        <Link
          {...back.link}
          viewTransition={dayTravel(day.id)}
          aria-label={`Back to ${back.name}`}
          className={knobClassName}
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
        <button
          type="button"
          aria-label="Change this day"
          onClick={onChange}
          className={knobClassName}
        >
          <MoreSign className="size-5.5" />
        </button>
      </div>
      <div className="absolute inset-x-4 bottom-3.5 flex justify-between gap-2 compact:group-has-data-open/day:inset-x-auto compact:group-has-data-open/day:right-17">
        <NearDay day={near.earlier} entries={entries} name="Earlier day" />
        <NearDay day={near.later} entries={entries} name="Later day" />
      </div>
    </div>
  );
}

interface NearDayProps {
  day: DiaryDay | undefined;
  entries: readonly DiaryEntry[];
  name: "Earlier day" | "Later day";
}

function NearDay({ day, entries, name }: NearDayProps) {
  if (day === undefined) return <span />;
  return (
    <Link
      {...wayToDay(entries, day)}
      replace
      resetScroll={false}
      aria-label={name}
      className={knobClassName}
    >
      <Chevron direction={name === "Earlier day" ? "back" : "forward"} className="size-5.5" />
    </Link>
  );
}
