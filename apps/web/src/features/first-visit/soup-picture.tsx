import { cn } from "../../lib/utils.ts";
import { Drawing } from "../street-pictures/drawing.tsx";
import mild from "../street-pictures/pictures/food-soup-not-spicy-food-104.svg?url&no-inline";
import spicy from "../street-pictures/pictures/food-soup-very-spicy-food-104.svg?url&no-inline";
import type { Soup } from "./visit-run.ts";

export interface SoupPictureProps {
  soup: Soup;
  /** Its size and its corners. It fills them, and what does not fit stays outside. */
  className?: string;
}

/** One of the two bowls. It is only for the eye, and the page that starts the visit has nothing else to load. */
export function SoupPicture({ soup, className }: SoupPictureProps) {
  return (
    <span
      data-slot="soup"
      data-soup={soup}
      className={cn("relative block overflow-hidden bg-muted", className)}
    >
      <Drawing
        file={files[soup]}
        size={{ width: 104, height: 88 }}
        slot="street-picture"
        isMovable={false}
        className="absolute top-1/2 left-1/2 h-auto min-h-full w-full min-w-full -translate-1/2"
      />
    </span>
  );
}

const files = { spicy, mild } as const satisfies Record<Soup, string>;
