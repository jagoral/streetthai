import { Link, type LinkProps } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import type { Opener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { TopicPicture } from "./topic-picture.tsx";

export interface PracticeRowProps {
  link: LinkProps;
  title: string;
  /** The quiet second line. */
  detail: string;
  /** The id of its picture, which goes when large text needs its room. */
  picture: string;
  opener: Opener;
  /** Whether an arrow says that there is something to do. Without one the row only says what comes later. */
  hasArrow?: boolean;
  /** Sets the row lower, with a smaller picture and a fill under the pointer, as on a desktop. */
  onStage?: boolean;
}

/**
 * A way to practise that is not a Topic, as a row: Words, or a listening exercise. It has no strokes
 * and no number at its end, so it does not look like a Topic. Its parent is the `@container` it measures.
 */
export function PracticeRow({
  link,
  title,
  detail,
  picture,
  opener,
  hasArrow = true,
  onStage = false,
}: PracticeRowProps) {
  return (
    <Link
      {...link}
      {...opener}
      data-slot="practice-row"
      aria-label={`${title}. ${detail}`}
      className={cn(
        "flex items-center gap-3.5 rounded-3xl py-2 @max-[10rem]:gap-0 transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-tab-pill active:duration-0",
        onStage
          ? "min-h-15 pr-1 pl-4 hover:bg-muted dark:hover:bg-card dark:active:bg-tab-pill"
          : "min-h-18 pl-3",
      )}
    >
      <TopicPicture
        topic={picture}
        drawing="small"
        className={cn(
          "@max-[16rem]:hidden",
          onStage ? "size-11 rounded-xl" : "size-14 rounded-2xl",
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-ui-lead font-medium">{title}</span>
        <span className="text-ui-sm text-muted-foreground">{detail}</span>
      </span>
      {hasArrow && (
        <span className="flex size-11 shrink-0 items-center justify-center text-muted-foreground">
          <Chevron direction="forward" className="size-5.5" />
        </span>
      )}
    </Link>
  );
}
