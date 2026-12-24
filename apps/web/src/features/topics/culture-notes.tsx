import type { CultureNote } from "@streetthai/content";
import { useId, useState } from "react";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";

export interface CultureNotesProps {
  /** Only notes that a native speaker confirmed. */
  notes: readonly CultureNote[];
  className?: string;
}

/** The culture notes of a Topic. Each opens in its place, and closes the one that was open. */
export function CultureNotes({ notes, className }: CultureNotesProps) {
  const [open, setOpen] = useState<string | undefined>(undefined);
  if (notes.length === 0) return null;
  return (
    <div data-slot="culture-notes" className={cn("grid items-start gap-2", className)}>
      {notes.map((note) => (
        <Note
          key={note.title}
          note={note}
          isOpen={open === note.title}
          onToggle={() => setOpen(open === note.title ? undefined : note.title)}
        />
      ))}
    </div>
  );
}

interface NoteProps {
  note: CultureNote;
  isOpen: boolean;
  onToggle: () => void;
}

function Note({ note: { title, text }, isOpen, onToggle }: NoteProps) {
  const textId = useId();
  return (
    <div className="overflow-hidden rounded-[1.25rem] bg-card text-card-foreground">
      <h2>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={textId}
          onMouseDown={keepFocus}
          onClick={onToggle}
          className={cn(
            "flex min-h-13 w-full items-center gap-3 rounded-[1.25rem] py-2 pr-2.5 pl-4 text-left text-ui-lead transition-colors duration-120 ease-settle select-none -outline-offset-2 active:bg-tab-pill",
            isOpen ? "rounded-b-none" : "hover:bg-muted/60",
          )}
        >
          <span className="min-w-0 flex-1">{title}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className={cn(
              "size-5.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-settle motion-reduce:transition-none",
              isOpen && "rotate-180",
            )}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 10l5 5 5-5" />
          </svg>
        </button>
      </h2>
      <div
        id={textId}
        inert={!isOpen}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-settle motion-reduce:transition-none",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <p className="min-h-0 overflow-hidden px-4 text-ui-md leading-6">
          <span className="block pb-4">{text}</span>
        </p>
      </div>
    </div>
  );
}
