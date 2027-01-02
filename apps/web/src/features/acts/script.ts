/** The moments of an act, each of which comes once, in the order of time. */
export class Script<Moment extends { readonly at: number }> {
  constructor(moments: readonly Moment[] = []) {
    this.#left = moments.toSorted((one, other) => one.at - other.at);
  }

  /** In ms from the start. */
  time = 0;

  get isOver(): boolean {
    return this.#left.length === 0;
  }

  /** Lets time pass, and gives back what it has reached. */
  advance(ms: number): readonly Moment[] {
    this.time += ms;
    const due = this.#left.filter(({ at }) => at <= this.time);
    this.#left = this.#left.slice(due.length);
    return due;
  }

  #left: readonly Moment[];
}
