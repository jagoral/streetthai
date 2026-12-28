/** "5 phrases", and "1 of 5 done" once the first one of the Scene is. */
export function howManyDone(done: number, all: number): string {
  return done === 0 ? `${all} phrases` : `${done} of ${all} done`;
}
