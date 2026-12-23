import { Dialog } from "@base-ui/react/dialog";
import { CloseIcon } from "../../components/close-icon.tsx";
import { delayedWords } from "./paywall-words.tsx";

export interface DelayedDialogProps {
  open: boolean;
  isExtending: boolean;
  onDone: () => void;
}

/** Says on a desktop that a paid Pass takes longer to turn on. */
export function DelayedDialog({ open, isExtending, onDone }: DelayedDialogProps) {
  const { title, text, note } = delayedWords(isExtending);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onDone();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-overlay transition-opacity duration-200 ease-settle data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-dvh w-125 max-w-[calc(100vw-2rem)] -translate-1/2 flex-col overflow-y-auto rounded-4xl bg-popover pt-5 pb-7 text-popover-foreground shadow-[0_-16px_48px_#112d4e29] transition-[opacity,scale] duration-200 ease-settle data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:data-starting-style:scale-100 dark:shadow-[inset_0_1px_0_#ffffff24,0_-20px_60px_#000000a6]">
          <div className="flex min-h-12 items-center gap-1 pr-3.5 pb-1 pl-8">
            <Dialog.Title className="flex-1 text-ui-heading">{title}</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="flex size-11 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
            >
              <CloseIcon className="size-5.5" />
            </Dialog.Close>
          </div>
          <div className="flex flex-col px-8 pt-1.5">
            <Dialog.Description className="text-ui-lead leading-6.25">{text}</Dialog.Description>
            <p className="mt-2.5 mb-6.5 text-ui-note leading-5.25 text-muted-foreground">{note}</p>
            <button
              type="button"
              onClick={onDone}
              className="flex min-h-14 items-center justify-center rounded-full bg-primary px-6 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-98 motion-reduce:active:scale-100"
            >
              OK
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
