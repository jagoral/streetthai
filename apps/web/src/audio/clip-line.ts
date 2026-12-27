/** Brings clips into memory, and puts the one that somebody tapped before all others. */
export interface ClipLine {
  /** Loads a clip ahead of a tap, when it is its turn. Never rejects. */
  load(url: string): Promise<void>;
  /**
   * Loads the clip that was tapped, now. It takes over the request that already runs, so no clip loads twice.
   * Resolves when the clip is there or has failed.
   */
  loadTapped(url: string): Promise<void>;
  /** Whether the clip is on its way, or waits for its turn. */
  isLoading(url: string): boolean;
  /** Lets a clip that came but does not play load again. */
  forget(url: string): void;
}

/** Brings one clip, and answers whether it is there. It must not reject. */
export type BringClip = (url: string, priority: RequestPriority) => Promise<boolean>;

/**
 * A few clips load ahead at a time, and none starts while a tapped one is on its way: on a slow line, a tapped clip
 * that shares the line with all the words of a set comes seconds later. One that already loads may finish,
 * because to stop it would throw away what has come.
 */
export function createClipLine(bring: BringClip): ClipLine {
  // SHORTCUT: clips stay in memory until the app closes; drop old ones once a session loads 1,000.
  const loads = new Map<string, Promise<void>>();
  const loading = new Set<string>();
  let running = 0;
  let tapped: string | undefined;
  let turn = Promise.withResolvers<void>();

  /** Lets every clip that waits look again whether it is its turn. */
  function callWaiting(): void {
    turn.resolve();
    turn = Promise.withResolvers();
  }

  function isItsTurn(url: string): boolean {
    return tapped === url || (tapped === undefined && running < aheadAtOnce);
  }

  async function bringInTurn(url: string): Promise<void> {
    while (!isItsTurn(url)) await turn.promise;
    running += 1;
    const isThere = await bring(url, tapped === url ? "high" : "low");
    running -= 1;
    loading.delete(url);
    if (!isThere) loads.delete(url);
    callWaiting();
  }

  function load(url: string): Promise<void> {
    const known = loads.get(url);
    if (known !== undefined) return known;
    loading.add(url);
    const coming = bringInTurn(url);
    loads.set(url, coming);
    return coming;
  }

  return {
    load,
    async loadTapped(url) {
      tapped = url;
      callWaiting();
      await load(url);
      if (tapped !== url) return;
      tapped = undefined;
      callWaiting();
    },
    isLoading: (url) => loading.has(url),
    forget(url) {
      if (!loading.has(url)) loads.delete(url);
    },
  };
}

const aheadAtOnce = 3;
