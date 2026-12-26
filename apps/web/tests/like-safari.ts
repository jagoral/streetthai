import type { Locator } from "vitest/browser";

/** Clicks as in Safari, where a tap or a click on a button gives it no focus. */
export async function clickLikeSafari(button: Locator): Promise<void> {
  document.addEventListener("mousedown", keepFocus, { capture: true });
  try {
    await button.click();
  } finally {
    document.removeEventListener("mousedown", keepFocus, { capture: true });
  }
}

function keepFocus(event: MouseEvent): void {
  event.preventDefault();
}
