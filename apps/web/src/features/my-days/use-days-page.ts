import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { diaryPage, type DiaryPage } from "../days/diary-page.ts";
import type { DiaryNow } from "../days/diary.ts";
import { useLearnerLines } from "../lines/use-learner-lines.tsx";
import type { LocalDay } from "../old-lines/met-days.ts";
import { useDiary, useMyDays } from "./my-days.ts";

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
  const learned = useLearnerLines()?.learned.length;
  const { opened, toggle } = useOpened();
  const all = useMemo(() => {
    if (now === undefined || learned === undefined) return undefined;
    const today = diary.today();
    const talksHeld = talksDone.talksHeld();
    return {
      now,
      today,
      opened,
      toggle,
      page: diaryPage(now, { today, linesLearned: learned, talksHeld, opened }),
    };
  }, [diary, learned, now, opened, talksDone, toggle]);
  const onTop = all?.page.state === "days" ? all.page.top?.entry.day : undefined;
  useEffect(() => {
    if (onTop !== undefined) diary.showedOnTop(onTop);
  }, [diary, onTop]);
  return all;
}

/** The months that are open. They stay open for the way back from a day, and a new visit begins with all closed. */
function useOpened(): Pick<DaysPage, "opened" | "toggle"> {
  const days = useMyDays();
  const router = useRouter();
  const [opened, setOpened] = useState<ReadonlySet<string>>(() =>
    router.state.location.state.isWayBack === true ? days.opened : new Set(),
  );
  useEffect(() => {
    days.opened = opened;
  }, [days, opened]);
  return useMemo(
    () => ({
      opened,
      toggle: (id) =>
        setOpened((before) => {
          const next = new Set(before);
          if (!next.delete(id)) next.add(id);
          return next;
        }),
    }),
    [opened],
  );
}
