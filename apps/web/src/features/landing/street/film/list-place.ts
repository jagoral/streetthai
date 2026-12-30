import { findAll } from "./film-error.ts";

export interface ListPlace {
  /** Puts the row that somebody was reading back where it was. */
  comeBack(): boolean;
}

export interface ListPlaceOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
}

export function rememberListPlace({ page, signal }: ListPlaceOptions): ListPlace {
  let kept: SeenRow | undefined;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let settling: ReturnType<typeof setTimeout> | undefined;

  function look(): void {
    const all = findAll<HTMLElement>(page, rows);
    const row =
      all.find((one) => isUnderBar(one.getBoundingClientRect().top)) ??
      all.find((one) => one.getBoundingClientRect().bottom > underBar);
    const top = row?.getBoundingClientRect().top ?? window.innerHeight;
    kept = row !== undefined && top < window.innerHeight / 2 ? { row, top } : undefined;
  }

  window.addEventListener(
    "scroll",
    () => {
      clearTimeout(quiet);
      if (settling === undefined) quiet = setTimeout(look, afterScroll);
    },
    { passive: true, signal },
  );
  signal.addEventListener("abort", () => {
    clearTimeout(quiet);
    clearTimeout(settling);
  });

  return {
    comeBack() {
      if (kept === undefined) return false;
      const { row, top } = kept;
      clearTimeout(quiet);
      clearTimeout(settling);
      settling = setTimeout(() => (settling = undefined), afterTurn);
      const by = row.getBoundingClientRect().top - Math.min(top, window.innerHeight / 3);
      window.scrollBy({ top: by, behavior: "instant" });
      return true;
    },
  };
}

const rows = "#all-topics, .topic-row, #street-questions h2, #street-questions dl > div";
const underBar = 80;
const afterScroll = 120;
/** A turned window scrolls by itself for a while, and that is not the visitor who reads on. */
const afterTurn = 700;

interface SeenRow {
  readonly row: HTMLElement;
  readonly top: number;
}

function isUnderBar(top: number): boolean {
  return top > underBar && top < window.innerHeight / 2;
}
