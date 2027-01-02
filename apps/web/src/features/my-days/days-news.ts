/** What the bar at the foot of *My days* says last, such as that a day was taken out. */
export interface DaysNews {
  read(): DaysNewsNow | undefined;
  subscribe(listener: () => void): () => void;
  /** Shows the bar. What it said before goes. */
  tell(news: DaysNewsNow): void;
  /** Puts the bar away. */
  forget(): void;
}

export interface DaysNewsNow {
  /** "28 November is taken out" */
  readonly words: string;
  /** Takes back what was done. Without it the bar only tells. */
  readonly undo?: () => void;
}

export function createDaysNews(): DaysNews {
  const listeners = new Set<() => void>();
  let last: DaysNewsNow | undefined;

  function put(news: DaysNewsNow | undefined): void {
    last = news;
    for (const listener of listeners) listener();
  }

  return {
    read: () => last,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    tell: put,
    forget: () => put(undefined),
  };
}
