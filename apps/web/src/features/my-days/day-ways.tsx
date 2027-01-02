import { Link, useRouteContext } from "@tanstack/react-router";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { cn } from "../../lib/utils.ts";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { mainPairClassName, otherPairClassName } from "./days-classes.ts";
import { dayTravel } from "./day-travel.ts";
import { fromDays, hearItName, openDayName, sayItName } from "./days-words.ts";
import { wayToDay } from "./diary-links.ts";
import { useMyDays } from "./my-days.ts";
import type { DayLines } from "./use-day-lines.ts";

export interface DayWaysProps {
  day: DiaryDay;
  entries: readonly DiaryEntry[];
  lineOf: DayLines["lineOf"];
}

/** The two ways into the day on top: to say it, and only to hear it. Without a line it only opens. */
export function DayWays({ day, entries, lineOf }: DayWaysProps) {
  const { audio, focusReturn, stage } = useRouteContext({ from: "__root__" });
  const neverSpeaks = useDeviceSwitch(useMyDays().switches.neverSpeak);
  const way = { ...wayToDay(entries, day), state: fromDays };
  const viewTransition = dayTravel(day.id);
  const open = useOpener(focusReturn, openerIn("days", `${day.id}/say`));
  const hear = useOpener(focusReturn, openerIn("days", `${day.id}/hear`));
  const hasLine = day.line !== undefined;
  return (
    <div className="flex flex-wrap gap-2.5 pt-3">
      <Link
        {...way}
        {...open}
        viewTransition={viewTransition}
        className={cn(mainPairClassName, "@max-[17.5rem]:w-full")}
      >
        {neverSpeaks || !hasLine ? openDayName : sayItName}
      </Link>
      {hasLine && (
        <Link
          {...way}
          ref={hear.ref}
          viewTransition={viewTransition}
          onClick={(event) => {
            hear.onClick(event);
            const url = lineOf(day.line)?.spoken.clip?.url;
            stage.playNext(day.id);
            if (url !== undefined) audio.prepare(url);
          }}
          className={cn(otherPairClassName, "@max-[17.5rem]:w-full")}
        >
          <PlayGlyph sounds={false} className="size-4.5" />
          {hearItName}
        </Link>
      )}
    </div>
  );
}
