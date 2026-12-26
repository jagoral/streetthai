import type { GoodToKnow } from "@streetthai/content";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  BottomSheetTrigger,
} from "../../components/ui/bottom-sheet.tsx";
import type { LaterWindow } from "../../components/window-later.tsx";
import { inWholeNames } from "./in-whole-names.ts";

export interface GoodToKnowSheetProps extends LaterWindow {
  readonly note: GoodToKnow;
}

/** The note of `GoodToKnowRow`. */
export function GoodToKnowSheet({ note, trigger, open, onOpenChange }: GoodToKnowSheetProps) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetTrigger render={trigger} />
      <BottomSheetContent>
        <BottomSheetHeader title={note.title} />
        <BottomSheetDescription className="px-4 text-ui-lead text-pretty text-foreground @min-[320px]:px-6">
          {inWholeNames(note.text)}
        </BottomSheetDescription>
      </BottomSheetContent>
    </BottomSheet>
  );
}
