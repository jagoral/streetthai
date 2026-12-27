import { Tick } from "../../components/tick.tsx";
import { asTitle } from "../../lib/as-title.ts";

export interface OpenedTitleProps {
  meaning: string;
  /** Whether the phrase is done. */
  isOpened: boolean;
}

/** What a phrase means, with a tick behind its last word once it is done. */
export function OpenedTitle({ meaning, isOpened }: OpenedTitleProps) {
  const title = asTitle(meaning);
  if (!isOpened) return title;
  const start = title.lastIndexOf(" ") + 1;
  return (
    <>
      {title.slice(0, start)}
      <span className="inline-flex max-w-full items-center gap-1.5">
        <span className="min-w-0">{title.slice(start)}</span>
        <Tick className="size-4.5 shrink-0" />
      </span>
    </>
  );
}

/** What a screen reader says for a phrase: its meaning, and whether it is done. */
export function openedName(meaning: string, isOpened: boolean): string {
  if (!isOpened) return meaning;
  return `${/[.!?]$/.test(meaning) ? meaning : `${meaning}.`} Done before.`;
}
