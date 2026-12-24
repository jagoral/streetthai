import { useRef, useState } from "react";
import type { LegalSection } from "../legal/legal-document.ts";
import { cn } from "../lib/utils.ts";
import { iconButtonClassName } from "./action-class.ts";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTrigger,
} from "./ui/bottom-sheet.tsx";

export interface LegalContentsSheetProps {
  sections: readonly LegalSection[];
  /** The id of the section being read, which the ball marks. */
  current: string | undefined;
}

/**
 * The contents of a legal page on a phone: an icon in the top bar opens the list of sections in a sheet.
 * A tap on one closes the sheet, moves to its heading and gives it the focus.
 */
export function LegalContentsSheet({ sections, current }: LegalContentsSheetProps) {
  const [open, setOpen] = useState(false);
  const picked = useRef<string | undefined>(undefined);

  function changeOpen(next: boolean) {
    if (next) picked.current = undefined;
    setOpen(next);
  }

  function moveToPicked(isOpen: boolean) {
    if (!isOpen && picked.current !== undefined) window.location.hash = picked.current;
  }

  return (
    <BottomSheet open={open} onOpenChange={changeOpen} onOpenChangeComplete={moveToPicked}>
      <BottomSheetTrigger aria-label="On this page" className={iconButtonClassName}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        >
          <path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />
        </svg>
      </BottomSheetTrigger>
      <BottomSheetContent
        finalFocus={() =>
          picked.current === undefined ? true : document.getElementById(picked.current)
        }
      >
        <BottomSheetHeader title="On this page" />
        <ol className="flex flex-col px-3">
          {sections.map(({ id, title }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={id === current ? "true" : undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  picked.current = id;
                  setOpen(false);
                }}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-3xl px-3 py-2.5 text-ui-md touch-control transition-colors duration-120 ease-settle active:bg-muted",
                  id === current && "font-medium",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-3.5 shrink-0 rounded-full",
                    id === current && "bg-foreground",
                  )}
                />
                <span className="min-w-0 flex-1">{title}</span>
              </a>
            </li>
          ))}
        </ol>
      </BottomSheetContent>
    </BottomSheet>
  );
}
