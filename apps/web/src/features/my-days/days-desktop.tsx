import { useState, type ReactNode } from "react";
import { useOwnHash } from "../../lib/came-from.tsx";
import { ListStage } from "../../stage/list-stage.tsx";
import { StageFrame } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { dayAt } from "../days/day-address.ts";
import { isDay, type DiaryDay } from "../days/diary-entry.ts";
import { daysNextTo } from "../days/diary-page.ts";
import { dayIsGone } from "./day-page.tsx";
import { DayStage } from "./day-stage.tsx";
import { CameAlong, NothingYet } from "./days-page.tsx";
import { DaysPane } from "./days-pane.tsx";
import { linesOfEntry } from "./copy-of-days.ts";
import { HeldTalk, TalkIsGone, useHeldTalk } from "./held-page.tsx";
import { KeepCopySheet } from "./keep-copy-sheet.tsx";
import { MonthStage } from "./month-stage.tsx";
import { NewsBar } from "./news-bar.tsx";
import { DayPicture } from "./day-picture.tsx";
import { PeopleHeard, peopleTitle, usePeople } from "./people-page.tsx";
import { useClipsAhead } from "./use-clips-ahead.ts";
import { useDayLines } from "./use-day-lines.ts";
import { useGoToDay } from "./use-day-swipe.ts";
import { useDaysPage, type DaysPage } from "./use-days-page.ts";
import type { DiaryEntry } from "../days/diary-entry.ts";

/** *My days* on a laptop. The old day on top of the list stands on the stage. */
export function DaysOnDesktop() {
  const days = useDaysPage();
  return (
    <Frame days={days} open={days && firstDay(days)}>
      {days !== undefined && <FirstStage days={days} />}
    </Frame>
  );
}

/** The day of the address beside the list. */
export function DayOnDesktop() {
  const days = useDaysPage();
  const address = useOwnHash();
  const day = days && dayAt(days.now.entries, address);
  return (
    <Frame days={days} open={day}>
      {days !== undefined &&
        (day === undefined ? (
          <TextStage title={dayIsGone.title}>{dayIsGone.text}</TextStage>
        ) : (
          <DayStage key={day.id} day={day} entries={days.now.entries} />
        ))}
    </Frame>
  );
}

export function MonthOnDesktop() {
  const days = useDaysPage();
  const [shownId, setShownId] = useState<string>();
  return (
    <Frame days={days} openId={shownId}>
      <MonthStage onShow={setShownId} />
    </Frame>
  );
}

export function HeldOnDesktop() {
  const days = useDaysPage();
  const held = useHeldTalk();
  const shown = held?.shown;
  return (
    <Frame days={days} openId={held?.entry?.id}>
      <StageFrame key={shown?.talk}>
        {held !== undefined && (
          <div className="w-full max-w-190 pb-10 wrap-anywhere">
            {shown === undefined ? (
              <TalkIsGone held={held} heading="h2" />
            ) : (
              <>
                <DayPicture name={shown.picture} className="mt-2 mb-5 h-70 w-full rounded-[28px]" />
                <HeldTalk held={held} heading="h2" />
              </>
            )}
          </div>
        )}
      </StageFrame>
    </Frame>
  );
}

export function PeopleOnDesktop() {
  const days = useDaysPage();
  const people = usePeople();
  return (
    <Frame days={days} openId={undefined}>
      <StageFrame>
        {people !== undefined && (
          <div className="w-full max-w-190 pb-10 wrap-anywhere">
            <h2 className="text-ui-title text-balance">{peopleTitle(people.length)}</h2>
            <PeopleHeard people={people} />
          </div>
        )}
      </StageFrame>
    </Frame>
  );
}

interface FrameProps {
  days: DaysPage | undefined;
  /** The day on the stage, from which the arrow keys go on. */
  open?: DiaryDay | undefined;
  /** The entry on the stage, when it is no day that somebody can say. */
  openId?: string | undefined;
  children: ReactNode;
}

function Frame({ days, open, openId = open?.id, children }: FrameProps) {
  const entries = days?.now.entries ?? none;
  const go = useGoToDay(entries);
  const [isKeeping, setIsKeeping] = useState(false);
  const { earlier, later } = open === undefined ? {} : daysNextTo(entries, open.id);
  useClipsAhead(entries, days?.today, useDayLines(entries.flatMap(linesOfEntry)));
  useStageKeys({
    ArrowDown: earlier && (() => go(earlier)),
    ArrowUp: later && (() => go(later)),
  });
  return (
    <>
      <ListStage
        list={<DaysPane days={days} openId={openId} onKeepCopy={() => setIsKeeping(true)} />}
      >
        {children}
      </ListStage>
      <NewsBar className="bottom-8 left-1/2 w-100 -translate-x-1/2" />
      <KeepCopySheet isOpen={isKeeping} onClose={() => setIsKeeping(false)} />
    </>
  );
}

interface FirstStageProps {
  days: DaysPage;
}

function FirstStage({ days }: FirstStageProps) {
  const { page, now } = days;
  const first = firstDay(days);
  if (first !== undefined) return <DayStage key={first.id} day={first} entries={now.entries} />;
  return (
    <StageFrame>
      <div className="m-auto flex w-full max-w-100 flex-col pb-10">
        {page.state === "empty" ? <NothingYet /> : <CameAlong />}
      </div>
    </StageFrame>
  );
}

interface TextStageProps {
  title: string;
  children: string;
}

function TextStage({ title, children }: TextStageProps) {
  return (
    <StageFrame>
      <h2 className="text-ui-title text-balance">{title}</h2>
      <p className="pt-2 text-ui-lead text-muted-foreground">{children}</p>
    </StageFrame>
  );
}

/** The day that stands on the stage before somebody chose one. */
function firstDay({ page, now }: DaysPage): DiaryDay | undefined {
  if (page.state === "first-day") return page.entry;
  if (page.state !== "days") return undefined;
  return page.top?.entry ?? now.entries.find(isDay);
}

const none: readonly DiaryEntry[] = [];
