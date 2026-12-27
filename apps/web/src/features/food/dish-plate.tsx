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
 * with its name in Thai letters, and never as the picture of another dish.
 */
export function DishPlate({ dish, className, isSmall = false }: DishPlateProps) {
  const file = dishPictureFiles[dish.slug];
  if (file === undefined) {
    return <ThaiName dish={dish} className={className} isSmall={isSmall} />;
  }
  return (
    <svg
      aria-hidden="true"
      data-slot="dish-picture"
      data-plate={isSmall ? undefined : dish.slug}
      className={cn("on-table aspect-square shrink-0 overflow-visible", className)}
    >
      {!isSmall && <EmptyPlate slug={dish.slug} />}
      <use href={`${file}#${isSmall ? "small" : "large"}`} />
    </svg>
  );
}

/** The dishes that come in a bowl. */
export const inBowl: ReadonlySet<string> = new Set([
  "boat-noodles",
  "green-curry",
  "joke",
  "khao-soi",
  "massaman-curry",
  "panang-curry",
  "tom-kha-gai",
  "tom-yum-goong",
  "tom-yum-noodles",
]);

/** The dishes that come in a bag or a glass, which only their picture shows. */
export const inOwnThing: ReadonlySet<string> = new Set([
  "mango-smoothie",
  "sticky-rice",
  "thai-iced-tea",
]);

/** Whether a dish has no true picture and shows its name in Thai letters. */
export function isWithoutPicture({ slug }: Dish): boolean {
  return dishPictureFiles[slug] === undefined;
}

export interface EmptyPlateProps {
  readonly slug: string;
}

/** The plate or bowl of the picture without the food, in its place until it has come, and pale, so that nobody takes it for the picture. */
export function EmptyPlate({ slug }: EmptyPlateProps) {
  if (inOwnThing.has(slug)) return null;
  return (
    <svg data-slot="empty-plate" viewBox="0 0 200 200" overflow="visible" opacity="0.4">
      {inBowl.has(slug) ? (
        <>
          <path
            d="M5 82C5 132 42 172 68 182L69 192H131L132 182C158 172 195 132 195 82Z"
            fill="var(--dish-bowl)"
          />
          <ellipse cx="100" cy="82" rx="95" ry="72" fill="var(--dish-rim)" />
          <ellipse cx="100" cy="83" rx="86" ry="64" fill="var(--dish-bowl)" />
        </>
      ) : (
        <>
          <circle cx="100" cy="100" r="95" fill="var(--dish-rim)" />
          <circle cx="100" cy="100" r="79" fill="var(--dish-plate)" />
        </>
      )}
    </svg>
  );
}

interface ThaiNameProps {
  readonly dish: Dish;
  readonly className: string | undefined;
  readonly isSmall: boolean;
}

function ThaiName({ dish, className, isSmall }: ThaiNameProps) {
  const voiced = useVoiced();
  const words = nameInThai(dish);
  const longest = Math.max(...words.map(({ length }) => length));
  return (
    <span
      {...voiced}
      aria-hidden="true"
      data-slot="dish-sign"
      data-plate={isSmall ? undefined : dish.slug}
      className={cn("thai-name aspect-square shrink-0 text-[#112d4e]", className)}
    >
      <span
        lang="th"
        className={cn(
          "flex max-w-full flex-wrap justify-center gap-x-[0.1em] font-thai leading-[1.6]",
          isSmall && "rounded-[8cqmin] bg-[#fff] px-[5cqmin]",
        )}
        style={{ fontSize: `min(${Math.min(20, 130 / longest)}cqi, 26cqb)` }}
      >
        {words.map((word, index) => (
          <span key={index}>{word}</span>
        ))}
      </span>
      {!isSmall && (
        <span className="text-center text-ui-lead text-balance @max-[8rem]:hidden">
          {dish.name} in Thai letters
        </span>
      )}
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
