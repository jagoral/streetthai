import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "../../lib/utils.ts";
import type { DaysNewsNow } from "./days-news.ts";
import { useMyDays } from "./my-days.ts";

export interface NewsBarProps {
  /** Where it stands on the screen. */
  className: string;
}

/** One sentence at the foot of *My days*, for six seconds. While somebody is on its button it waits. */
export function NewsBar({ className }: NewsBarProps) {
  const { news } = useMyDays();
  const now = useSyncExternalStore(news.subscribe, news.read, nothing);
  return (
    <div role="status" className={cn("fixed z-40", className)}>
      {now !== undefined && <Bar key={now.words} news={now} onOver={news.forget} />}
    </div>
  );
}

interface BarProps {
  news: DaysNewsNow;
  onOver: () => void;
}

function Bar({ news: { words, undo }, onOver }: BarProps) {
  const { clock } = useRouteContext({ from: "__root__" });
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const leaving = new AbortController();
    const { signal } = leaving;
    const wait = async (): Promise<void> => {
      await clock.sleep(timeToRead);
      if (signal.aborted) return;
      if (button.current?.matches(":focus-visible, :hover") === true) return wait();
      onOver();
    };
    void wait();
    return () => leaving.abort();
  }, [clock, onOver]);
  return (
    <div className="flex min-h-13 items-center gap-2 rounded-3xl bg-primary py-1 pr-2 pl-5 text-ui-note text-primary-foreground shadow-lg transition-[opacity,translate] duration-240 ease-settle motion-safe:starting:translate-y-3 motion-safe:starting:opacity-0">
      <span className="min-w-0 flex-1 py-1.5">{words}</span>
      {undo !== undefined && (
        <button
          ref={button}
          type="button"
          onClick={() => {
            undo();
            onOver();
          }}
          className="min-h-11 shrink-0 rounded-full px-3.5 font-medium underline underline-offset-4 touch-control outline-offset-[-4px] focus-visible:outline-primary-foreground"
        >
          Undo
        </button>
      )}
    </div>
  );
}

const timeToRead = 6000;

function nothing(): undefined {
  return undefined;
}
