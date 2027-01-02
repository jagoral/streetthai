import { useRouteContext } from "@tanstack/react-router";
import { useEffect } from "react";
import { savesData } from "../../lib/saves-data.ts";
import { daysEarlier } from "../days/day-words.ts";
import type { DiaryEntry } from "../days/diary-entry.ts";
import type { LocalDay } from "../old-lines/met-days.ts";
import { linesOfEntry } from "./copy-of-days.ts";
import type { DayLines } from "./use-day-lines.ts";

/**
 * Loads the recordings of the last sixty days one after another, the newest first, so that they sound without a signal.
 * They wait until the page stands and the day is known, and a phone that saves data loads none of them.
 */
export function useClipsAhead(
  entries: readonly DiaryEntry[],
  today: LocalDay | undefined,
  { lineOf }: Pick<DayLines, "lineOf">,
): void {
  const { audio, clock } = useRouteContext({ from: "__root__" });
  useEffect(() => {
    if (today === undefined) return;
    const first = daysEarlier(today, daysAhead);
    const urls = new Set(
      entries
        .filter(({ day }) => day > first)
        .flatMap(linesOfEntry)
        .flatMap((id) => lineOf(id)?.spoken.clip?.url ?? []),
    );
    let isGone = urls.size === 0 || savesData();
    const loadAll = async () => {
      if (isGone) return;
      await clock.sleep(waitForPage);
      for (const url of urls) {
        if (isGone) return;
        await audio.load(url);
      }
    };
    void loadAll();
    return () => {
      isGone = true;
    };
  }, [audio, clock, entries, lineOf, today]);
}

const daysAhead = 60;
const waitForPage = 1500;
