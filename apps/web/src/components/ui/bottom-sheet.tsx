import { Drawer } from "@base-ui/react/drawer";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { iconButtonClassName } from "../action-class.ts";
import { backdropClassName } from "../backdrop-class.ts";
import { CloseIcon } from "../close-icon.tsx";
import type { PaintedTheme } from "../theme-provider.tsx";
import { holdFocus } from "./hold-focus.ts";

export type BottomSheetProps = Omit<Drawer.Root.Props, "swipeDirection">;

export interface BottomSheetContentProps extends Pick<
  Drawer.Popup.Props,
  "finalFocus" | "initialFocus"
> {
  children: ReactNode;
  /** Whether the sheet stays until something in it is chosen, so that nothing says it can be pulled away. */
  stays?: boolean;
}

/** A sheet that rises from the bottom of a phone, follows the finger down and closes when it is let go. */
export function BottomSheet(props: BottomSheetProps) {
  return <Drawer.Root {...props} />;
}

export function BottomSheetTrigger(props: Drawer.Trigger.Props) {
  return <Drawer.Trigger {...props} />;
}

/** The sheet itself: a grabber over content that scrolls when it is too tall. */
export function BottomSheetContent({
  children,
  finalFocus,
  initialFocus,
  stays = false,
}: BottomSheetContentProps) {
  return (
    <SheetSurface
      finalFocus={finalFocus}
      initialFocus={initialFocus}
      isHeld={stays}
      hasHandle={!stays}
      className="max-h-full overflow-y-auto overscroll-contain pb-[max(40px,env(safe-area-inset-bottom,0px))]"
    >
      {children}
    </SheetSurface>
  );
}

export interface TallBottomSheetContentProps extends BottomSheetContentProps {
  /** Stays in view over the content. Only here does the sheet follow the finger. */
  header: ReactNode;
  /** Keeps the colours of one theme, also when the page changes its own. */
  theme: PaintedTheme;
  /** Keeps the sheet in place when a finger pulls it. */
  isHeld?: boolean;
}

/** A sheet that is as tall as the screen allows, with a header that stays while the content scrolls. */
export function TallBottomSheetContent({
  children,
  finalFocus,
  theme,
  header,
  isHeld = false,
}: TallBottomSheetContentProps) {
  return (
    <SheetSurface
      finalFocus={finalFocus}
      isHeld={isHeld}
      className={cn(
        theme,
        "max-h-[calc(100%-max(env(safe-area-inset-top,0px),24px))] overflow-hidden",
      )}
    >
      {header}
      <div
        data-base-ui-swipe-ignore=""
        data-slot="sheet-scroller"
        className="flex min-h-0 flex-col overflow-y-auto overscroll-contain"
      >
        {children}
        <div aria-hidden="true" className="sticky bottom-0 -mt-6 shrink-0 scroll-fade-end" />
      </div>
    </SheetSurface>
  );
}

export interface BottomSheetHeaderProps {
  title: string;
  /** Whether the sheet stays until something in it is chosen, so that it has no Close. */
  stays?: boolean;
}

/** The title of a bottom sheet, with Close at its right. */
export function BottomSheetHeader({ title, stays = false }: BottomSheetHeaderProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 pt-1 pr-3 pb-2 pl-4 @min-[320px]:pl-6">
      <BottomSheetTitle className="text-ui-lg">{title}</BottomSheetTitle>
      {!stays && <BottomSheetClose />}
    </div>
  );
}

export interface BottomSheetCloseProps {
  label?: string;
}

export function BottomSheetClose({ label = "Close" }: BottomSheetCloseProps) {
  return (
    <Drawer.Close aria-label={label} className={iconButtonClassName}>
      <CloseIcon className="size-5.5" />
    </Drawer.Close>
  );
}

export function BottomSheetTitle(props: Drawer.Title.Props) {
  return <Drawer.Title {...props} />;
}

export function BottomSheetDescription({ className, ...props }: Drawer.Description.Props) {
  return <Drawer.Description className={cn("text-muted-foreground", className)} {...props} />;
}

interface SheetSurfaceProps extends Pick<Drawer.Popup.Props, "finalFocus" | "initialFocus"> {
  className: string;
  hasHandle?: boolean;
  isHeld?: boolean;
  children: ReactNode;
}

function SheetSurface({
  className,
  finalFocus,
  initialFocus,
  isHeld = false,
  hasHandle = true,
  children,
}: SheetSurfaceProps) {
  return (
    <Drawer.Portal onMouseDown={holdFocus}>
      <Drawer.Backdrop
        className={cn(
          backdropClassName,
          "min-h-dvh opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-500 ease-sheet data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:opacity-0 data-swiping:duration-0",
        )}
      />
      <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
        <Drawer.Popup
          finalFocus={finalFocus}
          initialFocus={initialFocus}
          {...(isHeld ? { "data-base-ui-swipe-ignore": "" } : {})}
          className={cn(
            "@container flex w-full max-w-140 [transform:translateY(var(--drawer-swipe-movement-y))] touch-auto flex-col rounded-t-4xl bg-popover text-popover-foreground shadow-lg outline-none wrap-anywhere transition-transform duration-500 ease-sheet data-ending-style:[transform:translateY(100%)] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:[transform:translateY(100%)] data-swiping:select-none",
            className,
          )}
        >
          <div aria-hidden="true" className="flex h-7 shrink-0 items-center justify-center">
            {hasHandle && <div className="h-1.25 w-10 rounded-full bg-stroke-link" />}
          </div>
          {children}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  );
}
