/** Remembers which controls opened the screens on the way here, so going back can focus them again. */
export interface FocusReturn {
  /** Call it when the control called `name` opens a screen. */
  opened(name: string): void;
  /**
   * Focuses `element` when it opened a screen under `name`, once, without scrolling. It also forgets
   * the controls of the screens that were opened from there.
   */
  returnFocus(name: string, element: HTMLElement | null): void;
}

export function createFocusReturn(): FocusReturn {
  let openers: readonly string[] = [];
  return {
    opened(name) {
      openers = [...openers, name];
    },
    returnFocus(name, element) {
      const index = openers.lastIndexOf(name);
      if (element === null || index < 0) return;
      openers = openers.slice(0, index);
      element.focus({ preventScroll: true });
    },
  };
}
