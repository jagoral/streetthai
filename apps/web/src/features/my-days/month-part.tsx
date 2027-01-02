import { useEffect, useId, useRef, type ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import type { DiaryEntry } from "../days/diary-entry.ts";
import type { MonthOnPage, RowOnPage } from "../days/diary-page.ts";
import { placeLinkClassName } from "../three-places/place-parts.tsx";
import { DayTile, DiaryRow } from "./diary-row.tsx";
import { HearMonthLink } from "./hear-month-link.tsx";

export interface MonthPartProps {
  row: RowOnPage;
  entries: readonly DiaryEntry[];
  /** The months that somebody opened with a tap. Only these can be closed again. */
  opened: ReadonlySet<string>;
  toggle: (id: string) => void;
}

/** A month or a year of the diary on a phone, as open as `diaryPage` says. */
export function MonthPart({ row, entries, opened, toggle }: MonthPartProps) {
  if (row.kind === "month" && row.stands !== "closed")
    return <OpenMonth month={row} entries={entries} opened={opened} toggle={toggle} />;
  return <ClosedPart row={row} entries={entries} opened={opened} toggle={toggle} />;
}

interface OpenMonthProps extends Omit<MonthPartProps, "row"> {
  month: MonthOnPage;
}

function OpenMonth({ month, entries, opened, toggle }: OpenMonthProps) {
  const { id, name, stands, hidden } = month;
  const list = useRef<HTMLUListElement>(null);
  const shownBefore = useRef(month.entries.length);
  const count = month.entries.length;
  useEffect(() => {
    const before = shownBefore.current;
    shownBefore.current = count;
    if (count > before) list.current?.children[before]?.querySelector("a")?.focus();
  }, [count]);
  return (
    <Headed
      name={name}
      aside={month.canBeHeard && <HearMonthLink month={id} name={name} />}
      {...(opened.has(id) && stands === "whole" && { onToggle: () => toggle(id) })}
      isOpen
    >
      <ul ref={list}>
        {month.entries.map((entry) => (
          <DiaryRow key={entry.id} entry={entry} entries={entries} />
        ))}
      </ul>
      {hidden > 0 && (
        <button type="button" onClick={() => toggle(id)} className={cn(placeLinkClassName, "mt-1")}>
          {`All of ${name}`}
        </button>
      )}
    </Headed>
  );
}

function ClosedPart({ row, entries, opened, toggle }: MonthPartProps) {
  const isOpenYear = row.kind === "year" && row.months.length > 0;
  return (
    <Headed
      name={row.name}
      aside={
        row.kind === "month" &&
        row.canBeHeard && <HearMonthLink month={row.id} name={row.name} />
      }
      onToggle={() => toggle(row.id)}
      isOpen={isOpenYear}
    >
      {isOpenYear ? (
        row.months.map((month) => (
          <MonthPart key={month.id} row={month} entries={entries} opened={opened} toggle={toggle} />
        ))
      ) : (
        <ul className="grid grid-cols-4 gap-2 pt-2 @max-[17.5rem]:grid-cols-2">
          {row.pictures.map((day) => (
            <DayTile key={day.id} day={day} entries={entries} />
          ))}
        </ul>
      )}
    </Headed>
  );
}

interface HeadedProps {
  name: string;
  aside: ReactNode;
  isOpen: boolean;
  /** Without it the month stays as it is, and its name is no button. */
  onToggle?: () => void;
  children: ReactNode;
}

function Headed({ name, aside, isOpen, onToggle, children }: HeadedProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="pt-5.5">
      <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1.5 pb-1">
        <h2
          id={headingId}
          className="min-w-0 flex-1 text-[1.25rem]/[1.3] font-medium tracking-[-0.012em] @max-[17.5rem]:basis-full"
        >
          {onToggle === undefined ? (
            name
          ) : (
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={onToggle}
              className="-ml-2 flex min-h-11 items-center gap-1.5 rounded-full px-2 text-left touch-control transition-[scale] duration-120 ease-settle active:scale-98 motion-reduce:active:scale-100"
            >
              {name}
              <Chevron
                direction="down"
                className={cn("size-5.5 text-muted-foreground", isOpen && "rotate-180")}
              />
            </button>
          )}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
