import type { ReactNode } from "react";
import { actionClassName } from "../../components/action-class.ts";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetTitle,
} from "../../components/ui/bottom-sheet.tsx";
import { cn } from "../../lib/utils.ts";

export interface PlainSheetProps {
  title: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
}

/** A sheet that only tells something, with "All right" at its end. */
export function PlainSheet({ title, isOpen, onOpenChange, children }: PlainSheetProps) {
  return (
    <BottomSheet open={isOpen} onOpenChange={onOpenChange}>
      <BottomSheetContent>
        <div className="px-6 pt-1">
          <BottomSheetTitle className="pb-3 text-ui-lg">{title}</BottomSheetTitle>
          {children}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={cn(actionClassName, "mt-5 mb-4 w-full bg-primary text-primary-foreground")}
          >
            All right
          </button>
        </div>
      </BottomSheetContent>
    </BottomSheet>
  );
}
