import type { ReactNode } from "react";
import { cn } from "../lib/utils.ts";
import { CloseIcon } from "./close-icon.tsx";
import { SheetClose, SheetContent, SheetTitle, type SheetContentProps } from "./ui/sheet.tsx";

export interface BottomSheetContentProps extends Pick<SheetContentProps, "finalFocus"> {
  children: ReactNode;
}

/** A sheet from the bottom of a phone screen, under a grabber. Long content scrolls inside it. */
export function BottomSheetContent({ children, finalFocus }: BottomSheetContentProps) {
  return (
    <SheetContent
      side="bottom"
      showCloseButton={false}
      finalFocus={finalFocus}
      className="mx-auto max-h-full w-full max-w-140 gap-0 overflow-y-auto overscroll-contain rounded-t-4xl pb-[max(40px,env(safe-area-inset-bottom,0px))] wrap-anywhere data-[side=bottom]:border-t-0"
    >
      <div aria-hidden="true" className="flex h-7 shrink-0 items-center justify-center">
        <div className="h-1.25 w-10 rounded-full bg-input" />
      </div>
      {children}
    </SheetContent>
  );
}

export interface BottomSheetHeaderProps {
  title: string;
}

/** The title of a bottom sheet, with Close at its right. */
export function BottomSheetHeader({ title }: BottomSheetHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3 pt-1 pr-3 pb-2 pl-6">
      <SheetTitle className="text-ui-lg">{title}</SheetTitle>
      <BottomSheetClose />
    </div>
  );
}

export interface BottomSheetCloseProps {
  className?: string;
}

export function BottomSheetClose({ className }: BottomSheetCloseProps) {
  return (
    <SheetClose
      aria-label="Close"
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full active:bg-muted",
        className,
      )}
    >
      <CloseIcon className="size-5.5" />
    </SheetClose>
  );
}
