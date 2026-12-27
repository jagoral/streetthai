import { politeWords, type Voice } from "@streetthai/content";
import { useLate } from "../../lib/use-late.ts";
import type { PoliteWordSheetProps } from "./polite-word-sheet.tsx";

export interface ChangePoliteWordProps extends PoliteWordSheetProps {
  /** Whether the menu with `PoliteWordInMenu` is open, so that the sheet is there before a tap on that row. */
  isNear: boolean;
}

/**
 * The quiet way to another polite word: the sheet that a menu opens with its row `PoliteWordInMenu`. Its code
 * loads with the menu.
 */
export function ChangePoliteWord({ isNear, ...sheet }: ChangePoliteWordProps) {
  const Sheet = useLate(loadSheet, isNear || sheet.open);
  return Sheet === undefined ? null : <Sheet {...sheet} />;
}

export interface PoliteWordInMenuProps {
  voice: Voice;
}

/** What the row of the polite word says in every menu. */
export function PoliteWordInMenu({ voice }: PoliteWordInMenuProps) {
  return (
    <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
      <span>Polite word</span>{" "}
      <span className="font-sound text-ui-md font-semibold text-muted-foreground">
        {politeWords[voice].syllable.soundSpelling}
      </span>
    </span>
  );
}

const loadSheet = () => import("./polite-word-sheet.tsx").then((part) => part.PoliteWordSheet);
