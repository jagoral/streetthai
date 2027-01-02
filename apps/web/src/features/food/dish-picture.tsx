import { cn } from "../../lib/utils.ts";
import { dishPictureFiles } from "./pictures/files.ts";

interface DishPictureProps {
  readonly slug: string;
  readonly className?: string;
}

/**
 * The picture of a dish, which is only for the eye: the name beside it says what it shows. A
 * dish without a true picture has none, and never the picture of another dish. A narrow phone gets a
 * smaller and simpler drawing, and very large text takes the room of the picture.
 */
export function DishPicture({ slug, className }: DishPictureProps) {
  const file = dishPictureFiles[slug];
  if (file === undefined) return null;
  return (
    <svg
      aria-hidden="true"
      data-slot="dish-picture"
      className={cn(
        "dish-picture size-[88px] shrink-0 overflow-visible max-[374px]:size-[72px] @max-[16rem]:hidden",
        className,
      )}
    >
      <use href={`${file}#large`} className="max-[374px]:hidden" />
      <use href={`${file}#small`} className="min-[375px]:hidden" />
    </svg>
  );
}
