import { Dialog } from "@base-ui/react/dialog";
import { useRef, type ReactNode } from "react";
import { actionClassName, textPressClassName } from "../../components/action-class.ts";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetTitle,
} from "../../components/ui/bottom-sheet.tsx";
import { ModalBackdrop } from "../../components/ui/modal-backdrop.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";

export interface NewsPopupProps {
  open: boolean;
  title: string;
  /** What stands above the title. */
  picture?: ReactNode;
  action: string;
  onAction: () => void;
  /** A quiet second way on. */
  more?: { readonly label: string; readonly onOpen: () => void };
  children: ReactNode;
}

/** News after a checkout: a sheet on a phone, and a dialog from 1024px. Leaving it does what its button does. */
export function NewsPopup({
  open,
  title,
  picture,
  action,
  onAction,
  more,
  children,
}: NewsPopupProps) {
  const isDesktop = useIsDesktop();
  const heading = useRef<HTMLHeadingElement>(null);
  const root = {
    open,
    onOpenChange: (next: boolean) => {
      if (!next) onAction();
    },
  };
  const body = (
    <>
      {children}
      <button
        type="button"
        onClick={onAction}
        className={cn(actionClassName, "shrink-0 bg-primary text-ui-md text-primary-foreground")}
      >
        {action}
      </button>
      {more !== undefined && (
        <button
          type="button"
          onClick={more.onOpen}
          className={cn(textPressClassName, "min-h-11 self-center px-4 text-ui-md font-medium")}
        >
          {more.label}
        </button>
      )}
    </>
  );
  return isDesktop ? (
    <Dialog.Root {...root}>
      <Dialog.Portal>
        <ModalBackdrop />
        <Dialog.Popup
          initialFocus={heading}
          className="fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-116 max-w-[calc(100vw-2rem)] flex-col gap-4 overflow-y-auto rounded-[1.9375rem] bg-popover p-9 text-popover-foreground shadow-[0_-16px_48px_#112d4e29] transition-[opacity,scale] duration-200 ease-settle data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:data-starting-style:scale-100 dark:shadow-[inset_0_1px_0_#ffffff24,0_-20px_60px_#000000a6]"
        >
          {picture}
          <Dialog.Title ref={heading} tabIndex={-1} className="text-ui-xl outline-none">
            {title}
          </Dialog.Title>
          {body}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  ) : (
    <BottomSheet {...root}>
      <BottomSheetContent initialFocus={heading}>
        <div className="flex flex-col gap-4 px-4 pt-1 @min-[360px]:px-6">
          {picture}
          <BottomSheetTitle ref={heading} tabIndex={-1} className="text-ui-xl outline-none">
            {title}
          </BottomSheetTitle>
          {body}
        </div>
      </BottomSheetContent>
    </BottomSheet>
  );
}
