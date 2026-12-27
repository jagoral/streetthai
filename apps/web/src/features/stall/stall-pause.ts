/** The Learner gets the length of the line itself, and this many ms more. Change the pause here. */
const extraTime = 500;

/** A line without times, in seconds. */
const usualLength = 1.5;

/** How long the page waits after a line, so that the Learner can say it, in ms. */
export function pauseToSay(length: number = usualLength): number {
  return length * 1000 + extraTime;
}
