import { Link } from "@tanstack/react-router";
import { useLastPlace, wayTo } from "../lib/came-from.tsx";
import { cn } from "../lib/utils.ts";
import { Chevron } from "./chevron.tsx";

export interface ToThePlacesProps {
  className?: string;
}

/**
 * The way back to the three places on a page of today that has none of its own, such as Settings. The bar of today goes
 * away beside it, because it leads to other places. Without a way back there is nothing here, and the bar stays.
 */
export function ToThePlaces({ className }: ToThePlacesProps) {
  const from = useLastPlace();
  if (from === undefined) return null;
  const { name, link } = wayTo(from);
  return (
    <Link
      {...link}
      data-slot="to-the-places"
      aria-label={`Back to ${name}`}
      className={cn(
        "flex min-h-11 w-fit shrink-0 items-center gap-1 rounded-full pr-4 pl-2.75 text-ui-lead font-medium touch-control transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-98 active:bg-muted motion-reduce:active:scale-100",
        className,
      )}
    >
      <Chevron direction="back" className="size-5.5 shrink-0" />
      {name}
    </Link>
  );
}
