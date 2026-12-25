import { Link, type LinkProps } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import type { Opener } from "../../lib/focus-return.ts";
import { TopicPicture } from "./topic-picture.tsx";

export interface PracticeRowProps {
  link: LinkProps;
  title: string;
  /** The quiet second line. */
  detail: string;
  /** The id of its picture, which goes when large text needs its room. */
  picture: string;
  opener: Opener;
}

/**
 * A way to practise that is not a Topic, as a row on a phone: Words, or Listen to prices. It has no strokes
 * and no number at its end, so it does not look like a Topic. Its parent is the `@container` it measures.
 */
export function PracticeRow({ link, title, detail, picture, opener }: PracticeRowProps) {
  return (
    <Link
      {...link}
      {...opener}
      data-slot="practice-row"
      aria-label={`${title}. ${detail}`}
      className="flex min-h-18 items-center gap-3.5 rounded-3xl py-2 pl-3 transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-tab-pill active:duration-0"
    >
      <TopicPicture
        topic={picture}
        drawing="small"
        className="size-14 rounded-2xl @max-[16rem]:hidden"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-ui-lead font-medium">{title}</span>
        <span className="text-ui-sm text-muted-foreground">{detail}</span>
      </span>
      <span className="flex size-11 shrink-0 items-center justify-center text-muted-foreground">
        <Chevron direction="forward" className="size-5.5" />
      </span>
    </Link>
  );
}
