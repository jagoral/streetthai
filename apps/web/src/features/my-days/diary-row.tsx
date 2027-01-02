import { Link, useRouteContext } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { dateAndMonth } from "../days/day-words.ts";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { rowWords } from "../days/diary-words.ts";
import { DayPicture } from "./day-picture.tsx";
import { dayTravel } from "./day-travel.ts";
import { fromDays } from "./days-words.ts";
import { wayToDay, wayToEntry } from "./diary-links.ts";

export interface DiaryRowProps {
  entry: DiaryEntry;
  /** The whole diary, which says how many things were told on that date. */
  entries: readonly DiaryEntry[];
}

/** One entry of the diary in the list of a phone. What opens has the same arrow, whatever it is. */
export function DiaryRow({ entry, entries }: DiaryRowProps) {
  const opener = useEntryOpener(entry);
  const { title, below } = rowWords(entry);
  const words = (
    <span className="min-w-0 flex-1">
      <span
        className={cn(
          "block font-medium text-balance",
          entry.kind === "real"
            ? "text-[1.375rem]/[1.27] tracking-[-0.012em]"
            : "text-[1.125rem]/[1.3] tracking-[-0.005em]",
        )}
      >
        {title}
      </span>
      <span className="block text-ui-sm text-pretty text-muted-foreground">{below}</span>
    </span>
  );
  const end = <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />;
  return (
    <li data-slot="diary-row" data-kind={entry.kind}>
      <Link
        {...wayToEntry(entries, entry)}
        state={fromDays}
        {...(entry.kind === "day" && { viewTransition: dayTravel(entry.id) })}
        {...opener}
        aria-label={entryName(entry)}
        className={cn(rowClassName, rowLooks[entry.kind])}
      >
        {entry.kind === "day" && (
          <DayPicture name={entry.picture} travels={entry.id} className="h-16 w-18 rounded-2xl" />
        )}
        {entry.kind === "talk" && (
          <DayPicture
            name={entry.picture}
            className="h-37.5 w-full basis-full rounded-3xl compact:h-34.5"
          />
        )}
        {words}
        {end}
      </Link>
    </li>
  );
}

/** What a screen reader says for a row: the words, then the date in full, and no quotes around the second sentence. */
export function entryName(entry: DiaryEntry): string {
  const { title } = rowWords(entry);
  return `${title}${/[.!?]$/.test(title) ? "" : "."} ${spokenBelow(entry)}`;
}

export interface DayTileProps {
  day: DiaryDay;
  entries: readonly DiaryEntry[];
}

/** One of the four days that stand for a closed month. */
export function DayTile({ day, entries }: DayTileProps) {
  const opener = useEntryOpener(day);
  return (
    <li className="min-w-0">
      <Link
        {...wayToDay(entries, day)}
        state={fromDays}
        resetScroll={false}
        viewTransition={dayTravel(day.id)}
        {...opener}
        className={cn(rowClassName, "block rounded-2xl")}
      >
        <DayPicture
          name={day.picture}
          travels={day.id}
          className="h-17 w-full rounded-2xl compact:h-15 @max-[17.5rem]:h-30"
        />
        <span className="block pt-1.25 text-center text-[min(0.8125rem,20px)]/[1.25] text-muted-foreground">
          {day.word}
          <span className="sr-only">{`, ${dateAndMonth(day.day)}`}</span>
        </span>
      </Link>
    </li>
  );
}

/** A way into an entry that takes the focus again when the Learner comes back. */
export function useEntryOpener({ id }: Pick<DiaryEntry, "id">) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  return useOpener(focusReturn, openerIn("days", id));
}

const rowClassName =
  "touch-control rounded-2xl transition-[scale,opacity] duration-120 ease-settle active:scale-98 motion-reduce:active:scale-100 motion-reduce:active:opacity-60";

const rowLooks = {
  day: "flex min-h-19.5 items-center gap-4 py-1.75",
  real: "my-2.25 flex items-center gap-3 rounded-[26px] rounded-bl-lg bg-card px-5 pt-4 pb-3.75 text-card-foreground forced-colors:border",
  talk: "flex flex-wrap items-center gap-3 rounded-3xl pt-3 pb-3.5",
} as const satisfies Readonly<Record<DiaryEntry["kind"], string>>;

function spokenBelow(entry: DiaryEntry): string {
  const date = dateAndMonth(entry.day);
  switch (entry.kind) {
    case "day":
      return entry.more === undefined ? `${date}.` : `${date}. ${entry.more.english}`;
    case "real":
      return `${entry.who}, for real${entry.caught === "word" ? ", one word you caught" : ""}, ${date}.`;
    case "talk":
      return `A whole talk${entry.isFromMemory ? " from memory" : ""}, ${date}.`;
    default:
      return entry satisfies never;
  }
}
