import type { ClipTiming } from "@streetthai/content";
import type { PicturedWord } from "@streetthai/content/word-pictures";
import { cn } from "../../lib/utils.ts";
import { MovingPicture } from "../words/moving/moving-picture.tsx";
import type { LinePicture } from "./use-line-picture.ts";

export interface LinePictureViewProps {
  picture: LinePicture;
  word: PicturedWord;
  /** When the syllables of the whole line sound. */
  timing: ClipTiming | undefined;
  className?: string;
}

/** The Moving Picture of one word of a line, as wide as its place. The place is there before the picture is. */
export function LinePictureView({
  picture: { drawing, state },
  word,
  timing,
  className,
}: LinePictureViewProps) {
  return (
    <div
      aria-hidden="true"
      data-slot="line-picture"
      data-picture={drawing?.id}
      className={cn("aspect-[166/86]", className)}
    >
      {drawing !== undefined && (
        <>
          <style href={`word-picture-${drawing.id}`} precedence="moving">
            {drawing.styles}
          </style>
          <MovingPicture drawing={drawing.Drawing} timing={alone(word, timing)} state={state} />
        </>
      )}
    </div>
  );
}

function alone({ from, to }: PicturedWord, timing: ClipTiming | undefined): ClipTiming | undefined {
  const [start, end] = [timing?.starts[from], timing?.ends[to - 1]];
  if (start === undefined || end === undefined) return undefined;
  return { starts: [0], ends: [end - start], length: end - start };
}
