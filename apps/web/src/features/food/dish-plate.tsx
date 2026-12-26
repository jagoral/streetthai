import { thaiWords, type Dish } from "@streetthai/content";
import { useVoiced } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import { orderParts } from "./order-parts.ts";
import { dishPictureFiles } from "./pictures/files.ts";

export interface DishPlateProps {
  readonly dish: Dish;
  readonly className?: string;
  /** For a row of small plates, which stays where it is when the page of the dish opens. */
  readonly isSmall?: boolean;
}

/**
 * A dish on a white plate, as large as `className` makes it, only for the eye. A dish without a true picture stands
 * as the sign of a stall with its Thai name, and never as the picture of another dish.
 */
export function DishPlate({ dish, className, isSmall = false }: DishPlateProps) {
  const file = dishPictureFiles[dish.slug];
  if (file === undefined) {
    return <StallSign dish={dish} className={className} isSmall={isSmall} />;
  }
  return (
    <svg
      aria-hidden="true"
      data-slot="dish-picture"
      data-plate={isSmall ? undefined : dish.slug}
      className={cn("on-table aspect-square shrink-0 overflow-visible", className)}
    >
      <use href={`${file}#${isSmall ? "small" : "large"}`} />
    </svg>
  );
}

/** Whether a dish stands as a sign, because it has no true picture. */
export function isSign({ slug }: Dish): boolean {
  return dishPictureFiles[slug] === undefined;
}

interface StallSignProps {
  readonly dish: Dish;
  readonly className: string | undefined;
  readonly isSmall: boolean;
}

function StallSign({ dish, className, isSmall }: StallSignProps) {
  const voiced = useVoiced();
  const words = nameInThai(dish);
  const longest = Math.max(...words.map(({ length }) => length));
  return (
    <span
      {...voiced}
      aria-hidden="true"
      lang="th"
      data-slot="dish-sign"
      data-plate={isSmall ? undefined : dish.slug}
      className={cn("stall-sign aspect-square shrink-0", className)}
    >
      <span
        className="flex max-w-full flex-wrap justify-center gap-x-[0.1em] rounded-[4cqmin] bg-[#fff] px-[5cqmin] py-[1cqmin] font-thai leading-[1.6] text-[#112d4e] shadow-[0_0.25rem_0.5rem_rgb(20_30_50/0.16)]"
        style={{ fontSize: `min(${Math.min(17, 110 / longest)}cqi, 22cqb)` }}
      >
        {words.map((word, index) => (
          <span key={index}>{word}</span>
        ))}
      </span>
    </span>
  );
}

/** The Thai words that name the dish, without how many and the polite word. */
function nameInThai({ sentences: { male } }: Dish): readonly string[] {
  const words = thaiWords(male).map((pieces) => pieces.join(""));
  const [name] = orderParts(male).thaiRows ?? [male.thai];
  const ends = words.map((_, index) => words.slice(0, index + 1).join("").length);
  return words.filter((_, index) => (ends[index] ?? 0) <= name.length);
}
