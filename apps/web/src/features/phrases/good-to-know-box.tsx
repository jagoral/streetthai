import type { GoodToKnow } from "@streetthai/content";
import type { RefObject } from "react";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../../components/ui/popover.tsx";
import type { LaterWindow } from "../../components/window-later.tsx";
import { cn } from "../../lib/utils.ts";
import { inWholeNames } from "./in-whole-names.ts";

export interface GoodToKnowBoxProps extends LaterWindow {
  readonly note: GoodToKnow;
  /** Whether it covers `anchor`, or else opens above it. */
  readonly isOver: boolean;
  readonly anchor: RefObject<HTMLElement | null>;
}

/** The note of `GoodToKnowLine`. */
export function GoodToKnowBox({
  note: { title, text },
  isOver,
  anchor,
  trigger,
  open,
  onOpenChange,
}: GoodToKnowBoxProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger render={trigger} />
      <PopoverContent
        anchor={anchor}
        {...(isOver ? { sideOffset: ({ anchor: covered }) => -covered.height } : {})}
        className={cn(
          "flex max-h-(--available-height) flex-col overflow-y-auto pt-2 pr-3",
          isOver ? "min-h-(--anchor-height) w-(--anchor-width)" : "w-142 max-w-(--available-width)",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <PopoverTitle className="text-ui-lead-lg font-medium">{title}</PopoverTitle>
          <PopoverClose aria-label="Close" className={cn(iconButtonClassName, "hover:bg-muted")}>
            <CloseIcon className="size-5" />
          </PopoverClose>
        </div>
        <p className="max-w-160 pr-3 text-ui-lead-lg leading-7 text-pretty">{inWholeNames(text)}</p>
      </PopoverContent>
    </Popover>
  );
}
