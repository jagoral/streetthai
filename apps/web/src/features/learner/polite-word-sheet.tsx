import { Dialog } from "@base-ui/react/dialog";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  type BottomSheetContentProps,
} from "../../components/ui/bottom-sheet.tsx";
import { DesktopWindow } from "../../components/ui/desktop-window.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import {
  PoliteWordChoice,
  WhoSaysWhich,
  type PoliteWordChoiceProps,
} from "./polite-word-choice.tsx";

export interface PoliteWordSheetProps
  extends PoliteWordChoiceProps, Pick<BottomSheetContentProps, "finalFocus"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * The sheet of the polite word in Settings, opened from the menu of a page and with the phrase of that page. On a
 * desktop it is a window.
 */
export function PoliteWordSheet({
  open,
  onOpenChange,
  finalFocus,
  ...choice
}: PoliteWordSheetProps) {
  const isDesktop = useIsDesktop();
  if (isDesktop)
    return (
      <DesktopWindow
        open={open}
        onOpenChange={onOpenChange}
        finalFocus={finalFocus}
        className="px-2 pt-4 pb-5"
      >
        <div className="flex items-center justify-between gap-3 pr-1 pl-6">
          <Dialog.Title className="text-ui-heading">Polite word</Dialog.Title>
          <Dialog.Close aria-label="Close" className={cn(iconButtonClassName, "hover:bg-muted")}>
            <CloseIcon className="size-5.5" />
          </Dialog.Close>
        </div>
        <Dialog.Description className="px-6 pt-0.5 pb-5 text-ui-md text-muted-foreground">
          <WhoSaysWhich />
        </Dialog.Description>
        <PoliteWordChoice {...choice} />
      </DesktopWindow>
    );
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetContent finalFocus={finalFocus}>
        <BottomSheetHeader title="Polite word" />
        <BottomSheetDescription className="px-6 pb-5 text-ui-md">
          <WhoSaysWhich />
        </BottomSheetDescription>
        <PoliteWordChoice {...choice} />
      </BottomSheetContent>
    </BottomSheet>
  );
}
