import type { Dish, OrderChangeId } from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";
import { cn } from "../../lib/utils.ts";
import { DishPlate, EmptyPlate } from "./dish-plate.tsx";
import { isMoreMeat } from "./more-of-meat.ts";
import { livingPlateFiles, meatPlateFiles, portionPlateFiles } from "./pictures/files.ts";
import type { OrderedPlate } from "./use-dish-order.ts";

export interface LivingPlateProps {
  readonly dish: Dish;
  readonly chosen: readonly OrderChangeId[];
  /** What the Learner chose for it. Without it the plate has the usual meat. */
  readonly meat?: DishMeat | undefined;
  readonly className?: string;
}

/**
 * The plate as it is ordered, with the meat that was chosen, less rice or fewer noodles, and more of the meat. An egg comes only when somebody asks for one. With less spicy one
 * chili stays, and with no chili every loose slice leaves. Nothing else that belongs to the dish ever leaves
 * the plate. A dish without a drawing in layers shows its picture.
 */
export function LivingPlate({ dish, chosen, meat, className }: LivingPlateProps) {
  const file = plateFile(dish.slug, { chosen, meat });
  if (file === undefined) return <DishPlate dish={dish} className={cn(className)} />;
  const asksFor = (...ids: readonly OrderChangeId[]) => chosen.some((id) => ids.includes(id));
  return (
    <svg
      aria-hidden="true"
      data-slot="dish-picture"
      data-plate={dish.slug}
      viewBox="0 0 200 200"
      className={cn("on-table aspect-square shrink-0 overflow-visible", className)}
    >
      <EmptyPlate slug={dish.slug} />
      <use href={`${file}#always`} data-layer="always" />
      {!withoutChili.has(dish.slug) && (
        <>
          <use
            href={`${file}#last-chili`}
            data-layer="last-chili"
            data-there={!asksFor("no-chili")}
            className="plate-layer"
          />
          <use
            href={`${file}#more-chili`}
            data-layer="more-chili"
            data-there={!asksFor("less-spicy", "no-chili")}
            className="plate-layer"
          />
        </>
      )}
      {withEgg.has(dish.slug) && (
        <use
          href={`${file}#fried-egg`}
          data-layer="fried-egg"
          data-there={asksFor("fried-egg")}
          className="plate-layer"
        />
      )}
    </svg>
  );
}

/** Whether there is a plate of the dish with this meat in place of the usual one. */
export function hasPlateWith(slug: string, meat: DishMeat): boolean {
  return meatPlateFiles[slug]?.[meat] !== undefined;
}

/** The file of the plate with this order, or `undefined` where the plate of the dish does not follow it. */
function plateFile(slug: string, { chosen, meat }: OrderedPlate): string | undefined {
  const meats = meatPlateFiles[slug] ?? {};
  const other = meat === undefined || meats[meat] === undefined ? [] : [meat];
  const portions = [
    ...(chosen.includes("less-rice") ? ["less-rice"] : []),
    ...(chosen.includes("fewer-noodles") ? ["fewer"] : []),
    ...(chosen.some(isMoreMeat) ? ["more"] : []),
  ];
  return (
    portionPlateFiles[slug]?.[[...other, ...portions].join(" ")] ??
    meats[other[0] ?? ""] ??
    livingPlateFiles[slug]
  );
}

const withEgg: ReadonlySet<string> = new Set(["pad-kra-pao"]);
/** The dishes with no loose chili on the plate, so that their picture never answers a wish about chili. */
const withoutChili: ReadonlySet<string> = new Set(["pad-thai"]);
