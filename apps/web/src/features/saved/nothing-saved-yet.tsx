import { cn } from "../../lib/utils.ts";
import { EmptyBookmark } from "./empty-bookmark.tsx";
import { nothingSavedTitle } from "./saved-words.ts";

export interface NothingSavedYetProps {
  /** How to save a phrase here. */
  help: string;
  className?: string;
}

/** What an empty Saved shows in place of its rows. */
export function NothingSavedYet({ help, className }: NothingSavedYetProps) {
  return (
    <div className={cn("flex flex-col items-center gap-7 text-center", className)}>
      <EmptyBookmark />
      <div className="flex max-w-57.5 flex-col gap-1 text-ui-lead">
        <p className="font-medium">{nothingSavedTitle}</p>
        <p className="text-muted-foreground">{help}</p>
      </div>
    </div>
  );
}
