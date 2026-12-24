/** The spring of a selection that flows to another option, in the tab bar and in every switch. */
export const travelSpring = { visualDuration: 0.24, bounce: 0.2 };

/** How much longer than wide a travelling selection grows, from its speed in options per second. */
export function travelStretch(speed: number): number {
  return 0.12 * (1 - Math.exp(-Math.abs(speed) / 12));
}
