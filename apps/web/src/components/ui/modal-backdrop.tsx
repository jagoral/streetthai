import { Dialog } from "@base-ui/react/dialog";
import { cn } from "../../lib/utils.ts";
import { backdropClassName } from "../backdrop-class.ts";

/**
 * Tints and blurs the page behind a dialog or a sheet. Only its opacity moves, for as long as a
 * popup takes to close, so the tint and the blur come and go as one, also when the modal mounts open.
 */
export function ModalBackdrop() {
  return (
    <Dialog.Backdrop
      data-slot="modal-backdrop"
      className={cn(
        backdropClassName,
        "transition-opacity duration-200 ease-settle data-ending-style:opacity-0 data-ending-style:ease-in-out data-starting-style:opacity-0 starting:opacity-0",
      )}
    />
  );
}
