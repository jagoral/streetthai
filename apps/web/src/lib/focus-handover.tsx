import { useLayoutEffect, type ReactNode, type RefObject } from "react";

/** What had the focus on a page that another one took the place of. */
export interface LeftFocus {
  readonly tag: string;
  readonly name: string;
}

export interface FocusHandoverProps {
  left: RefObject<LeftFocus | undefined>;
  children: ReactNode;
}

/** Remembers in `left` what has the focus in the main part of this page when the page goes away. */
export function FocusHandover({ left, children }: FocusHandoverProps) {
  useLayoutEffect(
    () => () => {
      const focused = document.activeElement;
      left.current = focused?.closest("main") ? describe(focused) : undefined;
    },
    [left],
  );
  return children;
}

/** Gives the focus to the same control or title of the page that is there now, or else to its title. */
export function takeFocus({ tag, name }: LeftFocus): void {
  const same = [...document.querySelectorAll<HTMLElement>(`main ${tag}`)].find(
    (element) => describe(element).name === name,
  );
  (same ?? document.querySelector<HTMLElement>("main h1"))?.focus({ preventScroll: true });
}

function describe(element: Element): LeftFocus {
  const name = element.getAttribute("aria-label") ?? element.textContent;
  return { tag: element.localName, name };
}
