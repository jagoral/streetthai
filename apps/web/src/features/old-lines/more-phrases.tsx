import { Link } from "@tanstack/react-router";
import { keepFocus } from "../../stage/stage-keys.ts";
import { moreText } from "./names.ts";

export interface MorePhrasesProps {
  /** How many old phrases are left for today. */
  count: number;
  /** Opens them on a desktop, where they stand on Learn itself. A phone has a page for them. */
  onPress?: () => void;
}

/** The offer to repeat the other old phrases of today, once the day is done. It says that nobody has to. */
export function MorePhrases({ count, onPress }: MorePhrasesProps) {
  const words = (
    <>
      <span>{moreText(count)}</span>{" "}
      <span className="text-ui-sm font-normal text-muted-foreground">if you like</span>
    </>
  );
  if (onPress === undefined) {
    return (
      <Link to="/earlier" className={className}>
        {words}
      </Link>
    );
  }
  return (
    <button
      type="button"
      data-practice=""
      onMouseDown={keepFocus}
      onClick={onPress}
      className={className}
    >
      {words}
    </button>
  );
}

const className =
  "flex min-h-14 shrink-0 touch-control flex-wrap items-center justify-center gap-x-2.5 rounded-full bg-card px-6 py-2 text-center text-ui-lead font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100 lg:min-h-13 lg:text-ui-md";
