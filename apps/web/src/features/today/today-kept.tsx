import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { useHere } from "../../lib/came-from.tsx";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { DayPicture } from "../my-days/day-picture.tsx";
import { wayToEntry } from "../my-days/diary-links.ts";

export interface ToldTodayProps {
  told: DiaryDay;
  entries: readonly DiaryEntry[];
}

/** What the Learner told today, so that they see where it went. */
export function ToldToday({ told, entries }: ToldTodayProps) {
  return (
    <WayIn
      entry={told}
      entries={entries}
      className="flex min-h-14 items-center gap-3.5 compact:min-h-11 rounded-2xl touch-control transition-[scale] duration-120 ease-settle active:scale-98 motion-reduce:active:scale-100"
    >
      <DayPicture
        name={told.picture}
        travels={told.id}
        className="size-14 rounded-2xl compact:size-11"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-ui-lead font-medium">{told.english}</span>
        <span className="block text-ui-sm text-muted-foreground">Now in My days</span>
      </span>
      <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />
    </WayIn>
  );
}

export interface KeptThingProps {
  entry: DiaryEntry;
  entries: readonly DiaryEntry[];
  children: string;
}

/** The way to the banana of the first evening, or to a whole talk. It stands on the picture. */
export function KeptThing({ entry, entries, children }: KeptThingProps) {
  return (
    <WayIn
      entry={entry}
      entries={entries}
      className="absolute bottom-3 left-[max(16px,env(safe-area-inset-left,0px))] flex min-h-11 items-center rounded-2xl bg-card px-3.5 py-2 text-ui-sm font-medium text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
    >
      {children}
    </WayIn>
  );
}

interface WayInProps {
  entry: DiaryEntry;
  entries: readonly DiaryEntry[];
  className: string;
  children: ReactNode;
}

function WayIn({ entry, entries, className, children }: WayInProps) {
  return (
    <Link {...wayToEntry(entries, entry)} state={useHere("Today")} className={className}>
      {children}
    </Link>
  );
}
