import { useState } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { LineRow } from "../lines/line-row.tsx";
import { useRowLines } from "../lines/use-row-lines.ts";
import type { Gain } from "./gain.ts";
import { usesOfLines } from "./line-uses.ts";
import { PlainSheet } from "./plain-sheet.tsx";

/** The line that somebody takes with them from today: when it helps, and the line to hear or to show. */
export function GainCard({ title, line, use, more, moreTitle }: Gain) {
  const [isOpen, setIsOpen] = useState(false);
  const { lineOf } = useRowLines([line, ...more]);
  const row = lineOf(line);
  const others = more.flatMap((id) => lineOf(id) ?? []);
  return (
    <section
      data-slot="gain"
      aria-label={title ?? use}
      className="rounded-3xl bg-card px-4 pt-2.5 pb-1 text-card-foreground compact:pt-2 compact:pb-0"
    >
      {(use !== undefined || more.length > 0) && (
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <p className="min-w-32 flex-1 text-ui-note text-muted-foreground">{use}</p>
          {more.length > 0 && (
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="-mt-3 -mr-1.5 -mb-3 flex min-h-11 shrink-0 items-center gap-0.5 text-ui-note font-medium touch-control transition-opacity duration-120 ease-settle active:opacity-60"
            >
              {more.length === 1 ? "1 more line" : `${more.length} more lines`}
              <Chevron direction="forward" className="size-4.5" />
            </button>
          )}
        </div>
      )}
      <ul className="min-h-15.5">
        {row !== undefined && <LineRow line={row} from="Today" hasPage={false} />}
      </ul>
      <PlainSheet title={moreTitle} isOpen={isOpen} onOpenChange={setIsOpen}>
        <ul className="divide-y divide-border">
          {others.map((one) => (
            <li key={one.id} className="pt-2">
              {usesOfLines[one.id] !== undefined && (
                <p className="text-ui-note text-muted-foreground">{usesOfLines[one.id]}</p>
              )}
              <ul>
                <LineRow line={one} from="Today" hasPage={false} preload={false} />
              </ul>
            </li>
          ))}
        </ul>
      </PlainSheet>
    </section>
  );
}
