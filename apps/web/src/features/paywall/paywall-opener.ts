/** Remembers what opened the Paywall, so closing it can give the focus back. */
export interface PaywallOpener {
  /** Call it when `name` opens the Paywall. */
  opened(name: string): void;
  /** Focuses `element` when it is the opener called `name`, once, without scrolling. */
  returnFocus(name: string, element: HTMLElement | null): void;
}

export function createPaywallOpener(): PaywallOpener {
  let opener: string | undefined;
  return {
    opened(name) {
      opener = name;
    },
    returnFocus(name, element) {
      if (element === null || name !== opener) return;
      opener = undefined;
      element.focus({ preventScroll: true });
    },
  };
}
