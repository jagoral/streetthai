import type { ContentCatalog } from "@streetthai/content";
import { useEffect, useState, type ComponentType } from "react";
import type { DailyTalk } from "../talk-page/daily-talk.ts";
import type { LateDailyTalk } from "../talk-page/late-daily-talk.ts";
import type { TodayOpenProps } from "./today-open.tsx";

export interface TodayParts {
  readonly TodayOpen: ComponentType<TodayOpenProps>;
  readonly dailyTalk: DailyTalk;
}

/**
 * The code of *Today* and the engine of the talks, once both are there. They load at once, and so do the lines that the page
 * asks for next. Nothing here suspends, because React shows a page that did only up to 0.3 s later.
 */
export function useTodayParts(
  openTalk: LateDailyTalk,
  content: Pick<ContentCatalog, "loadTalkLines" | "loadLists">,
): TodayParts | undefined {
  const [parts, setParts] = useState<TodayParts>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let isCurrent = true;
    content.loadTalkLines([]).catch(() => undefined);
    content.loadLists().catch(() => undefined);
    Promise.all([import("./today-open.tsx"), openTalk()]).then(
      ([{ TodayOpen }, dailyTalk]) => isCurrent && setParts({ TodayOpen, dailyTalk }),
      (reason: unknown) => isCurrent && setError(reason),
    );
    return () => {
      isCurrent = false;
    };
  }, [content, openTalk]);
  if (error !== undefined) throw error;
  return parts;
}
