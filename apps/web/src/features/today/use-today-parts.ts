import type { ContentCatalog } from "@streetthai/content";
import { useEffect, useState, type ComponentType } from "react";
import type { DailyTalk } from "../talk-page/daily-talk.ts";
import type { LateDailyTalk } from "../talk-page/late-daily-talk.ts";
import { loadParts } from "../street-pictures/drawing.tsx";
import { firstFiles } from "./first-files.ts";
import type { FirstScene } from "./first-scene.ts";
import type { TodayOpenProps } from "./today-open.tsx";

export interface TodayParts {
  readonly TodayOpen: ComponentType<TodayOpenProps>;
  readonly dailyTalk: DailyTalk;
}

/**
 * The code of *Today* and the engine of the talks, once both are there. They load at once, and so do the lines that the page
 * asks for next. The picture comes along, because WebKit would show a moment without it. Nothing here suspends, because React shows a page that did only up to 0.3 s later.
 */
export function useTodayParts(
  openTalk: LateDailyTalk,
  content: Pick<ContentCatalog, "loadTalkLines" | "loadLists">,
  scene: FirstScene,
): TodayParts | undefined {
  const [parts, setParts] = useState<TodayParts>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let isCurrent = true;
    content.loadTalkLines([]).catch(() => undefined);
    content.loadLists().catch(() => undefined);
    const drawings = scene.files.map((name) => loadParts(firstFiles[name] ?? ""));
    Promise.all([loadTodayOpen(), openTalk(), Promise.allSettled(drawings)]).then(
      ([TodayOpen, dailyTalk]) => isCurrent && setParts({ TodayOpen, dailyTalk }),
      (reason: unknown) => isCurrent && setError(reason),
    );
    return () => {
      isCurrent = false;
    };
  }, [content, openTalk, scene]);
  if (error !== undefined) throw error;
  return parts;
}

// PLATFORM: vite@8 resolves an import to nothing when the app has taken its `vite:preloadError`. This fails then.
const loadTodayOpen = async () => (await import("./today-open.tsx")).TodayOpen;
