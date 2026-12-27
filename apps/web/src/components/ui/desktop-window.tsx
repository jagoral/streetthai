import { Dialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { holdFocus } from "./hold-focus.ts";
import { ModalBackdrop } from "./modal-backdrop.tsx";

export interface DesktopWindowProps
  extends
    Pick<Dialog.Root.Props, "open" | "onOpenChange">,
    Pick<Dialog.Popup.Props, "initialFocus" | "finalFocus"> {
  className?: string;
  children: ReactNode;
}

/** A window in the middle of a desktop, where a phone has a bottom sheet. It scrolls when it is too tall. */
export function DesktopWindow({
  open,
  onOpenChange,
  className,
  children,
  ...focus
}: DesktopWindowProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal onMouseDown={holdFocus}>
        <ModalBackdrop />
        <Dialog.Popup
          {...focus}
          className={cn(
            "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-130 flex-col overflow-y-auto overscroll-contain rounded-[1.9375rem] bg-popover text-popover-foreground shadow-[0_-16px_48px_#112d4e29] transition-[opacity,scale] duration-200 ease-settle data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:scale-100! dark:shadow-[inset_0_1px_0_#ffffff24,0_-20px_60px_#000000a6] forced-colors:border",
            className,
          )}
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
