import type { MouseEvent } from "react";

/**
 * Keeps the focus where it is when somebody presses beside a dialog. Without it the focus falls to the page, and
 * Shift and Tab then lead behind a dialog that stays open. Give it to the portal of the dialog.
 */
export function holdFocus(event: MouseEvent<HTMLElement>): void {
  const { target } = event;
  const isInside = target instanceof Element && target.closest(dialogs) !== null;
  if (!isInside) event.preventDefault();
}

const dialogs = '[role="dialog"], [role="alertdialog"]';
