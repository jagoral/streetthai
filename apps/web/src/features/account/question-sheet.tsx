import { Dialog } from "@base-ui/react/dialog";
import { useRef, type ReactNode } from "react";
import { actionClassName, iconButtonClassName } from "../../components/action-class.ts";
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

export interface QuestionSheetProps extends Pick<BottomSheetContentProps, "finalFocus"> {
  readonly open: boolean;
  /** Closed without an answer. Without it the question stays until it is answered. */
  readonly onClose?: (() => void) | undefined;
  readonly title: string;
  readonly text: ReactNode;
  /** The answers, one button under the other. */
  readonly children: ReactNode;
}

/** The calm look of an answer that loses nothing. */
export const answerClassName = cn(actionClassName, "bg-secondary text-secondary-foreground");

/** An answer that leads to a change, as clear as the calm one beside it but not like it. */
export const otherAnswerClassName = cn(actionClassName, "border-2 border-primary text-foreground");

/** The tap that carries it out. */
export const mainAnswerClassName = cn(actionClassName, "bg-primary text-primary-foreground");

/** The hint of an account stays on one line, and only one that is longer than the line breaks. */
export const hintClassName = "inline-block max-w-full wrap-anywhere";

/** A question about somebody's progress: a sheet on a phone and a window on a desktop. */
export function QuestionSheet({
  open,
  onClose,
  title,
  text,
  finalFocus,
  children,
}: QuestionSheetProps) {
  const isDesktop = useIsDesktop();
  const stays = onClose === undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) onClose?.();
  };
  const answers = <div className="flex flex-col gap-2.5 pt-6">{children}</div>;
  if (isDesktop)
    return (
      <DesktopWindow
        open={open}
        onOpenChange={onOpenChange}
        initialFocus={heading}
        finalFocus={finalFocus}
        className="px-8 pt-5 pb-8"
      >
        <div className="-mr-4.5 flex min-h-11 items-center justify-between gap-3">
          <Dialog.Title ref={heading} tabIndex={-1} className="text-ui-heading outline-none">
            {title}
          </Dialog.Title>
          {!stays && (
            <Dialog.Close aria-label="Close" className={cn(iconButtonClassName, "hover:bg-muted")}>
              <CloseIcon className="size-5.5" />
            </Dialog.Close>
          )}
        </div>
        <Dialog.Description className="pt-1 text-ui-lead text-muted-foreground">
          {text}
        </Dialog.Description>
        {answers}
      </DesktopWindow>
    );
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetContent finalFocus={finalFocus} stays={stays}>
        <BottomSheetHeader title={title} stays={stays} />
        <div className="px-4 @min-[320px]:px-6">
          <BottomSheetDescription className="text-ui-md">{text}</BottomSheetDescription>
          {answers}
        </div>
      </BottomSheetContent>
    </BottomSheet>
  );
}
