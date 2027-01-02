import { Toggle } from "../../components/ui/toggle.tsx";
import { useTapBeforeApp } from "../../lib/early-tap.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { edgePillClassName } from "../lines/edge-pill.ts";
import { Bookmark } from "../saved/bookmark.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";

export interface SavePillProps {
  save: PhraseSave;
  className?: string;
}

/** Save with its word. Both words have the same room, so that nothing moves. */
export function SavePill({ save, className }: SavePillProps) {
  const button = useTapBeforeApp(save.keep);
  return (
    <Toggle
      ref={button}
      aria-label="Save phrase"
      pressed={save.isSaved}
      onPressedChange={save.toggle}
      onMouseDown={keepFocus}
      className={cn(
        edgePillClassName,
        "pl-3 aria-pressed:bg-card aria-pressed:text-card-foreground aria-pressed:hover:bg-muted",
        className,
      )}
    >
      <Bookmark saved={save.isSaved} moves={save.moves} className="size-5" />
      <span className="grid text-left *:col-start-1 *:row-start-1">
        <span aria-hidden="true" className="invisible">
          Saved
        </span>
        <span>{save.isSaved ? "Saved" : "Save"}</span>
      </span>
    </Toggle>
  );
}
