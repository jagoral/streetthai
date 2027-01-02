import { useEffect, useMemo, useState } from "react";
import { diaryPage, type DiaryPage } from "../days/diary-page.ts";
import type { DiaryNow } from "../days/diary.ts";
import { useLearnerLines } from "../lines/use-learner-lines.tsx";
import type { LocalDay } from "../old-lines/met-days.ts";
import { useDiary, useMyDays, useToday } from "./my-days.ts";

/** What stands on *My days* now, for the phone and for the list of a laptop. */
export interface DaysPage {
  readonly page: DiaryPage;
  readonly now: DiaryNow;
  readonly today: LocalDay;
  /** Opens a month or a year in its place, or closes it again. */
  readonly toggle: (id: string) => void;
  readonly opened: ReadonlySet<string>;
}

/** It is `undefined` until the browser has taken the page over, because no server knows a diary. */
export function useDaysPage(): DaysPage | undefined {
  const days = useMyDays();
  const { diary, talksDone } = days;
  const now = useDiary();
  const today = useToday();
  const learned = useLearnerLines()?.learned.length;
  const { opened, toggle } = useOpened();
  const all = useMemo(() => {
    if (now === undefined || today === undefined || learned === undefined) return undefined;
    const talksHeld = talksDone.talksHeld();
    return {
      now,
      today,
      opened,
      toggle,
      page: diaryPage(now, { today, linesLearned: learned, talksHeld, opened }),
    };
  }, [learned, now, opened, talksDone, today, toggle]);
  const onTop = all?.page.state === "days" ? all.page.top?.entry.day : undefined;
  useEffect(() => {
    if (onTop !== undefined) diary.showedOnTop(onTop);
  }, [diary, onTop, today]);
  return all;
}

/** The months that are open. They stay open until the app closes, also for the way back that a phone has of its own. */
function useOpened(): Pick<DaysPage, "opened" | "toggle"> {
  const days = useMyDays();
  const [opened, setOpened] = useState(days.opened);
  return useMemo(
    () => ({
      opened,
      toggle(id) {
        const next = new Set(opened);
        if (!next.delete(id)) next.add(id);
        days.opened = next;
        setOpened(next);
      },
    }),
    [days, opened],
  );
}
