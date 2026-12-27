import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  type BottomSheetContentProps,
} from "../../components/ui/bottom-sheet.tsx";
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

/** The sheet of the polite word in Settings, opened from the menu of a page and with the phrase of that page. */
export function PoliteWordSheet({
  open,
  onOpenChange,
  finalFocus,
  ...choice
}: PoliteWordSheetProps) {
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
