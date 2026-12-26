/**
 * Whether the button was the last one that was tapped before the app ran, when it could not work yet. The
 * script of `watch-loading.ts` keeps that button. It tells it once.
 */
export function takeEarlyTap(button: HTMLButtonElement | null): boolean {
  if (button === null || Reflect.get(document, "tapped") !== button) return false;
  Reflect.deleteProperty(document, "tapped");
  return true;
}
