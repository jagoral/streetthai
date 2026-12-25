import { cn } from "../../lib/utils.ts";
import { hasPicture, TopicPicture } from "../topics/topic-picture.tsx";
import { WordsIcon } from "./words-icon.tsx";

export interface SetPictureProps {
  setId: string;
  className: string;
}

/** The small picture of a set in a list, or the sign of Word Sets while it has none. */
export function SetPicture({ setId, className }: SetPictureProps) {
  if (hasPicture(setId))
    return <TopicPicture topic={setId} drawing="small" className={className} />;
  return (
    <span
      data-slot="set-sign"
      className={cn(
        "flex shrink-0 items-center justify-center bg-muted text-muted-foreground",
        className,
      )}
    >
      <WordsIcon className="size-6" />
    </span>
  );
}
