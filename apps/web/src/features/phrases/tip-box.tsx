import type { ReactNode, RefObject } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../../components/ui/popover.tsx";
import type { LaterWindow } from "../../components/window-later.tsx";

export interface TipBoxProps extends LaterWindow {
  /** What it opens above. */
  readonly anchor: RefObject<HTMLElement | null>;
  readonly tip: string;
  /** Stands under the Tip. */
  readonly children: ReactNode;
}

/** The Tip of an open phrase, in a window too narrow to show it beside Play. */
export function TipBox({ anchor, tip, children, trigger, open, onOpenChange }: TipBoxProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger render={trigger} />
      <PopoverContent
        data-stage-keys=""
        anchor={anchor}
        className="flex min-h-32.5 w-142 flex-col gap-1.5"
      >
        <PopoverTitle className="text-ui-sm text-muted-foreground">Tip</PopoverTitle>
        <p className="text-ui-lead">{tip}</p>
        {children}
      </PopoverContent>
    </Popover>
  );
}
