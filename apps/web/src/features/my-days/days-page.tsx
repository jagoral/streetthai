import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { longDate } from "../days/day-words.ts";
import type { FirstDayPage, WholePage } from "../days/diary-page.ts";
import { asksToKeepCopy, copyWords } from "../days/diary-words.ts";
import { PlaceHeader, PlacePage, placeLinkClassName } from "../three-places/place-parts.tsx";
import { where } from "../three-places/where.ts";
import { DayPicture } from "./day-picture.tsx";
import { useDayArrival } from "./day-travel.ts";
import { DayWays } from "./day-ways.tsx";
import { otherPairClassName } from "./days-classes.ts";
import { daysName, keepCopyName, onlyHere, startingLarge } from "./days-words.ts";
import { InAllPart } from "./in-all.tsx";
import { KeepCopySheet } from "./keep-copy-sheet.tsx";
import { MonthPart } from "./month-part.tsx";
import { NewsBar } from "./news-bar.tsx";
import { OpenCopyButton } from "./open-copy-button.tsx";
import { linesOfEntry } from "./copy-of-days.ts";
import { TalksBefore } from "./talk-rows.tsx";
import { useDayLines } from "./use-day-lines.ts";
import { useDaysPage, type DaysPage } from "./use-days-page.ts";
import { useClipsAhead } from "./use-clips-ahead.ts";
import { EmptyTable } from "./empty-table.tsx";
import { useDaysPhone, useMyDays } from "./my-days.ts";

/** *My days* on a phone: an old day, then everything that was told, the newest first. */
export function DaysOnPhone() {
  const days = useDaysPage();
  useDayArrival();
  return (
    <PlacePage>
      <div className="@container flex min-h-[calc(100dvh-var(--tab-clear)-env(safe-area-inset-top,0px))] flex-col">
        <PlaceHeader title={daysName} />
        {days !== undefined && <Body {...days} />}
      </div>
      <NewsBar className="inset-x-4 bottom-[calc(var(--tab-clear)-4px)]" />
    </PlacePage>
  );
}

function Body(days: DaysPage) {
  const { page } = days;
  switch (page.state) {
    case "empty":
      return <NothingYet />;
    case "came-along":
      return (
        <CameAlong>
          <InAllPart rows={page.inAll} />
        </CameAlong>
      );
    case "first-day":
      return <FirstDay entry={page.entry} days={days} />;
    case "days":
      return <Diary page={page} days={days} />;
    default:
      return page satisfies never;
  }
}

export interface CameAlongProps {
  /** The numbers, which a laptop has in its list. */
  children?: ReactNode;
}

/** For somebody who learned before there was a diary. */
export function CameAlong({ children }: CameAlongProps) {
  return (
    <div className="flex flex-col">
      <DayPicture name="days/market" className={largePictureClassName} />
      <WordsUnderPicture title="Your days begin with your next talk">
        What you learned before came along. Nothing is lost.
      </WordsUnderPicture>
      {children}
      <Link to={where.talk} className={cn(talkLinkClassName, "mt-5")}>
        Go to today’s talk
      </Link>
      <OpenCopyButton className={openCopyClassName} />
    </div>
  );
}

/** Before the first talk. */
export function NothingYet() {
  const { clock } = useDaysPhone();
  return (
    <div className="my-auto flex flex-col pb-6 compact:pb-3">
      <EmptyTable clock={clock} className={largePictureClassName} />
      <WordsUnderPicture title="No days here yet." aside="For once, it wasn’t the cat.">
        Tell somebody in your first talk what you did today. You’ll find it here afterwards.
      </WordsUnderPicture>
      <Link to={where.talk} className={cn(talkLinkClassName, "mt-5.5")}>
        Go to the first talk
      </Link>
      <OpenCopyButton className={openCopyClassName} />
    </div>
  );
}

interface WordsUnderPictureProps {
  title: string;
  /** What the picture says, right under the title. */
  aside?: string;
  children: string;
}

function WordsUnderPicture({ title, aside, children }: WordsUnderPictureProps) {
  return (
    <>
      <h2 className="pt-5 text-ui-xl text-balance">{title}</h2>
      {aside !== undefined && <p className="pt-1 text-ui-lead text-balance">{aside}</p>}
      <p className="pt-2 text-ui-lead text-balance text-muted-foreground">{children}</p>
    </>
  );
}

interface FirstDayProps {
  entry: FirstDayPage["entry"];
  days: DaysPage;
}

function FirstDay({ entry, days: { now } }: FirstDayProps) {
  const { lineOf } = useDayLines(linesOfEntry(entry));
  const { day, english, question, to, picture, id } = entry;
  return (
    <>
      <DayPicture
        name={picture}
        travels={id}
        className="h-75 w-full rounded-[26px] compact:h-55 @max-[17.5rem]:h-42"
      />
      <p className="pt-4 text-ui-note text-muted-foreground">
        {`${longDate(day)}, your first day here`}
      </p>
      {question !== undefined && (
        <p className="text-ui-lead text-muted-foreground">{`${startingLarge(to)}: “${question}”`}</p>
      )}
      <h2 className="text-ui-xl text-balance">{english}</h2>
      <DayWays day={entry} entries={now.entries} lineOf={lineOf} />
      <p className="pt-4.5 text-ui-note text-balance text-muted-foreground">
        {`You told ${to}. Whatever you tell stays here, and only on this phone.`}
      </p>
      <OpenCopyButton className={openCopyClassName} />
    </>
  );
}

interface DiaryProps {
  page: WholePage;
  days: DaysPage;
}

function Diary({ page, days }: DiaryProps) {
  const { now, today, opened, toggle } = days;
  const { diary } = useMyDays();
  const [isKeeping, setIsKeeping] = useState(false);
  const lines = useDayLines(now.entries.flatMap(linesOfEntry));
  useClipsAhead(now.entries, today, lines);
  const asks = asksToKeepCopy(now, { isOnLaptop: false });
  const { top, rows, inAll, talksBeforeThisPhone } = page;
  return (
    <>
      {top !== undefined && (
        <section aria-label={top.words.replace(/:$/, "")}>
          <DayPicture
            name={top.entry.picture}
            travels={top.entry.id}
            className="h-56 w-full rounded-[26px] compact:h-44 @max-[17.5rem]:h-42"
          />
          <p className="pt-3.5 text-ui-note text-muted-foreground">{top.words}</p>
          <h2 className="text-ui-xl text-balance">{top.entry.english}</h2>
          <DayWays day={top.entry} entries={now.entries} lineOf={lines.lineOf} />
        </section>
      )}
      {asks && (
        <section
          aria-label={keepCopyName}
          className="mt-5.5 rounded-[22px] bg-card px-4 pt-3.5 pb-1.5 text-card-foreground forced-colors:border"
        >
          <p className="text-ui-note text-balance">{onlyHere.phone}</p>
          <div className="flex flex-wrap gap-x-5.5">
            <button
              type="button"
              onClick={() => setIsKeeping(true)}
              className={cn(placeLinkClassName, "font-medium")}
            >
              {keepCopyName}
            </button>
            <button type="button" onClick={diary.saidNotNow} className={placeLinkClassName}>
              Not now
            </button>
          </div>
        </section>
      )}
      {rows.map((row) => (
        <MonthPart key={row.id} row={row} entries={now.entries} opened={opened} toggle={toggle} />
      ))}
      <InAllPart rows={inAll} />
      <TalksBefore talks={talksBeforeThisPhone} />
      {!asks && (
        <section aria-label={keepCopyName} className="pt-5.5 pb-4">
          <p className="text-ui-note text-balance">{onlyHere.phone}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2.5">
            <button
              type="button"
              onClick={() => setIsKeeping(true)}
              className={cn(otherPairClassName, "pl-5.5")}
            >
              {keepCopyName}
            </button>
            <p className="min-w-[8.125rem] flex-1 text-ui-sm text-muted-foreground">
              {copyWords(now, { today, isOnLaptop: false })}
            </p>
          </div>
        </section>
      )}
      <KeepCopySheet isOpen={isKeeping} onClose={() => setIsKeeping(false)} />
    </>
  );
}

const largePictureClassName = "h-60 w-full rounded-[26px] compact:h-45 @max-[17.5rem]:h-42";

const openCopyClassName = cn(placeLinkClassName, "mt-1.5 self-center");

const talkLinkClassName = cn(actionClassName, "bg-primary text-primary-foreground");
