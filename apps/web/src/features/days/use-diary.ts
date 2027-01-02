import { useEffect, useSyncExternalStore } from "react";
import type { LocalDay } from "../old-lines/met-days.ts";
import type { Diary, DiaryNow } from "./diary.ts";

/** The diary, or `undefined` until the browser has taken the page over. */
export function useDiaryNow(diary: Diary): DiaryNow | undefined {
  useSeenAgain(diary);
  return useSyncExternalStore<DiaryNow | undefined>(diary.subscribe, diary.read, nobodys);
}

/** The day that it is for the Learner, also on a page that stayed open over night. `undefined` as `useDiaryNow` is. */
export function useLearnerDay(diary: Diary): LocalDay | undefined {
  useSeenAgain(diary);
  return useSyncExternalStore<LocalDay | undefined>(diary.subscribe, diary.today, nobodys);
}

function useSeenAgain(diary: Diary): void {
  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    for (const moment of ["storage", "pageshow", "focus"]) {
      window.addEventListener(moment, diary.refresh, { signal });
    }
    return () => listening.abort();
  }, [diary]);
}

function nobodys(): undefined {
  return undefined;
}
