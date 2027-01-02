import { useEffect, useEffectEvent } from "react";
import type { DiaryEntry } from "../days/diary-entry.ts";
import { useDiaryNow } from "../days/use-diary.ts";
import type { DailyTalk } from "../talk-page/daily-talk.ts";
import type { Talk } from "../talk-page/use-talk.ts";
import type { FirstNow } from "./first-today.ts";
import { scenesAhead } from "./scenes-ahead.ts";

/**
 * Keeps what *Today* begins with next time: when something has changed, and as the app goes out of sight. Before the
 * first talk there is nothing to keep, because what is stored already tells it.
 */
export function useKeptScenes(
  { scenes, diary, length, lineMemory, spokenToday }: DailyTalk,
  talk: Talk | undefined,
  first?: FirstNow,
): void {
  const entries = useDiaryNow(diary)?.entries ?? nothingTold;
  const keepNow = useEffectEvent(() => {
    if (talk === undefined || (talk.nextEvening === 1 && talk.today.left === undefined)) return;
    const lines = { checked: lineMemory.read().checkedToday(), wasSpoken: spokenToday.has };
    scenes.keep(scenesAhead(talk, { length: length.read(), entries, first, lines }));
  });
  const isDone = talk?.moment?.kind === "done";
  useEffect(keepNow, [entries, first, isDone, talk?.today.state]);
  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    document.addEventListener("visibilitychange", () => document.hidden && keepNow(), { signal });
    window.addEventListener("pagehide", keepNow, { signal });
    return () => listening.abort();
  }, []);
}

const nothingTold: readonly DiaryEntry[] = [];
