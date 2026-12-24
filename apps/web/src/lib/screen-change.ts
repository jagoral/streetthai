import type { LinkProps } from "@tanstack/react-router";

/** The `viewTransition` of a phone link whose screens only fade. None starts with reduced motion. */
export const fadeChange: NonNullable<LinkProps["viewTransition"]> = {
  types: () => unlessReduced([]),
};

/**
 * The `viewTransition` of a phone link whose main button becomes the one on the next screen, such as
 * Start that becomes Play. Both buttons have the `screen-act` class. None starts with reduced motion.
 */
export const carryChange: NonNullable<LinkProps["viewTransition"]> = {
  types: () => unlessReduced(["carry"]),
};

function unlessReduced(types: string[]) {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? false : types;
}
